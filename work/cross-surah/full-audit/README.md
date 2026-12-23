# Bütün grafın iki okumalı denetimi

Amaç: graftaki 7.871 bağın her birinin, birbirini görmeyen iki okumadan geçmesi.

- `reading-1.jsonl`: önceki denetimde okunmamış 11 türdeki 5.566 bağın ilk okuması.
- `reading-2.jsonl`: bütün bağların ikinci okuması (iki okuması zaten tamamlanmış olanlar dışında).

İki okuma da ham kayıttır. `proposed` alanı öneridir; grafa işlenmesi ayrı karara bağlıdır. İşlenen değişiklikler `../corrections/` altında eski ve yeni metniyle durur.
