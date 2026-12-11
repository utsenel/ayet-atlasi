# V9 kaynak kurtarma ve En‘âm uzlaştırma — 11 Aralık 2026

Durum: Kullanıcının yüklediği `Ayet_Atlasi_v9_kaynak_kodu.zip` yerel ortamda açıldı. ZIP CRC denetimi başarılı; 425 dosya, 87.934.668 açılmış bayt. ZIP yorumundaki kaynak commit: `564e2bcc0ca069c625d92bb9042e1233bce8158b`. Bu commitin GitHub'da bulunduğu anlamına gelmez.

## Kaynaktan doğrulanan sayımlar

- Snapshot: `2026.12.10.5-c4422152ae5944b9`.
- 6.236 ayet; 789 ilk editoryal kayıt, 774 kapsamı açık olmayan kayıt, 15 açık kapsam, 5.447 bekleyen.
- 2.572 önerme, 1.006 anlamsal bağ, 221 analitik bağ; 249 kaynak kontrolü olan ayet, 0 bağımsız uzman onayı.
- En‘âm: 165 ayet, 0 ilk editoryal kayıt; önceki paketlerden 12 ayette 15 önerme, 18 anlam bağı ve 1 analitik bağ. Sıradaki ayet 6:1.
- Kurtarılan özgün araştırma dosyaları: `work/surah-006/RESEARCH_001_055.md`, `RESEARCH_056_110.md`, `RESEARCH_111_165.md`, `STATUS.md`. Bunlar 35 aday ve 1 mevcut bağın yeniden kullanım notunu içeriyor; etkin veri değildir.

## İlk çakışma kontrolü

| Çift | Karar |
|---|---|
| 6:82 → 31:13 | Mevcut `nar-zulm-shirk-explanation` korunur; aday 056–110/08 açıkça yeniden kullanım olarak işaretlenmiştir. |
| 2:173 ↔ 6:145 | `s002b-r-173-6145` ve `s002b-a-necessity-parallel` mevcut; 111–165/A4 aynı çiftin farklı dar önerme gerekçesi olup mevcut uçlar denetlenmeden eklenmez. |
| 6:152 ↔ 4:135 | `eth-witness-and-just-speech` mevcut; 111–165/A11 için ters yön tek başına yeni anlam gerekçesi değildir. |
| 6:23 → 6:24 | 001–055/A04 ile GitHub kurtarma taslağındaki anlam ve söyleyen kayıtları örtüşür; özgün A04'ü esas al, katman farkını açıkça koru. |
| 6:15 → 6:16 | 001–055/A03 mevcut araştırma adayıdır; GitHub taslağındaki analitik karşılaştırma anlam adayına otomatik eşitlenmez. |

En‘âm 12'nin mevcut kanonik önermesi `nisa-a-6-12-gather` kıyamette toplanma yargısını kapsar; rahmet ve mülk önermeleri bununla birleştirilmez. Önceki GitHub taslağındaki kaynak kontrolü iddiaları bu oturumda yeniden doğrulanmadı. Kaynak paketindeki açık Arapça ibareler ve tefsir kayıtları üzerinden tekrar kontrol edilmelidir. Önceki 17 adayın tamamı henüz kabul edilmiş sayılmaz.

## Devir ve engel

GitHub main'de önceki README ve kurtarma taslağı mevcut. Yerel terminalde `git ls-remote https://github.com/utsenel/ayet-atlasi.git HEAD` DNS çözümleme hatası verdi. GitHub bağlantısı küçük metin dosyası yazabiliyor fakat yerel ZIP'i/87 MB içeriği doğrudan aktarabilen bir dosya köprüsü sunmuyor. Bu kayıt kaynak importu değildir. Public aktarım öncesi özel Sites proje bağlaması ve otomasyon kimliği yer tutucuya dönüştürülmeli; kaynak bildirimleri ve veri lisansları korunmalı. Mevcut main dosyaları ve Git geçmişi korunarak import yapılmalı.

Yerel `npm run progress:surahs` başarıyla çalıştı. Node v22.16.0 ortamı, paketin istediği >=24 şartını karşılamıyor; tam test/derleme/Worker doğrulaması bu kayıtla iddia edilmiyor. Kaynak veya canlı Site yayımı değişmedi. Sonraki editoryal tur En‘âm 6:1'den başlayacak; önce gerçek veri sözleşmesine uygun önermeler, ardından inceleme kayıtları ve derleme/testler.

## ÇÖZÜLDÜ — 11 Aralık 2026, ikinci kurtarma turu

Üstteki aktarım engeli tarihsel kayıttır; artık geçerli değildir. 24 ikili arşiv parçası GitHub'a aktarıldı; yerel Git blob hash'leri 24/24 eşleşti. `recovery/v9-archive` dalı (`ac81fd72cbfad08d1e6579f4d35db426232d66a7`) aktarım için saklanıyor. SHA-256, ZIP CRC ve 425 dosya manifesti Actions'ta doğrulandı. Ana dalın kaynak geri yükleme commit'i `e927cf7b5d35b091f59eaa06042f42d6a3b58a6c`; [aktarım çalışması](https://github.com/utsenel/ayet-atlasi/actions/runs/48796967362) başarılı.

[Node 24 doğrulama çalışması](https://github.com/utsenel/ayet-atlasi/actions/runs/48797125853) başarıyla tamamlandı: npm test, build, validate:worker ve progress:surahs. Yeniden derleme 6.236 ayet, 789 ilk editoryal kayıt (774 kapsamı açık olmayan, 15 kısmi), 2.572 önerme, 1.006 anlam bağı ve 221 analitik bağ üretti. Uzman onayı 0. Sıradaki etkin inceleme 6:1; `NEXT_001_012_*.json` taslakları etkin veri değildir. Orijinal README `docs/README_V9_SOURCE.md` konumunda, main README korunmuştur. Public için hosting kimliği ve özel otomasyon referansı temizlendi; ayrıntı `docs/V9_SOURCE_IMPORT_MANIFEST.json`. Canlı Sites yayımı değiştirilmedi.
