// Eczane Özet: giriş, günün özeti ve telefon bildirimi
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://cbnnmkvlmmhxczxlehmo.supabase.co';
const SUPABASE_KEY = 'sb_publishable_SSbrRcWesFcRWal92vdcDQ_SiYkJtiU'; // herkese açık anahtar; veriyi RLS korur
const FONKSIYON = SUPABASE_URL + '/functions/v1/eczane-ozet';
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);
const nf0 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const tl = (v) => '₺' + nf0.format(v);
const n = (v) => nf0.format(v);
const tarihYaz = (s) => new Date(s + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });

// Gerçek veri gelene kadar gösterilen uydurma örnek
const ORNEK = {
  tarih: new Date().toISOString().slice(0, 10),
  ornek: true,
  ciro_bugun: 48230, ciro_bugun_degisim: 6.4, recete_bugun: 74, hasta_bugun: 92,
  ciro_30: 1184500, ciro_30_degisim: 8.2, recete_30: 1890, recete_30_degisim: 4.1, yeni_hasta_30: 118,
  en_karli_hasta: { ad: 'Örnek Hasta 1', kar: 541, kalem: 3 },
  karli_hastalar: [{ ad: 'Örnek Hasta 1', kar: 541 }, { ad: 'Örnek Hasta 2', kar: 371 }, { ad: 'Örnek Hasta 3', kar: 350 }, { ad: 'Örnek Hasta 4', kar: 278 }, { ad: 'Örnek Hasta 5', kar: 218 }],
  tedavi_grubu: { ad: 'Kalp ve damar', kutu: 917, pay: 22.4 },
  tedavi_gruplari: [{ ad: 'Kalp ve damar', kutu: 917 }, { ad: 'Sinir sistemi ve ağrı', kutu: 778 }, { ad: 'Enfeksiyon', kutu: 644 }, { ad: 'Sindirim ve metabolizma', kutu: 605 }, { ad: 'Solunum ve alerji', kutu: 573 }],
  en_cok_ilac: { ad: 'Augmentin BID 1000 mg', ciro: 70400 },
  ilaclar: [{ ad: 'Augmentin BID 1000 mg', ciro: 70400 }, { ad: 'Nexium 40 mg', ciro: 38100 }, { ad: 'Beloc Zok 50 mg', ciro: 29500 }, { ad: 'Glifor 1000 mg', ciro: 26900 }, { ad: 'Aerius 5 mg', ciro: 25500 }],
  yogun_saat: 'Pazartesi 11.00–12.00',
  seri: Array.from({ length: 30 }, (_, i) => ({ ciro: 30000 + Math.round(15000 * Math.abs(Math.sin(i * 1.7))) }))
};

let gunler = [];   // [{tarih, ozet}] yeniden eskiye
let secili = 0;

function degisim(v) {
  if (v == null) return null;
  const b = document.createElement('b');
  b.className = v > 0 ? 'iyi' : v < 0 ? 'kotu' : '';
  b.textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + '%' + nf1.format(Math.abs(v));
  return b;
}
function satir(ikon, parcalar) {
  const li = document.createElement('li');
  const i = document.createElement('span'); i.textContent = ikon; i.setAttribute('aria-hidden', 'true');
  const s = document.createElement('span');
  for (const p of parcalar) {
    if (p == null) continue;
    if (typeof p === 'string') s.append(p);
    else if (p instanceof Node) s.append(p);
    else { const b = document.createElement('b'); b.textContent = p.b; s.append(b); }
  }
  li.append(i, s);
  return li;
}

