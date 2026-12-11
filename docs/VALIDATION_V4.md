# V4 doğrulama — 10 Aralık 2026

## Teslim kapsamı

- Arapça atlas sürümü: `2026.12.10.4-65563deee98719f2`.
- Korunmuş kişisel inceleme ontolojisi: `2026.12.10.3-409b75e79bbb746f`.
- 6.236 ayet; 114 sûre; 19.356 fiil + 1.530 isim–sıfat yapısı.
- 15.854 ilişki kaydı, 14.303 tekil ayet çifti; 67 tefsir atfı / 59 çift.
- Ayrıntılı kısmi anlam önerme taslakları 799 ayette. Tam ilmî tefsir onayı iddia edilmez.

## Otomatik doğrulama

**`npm test`: 106 / 106 test geçti.** Gerçek 6.236 ayetin tamamı V4 motoruyla açıldı. Testler mevcut korpus, V2 ilişkiler, V3 ontoloji, D1 kişisel kayıtlar ve V4 araştırma katmanını birlikte kapsar.

Kritik kontroller:

- Bütün ayetler, kaynak hash'i ve özgün Arapçadaki UTF-16 kanıt konumları.
- 119 ham dosyada SHA-256 / boyut tutarlılığı; değiştirilmemiş orijinal dosyalar.
- Eski yanlış segment eşleme tablosu yerine Arapça karakter hizalaması.
- 12:39/12:41 yazım farklarının sahte kesinliğe çevrilmemesi.
- İhlâs 3'te iki olumsuzluk ve etkin/edilgen ayrımı.
- Nûr 35'te isim/sıfat olumsuzluğunun sonraki fiile taşmaması.
- Bakara 3, 125, A‘râf 19, Yûsuf 37'de çoğul/ikil özne eklerinin nesneye dönüşmemesi.
- Dört bilinen tartışmalı kaynak anotasyonunun açık tutulup ilişki üretiminden çıkarılması.
- Kaynak atfı, editoryal karşılaştırma ve araştırma anotasyonu ayrımı; kaynak pasajının bütün ayet çiftlerine otomatik genişletilmemesi.
- Şartın ayette bulunmasının fiile kesin kapsam veya otomatik hukukî hüküm sayılmaması.
- Hucurât 6 ana görünümünde genel fiil/topluluk eşleşmelerinin kart doldurmaması.
- Kişisel incelemelerde kimlik ayrımı, çakışma denetimi, idempotent kayıt, geri alma, kaynak sürümü, veritabanı hatasında başarısızlığın açık bildirilmesi.

**`npm run validate:worker`: geçti.** Derlenmiş gerçek Worker'ın statik dosyaları, tam atlasın gzip içeriğinin dosyayla birebir eşitliği, 6.236 kayıt, kimlik kontrolü, SQLite tabanlı D1 okuma/yazma ve 404 yolu denetlendi. Bunlar yerel derlenmiş Worker testleridir; üretim hesabında deneme kaydı oluşturulduğu iddia edilmez.

**`git diff --check` ve JavaScript sözdizimi:** temiz.

## RDF doğrulaması

Tam V4 ihracı standart Python rdflib ayrıştırıcısıyla okundu:

| Ölçüm | Sonuç |
| --- | ---: |
| RDF üçlüsü | 1.504.392 |
| Yapısal frame | 20.886 |
| İlişki kaydı | 15.854 |
| Ayrı Arapça kanıt kaydı | 33.981 |
| Tam Turtle boyutu | Yaklaşık 92,25 MB |
| 7 ayetlik seçili ihracat | 4.920 üçlü; yaklaşık 461 KB |

Olumsuzluk, kip ve araştırma statüsü reified kayıtlarda tutulur. Seçili ihracatta ayetler dışında ilişki ucu bırakılmaz. RDF'nin ayrıştırılması, bütün anlamların doğruluğunu veya bir GraphDB servisinin çalıştığını kanıtlamaz.

## Ekran doğrulaması

Yönetilen önizlemede masaüstü ve 375 px iframe (kaydırma çubuğu sonrası 360 px içerik) kullanıldı:

- Arapça ayet ve Türkçe meal, ilk okuma görünümü, filtreler ve bağlantı haritası açıldı.
- Mobil doküman ölçüsü **360 / 360 px**: yatay taşma yok.
- 114 sûre ve 6.236 ayet kapsamı görüldü; son sûre Nâs'ın altı ayetine erişildi.
- “Adalet hakkında ne söyleniyor?” araması Türkçe kavramlar ve bağlamlı ayet bulguları verdi.
- Âl-i İmrân 7 ↔ Zümer 23 / Hûd 1 kartlarında somut anlam farkları ve Arapça dayanaklar görüldü.
- Hucurât 6 varsayılan görünümünde **İsrâ 36, Hucurât 7, Nisâ 94** olmak üzere üç bağlantı doğrulandı.
- İlişki modalı ve tek ayet RDF indirme akışı çalıştı.
- Önceki anlam önerme ekranı açıldı; yerel D1'deki önceki kişisel öneri sayıya dahil görünmeye devam etti.
- Mobil doğrulama için kullanılan geçici HTML, son dağıtım paketinden çıkarıldı.

## Paket ve üretim sınırı

Son pakette 25 statik varlık; açılmış içerik toplamı 56.912.475 bayt. Worker yaklaşık 7,38 MB, gzip edilmiş Worker yaklaşık 5,52 MB. Büyük veri tek bir çıplak JavaScript metni olarak gömülmez; derlemede sıkıştırılır ve gerektiğinde açılır. Ham araştırma kaynakları dağıtım varlığı değildir.

Üretim yayın sonucu Sites'ın kaydedilmiş commit/deployment kaydıyla izlenir. Uygulama sahibine özel erişim korunur. Bu rapordaki tarayıcı kontrolleri yerel yönetilen önizlemede yapılmıştır; üretim kimliğiyle canlı yazma testi veya harici GraphDB bağlantısı iddia edilmez.

### Yayın boyutu düzenlemesi

Kaynak deposunun dosya başına 32 MiB sınırı nedeniyle 39,33 MB üretilmiş atlas Git nesnesi olarak tutulmaz. Canonical girdiler, 119 ham kaynak, sözlük, kaynak sorunları ve deterministik derleyici depodadır. `build` ve `pretest` aynı atlas hash’ini üretir. Dağıtımda statik varlıklar Worker’a sıkıştırılmış olarak gömülür; ikinci, kullanılmayan düz dosya kopyaları paketten çıkarılır. Bu düzenleme veriyi veya uygulama kapsamını azaltmaz.
