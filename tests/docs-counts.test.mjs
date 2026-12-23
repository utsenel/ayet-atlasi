import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// README and the method page quote counts by hand. They must match the compiled manifests.
const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
const json=path=>JSON.parse(read(path));
const counts=json('data/surah-progress.json').metadata.counts;
const tr=value=>value.toLocaleString('tr-TR');

test('README kapsam tablosu ilerleme manifestiyle aynı sayıları yazar',()=>{
 const readme=read('README.md');
 const expected={
  'Arapça metin envanteri':`${tr(counts.surahs)} sûre / ${tr(counts.verses)} ayet`,
  'İlk editoryal inceleme kaydı':`${tr(counts.editorialVerses)} ayet`,
  'Bu kayıtlar içinde açık kapsam':`${tr(counts.partialVerses)} ayet`,
  'Henüz ilk inceleme kaydı bulunmayan':`${tr(counts.pendingVerses)} ayet`,
  'Sınırlı anlam önermesi':tr(counts.meaningPropositions),
  'Gerekçeli anlam ilişkisi':tr(counts.meaningRelations),
  'Editoryal analitik ilişki':tr(counts.analyticalRelations),
  'Bağlantılı sûre çifti':tr(json('data/surah-network.json').pairs.length),
  'Bağımsız uzman onayı':`${tr(counts.expertReviewedVerses)} ayet`,
 };
 for(const [label,value] of Object.entries(expected)){
  const row=readme.split('\n').find(line=>line.startsWith(`| ${label} |`));
  assert.ok(row,`README tablosunda satır yok: ${label}`);
  assert.equal(row,`| ${label} | ${value} |`,`README sayısı eskimiş: ${label} (güncel değer ${value})`);
 }
});

test('yöntem sayfasının ilk görünen sayıları ilerleme manifestiyle aynıdır',()=>{
 const page=read('app/yontem.html');
 const totals=[...page.matchAll(/data-method-total="(\w+)">([\d.]+)</g)];
 assert.ok(totals.length>=4);
 for(const [,key,shown] of totals)assert.equal(shown,tr(counts[key]),`Yöntem sayfasında eski sayı: ${key}`);
});
