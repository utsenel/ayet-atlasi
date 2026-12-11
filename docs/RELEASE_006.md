# 0.6.0 — Sûre sûre anlam incelemesi

10 Aralık 2026, Türkiye saatiyle hazırlanmış inceleme ve uygulama değişikliği.

## İlk veri partisi

- Fâtiha: 7 ayetin ilk editoryal kapsam incelemesi hazır.
- Bakara: 286 ayetin tamamı okunup kayda alındı; 276 ayette ilk kapsam incelemesi hazır, 10 ayette kaynak/yorum modelinin genişletilmesi için açık not var.
- Nisâ: Önceki 87–94 örnekleminin 8 inceleme kaydı korundu.
- Toplam 301 ayet inceleme kaydı, 291 kapsamı gözden geçirilmiş ayet ve 10 açık kapsam notu. 5.935 ayetin sûre sırasındaki incelemesi bekliyor.
- 607 ayette 1.201 anlam önermesi; 602 gerekçeli anlam ilişkisi ve 105 editoryal analitik karşılaştırma. Önceden var olan dış ayet çapaları, bütün ayetin incelenmiş olduğu anlamına gelmez.
- 6.869 dil/gönderge kaydı ayrı katmandadır. Bağımsız uzman onaylı ayet sayısı sıfırdır.

## Kullanım

`/sureler.html` bütün 114 sûreyi içerir. Anlam grafı, analitik graf, isteğe bağlı dil anotasyonları, Arapça kapsam ve istisna inceleyicisi, sûreler arası devam etme, ilerleme kataloğu, kaynak kontrol kayıtları ve JSON/RDF indirme vardır. Ana haritada bu yeni gezgine giriş bulunur.

Ortak ayet ve anlam verisi yayında bir kez saklanır. Sûre belgeleri sürümü doğrulanan kimlikler üzerinden kayıpsız geri kurulur. Kaynak depodaki tam araştırma belgeleri ve uygulamanın JSON indirmesi kullanılabilir. Arapça metin değiştirilmedi.

## Doğrulama

- 142 test geçti: kapsam sayımları, sahte tamamlanma/uzman onayını reddetme, Arapça ibareler, deterministik derleme, 114 sûrenin taşıma biçiminden tam geri kurulması ve eski sürümle karıştırmanın reddi dahil.
- Derlenmiş Worker doğrulaması geçti: veri ve uygulama yolları, 6.236 ayet, üç uç sûre belgesinin tam eşitliği, kimlik doğrulama ve yerel izole D1 okuma/yazma.
- Masaüstü tarayıcıda Fâtiha → Bakara geçişi, Bakara 173 şartları, analitik katman, isteğe bağlı dil verisinin eklenmesi ve sûre araması gözlendi.
- 390 piksel çerçevede mobil kontrol: 375 piksel içerik / 375 piksel scroll genişliği; yatay taşma yok. Düğüm açma ve ayetten devam etme çalıştı.
- Henüz incelenmemiş Nâs sûresi 0/6 ve gerekçeli bağ bekleniyor olarak gösterildi.
- Geçici mobil test sayfası yayına dahil edilmedi.
- Worker kaynak boyutu 10.304.254 bayt, gzip ölçümü 7.708.161 bayt. Önceki aynı partinin daha fazla kopya içeren ölçümü 9.427.526 gzip bayttı; anlam içeriği eksiltilmeden küçültüldü.

## Devam

Âl-i İmrân, Nisâ'nın kalan ayetleri ve Mâide `work/` altında devam eden taslaklardır. Tamamlanmış ve kaynaklı paket olarak doğrulanana kadar etkin manifestte bitmiş sayılmazlar. Sûreler sırasıyla devam ettirilir; açık kapsam notlarına ayrıca dönülür. Ayrıntılı çalışma talimatı: `docs/SURAH_PROGRAM.md`.
