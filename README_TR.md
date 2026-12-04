# Tai_Soft Kitaplığım — Akıllı Kitaplık ve Tekrar Satın Alma Uyarıcısı

**Sürüm:** 1.0 · **Hazırlanma:** 04.12.2026 · **Dağıtım:** GitHub Pages / PWA

Tai_Soft logolu, Türkçe arayüzlü, kurulum gerektirmeyen bir **Progressive Web App**. Windows, Android ve iPhone'da tarayıcıdan açılır; desteklenen tarayıcılarda cihaza uygulama gibi yüklenebilir.

## Özellikler

- Yüklenen kitap kolajından elle kontrol edilerek derlenen **57 tekil kitap** ve 57 küçük kapak önizlemesi.
- Kitap adı, ISBN-10/13 veya yazarla **satın alma öncesi mükerrerlik uyarısı**.
- Türkçe karakter farklarına dayanıklı arama (`Ş`/`s`, `ı`/`i`), yaklaşık başlık eşleştirmesi ve **seri/cilt uyarısı**.
- Kitap ekleme, düzenleme, silme; birden çok kopya sayısı; raf, yazar, yayınevi, baskı notları.
- **Kitaplığımda, Okuyorum, Okudum, Ödünç verdim, Alacaklarım** durumları.
- ISBN kontrol basamağı doğrulaması; internet olduğunda **Open Library** kataloğundan ISBN ile bilgi alma.
- Desteklenen tarayıcılarda **barkod/kamera tarama** (destek yoksa manuel ISBN girişi).
- Kitapyurdu ve D&R için çevrimiçi mağaza arama bağlantıları (satın alma uygulama içinde gerçekleşmez).
- Çevrimdışı kitaplık erişimi için Service Worker; koyu/açık tema; masaüstü ve mobil tasarım.
- JSON yedekleme/içe aktarma, Excel uyumlu UTF-8 CSV dışa/içe aktarma; içe aktarmada mükerrer kayıtları atlama.

## GitHub Pages'e yayınlama

1. GitHub hesabınızda örneğin `taisoft-kitapligim` isimli **yeni bir depo (repository)** oluşturun.
2. Bu ZIP dosyasını açın ve **klasörün içindeki tüm dosya ve klasörleri** deponun en üst dizinine yükleyin (`index.html`, `assets/`, `.github/`, `sw.js` vb.). `.github` adlı gizli dizinin de yüklenmesine dikkat edin.
3. Varsayılan dalı **main** olarak ayarlayın; `Settings → Pages → Build and deployment → Source` kısmından **GitHub Actions** seçin.
4. `Actions` sekmesinde `GitHub Pages - Tai_Soft Kitapligim` dağıtımının başarıyla tamamlanmasını doğrulayın.
5. Uygulama adresiniz genellikle `https://KULLANICI_ADI.github.io/taisoft-kitapligim/` şeklindedir. Gerçek URL'yi `Settings → Pages` sayfasından kopyalayın.
6. **İlk açılışta internet gerekir.** Sonrasında uygulama dosyaları önbelleğe alındığı sürece katalog çevrimdışı çalışabilir.

> Alternatif: `Settings → Pages → Deploy from a branch → main / (root)` yöntemiyle de çalışır. GitHub Actions ve branch dağıtımını aynı anda açmayın.

## Kurulum (cihazlar)

| Cihaz | Yükleme yolu |
|---|---|
| Windows 10/11 | Microsoft Edge/Chrome ile siteyi açın → adres çubuğundaki uygulamayı yükle simgesi veya menü → **Bu siteyi uygulama olarak yükle** |
| Android | Chrome ile siteyi açın → menü → **Uygulamayı yükle** / **Ana ekrana ekle** |
| iPhone/iPad | Safari ile siteyi açın → **Paylaş** → **Ana Ekrana Ekle** → Ekle |

**Önemli:** Bu proje Windows için bir `.exe`, Android için `.apk` ya da iPhone için App Store `.ipa` üretmez. Tarayıcıdan yüklenen ve ayrı pencerede çalışabilen **PWA** sunar. GitHub Pages bir statik barındırmadır; cihazlar arasında kendiliğinden hesap/veri senkronizasyonu sunmaz.

## Verilerin tutulması ve cihazlar arası aktarım

Kitaplar browser **localStorage** alanında, o cihazın tarayıcı/profiline bağlı olarak saklanır. Tekrar yükleme ve normal kapatıp açmadan sonra korunur; tarayıcı verilerinin silinmesi, gizli mod veya başka cihazda açmak farklı/boş kayıtla sonuçlanabilir. İlk kuruluma 57 kitap girilidir. Düzenli **JSON yedeği** almak önemlidir.

