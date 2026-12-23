# Sûreler arası çalışma kaydı

Plan: [2026-12-23 ayet grafı iyileştirme](../../docs/superpowers/plans/2026-12-23-ayet-grafi-iyilestirme.md). Bu dizin aday listelerini, kararları ve ölçümleri tutar; derlenen graf buradan üretilmez.

- `lists/`: kapsaması izlenen çift listeleri. Bir çiftin listede olması bağ gerekçesi değildir.
- `audits/`: `npm run audit:graph -- --out <dosya>` çıktıları.

## Plan ölçümüyle fark (2026-12-23, `fed19fc1402efe97`)

Önerme, bağ, sûreler arası bağ, bağsız ayet, `complemented_by` ve `source_attributed` sayıları planla aynıdır. Kaynaklı tekil çift planda 61 / 38 eksik, bu ölçümde **62 / 40 eksiktir**. Eksik sayılan iki fazla çift 20:9–28:29 ve 27:10–28:31'dir. İkisi de tefsir v4 sicilinde ayet aralığı olarak kayıtlı pasaj atıflarıdır (28:29 → 20:9–10 ve 28:30–32 → 27:7–12). Ölçüm her kaydın temsil ayetini sayar; plandaki sayının bunları neden dışarıda bıraktığı plandan anlaşılmıyor. İki çift `sourced-addendum-2` listesinde ayrıca karara bağlanır. 18:77–18:82 kaydı aynı sicilde dursa da `editorial_comparison` statüsünde olduğu için kaynaklı sayılmaz.
