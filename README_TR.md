# Tai_Soft Kitaplığım v3.0 — GitHub Pages + GitHub Yönetici Yetkisi

**Windows / Android / iPhone · PWA · 57 başlangıç kitabı · Kapaktan OCR**

Bu sürümde **Supabase, SQL dosyası, ayrı veritabanı ve barındırılan sunucu yoktur.** Katalog `data/books.json` dosyasında tutulur; GitHub Pages bu dosyayı ziyaretçilere salt okunur sunar. Yönetici, kendi GitHub hesabına ait **fine-grained personal access token** (PAT) ile GitHub REST API üzerinden düzenleme yapar. Yetki GitHub hesabı ve deponun **Contents: Read and write** izniyle denetlenir. Ziyaretçiler düzenleme yapamaz.

> **Önemli fark:** Bu, GitHub kullanıcı adı/parolası ile sitede doğrudan OAuth oturumu açmak **değildir**. GitHub Pages statik barındırma hizmeti, güvenli OAuth kod değişimi için gereken bir sunucu sağlamaz. Ek sunucu olmadan yönetici düzenlemesi için depo ile sınırlandırılmış fine-grained PAT kullanılır. GitHub hesabı parolanızı **asla** uygulamaya girmeyin.

## 1. GitHub'a yayınlama

1. GitHub'da tercihen `taisoft-kitapligim` adlı **public** depo oluşturun. [Yeni depo oluştur](https://github.com/new)
2. İndirdiğiniz ZIP içindeki **`TaiSoft_Kitapligim_GitHub/` klasörünün içeriğini** (`index.html`, `assets/`, `data/`, `.github/`, `sw.js`, vb.) doğrudan deponun kök dizinine yükleyin. Klasörü tek başına üst dizin olarak bırakmayın. `.github/workflows/deploy.yml` dosyasının da yüklendiğini doğrulayın.
3. Depoda **Settings → Pages → Build and deployment → Source: GitHub Actions** seçin. `main` dalına yapılan commit sonrası iş akışı siteyi yayınlar.
4. URL (örnek): `https://KULLANICI.github.io/taisoft-kitapligim/`.
5. Normal `kullanici.github.io/REPO/` adresinde uygulama GitHub kullanıcı adını ve depo adını otomatik algılar. **Özel alan adı**, farklı depo ya da **organizasyon** hesabında `assets/config.js` dosyasını düzenleyin:

```js
window.TAI_CONFIG={
  githubOwner:'GITHUB_SAHIBI',
  githubRepo:'taisoft-kitapligim',
  githubBranch:'main',
  githubAdminLogin:'YONETICI_GITHUB_KULLANICISI'
};
```

Bu dosyaya **token, parola veya başka gizli anahtar yazmayın**. `githubAdminLogin` boş bırakılırsa `githubOwner` yönetici kabul edilir.

## 2. GitHub yöneticisi olarak oturum açma

