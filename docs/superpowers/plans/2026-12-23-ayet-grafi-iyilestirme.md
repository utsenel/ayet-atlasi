# Ayet grafını iyileştirme planı

Tarih: 2026-12-23. Durum: devredilecek iş, uygulama başlamadı. Hadis grafı bu işin dışında.

**Amaç:** Mevcut V5 grafını koruyarak eksik sûreler arası bağları bulmak, hatalı bağları düzeltmek ve her adayın kararını izlenebilir kılmak. Çok bağ üretmek amaç değildir.

## Başlangıç durumu (2026-12-23 ölçümü)

| Ölçüm | Değer |
|---|---:|
| Önerme / anlam bağı | 10.936 / 7.809 |
| Sûreler arası bağ | 2.478 (%32) |
| Sûreler arası bağı olmayan ayet | 3.166 |
| Repodaki kaynaklı tekil ayet çifti (Diyanet v2 + tefsir v4) | 61 |
| Bunlardan anlam grafında olmayan | 38 |
| Genel `complemented_by` bağı | 2.235 (%29) |
| `source_attributed` bağ | 9 |

Aday kuyrukları `.gitignore` içindedir; adayların reddedildiği mi atlandığı mı repodan anlaşılmıyor.

## Bağlayıcı kurallar

- Önce `docs/MEANING_CONTRACT_V5.md` ve `docs/MEANING_METHOD_V5.md` okunur. 12 ilişki türü, birebir `patternAr`, dört ayrı açıklama ve ortak aile kuralı geçerlidir.
- `data/corpus.json` değişmez. Derlenmiş dosyalar elle düzenlenmez; hangilerinin commit edildiği git geçmişinden doğrulanır.
- Mevcut bağ yalnız gerekçeli düzeltme kaydıyla değiştirilir veya silinir.
- Benzerlik skoru, ortak kök veya ortak konu tek başına bağ gerekçesi değildir. Kota yoktur; ayet sûreler arası bağsız kalabilir.
- `source_attributed` yalnız sözleşmedeki denetlenmiş kaynak kaydıyla kullanılır. Kaynağa erişilemiyorsa uydurulmaz. Uzman onayı iddia edilmez.
- İki önermenin ortak ailesi yoksa yeni aile açılabilir ve mevcut önermenin **yalnız `familyIds` listesine** ekleme yapılabilir. Önermenin başka alanı bu gerekçeyle değiştirilmez.

## Görev 1: Ölçüm aracı

`scripts/audit-meaning-graph.mjs` ve testi. Yukarıdaki tabloyu, tür dağılımını, sûre başına bağsız ayetleri ve aşağıdaki iki listenin kapsamasını JSON ve kısa metin olarak verir. `npm run audit:graph` komutu eklenir.

**Bitti:** tablo yeniden üretilir; fark çıkarsa nedeni yazılır.

## Görev 2: Karar defteri

`work/cross-surah/decisions/*.jsonl`. Her satır: iki ayet, adayı getiren kanallar, `kabul | ret | analitik | beklemede`, gerekçe, varsa ilişki kimliği, kontrol sonucu. Doğrulayıcı şu durumda hata verir: kuyruktaki aday kararsızsa, aynı çift iki kez karara bağlandıysa veya kabul edilen bağ grafta yoksa. Kuyruğun çift listesi de commit edilir; skor matrisi edilmez.

**Bitti:** bilerek silinen bir karar testi düşürür.

## Görev 3: Kaynaklı çiftler

Grafta olmayan 38 çiftin her biri Arapça metin ve kayıtlı kaynak özetiyle incelenir. Sonuç kabul, analitik, gerekçeli ret veya beklemededir; kaynakta anılması otomatik kabul değildir.

2:40–3:187, 2:153–2:45, 2:197–2:237, 2:197–5:8, 2:197–49:13, 3:7–11:1, 3:7–39:23, 3:17–2:45, 3:17–2:153, 3:102–2:197, 3:195–2:186, 3:195–3:145, 3:195–49:13, 5:3–6:145, 5:8–7:159, 5:8–7:181, 5:8–49:13, 30:22–2:29, 32:24–2:40, 32:24–2:45, 32:24–4:153, 32:24–7:138, 49:13–7:26, 50:12–7:73, 50:12–10:71, 50:12–11:25, 50:12–25:38, 50:13–7:65, 50:13–7:103, 50:13–11:70, 50:13–15:61, 50:14–26:176, 63:9–3:14, 63:9–34:37, 63:9–64:14, 63:10–2:245, 63:10–2:261, 63:11–6:2

**Bitti:** hepsi karar defterinde.

## Görev 4: Bilinen hatalar

