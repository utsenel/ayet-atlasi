# Âyet Atlası — V6-H Hibrit Yöntem ve Devir-Teslim (Handoff) Kılavuzu

Bu belge, **Âyet Atlası** projesinde kullanılan **V6-H İki Aşamalı Hibrit Anlam Grafı Yöntemi**nin tüm teknik ayrıntılarını, bağlayıcı V5 sözleşme kurallarını, mevcut ilerleme durumunu ve çalışmayı kaldığı yerden (27. cüz / 57. sûreden geriye doğru `22:25`'e kadar) kesintisiz sürdürmek için gereken komut ve ajan şablonlarını içerir.

---

## 1. Dal (Branch) ve Depo Durumu

- **Aktif çalışma dalı:** `research/hybrid-v6-colab`
- **Dokunulmayan dallar:**
  - `main` dalına doğrudan commit yapılmaz; tüm çalışma `research/hybrid-v6-colab` üzerinden yürütülür ve kullanıcı onayıyla PR açılır.
  - Uzak depodaki eski `research/hybrid-v6` dalı başka bir çalışmaya ait dosyalar içerdiği için üzerine yazılmaz (`force-push` yapılmaz).
- **Anlık ilerleme özeti (son commit: `80700e0`):**
  - **İncelenen benzersiz ayet:** `3.751 / 6.236` (**%60,15**) — `0` mükerrer kayıt
  - **Tamamlanan bölümler:**
    - `1:1 – 22:24` (önceki ana çalışma + Fâtiha V6-H güçlendirmesi `surah-001-hybrid.json`)
    - **30. cüz (78–114. sûreler):** %100 tamamlandı (`surah-078` .. `surah-114`)
    - **29. cüz (67–77. sûreler):** %100 tamamlandı (`surah-067` .. `surah-077`)
    - **28. cüz (58–66. sûreler):** %100 tamamlandı (`surah-058` .. `surah-066`)
  - **V6-H hibrit tohum katkısı (20 dosya):** `50` yeni araştırma ailesi, `1.119` yeni önerme, `1.201` gerekçeli bağ (`editorial_reasoned`), `78` elenmiş tuzak (`negativePairs`).
  - **Derlenmiş V5 anlam grafiği toplamları (`node scripts/build-meaning.mjs`):**
    - `deepPropositions`: `7.952`
    - `deepRelations`: `3.575`
    - `deepCoveredVerses`: `3.857`
    - `versesWithMeaningRelations`: `3.559`
    - `families`: `215`
    - `negativeExamples`: `385`
    - Doğrulama hataları: `0` | Python birim testleri: `7/7 OK`
  - **Kalan incelenmemiş kapsam:** **36 sûrede 2.485 ayet** (`22:25–22:78` + `23–57. sûreler`).

---

## 2. Kullanılan Yöntem: İki Aşamalı V6-H Hibrit Mimari

Yöntem, hem **tam korpus kapsam garantisi** (her ayetin diğer 6.235 ayetin tamamıyla sistematik kıyaslanması) hem de **yüksek anlamsal doğruluk** (eşsesli kök, kalıp ifade ve yüzeysel benzerlik tuzaklarının elenmesi) sağlamak üzere iki ayrık bölümden oluşur.

### Bölüm A — Tam Korpus Çok Kanallı Keşif (`research/hybrid-v6/`)

Amaç: 6.236 ayetin tamamını 6.235 diğer ayetle (**38.881.460 yönlü kıyas**) tarayıp her ayet için yüksek hatırlamalı (high-recall) aday kuyrukları üretmek.

1. **Normalizasyon ve Ön İşleme (`research/hybrid-v6/normalize.py`):**
   - `data/corpus.json` SHA-256 ile bütünlük kontrolünden geçirilir ve asla değiştirilmez.
   - Sûre başı Besmelesi metinden ayrıştırılır (`1:1` ve `27:30` istisna olarak korunur).
   - QAC morfoloji verisinden içerik kökleri çıkarılır; `gyr`, `kwn`, `qwl` gibi yüksek gürültülü durak kökler (`STOP_ROOTS`) ve işlev sözcükleri (`CONTENT_POS` dışı) filtrelenir.
   - Bağlam pencereleri kesinlikle sûre sınırını aşmaz.
2. **5 Ayrı Keşif Kanalı (`research/hybrid-v6/channels.py`):**
   - `ar_char_tfidf`: Arapça karakter n-gram TF-IDF (lafzî ve morfolojik paralellikler)
   - `ar_morph_bm25`: QAC içerik kökleri üzerinde BM25 (Fâtiha kıyaslamasında en yüksek tekil başarı)
   - `tr_bm25`: Türkçe meal metni üzerinde BM25 (kavramsal çağrışım)
   - `dense_ar` / `dense_tr`: Yoğun vektör gömmeleri (`colab-gpu` profilinde `BAAI/bge-m3`, `local-cpu` profilinde `fastembed` düşük ağırlıkla)
   - `ontology_struct`: Mevcut V5 aile/aktör/yüklem/ontoloji ters dizini
3. **Anti-Gürültü Birleştirme ve Kademelendirme:**
   - `rrf_fuse` + `specialist_quota_union`: Her uzman kanalın üst adayları havuzda korunur (Fâtiha 19 referans bağında yalnızca sözlüksel kanallarla `R@120 = 16/19 = %84,2`).
   - `count_supporting_signals` ve `adaptive_rerank_cutoff`: Çoklu sinyal desteği ve uyarlanabilir kesme ile gürültü azaltılır.
   - Adaylar 3 kademeye ayrılır: `tier1_protected` (`4.628`), `tier2_priority` (`144.082`), `tier3_deferred` (`601.080`).
4. **Tam Tarama Özeti ve Yeniden Üretim:**
   - Tüm 114 sûrenin tam taraması tamamlanmıştır; özet `work/hybrid-v6/FULL_QURAN_SCAN_SUMMARY.json` dosyasındadır.
   - Aday kuyrukları (`work/hybrid-v6/queues/surah-NNN.queue.json`) ve SQLite önbelleği (`research/hybrid-v6/.cache/state.sqlite3`) boyut nedeniyle `.gitignore` içindedir. Yeni bir ortamda kuyrukları yeniden üretmek için:
     ```bash
     # Yerel CPU (hızlı, reranker kapalı)
     .venv/bin/python -m research.hybrid-v6.run --profile local-cpu --no-rerank
     .venv/bin/python -m research.hybrid-v6.export_queue

     # Veya Colab GPU (BAAI/bge-m3 + bge-reranker-v2-m3)
     # Defter: research/hybrid-v6/colab_part_a_discovery.ipynb
     ```

### Bölüm B — Savcı–Hakem Editoryal V5 Sentezi

Bölüm A'dan gelen aday kuyrukları **doğrudan bağ olarak kabul edilmez**; yalnızca inceleme ipucu olarak kullanılır. Her ayet şu iki zihinsel süzgeçten geçirilir:

- **Savcı (Aday Üretimi ve Önerme Kurma):** Ayetin Arapça metni (`data/corpus.json`) bağlamıyla birlikte okunur; varsa mevcut tohumlardaki önerme kimliği yeniden kullanılır, yoksa atomik bir V5 önermesi oluşturulur. Kuyruktaki `tier1_protected` / `tier2_priority` adayları ve sûre içi akış incelenerek olası bağlar önerilir.
- **Hakem (Sıkı Eleme ve Tuzak Kaydı):**
  - Eşsesli kök (ör. `fjr`: fecir/şafak vs. feceret/günahkârlar; `Hmm`: yakın dost vs. kaynar su; `wzr`: sığınak vs. günah yükü), kalıp kapanış (`غَفُورٌ رَّحِيمٌ`, `لَآ أُقْسِمُ`) veya bağlam dışı yüzeysel kelime çakışmaları **reddedilir**.
  - Her pakette en öğretici **3–4 elenmiş tuzak** açık Türkçe gerekçeyle `negativePairs` dizisine yazılır (bu kayıtlar sonraki taramalarda ve değerlendirmelerde negatif kıyas örneği işlevi görür).
  - Yalnızca metinsel ve anlamsal olarak açıkça gerekçelendirilebilen bağlar `evidenceStatus: "editorial_reasoned"` etiketiyle kabul edilir.

---

## 3. Bağlayıcı V5 Sözleşme Kuralları (`docs/MEANING_CONTRACT_V5.md`)

Her yeni tohum (`data/meaning-seeds/surah-XXX-YYY-hybrid.json`) ve sûre inceleme dosyası (`data/surah-reviews/surah-NNN.json`) aşağıdaki kurallara %100 uymak zorundadır:

1. **İlişki türleri:** Yalnızca V5 sözleşmesindeki **12 ilişki türü** kullanılabilir.
2. **Aynı ayet yasağı:** `from` ve `to` önermeleri aynı ayete (`verseId`) ait olamaz.
3. **Ortak `familyId` şartı:** Bir bağın `from` ve `to` önermelerinin ikisi de o bağın `familyId` değerini kendi `familyIds` dizisinde taşımalıdır.
4. **Mevcut önermeleri yeniden kullanma:** Başka bir tohum dosyasında (`ethics.json`, `narratives.json`, `practice.json`, `surah-002-*.json` veya önceki `*-hybrid.json` dosyaları) o ayet için zaten tanımlı bir önerme varsa:
   - Diğer tohum dosyaları **düzenlenmez**.
   - Mevcut önerme ID'si `surah-reviews` dosyasında ve yeni bağlarda doğrudan kullanılır; bağ kurarken o mevcut önermenin `familyIds` listesindeki bir `familyId` seçilir (ve yeni önermenin `familyIds` dizisine o `familyId` eklenir).
   - Yalnızca ayette tamamen farklı, ikinci bir bağımsız hüküm/cümle varsa ek önerme açılabilir.
5. **Birebir Arapça alt dize (`patternAr`):** Her önermenin (ve varsa koşul/istisna/amaç/sonuç fasetlerinin) `patternAr` alanı, `data/corpus.json` içindeki ilgili ayetin Arapça metninin **birebir alt dizesi** (verbatim substring) olmalıdır. `data/corpus.json` asla düzenlenmez.
6. **Epistemik dürüstlük:** Tüm editoryal bağlarda `evidenceStatus: "editorial_reasoned"` kullanılır; asla uzman/âlim onayı veya uydurma kaynak atfı yazılmaz.
7. **Sûre inceleme kapsamı:** İncelenen sûrenin her ayeti `data/surah-reviews/surah-NNN.json` (veya uzun sûrelerde `surah-NNN-a.json`, `surah-NNN-b.json` — mevcut aralıklarla çakışmadan) içinde `clauseCoverage: "reviewed"` ve en az bir geçerli `propositionId` ile yer almalıdır.
8. **Derlenmiş grafiği commit etmeme:** `node scripts/build-meaning.mjs` doğrulama için çalıştırılır; ardından `git checkout -- data/meaning-graph.json` ile derlenmiş çıktı geri alınır (depoda yalnızca kaynak tohum ve inceleme dosyaları commit edilir).
9. **Referans şema dosyaları:**
   - Tohum şeması: `data/meaning-seeds/surah-108-111-hybrid.json`
   - İnceleme şeması: `data/surah-reviews/surah-108.json`

---

## 4. Dalga (Wave) İş Akışı ve Doğrulama Komutları

### Adım 1 — Dalga Öncesi Mevcut Önerme Taraması

Bir sonraki sûre grubuna (ör. 51–57) başlamadan önce mevcut önerme ID'lerini listelemek için:

```bash
python3 - <<'EOF'
import json, glob
START, END = 51, 57  # hedef sûre aralığı
existing = {s: [] for s in range(START, END + 1)}
for f in sorted(glob.glob('data/meaning-seeds/*.json')):
    d = json.load(open(f))
    for p in d.get('propositions', []):
        vid = p.get('verseId', '')
        if ':' in vid:
            s = int(vid.split(':')[0])
            if START <= s <= END:
                existing[s].append((p['id'], vid, p.get('familyIds', []), f.split('/')[-1]))
for s, items in existing.items():
    print(f"Surah {s}: {len(items)} existing -> {items}")
EOF
```

### Adım 2 — Paralel Ajan Dağıtımı

- Ajan başına ideal yük: **50–95 ayet** (aynı anda **2–3 paralel ajan**; daha fazlası kota sınırına takılabilir).
- Uzun sûreler (100+ ayet, ör. `23` [118], `26` [227], `37` [182]) pasaj aralıklarına bölünmelidir (ör. `surah-026-a.json`, `surah-026-b.json`, `surah-026-c.json`).
- **Özel dikkat (`Surah 22`):** `data/surah-reviews/surah-022-a.json` zaten `22:1–22:24` aralığını kapsar. Kalan `22:25–22:78` (54 ayet) için **`surah-022-b.json`** oluşturulmalı ve `22:1–24` ile kesinlikle çakışmamalıdır.

### Adım 3 — Hazır Ajan Görev Şablonu (Prompt)

Yeni bir oturumda veya alt ajanda aşağıdaki şablon doğrudan kullanılabilir:

```text
Repo: /home/antigravity/utsenel/ayet-atlasi, branch research/hybrid-v6-colab (do NOT switch branch, do NOT git commit/push, do NOT run git checkout).
Task: V5 editorial meaning review (Part B: Savcı-Hakem) for Surahs <S_START>..<S_END> (<SURE_ADLARI> — <AYET_SAYISI> verses total).
1. Read docs/MEANING_CONTRACT_V5.md first (binding contract).
2. Use data/meaning-seeds/surah-108-111-hybrid.json and data/surah-reviews/surah-108.json as exact schema references.
3. Read candidate queues in work/hybrid-v6/queues/surah-<NNN>.queue.json (from the 6,236-verse scan). Treat candidates as hints only; reject lexical/homonym/false-parallel traps and record 4 negativePairs with clear Turkish reasons.
4. Existing propositions already in data/meaning-seeds/ for these surahs (REUSE their IDs instead of duplicating; do NOT edit other seed files):
   <ADIM_1_CIKTISI>
5. Cross-surah relations may point to existing propositions anywhere in data/meaning-seeds/.
6. Strict V5 rules: only the 12 V5 relation types; no same-verse relations; both endpoints share relation.familyId; patternAr must be an exact verbatim substring of the verse Arabic in data/corpus.json (never edit corpus.json); evidenceStatus 'editorial_reasoned'; Turkish text fields; never claim expert approval.
6b. Mümkün olan yerlerde genel complemented_by yerine daha spesifik ilişki türlerini (cause_to_consequence, conditioned_by, contrasted_with, means_to_goal, specified_by) tercih et.
7. Create ONLY these files (delete any temporary helper scripts before finishing!):
   - data/meaning-seeds/surah-<XXX>-<YYY>-hybrid.json
   - data/surah-reviews/surah-<NNN>.json ...
   Every verse must be listed with clauseCoverage: "reviewed" and at least one valid propositionId.
8. Validate by running `node scripts/build-meaning.mjs` and ensuring 0 errors (do NOT run git checkout; parent agent handles cleanup/commit).
9. Report: verses covered, new propositions, relations, negativePairs, and build-meaning validation summary.
```

### Adım 4 — Dalga Sonrası Doğrulama, Temizlik ve Push

Her dalga bittikten sonra tek blokta doğrulama:

```bash
node scripts/build-meaning.mjs && python3 - <<'EOF'
import json, glob
from collections import Counter
seen = Counter()
for f in sorted(glob.glob('data/surah-reviews/*.json')):
    for v in json.load(open(f)).get('verses', []):
        seen[v['verseId']] += 1
dups = {k: c for k, c in seen.items() if c > 1}
print(f"Unique reviewed verses: {len(seen)}/6236, duplicates: {len(dups)}")
assert not dups, f"DUPLICATES FOUND: {list(dups.items())[:10]}"
EOF
.venv/bin/python -m unittest discover -s research/hybrid-v6/tests -v
git checkout -- data/meaning-graph.json
git status --short
```

Ardından yalnızca yeni tohum ve inceleme dosyaları eklenerek commit + push yapılır:

```bash
git add data/meaning-seeds/surah-...-hybrid.json data/surah-reviews/surah-....json
git commit -m "Complete Juz XX Wave YY Part B (Surahs ..., N verses, M relations, K negativePairs)"
git push origin research/hybrid-v6-colab
```

---

## 5. Kalan 36 Sûrenin (2.485 Ayet) Önerilen Dalga Planı

Aşağıdaki sıra 27. cüzden geriye doğru (`57 → 22:25`) devam edecek şekilde düzenlenmiştir:

| Dalga | Cüz / Bölüm | Sûreler | Ayet | Önerilen Ajan Bölüşümü |
| :--- | :--- | :--- | ---: | :--- |
| **Wave 5A** | 27. cüz (1/2) | 55 (Rahmân), 56 (Vâkıa), 57 (Hadîd) | 203 | `55` (78), `56` (96), `57` (29) |
| **Wave 5B** | 27. cüz (2/2) | 51 (Zâriyât), 52 (Tûr), 53 (Necm), 54 (Kamer) | 226 | `51–52` (109), `53` (62), `54` (55) |
| **Wave 6** | 26. cüz | 46 (Ahkâf), 47 (Muhammed), 48 (Fetih), 49 (Hucurât), 50 (Kāf) | 165 | `46–47` (73), `48–50` (92) |
| **Wave 7** | 25. cüz | 42 (Şûrâ), 43 (Zuhruf), 44 (Duhân), 45 (Câsiye) | 238 | `42–43` (142 → 2 ajan: `42`, `43`), `44–45` (96) |
| **Wave 8** | 24. cüz | 39 (Zümer), 40 (Mü'min), 41 (Fussilet) | 214 | `39` (75), `40` (85), `41` (54) |
| **Wave 9** | 23. cüz | 36 (Yâsîn), 37 (Sâffât), 38 (Sâd) | 353 | `36` (83), `37-a` (`1–90`), `37-b` (`91–182`), `38` (88) |
| **Wave 10** | 22. cüz | 33 (Ahzâb), 34 (Sebe'), 35 (Fâtır) | 172 | `33` (73), `34–35` (99) |
| **Wave 11** | 21. cüz | 29 (Ankebût), 30 (Rûm), 31 (Lokmân), 32 (Secde) | 193 | `29` (69), `30` (60), `31–32` (64) |
| **Wave 12** | 20. cüz | 27 (Neml), 28 (Kasas) | 181 | `27` (93), `28` (88) |
| **Wave 13** | 19. cüz | 25 (Furkân), 26 (Şuarâ) | 304 | `25` (77), `26-a` (`1–89`), `26-b` (`90–159`), `26-c` (`160–227`) |
| **Wave 14** | 17–18. cüz | 22:25–78 (Hac kalan), 23 (Mü'minûn), 24 (Nûr) | 236 | `22-b` (`22:25–78`, 54), `23-a` (`1–60`), `23-b` (`61–118`), `24` (64) |

> **Not:** `Wave 5A` için daha önce mevcut önermeler taranmıştır:
> - **Surah 55:** 0 mevcut (31 nakarat ayeti `فَبِأَىِّ ءَالَآءِ رَبِّكُمَا تُكَذِّبَانِ` her biri kendi bağlamına özgü önermeyle işlenmeli)
> - **Surah 56:** `s099h-56-4-earth-shaken` (`56:4`, `s099-102-reckoning-scales`), `s102h-56-95-truth-of-certainty` (`56:95`, `s099-102-reckoning-scales`)
> - **Surah 57:** `s002c-good-loan-parallel` (`57:11`, `s002c-giving`/`s002c-narrative`), `s002a-x57-16-harden-warning` (`57:16`, `s002a-signs`), `nar-57-20-transience` (`57:20`, `nar-world-account`)

---

## 6. Final Kontroller ve PR Açılışı

Tüm 6.236 ayet tamamlandığında:
1. `node scripts/build-meaning.mjs` ile 0 hata ve `6236/6236` benzersiz ayet (0 mükerrer) doğrulanır.
2. `.venv/bin/python -m unittest discover -s research/hybrid-v6/tests -v` çalıştırılır.
3. Gerekli Node sürümü (`>= 24`) bulunan ortamda `npm test`, `npm run build` ve `npm run validate:worker` çalıştırılır.
4. `research/hybrid-v6-colab` dalından `main` dalına PR açılır:
   `https://github.com/utsenel/ayet-atlasi/pull/new/research/hybrid-v6-colab`