1. GitHub hesabınıza giriş yapın. [Fine-grained token oluşturma](https://github.com/settings/personal-access-tokens/new) sayfasını açın.
2. `Resource owner`: kitaplık deposuna sahip GitHub kullanıcı hesabınız (organizasyonsa ilgili organizasyon). `Repository access`: **Only select repositories** → yalnızca kitaplık deponuz.
3. `Repository permissions`: **Contents → Read and write**. `Metadata → Read` GitHub tarafından otomatik verilir. **Administration, Actions, Secrets, Workflows gibi başka yazma yetkileri vermeyin.** Kısa bitiş tarihi seçin.
4. Oluşturulan token'ı **güvenli biçimde** kopyalayın. Kimseyle paylaşmayın; GitHub deposuna, ekran görüntüsüne, uygulama kaynak koduna veya sohbet mesajına yapıştırmayın.
5. Uygulamayı kendi cihazınızdan (HTTPS GitHub Pages adresi) açın → **Yönetici Girişi** → token'ı girin → **GitHub ile Yetkilendir**.
6. Uygulama GitHub `/user` endpoint'i ile kullanıcıyı doğrular ve yapılandırılmış `githubAdminLogin` ile karşılaştırır. Her yazma işleminde GitHub, token'ın ilgili depoya yazma yetkisini ayrıca denetler. **Depo sahibi/izin vermediğiniz hesaplar düzenleme yapamaz.**
7. **Yönetici · Çıkış** token'ı uygulama belleğinden siler. Sayfa yenilendiğinde veya PWA kapatıldığında yeniden girmeniz gerekir; token `localStorage`, GitHub Pages kodu veya `data/books.json` içine kaydedilmez.

> `401`: token yanlış veya süresi bitmiş olabilir. `403`: yazma izni, organizasyon onayı ya da GitHub API limiti sorunu olabilir. `404`: depo/dal/dosya yolu veya token erişimi yanlış olabilir. Korunan `main` dalı doğrudan commit'e izin vermiyorsa depo kurallarını gözden geçirin.

## 3. Paylaşılan kitaplık — yalnızca görüntüleme

Herkese göndereceğiniz bağlantı:

```
https://KULLANICI.github.io/taisoft-kitapligim/?view=public
```

Bu bağlantı **yalnızca Kitaplığım** sayfasını, kitap adlarını, kapakları, ISBN/seri bilgilerini ve arama araçlarını gösterir. **Yeni Kitap**, **Düzenle**, **Sil**, **Yedekle/İçe Aktar**, **Alacaklarım** ve **Yönetici Girişi** düğmeleri yoktur. `view=public` düğmeleri gizleyen bir kolaylık seçeneğidir; gerçek düzenleme güvenliğini GitHub'ın repo yazma yetkisi sağlar.

**Güvenlik sınırı:** GitHub Pages ve `data/books.json` herkese açıktır; bu nedenle bu dosyaya asla gizli bilgi yazmayın. Uygulama kayıtlarını yayınlamadan önce `notes`, `shelf` ve `wishlist` bilgilerini siler. Yöneticinin özel notları, raf adları ve Alacaklarım listesi sadece ilgili tarayıcıdaki yerel depolamada tutulur. Bunlar **diğer cihazlarla otomatik senkronize olmaz** ve aynı cihazı kullanan kişiler tarafından görülebilir; güvenli kişisel cihaz kullanın. Başka cihazda bu özel verileri kullanmak için JSON yedeğini güvenli şekilde aktarın.

## 4. Kitap ekleme — kapak ekran görüntüsünden otomatik bilgi alma

1. Yönetici girişi yapın → **Kitap Ekle**.
2. Kitabın kapak fotoğrafını veya ekran görüntüsünü **PNG, JPEG, WebP** olarak seçin (PC'de Ctrl+V ile yapıştırabilirsiniz).
3. **Tesseract.js OCR** tarayıcı içinde kapaktaki metni okur (ilk kullanımda OCR kütüphanesi ve Türkçe/İngilizce dil verisi internetten indirilebilir). Görsel Open Library'ye gönderilmez; tanınan metin sorguya dönüştürülür.
4. Başlık/yazar önerileri Open Library sonuçlarıyla eşleştirilir; belirsiz sonuçları **siz seçersiniz**. ISBN mevcutsa kontrol edilir. **Otomatik doldurma doğruluk garantisi değildir; kaydetmeden önce inceleyin.**
5. **Kaydet** ile kitap verileri GitHub deposundaki `data/books.json` dosyasına commit edilir. Seçilen kapak küçük WebP/PNG dosyası olarak `assets/covers/upload-...` yoluna kaydedilir (katalog kitapları için). Kitabın ve kapağın GitHub Pages'de görünmesi yayının güncellenmesinden sonra olabilir.
6. **Alacaklarım** listesindeki görseller, bu listeyi herkese açık GitHub deposuna sızdırmamak için GitHub'a yüklenmez.

## 5. Veri yönetimi ve yedekleme

- **GitHub kataloğu**: sadece kitaplıkta olan/okunan/ödünç verilen kitaplar. GitHub API'ye yapılan her değişiklik commit oluşturur, depo geçmişinden geri alınabilir.
- **Özel yerel veriler**: Alacaklarım, kişisel notlar, raf bilgileri. Yalnızca yönetici tarayıcısının `localStorage` alanına yazılır. Cihaz değiştirirken **JSON dışa aktarımını** kullanın.
- **Yedekleme**: Yönetici → Yedekle ve Aktar → JSON / CSV. JSON kişisel bilgileri de içerir; koruyun. JSON/CSV içe aktarma yeni kayıtları ekler, mevcut ISBN/başlıkları birleştirir.
- **57 kitaplık başlangıç**: İlk kurulumda `data/books.json` zaten 57 kitapla gelir. **57 Başlangıç Kitabını GitHub'a Yükle** yalnızca kataloğu sıfırlamak isterseniz kullanın.
- **Çevrimdışı**: En son görüntülenen katalog önbellekte kullanılabilir. GitHub'a kayıt eklemek/düzenlemek ve OCR için internet gerekir. Güncel kitap listesinin gelmesi GitHub Pages yayınına bağlıdır.
- **Veri büyüklüğü**: Bu sürüm tek JSON dosyasına yazar; çok büyük koleksiyonlar için sayfalama veya farklı sunucu mimarisi gerekebilir. GitHub API çağrı/commit sınırlarına tabidir.

## 6. Windows, Android ve iPhone

Uygulamayı HTTPS üzerinden GitHub Pages adresinde açın. Windows'ta Edge/Chrome **Uygulamayı yükle**, Android'de Chrome **Ana ekrana ekle / Uygulamayı yükle**, iPhone'da Safari **Paylaş → Ana Ekrana Ekle**. Kamera ile barkod okuma tarayıcının `BarcodeDetector` desteğine bağlıdır; desteklenmiyorsa ISBN elle girilebilir.

## 7. Klasör ve testler

```
TaiSoft_Kitapligim_GitHub/
├─ index.html
├─ assets/
│  ├─ app.js                 # arayüz, kitap ekleme/OCR
│  ├─ cloud.js               # GitHub API + admin + özel yerel kayıtlar
│  ├─ config.js              # yalnızca açık GitHub repo bilgisi
│  ├─ logic.js               # ISBN, kitap eşleştirme, CSV
│  ├─ cover-ocr.js           # OCR sonrası kitap eşleştirme
│  ├─ seed-data.js           # ilk 57 kitap
│  ├─ covers/                # ilk kapaklar; yeni kapaklar git commit olur
│  └─ ...
├─ data/books.json           # herkese açık kitaplık (57 kitapla başlar)
├─ .github/workflows/deploy.yml
├─ sw.js
├─ manifest.webmanifest
├─ tests/test-logic.cjs
├─ tests/test-github.cjs
├─ tests/test-ocr.cjs
└─ README_TR.md
```

Node.js kurulu bilgisayarda terminalden:

```bash
node tests/test-logic.cjs
node tests/test-ocr.cjs
node tests/test-github.cjs
```

Statik önizleme için `python -m http.server 8000` ardından `http://localhost:8000/`. GitHub depo ayarları localhost'ta otomatik algılanmaz; canlı admin testi için `assets/config.js` değerlerini belirtin.

**Test kapsamı:** Mantıksal kitap kontrolü, 57 başlangıç kitabı, Türkçe başlık eşleştirme, OCR eşleştirme yardımcıları, GitHub API sahte cevaplarıyla kimlik doğrulama/yanlış kullanıcı, eşzamanlı yazma çakışması, katalog yazma, özel verilerin ayrıştırılması, token'ın saklanmaması ve GitHub kapak gönderimi. **Gerçek GitHub token'ı, GitHub Pages canlı yayını ve fiziksel Android/iPhone cihaz testi bu pakette yapılmadı**; canlıya aldıktan sonra kontrol edin.

## GitHub güvenlik ve referans bağlantıları

- [GitHub fine-grained token yönetimi](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [GitHub Contents REST API / dosya oluşturma ve güncelleme](https://docs.github.com/en/rest/repos/contents)
- [GitHub Pages yayını](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

**Tai_Soft Kitaplığım** — kişisel kitap arşivi yönetimi ve mükerrer satın almayı önleme.
