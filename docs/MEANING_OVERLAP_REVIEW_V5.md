# V5 paketler arası önerme kesişimi denetimi

İncelenen snapshot: `2026.12.10.5-b0cdec3bf987a0e6`.

Bu denetim, farklı paketlerin aynı ayetteki aynı özgün Arapça aralığını kullanıp kullanmadığını inceler. Aynı ibareyi kullanmak tek başına aynı önerme kimliğine sahip olmak demek değildir. Kutupsallık, konuşmacı, kip, aktör, yüklem, şart/istisna, kapsam ve yorum notları ayrıca karşılaştırılmalıdır.

## Gerçekleşen tek açık hizalama

| Ayet | Eski kayıt | Kanonik kayıt | Kararın sınırı |
|---|---|---|---|
| 53:40 | `pr-striving-seen` | `nar-53-40-effort-seen` | Aynı ibare ve birebir aynı Türkçe gelecek yargısı. Narrative kaydının gelecek kipi korunur; practice kaydının aile, bağlam ve kapsam notu eklenir. |

Eşleme, `data/meaning-seeds/alignments.json` içindeki gerekçeli editoryal kayıtla yapılmıştır. Eski önerme; rolleri, Arapça kanıtı ve kapsamı dâhil `data.alignments[].sourceProposition` alanında korunur. Kanonik önermede eski kimlik ve gerekçe ayrıca bulunur. RDF, bu kararı `EditorialPropositionAlignment` olarak saklar; `owl:sameAs` üretmez.

## Henüz birleştirilmemiş tam ibare kesişimleri

Aşağıdaki beş grupta ayet kimliği ve UTF-16 başlangıç/bitiş aralığı aynıdır. Bu rapor yeni bir eşleme kararı vermez.

| Ayet / özgün aralık | Kayıtlar | Aynı ibarede korunan ayrım |
|---|---|---|
| 23:8 / 0–55 | `eth-23-8-guard-trust` · `pr-prayer-trust` | Emanet ve ahit gözetme aynı ibarede ele alınır. Etik paket bunu övgü, ibadet paketi mümin portresinin bir niteliği olarak sunar. Aktör ve yüklem kimlikleri ayrı sözlük adları taşır; kapsam notları korunarak ayrıca incelenebilir. |
| 99:7 / 0–48 | `nar-99-7-small-good` · `pr-small-good` | Zerre ağırlığınca iyiliği yapanın onu göreceği şartlı yargıdır. Narrative kipi âhiret bağlamını, practice kaydı genel şartlı bildirimi adlandırır. İki kaydın şart nitelikleri ve kapsam notları silinmemelidir. |
| 99:8 / 0–47 | `nar-99-8-small-evil` · `pr-small-evil` | Küçük kötülüğün görülmesine ilişkin şartlı yargıdır. Kutupluluk dilsel olarak olumludur; bu, kötülüğün ahlâken onaylandığı anlamına gelmez. Tövbe ve bağışlanmayı iptal etmeme kapsamı her iki kayıtta korunur. |
| 2:286 / 0–46 | `nar-2-286-capacity` · `pr-capacity-limit` | Gücü aşan yükümlülüğün olumsuzlanması ve kapasite istisnası aynı ibarede modellenir. Yükümlülük ile insanın yaşayabildiği her acıyı eşitlememe sınırı tamamlayıcı ifadelerle korunur. |
| 53:39 / 0–44 | `nar-53-39-effort` · `pr-personal-striving` | Son içerik düzeltmeleriyle iki kayıt da hasrı olumsuz yüklem ve istisna ile korur. Kendi çabası, başkasının duası/yardımı ve sevap bağışlama yorumlarının kapsamı ayrı notlarda durur. Aynı alanların bulunması otomatik kimlik eşitliği değildir. |

Bu grupların tümü şimdilik ayrı kimliklerdir. Ayet görünümü, farklı kayıtların araştırma ailelerini aynı ayette gösterebilir. İki adımlı araştırma rotası ise yalnız aynı önerme kimliğinde birleşir ve aynı araştırma ailesi içinde kalır.

## Birleştirilmemesi gereken veya henüz kesişmeyen örnekler

**20:14**, aynı ayette üç ayrı ibareyi gösterir:

- `nar-20-14-god`: 0–23 aralığında Mûsâ’ya seslenenin kendisini Allah olarak tanıtması.
- `nar-20-14-no-other-god`: 24–51 aralığında Allah’tan başka ilâh bulunmaması.
- `pr-prayer-remembrance`: 65–96 aralığında namazı Allah’ı anmak için yerine getirme emri.

Bunlar aynı sahnedeki farklı önermelerdir. Aynı ayet kimliğiyle gösterilmeleri, aralarında özdeşlik veya otomatik mantıksal geçiş oluşturmaz.

**16:114**, bu snapshot’ta yalnız `pr-provision-gratitude` kaydıyla temsil edilir. Etik veya narrative paketinde aynı ibareye bağlı ikinci önerme yoktur. Bu nedenle bu ayet için paketler arası yinelenme ya da hizalama iddiası yoktur.

## Doğrulama sonucu

Snapshot 353 etkin önerme, 243 gerekçeli ilişki, 292 ayette önerme ve 290 ayette ilişki içerir. Altı ilişki, mevcut denetlenmiş V4 ayet çifti atfını korur; bu atıf yapılandırılmış yorumun bağımsız ilmî onayı sayılmaz. Tam anlam incelemesi tamamlanmış ayet sayısı sıfırdır.

Gerçek veri testleri, yukarıdaki kesişimleri otomatik eşlemeye çevirmeden deterministik derlemeyi, kaynak Arapça hash’ini, özgün kanıt aralıklarını, kapsam muhafazasını ve aynı-önerme rota sınırını doğrular. Tam V5 RDF’si 23.508 üçlü olarak ayrıştırılmıştır: 353 önerme, 243 ilişki, 176 kapsam niteliği, 77 olumsuz önerme ve bir açık hizalama kaydı içerir. Bu sayılar belirtilen snapshot’a aittir; sonraki içerik sürümleriyle yeniden hesaplanmalıdır.
