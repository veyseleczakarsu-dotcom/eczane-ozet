// Eczane Özet: özet yükleme, VAPID anahtarı ve telefon bildirimi.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function vapid() {
  const { data } = await admin.from("ozet_gizli").select("ad, deger").in("ad", ["vapid_public", "vapid_private"]);
  let pub = data?.find((r) => r.ad === "vapid_public")?.deger;
  let priv = data?.find((r) => r.ad === "vapid_private")?.deger;
  if (!pub || !priv) {
    const k = webpush.generateVAPIDKeys();
    pub = k.publicKey; priv = k.privateKey;
    await admin.from("ozet_gizli").upsert([{ ad: "vapid_public", deger: pub }, { ad: "vapid_private", deger: priv }]);
  }
  return { pub, priv };
}

const tl = (v: number) => "₺" + new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(v);
const yuzde = (v: number | null | undefined) =>
  v == null ? "" : ` (${v > 0 ? "+" : v < 0 ? "−" : ""}%${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(Math.abs(v))})`;

// Kilit ekranında görünür: hasta adı konmaz.
function bildirimMetni(o: Record<string, any>) {
  const parcalar: string[] = [];
  if (o.ciro_bugun != null) parcalar.push(`Bugün ciro ${tl(o.ciro_bugun)}${yuzde(o.ciro_bugun_degisim)}`);
  if (o.recete_bugun != null) parcalar.push(`${o.recete_bugun} reçete`);
  if (o.en_karli_hasta?.kar != null) parcalar.push(`en kârlı hasta ${tl(o.en_karli_hasta.kar)}`);
  if (o.tedavi_grubu?.ad) parcalar.push(`en çok ${o.tedavi_grubu.ad}`);
  return parcalar.join(" · ") || "Günün özeti hazır.";
}

async function bildirimGonder(baslik: string, govde: string, etiket: string) {
  const { pub, priv } = await vapid();
  webpush.setVapidDetails("https://veyseleczakarsu-dotcom.github.io", pub, priv);
  const { data: abonelikler } = await admin.from("ozet_abonelik").select("endpoint, abonelik");
  let gonderilen = 0;
  for (const a of abonelikler ?? []) {
    try {
      await webpush.sendNotification(a.abonelik, JSON.stringify({ baslik, govde, etiket, url: "./" }), { TTL: 86400, urgency: "normal" });
      gonderilen++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from("ozet_abonelik").delete().eq("endpoint", a.endpoint);
      else console.error("push hatası", e?.statusCode, e?.body);
    }
  }
  return { gonderilen, toplam: abonelikler?.length ?? 0 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  // Çağıranın yetkili eczacı olduğunu doğrula.
  const kullanici = createClient(URL_, ANON, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
  const { data: u } = await kullanici.auth.getUser();
  if (!u?.user) return json({ hata: "Giriş gerekli" }, 401);
  const { data: yetki } = await admin.from("ozet_yetkili").select("user_id").eq("user_id", u.user.id).maybeSingle();
  if (!yetki) return json({ hata: "Yetkiniz yok" }, 403);

  const islem = req.method === "GET" ? new URL(req.url).searchParams.get("islem") : null;
  if (islem === "anahtar") return json({ anahtar: (await vapid()).pub });

  if (req.method !== "POST") return json({ hata: "Bilinmeyen istek" }, 400);
  const govde = await req.json().catch(() => ({}));

  if (govde.islem === "test") {
    return json(await bildirimGonder("Eczane Özet", "Bildirimler çalışıyor. Günün özeti her akşam buraya gelecek.", "test"));
  }

  if (govde.islem === "yukle") {
    const { tarih, ozet, bildir } = govde;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih ?? "") || typeof ozet !== "object") return json({ hata: "tarih ve ozet gerekli" }, 400);
    const { error } = await admin.from("ozet_gunluk").upsert({ tarih, ozet, guncellendi: new Date().toISOString() });
    if (error) return json({ hata: error.message }, 500);
    const sonuc = bildir ? await bildirimGonder("Eczane Özet", bildirimMetni(ozet), "ozet-" + tarih) : null;
    return json({ kaydedildi: tarih, bildirim: sonuc });
  }
  return json({ hata: "Bilinmeyen işlem" }, 400);
});
