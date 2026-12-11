# Âyet Atlası

**v4 — Kur’an’ın tamamında Arapça dil ve anlam incelemesi; Türkçe, mobil okuma arayüzü.**

[Uygulamayı aç](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/)

Yeni ana ekran **Keşfet**: ayeti Arapça aslı ve Türkçe mealiyle oku, öne çıkan anlam bulgularını incele, ilişkiyi açınca **neden birlikte okunduğunu, bağlam farkını ve iki ayetteki Arapça dayanağı** gör. Kaynaklı tefsir ilişkileri, dil üzerinden inceleme önerileri ve okuma bağlamı ayrı katmanlardır.

## Gerçek kapsam

| Veri | v4 |
| --- | ---: |
| Değişmeden korunan ve analizden geçen Arapça ayet | **6.236 / 6.236** |
| Sûre | **114** |
| Kelime / morfolojik segment | 77.429 / 128.219 |
| Fiil çerçevesi | **19.356** |
| İsim–sıfat incelemesi | 1.530 |
| Kaynak anotasyonuyla çözümlenen rol bulunan ayet | **4.449** |
| Kullanılabilir kaynak zamir–gönderge anotasyonu | **23.975** |
| V4 ile eklenen kalıcı inceleme ilişkisi | **6.869** |
| Bütün katmanlardaki ilişki kayıtları / tekil ayet çiftleri | **15.854 / 14.303** |
| Diyanet dayanaklı tefsir ilişki kaydı / tekil çift | **67 / 59** |
| Ayrıntılı kısmi anlam taslağı bulunan ayet | **799** |
| Bu ayetlerdeki ayrıntılı anlam önermesi | 1.058 |
| Tam tefsiri bitirilmiş ve bağımsız uzman onaylı ayet | **0** |

**Analiz kapsamı, tamamlanmış anlam ontolojisi kapsamı değildir.** Bütün ayetlerde gerçek Arapça dil verisi incelenir; fakat her ayetin bütün önermeleri, söz edimleri, zamirleri, şartları, istisnaları ve tefsir ihtilafları çözülmüş sayılmaz. 799 ayetteki önceki ayrıntılı anlam taslakları korunur. Bir ayetin birden çok kayıtla bağlanması, birden çok bağımsız ilmî sonuç değildir. 1.768 ayette semantik/tefsir katmanında desteklenen bir ilişki bulunmaz; bu ayetlerin metni, dil analizi ve okuma bağlamı yine açılır. Zayıf kenarlarla bütün düğümleri bağlama hedefi yoktur.

Atlas sürümü: `2026.12.10.4-65563deee98719f2`. Kişisel incelemelerin bağlı olduğu önceki anlam sürümü değişmedi: `2026.12.10.3-409b75e79bbb746f`.

## Bağlantı kalitesi

- **Ayetin bağlamı:** fail, nesne/hedef, fiil biçimi, çatı, olumsuzluk, şart işareti, aktarılan söz ve kaynak zamir göndergesi ayrı alanlarda tutulur. Şart işareti görmek, bütün sonraki fiillerin kesin şart kapsamı olduğu anlamına gelmez.
- **Tefsir perspektifi:** açıklama, kapsam ve kayıt, istisna, bağlam farkı, aynı anlatı sahnesi, amaç/sonuç ve ilke/örnek ayrımları. Nûr 4–5 gibi yerlerde yorum farkı ayrıca görünür. Usul veya nesih hükmü otomatik üretilmez.
- **Analitik perspektif:** aynı eylem ile doğrulanmış özne/nesne göndergesi karşılaştırılır. Ortak kelime, kök veya genel bir sıfat tek başına semantik kenar olmaz.
- **Gösterim eşiği:** “gelmek/olmak” gibi yaygın fiillerin genel toplulukla eşleşmesi ana haritayı doldurmaz. Ayrıntılı dil karşılaştırmaları ilgili filtrede erişilebilir. Seçilen bağlantılar kaynak, özgüllük ve çeşitlilikle sıralanır; puanlar doğruluk olasılığı diye gösterilmez.
- **Somut örnek:** Hucurât 6 varsayılan görünümde İsrâ 36 (bilgiye dayalı davranma), Hucurât 7 (zamir/okuma bağlamı) ve Nisâ 94 (araştırma fiili ve muhatap karşılaştırması) ile okunur. Bu üç bağlantının kanıt düzeyleri aynı değildir.

[Yöntem ve tefsir incelemesi](TAFSIR_METHOD_V4.md) · [Motor sözleşmesi](ATLAS_CONTRACT_V4.md).

## Kaynak ve veri kalitesi

Temel metin **Tanzil Uthmani 1.1**; Türkçe meal **QuranEnc turkish_shahin 1.0.0, Ali Özek ve heyet** kaydıdır. Türkçe meal çıkarım girdisi değildir. Arapça metin byte düzeyinde değiştirilmez.

