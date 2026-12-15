# Ayetler arası sözcüksel ön tarama

15 Aralık 2026 · Bu dizin yalnızca araştırma verisidir. Etkin grafa yazmaz. Anlam, kaynak atfı, önerme veya editoryal karar üretmez. Hibrit taramayı ve önceki aday kayıtlarını değiştirmez.

Her bir ayet için özgün Arapça metnin arama görünümü ve mevcut Türkçe meal ayrı TF-IDF kanallarında tüm diğer ayetlerle karşılaştırıldı. Korpusun SHA-256 özeti sabittir. Haricî sûre başı besmeleleri aramada ayrılır. Fâtiha 1 ve Neml 30 içeriği korunur. Her iki kanalda da eşit puanlar Mushaf sırasıyla çözülür. Aynı yönü iki dil için iki kez saymayız.

- 6.236 sorgu × 6.235 hedef, 38.881.460 yönlü karşılaştırma, 19.440.730 benzersiz ayet çifti.
- Her iki kanalın ilk 30 sonucunun sorgu başına birleşimi 328.569 yönlü aday verir. Hibrit yöntem bunları zaten aday havuzuna alır. Bu sayı diğer kuyruklara ayrıca eklenmez.
- Her satırda önce sorgu kimliği, sonra iki dildeki sıraların RRF birleşiminden en çok üç örnek bulunur. Yalnız pozitif benzerlik katkı yapar. Örnekler düşük skorlu, kaynaklı veya kanonik adayları elemek için kullanılamaz.
- Örneğin Fâtiha 7 için ilk üç sözcüksel sonuç arasında Nisâ 69 bulunmaz. Zorunlu kanonik inceleme bu çifti korur.

## Yeniden üretme

Kök dizinde manifestte kayıtlı Python, NumPy, SciPy ve scikit-learn sürümleriyle çalıştırılır. Tam sıralamalar yalnız özet değerleriyle saklanır. Özetler her satırdaki sıfır tabanlı hedef indislerini sırasıyla küçük sonlu 16 bit tamsayılar olarak içerir. İlk 30 birleşiminin özeti için her satırda önce sorgu indisi ve birleşim boyutu, sonra artan hedef indisleri kullanılır.

```sh
python research/hybrid-v6/lexical_pass.py --check --block 51
python research/hybrid-v6/lexical_pass.py --query 1:7 4:69 114:6
python -m unittest discover -s research/hybrid-v6 -p 'test_lexical_pass.py' -v
```

İlk kayıt 96 satırlık bloklarla üretildi. 51 satırlık bloklarla ikinci taramada iki sıralama özeti, birleşim özeti ve 6.236 satır aynı çıktı. Normal saatlik turlarda sabit girişler için yeniden üretim gerekmez. `--query` belirli ayetlerin her iki kanaldaki ilk 30 listesinin birleşimini, iki sırasını ve kosinüslerini hesaplar. Yalnız denetlenmiş bir sürüm değişiminde `--write` ile manifest ve önizleme birlikte güncellenir. Sürümler arası çok küçük sayısal farklar eşitliğe yakın değerlerin sırasını değiştirebilir.
