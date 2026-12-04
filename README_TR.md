# Tai_Soft Kitaplığım v2.0 — Kapak OCR + Yönetici Yetkisi + Paylaşılan Salt Okunur Kitaplık

**04.12.2026 | GitHub Pages / PWA | Windows, Android, iPhone**

Bu sürüm, önceki **v1.0** projesinden geliştirilmiştir. İlk görseldeki **57 tekil kitap** ve küçük kapak görselleri aynen korunmuştur. Kullanıcıların başka bir kitaba sahip olup olmadığını kontrol etmeleri için bir **ortak kitaplık** sağlar.

## Yeni özellikler

- Kitap ekle/düzenle penceresindeki **Kapak / Ekran Görüntüsü Seç** ve **Kamerayla Çek** düğmelerinden görsel alınır (PNG/JPEG/WEBP, en çok 12 MB giriş).
- **Kapağı Oku ve Bilgileri Bul** düğmesi, tarayıcıda Tesseract.js ile Türkçe + İngilizce OCR çalıştırır; ilk kullanımda internet ve OCR dil dosyası gerektirir.
- Okunan metin, mevcut kitaplık ve **Open Library Search API** ile karşılaştırılır. Başlık, yazar, varsa ISBN ve yayınevi önerilir. **Yüksek benzerlikte alanlar ön doldurulur**; diğer sonuçlarda kullanıcı **Bilgileri Kullan** seçer. Hiç sonuç yoksa ham metindeki ilk satır tahmin olarak doldurulur. Kayıt otomatik kaydedilmez; yönetici bilgileri kontrol ederek **Kaydet** seçer.
- Seçilen kapak JPEG'e küçültülür ve **yönetici tarafından kaydedildiğinde** Supabase Storage'a yüklenir; kayıt bütün ziyaretçilerde aynı kapakla görünür. Cihazda URL/önizleme geçicidir.
- **Supabase Auth e-posta/parola**, `admin_users` sunucu tablosu ve **PostgreSQL Row Level Security (RLS)** ile sadece yönetici INSERT/UPDATE/DELETE gerçekleştirebilir. Yetki sadece arayüzde düğme gizlemeye dayanmaz.
- Ziyaretçiler hiçbir hesap açmadan kitapları görüntüleyebilir, arayabilir ve satın alma öncesi mükerrerlik kontrolü yapabilir. **Yönetici → Paylaş** düğmesi `?view=1` biçiminde salt okunur bağlantı üretir. Bu sayfada yönetici girişi ve düzenleme düğmeleri gizlenir.
- Bulut açıkken cihazlar **ortak çevrimiçi katalog** üzerinden kitapları senkronize eder. Çevrimdışı son görülen kopya açılabilir; **çevrimdışıyken düzenleme/kayıt yapılamaz**.
- Önceki ISBN barkod kontrolü, ISBN doğrulaması, kitap durumu, seri ayrımı, alışveriş araması, JSON/CSV yedekleme ve PWA özellikleri korunmuştur.

## Zorunlu bulut kurulumu (gerçek admin/veri güvenliği için)

**GitHub Pages statik bir web barındırma hizmetidir. Tek başına kullanıcı rolleri, ortak veri veya güvenli yetki denetimi sağlayamaz.** Bu sürümde güvenlik ve ortak katalog için ayrı bir **Supabase projesi** kurulması gerekir.

