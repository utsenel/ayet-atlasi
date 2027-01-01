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

1. **Aday listesi: anlam vektörleri.** Her ayet tek başına BGE-M3 ile vektöre çevrilir (`embed.py`); komşu ayet, sûre adı ve numara modele verilmez. Üç ayrı vektör vardır: harekesiz Arapça, Türkçe meal ve ayetin her anlam önermesi. `vectors.py` 6.236 ayetin hepsini birbiriyle karşılaştırır (19.440.730 çift), her şeye benzeyen genel ayetlerin payını düşer, üç puanı eşit ağırlıkla birleştirir. `build_vector_list.py` her ayete en yakın 10 ayeti verir (`vektor.tsv`). Sûre numarası, mesafe, ortak kelime ve eski kararlar hesaba girmez. Puan yalnız neyin okunacağını seçer; okuyucuya gösterilmez, bağ gerekçesi olmaz.
2. **Paketler.** `make_packages.py` listeyi yaklaşık 1.000 çiftlik paketlere böler (`paket-plani.tsv`): önce her ayetin en yakın beşi (paket 04–20), sonra altıncıdan onuncuya kadar olanlar (21–38). Ortak ayeti olan en çok 8 çift bir arada kalır; mushafta yan yana duran gruplar farklı paketlere dağıtılır. Her paket Kur'an'ın tamamına yayılır, hiçbir çift dışarıda kalmaz.
3. **İlk okuma.** Okuyucu iki ayetin Arapçasını, mealini, komşu ayetlerini ve önermelerini okur, dört karardan birini gerekçesiyle yazar (`briefs/ilk-karar.md`). Komşu ayetler yalnız kimin konuştuğunu ve zamirleri anlamak içindir; bağ gerekçesi olmaz.
4. **Kör okuma.** Başka bir okuyucu aynı çiftleri sûre adı, ayet numarası ve ilk karar olmadan okur (`briefs/kor-okuma.md`). İlk okuyucunun reddettiği, kör okuyucunun bağ gördüğü çift üçüncü kez, baştan okunur.
5. **İkinci kontrol.** Her kabul ve analitik kayıt bağımsız kontrolden geçer (`briefs/ikinci-kontrol.md`). Anlaşmazlık `beklemede` kalır.
6. **Yazma ve sınama.** `apply.py` kararları ve bağları yazar; var olan bağa ve önermeye dokunmaz, yalnız gerekirse aile kimliği ekler. Ardından derleme ve testler çalışır.
7. **Ölçüm.** `measure_bias.py` her paketten sonra aynı ölçümü üretir (`bias/<paket>.json`): sûre başına okunma payı, yakın çift payı ve üç karşılaştırma tabanı, benzerlik eşitlenmiş yakınlık etkisi, kör okumayla uyum, okuyucu farkları, bağımsız listelerin kapsaması.

Durdurma ölçüsü: 3. paketten o pakete kadar okunan bütün çiftlerde yakınlık etkisi hata payının iki katını aşarsa ya da kör okumada yakın çiftlerin uyumu uzaklardan belirgin ayrılırsa sonraki paket okunmadan nedeni aranır. Tek paketin ölçümü de yazılır; 35 pakette birkaç tanesinin yalnız rastlantıyla sınırı aşması beklendiği için tek başına durdurma sebebi değildir (bu ayrım 4. paket okunmadan önce kondu). Vektör listesinde aynı sûreden çiftler de olduğu için onların etkisi 4. paketten itibaren ayrı yazılır; yakınlık etkisi yalnız 1–3 sûre aralı çiftlerindir. 8. paket sonunda durum: 1–3 sûre aralı çiftlerde etki yok (−0,14 ± 0,09); aynı sûredeki çiftler ise eşit benzerlikte daha çok kabul ediliyor (0,32 ± 0,10). Sûre adını görmeyen okuyucuda da aynı yönde bir etki var (0,22 ± 0,10) ve aynı sûreden 630 çiftin adlı okumada 385'i, kör okumada 379'u bağlandı; yani farkın çoğu okuyucunun adı görmesinden gelmiyor. Kalan küçük farkın nedeni kanıtlanmadı, izlenmeye devam edilir.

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

