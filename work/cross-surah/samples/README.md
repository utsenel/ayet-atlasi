# Mevcut bağ denetimi · 2026-12-23

Bu sayfadaki örneklem ve tek türe ait denetim ilk iki adımdı. Bütün türleri kapsayan son denetim [`../full-audit/`](../full-audit/README.md) içindedir; güncel sayılar ve silme önerileri için oraya bakın.

## `complemented_by` örneklemi

- **Evren:** işe başlamadan önceki graftaki 2.235 `complemented_by` bağı (aynı sûre içi ve sûreler arası), kimliğe göre sıralı.
- **Seçim:** mulberry32 üreteci, tohum `20261223`, Fisher–Yates karıştırmasının ilk 100 kaydı. Bağların kendisi seçimde görülmedi.
- **Okuma:** her bağ iki ayetin tam Arapçası, meali, bağlanan önermeler ve dört açıklamayla birlikte tek tek okundu. Hata sayılan 15 kayıt ikinci kez incelendi.
- **Kayıt:** `2026-12-23-complemented-by-100.jsonl`

| Sonuç | Sayı | Hata mı |
| --- | ---: | --- |
| uygun | 66 | hayır |
| üslup: karar doğru, ifade kaba veya şablon | 19 | hayır |
| olgu: açıklama Arapça metinle bağdaşmıyor | 7 | evet |
| tür: bağ doğru, tür yanlış | 4 | evet |
| boş: yalnız ortak kelime veya art arda geliş | 4 | evet |

**Hata oranı %15** (15/100; Wilson %95 aralığı yaklaşık %9–23). Planın %5 eşiği aşıldığı için kalan 2.135 `complemented_by` bağı için **ayrı bir denetim turu önerilir** (yapıldı, aşağıda). Toplu değişiklik yapılmadı. 4 boş bağda değerlendirme güveni orta olduğundan silme de yapılmadı; dördü öneri olarak bekliyor: 43:1–43:2, 77:2–77:3, 2:259–2:266, 57:27–5:81. Bu bir editoryal denetimdir, uzman onayı değildir.

## Kalan 2.134 `complemented_by` bağının denetimi (2026-12-23)

- **Evren:** 100 kayıtlık örneklem, daha önce düzeltilen bağlar ve bu çalışmada eklenen bağlar dışındaki bütün `complemented_by` bağları.
- **Okuma:** her bağ iki ayetin Arapçası, meali, komşu ayetlerin meali, önermeler ve dört açıklamayla birlikte okundu. Hata denen 216 kaydı ilk kararı doğru varsaymayan ikinci bir okuma inceledi.
- **Kayıt:** `2026-12-23-complemented-by-rest.jsonl`; eski ve yeni metinler `../corrections/2026-12-23-complemented-by-audit.jsonl`.

