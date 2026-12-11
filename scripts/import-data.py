#!/usr/bin/env python3
"""Rebuild the app corpus from immutable, attributed provider snapshots.

No Arabic or translation string is normalized by this importer. Search-only
normalization belongs in a separate runtime index. Network access is not needed.
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'

def read(name):
    return json.loads((DATA / name).read_text(encoding='utf-8'))

def dump(name, value):
    (DATA / name).write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')

arabic = read('upstream-tanzil-uthmani.json')
translation = read('upstream-quranenc-turkish.json')
chapters = read('upstream-chapters.json')['chapters']
provenance = read('upstream-provenance.json')
names = "Fâtiha|Bakara|Âl-i İmrân|Nisâ|Mâide|En‘âm|A‘râf|Enfâl|Tevbe|Yûnus|Hûd|Yûsuf|Ra‘d|İbrâhim|Hicr|Nahl|İsrâ|Kehf|Meryem|Tâhâ|Enbiyâ|Hac|Mü’minûn|Nûr|Furkân|Şuarâ|Neml|Kasas|Ankebût|Rûm|Lokman|Secde|Ahzâb|Sebe’|Fâtır|Yâsîn|Sâffât|Sâd|Zümer|Mü’min|Fussilet|Şûrâ|Zuhruf|Duhân|Câsiye|Ahkâf|Muhammed|Fetih|Hucurât|Kâf|Zâriyât|Tûr|Necm|Kamer|Rahmân|Vâkıa|Hadîd|Mücâdele|Haşr|Mümtehine|Saf|Cuma|Münâfikûn|Tegābün|Talâk|Tahrîm|Mülk|Kalem|Hâkka|Meâric|Nûh|Cin|Müzzemmil|Müddessir|Kıyâmet|İnsân|Mürselât|Nebe’|Nâziât|Abese|Tekvîr|İnfitâr|Mutaffifîn|İnşikāk|Bürûc|Târık|A‘lâ|Gāşiye|Fecr|Beled|Şems|Leyl|Duhâ|İnşirâh|Tîn|Alak|Kadir|Beyyine|Zilzâl|Âdiyât|Kāria|Tekâsür|Asr|Hümeze|Fîl|Kureyş|Mâûn|Kevser|Kâfirûn|Nasr|Tebbet|İhlâs|Felak|Nâs".split('|')
assert len(names) == len(chapters) == 114

tanzil_notice = """Tanzil Quran Text (Uthmani, Version 1.1)
Copyright (C) 2007-2021 Tanzil Project
License: Creative Commons Attribution 3.0

This copy of the Quran text is carefully produced, highly verified and continuously monitored by a group of specialists in Tanzil Project.
TERMS OF USE:
- Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED.
- This Quran text can be used in any website or application, provided that its source (Tanzil Project) is clearly indicated, and a link is made to tanzil.net to enable users to keep track of changes.
- This copyright notice shall be included in all verbatim copies of the text, and shall be reproduced appropriately in all files derived from or containing substantial portion of this text.
Please check updates at: http://tanzil.net/updates/"""

sources = [
    {'id':'tanzil','title':'Tanzil — Uthmani Arapça metin','url':'https://tanzil.net/','version':'1.1','license':'CC BY 3.0; metin değişmeden, kaynak ve bildirimler korunarak kullanım','licenseUrl':'https://tanzil.net/docs/text_license','notice':tanzil_notice,'retrievedAt':'2026-12-10','latestChecked':False,'notes':'Tanzil kaynaklı risan/quran-json snapshot. Metin alanları aynen korunmuştur. Bağımsız ilmî tashih yapılmamıştır.'},
    {'id':'quranenc_tr_shahin','title':'Ali Özek ve heyet — QuranEnc Türkçe meal','url':'https://quranenc.com/en/browse/turkish_shahin/','version':'1.0.0','license':'QuranEnc: metni değiştirmeme; yayıncı, kaynak, sürüm ve tercüme bilgilerini koruma; güncelleme ve uygun sunum şartları','licenseUrl':'https://quranenc.com/en/home/api/','publisher':'QuranEnc.com','translator':'Dr. Ali Özek ve heyet','description':provenance['catalogue']['description'],'retrievedAt':'2026-12-10','latestChecked':False,'versionCheckUrl':'https://quranenc.com/en/check/turkish_shahin/v1.0.0-csv.1','notes':'Sürüm 1.0.0 snapshot; bu edinimde doğrudan API güncellik denetimi yapılamadı. Metin aynen korunmuştur. Kur’an Yolu veya Elmalılı meali olarak sunulmaz.'},
    {'id':'risan_snapshot','title':'Quran JSON kaynak aynası','url':'https://github.com/risan/quran-json','license':'Veri paketi katkıları CC BY-SA 4.0; her asıl kaynağın koşulları ayrıca korunur','version':provenance['treeSha'],'retrievedAt':'2026-12-10','notes':'GitHub bağlantısı üzerinden edinilen, kaynak sürümü ve blob kimliği kayıtlı ayna; asıl yayıncı değildir.'}
]

