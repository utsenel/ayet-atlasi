# Fâtiha Sûresi (1:1–7) — V6-H Hibrit Tarama ve Ontoloji Yöntem Çalışması

**Dal:** `research/hybrid-v6` · **Tarih:** 2026-12-16 · **Korpus:** `data/corpus.json` (6.236 ayet, SHA-256: `a8e06e961a8d...`)  
**Kapsam:** $7 \times 6.235 = \mathbf{43.645}$ yönlü tam korpus karşılaştırması (öz-eşleşme hariç).  
**Durum:** Araştırma ve yöntem doğrulama çalışmasıdır; `main` dalındaki üretim V5 grafı değiştirilmemiştir. Bağımsız tefsir uzmanı onayı iddia edilmez.

---

## 1. Deney Düzeneği ve Performans Ölçümü

4 CPU çekirdeği / 15 GiB RAM (GPU yok) üzerinde `research/hybrid-v6/run.py` çalıştırıldı. Tüm kanallar **sıfır sızıntı (leak-free)** kuralıyla kuruldu: mevcut V5 kenarları ve tefsir çapaları bağımsız arama puanına **katılmadı**, ayrı korunan kanal olarak tutuldu.

- **Sözcüksel Baseline (`ar_char_tfidf`):** Normalleştirilmiş Arapça karakter 3–5 gram TF-IDF (`0,98 sn`).
- **Arapça Kök + Lemma (`ar_morph_bm25`):** Quranic Arabic Corpus `ROOT:` + `LEM:` BM25 (`0,14 sn`).
- **Türkçe Yardımcı (`tr_bm25`):** Meal üzerinden BM25 (`0,40 sn`).
- **Yoğun Vektör (`dense_ar`, `dense_tr`):** ONNX `paraphrase-multilingual-MiniLM-L12-v2`, 6.236 ayetin tamamı için tek seferlik önbellek (`220,3 sn`).
- **Ontolojik / Yapısal (`ontology_struct`):** V3/V4 kavram/mention IDF çakışması + QurAna zamir/dil bağları + yerel pasaj komşuluğu (`0,78 sn`).
- **Tam Tarama + RRF (`43.645` çift):** **`0,505 sn`**.
- **Cross-Encoder Rerank:** ONNX INT8 `BAAI/bge-reranker-v2-m3-int8` ile ilk 80 bağımsız aday/ayet (560 çift): **`249,6 sn` (~4,1 dk)** — önceki PyTorch CPU pilotuna (58 dk) göre **~14 kat hızlanma**.

---

## 2. Eşit-K Bağımsız Ölçüm Sonuçları (Tarihsel 19 Yönlü V5 Fâtiha Referansı)

| Yöntem | MRR | R@20 | R@50 | R@100 | R@200 |
|---|---:|---:|---:|---:|---:|
| `ar_char_tfidf` (Baseline) | 0,051 | 3/19 (%15,8) | 7/19 (%36,8) | 8/19 (%42,1) | 8/19 (%42,1) |
| **`ar_morph_bm25` (QAC Kök+Lemma)** | **0,086** | **4/19 (%21,1)** | **9/19 (%47,4)** | **11/19 (%57,9)** | **12/19 (%63,2)** |
| `tr_bm25` | 0,021 | 2/19 (%10,5) | 2/19 (%10,5) | 3/19 (%15,8) | 3/19 (%15,8) |
| `dense_ar` (MiniLM) | 0,003 | 0/19 (%0,0) | 1/19 (%5,3) | 1/19 (%5,3) | 4/19 (%21,1) |
| `dense_tr` (MiniLM) | 0,031 | 2/19 (%10,5) | 2/19 (%10,5) | 4/19 (%21,1) | 6/19 (%31,6) |
| **`ontology_struct` (V3/V4 + Pasaj)** | **0,295** | **11/19 (%57,9)** | **12/19 (%63,2)** | **12/19 (%63,2)** | **12/19 (%63,2)** |
| `rrf_lexical_dense_only` | 0,051 | 3/19 (%15,8) | 8/19 (%42,1) | 9/19 (%47,4) | 10/19 (%52,6) |
| `rrf_all_independent` | 0,062 | 4/19 (%21,1) | 10/19 (%52,6) | 12/19 (%63,2) | **15/19 (%79,0)** |
| **`rrf_plus_bge_reranker_int8`** | 0,054 | **6/19 (%31,6)** | 10/19 (%52,6) | 12/19 (%63,2) | **15/19 (%79,0)** |