| İlk okuma | Sayı | İkinci okumada hata sayılan | Sonuç |
| --- | ---: | ---: | --- |
| uygun | 1.535 | – | değişmedi (2'si ek kontrollerde düzeltildi) |
| üslup | 383 | – | değişmedi (6'sı ölçü birliği için düzeltildi) |
| olgu | 167 | 162 | düzeltildi |
| tür | 39 | 38 | tür ve açıklamalar düzeltildi |
| boş | 10 | 10 | 2'si düzeltildi, 8'i silme önerisi olarak bekliyor |

**Doğrulanan hata oranı %9,8** (210/2.134). İlk 100 kayıtlık örneklemdeki %15, bu orandan yüksektir; iki okumanın “olgu” ve “üslup” sınırı tam aynı olmayabilir.

**Kaçırılan hata için ölçüm:** hatasız sayılan 1.918 bağdan kurayla seçilen 100'ü, önceki karar gösterilmeden yeniden okundu. 98'inde sonuç aynı kaldı. 40:53–40:55 düzeltildi. 12:4–12:100 için tür değişikliği önerildi; aynı çiftte o türde bir bağ zaten bulunduğundan değiştirilmedi. Yaklaşık %2'lik kaçırma, denetimin hatasız olmadığını gösterir.

**Silinmesi önerilen, kullanıcı kararını bekleyen boş bağlar:** ilk örneklemden 43:1–43:2, 77:2–77:3, 2:259–2:266, 57:27–5:81; bu turdan 11:1–11:2, 27:53–27:54, 29:1–42:1, 29:45–29:49, 30:1–42:1, 38:30–38:21, 42:1–42:2, 43:80–43:81. Ayrıca `s099h-r-99-1-56-4` türü düzelince `s056h-r-018` bağının ters yönlü tekrarı oldu; birinin kalması yeter.

Kararları ve ikinci okumayı yapay zekâ yaptı; uzman onayı değildir.

## Sûreler arası 7 `cause_to_consequence` bağı

| Bağ | Sonuç |
| --- | --- |
| 53:52–71:25 | Korundu. Nûh kavminin azgınlığı ile “günahları yüzünden” boğulması aynı kavim için metnin kurduğu sebep–sonuçtur. |
| 78:27–38:26 | `complemented_by` oldu. |
| 70:23–29:45 | `complemented_by` oldu. |
| 41:25–43:37 | `complemented_by` oldu. |
| 38:26–45:23 | `illustrated_by` oldu. |
| 42:53–82:19 | `specified_by` oldu. |
| 64:10–57:15 | `specified_by` oldu. |

Eski ve yeni metinler, gerekçeleriyle `../corrections/` altındadır.

## Önermelerde görülen, düzeltilmeyen kusurlar

Bu turda önermelerin yalnız aile listesine ekleme yapılabildiği için aşağıdakiler değiştirilmedi:

- 24:20 önermesi “iftirayı yayanlara” diyor; ayetteki zamir “siz”dir (عَلَيْكُمْ).
- 41:17 önermesi Semûd’un azabını “kasırga” diye veriyor; صَٰعِقَةُ yıldırımdır.
- 2:210 önermesi “muhatapların” diyor; fiil üçüncü çoğul şahıstır (يَنظُرُونَ).
- 27:19 duası Süleyman’ın sözüdür, önermede söyleyen “İlâhî hitap” yazılı. Aynı kusur başka aktarılan sözlerde de olabilir.

Kalan bağların denetiminde ayrıca görülenler:

- 5:15 önermesi “çoğunu” diyor; كَثِيرًا “birçoğu”dur.
- 16:33 önermesi bekleyenleri “muhataplar” sayıyor; fiil üçüncü çoğuldur (يَنظُرُونَ).
- 30:3 önermesi “hemen ardından” diyor; 30:4 süreyi “birkaç yıl içinde” diye verir.
- 42:30 önermesindeki “bu yüzden” ve 39:42 önermesindeki “ancak” Arapçada yoktur.
- 44:43 önermesi ağacı “azabın kaynağı” diye niteliyor; ayet yalnız ağacı anar.
- 48:20 önermesi bütün ganimet hemen verilmiş gibi yazılmış; ayet yalnız “bunu” (هَٰذِهِۦ) der.
- 70:44 önermesinde zillet “yüzlerini” kaplıyor; ayet “kendilerini” (تَرْهَقُهُمْ) der.
- 74:31 önermesi “kalplerinde hastalık bulunanlar” ile “kâfirler”i tek grup yapıyor.
- 81:24 önermesindeki “töhmet altında” anlamı metindeki ض'lı okuyuşun değil, ظ'lı okuyuşundur.
- 85:15 önermesi “şerefli Arş” diyor; ٱلْمَجِيدُ merfû olduğundan Allah'ın sıfatıdır.
- Söyleyeni yanlış görünenler: 7:196, 26:133, 26:134, 26:163, 26:167, 26:181, 26:185, 26:186, 29:25, 29:26, 31:17, 36:23, 51:51. Bunlarda aktarılan söz “İlâhî hitap” diye ya da başka bir kişiye yazılmış; tek tek doğrulanmalı.
- “…meme yasağı” gibi olumsuzluğu ikileyen ifadeler `complemented_by` dışındaki türlerde de geçiyor (yaklaşık 15 bağ); bu turun kapsamı dışında kaldı.
