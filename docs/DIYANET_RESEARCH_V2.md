# Diyanet Kur’an Yolu ilişki araştırması — ikinci iterasyon

Araştırma tarihi: **10 Aralık 2026**. Veri dosyası: `data/diyanet-relations-v2.json`.

## Sonuç

Resmî Diyanet sayfalarında açıkça belirtilen ayet göndermelerinden **48 yönlü ilişki** seçildi: **45 tefsir atfı**, **3 açıklama ilişkisi**. Bunlar 14 kaynak belgesine ve 14 konu etiketine dayanır. Tam tefsir metinleri kopyalanmadı; her kayıtta kısa özgün gerekçe, kaynak bağlantısı, yer bilgisi, kaynak/hedef kapsamı ve doğrulama yöntemi bulunur.

Bu set Diyanet tarafından hazırlanmış bir ontoloji değildir. Diyanet Kur’an Yolu metnindeki göndermelerin uygulama için seçilmiş, kapsamı açıklanmış bir gösterimidir. Konu etiketi ve grafik üzerindeki temsil ayetinin seçimi uygulamanın düzenleme kararlarıdır.

## İlişki neden kuruldu?

| Örnek | Kaynağın sağladığı ilişki | Grafikte korunacak ayrım |
| --- | --- | --- |
| En‘âm 6:82 → Lokman 31:13 | “Zulüm” ifadesinin şirk bağlamındaki açıklaması | Bu ayet bağlamına özgüdür; bütün “zulüm” kullanımlarını şirk saymaz. |
| Bakara 2:153 → Bakara 2:45 | Sabır ve namaz hakkındaki önceki açıklamaya gönderme | Tefsirin belirttiği muhatap farkı gerekçede korunur. |
| Bakara 2:184 → Bakara 2:185 | Sayılı günlerin ramazanla açıklanması | Kaynak tefsir 183–184’ü birlikte ele alır; temsil düğümü ifadenin bulunduğu 184’tür. |
| Âl-i İmrân 3:102 → Tegābün 64:16 | Takvânın güç yetirme ölçüsüyle açıklanması | Kur’an Yolu’nun yorum tercihidir; başka görüşleri ortadan kaldıran bir nesih hükmü olarak sunulmaz. |
| Rûm 30:22 → Hucurât 49:13 | İnsanların farklılıkları ve tanışma bağlamı | Açık atıf yönü korunur; ters yön için ayrı kaynak kanıtı aranır. |
| Münâfikûn 63:10 → Mü’minûn 23:99–100 | Ölüm karşısında ek süre isteği | Kaynak ortak 9–11 tefsiridir; hedef iki ayetlik pasaj tek kayıt olarak kalır. |

Bu örneklerin kaynak bağlantıları aşağıdaki envanterde ve her ilişki kaydında yer alır. İki ayetin aynı temaya atanması, kendi başına bu sette kaynak atfı üretmez.

## Kaynak envanteri

Sayfa başlıkları, ayet/tefsir kapsamı ve gönderme metni birlikte denetlendi. Mushaf sayfası veya sorgu URL’sindeki ayet numarası, içindeki tüm tefsir bölümlerinin numarası kabul edilmedi.

