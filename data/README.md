# Âyet Atlası veri paketi

## Bu sürüm

| İçerik | Kapsam | Kaynak |
|---|---:|---|
| Arapça Kur’an | 114 sure, 6.236 ayet | Tanzil Uthmani 1.1 |
| Türkçe meal | 6.236 ayet | QuranEnc `turkish_shahin` 1.0.0; Ali Özek ve heyet |
| Ayet–ayet bağlantısı | 30 | 1 açık kaynak atfı, 29 inceleme adayı |
| Ayet–hadis bağlantısı | 25 | 3 açık kaynak atfı, 22 inceleme adayı |
| Hadis referansı | 13; Kütüb-i Sitte'nin altı kitabından | Kaynak numarası, bağlantı, kısa kayıt özeti |

Edinim ve sayfa kontrol tarihi: **10 Aralık 2026**. Bu tarih, kaynakların en son
sürümünün doğrulandığı anlamına gelmez. QuranEnc güncel sürüm denetimi bu edinimde
tamamlanamadı; `latestChecked: false` açıkça saklanır. Sunulan meal Kur’an Yolu,
Elmalılı veya Ali Küçük meali/tefsiri değildir. Bu eserlerin tam metinleri pakette yoktur.

## Metin ve köken

`corpus.json` çalışma zamanı korpusudur. Arapça ve meal dizgeleri kaynak snapshot
ile aynıdır; kaynak metnin içine uygulama açıklaması eklenmez. `upstream-*`
dosyaları yeniden üretim ve denetim içindir. Edinim, `risan/quran-json`
deposundaki Tanzil ve QuranEnc aynasından GitHub bağlantısıyla yapıldı.
`upstream-provenance.json` asıl kaynak, ayna, sürüm, dosya kimliği ve hashleri ayırır.
Ham üç veri dosyasının SHA-256 değerleri kaynak manifestiyle bire bir eşleşir.

Bazı surelerin birinci ayetinde Tanzil snapshot besmeleyi metne dahil eder.
`arabic` aynen korunur. Besmele başta tam eşleştiğinde verilen
`arabicBismillahPrefix`, ekranda ayrı bir başlık için kullanılabilecek kaynak
dizgesidir; metin üzerinde tashih veya değişiklik değildir. Arama normalizasyonu
bu kanonik alanların dışında yapılmalıdır.

Tanzil metnini dağıtırken **NOTICE.txt** ve kaynak bilgisi korunmalıdır. QuranEnc
yayıncı, tercüme ve sürüm bilgisi ile kendi kullanım şartlarına tabidir. Kaynak
aynasının paket katkısı CC BY-SA 4.0 olarak atfedilir; asıl metinlerin koşulları
ayrıca geçerlidir. Ayrıntılar `sources[].license`, `licenseUrl` ve `notice`
alanlarındadır.

## İlişkilerin anlamı

`relations.json` içindeki `status` ilişki bazındadır:

- `source_attributed`: Seçili kaynak, bu ayet eşleştirmesini veya ayete atfı açıkça
  içerir. Bir ontoloji iddiasının evrensel doğruluğunu veya bağımsız ilmî onayı
  göstermez.
- `candidate`: Uygulamanın inceleme için önerdiği tema yakınlığıdır. Bir
  müfessirin beyanı, kesin tefsir, nesh iddiası veya fıkıh hükmü değildir.

`layer` ayet–ayet ve ayet–hadis kenarlarını ayırır. `evidence` her kenarın kaynak
kimliğini, URL'sini, yerini ve gerekçesini taşır. Aday kenarlardaki kaynak,
dayanılan metindir; kaynağın yazarı bu eşleşmeyi yapmış gibi gösterilmemelidir.

Açık kaynaklı ana örnek En‘âm **6:82 → Lokman 31:13** bağlantısıdır. Diyanet
*Hadislerle İslâm*, cilt 6, s. 496, dipnot 38–40 ve Buhârî 4776 ile
kontrol edildi. Bakara 2:187 → Buhârî 4510 diğer açık hadis bağlantısıdır.

## Hadis alanları

Bu paket Kütüb-i Sitte'nin tam metni değildir. `summary` uygulamaya ait kısa
Türkçe **kayıt özeti**; `arabic` ve `translation` bilinçli olarak boş alanlardır.
Özetler hadis tercümesi veya Hz. Peygamber'in bire bir sözü diye gösterilmemelidir.
`contentType: reference_summary` ve `summaryLabel` bunun içindir.

`verseLinks` her ayet eşleştirmesinin ayrı durumunu taşır. Aynı ilişkiler
`relations` içinde de bulunduğundan bunlar ikinci kez kenara dönüştürülmemelidir.
`verseIds` tek başına açık kaynak atfı demek değildir. Dereceler `grades[]`
içinde değerlendirici ve kaynak URL'siyle saklanır. İbn Mâce 2340 sayfasındaki
Darussalam değerlendirmesi **zayıf**tır; bu, başka tariklerin toplu hükmü değildir.

## Yeniden üretim

Proje kökünden:

```sh
python3 scripts/import-data.py
python3 scripts/import-data-relations.py
```

İlk komut sure ve ayet sayısını, sıralamayı, eksik metni ve kimlik tekilliğini;
ikinci komut bütün kenar uçlarını, kaynak kimliklerini, aday etiketlerini ve altı
hadis koleksiyonunun varlığını kontrol eder. Ağ erişimi gerekmez.

## Başvuru bağlantıları

- Tanzil: https://tanzil.net/docs/text_license
- QuranEnc ve şartları: https://quranenc.com/en/home/api/
- QuranEnc Türkçe kaynak: https://quranenc.com/en/browse/turkish_shahin/
- Kaynak aynası: https://github.com/risan/quran-json
- Diyanet açık açıklama örneği: https://hadislerleislam.diyanet.gov.tr/sayfa.php?CILT=6&SAYFA=496
- Buhârî 4776: https://sunnah.com/bukhari:4776
- Buhârî 4510: https://sunnah.com/bukhari:4510

Diğer hadislerin tam kaynak bağlantıları her kaydın `url` alanındadır.
