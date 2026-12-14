# Antigravity — Kur’an Atlası V6-H devir görevi

Repo: https://github.com/utsenel/ayet-atlasi

Yetkili yerel ortamında depoyu klonla/aç. Önce [V6-H hibrit yöntem](MEANING_METHOD_HYBRID_V6.md), [V5 sözleşmesi](MEANING_CONTRACT_V5.md), [mevcut yöntem](MEANING_METHOD_V5.md), [sûre programı](SURAH_PROGRAM.md) ve güncel main'in seed, review ve CI dosyalarını oku. Bu devir mevcut V5 grafını değiştirmek üzere sıfırdan başlama talimatı değildir. Eski grafı koru; V6-H aday keşif ve doğrulama katmanını uygula.

1. Ayrı `research/hybrid-v6` dalı/worktree aç, Python/GPU/CPU ortamını doğrula. Model ağırlıklarını resmî Hugging Face kaynağından indir; BGE-M3 ve BGE-reranker-v2-m3 ile küçük gerçek inference yap. Bağımlılıkları/model revizyonlarını sabitle. Model cache, sırlar ve büyük skor dosyaları Git'e girmez. Ücretli API/runner açma.
2. V6-H H01–H06'yı uygula; exact çok kanallı aday tarama, RRF, korunan kaynak adayları, rerank öncelik kuyruğu, dayanıklı checkpoint, bağımsız değerlendirme, LLM inceleme ve V5 entegrasyonu. CLI ve testleri gerçekten yaz ve çalıştır. Fâtiha için 43.645 yönlü karşılaştırma, sabit aday bütçesinde eski/yeni yöntem kıyası ve gerçek editoryal kabul/ret graf delta'sı üret. 17 eski pozitifin referans ölçümü ile bağımsız kaliteyi ayrı tut.
3. Fâtiha doğrulanınca Bakara'dan Nâs'a sıra ile devam et. Her sûre için tüm 6.236 ayeti aday aramasında karşılaştır; yalnız seçili adaylarda Arapça, pasaj ve Kur’an Yolu doğrulaması yap. Yüksek benzerliği anlam bağı sayma. Zorunlu adayları düşük skor yüzünden eleme; bekleyenler kaybolmasın. Kanonik önermeleri ve mevcut bağları koru; açık kapsamı tamamlanmış veya uzman onaylı gösterme.
4. Her sûre/kısım için checkpoint, rapor, V5 veri paketi ve test kanıtını kaydet; main ile çakışmayı kontrol edip küçük PR oluştur. Aynı review kaydını ikinci defa üretme. `npm test`, `npm run build`, `npm run validate:worker` sırasıyla çalıştır ve hata varsa düzelt. Yetkili birleşme kuralları varsa uygula; canlı yayın erişimi yoksa yayınlanmış gibi raporlama.
5. Normal işlemler için kullanıcıdan ara onay isteme. Sûre bitince diğerine geç. Yerel çalışma süresi sınırlıysa resume için gerçek durum bırak; arka planda çalışmıyorsan çalışıyormuş gibi söyleme. Antigravity'de yetkili kalıcı iş yürütme olanağı varsa onu kullan, yoksa tekrar çalıştırılabilir CLI ile devam et. Yalnız gerçek engel ve sûre kilometre taşında kısa sayısal rapor ver.

İlk teslim: çalışan yerel araştırma CLI, testler, Fâtiha grafı karşılaştırması, ölçüm raporu, ilk PR ve sonraki sûre checkpoint'i. Başarı ölçütü çok kenar üretmek değil; açıklanabilir, kaynaklı ve kapsamı doğru ilişkiler.

Bu oturumda Antigravity çalıştırılmadı. Kullanıcının yetkili ortamında görev devralınmalıdır.