| Kaynak kapsamı | Resmî Diyanet belgesi | İlişki |
| --- | --- | ---: |
| 6:82 | [En‘âm 82 tefsiri](https://kuran.diyanet.gov.tr/kuran?ayet=82&mode=tefsir&sure=6) | 1 |
| 2:153 | [Bakara 153 tefsiri](https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/160/153-ayet-tefsiri) | 1 |
| 3:16-17 | [Âl-i İmrân 16–17 tefsiri](https://kuran.diyanet.gov.tr/tefsir/%C3%82l-i%20%C4%B0mr%C3%A2n-suresi/309/16-17-ayet-tefsiri) | 2 |
| 5:8 | [Mâide 8 tefsiri](https://kuran.diyanet.gov.tr/tefsir/M%C3%83%C2%A2ide-suresi/677/8-ayet-tefsiri) | 5 |
| 3:195 | [Âl-i İmrân 195 tefsiri](https://kuran.diyanet.gov.tr/tefsir/%C3%82l-i%20%C4%B0mr%C3%A2n-suresi/488/195-ayet-tefsiri) | 3 |
| 63:9-11 | [Münâfikûn 9–11 tefsiri](https://kuran.diyanet.gov.tr/tefsir/M%C3%BCn%C3%A2fik%C3%BBn-suresi/5197/9-11-ayet-tefsiri) | 10 |
| 30:22 | [Rûm 22 tefsiri](https://kuran.diyanet.gov.tr/tefsir/R%C3%BBm-suresi/3431/22-ayet-tefsiri) | 2 |
| 49:13 | [Hucurât 13 tefsiri](https://kuran.diyanet.gov.tr/tefsir/Hucur%C3%A2t-suresi/4625/13-ayet-tefsiri) | 1 |
| 2:197 | [Bakara 197 tefsiri](https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BBresi-2/ayet-197/kuran-yolu-meali-5) | 3 |
| 2:183-184 | [Bakara 183–184 tefsiri](https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BBresi-2/ayet-182/kuran-yolu-meali-5) | 1 |
| 32:24 | [Secde 24 tefsiri](https://kuran.diyanet.gov.tr/tefsir/Secde-suresi/3527/24-ayet-tefsiri) | 4 |
| 50:12-14 | [Kâf 12–14 tefsiri](https://kuran.diyanet.gov.tr/tefsir/K%C3%A2f-suresi/4642/12-14-ayet-tefsiri) | 10 |
| 2:40 | [Bakara 40 tefsiri](https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BBresi-2/ayet-38/diyanet-isleri-baskanligi-meali-1) | 3 |
| 3:102 | [Âl-i İmrân 102 — takvâ ve gücün yetmesi](https://kuran.diyanet.gov.tr/tefsir/%C3%82l-i%20%C4%B0mr%C3%A2n-suresi/395/102-ayet-tefsiri) | 2 |

## Aralıklar ve temsil düğümleri

- **Münâfikûn 63:9–11:** Mal ve aileyle ilgili atıflar 9’a; infak ve ek süre isteği 10’a; ecel açıklaması 11’e bağlandı. Her kayıtta kaynak tefsirin ortak 9–11 pasajı olduğu saklanır. “9. ayetin tefsiri eceli açıklıyor” biçiminde daraltma yapılmaz.
- **Kâf 50:12–14:** Ortak tefsirdeki kavim göndermeleri, ilgili kavmin adının geçtiği ayetle temsil edilir. Bu seçim `entity` ve `scopeNote` ile açıklanır; aynı kaynak bütün üç ayete kopyalanmaz.
- **Secde 32:24 → A‘râf 7:138–171:** Kaynak geniş bir pasajı önerir. 7:138 başlangıç düğümüdür; 34 ayrı ilişki üretilmez ve yalnız 138. ayetin özel açıklama olduğu iddia edilmez.
- **Âl-i İmrân 3:16–17:** Sabır göndermelerinin grafikteki temsil ayeti, vasfın yer aldığı 17’dir; ortak tefsir kapsamı korunur.

`sourceRange` ve `targetRange` metinsel kapsamı, `from` ve `to` grafikteki temsil düğümlerini belirtir. Aralık varsa `referenceScope: passage_anchor`, tek ayete açık gönderme varsa `explicit_verse_reference` kullanılır. Kaynak başlığı, kapsam ve temsil seçimi birlikte gösterilmelidir.

## Kaynak atfı sayılmayan örnekler

| Ayet çifti | Bu araştırmadaki durum |
| --- | --- |
| Hucurât 49:6 — İsrâ 17:36 | Bilgi ve haber etiği için güçlü bir analitik okuma önerisidir; incelenen odak tefsirlerde karşılıklı açık atıf görülmedi. Bu sette kaynak atfı olarak eklenmedi. |
| Nisâ 4:135 — Mâide 5:8 | Adalet karşılaştırması olarak yararlıdır; Mâide 8 metninde görülen açık Nisâ göndermesi 4:58’edir. 4:135’e kaynak atfı eklenmedi. |
| Bakara 2:261 — Hadîd 57:18 | İnfak incelemesi için adaydır; bu araştırmada bu çift için açık Diyanet göndermesi doğrulanmadı. |

“Görülmedi” sonucu bütün Kur’an Yolu külliyatında hiç bulunmadığı anlamına gelmez. Bu yalnızca incelenen belgelerdeki kanıt sınırıdır. Analitik öneriler başka bir ilişki ailesinde ve kendi gerekçeleriyle gösterilebilir.

## Doğrulama ve erişim yöntemi

Veri setinin denetim statüsü **`indexed_primary_page_checked`**. Resmî `kuran.diyanet.gov.tr` belgelerinin arama hizmetinde sunulan indekslenmiş metinlerinde açık göndermeler okundu. Canlı `open` erişimi bazı adreslerde yalnızca portal kabuğunu döndürdü. Bu nedenle “canlı sayfanın tamamı bugün okundu”, “en son sürüm doğrulandı” veya “bütün belge tarandı” iddiaları kullanılmaz. Tarih, araştırmanın yapıldığı tarihtir; sayfanın yayın ya da son güncelleme tarihi değildir.

Bazı sorgu rotaları ile arama sonucunda görünen ayet başlığı farklılaşabildiğinden seçilen ayet, URL parametresinden çıkarılmadı. Görünen tefsir bölümünün başlığı ve içeriği esas alındı. Envanterdeki eski mushaf bağlantıları, atıf metninin bulunduğu bölümün `locator` alanıyla birlikte saklanır.

`source_attributed`, bağlantının bu kaynağa dayandırıldığı anlamına gelir. Bağımsız ilmî hakem onayı, bütün müfessirlerin görüş birliği veya bir dinî hükmün kesinliği anlamına gelmez. `explanation` yalnızca açık açıklama bulunan üç dar örnekte kullanıldı; diğer yönlendirmeler `tafsir_reference` olarak bırakıldı.

## Şema ve uygulama kullanımı

Üst düzey yapı `metadata`, `sources`, `documents`, `relations` alanlarından oluşur. Her ilişkinin kimliği sabittir ve şu alanları içerir:

- `from`, `to`, `direction: directed`: Ayet düğümleri ve kaynağın gönderme yönü.
- `family: tafsir`, `type`, `predicate`, `label`: Atfın türü ve kısa okuma amacı.
- `status`, `reviewStatus`, `method`: Atıf ve denetim durumları.
- `themeIds`: Kullanıcının inceleme başlıklarına göre gezinmesine yardımcı etiketler.
- `sourceRange`, `targetRange`, `referenceScope`: Ayet/pasaj kapsamı.
- `evidence`: Kaynak kimliği, belge kimliği, URL, yer bilgisi, kısa özgün gerekçe, kapsam notu ve erişim/denetim bilgisi.

Kaynak ilişkileri grafikte analitik benzerliklerden ayırt edilmelidir. Bir kenara tıklanınca **“Neden bağlı?”**, **“Kaynak ne söylüyor?”** ve **“Hangi ayet/pasaj kapsamı?”** soruları bu alanlarla cevaplanabilir. Aynı yöndeki başka kaynak kayıtları birleştirilebilir; ayrı kanıtların künyeleri korunmalıdır.

## Metin kullanımı ve kapsam

Bu çalışma sayfalardaki açık göndermeleri seçerek işler; tam metin kazıma veya tefsirin yeniden yayınlanması değildir. Resmî erişim adresinin açık olması, tam metnin uygulamada yeniden yayınlanması için izin bulunduğu anlamına gelmez. Veri seti kaynak künyeleri, bağlantılar ve kısa özgün ilişki açıklamalarını içerir; tam tefsir yeniden kullanım izni bu çalışmada doğrulanmadı.

Kapsam ayet–ayet ilişkileridir. Bu setten hadis sıhhat derecesi, ayet–hadis eşleştirmesi veya fıkhî hüküm çıkarılmadı. Sonraki kaynak genişletmesi aynı pasaj ve kanıt modelini koruyarak ayrı kaynak kayıtlarıyla yapılabilir.
