# Âyet Atlası — Tüm Kur’an Uygulama ve Ajan Devir Rehberi (V6-H)

Bu belge, Âyet Atlası’nda kurgulanan **V6-H hibrit yöntemini** kalan tüm Kur’an adaylarına en yüksek titizlikle uygulayacak herhangi bir yapay zekâ ajanı veya geliştirici için **tek başına yeterli, uçtan uca uygulama protokolüdür**.

---

## 1. Veriye Nasıl Ulaşılır?

### A) GitHub’da Zaten Hazır Olanlar (Kalan 21.200 Çift İçin Yeterli)
Ajanın kalan tüm Kur’an çalışmasını yürütmesi için gereken **tüm kanonik veriler, kodlar ve aday listesi GitHub’da (`main` dalında) mevcuttur**:

```bash
git clone https://github.com/utsenel/ayet-atlasi.git
cd ayet-atlasi
```

| Yol | İçerik |
|---|---|
| `data/corpus.json` | 6.236 ayetin harekeli Uthmani Arapça metni ve Türkçe meali (**salt okunur, değiştirilmez**) |
| `data/meaning-seeds/surah-*.json` | 114 sûrenin tamamına ait 10.936 önerme ve mevcut anlam bağları |
| `data/meaning-seeds/cross-surah-*.json` | Sûreler arası kabul edilmiş anlam bağları (örnek şablon: `cross-surah-101-tum-kuran.json`) |
| `data/analytical-seeds/cross-surah-*.json` | Sûreler arası analitik karşılaştırmalar (örnek şablon: `cross-surah-101-tum-kuran.json`) |
| `data/semantic-sources/quranic-corpus-morphology-0.4.txt` | Arapça kök/lemma morfoloji kaynağı |
| `work/cross-surah/candidates/tum-kuran.tsv` | **23.689 sûreler arası aday çiftin tamamı** (1–4. kanallardan üretilmiş) |
| `work/cross-surah/queues/tum-kuran-01.json` | İlk paket kuyruk şeması (2.489 çift) |
| `work/cross-surah/decisions/tum-kuran-01.jsonl` | İlk paket karar defteri (örnek referans) |
| `work/cross-surah/README.md` | Karar defteri kuralları ve paket ilerleme tablosu |
| `work/cross-surah/full-audit/` | 7.871 bağın çift okuma kayıtları, 417 önerme notu ve 10 silme önerisi |
| `research/hybrid-v6/` | 5 kanallı tarama kodu (`run.py`, `channels.py`, `export_cross_surah.py`) ve `colab_part_a_discovery.ipynb` |
| `scripts/` | `build-meaning.mjs`, `validate-decisions.mjs`, `audit-meaning-graph.mjs`, `build.mjs` |

### B) GitHub’da Olmayanlar (Yalnız Yeniden Tarama / BGE-M3 İçin)
Aşağıdaki büyük ara önbellekler `.gitignore` altındadır ve GitHub’ın 100 MB tek dosya sınırı nedeniyle GitHub’a push’lanmamıştır:
- `research/hybrid-v6/.cache/state.sqlite3` (280 MB) ve iki adet MiniLM `.npz` dosyası (17’şer MB)
- `work/hybrid-v6/queues/surah-*.queue.json` (114 sûrenin ham kuyrukları, ~257 MB)

Bu dosyalar **Google Drive**’da `Ayet Atlası - Vektör Sonuçları / ayet-atlasi-hybrid-v6-vector-results.tar.gz` (~135 MB) olarak yedeklidir.
> **Önemli:** Kalan 21.200 çiftin karara bağlanması için bu Drive arşivine **ihtiyaç yoktur**; çünkü tüm aday listesi `work/cross-surah/candidates/tum-kuran.tsv` olarak zaten GitHub’dadır.

---

## 2. Ortam ve Kurulum Gereksinimleri

### Zorunlu (Karar, Seed, Derleme ve Doğrulama İçin)
- **Git**
- **Node.js ≥ 24** (`package.json` `engines.node: ">=24"`; Node 22 ile de `build:meaning`, `validate:decisions`, `audit:graph`, `npm test` ve `npm run build` çalışır ancak 24 önerilir)
- Harici npm paketi kurulumu gerekmez; derleme ve doğrulayıcılar yerleşik Node modülleriyle çalışır.

