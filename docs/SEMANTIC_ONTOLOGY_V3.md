# V3: ayet ayet Arapça anlam ontolojisi

## Sonuç ve sınır

Bu sürüm, önceki seçili ayet atıflarının üzerine **anlam kayıtlarını** birinci sınıf varlık olarak ekler. 6.236 ayetin kimliği ve değişmemiş Arapçası vardır. 799 ayetin seçili ifadeleri 1.058 kayıtla modellenmiştir. 496 kayıt bu geliştirme sırasında yapılandırılmış editoryal taslak, 562 kayıt sınırları belirlenmiş Arapça dil kalıbının adayıdır. Bu, tam ayet yorumu veya uzman onayı değildir.

Snapshot: `2026.12.10.3-409b75e79bbb746f`. Kaynak Arapça hash'i: `ec9057e1788618c66ba28918f62900365aceee0bb1b01c802086961612beeba2`.

## Anlam modelinin birimi

| Alan | Ne saklar? |
| --- | --- |
| Ayet ve anlam kimliği | Tek bir ayetin bir veya birkaç ayrı ifadesi |
| Özne / yüklem / nesne | Kim, ne yapar veya hangi nitelikle belirtilir? |
| Kutupluluk | Olumlama ile olumsuzlamanın ayrımı |
| Kip / söz edimi | Emir, yasak, soru, dua, şart, anlatım, aktarılan söz vb. |
| Söyleyen ve muhatap | Yalnız çözülebildiği ölçüde konuşma rolleri |
| Bağlam | İlgili ayetler, koşul, alıntı, anlatı ve kapsam notu |
| Arapça kanıt | Özgün dizgede birebir pasaj + UTF-16 başlangıç/bitiş |
| Yöntem ve durum | Editoryal taslak, dil kuralı adayı veya kişisel öneri |

Arapça harekeler arama için türetilmiş görünümde sadeleştirilebilir; özgün metin değişmez. Emir/geçmiş zaman gibi ayrımlar gerektiğinde orijinal harekeli biçimle denetlenir. 112 sûrede veri kaynağının ilk ayete eklediği besmele öneki, ayete özel çıkarımda ayrıca ele alınır; kopyalanmış metin değişmez.

Kavram değinileri bir sözcüğün bulunmasını gösterir. Aynı kavramın iki ayette görülmesi, tek başına iki ayet arasında anlamsal kenar oluşturmaz. Çözülemeyen zamirin failine Allah, Kur’an veya kişi adı otomatik atanmaz.

## İlişki nasıl çıkarılıyor?

Derleme, benzer yüklem/nesne/kip/kutupluluk taşıyan yapılandırılmış önermeleri gruplar. Özne ve konuşma/koşul bağlamı da uyuşuyorsa **anlam yapısı karşılaştırması**; bunlar farklıysa farkı belirtilen **bağlam karşılaştırması** olur. Her kenar iki ayetteki anlam kaydı kimliklerini taşır. Son graf 2.514 anlam yapısı karşılaştırması ve 6.403 bağlam karşılaştırması içerir; 488 ayetin en az bir kenarı vardır.

Altı seçili editoryal köprü farklı eylem türlerinin birlikte incelenmesini sağlar. Bunlar tipli önerme eşitliği değildir. Örneğin 49:6 haberin belirli bir koşulda araştırılması, 17:36 bilgi olmadan peşinden gitmeme yasağı ile karşılaştırılır; iki kip ve koşul farkı korunur. 1:5 kulluk ifadesi ve 4:36 ibadet emri, farklı söz edimleri olarak kalır. 6:82 ile 31:13'te zulüm/şirk ayrımı mantıksal özdeşliğe çevrilmez.

Bu örneklerin makine kaydı, Arapça kanıtı ve gerekçesi [ontoloji dosyasında](../data/ontology.json) bulunur. Bunlar uygulamanın taslak çözümlemesidir; Diyanet'e veya başka müellife yeni yorum atfedilmez. Diyanet'in gerçek atıfları ayrı v2 katmanında kaynak ve pasajıyla korunur.

## Bir kez üretme, sonradan iyileştirme

1. Arapça korpusu ve sürüm/hash bilgisini koru.
2. İncelenecek ayette ayrı ifadeleri kanıt aralıklarıyla anotasyonla; gerekiyorsa kavram/yüklem sözlüğünü genişlet.
3. `build-ontology.mjs` ile bağımlı ilişkileri yeniden derle. Çıktı atomik yazılır ve içerik hash'i sürümü değiştirir.
4. Bütün kanıt aralıklarını, rol kimliklerini, olumsuzluk/bağlam kurallarını, kapsam hesaplarını ve RDF/SHACL sözleşmesini doğrula.
5. Yeni snapshot'ı yayımla. Eski sürümdeki kişisel incelemeleri sakla; değişmiş anlamlara otomatik uygulama.
6. Kullanıcı, uygulamadan gerekçeli karar ve yeni yapılandırılmış öneri eklesin. Kişisel ret yalnız kendi görünümündeki ilişkileri kapatsın.

Bu altı adımın üretim, sürümleme, görüntüleme ve kişisel kayıt mekanizması vardır. Bütün Kur’an'ı arka planda kendi başına sürekli anotasyonlayan bir servis kurulduğu iddia edilmez.

## Kalan veri işi

**Öncelik tam kapsamı sayıyla şişirmek değil, her ayette eksik anlamları tamamlamaktır.**

| Sıra | İş | Kabul ölçütü |
| --- | --- | --- |
| 1 | Mevcut 799 ayetteki taslakları genişletmek | Atlanan cümlecikler, koşullar ve istisnalar görünür; mevcut taslaklara uzman gerekçesi eklenir. |
| 2 | Kalan 5.437 ayeti sûre/pasaj sırasıyla anotasyonlamak | Her önerme özgün Arapçaya bağlı; yalnız sözcük bulunan ayet tamamlandı sayılmaz. |
| 3 | Zamir, söyleyen, muhatap ve olay kimliğini bağlamla çözmek | Belirsiz çözüm aday kalır; müellif/kaynak görüşleri ayrı kaydedilir. |
| 4 | Tefsir kaynaklarından ilişki desteği eklemek | Müellif, eser, edisyon, ayet/pasaj ve atıf türü incelenebilir. |
| 5 | Hadis eşleştirmelerini semantik modele taşımak | Kitap/bab/numara, rivayet varyantı, açık atıf/konu adayı ayrımı ve değerlendirici bilgisi korunur. |
| 6 | GraphDB ve kaynaklı cevap servisini işletmek | Gerçek sunucu sorguları ve kaynak doğrulamasıyla uçtan uca test; var olmayan bağlantıyı icat etmeyen cevap. |

## Teknik dayanaklar ve veri kaynağı ayrımı

[Quranic Arabic Corpus ontoloji açıklaması](https://corpus.quran.com/ontology.jsp), kavram/semantik rol ve bağlam çözümünün araştırma referansıdır. Veri dosyaları ithal edilmedi. [RDF 1.1](https://www.w3.org/TR/rdf11-concepts/), [RDF Schema](https://www.w3.org/TR/rdf-schema/) ve [SHACL](https://www.w3.org/TR/shacl/) modelin teknik temsilini tanımlar. Bunlar bu taslakların dinî anlam doğruluğunu onaylayan kaynaklar değildir.