1. [supabase.com](https://supabase.com) sitesinde proje açın. **Project URL** ve **Publishable key / anon key** bilgilerini projenin Dashboard'undan alın.
2. Supabase **SQL Editor** ekranında dosyadaki `supabase/01_schema_rls.sql` SQL'inin tamamını proje sahibi yetkisiyle çalıştırın. Bu işlem `public.books`, `public.admin_users`, RLS politikaları ve `kitap-kapaklari` Storage bucket'ını oluşturur.
3. Supabase Dashboard → **Authentication → Users** bölümünde sadece kendiniz için bir kullanıcı oluşturun (e-posta/parola). Kullanıcının **UUID** değerini kopyalayın. Ziyaretçiler için kullanıcı oluşturmayın.
4. **SQL Editor** üzerinden (UUID'yi gerçek kullanıcı UUID'siyle değiştirerek) şu sorguyu çalıştırın:

   ```sql
   insert into public.admin_users(user_id)
   values ('YONETICI_KULLANICI_UUID');
   ```

5. Projedeki `assets/cloud-config.js` dosyasını açın. **Yalnızca** `url` alanına Project URL, `anonKey` alanına **publishable / anon** anahtarını yazın. `service_role`, `sb_secret_...` veya herhangi bir özel anahtar, **e-posta ya da yönetici parolası** kesinlikle dosyalara yazılmamalı.
6. Proje dosyalarını GitHub'a yükleyin (aşağıdaki kurulum). Site üzerinden **Yönetici Girişi** yapın. Supabase'de yönetici olarak tanımlanmış e-posta ve parolayı girin.
7. **Yedekle ve Aktar → Eksik Başlangıç Kitaplarını Ekle** seçeneğine basın. 57 kitap boş kataloğa aktarılır. Bu işlem mevcut kitapları silmez; daha önce eklenenleri mükerrerlik kontrolünden geçirir.
8. Başkalarıyla paylaşmak için **↗ Paylaş → Bağlantıyı Kopyala** seçin. Paylaşılanlar sadece okuma ve arama yapabilir.

**Kurulum yapılmazsa uygulama yalnızca 57 kitaplık örnek kataloğu salt okunur biçimde gösterir.** Bu güvenli bir varsayılandır; yalnızca tarayıcıdaki bir admin parolasıyla sahte yetki oluşturulmaz.

**Gizlilik / bağlantının kapsamı:** Supabase politikası kitap listesini `anon` rolüne de okuma izniyle açar. `?view=1` bağlantısı erişimi kısıtlayan **gizli bir davetiye değildir**; ana siteyi bilen veya bulan herkes kitabın tüm kayıt verisini okuyabilir. `notlar`, `raf` gibi alanlarda gizli adres, kimlik, telefon vb. bilgileri saklamayın. Sadece davet edilen hesaplara özel görüntüleme istenirse ayrıca viewer hesabı ve SELECT RLS kısıtı tasarlanmalıdır.

## GitHub Pages'e dağıtım

1. GitHub'da örneğin `taisoft-kitapligim` deposu oluşturun.
2. ZIP dosyasından çıkan **proje klasörünün içindeki dosyaları** depo ana dizinine yükleyin (`index.html`, `assets`, `supabase`, `.github`, `sw.js` vb.). `cloud-config.js` düzenlenmiş olmalı.
3. GitHub deposunda **Settings → Pages → Build and deployment → Source → GitHub Actions** seçin.
4. `Actions` sekmesinde mevcut `.github/workflows/deploy.yml` işleminin bittiğini doğrulayın. Gerçek site URL'sini **Settings → Pages** bölümünden alın.
5. Kişisel yöneticilik için siteyi `https://.../taisoft-kitapligim/`, görüntüleme için `https://.../taisoft-kitapligim/?view=1` adresinde açın. URL yalnızca örnektir; deponuzun gerçek adresini kullanın.

**v1.0 verileri:** v1.0'da tarayıcınıza yaptığınız kayıtlar yerel olarak durur ancak yeni güvenli bulut koleksiyonuna otomatik **aktarılmaz**. v1.0'da önce **JSON yedeği indirip**, v2.0 bulut girişinden sonra **Yedekle ve Aktar → İçe Aktar** ile yükleyin. Bulut açıkken JSON/CSV dışa ve içe aktarma yalnızca yöneticide görünür.

## Telefon ve Windows'a yükleme

| Platform | Yöntem |
| --- | --- |
| Windows 10/11 | Chrome / Edge → siteyi aç → uygulama yükle (PWA) |
| Android | Chrome → menü → **Uygulamayı yükle** veya **Ana ekrana ekle** |
| iPhone / iPad | Safari → **Paylaş → Ana Ekrana Ekle** |

Bu PWA'dır; Windows EXE, Android APK veya iOS IPA dosyası **değildir**. OCR, kamera, oturum ve senkronizasyon için HTTPS ve uygun tarayıcı izinleri gerekir. iPhone'da bazı HEIC görüntüleri doğrudan desteklenmeyebilir; ekran görüntüsü PNG veya JPEG tercih edin.

## Dış hizmetler ve sınırlamalar

- **OCR:** Tesseract.js `6.0.1`, jsDelivr CDN, Türkçe ve İngilizce dil dosyaları. Taramada görüntü tarayıcıda işlenir; kapaktan okunan kelimeler çevrimiçi katalog sorgusunda Open Library'ye iletilir. Yüklenen kapak ancak yönetici kaydı onayladığında Supabase Storage'a aktarılır.
- **Katalog:** Open Library verileri her baskıyı kapsamayabilir. Özellikle ISBN kapakta basılmıyorsa katalogda önerilen ISBN o baskıyı temsil etmeyebilir. Yanlış öneri için **Bilgileri Kullan** seçmeyin veya formu elle düzeltin. Öneriler kesin kanıt değildir.
- **Kamera:** `capture="environment"` mobil cihazlarda işletim sistemi/tarayıcıya göre çalışır; çalışmazsa dosyadan ekran görüntüsü seçin.
- **Bulut:** Supabase ücretsiz/kotalı planları değişebilir. Sunucu kapalıyken veya çevrimdışı iken yenileme ve değişiklik yapılamaz.
- **Hesap:** Parola yalnızca Supabase Auth'a iletilir; kodda tutulmaz. Yönetici oturum belirteci tarayıcı `localStorage` alanında saklanır; ortak bilgisayarda yönetici çıkışı yapın.
- **Paylaşım:** Viewer modunda butonlar gizli olsa da gerçek kısıtlama SQL RLS politikalarıyla uygulanır. Bu dosyayı çalıştırmadan yalnızca arayüzü değiştirmek güvenli olmaz.

## Dosyalar

```text
index.html                  Yönetici / görüntüleyici arayüzü, fotoğraf ekleme ve OCR alanı
assets/app.js               Kayıt, paylaşım, oturum, fotoğraf, bulut senkronizasyonu
assets/cloud-config.js      Sizin proje URL ve public key yapılandırmanız
assets/cloud.js             Supabase REST / Auth / Storage istemcisi
assets/cover-logic.js       OCR/ISBN temizleme ve kitap önerilerinin puanlanması
assets/logic.js             Temel mükerrerlik, ISBN ve CSV iş kuralları
assets/seed-data.js         57 kitaplık örnek/başlangıç kataloğu
assets/covers/              57 kapak küçük görseli
assets/styles.css           Duyarlı arayüz / koyu tema
sw.js                       PWA servis çalışanı / çevrimdışı önbellek
manifest.webmanifest        PWA tanımı
supabase/01_schema_rls.sql  RLS, rol tablosu ve güvenli kapak yükleme kuralları
tests/                      Mantık, kapak algılama ve bulut istemcisi testleri
.github/workflows/          GitHub Pages yayınlama
```

## Yerel geliştirme ve testler

```bash
python -m http.server 8000
# tarayıcı: http://localhost:8000
node tests/test-logic.cjs
node tests/test-cover.cjs
node tests/test-cloud.cjs
```

`file://` protokolünde PWA servis çalışanı ve bazı API'ler çalışmaz. Bulut ve OCR için gerçek bağlantı gerekir. Testler saf mantık/mocked HTTP davranışlarını doğrular; **gerçek Supabase hesabı, gerçek cihaz ve OCR doğruluğu için uçtan uca test yapılmadıysa bunlar ayrıca doğrulanmalıdır.**

**Görsel hakları:** Kapak ve Tai_Soft logo görselleri yüklenen/türetilen referanslardan alınmıştır. Kitap kapakları yayınevi ve tasarım sahiplerinin haklarına tabi olabilir. Genel GitHub deposunda yayımlama öncesi hakları gözden geçirin.