### Opsiyonel (Yalnız Faz 2 — BGE-M3 GPU Taraması İçin)
- Google Colab GPU (T4 / L4 / A100) veya CUDA destekli GPU + Python 3.12
- Defter: `research/hybrid-v6/colab_part_a_discovery.ipynb` (`BAAI/bge-m3` + `BAAI/bge-reranker-v2-m3`)

---

## 3. Mevcut Başlangıç Durumu (`main@a88e051`)

- İncelenen ayet: **6.236 / 6.236** (114 / 114 sûre)
- Anlam önermesi: **10.936** · Gerekçeli anlam bağı: **8.704** · Kavram ailesi: **552** · Olumsuz örnek: **652**
- Sûreler arası tam tarama kuyruğu (`tum-kuran.tsv`): **23.689 çift**
  - Tamamlanan (`tum-kuran-01`, commit `2ed7d09`): **2.489 çift** (833 `kabul`, 68 `analitik`, 1.556 `ret`, 32 `beklemede`)
  - **Kalan:** **21.200 çift** (`tum-kuran-02`’den başlayarak işlenecek)

---

## 4. Kırmızı Çizgiler (İhlal Edilemez Kurallar)

1. **Kutsal metne dokunulmaz:** `data/corpus.json` hiçbir aşamada değiştirilmez.
2. **Doğrudan `main`’e push yok:** Her paket veya çalışma grubu ayrı bir dalda yürütülür (örn. `work/tum-kuran-02`), PR ile birleştirilir.
3. **Uzman onayı iddia edilmez:** Tüm yeni kayıtlar yapay zekâ destekli editoryal okumadır (`evidenceStatus: "editorial_reasoned"`, `expertReviewed: false`). `source_attributed` etiketi yalnız kaynak belgede (Diyanet v2 / tefsir v4) aynı yargı açıkça anılıyorsa verilir.
4. **Kör inceleme (blind review):** Karar aşamasında `tum-kuran.tsv` içindeki `rank` ve skor alanları gizlenir; karar yalnız iki ayetin Arapça metni, meali ve bağlamına göre verilir.
5. **Birebir Uthmani Arapça kilidi:** `fromPatternAr`, `toPatternAr` ve önerme ibareleri `data/corpus.json` içindeki harekeli metnin birebir alt dizisi olmalıdır. Tek bir hareke/harf farkı `npm run build:meaning` adımında derlemeyi reddeder.
6. **Kullanıcı onayı olmadan silme yok:** `work/cross-surah/full-audit/deletion-proposals.md` içindeki 10 silme önerisi ve `proposition-notes.jsonl` içindeki 417 önerme notu kullanıcı onayına tabidir; kendiliğinden silme yapılmaz.
7. **Kopya veya kısa gerekçe yasak:** `validate-decisions.mjs`, 30 karakterden kısa veya başka bir çiftle birebir aynı `reasonTr` metnini hata olarak reddeder.

---

## 5. Adım Adım Uygulama Protokolü (Her Paket İçin)

Kalan 21.200 çifti **500–1.000 çiftlik paketler** hâlinde (`tum-kuran-02`, `tum-kuran-03`, …) işlemek en güvenli ve denetlenebilir yöntemdir.

### Adım 0 — Ortam ve Başlangıç Doğrulaması
```bash
git checkout -b work/tum-kuran-02 origin/main
npm run validate:decisions
npm run audit:graph
```
Her iki komut da 0 hata ile bitmelidir.

---

### Adım 1 — Sıradaki Paket Kuyruğunu Kes (`queues/tum-kuran-XX.json`)
`work/cross-surah/candidates/tum-kuran.tsv` dosyasını (`a\tb\tlist\trank\tchannels`) sırayla oku:
1. Zaten `work/cross-surah/decisions/*.jsonl` içinde karara bağlanmış veya `data/meaning-graph.json` içinde bağlı olan çiftleri atla (yönsüz anahtar: küçük ayet–büyük ayet).
2. Sıradaki N çifti (öneri: **500** veya **1.000** çift; çekiliş yok, sıradan al) seç.
3. `work/cross-surah/queues/tum-kuran-XX.json` dosyasına yaz. **`rank` ve `list` alanlarını kesinlikle koyma**:

```json
{
  "id": "tum-kuran-02",
  "titleTr": "Bütün Kur’an taraması, paket 2",
  "originTr": "candidates/tum-kuran.tsv listesinin sıradaki bölümü; çekiliş yoktur, listedeki her çift bir pakete girer. İlk kararda aday sırası ve skoru gösterilmedi.",
  "secondCheck": "accepted",
  "pairs": [
    { "pair": ["2:10", "3:15"], "channels": ["ar_char", "content_morph"] }
  ]
}
```