verses=[]
surahs=[]
basmala=arabic['1'][0]['text']
# Tanzil uses a shadda on the initial ba in the source prefixes of 95:1 and
# 97:1. Match both observed complete prefixes, without changing either string.
basmala_prefixes=[basmala+' ', 'بِّسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ']
for ch in chapters:
    s=ch['id']
    ar=arabic[str(s)]
    tr=translation[str(s)]
    assert len(ar)==len(tr)==ch['total_verses'], f'Surah count mismatch {s}'
    surahs.append({'id':s,'name':names[s-1],'nameArabic':ch['name'],'verseCount':ch['total_verses'],'revelation':'Mekkî' if ch['type']=='meccan' else 'Medenî','transliteration':ch['transliteration']})
    for a,t in zip(ar,tr):
        assert a['chapter']==t['chapter']==s and a['verse']==t['verse']
        v={'id':f"{s}:{a['verse']}",'surah':s,'ayah':a['verse'],'arabic':a['text'],'translation':t['text'],'arabicSourceId':'tanzil','translationSourceId':'quranenc_tr_shahin'}
        if a['verse']==1 and s not in (1,9):
            matched_prefix=next((prefix for prefix in basmala_prefixes if a['text'].startswith(prefix)),None)
            if matched_prefix:
                v['arabicBismillahIncluded']=True
                v['arabicBismillahPrefix']=matched_prefix
        verses.append(v)

assert len(verses)==6236 and len({v['id'] for v in verses})==6236
assert all(v['arabic'] and v['translation'] for v in verses)
for s in surahs:
    assert [v['ayah'] for v in verses if v['surah']==s['id']]==list(range(1,s['verseCount']+1))
hashes={n:hashlib.sha256((DATA/n).read_bytes()).hexdigest() for n in ['upstream-tanzil-uthmani.json','upstream-quranenc-turkish.json','upstream-chapters.json']}
expected_paths={'upstream-tanzil-uthmani.json':'data/tanzil/uthmani.json','upstream-quranenc-turkish.json':'data/quranenc/turkish_shahin.json','upstream-chapters.json':'data/tanzil/chapters.json'}
for local_name, original_path in expected_paths.items():
    expected=next(s for s in provenance['sources'] if s['path']==original_path)
    assert hashes[local_name]==expected['sha256'], f'Snapshot hash mismatch: {local_name}'
    assert (DATA/local_name).stat().st_size==expected['bytes'], f'Snapshot byte count mismatch: {local_name}'
metadata={'schemaVersion':'1.0.0','version':'2026.12.10','name':'Âyet Atlası başlangıç korpusu','reading':'Hafs, Tanzil Uthmani gösterimi','numbering':'Hafs 114 sure / 6236 ayet','retrievedAt':'2026-12-10','arabicVerseCount':6236,'translationVerseCount':6236,'translationSource':'quranenc_tr_shahin','coverage':{'arabic':'complete','turkish':'complete','tafsir':'external_sources_and_user_workspace','hadith':'selected_reference_records'},'sourceHashes':hashes,'sourceManifest':provenance,'latestSourceVersionVerified':False,'textPolicy':'Arapça ve meal alanları kaynak snapshot ile karakter karakter aynı; arama indeksleri ayrı türetilir.'}
dump('corpus.json',{'metadata':metadata,'surahs':surahs,'verses':verses,'sources':sources})
(DATA/'NOTICE.txt').write_text(tanzil_notice+'\n\nTürkçe meal: Dr. Ali Özek ve heyet; QuranEnc.com; turkish_shahin v1.0.0.\nhttps://quranenc.com/en/browse/turkish_shahin/\nYeniden kullanım şartları: https://quranenc.com/en/home/api/\nKaynak sürümünü ve tercüme bilgilerini koruyun; metni değiştirmeyin; kaynak güncellemelerini izleyin.\nAyna ve paket katkısı: risan/quran-json, CC BY-SA 4.0.\nhttps://github.com/risan/quran-json\n',encoding='utf-8')
print(json.dumps({'surahs':len(surahs),'verses':len(verses),'allTextsPresent':True,'sourceStringsPreserved':True,'corpusBytes':(DATA/'corpus.json').stat().st_size,'hashes':hashes}))
