# V3 doğrulama kaydı

**Tarih:** 10 Aralık 2026. **Snapshot:** `2026.12.10.3-409b75e79bbb746f`.

## Otomatik kontroller

| Kontrol | Sonuç |
| --- | --- |
| JavaScript testleri (`npm test`) | **67 geçti, 0 başarısız** |
| Önceki Python backend regresyonları | **17 geçti, 0 başarısız** |
| Derlenmiş Worker uçtan uca kontrolü | Statik varlıklar, ontoloji, kimliksiz 401, gerçek yerel SQLite/D1 okuma-yazma, 404 geçti |
| Arapça bütünlüğü | 6.236 ayetin kaynak hash'i; bütün 1.058 anlam + 12.869 değini kanıtı birebir eşleşti |
| Türkçe girdiden bağımsızlık | Meal ve diğer Arapça dışı alanlar kaldırılınca aynı ontoloji hash'i |
| Sürümleme | Deterministik içerik hash'i ve atomik snapshot yazımı |
| RDF dışa aktarımı | Son graf **231.911 üçlü** olarak parse edildi |
| SHACL | Son grafın güncel Core kuralları geçti; aynı grafın bütün SPARQL kontrolleri bulgusuz |
| Kaynak şema | RDFS/OWL 231 üçlü; SHACL shapes 503 üçlü |
| Yapısal negatif örnekler | Yedi kusurlu örnek beklenen şekilde reddedildi |
| Kod / paket | `git diff --check` temiz; üretim Worker'ında yerel test kimliği yok; D1 migration pakette |

Tam SHACL koşusu dört yeni söz edimini eski enum listesinde buldu. Shapes güncellendikten sonra bütün Core kontrolleri yeniden geçti. Çapraz SPARQL denetimleri aynı dondurulmuş son graf üzerinde bulgusuz tamamlandı. Yapısal başarı, yorumların ilmî olarak onaylandığı anlamına gelmez.

## Gerçek tarayıcı denetimi

Managed preview üzerinde masaüstü ve **360 CSS piksel içerik genişliği** kullanıldı; yatay taşma yoktu. Arayüzde şu sonuçlar görüldü:

- Varsayılan Anlam grafı açıldı; Arapça kanıt, Türkçe roller ve bağlam karşılaştırması görünür.
- 49:6 anlamını kişisel reddetme ilişkili 17:36 bağlantısını kapattı ve toplam görünür kenar 8.917'den 8.916'ya indi.
- Sayfayı yeniledikten sonra ret kararı ve gerekçesi korunuyordu.
- Kararı sıfırlama, geçmişi silmeden bağlantıyı yeniden gösterdi.
- Adalet kavramı sorgusu ve ilişkili ayet listesi, kapsam durumları çalıştı.
- Yapılandırılmış, özgün Arapçaya bağlı yeni kişisel öneri kaydedildi; yeniden yüklemede görünür kaldı. Ortak 1.058 kaynak taslağı değişmedi; kişisel görünüm 1.059 oldu.
- Yeni snapshot'a geçince önceki snapshot'ın iki inceleme olayı ayrı geçmişte indirilebilir göründü; otomatik uygulanmadı.
- Aynı tarayıcıdaki önceki hesabın yerel cache'inin gösterilmesi kaldırıldı. Yazma sırasında sync ve 409 çatışması kod denetiminden geçti; API eşzamanlılık ve idempotency testleri başarılıdır.

Bu denemeler **yerel önizlemenin SQLite veritabanında** yapıldı. Kullanıcının üretim D1 verisine test anlamları yazılmadı. Önizleme için kullanılan geçici mobil çerçeve dosyası yayın paketinden çıkarıldı.

## Ayrı değerlendirilmesi gerekenler

Canlı Sites yayınının başarı durumu ve D1 tablolarının provision edilmesi yayın araçlarından ayrıca doğrulanır; bu dosya tarayıcıda son kullanıcının üretim hesabıyla yazma yapıldığı iddiası değildir. Gerçek haricî GraphDB sunucusu, üretici LLM, tam tefsir/hadis aktarımı, kapsamlı ilahiyat hakemliği, yük testi ve uygulama mağazası dağıtımı tamamlanmış sayılmaz.
