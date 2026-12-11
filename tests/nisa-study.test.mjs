import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileNisaStudy,NISA_VERSES} from '../scripts/build-nisa-study.mjs';
import {normalizeArabic} from '../scripts/ontology-extract.mjs';

const read=name=>readFile(new URL('../data/'+name,import.meta.url),'utf8').then(JSON.parse);
const [corpus,meaning,raw,study]=await Promise.all(['corpus.json','meaning-graph.json','nisa-analytical.json','nisa-study.json'].map(read));
const verses=new Map(corpus.verses.map(v=>[v.id,v]));
const props=new Map(study.propositions.map(p=>[p.id,p]));
const hasPair=(rows,a,b)=>rows.some(r=>[r.fromVerseId,r.toVerseId].includes(a)&&[r.fromVerseId,r.toVerseId].includes(b));

test('Nisâ örnekleminde sekiz ayetin ayrı anlam kayıtları ve bağlamdan ayrı graf sayımları var',()=>{
 for(const id of NISA_VERSES){assert.ok(study.propositions.some(p=>p.verseId===id));assert.ok(study.relations.some(r=>r.fromVerseId===id||r.toVerseId===id));}
 const connected=new Set([...study.relations,...study.analytical.relations].flatMap(r=>[r.fromVerseId,r.toVerseId]));
 assert.equal(study.metadata.counts.connectedVerses,connected.size);
 assert.equal(study.metadata.counts.externalVerses,[...connected].filter(id=>!NISA_VERSES.includes(id)).length);
 assert.ok(study.metadata.counts.contextOnlyVerses>0);
 assert.equal(study.metadata.arabicSourceHash,meaning.metadata.arabicSourceHash);
});

test('Bütün örneklem kanıtları değiştirilmemiş Arapçada tam UTF-16 aralıklarına oturur',()=>{
 const evidence=[];
 for(const p of study.propositions){evidence.push(p.evidence);for(const key of ['conditions','exceptions','purposes','consequences'])for(const f of p[key]||[])evidence.push(f.evidence);}
 for(const r of study.analytical.relations)evidence.push(r.fromEvidence,r.toEvidence);
 for(const note of study.analytical.verseNotes)for(const c of note.clauses)evidence.push(c.evidence);
 for(const e of evidence){assert.equal(e.offsetUnit,'utf16');assert.equal(verses.get(e.verseId).arabic.slice(e.start,e.end),e.text);}
});

test('89 buyruğu 90 istisnasını taşır; 91 toplu olumsuz şartı mantıksal terslenmez',()=>{
 const p89=props.get('nisa-a-4-89-bounded-combat');
 assert.ok(p89.exceptions.some(f=>f.verseId==='4:90'&&normalizeArabic(f.evidence.text).startsWith('الا')));
 assert.ok(p89.contextVerseIds.includes('4:90'));
 const p91=props.get('nisa-a-4-91-bounded-combat');
 assert.ok(p91.conditions.some(f=>{const t=normalizeArabic(f.evidence.text);return t.includes('لم يعتزلوكم')&&t.includes('ويلقوا')&&t.includes('ويكفوا');}));
 for(const r of study.relations)assert.equal(r.automaticLogicalInference,false);
});

test('Yanlışlık-kasıt ve keffaret kalıbı farklı katmanlarda korunur',()=>{
 assert.ok(hasPair(study.relations,'4:92','4:93'));
 assert.ok(hasPair(study.analytical.relations,'4:92','58:4'));
 assert.ok(!hasPair(study.relations,'4:92','58:4'));
 const p=props.get('nisa-4-92-fasting');
 assert.ok(p.conditions.some(f=>normalizeArabic(f.evidence.text).includes('خط')));
 assert.ok(props.get('nisa-4-92-waiver').scopeTr.includes('yalnız')||props.get('nisa-4-92-waiver').scopeTr.includes('kefâret'));
 assert.notEqual(props.get('nisa-4-92-no-killing').modality,'permission');
});

test('94 tekrarları ayrı konumlardır ve yasaklanan söz olumlu hüküm değildir',()=>{
 const r=study.analytical.relations.find(r=>r.id==='na-verification-repeat');
 assert.equal(normalizeArabic(r.fromEvidence.text),normalizeArabic(r.toEvidence.text));
 assert.notEqual(r.fromEvidence.start,r.toEvidence.start);
 assert.notEqual(r.fromEvidence.text,r.toEvidence.text);
 const speech=study.analytical.relations.find(r=>r.id==='na-prohibited-quotation');
 assert.ok(normalizeArabic(speech.fromEvidence.text).includes('لا تقولوا')||normalizeArabic(speech.toEvidence.text).includes('لا تقولوا'));
 const p=props.get('eth-4-94-greeting');assert.equal(p.modality,'prohibition');assert.equal(p.polarity,'negative');
});

test('Belirsiz tekrar ve değiştirilmiş Arapça örneklem derlemesinde reddedilir',()=>{
 const ambiguous=structuredClone(raw);delete ambiguous.relations.find(r=>r.id==='na-verification-repeat').fromOccurrence;
 assert.throws(()=>compileNisaStudy(corpus,meaning,ambiguous),/Tekrar konumu gerekli/);
 const broken=structuredClone(raw);broken.relations[0].fromPatternAr='عبارة ليست في الآية';
 assert.throws(()=>compileNisaStudy(corpus,meaning,broken),/Arapça dayanak bulunamadı/);
});