---

### Adım 2 — Kör 1. Okuma (Savcı–Hakem Süzgeci)
Kuyruktaki her çift için:
- İki ayetin `data/corpus.json` içindeki **Arapça metnini**, **Türkçe mealini** ve **önceki/sonraki ayet bağlamını** (`v-1`, `v`, `v+1`) oku.
- İki ayetin `data/meaning-seeds/surah-*.json` içindeki mevcut önermelerini (`propositions`) ve ailelerini (`familyIds`) incele.

Dört karardan birini ver:

| Karar | Ne Zaman Verilir? |
|---|---|
| `kabul` | İki ayetin önermeleri arasında gerçek, metinle temellendirilebilir bir **anlam bağı** varsa. |
| `analitik` | Anlam bağı değil; iki ayet arasında ortak **cümle/şart/istisna yapısı, zamir, üslup, kalıp veya temsil karşılaştırması** varsa. |
| `ret` | Aday yüzeysel benzerlik veya tuzaksa (aşağıdaki 5 eleme kuralına uyuyorsa). |
| `beklemede` | Gönderge, yorum veya kaynak ayrımı çözülemiyorsa (veya 2. okumada anlaşmazlık çıkarsa). |

#### Tuzak Eleme Kuralları (Doğrudan `ret`)
1. **Ortak kök / eşseslilik tuzağı:** Aynı Arapça kökten gelip farklı anlam taşıyan kelimeler (ör. *el-küffâr* "çiftçiler" 57:20 ↔ *keferû* "inkâr edenler" 57:19; *bisûr* "sur" 57:13 ↔ *sûre* 47:20; *hamîm* "yakın dost" 70:10 ↔ *hamîm* "kaynar su" 78:25).
2. **Kalıp kapanış tuzağı:** Yalnız *"Allah bağışlayandır, esirgeyendir"*, *"Allah her şeye kâdirdir"* gibi fâsıla kapanışları ortak olup ana yargıları ilgisiz ayetler.
3. **Yalnız isim/kavram geçişi:** İki ayette de *"Rahmân"*, *"Mûsâ"* veya *"kitap"* geçiyor ama ayetlerin kurduğu yargılar birbirini açıklamıyor/tamamlamıyorsa.
4. **Bağlam kopukluğu:** Bir ayette dünyevî veya tarihî özel bir hüküm varken öbüründe bambaşka bir konu işleniyorsa.
5. **Zorlama genelleme:** *"İkisi de Allah’ı över"* veya *"ikisi de imandan söz eder"* düzeyinde sığ, yeni bir şey söylemeyen bağlantılar.

Her karar için **en az 30 karakterlik, başka hiçbir çiftle aynı olmayan** Türkçe gerekçe (`reasonTr`) yaz.

---

### Adım 3 — `kabul` ve `analitik` Kayıtlarını Seed Dosyalarına İşle

#### A) `kabul` → `data/meaning-seeds/cross-surah-1XX-tum-kuran.json`
Örnek şablon: `data/meaning-seeds/cross-surah-101-tum-kuran.json`.

- **Önermeler taşınmaz:** `from` ve `to` alanlarına ilgili sûre seed dosyasındaki mevcut önerme kimlikleri yazılır.
- **Ortak aile (`familyId`) zorunluluğu:** `build-meaning.mjs`, iki önermenin ortak `familyId` paylaşmasını ister. Ortak aile yoksa, önermenin kendi sûre dosyasındaki (`data/meaning-seeds/surah-*.json`) **`familyIds` dizisine** bu ortak aile kimliğini ekle (önermenin diğer alanlarına dokunma).
- **Kabul edilen 12 ilişki türü (`type`)** — yalnız bunlardan biri kullanılır:
  1. `complemented_by` — Biri öbürünün eksik bıraktığı yönü tamamlar (varsayılan çöp kutusu değildir; daha dar bir tür uyuyorsa onu seç!).
  2. `reformulated_by` — Aynı yargı farklı sözcük veya üslupla yeniden ifade edilir.
  3. `contrasted_with` — İki yargı, grup veya tutum bilinçli karşıtlık kurar.
  4. `specified_by` — Genel bir hüküm veya ifade öbür ayette daraltılır / belirginleştirilir.
  5. `narrative_resolved_by` — Bir kıssadaki soru, vaat veya gerilim öbür ayette çözülür.
  6. `explained_by` — Bir kavram, sebep veya kapalı ifade öbür ayette açıklanır.
  7. `supported_by` — Bir hüküm veya iddia delil, şahitlik veya benzer örnekle desteklenir.
  8. `illustrated_by` — Genel bir hâl/ilke somut bir sahne veya temsille örneklendirilir.
  9. `cause_to_consequence` — Bir eylem/durum doğrudan sonucuna bağlanır.
  10. `conditioned_by` — Bir hükmün veya vaadin gerçekleşme şartı/istisnası konur.
  11. `principle_applied_by` — Genel bir ilke belirli bir olaya veya topluluğa uygulanır.
  12. `means_to_goal` — Bir araç, ibadet veya yöntem ulaşılmak istenen amaca bağlanır.

