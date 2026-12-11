#!/usr/bin/env python3
"""Generate a small, auditable research seed graph; never equate similarity with tafsir.

All theme edges are editorial candidates. Only links explicitly attested by a
checked source page have source_attributed status. Hadith entries contain our
short record summaries, not a copied Arabic corpus or a Turkish hadith translation.
"""
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
DATE = '2026-12-10'
CORPUS = json.loads((DATA / 'corpus.json').read_text(encoding='utf-8'))
VERSUS = {v['id']: v for v in CORPUS['verses']}
DIYANET_URL = 'https://hadislerleislam.diyanet.gov.tr/sayfa.php?CILT=6&SAYFA=496'
QURANENC_URL = 'https://quranenc.com/en/browse/turkish_shahin/'

sources = [s for s in CORPUS['sources'] if s['id'] in ('tanzil', 'quranenc_tr_shahin')]
sources.extend([
    {'id':'sunnah_references','title':'Sunnah.com — seçili hadis referansları','url':'https://sunnah.com/','version':'Sayfa denetimi: '+DATE,'retrievedAt':DATE,'license':'Tam metin yeniden yayın lisansı doğrulanmadı. Burada yalnızca kaynak bağlantısı, bibliyografik veri, kaynağa atfedilen derece bilgisi ve uygulamanın kısa Türkçe kayıt özeti bulunur.','notes':'Toplu hadis korpusu içe aktarılmamıştır. Numara baskı ve sistemlere göre değişebilir; numberSystem ve URL birlikte saklanır. Sıhhat derecesi yalnızca belirtilen değerlendiriciye aittir.'},
    {'id':'diyanet_hadislerle_islam','title':'Diyanet — Hadislerle İslâm','url':'https://hadislerleislam.diyanet.gov.tr/','version':'Cilt 6, sayfa 496; sayfa denetimi: '+DATE,'retrievedAt':DATE,'license':'Tam metin aktarımı için yayın izni doğrulanmadı. Seçili referans ve özgün kısa açıklama özeti.','notes':'Ayet açıklama örneklerinin bibliyografik denetimi için kullanıldı. Tam eser uygulamaya aktarılmadı.'},
    {'id':'ayet_atlasi_editorial','title':'Âyet Atlası — başlangıç ilişki önerileri','url':'','version':'2026.12.10','retrievedAt':DATE,'license':'Uygulama için üretilmiş kısa açıklamalar ve inceleme adayları.','notes':'Tema önerileri bir müfessire atfedilmez; ilmî inceleme tamamlanmış sayılmaz. Kaynak metinleri ile kullanıcı değerlendirmeleri ayrıdır.'}
])