Bilgisayarda **Yedekle ve Aktar → JSON Yedeği İndir**, dosyayı telefonunuza gönderin, telefonda aynı menüde **İçe Aktar** ile ekleyin. Var olan kitaplar korunur; yeni kayıtlar eklenir, tekrarlar atlanır. Bu **manuel aktarım** olup otomatik bulut senkronizasyonu değildir. Hassas kitaplık bilgilerini veya JSON yedeğinizi herkese açık GitHub deposuna yüklemeyin.

## ISBN ve katalog güvenilirliği

- Görsel yalnızca **kapakları** gösterir; ISBN, satın alma tarihi, fiziksel adet, yayınevi gibi veriler belirlenemez. ISBN'ler bu nedenle **uydurulmamış, boş bırakılmıştır**.
- Bazı kitapların başlık/yazarları görselden yorumlanmıştır. Özellikle **Anatomi** kaydı, yazar bilgisi doğrulanması için işaretlidir. Diğerlerinin de baskı/seri bilgilerinin kullanıcı tarafından kontrol edilmesi önerilir.
- Kolajda aynı kapaklar iki kez görünse bile **tek kitap** eklenmiştir; bu, fiziksel olarak iki adet olduğu anlamına gelmez.
- ISBN ile bilgi alma Open Library'nin genel arama API'sine bağlıdır ve internet gerektirir. Kayıt bulunmaması veya API hatası elle girişi engellemez.
- Barkod tarama, işletim sistemi + tarayıcı destekliyorsa çalışır. Desteklenmeyen cihazlarda manuel ISBN girilebilir.
- Yaklaşık başlık eşleşmeleri **uyarıdır**, satın alınacak baskı/cilt için kesin karar yerine geçmez.

## Yerelde test

Proje klasöründeyken Python 3 varsa:

```bash
python -m http.server 8000
```

Sonra `http://localhost:8000/` adresini açın. PWA'nın servis çalışanı `file://` protokolünde çalışmaz.

JavaScript iş kuralı testleri için Node.js 18+:

```bash
node tests/test-logic.cjs
```

## Dosyalar

```text
index.html              Türkçe arayüz
assets/styles.css       Uyarlanabilir tema ve tasarım
assets/app.js           UI, kayıt, uyarı, içe/dışa aktarma
assets/logic.js         ISBN, eşleştirme, CSV, tekrar filtreleme
assets/seed-data.js     Başlangıçtaki 57 kitap
assets/covers/          Kitap kolajından çıkarılmış küçük önizlemeler
assets/tai-soft-logo.png  Önceki Tai_Soft tasarımından kırpılmış logo
assets/icon-*.png       Windows/Android/iOS PWA ikonları
manifest.webmanifest    PWA meta bilgileri
sw.js                   Offline cache
.github/workflows/deploy.yml  GitHub Pages dağıtımı
tests/test-logic.cjs    İş kuralı testi
```

## Test ve uyumluluk durumu

Node.js mantık testleri (57 kitap, ISBN, Türkçe arama, seri/cilt eşleştirme, CSV/JSON veri biçimi), dosya varlığı ve Service Worker önbellek listesi statik olarak doğrulanmıştır. Bu teslimatta gerçek Windows, Android ve iPhone cihazlarında uçtan uca yükleme testi yapılmamıştır; barkod, indirme ve PWA yükleme davranışı tarayıcıya göre değişebilir.

## Kod ve görsel hakları

Kod MIT lisansı ile sunulmuştur. Tai_Soft logo görseli ve kitap kapağı küçük görselleri kullanıcının sağladığı ve önceki Tai_Soft tasarımındaki görüntülerden türetilmiştir. **Kitap kapaklarının ve marka işaretlerinin hakları ilgili hak sahiplerine aittir;** projeyi herkese açık GitHub deposuna yayınlamadan önce bu görselleri yayınlama izninizin kapsamını değerlendirin. İsterseniz `assets/covers/` klasörünü ve verideki `cover` alanlarını kaldırarak yalnızca metin başlığıyla yayınlayabilirsiniz (bu durumda Service Worker önbellek listesini de güncelleyin).

## Geliştirme notları

- Veri kalıcılığında `localStorage` kullanılır; büyük koleksiyonlarda IndexedDB veya güvenli kullanıcı hesabı/veritabanı eklenebilir.
- Yeni sürüm dağıtıldığında `sw.js` içindeki `CACHE` sabitini değiştirerek offline varlıkların yenilenmesini sağlayın.
- Her cihaza otomatik senkronizasyon istenirse kimlik doğrulamalı bir backend ve senkronizasyon çakışması çözümü gerekir. GitHub Pages tek başına bunu sağlamaz.
