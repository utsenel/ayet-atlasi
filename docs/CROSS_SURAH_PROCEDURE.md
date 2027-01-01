# Sûreler arası bağ arama yöntemi

Bu belge sûreler arası adayların nasıl bulunduğunu, paketlendiğini, okunduğunu ve ölçüldüğünü anlatır. Kararlar ve ölçümler [`work/cross-surah/`](../work/cross-surah/README.md), kod [`research/cross-surah/`](../research/cross-surah/) içindedir. Okumaları yapay zekâ yapar; hiçbir sonuç uzman onayı değildir.

"Yakın" bu belgede hep en çok 3 sûre ara demektir.

## Denetim: eski yöntemde ne yanlıydı (2026-12-27)

| Soru | Ölçüm | Sonuç |
|---|---|---|
| Okuma sırası | İlk iki pakette sûrelerin aday okunma payı %0 ile %48 arasındaydı. 1. pakette okunanların %28'i, o sırada okunmamış kalanların %11'i yakındı | **Gerçek yanlılık.** Paketler ortak ayetin mushaf sırasıyla kesilmişti |
| Elle hazırlanan ilk paketler | 468 sûreler arası bağın %38'i yakın | **Gerçek yanlılık.** Sûreler sırayla işlenmişti |
| Aday listesi | Tefsir kaynaklı sûreler arası çiftlerin %14'ünü, 30 çiftlik geliştirme listesinin %23'ünü buluyordu. 6.085 ayette kapıdan geçen beşten fazla aday vardı, fazlası atılıyordu. Kabul oranı 5. sırada hâlâ %24 idi | **Gerçek darlık.** Ayet başına sabit 5 sınırı ve yalnız kelime ortaklığı |
| Okuyucular yakını kayırıyor mu | Benzerlik ve ayet boyu eşitlenince yakınlığın etkisi −0,18 (hata payı 0,18) | **Hayır** |
| Ret kararları | İlk iki pakette 2.278 ret ikinci kez okunmadı | **Bilinmeyen risk**, 3. pakette ölçüldü |
| Metnin kendisi | Sûre sırasını hiç görmeyen aday araması bile %13–15 yakın çift buluyor; rastgele ayet çiftlerinde bu %8 | **Yanlılık değil.** Komşu sûreler gerçekten daha çok benzer |

Son satır yüzünden hedef %8 değildir. Hedef, her sûrenin aynı oranda okunması ve yakın çiftle uzak çiftin aynı ölçüyle değerlendirilmesidir.

## Yöntem

1. **Aday listesi.** İlk liste (`tum-kuran.tsv`, 23.689 çift) olduğu gibi kalır ve sonuna kadar okunur. `build_list.py` ikinci listeyi ekler (`tum-kuran-2.tsv`, 19.450 çift). Verilmiş kararlardan hangi benzerliğin bağa götürdüğünü öğrenir, bütün sûreler arası ayet çiftlerini puanlar, her ayetin en iyi 5 çiftini ve kabul beklentisi yarıdan yüksek olanlardan ayet başına 15'e kadarını alır. Sûre numarası ve mesafe hesaba girmez. Artık adayı olmayan ayet yoktur. Puan yalnız neyin okunacağını seçer; okuyucuya gösterilmez, bağ gerekçesi olmaz.
2. **Paketler.** `make_packages.py` kalan bütün çiftleri yaklaşık 1.010 çiftlik paketlere böler (`paket-plani.tsv`). Ortak ayeti olan en çok 8 çift bir arada kalır; mushafta yan yana duran gruplar farklı paketlere dağıtılır. Her paket Kur'an'ın tamamına yayılır. Paketlerin toplamı listelerin tamamıdır: çekiliş ve dışarıda kalan çift yoktur.
3. **İlk okuma.** Okuyucu iki ayetin Arapçasını, mealini, komşu ayetlerini ve önermelerini okur, dört karardan birini gerekçesiyle yazar (`briefs/ilk-karar.md`).
4. **Kör okuma.** Başka bir okuyucu aynı çiftleri sûre adı, ayet numarası ve ilk karar olmadan okur (`briefs/kor-okuma.md`). İlk okuyucunun reddettiği, kör okuyucunun bağ gördüğü çift üçüncü kez, baştan okunur.
5. **İkinci kontrol.** Her kabul ve analitik kayıt bağımsız kontrolden geçer (`briefs/ikinci-kontrol.md`). Anlaşmazlık `beklemede` kalır.
6. **Yazma ve sınama.** `apply.py` kararları ve bağları yazar; var olan bağa ve önermeye dokunmaz, yalnız gerekirse aile kimliği ekler. Ardından derleme ve testler çalışır.
7. **Ölçüm.** `measure_bias.py` her paketten sonra aynı ölçümü üretir (`bias/<paket>.json`): sûre başına okunma payı, yakın çift payı ve üç karşılaştırma tabanı, benzerlik eşitlenmiş yakınlık etkisi, kör okumayla uyum, okuyucu farkları, bağımsız listelerin kapsaması.