- **Zorunlu 4 metin alanı (her biri özgün ve net):**
  - `bridgeTr`: İki ayet tam olarak ne üzerinden bağlanıyor?
  - `contributionTr`: İki ayet birlikte okununca tek başına okunmayan hangi yeni anlam açılıyor?
  - `differenceTr`: İki ayetin bağlam, muhatap veya vurgu farkı nedir?
  - `scopeTr`: Bu bağ **neyi iddia etmiyor**? (Sınır koyma zorunludur.)

```json
{
  "id": "xq-<s1>-<a1>-<s2>-<a2>",
  "from": "<mevcut-onermeden-id>",
  "to": "<mevcut-onermeden-id>",
  "type": "<12-turden-biri>",
  "familyId": "<ortak-aile-id>",
  "bridgeTr": "...",
  "contributionTr": "...",
  "differenceTr": "...",
  "scopeTr": "...",
  "evidenceStatus": "editorial_reasoned",
  "sourceUrls": [],
  "sourceSummaryTr": "Arapça sınırlı önermelerin editoryal karşılaştırması; kaynak onaylı ilişki olarak sınıflandırılmadı."
}
```

#### B) `analitik` → `data/analytical-seeds/cross-surah-1XX-tum-kuran.json`
Örnek şablon: `data/analytical-seeds/cross-surah-101-tum-kuran.json`.
- `id`: `xqa-<s1>-<a1>-<s2>-<a2>`
- `fromVerseId`, `toVerseId`
- `fromPatternAr`, `toPatternAr`: **`data/corpus.json` içindeki harekeli metinle birebir eşleşmelidir.**
- `type`, `typeLabelTr`, `bridgeTr`, `contributionTr`, `differenceTr`, `scopeTr`, `status: "analytical_comparison"`.

---

### Adım 4 — Bağımsız 2. Okuma (Çift Kontrol — Zorunlu)
`secondCheck: "accepted"` gereği, paketteki **her `kabul` ve her `analitik`** kayıt, ilk okumayı yapan bağlamdan **bağımsız** bir ikinci okuyucuya (ayrı bir alt ajan / yeni oturum) gönderilir:

İkinci okuyucuya yalnız şunlar verilir: iki ayetin Arapça metni, meali, bağlamı ve önerilen seed kaydı (**aday sırası/skoru verilmez**).

İkinci okuyucu şu üç sonuçtan birini döner:
1. **Sağlam:** `check: { "result": "uygun", "noteTr": "..." }`
2. **İfade/tür/kapsam düzeltmesi gerekli:** Seed kaydı düzeltilir; `check: { "result": "uygun", "noteTr": "Düzeltildi: ..." }`
3. **Bağ zayıf veya anlaşmazlık var:** İlişki seed dosyasından çıkarılır; karar `beklemede` yapılır; `relationIds` kaldırılır; `check: { "result": "anlasmazlik", "noteTr": "..." }` yazılır.

(`ret` kararları ikinci okumaya gönderilmez.)

---

### Adım 5 — Karar Defterini ve Sayıları Güncelle
1. `work/cross-surah/decisions/tum-kuran-XX.jsonl` dosyasını her çift 1 JSON satırı olacak şekilde yaz:
   - `kabul` / `analitik` örneği:
     ```json
     {"pair":["2:5","31:5"],"queue":"tum-kuran-02","channels":["ar_char","content_morph"],"decision":"kabul","reasonTr":"...","relationIds":["xq-2-5-31-5"],"check":{"result":"uygun","noteTr":"..."},"decidedAt":"2027-01-01"}
     ```
   - `ret` örneği (`relationIds` ve `check` olmaz):
     ```json
     {"pair":["1:3","19:69"],"queue":"tum-kuran-02","channels":["ar_char"],"decision":"ret","reasonTr":"...","decidedAt":"2027-01-01"}
     ```
   - `beklemede` örneği (`relationIds` olmaz; 2. okumadan geldiyse `check.result: "anlasmazlik"` olur).