function ciz(o) {
  $('tarih').textContent = tarihYaz(o.tarih);
  $('ornek-etiket').hidden = !o.ornek;
  const L = [];
  if (o.ciro_bugun != null) L.push(satir('💰', ['Bugün ciro ', { b: tl(o.ciro_bugun) }, o.ciro_bugun_degisim != null ? ', geçen haftanın aynı gününe göre ' : '', degisim(o.ciro_bugun_degisim), '.']));
  if (o.recete_bugun != null) L.push(satir('🧾', ['Bugün ', { b: n(o.recete_bugun) }, ' reçete karşıladınız', o.hasta_bugun != null ? ', ' : '.', o.hasta_bugun != null ? { b: n(o.hasta_bugun) } : null, o.hasta_bugun != null ? ' hasta geldi.' : '']));
  if (o.en_karli_hasta) L.push(satir('⭐', ['Bugün en çok kâr bırakan hasta ', { b: o.en_karli_hasta.ad }, ', ', { b: tl(o.en_karli_hasta.kar) }, ' kâr.']));
  if (o.tedavi_grubu) L.push(satir('💊', ['Bu ay en çok ', { b: o.tedavi_grubu.ad }, ' grubunda ilaç verdiniz', o.tedavi_grubu.pay != null ? ' (tüm kutuların ' : '.', o.tedavi_grubu.pay != null ? { b: '%' + nf1.format(o.tedavi_grubu.pay) } : null, o.tedavi_grubu.pay != null ? ').' : '']));
  if (o.ciro_30 != null) L.push(satir('📈', ['Son 30 günde ciro ', { b: tl(o.ciro_30) }, o.ciro_30_degisim != null ? ', önceki 30 güne göre ' : '.', degisim(o.ciro_30_degisim), o.ciro_30_degisim != null ? '.' : '']));
  if (o.en_cok_ilac) L.push(satir('🏆', ['Bu ay en çok ciro getiren ilaç ', { b: o.en_cok_ilac.ad }, '.']));
  if (o.yogun_saat) L.push(satir('⏰', ['En yoğun zamanınız ', { b: o.yogun_saat }, '.']));
  if (o.yeni_hasta_30 != null) L.push(satir('👋', ['Son 30 günde ', { b: n(o.yeni_hasta_30) }, ' yeni hasta geldi.']));
  $('ozet-liste').replaceChildren(...L);

  const seri = o.seri || [];
  const mx = Math.max(1, ...seri.map((r) => +r.ciro || 0));
  $('seri').replaceChildren(...seri.map((r) => { const d = document.createElement('div'); d.style.height = (100 * (+r.ciro || 0) / mx) + '%'; d.title = (r.tarih ? r.tarih + ': ' : '') + tl(+r.ciro || 0); return d; }));
  cubuklar($('ilaclar'), o.ilaclar, 'ciro', tl);
  cubuklar($('tedavi'), o.tedavi_gruplari, 'kutu', (v) => n(v) + ' kutu');
  cubuklar($('hastalar'), o.karli_hastalar, 'kar', tl);

  $('onceki').disabled = secili >= gunler.length - 1;
  $('sonraki').disabled = secili <= 0;
}
function cubuklar(el, satirlar = [], alan, bicim) {
  const mx = Math.max(1, ...satirlar.map((r) => +r[alan] || 0));
  el.replaceChildren(...satirlar.map((r) => {
    const d = document.createElement('div'); d.className = 'cubuk';
    const ad = document.createElement('span'); ad.className = 'ad'; ad.textContent = r.ad;
    const iz = document.createElement('div'); iz.className = 'iz';
    const dolu = document.createElement('div'); dolu.className = 'dolu'; dolu.style.width = (100 * (+r[alan] || 0) / mx) + '%'; iz.append(dolu);
    const v = document.createElement('span'); v.className = 'deger'; v.textContent = bicim(+r[alan] || 0);
    d.append(ad, iz, v); return d;
  }));
}

async function yukle() {
  const { data, error } = await sb.from('ozet_gunluk').select('tarih, ozet').order('tarih', { ascending: false }).limit(60);
  if (error) console.error(error);
  gunler = (data && data.length) ? data.map((r) => ({ ...r.ozet, tarih: r.tarih })) : [ORNEK];
  secili = 0;
  ciz(gunler[0]);
}