- **69:40–81:19:** "aynı beyan" deniyor. "Resûl-i kerîm" Tekvîr'de Cebrâil, Hâkka'da yaygın yoruma göre Hz. Peygamber. Fark açıkça yazılmalı.
- **27:19–12:101:** "aynı dua cümlesi" deniyor; Arapça ibareler farklı. Türü ve gerekçesi düzeltilmeli.
- **78:27–38:26:** `cause_to_consequence` zorlama olabilir; yön ve tür yeniden değerlendirilmeli.
- Sûreler arası 7 `cause_to_consequence` bağının tamamı ve `complemented_by` bağlarından rastgele 100 örnek incelenir. Örneklemde hata %5'i aşarsa kalanı için ayrı tur önerilir, kendiliğinden toplu değişiklik yapılmaz.

**Bitti:** her düzeltmenin eski hâli, yeni hâli ve gerekçesi kayıtlı.

## Görev 5: Sûreler arası tur

1. Adaylar `research/hybrid-v6` kanallarıyla üretilir, aynı sûre içi çiftler elenir. Önce sûreler arası bağı olmayan 3.166 ayet ele alınır; ayet başına en çok 5 aday, iki yönden gelen aynı çift tek kayıt.
2. Embedding modeli indirilebiliyorsa BGE-M3 kullanılır. İndirilemiyorsa sözcüksel kanallarla devam edilir ve raporda belirtilir.
3. İnceleme sûre paketiyle değil **ayet çiftiyle** yapılır. İlk kararda skor gösterilmez; iki ayetin tam Arapçası, meali, yakın bağlamı ve mevcut önermeleri verilir.
4. İkinci kontrol; konuşan, zamir, şart, istisna, yön ve tür uygunluğuna bakar. Anlaşmazlık `beklemede` kalır.
5. **Pilot 100 çifttir, sonra durulur.** Kullanıcıya kabul/ret sayıları ve 20 örnek gösterilir. Onaydan sonra 200 çiftlik paketlerle sürer.

**Bitti (pilot):** 100 çiftin tamamı kararlı, derleme temiz, kullanıcı onayı bekleniyor.

## Görev 6: Bağımsız ölçüm

- **Geliştirme listesi:** aşağıdaki 30 çift grafta yoktur. Liste bir yapay zekâ tarafından seçildi; doğru cevap anahtarı değildir. Kapsamayı izlemeye yarar, bağ kurmaya gerekçe olmaz.
- **Dış ölçüt:** QurSim (yaklaşık 7.700 ilişkili ayet çifti). Kullanım koşulu ve erişim için kullanıcıdan izin alınır. İnceleme kararlarında kullanılmaz; yalnız tur öncesi ve sonrası kapsama ölçülür. Eksik eşleşme otomatik hata sayılmaz.

1:4–82:18, 44:3–2:185, 43:17–16:58, 4:123–42:30, 17:78–11:114, 2:187–2:183, 2:228–33:49, 2:234–65:4, 24:2–4:15, 24:2–4:25, 4:43–5:90, 5:3–6:145, 2:178–5:45, 6:103–75:23, 3:7–11:1, 3:7–39:23, 2:255–3:2, 59:22–2:255, 7:180–17:110, 2:47–3:110, 2:30–38:26, 3:97–2:197, 9:60–2:273, 33:40–48:29, 21:107–34:28, 2:29–41:11, 7:54–41:12, 32:5–70:4, 22:47–70:4, 55:39–15:92

## Görev 7: Belgeler

README hâlâ 789 incelenen ayet, 2.572 önerme ve 1.006 ilişki yazıyor. Sayılar `data/surah-progress.json` ile eşitlenir; ayrışmayı yakalayan test eklenir. Yöntem sayfası yalnız gerçekten değişen adımlar için güncellenir.

## Sıra ve doğrulama

1 → 2 → 3 → 4 → 7 → 5 (pilot) → **dur** → 6 ve kalan paketler. Her görev ayrı commit. Her görev sonunda `npm test`, `npm run build`, `npm run validate:worker`. Node 24 beklenir.

## Güncelleme: yöntem denetimi (2026-12-27)

Görev 5'in 1. ve 5. maddeleri değişti; güncel yöntem [CROSS_SURAH_PROCEDURE.md](../../CROSS_SURAH_PROCEDURE.md) belgesidir. Ayet başına sabit 5 aday yerine iki liste (43.139 çift), mushaf sırasıyla kesilen paketler yerine her biri bütün sûrelere yayılan dengeli paketler, yalnız kabullerin kontrolü yerine her çiftin ayrıca kör okunması geçerlidir. Paket 03 bu yöntemle okundu. Kalan 38 paket (38.402 çift) kullanıcı onayı bekler.

## Güncelleme: anlam vektörleri (2027-01-01)

Proje sahibi adayların gerçek anlam vektörlerinden çıkmasını istedi. BGE-M3 vektörleri bütün ayetler için üretildi; eski 38 paketin yerini vektör listesinden kesilen 35 paket (04–38, 35.127 çift) aldı. Toplu okuma kullanıcı onayı bekler.