`tests/cross-surah-packages.test.mjs` şunu zorunlu tutar: vektör listesindeki her aday tek bir pakettedir; başlanan paket eksiksizdir; paketler aynı boyda, kendi turunda aynı yakınlık payında ve en az 100 sûreye yayılmıştır.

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

Paket 03 bir önceki listeden, kelime ve kök benzerliğiyle seçilmiş çiftlerden okundu. Okuma, paketleme ve ölçüm adımları aynıdır; aday kaynağı o tarihten sonra değişti.

## Aday kaynağı neden değişti (2027-01-01)

İlk iki liste (`tum-kuran.tsv`, `tum-kuran-2.tsv`, 43.139 çift) yalnız kelime, kök ve önerme benzerliğiyle üretilmişti; anlam vektörü yoktu, ikinci listenin bir kanalı da komşu ayetleri katıyordu. Proje sahibi gerçek anlam vektörü istedi. Listeler kayıt olarak durur, okunmaları bırakıldı; verilmiş 4.737 karar geçerlidir.

| | Sayı |
|---|---:|
| Karşılaştırılan ayet çifti | 19.440.730 |
| Her ayetin en yakın 10 ayetinden çıkan çift | 38.739 |
| Zaten grafta bağlı | 3.157 |
| Okunacak yeni çift (sözü aynı 76 farklı sûre çiftiyle) | 35.127 |
| Bunların farklı sûrelerden olanı | 31.624 |
| Eski iki listede hiç bulunmayanı | 27.336 |

- **Vektör isabetli:** daha önce okunmuş çiftlerden vektörün ilk beşe koyduğu 943'ün 600'ü (%64), altı ile on arasına koyduğu 384'ün 196'sı (%51) kabul edilmişti. Okunan bütün çiftlerde bu %36.
- **Arapça yazım önemli:** harekeli metin modelde dört kat fazla parçaya bölünüyor. Küçük bir denemede bilinen 57 bağın ortanca sırası harekeli yazımda 10, harekesizde 4 çıktı; harekesiz yazım kullanıldı.
- **Besmele ayıklandı:** metin dosyası 112 sûrenin ilk ayetinin başına besmeleyi yazıyor. Çıkarılmasa bu ayetlerin hepsi birbirine benzerdi.
- **Aynı sözlü ayetler** (182 tekrar) birbirinin yerini doldurmaz; karşılaştırmaya ilk geçtikleri yer girer.
- **Konu kümeleri işe yaramadı:** 150 kümede 148.944 çift çıkıyor, bilinen 66 çiftten en yakın 10 listesinin kaçırdığı yalnız 3 tanesini ekliyordu.

Model sürümü ve dosya özetleri `work/cross-surah/calibration/bge-m3.json`, listenin ölçümleri `calibration/vektor.json` içindedir. Vektör dosyaları (yaklaşık 96 MB) depoya konmadı; şu komutlarla 4 çekirdekli işlemcide yaklaşık 20 dakikada yeniden üretilir:

```bash
python3 -m pip install onnxruntime "tokenizers<1"
python3 research/cross-surah/embed.py fetch --dir /tmp/bge-m3
python3 research/cross-surah/embed.py check --dir /tmp/bge-m3
python3 research/cross-surah/embed.py run --dir /tmp/bge-m3
python3 research/cross-surah/build_vector_list.py --dir /tmp/bge-m3 --dry
```

## Sınırlar

- Vektör de bütün bağları bulmuyor. Her ayetin en yakın 10'u, tefsirlerin açıkça bağladığı 39 çiftin 12'sini ve 30 çiftlik geliştirme listesinin 12'sini içeriyor; en yakın 50'ye çıkınca 19 ve 20. Bir ayetin bir yargısını başka ayetin bir ayrıntısına bağlayan tefsir bağları genel anlam benzerliğinde geride kalıyor.
- Önceki karar oranları kelime ortaklığı da olan çiftlerden geliyor. Ortak kelimesi olmayan yeni çiftlerde kabul oranı ilk paket okununca görülecek.
- Okuyucuların hepsi aynı aileden yapay zekâdır. Kör okuma sûre adının etkisini ölçer, ortak bir okuma hatasını yakalamaz.
