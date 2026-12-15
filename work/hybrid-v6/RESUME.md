# Ayet grafının devam kaydı

Güncel denetim noktası `checkpoint.json` dosyasıdır. İlk Fâtiha ve Bakara 1–5 kuyrukları korunur. Sonraki doğrulanmış aralıkları `additionalBatches` dizisine ekle. Kapsamları birbiriyle kesiştirme. İlk iki aralığın ham ZIP dosyaları süreli olsa da 1.490 yönün sorgu ve hedef kimlikleri, dört sıra, RRF ve çapraz kodlayıcı puanları TSV olarak korundu. `flags` sütununda G eski grafı, S mevcut kaynaklı bağı, T yeni açık tefsir atfını, R ortak rolü ve P sayısal aday havuzunu belirtir. Öncelik ekleri tarihsel sırayı değiştirmez.

## Keşif

1. Güncel ana ve araştırma dallarını kontrol et. `nextDiscovery` içindeki özgün commit ve çalışma kimliğinden gerçek duruma bak. Sadece en yeni commit üzerindeki denetim sonucuna bakmak devam eden keşif işini göstermez.
2. Tamamlanmış başarılı işin GitHub Actions ZIP dosyasını ve GitHub'ın bildirdiği SHA-256 değerini al. Örneğin Bakara 6–16 için aşağıdaki denetimi çalıştır. ZIP dosyasının kendi hesaplanan özetini beklenen değer olarak girme.
   
   ```sh
   python research/hybrid-v6/verify_batch.py "$ZIP" --sha256 "$ACTIONS_DIGEST" --surah 2 --start 6 --end 16 --out /tmp/bakara-006-016
   ```

3. Çıktıdaki `existingBatch` doğruysa yeniden sayma. Eksik ya da çakışan dosyayı otomatik kabul etme. Yeni grup için parmak izini, kaynak kayıtlarını, model revizyonlarını ve derlenmiş zorunlu uçları koşunun kendi sürümüne göre denetle. Sonra küçük JSON kuyruğunu, iş kimliğini ve ilerleme kayıtlarını sakla. `reviewed`, `accepted`, `retained`, `rejected` başlangıçta sıfır, `pending` aday sayısıdır. Daha önce karara bağlanmış ters yön varsa aynı karara başvur. Yeni anlam bağı üretme. Genel sayaçları doğrulanmış benzersiz sorgulardan hesapla.
4. Sıradaki doğrulanmamış sayfayı, aynı anda bir keşif işi sınırıyla hazırla. Tam sözcüksel taramayı hibrit taramayla toplama.

## Editoryal kontrol

`decisionBatches` içindeki kayıtlar önceki geçici notların güncel sonucunu taşır. Bir çiftin iki keşif yönü aynı gerekçeyi paylaşabilir. Anlam bağının yönü her zaman kayıtlı önerme çiftine aittir. `accepted` sayısı korunan yönleri de içerir. Yeni bağ sayısı yalnız doğrulanmış veri farkından okunur. İnceleme bekleyenler `pending` içinde kalır.

[Fâtiha pilotu](https://github.com/utsenel/ayet-atlasi/pull/1) iki editoryal ilişki ve dört olumsuz örnek içerir. Yûnus 10 yeni bir önerme gerektirmedi. Mevcut hamd önermesine ortak araştırma ailesi eklendi. Sâffât 182 için bir dar dış önerme oluşturuldu. [Deneme derlemesinde](https://github.com/utsenel/ayet-atlasi/actions/runs/49435113662) mevcut 2.374 bağın özeti korundu, toplam 2.376 oldu. [PR doğrulaması](https://github.com/utsenel/ayet-atlasi/actions/runs/49435389801) da geçti. Ana dala geçiş ve canlı yayın ayrıca doğrulanmalıdır. Bu fark H01–H06 kapılarının tamamını kapatmaz.

`research/hybrid-v6/test_batch.py` ve `test_review_draft.py` sayaç ve kanıt bütünlüğünü denetler. Aday notlarını değiştirmeden geçmişi koru. Yeni çiftler için ayrı karar dosyası aç. Uzman onayı ve doğrudan kaynak atfı ayrı kanıt ister.