Durdurma ölçüsü: 3. paketten o pakete kadar okunan bütün çiftlerde yakınlık etkisi hata payının iki katını aşarsa ya da kör okumada yakın çiftlerin uyumu uzaklardan belirgin ayrılırsa sonraki paket okunmadan nedeni aranır. Tek paketin ölçümü de yazılır; 38 pakette birkaç tanesinin yalnız rastlantıyla sınırı aşması beklendiği için tek başına durdurma sebebi değildir (bu ayrım 4. paket okunmadan önce kondu).

```bash
python3 research/cross-surah/packs.py read  04 --dir /tmp/atlas-04   # ilk okuma paketleri
python3 research/cross-surah/packs.py blind 04 --dir /tmp/atlas-04   # kör okuma paketleri
python3 research/cross-surah/packs.py third 04 --dir /tmp/atlas-04   # iki okuma bitince
python3 research/cross-surah/packs.py check 04 --dir /tmp/atlas-04   # üçüncü okuma bitince
python3 research/cross-surah/apply.py 04 --dir /tmp/atlas-04 --date YYYY-AA-GG
npm run build:meaning && node scripts/prepare-data.mjs
python3 research/cross-surah/measure_bias.py tum-kuran-04
python3 research/cross-surah/update_docs.py
npm test && npm run build && npm run validate:worker && npm run validate:decisions
python3 -m unittest discover research/cross-surah/tests
```

`tests/cross-surah-packages.test.mjs` şunu zorunlu tutar: her aday ya karara bağlanmıştır ya da tek bir pakettedir; başlanan paket eksiksizdir; paketler aynı boyda, aynı yakınlık payında ve en az 95 sûreye yayılmıştır.

## Kanıt paketi: tum-kuran-03

1.010 çift, 114 sûrenin hepsinden. 401 kabul, 17 analitik, 575 ret, 17 beklemede.

| Ölçüm | Eski yöntem (paket 01) | Yeni yöntem (paket 03) |
|---|---:|---:|
| Okunan çiftlerin geldiği sûre sayısı | 106 | 114 |
| Okunan çiftlerde yakın payı | %28,2 | %13,6 (bütün adaylarda %14,5) |
| Kabul edilenlerde yakın payı | %32,1 | %16,0 |
| Sûreler arasında okunma payı farkı (değişim katsayısı) | 1,13 | 0,38 (kusursuz rastgele okumada 0,31) |
| Benzerlik eşitken yakınlığın etkisi | −0,15 ± 0,11 | +0,25 ± 0,20 (ikisi de belirgin değil) |

- **Kör okuma:** 1.010 çiftin 903'ünde aynı cevap çıktı. Uyum yakında 137'de 122, uzakta 873'te 781, ikisi de %89. Sûre adını görmek kararı ölçülebilir biçimde değiştirmiyor.
- **Gözden kaçan bağ:** 36 ret kör okumada bağ göründü; üçüncü okuma 21'ini kabul etti. İkinci kontrolden sonra 21'i de grafta. Aynı oran geçerliyse ilk iki paketin 2.278 reddinde yaklaşık 80 bağ kaçmış olabilir.
- **Yeni liste daha verimli:** yeni adayların 536'sından 235'i (%44), eski listeden kalanların 474'ünden 166'sı (%35) kabul edildi.
- **İkinci kontrol:** 428 kayıttan 338'i olduğu gibi geçti, 80'inin metni düzeltildi, 10'u anlaşmazlıkla beklemeye alındı.

## Sınırlar

- Yeni seçim bağımsız listelerin yarısından azını buluyor: tefsir kaynaklı 31 çiftin 11'i, geliştirme listesindeki 29 çiftin 14'ü. İki liste ve bugünkü graf birlikte geliştirme listesinin 15'ini kapsıyor. Kelime ortaklığı olmayan bağlar için anlam vektörü modeli (BGE-M3) gerekir; bu ortamda indirilemedi. "Bütün adaylar okundu" demek "bütün bağlar bulundu" demek değildir.
- Puan modeli yapay zekâ kararlarından öğrenir. Bu yüzden taban sınır her ayete puandan bağımsız 5 aday verir ve kapsama, öğrenmede kullanılmayan listelerle ölçülür.
- Okuyucuların hepsi aynı aileden yapay zekâdır. Kör okuma sûre adının etkisini ölçer, ortak bir okuma hatasını yakalamaz.