// ---- Bildirimler ----
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
const anaEkranda = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function b64ToUint8(s) { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); }
async function fonksiyon(yontem, govde, sorgu = '') {
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(FONKSIYON + sorgu, { method: yontem, headers: { Authorization: 'Bearer ' + session.access_token, apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: govde ? JSON.stringify(govde) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.hata || r.statusText);
  return j;
}
async function bildirimDurumu() {
  const msg = $('bildirim-mesaj');
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    if (ios && !anaEkranda) {
      $('bildirim-aciklama').textContent = 'iPhone\'da bildirim için önce Safari\'de Paylaş düğmesine basıp "Ana Ekrana Ekle" deyin, sonra uygulamayı ana ekrandan açın.';
    } else {
      $('bildirim-aciklama').textContent = 'Bu tarayıcı bildirimleri desteklemiyor. Telefonda Chrome (Android) veya ana ekrana eklenmiş uygulama (iPhone) kullanın.';
    }
    $('bildirim-ac').hidden = true; return;
  }
  const kayit = await navigator.serviceWorker.ready;
  const abone = await kayit.pushManager.getSubscription();
  const acik = abone && Notification.permission === 'granted';
  $('bildirim-ac').hidden = !!acik;
  $('bildirim-test').hidden = !acik;
  $('bildirim-baslik').textContent = acik ? 'Bildirimler açık' : 'Telefon bildirimi';
  $('bildirim-aciklama').textContent = acik ? 'Bu cihaza her akşam günün özeti gelecek. Bildirimde hasta adı yazmaz.' : 'Her akşam günün özeti telefonunuzun ekranına gelsin.';
  if (Notification.permission === 'denied') msg.textContent = 'Bildirim izni kapalı. Telefon ayarlarından bu uygulamaya bildirim izni verin.';
}
$('bildirim-ac').addEventListener('click', async () => {
  const msg = $('bildirim-mesaj'); msg.textContent = 'Açılıyor…';
  try {
    const izin = await Notification.requestPermission();
    if (izin !== 'granted') { msg.textContent = 'İzin verilmedi.'; return; }
    const { anahtar } = await fonksiyon('GET', null, '?islem=anahtar');
    const kayit = await navigator.serviceWorker.ready;
    let abone = await kayit.pushManager.getSubscription();
    if (!abone) abone = await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(anahtar) });
    const j = abone.toJSON();
    const cihaz = (ios ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Bilgisayar') + ' · ' + new Date().toLocaleDateString('tr-TR');
    const { error } = await sb.from('ozet_abonelik').upsert({ endpoint: j.endpoint, abonelik: j, cihaz });
    if (error) throw error;
    msg.textContent = 'Bildirimler açıldı.';
    await bildirimDurumu();
  } catch (e) { msg.textContent = 'Olmadı: ' + e.message; }
});
$('bildirim-test').addEventListener('click', async () => {
  const msg = $('bildirim-mesaj'); msg.textContent = 'Gönderiliyor…';
  try { const r = await fonksiyon('POST', { islem: 'test' }); msg.textContent = r.gonderilen === r.toplam ? r.gonderilen + ' cihaza deneme bildirimi gönderildi.' : r.toplam + ' cihazdan ' + (r.toplam - r.gonderilen) + ' tanesine gönderilemedi.'; }
  catch (e) { msg.textContent = 'Olmadı: ' + e.message; }
});

// ---- Giriş ----
$('giris-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  $('giris-mesaj').textContent = 'Giriş yapılıyor…';
  const { error } = await sb.auth.signInWithPassword({ email: f.get('eposta'), password: f.get('sifre') });
  $('giris-mesaj').textContent = error ? 'Giriş olmadı: ' + error.message : '';
});
$('sifre-unuttum').addEventListener('click', async () => {
  const eposta = $('giris-form').eposta.value;
  if (!eposta) { $('giris-mesaj').textContent = 'Önce e-posta adresinizi yazın.'; return; }
  const { error } = await sb.auth.resetPasswordForEmail(eposta, { redirectTo: location.origin + location.pathname });
  $('giris-mesaj').textContent = error ? error.message : 'Şifre yenileme bağlantısı e-postanıza gönderildi.';
});
$('cikis').addEventListener('click', () => sb.auth.signOut());
$('onceki').addEventListener('click', () => { if (secili < gunler.length - 1) ciz(gunler[++secili]); });
$('sonraki').addEventListener('click', () => { if (secili > 0) ciz(gunler[--secili]); });

async function ekran(session) {
  $('giris').hidden = !!session;
  $('ozet').hidden = !session;
  $('cikis').hidden = !session;
  if (session) { await yukle(); await bildirimDurumu(); }
}
sb.auth.onAuthStateChange(async (olay, session) => {
  if (olay === 'PASSWORD_RECOVERY') {
    const yeni = prompt('Yeni şifrenizi yazın:');
    if (yeni) await sb.auth.updateUser({ password: yeni });
  }
  if (olay === 'SIGNED_IN' || olay === 'SIGNED_OUT' || olay === 'INITIAL_SESSION') ekran(session);
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