2. `work/cross-surah/README.md` içindeki **"Bütün Kur'an taraması"** tablosuna yeni paketin satırını ve toplamları ekle.
3. Aşağıdaki Adım 6’da `npm run build:meaning` çalıştıktan sonra üretilen `data/surah-progress.json` içindeki güncel sayıları:
   - `README.md` tablosuyla,
   - `app/yontem.html` içindeki `data-method-total="..."` değerleriyle
   birebir eşitle (aksi hâlde `tests/docs-counts.test.mjs` otomatik olarak hata verir).

---

### Adım 6 — Zorunlu 5 Doğrulama Kapısı (Hepsi 0 Hata)
Her paketin sonunda şu 5 komutu sırasıyla çalıştır:

```bash
npm run build:meaning
npm run validate:decisions
npm run audit:graph -- --out work/cross-surah/audits/tum-kuran-XX.json
npm test
npm run build
```

Bu kapılar neleri otomatik kilitler?
- `build:meaning`: Uthmani Arapça birebir eşleşme, aynı ayet içi bağ yasağı, ortak `familyId` kontrolü, şema bütünlüğü, `data/meaning-graph.json` ve `data/surah-progress.json` üretimi.
- `validate:decisions`: Kararsız aday, çift karar, kuyruk dışı karar, 30 karakterden kısa veya kopya gerekçe, eksik 2. kontrol, `anlasmazlik` olup `beklemede` bırakılmamış kayıt, `ret` edilip grafta bağlı kalmış çift, var olmayan `relationId`.
- `audit:graph`: İlişki türü dağılımı (özellikle `complemented_by` şişmesi olup olmadığı), sûreler arası kapsama, kaynaklı bağ sayımı.
- `npm test`: Tüm 168+ birim, şema, `README.md` / `app/yontem.html` sayı senkronu ve karar doğrulama testleri.
- `npm run build`: Web uygulaması ve Worker derlemesi (`dist/` gitignored’dır, commit edilmez).

---

### Adım 7 — Temiz Commit ve Teslim
1. `git status` kontrol et: `dist/` veya geçici dosyalar olmamalı; `data/corpus.json` değişmemiş olmalı.
2. Her paket için ayrı commit at:
   ```bash
   git add data/ work/cross-surah/ README.md app/yontem.html
   git commit -m "Decide <N> cross-surah pairs of the full scan (package XX)"
   git push -u origin work/tum-kuran-XX
   ```
3. Commit mesajında `kabul / analitik / ret / beklemede` sayılarını açıkça belirt. Sonra sonraki pakete (`tum-kuran-(XX+1)`) geç.

---

## 6. Faz 2 (Opsiyonel — BGE-M3 Yoğun Vektör Taraması)

Mevcut 23.689 aday 1–4. kanallarla (`ar_char`, `content_morph`, `tr_bm25`, `ontology_struct`) üretilmiştir. Kelime ortaklığı olmayan kavramsal yakınlıkları yakalamak için 5. kanal (`BAAI/bge-m3` + `bge-reranker-v2-m3`) çalıştırılabilir:

1. `research/hybrid-v6/colab_part_a_discovery.ipynb` defterini Google Colab GPU (T4/L4/A100) üzerinde `SURAH_START=1`, `SURAH_END=114` ile çalıştır (Drive checkpoint’li).
2. Üretilen aday çıktılarından:
   - Zaten `data/meaning-graph.json` içinde bağlı olan çiftleri ve
   - Zaten `work/cross-surah/decisions/*.jsonl` içinde karara bağlanmış çiftleri çıkar.
3. Yalnız **yeni keşfedilen** çiftler için `work/cross-surah/queues/bge-m3-01.json` kuyruğu aç (`channels: ["dense_bge_m3"]`, `rank`/skor gizli).
4. Yukarıdaki **Adım 2 → Adım 7** döngüsünü birebir uygula.

---

## 7. Kullanıcı Onayı Bekleyen Mevcut Bakım İşleri (Kendiliğinden Yapma)
- `work/cross-surah/full-audit/deletion-proposals.md`: 10 bağ için silme önerisi (kullanıcı onayı olmadan silme).
- `work/cross-surah/full-audit/proposition-notes.jsonl`: 417 önerme etiketi düzeltme notu (ayrı bir bakım dalında kullanıcı onayıyla işlenir).