### 3 Kritik Yöntemsel Bulgu

1. **QAC Kök+Lemma BM25 (`ar_morph_bm25`), yüzey karakter TF-IDF’yi açık farkla geçti:** R@100’de `%42,1 → %57,9`, R@200’de `%42,1 → %63,2` (+21,1 puan) ve yalnızca `0,14 sn`.
2. **Küçük genel çok-dilli yoğun modeller (MiniLM) Klasik Arapça’da başarısız:** `dense_ar` R@100’de yalnızca `1/19 (%5,3)` bulabildi ve RRF ağırlığına girdiği için güçlü kanalları seyreltti. Klasik Arapça yoğun vektörü için `BAAI/bge-m3` veya Arapça-odaklı model kullanılmalı; zayıf model RRF’ye yüksek ağırlıkla sokulmamalı.
3. **Sadece RRF değil, "Uzman Kanal Kotalı Birleşimi" şart:** RRF@200’de kaçan 4 tarihsel bağın 3’ü uzman kanallarda üst sıralardaydı (`1:5→11:123` morph #96, `1:6→2:2` ont #44, `1:7→6:153` morph #82; pasaj içi `1:2→1:3`, `1:3→1:4`, `1:4→1:3` ont #1–#4). RRF yerine **uzman kanal kotalı birleşim** (`ont` ilk 50 + `morph` ilk 100 + `RRF` ilk 100) uygulandığında, korunan çapa olmadan dahi tarihsel kapsama **18/19 (%94,7)** seviyesine çıkıyor. Kalan 1 bağ (`1:2→6:3`) düşük sözcük çakışmalı kavramsal bağ olduğundan ontoloji üst-yüklem eşleşmesi veya güçlü dense modelle yakalanır.

---

## 3. Fâtiha İçin Keşfedilen Yeni Adayların Editoryal ve Ontolojik Denetimi

43.645 karşılaştırmanın sonunda mevcut `data/meaning-seeds/surah-001.json` paketinde **hiç bulunmayan**, ancak tam özgün Arapça ve kapsam incelemesinde güçlü aday olarak öne çıkan çiftler:

### A. Güçlü Yeni Anlam Bağı Adayları (Editoryal İnceleme / V5 Entegrasyonuna Aday)

| Kaynak → Hedef | Sıra (CE / RRF) | Önerilen V5 Türü | Arapça Dayanak & Birlikte Okuma Kazancı |
|---|---:|---|---|
| `1:2` → `45:36` | CE #2 / RRF #4 | `explained_by` | `فَلِلَّهِ ٱلْحَمْدُ رَبِّ ٱلسَّمَٰوَٰتِ وَرَبِّ ٱلْأَرْضِ رَبِّ ٱلْعَٰلَمِينَ` — Âlemlerin Rabbi nitelemesini gökler ve yerin Rabbi ile açar. |
| `1:2` → `10:10` | CE #6 / RRF #7 | `complemented_by` | `وَءَاخِرُ دَعْوَىٰهُمْ أَنِ ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ` — Aynı hamd ibaresinin cennet ehlinin duası olarak kapanışta kullanımı. |
| `1:3` → `2:163` / `59:22` | CE #1 / CE #6 | `complemented_by` | `لَآ إِلَٰهَ إِلَّا هُوَ ٱلرَّحْمَٰنُ ٱلرَّحِيمُ` — Rahmân/Rahîm sıfatlarını doğrudan tevhid ve gayb/şehadet ilmiyle birlikte kurar. |
| `1:3` → `41:2` | CE #3 / RRF #1 | `complemented_by` | `تَنزِيلٌ مِّنَ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ` — Rahmet isimlerini vahyin kaynağına bağlar. |
| `1:4` → `25:26` | CE #1 / RRF #24 | `explained_by` | `ٱلْمُلْكُ يَوْمَئِذٍ ٱلْحَقُّ لِلرَّحْمَٰنِ` — Hesap gününün sahipliğini (1:4) rahmet sıfatıyla (1:3) tek cümlede birleştirir. |
| `1:4` → `70:26` | CE #3 / RRF #1 | `complemented_by` | `وَٱلَّذِينَ يُصَدِّقُونَ بِيَوْمِ ٱلدِّينِ` — Din gününü tasdik etme tutumunu 1:4’teki hükümranlık tasavvuruyla bağlar. |
| `1:5` → `2:45` | CE #4 / RRF #10 | `specified_by` | `وَٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ` — 1:5’teki yardım isteme (`نَسْتَعِينُ`) beyanının somut vasıtalarını (sabır ve namaz) belirtir. |
| `1:5` → `2:21` | CE #3 / RRF #59 | `complemented_by` | `يَٰٓأَيُّهَا ٱلنَّاسُ ٱعْبُدُوا۟ رَبَّكُمُ ٱلَّذِى خَلَقَكُمْ` — 1:5’teki kulluk beyanını tüm insanlara yönelen yaratıcıya kulluk emriyle okur. |
| `1:6` → `42:52` & `42:53` | CE #6 / CE #3 | `explained_by` | `وَإِنَّكَ لَتَهْدِىٓ إِلَىٰ صِرَٰطٍ مُّسْتَقِيمٍ · صِرَٰطِ ٱللَّهِ...` — 1:6–1:7’deki yol duasının Kur’an’daki en doğrudan sözdizimsel/anlamsal karşılığı. |
| `1:6` → `19:36` & `43:64` | CE #2 / CE #3 | `explained_by` | `إِنَّ ٱللَّهَ رَبِّى وَرَبُّكُمْ فَٱعْبُدُوهُ هَٰذَا صِرَٰطٌ مُّسْتَقِيمٌ` — Mevcut V5’te yalnız `3:51` vardı; iki paralel peygamberî beyan kaçmıştı. |
| `1:7` → `19:58` | CE #2 / RRF #47 | `explained_by` | `أُو۟لَٰٓئِكَ ٱلَّذِينَ أَنْعَمَ ٱللَّهُ عَلَيْهِم مِّنَ ٱلنَّبِيِّـۧنَ...` — Mevcut V5’te yalnız `4:69` vardı; aynı ibareyi taşıyan Meryem 58 kaçmıştı. |

### B. Yüksek Reranker Puanına Rağmen REDDEDİLMESİ Gereken Tuzak Adaylar (Negatif / Analitik Örnekler)

| Kaynak → Hedef | Sıra | Karar | Gerekçe |
|---|---:|---|---|
| `1:7` → `74:10` | **CE #1** | **RET** | `عَلَى ٱلْكَٰفِرِينَ غَيْرُ يَسِيرٍ` — Yalnız `غَيْر` (`gyr`) edatı ve olumsuzlama yüzünden cross-encoder #1 vermiş; anlam bağı yok. |
| `1:5` → `88:25` | **CE #1** | **RET** | `إِنَّ إِلَيْنَآ إِيَابَهُمْ` — Sıfır ortak kök; öne alınmış zamir vurgusu benzerliği anlam bağı değildir. |
| `1:4` → `30:43` | **CE #2** | **ANALİTİK / NEGATİF** | `لِلدِّينِ ٱلْقَيِّمِ` — `dîn` kelimesinin çok anlamlılık tuzağı (1:4 hesap günü vs 30:43 dosdoğru din; `109:6` ile aynı kategori). |

---

## 4. Tüm Kur’an’a Ölçekleme İçin Doğrulanmış Protokol

1. **Tekrar Çalıştırılabilir Checkpoint CLI:** `research/hybrid-v6/run.py` her ayeti 6.235 ayete karşı tarayıp SQLite (`state.sqlite3`) içine kaydeder.
2. **İyileştirilmiş Kanal Bileşimi:** `ar_morph_bm25` + `ontology_struct` + `ar_char_tfidf` + `tr_bm25` + (MiniLM yerine `BAAI/bge-m3` veya Arapça-odaklı dense) → **Uzman Kanal Kotalı Birleşim + RRF** → **`BAAI/bge-reranker-v2-m3-int8`** (ilk 40–60 aday/ayet) → **Kör Editoryal & Ontolojik Doğrulama**.
3. **Süre Gerçekçiliği (4 CPU):**
   - 6.236 ayetin tamamı için 4 hızlı kanal + RRF taraması: **~7–10 dakika toplam**.
   - Cross-encoder (`bge-reranker-v2-m3-int8`) 40 aday/ayet ile çalıştırılırsa ayet başına ~18 sn (ör. 100 ayetlik sûre ~30 dk; GPU’da <1 dk).
4. **H06 Sonraki Adım:** Yukarıdaki 11+ yeni Fâtiha adayının tefsir kontrolüyle `data/meaning-seeds/surah-001-hybrid.json` ve `negativePairs` (`1:7→74:10`, `1:4→30:43`) paketine dönüştürülüp V5 CI’dan geçirilmesi.
