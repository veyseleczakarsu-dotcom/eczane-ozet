# Eczane Özet

Eczanenin günlük istatistik özetini gösteren, telefona ve bilgisayara kurulabilen web uygulaması (PWA).
Her akşam günün özeti uygulamanın kendi adıyla telefon bildirimi olarak gelir.

- `index.html`, `app.js`, `style.css`, `sw.js`, `manifest.webmanifest`: uygulama (GitHub Pages ile yayınlanır)
- `supabase/functions/eczane-ozet`: özet yükleme ve bildirim gönderme fonksiyonu

Bu depoda hiçbir eczane veya hasta verisi yoktur. Veriler giriş gerektiren Supabase veritabanında, satır düzeyi güvenlikle korunur.