theme_pairs = [
    ('2:45','2:153','Sabır ve namaz','Her iki ayette sabır ve namazla yardım isteme birlikte anılır.'),
    ('13:28','20:14','Zikir','Allah’ı anma ile kalbin huzuru ve ibadet arasında ortak bir araştırma teması vardır.'),
    ('16:90','4:135','Adalet','Adalet emri ile adaleti gözeten şahitlik birlikte incelenebilir.'),
    ('4:135','5:8','Tarafsız şahitlik','Yakınlık veya düşmanlığın adalet üzerindeki etkisine karşı uyarılar karşılaştırılabilir.'),
    ('49:6','17:36','Bilgiyi doğrulama','Haberin araştırılması ve bilgiye dayanmadan hareket etmeme ortak temadır.'),
    ('49:12','24:15','Sözün sorumluluğu','Zan, gıybet ve doğrulanmamış sözün yayılması farklı bağlamlarıyla incelenebilir.'),
    ('2:256','18:29','İnanç ve seçim','İnançla ilgili seçim ve sorumluluk ifadeleri bağlamları korunarak karşılaştırılabilir; bu eşleşme fıkhî hüküm üretmez.'),
    ('39:53','4:110','Bağışlanma','Bağışlanma ümidi ve istiğfar ortak araştırma konusudur.'),
    ('2:261','57:18','İnfakın karşılığı','İnfak ve karşılığının artması ifadeleri karşılaştırılabilir.'),
    ('2:177','3:92','İyilik ve infak','İyilik ile sevilen maldan verme arasındaki bağ incelenebilir.'),
    ('30:22','49:13','İnsan çeşitliliği','Diller, renkler ve topluluklar hakkındaki ifadeler farklı bağlamlarıyla incelenebilir.'),
    ('2:152','14:7','Şükür','Şükür ve nimetin karşılığı ortak temadır.'),
    ('40:60','2:186','Dua','Dua etme ve duaya karşılık verilmesi birlikte incelenebilir.'),
    ('3:159','42:38','İstişare','Danışma ilkesinin iki farklı bağlamı karşılaştırılabilir.'),
    ('94:5','94:6','Güçlük ve kolaylık','Ardışık ayetlerde güçlükle birlikte kolaylık ifadesi tekrar eder.'),
    ('112:1','2:163','Allah’ın birliği','Allah’ın birliği hakkındaki ifadeler birlikte incelenebilir.'),
    ('112:4','42:11','Eşi ve benzeri olmama','Allah’ın eşi ve benzeri olmaması ortak araştırma temasıdır.'),
    ('112:2','112:3','İhlâs bağlamı','Samed oluş ve doğurma/doğurulma hakkındaki ifadeler surenin bütünlüğünde incelenebilir.'),
    ('23:12','32:7','İnsanın yaratılışı','İnsanın yaratılışı ve toprakla ilgili anlatımlar karşılaştırılabilir.'),
    ('55:7','55:9','Ölçü ve denge','Mizan kavramı ve ölçüyü adaletle koruma ifadeleri aynı pasajda incelenebilir.'),
    ('6:151','17:33','Hayatın korunması','Canın dokunulmazlığı hakkındaki ifadeler bağlamlarıyla karşılaştırılabilir.'),
    ('2:183','2:185','Oruç','Oruç hakkındaki pasajın yükümlülük, zaman ve kolaylık boyutları birlikte incelenebilir.'),
    ('17:23','31:14','Anne ve babaya iyilik','Anne ve babaya yönelik sorumluluklar ortak temadır.'),
    ('49:10','3:103','Birlik ve kardeşlik','Kardeşlik, barıştırma ve birlik ifadeleri birlikte incelenebilir.'),
    ('4:58','23:8','Emanet','Emaneti yerine getirme ve koruma ortak araştırma konusudur.'),
    ('4:36','2:83','Yakınlara iyilik','Anne baba, yakınlar ve ihtiyaç sahiplerine iyilikle ilgili pasajlar karşılaştırılabilir.'),
    ('103:3','90:17','Sabrı tavsiye','Birbirine sabrı tavsiye etme iki pasajın ortak ifadesidir.'),
    ('59:9','76:8','Başkası için verme','İhtiyaç sahibini gözetme ve fedakârlık farklı bağlamlarıyla karşılaştırılabilir.'),
    ('29:45','2:45','Namaz','Namazın işlevi ve yardım istemeyle ilişkisi incelenebilir.')
]

relations = [{
    'id':'source-6-82-31-13','from':'6:82','to':'31:13','layer':'ayah_ayah',
    'type':'source_reference','predicate':'explained_with','label':'Rivayette ayetle açıklama',
    'status':'source_attributed','reviewStatus':'source_page_checked',
    'evidence':{'sourceId':'diyanet_hadislerle_islam','url':DIYANET_URL,'locator':'Cilt 6, s. 496; dipnot 38–40; Buhârî 4776','summary':'En‘âm 6:82’deki zulüm ifadesinin açıklanmasında Lokman 31:13’e başvurulduğu aktarılır. Bu özel açıklama bütün zulüm kullanımlarına genellenmez.','retrievedAt':DATE},
    'citations':[{'sourceId':'sunnah_references','url':'https://sunnah.com/bukhari:4776','locator':'Buhârî, Tefsîr; 4776 / kitap 65, hadis 298'}]
}]
for left, right, label, summary in theme_pairs:
    relations.append({
        'id':'theme-'+left.replace(':','-')+'-'+right.replace(':','-'),
        'from':left,'to':right,'layer':'ayah_ayah','type':'theme','predicate':'theme_candidate','label':label,
        'status':'candidate','reviewStatus':'not_scholarly_reviewed','method':'editorial_theme_candidate',
        'createdBy':'ayet_atlasi_editorial',
        'evidence':{'sourceId':'quranenc_tr_shahin','url':QURANENC_URL,'locator':left+' ve '+right+'; Ali Özek ve heyet, v1.0.0','summary':summary+' Bu ilişki, kaynak yazarının beyanı değil uygulamanın inceleme önerisidir.','retrievedAt':DATE},
        'verseSources':[{'verseId':v,'sourceId':'quranenc_tr_shahin'} for v in (left,right)]
    })

