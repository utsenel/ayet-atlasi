# Âyet Atlası tasarım sistemi

## Görsel yön

Keşfin merkezinde gerçek sûre ve ayet bağlantıları bulunur. Harita, sıcak kâğıt üzerinde çivit çizgileri ve okunaklı düğümlerle gösterilir. Ayet okuma penceresi ekranın en sakin yüzeyidir.

## Renk ve yazı

- Kâğıt `#f7f3e8`, okuma yüzeyi `#fffdf7`, metin `#18243a`.
- Anlam bağı `#3448a3`, düz çizgi. Analitik bağ `#9a4e22`, kesik çizgi. Katman adı metin olarak da görünür.
- Türkçe arayüz Source Sans 3, Arapça metin Noto Naskh Arabic. Yazı tipleri yerel sunulur ve SIL Açık Yazı Tipi Lisansı bildirimleriyle dağıtılır.
- Gövde metni 16 piksel tabanlıdır. Okuma penceresinde Arapça metin daha büyük ve rahat satır aralığıyla dizilir.

## Yerleşim ve etkileşim

- Masaüstünde graf ve gerekçe yan yana durur. Telefonda gerekçe grafın veya listenin ardından gelir.
- Seçilen bağlantı şekil, kenarlık ve metinle işaretlenir. Okuma ayrı bir eylemdir.
- Görünür klavye odağı, en az 44 piksel eylem hedefi ve azaltılmış hareket tercihi temel kurallardır.
- Gerekçe, birlikte okuma kazancı, fark ve kapsam bilgileri ayet metninden ve kaynak bildiriminden ayrılır.

## Atlas ile araştırma arasındaki geçiş

Ana gezinme Kur’an grafı, Sûreler, Ayet grafı, Araştırma ve Hikâyeler arasında geçiş sağlar. Tablet ve telefonda gezinme en alttadır. Grafikten veya mealden açılan araştırma, ilgili ayeti gösterir. Ayet grafına dönüş bağlantısı mevcut ayeti, geçerli bağlantı kaydını ve katmanı taşır. Çalışma defterine not eklerken incelenen ayet otomatik olarak seçilir.

## Bütün Kur’an ve ayet araştırması

Kur’an grafında uzak görünüm sûreleri, yakın görünüm ayetleri verir. Daha fazla yakınlaşıldığında yer olan düğümlerde ayet numarasıyla birlikte kısa bir meal önizlemesi görünür. Grafın seçimleri sûre ve ayet menülerinden de yapılabilir. Görsel yakınlaştırma ilişki kanıtı üretmez; sadece kayıtlı anlam ve analitik bağlar çizilir. Ayet seçildiğinde meal bölümü grafın hemen altında açılır. Arapça metin aynı bölümde isteğe bağlı açılır. Masaüstünde bağlantı gerekçesi yan sütunda, mobilde mealin altında yer alır.

Ayet araştırması aynı sayfada açılır. Araştırma kavram, Arapça ifade ve ayet referansıyla arama yapar. Konu eşleşmeleri ayetin neden gösterildiğini ve tefsir bağlantısını sunar. Metin aramalarında ayetler ve ilgili anlam rotaları gösterilir. Ayet incelemesinde dayanaklar, kaynaklar ve notlar başlangıçta görünür. Yöntem sayfası çalışma ilerlemesini ve veri hazırlama adımlarını toplar. Hikâyeler, kıssaları ve tematik okumaları ayet, meal ve adım gerekçesiyle sunar.