V4, **Quranic Arabic Corpus 0.4** dil bilgisi ve **QurAna 0.1** zamir anotasyonlarını gerçekten içe alır. Edinim kaynağı, bu verileri açıkça yayımlayan [QuranAnalysis kaynak sayfası](https://www.qurananalysis.com/info/index.php?page=resources) ve onun [resmî deposudur](https://github.com/karimouda/qurananalysis); sabit commit `0911a9fc213eb1ba2681a95394be67c1ed116e56`. Orijinal 119 veri dosyası değiştirilmeden, SHA-256/Git nesnesi doğrulamasıyla saklanır. Ham dosyalar mobil uygulama paketine eklenmez.

Eski QAC–QurAna konum eşleme dosyasındaki kaymalar nedeniyle bu tabloya güvenilmez; göndergeler özgün Arapça karakter dizisiyle yeniden hizalanır. 12:39 ve 12:41 yazım farkları açık tutulur. Bilinen **4 tartışmalı kaynak anotasyonu** analizde görünür ancak ilişki üretiminden çıkarılır. 2:186:11 ve Yûsuf 37’deki üç zamir kaydı bu kapsamdadır. Düzeltmeler ham araştırma dosyasının içeriğini sessizce değiştirmez.

Diyanet ilişkileri belirli Kur’an Yolu bölümlerinin açık atıfları ve özgün kısa açıklamalarıdır; Diyanet’in yayımladığı bir ontoloji değildir. İndekslenmiş birincil sayfanın denetlenmesi ile güncel canlı sayfanın tamamına erişim ayrı tutulur. Elmalılı, Ali Küçük ve bütün hadis/tefsir külliyatı tam metin olarak içe alınmış değildir.

- [QAC indirme koşulları](https://corpus.quran.com/download/)
- [QurAna araştırması](https://aclanthology.org/L12-1011/)
- [Diyanet Kur’an Yolu](https://kuran.diyanet.gov.tr/)
- [Kaynak bildirimi](../data/NOTICE-v4.txt) · [Önceki kaynak bildirimi](../data/NOTICE.txt)
- [Ham veri manifesti](../data/semantic-sources/provenance.json) · [Kaynak sorunları](../data/semantic-source-issues.json)

## Kullanım ve kalıcılık

**Oku ve keşfet**, **Bağlantı haritası**, **Konu ara** ve **Bütün sûreler** ana sekmelerdir. “Adalet hakkında ne söyleniyor?” gibi Türkçe soru kavramları bulur ve ilgili ayetleri anlam bulgularıyla getirir. Araştır ekranında kaynak metni derlemeleri ve Arapça analiz sonuçları birlikte görünür. Serbest üretici LLM bağlı değildir.

İleri araştırma araçlarında önceki anlam önermeleri, tefsir/hadis grafı ve korpus analizi korunur. Hadis katmanında altı kitaptan 13 kaynak özeti ve 25 ilişki vardır; tam Kütüb-i Sitte değildir.

Anlam kabul/ret/düzeltme/yeni öneri geçmişi kullanıcı hesabıyla D1'de tutulur. V3 snapshot kimliği korunarak eski incelemeler geçersizleştirilmedi. Defter notları, yer imleri ve önceki kişisel tefsir ilişkileri cihazda saklanmaya devam eder ve yedeklenebilir. Yeni bir uzman kurul onay sistemi kurulmuş sayılmaz.

Graf her aramada yeniden üretilmez. Kaynak dosyalarından deterministik derlenir, içerik hash'i ve sürümle saklanır. V4 frame/rol/kanıt/ilişki kayıtları **RDF/Turtle** olarak seçili ayet veya bütün graf için indirilebilir. Olumsuzluk, kip, kaynak ve aday statüsü ayrı kayıt olarak korunur; olumsuz bir önerme doğrudan olumlu olgu üçlüsüne çevrilmez. **Çalışan haricî GraphDB bağlı değildir**; RDF içe aktarılabilir. Önceki ayrıntılı ontolojinin JSON-LD/RDF/SHACL araçları da korunur.

## Çalıştırma

Node.js 24 veya üzeri; haricî JavaScript bağımlılığı yok.

```bash
npm run build
npm run dev
npm test
npm run validate:worker
```

`dev` gerçek SQLite tabanlı yerel D1 uyarlayıcısını kullanır. Test kimliği yalnız önizleme sunucusundadır; üretime girmez. Büyük statik veriler derlemede gzip olarak paketlenir; Worker bütün atlası bellekte açıp yorumlamaz. Tarayıcı gerek duyduğu veriyi okur; kişisel kayıt API'si yalnız korunmuş V3 ontolojisini yükler.

```bash
node scripts/build-semantic-atlas.mjs
```

Bu komut aynı kaynak ve sözlüklerle aynı atlas sürümünü üretir. Büyük `data/semantic-atlas.json` dosyası Git’te çoğaltılmaz; ham kaynaklar, sözlük, kurallar ve kaynak sorunları sürümlenir. `build` ve `pretest`, aynı hash’li çıktıyı üretir; yayımlanan sürüm bu atlası sıkıştırılmış olarak içerir. [Doğrulama](VALIDATION_V4.md), [gereksinimler](REQUIREMENTS.md), [kararlar](DECISIONS.md), [V3 arşivi](README_V3_ARCHIVE.md).

| Yol | İşlev |
| --- | --- |
| `app/atlas-ui.mjs`, `app/atlas.css` | Türkçe okuma, harita, soru/kavram ve kapsam |
| `domain/atlas.mjs` | Kalite eşiği, kanıt, bağlam farkı, inceleme ve RDF |
| `data/semantic-atlas.json` | Bütün ayetlerin sürümlü Arapça analiz grafı |
| `data/tafsir-insights-v4.json` | Kaynaklı tefsir ilişkileri ve yorum farkları |
| `data/semantic-vocabulary.json` | Türkçe sunum etiketleri |
| `scripts/build-semantic-atlas.mjs`, `scripts/semantic-source.mjs` | Kaynak hizalama ve deterministik derleme |
| `domain/ontology.mjs`, `worker/ontology-api.mjs` | Ayrıntılı anlam önerileri ve kişisel inceleme geçmişi |