# (collection slug, number, Turkish collection, editorial title, short summary,
#  verse references, whether the selected page explicitly cites these verses)
seeds = [
    ('bukhari','4776','Sahîh-i Buhârî','Zulüm ifadesinin açıklanması','En‘âm 6:82’deki zulüm ifadesi, Lokman 31:13’teki açıklamayla ilişkilendirilir.',['6:82','31:13'],True),
    ('bukhari','4510','Sahîh-i Buhârî','İmsak vaktindeki iki iplik','Bakara 2:187’deki beyaz ve siyah ipliğin gündüzün aydınlığı ve gecenin karanlığına işaret ettiği açıklanır.',['2:187'],True),
    ('bukhari','1','Sahîh-i Buhârî','Niyet ve amelin amacı','Amelin değerlendirilmesinde niyetin ve hicretin amacının önemini anlatan rivayet.',['98:5','2:225'],False),
    ('bukhari','13','Sahîh-i Buhârî','Başkası için de iyilik istemek','Kişinin kendisi için istediği iyiliği kardeşi için de istemesi imanla ilişkilendirilir.',['59:9','49:10'],False),
    ('bukhari','5027','Sahîh-i Buhârî','Kur’an’ı öğrenmek ve öğretmek','Kur’an’ı öğrenme ve öğretmenin değerini anlatan rivayet.',['73:4','96:1'],False),
    ('bukhari','6018','Sahîh-i Buhârî','Komşu, misafir ve söz','Komşuya zarar vermeme, misafire ikram ve sözün sorumluluğu imanla birlikte anılır.',['4:36','33:70'],False),
    ('bukhari','2442','Sahîh-i Buhârî','Kardeşlik ve yardımlaşma','Kardeşine haksızlık etmeme, onu yardımsız bırakmama ve ihtiyacını karşılama konu edilir.',['49:10','5:2'],False),
    ('muslim','8a','Sahîh-i Müslim','İman, İslâm ve ihsan','Cibrîl rivayetinde iman, İslâm ve ihsan soru ve cevaplarla açıklanır.',['2:285','4:136'],False),
    ('muslim','55a','Sahîh-i Müslim','Samimiyet ve nasihat','Allah’a, kitabına, elçisine, yöneticilere ve Müslümanlara yönelik nasihat ve samimiyet konu edilir.',['103:3','9:91'],False),
    ('abudawud','4941','Sünen-i Ebû Dâvûd','Merhamet','Yeryüzündekilere merhamet gösterme ile ilâhî merhamet birlikte anlatılır.',['90:17','21:107'],False),
    ('tirmidhi','1924','Câmi‘u’t-Tirmizî','Merhamet ve akrabalık','Merhamet gösterme ve akrabalık bağını sürdürmenin değeri anlatılır.',['90:17','4:1'],False),
    ('nasai','5039','Sünen-i Nesâî','Kardeşi için iyilik istemek','Kendisi için istediği iyiliği kardeşi için de isteme imanla ilişkilendirilir.',['59:9','49:10'],False),
    ('ibnmajah','2340','Sünen-i İbn Mâce','Zarar vermeme','Zarar verme ve zararla karşılık verme hakkındaki rivayet. Bu kayda ait derece Darussalam tarafından zayıf olarak belirtilir.',['2:231','4:36'],False)
]
grade_data = {
    'abudawud:4941':('Sahih','Sahih','Elbânî'),
    'tirmidhi:1924':('Hasen','Hasan','Darussalam'),
    'nasai:5039':('Sahih','Sahih','Darussalam'),
    'ibnmajah:2340':('Zayıf',"Da'if",'Darussalam')
}
in_book = {'bukhari:4776':(65,298),'bukhari:4510':(65,37),'abudawud:4941':(43,169),'tirmidhi:1924':(27,30),'nasai:5039':(47,55),'ibnmajah:2340':(13,33)}
hadiths=[]
for slug,number,collection,title,summary,verse_ids,explicit in seeds:
    hid=slug+':'+number
    url='https://sunnah.com/'+hid
    hadith={
        'id':hid,'collection':collection,'collectionId':slug,'number':number,'title':title,
        'arabic':'','translation':'','summary':summary,'contentType':'reference_summary',
        'summaryLabel':'Kayıt özeti — hadis tercümesi değildir','summaryAuthor':'Âyet Atlası',
        'sourceId':'sunnah_references','url':url,'verseIds':verse_ids,'verseLinks':[],
        'numberSystem':'Sunnah.com Reference','retrievedAt':DATE,
        'verification':'source_page_checked','grades':[],
        'notes':'Tam hadis metni için kaynağı açın. Ayet eşleşmesinin durumu her kenarda ayrıca tutulur.'
    }
    if hid in grade_data:
        grade,original,authority=grade_data[hid]
        hadith['grades'].append({'grade':grade,'originalGrade':original,'authority':authority,'sourceId':'sunnah_references','sourceUrl':url,'scope':'Bu numaralı rivayete ilişkin kaynakta gösterilen değerlendirme; diğer tariklere genellenmez.'})
    if hid in in_book:
        book,hn=in_book[hid]
        hadith['inBookReference']={'book':book,'hadith':hn}
    for verse in verse_ids:
        status='source_attributed' if explicit else 'candidate'
        explanation=(summary if explicit else 'Kayıt özeti ile '+verse+' arasında tema yakınlığı önerisi. Rivayet sayfasında bu ayete açık atıf olduğu iddia edilmez.')
        evidence={'sourceId':'sunnah_references','url':url,'locator':collection+' '+number,'summary':explanation,'retrievedAt':DATE}
        link={'verseId':verse,'status':status,'evidence':evidence}
        hadith['verseLinks'].append(link)
        relations.append({
            'id':'hadith-'+verse.replace(':','-')+'-'+hid.replace(':','-'),
            'from':verse,'to':hid,'layer':'ayah_hadith',
            'type':'source_reference' if explicit else 'theme',
            'predicate':'explained_by' if explicit else 'theme_candidate',
            'label':'Rivayette açık ayet atfı' if explicit else 'Hadisle tema önerisi',
            'status':status,'reviewStatus':'source_page_checked' if explicit else 'not_scholarly_reviewed',
            'method':'explicit_source_reference' if explicit else 'editorial_theme_candidate',
            'evidence':evidence,
            'verseSources':[{'verseId':verse,'sourceId':'quranenc_tr_shahin'}]
        })
    hadiths.append(hadith)

