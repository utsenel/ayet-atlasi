# V5.1 — Graf üzerinden açılış ve keşif

10 Aralık 2026. Arayüz sürümü `0.5.1`; anlam verisi `2026.12.10.5-b0cdec3bf987a0e6` olarak korunmuştur.

## Kullanıcı isteği

Graf ilk açılan sayfada daha güzel, kullanışlı ve merak uyandıran biçimde sunulmalı. İnceleme graf üzerinden devam etmeli.

## Uygulanan deneyim

- İlk açılış ve ayete doğrudan bağlantı **bağlantı haritasını** açar. Okuma, kavram ve kapsam sekmeleri haritanın altında erişilebilir.
- Dört başlangıç sorusu mevcut veriyle hazırlanmıştır: haber/güven (49:6), Yûsuf’un rüyası (12:4), gemi olayı (18:71) ve duygular/adalet (5:8).
- Düğüme veya çizgiye dokunmak merkez ayeti değiştirmeden ilgili anlamı ve birlikte okuma gerekçesini önizler. **Bu ayetten devam et** merkezi değiştirir.
- Masaüstünde yan panel, mobilde kapatılabilir alt panel kullanılır. Mobil işlem düğmeleri görünür bir alt alanda tutulur.
- **Gerekçe ve Arapça dayanak**, mevcut iki önerme/kanıt/kapsam/kaynak ayrıntılarını açar. Aynı ayet çiftinin farklı anlam yönleri korunur.
- Keşif geçmişi ve geri dönüş mevcuttur. Bu iz gezinme geçmişidir; yeni ayet ilişkisi veya mantıksal sonuç üretmez.
- Mobilde dört, geniş ekranda en fazla altı komşu gösterilir. Kalan seçili ilişkiler sayfalanır. Mevcut motorun 30 komşuluk üst sınırı korunur; ekrandaki sayı “seçili bağ” olarak etiketlenir.
- Yakınlaştırma (%80–160), büyütülmüş görünüm, sürükleme ve ortalama bulunur. Yakınlaştırılmamış mobil graf sayfanın normal kaydırılmasını korur.
- Düğümler gerçek HTML düğmeleridir; Enter/Space, görünür klavye odağı ve en az 44 px kontroller kullanılabilir. Azaltılmış hareket tercihi desteklenir.
- Kaynak atfı, editoryal model ve Türkçe meal kaynağı ayrı gösterilir. Yeni semantik kayıt veya dekoratif bağlantı üretilmemiştir.

## Doğrulama

**`npm test`: 129 / 129 geçti.** Arapça kaynak, V3/V4/V5 snapshot kimlikleri, mevcut graf motoru ve kişisel inceleme davranışları değişmedi. Yeni JavaScript modüllerinin sözdizimi ve `git diff --check` temizdir.

Yönetilen tarayıcı önizlemesinde:

| Senaryo | Gözlenen sonuç |
| --- | --- |
| İlk açılış | Doğrudan Hucurât 6 grafı; okuma sekmesine geçiş gerekmiyor. |
| Masaüstü görünüm | Merkez ve dört komşu ilk ekranda; önizleme grafın yanında. |
| 390 px mobil çerçeve | İç belge 375 px, kaydırma genişliği 375 px; yatay sayfa taşması yok. Merkez ve dört komşu ilk görünümde. |
| Düğüm önizlemesi | Nisâ 94 seçildiğinde Hucurât 6 merkezde kaldı; gerekçe ve iki anlam yönüne erişildi. |
| Ayrıntıdan Escape | Modal kapandı, seçilen ilişki önizlemesi korundu. |
| Ayetten devam | Nisâ 94 merkeze geçti; harita açık kaldı. |
| Geri dönüş | Masaüstü geri düğmesi ve mobil geçmiş üzerinden Hucurât 6'ya dönüldü. |
| Başlangıç ve klavye | Yûsuf başlangıcı Enter ile açıldı; 12:100 ve 12:5 gerçek komşuları görüldü. |
| Yakınlaştırma ve sürükleme | %120, 40 px / 20 px kaydırma ve %100'e ortalama doğrulandı. |
| Mobil sayfalama | Mâide 8'de 1–4 / 9'dan 5–8 / 9'a geçildi. |
| Kaynak sunumu | Mâide 8 — A‘râf 159 önizlemesinde kaynak statüsü ve QuranEnc meal atfı ayrı görüldü. |
| Boş durum | Nâs 6 merkezde korundu; kayıtlı anlam bağı bulunmadığı ve bağlam/dil inceleme seçenekleri gösterildi. |
| Mobil panel | Devam/dayanak düğmeleri görünür; kapatma çalışıyor. |

İlk ekran denetiminde üstteki sekme ve açıklamaların grafı aşağı ittiği görüldü. Sekmeler haritanın altına taşındı; mobil başlık ve başlangıç soruları kısaltıldı. Son yerleşim bu somut gözlemden sonra yeniden incelendi.

Bir mobil `waitFor` çağrısında tarayıcı çalışma zamanı zaman aşımı verdi; aynı tanılama düğmeyi görünür buldu, ekran görüntüsü ve sonraki etkileşimler başarılıydı. Bu araç engeli ayrıca raporlandı; uygulama hatası olarak değerlendirilmedi.

Mobil denetim için kullanılan geçici HTML son kaynak ve dağıtım paketinden çıkarıldı. Derlenmiş Worker varlık denetimi yeni CSS ve JS modülünü de kapsar. Yayın sahibine özel erişimi korur; canlı hesapta deneme veri yazımı yapılmaz.

Son `npm run build` ve `npm run validate:worker` başarılıdır. Son paket 29 varlık, 7.745.055 bayt Worker ve 5.794.752 bayt gzip Worker içerir. Üretilen büyük V4 veri dosyası Git dışında aynı ham kaynaklardan yeniden oluşturulur; yeni UI dosyaları kaynak deposunda tutulur.

## Dosya sorumlulukları

`app/graph-explorer.mjs` mevcut ilişkilerin görünümü ve sürükleme etkileşimidir. `app/graph-explorer.css` bu görünümün yerleşimidir. `app/atlas-ui.mjs` merkez/önizleme/geçmiş durumunu mevcut okuma ve kaynak incelemesine bağlar. Veri ve domain modülleri değiştirilmemiştir.
