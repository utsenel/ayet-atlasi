# Bütün grafın iki okumalı denetimi (2026-12-23)

Amaç: graftaki 7.871 bağın her birinin, birbirini görmeyen iki okumadan geçmesi. Örneklem yoktur; okunmayan bağ kalmadı.

- `reading-1.jsonl`: önceki denetimde okunmamış 11 türdeki 5.566 bağın ilk okuması.
- `reading-2.jsonl`: iki okuması henüz tamamlanmamış 7.710 bağın ikinci okuması. Kalan 161 bağ (bu çalışmada eklenip ikinci kontrolden geçenler ve önceki turda iki kez okunanlar) yeniden okunmadı.
- `adjudication.jsonl`: iki okumadan en az birinin hatalı bulduğu 1.526 bağın üçüncü okuması ve kararı.
- `proposition-notes.jsonl`: okuma sırasında önermelerin kendisinde görülen kusurlar (417 önerme). Çoğu, aktarılan bir sözün “İlâhî hitap” diye etiketlenmesidir. Önermeler bu turda değiştirilmedi.
- `deletion-proposals.md`: silinmesi önerilen 12 boş ve 22 tekrar bağ. Hiçbiri silinmedi; kullanıcı kararını bekliyor.

İki okuma ham kayıttır; `proposed` alanı öneridir. Grafa işlenen değişiklikler eski metin, yeni metin ve gerekçeyle `../corrections/2026-12-23-whole-graph-audit.jsonl` içindedir.

## Sonuç

| Karar | Bağ |
| --- | ---: |
| Hata bulunmadı (iki okumada da) | 6.345 |
| Düzeltildi | 1.467 |
| İncelendi, hata sayılmadı | 49 |
| Silme önerisi, kullanıcı kararını bekliyor | 10 |
| Toplam | 7.871 |

Düzeltilen 1.467 bağın 631'inde ilişki türü, 41'inde okun yönü değişti; kalanında yalnız açıklama metinleri düzeltildi. Önceki iki turla birlikte graftaki 1.696 ayrı bağ düzeltilmiş oldu.

| Tür | Denetimden önce | Düzeltilen | Denetimden sonra |
| --- | ---: | ---: | ---: |
| `complemented_by` | 2.223 | 54 | 2.637 |
| `reformulated_by` | 1.390 | 437 | 1.339 |
| `specified_by` | 954 | 216 | 860 |
| `contrasted_with` | 862 | 135 | 841 |
| `supported_by` | 490 | 108 | 456 |
| `explained_by` | 466 | 75 | 458 |
| `narrative_resolved_by` | 433 | 92 | 470 |
| `cause_to_consequence` | 334 | 123 | 243 |
| `illustrated_by` | 275 | 67 | 239 |
| `conditioned_by` | 200 | 75 | 144 |
| `principle_applied_by` | 141 | 42 | 117 |
| `means_to_goal` | 103 | 43 | 67 |

“Düzeltilen” sütunu bağı denetimden önceki türüne yazar. Bütün okumaları yapay zekâ yaptı; uzman onayı değildir.