source_ids={s['id'] for s in sources}
hadith_ids={h['id'] for h in hadiths}
assert len({r['id'] for r in relations})==len(relations)
for r in relations:
    assert r['from'] in VERSUS and r['to'] in (VERSUS if r['layer']=='ayah_ayah' else hadith_ids), r['id']
    assert r['evidence']['sourceId'] in source_ids
    assert r['status'] in ('source_attributed','candidate')
    assert not (r['type']=='theme' and r['status']!='candidate')
for h in hadiths:
    assert h['sourceId'] in source_ids and all(v in VERSUS for v in h['verseIds'])
    assert h['contentType']=='reference_summary' and not h['arabic'] and not h['translation']
assert len({h['collectionId'] for h in hadiths})==6
stats={
    'ayahAyah':sum(r['layer']=='ayah_ayah' for r in relations),
    'ayahHadith':sum(r['layer']=='ayah_hadith' for r in relations),
    'hadithRecords':len(hadiths),'collections':6,
    'sourceAttributed':sum(r['status']=='source_attributed' for r in relations),
    'candidates':sum(r['status']=='candidate' for r in relations)
}
payload={
    'metadata':{'schemaVersion':'1.0.0','version':'2026.12.10','retrievedAt':DATE,'counts':stats,
    'scope':'Küçük ve incelenebilir başlangıç seçkisi; Kütüb-i Sitte tam korpusu veya tamamlanmış tefsir ontolojisi değildir.',
    'statusPolicy':{'source_attributed':'İlişkinin kaynak sayfasında açık karşılığı vardır; evrensel doğruluk veya bağımsız ilmî onay rozeti değildir.','candidate':'İnceleme için tema önerisi; tefsir hükmü veya müellif beyanı değildir.'},
    'hadithTextPolicy':'Sadece bibliyografik kayıtlar ve uygulamanın kısa açıklama özetleri vardır. Özetler hadis tercümesi diye gösterilmez.',
    'method':'Seçili açık kaynak atıfları ve ayrı etiketlenen tema adayları; otomatik ilişkiler çalışma zamanında ayrıca üretilir.'},
    'relations':relations,'hadiths':hadiths,'sources':sources
}
(DATA/'relations.json').write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(json.dumps(stats,ensure_ascii=False))
