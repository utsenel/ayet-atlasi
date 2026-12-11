import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {normalizeArabic,arabicView} from './ontology-extract.mjs';

export const digest=text=>createHash('sha256').update(text).digest('hex');
const BW={"'":'ء','|':'آ','>':'أ','&':'ؤ','<':'إ','}':'ئ','A':'ا','b':'ب','p':'ة','t':'ت','v':'ث','j':'ج','H':'ح','x':'خ','d':'د','*':'ذ','r':'ر','z':'ز','s':'س','$':'ش','S':'ص','D':'ض','T':'ط','Z':'ظ','E':'ع','g':'غ','_':'ـ','f':'ف','q':'ق','k':'ك','l':'ل','m':'م','n':'ن','h':'ه','w':'و','Y':'ى','y':'ي','F':'ً','N':'ٌ','K':'ٍ','a':'َ','u':'ُ','i':'ِ','~':'ّ','o':'ْ','`':'ٰ','{':'ٱ','^':'ٓ','#':'ٔ',':':'ۜ','@':'۟','"':'۠','[':'ۢ',';':'ۣ',',':'ۥ','.':'ۦ','!':'ۨ','-':'۪','+':'۫','%':'۬',']':'ۭ'};
export const fromBuckwalter=text=>[...text].map(c=>BW[c]??c).join('');
export const alignmentForm=text=>normalizeArabic(text).replace(/[^\p{Script=Arabic}]/gu,'');
export const xmlText=text=>text.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").trim();
const attr=(text,name)=>new RegExp(`${name}=['\"]([^'\"]*)['\"]`).exec(text)?.[1]??null;

export function parseMorphology(text){
  const verses=new Map(),segments=[],words=new Map();
  for(const line of text.split(/\r?\n/)){if(!line.startsWith('('))continue;
    const [location,form,tag,rawFeatures]=line.split('\t'),[s,a,w,n]=location.slice(1,-1).split(':').map(Number),verseId=`${s}:${a}`,wordId=`${verseId}:${w}`,features=rawFeatures.split('|');
    const feature=name=>features.find(x=>x.startsWith(`${name}:`))?.slice(name.length+1)??null;
    const segment={id:segments.length+1,location:location.slice(1,-1),verseId,wordId,wordIndex:w,segmentIndex:n,form,arabic:fromBuckwalter(form),tag,features,rawFeatures,lemma:feature('LEM'),root:feature('ROOT'),person:feature('PRON')||features.find(x=>/^[123][MF]?[SDP]?$/.test(x))||null,case:features.find(x=>['NOM','ACC','GEN'].includes(x))??null,aspect:features.find(x=>['PERF','IMPF','IMPV'].includes(x))??null,voice:features.includes('PASS')?'passive':'active',mood:feature('MOOD'),formNumber:features.find(x=>/^\([IVX]+\)$/.test(x))?.slice(1,-1)??'I'};
    segments.push(segment);if(!words.has(wordId)){const word={id:wordId,verseId,index:w,segments:[]};words.set(wordId,word);if(!verses.has(verseId))verses.set(verseId,[]);verses.get(verseId).push(word);}words.get(wordId).segments.push(segment);
  }
  for(const word of words.values()){word.arabic=word.segments.map(s=>s.arabic).join('');word.stems=word.segments.filter(s=>s.features.includes('STEM'));word.tags=word.segments.map(s=>s.tag);word.lemmas=word.stems.map(s=>s.lemma).filter(Boolean);word.roots=word.stems.map(s=>s.root).filter(Boolean);}
  return {verses,words,segments};
}

export function tokenizeArabic(verse){
  const offset=verse.arabicBismillahIncluded&&verse.arabicBismillahPrefix&&verse.arabic.startsWith(verse.arabicBismillahPrefix)?verse.arabicBismillahPrefix.length:0;
  const tokens=[];for(const m of verse.arabic.slice(offset).matchAll(/\S+/gu)){if(!/\p{L}/u.test(m[0]))continue;tokens.push({text:m[0],start:offset+m.index,end:offset+m.index+m[0].length});}return tokens;
}

export function alignMorphology(corpus,morphology){
  const issues=[],alignmentStats={verses:0,words:0,exact:0,orthographic:0,unresolved:0};
  for(const verse of corpus.verses){const words=morphology.verses.get(verse.id);if(!words)throw new Error(`QAC missing verse ${verse.id}`);const tokens=tokenizeArabic(verse);alignmentStats.verses++;
    let tokenIndex=0;
    // Stable Quranic word addresses are only accepted when word count and
    // normalized letter sequence agree. Never slide an annotation to a neighbour.
    for(const word of words){alignmentStats.words++;let token=tokens[tokenIndex],consumed=1,status='unresolved';
      if(token){if(alignmentForm(word.arabic)===alignmentForm(token.text)){status='exact';alignmentStats.exact++;}
        else if(tokens[tokenIndex+1]&&alignmentForm(word.arabic)===alignmentForm(token.text+tokens[tokenIndex+1].text)){const last=tokens[tokenIndex+1];token={text:verse.arabic.slice(token.start,last.end),start:token.start,end:last.end};consumed=2;status='orthographic';alignmentStats.orthographic++;}
        else{alignmentStats.unresolved++;issues.push({verseId:verse.id,wordIndex:word.index,kind:'letter_difference',qac:word.arabic,corpus:token.text});}}
      else alignmentStats.unresolved++;
      tokenIndex+=consumed;
      word.alignment=status;word.evidence=status==='unresolved'?null:{verseId:verse.id,text:token.text,start:token.start,end:token.end,sourceId:'tanzil',wordIndex:word.index};
    }
  }
  return {alignmentStats,issues};
}

export async function parseQurana(sourceRoot,morphology,corpus){
  const conceptText=await readFile(resolve(sourceRoot,'qurana/concepts.xml'),'utf8'),concepts=new Map();
  for(const m of conceptText.matchAll(/<con\b([^>]*)>([\s\S]*?)<\/con>/g)){const id=attr(m[1],'id'),ar=/<arabic>([\s\S]*?)<\/arabic>/.exec(m[2]);if(id&&ar)concepts.set(id,{id:`qurana:${id}`,labelAr:xmlText(ar[1])});}
  const mappingText=await readFile(resolve(sourceRoot,'qa-qac-qurana-segment-mapping-v1.csv'),'utf8'),qacToQurana=new Map(),quranaToQac=new Map();
  for(const line of mappingText.trim().split(/\r?\n/).slice(1)){const[a,b]=line.split(',').map(Number);if(a&&b){qacToQurana.set(a,b);if(!quranaToQac.has(b))quranaToQac.set(b,a);}}
  const references=[],bySegment=new Map(),quranaSegments=new Map(),segmentsByVerse=new Map();
  for(let surah=1;surah<=114;surah++){const text=await readFile(resolve(sourceRoot,`qurana/pronxml-${surah}.xml`),'utf8');for(const vm of text.matchAll(/<verse\b([^>]*)>([\s\S]*?)<\/verse>/g)){const verseId=`${surah}:${attr(vm[1],'id')}`,local=[];
    for(const sm of vm[2].matchAll(/<seg\b([^>]*)>([\s\S]*?)<\/seg>/g)){const seg={id:+attr(sm[1],'id'),verseId,text:xmlText(sm[2])};quranaSegments.set(seg.id,seg);local.push(seg);}segmentsByVerse.set(verseId,local);
    for(const pm of vm[2].matchAll(/<pron\b([^>]*)>([\s\S]*?)<\/pron>/g)){const sm=/<seg\b([^>]*)>([\s\S]*?)<\/seg>/.exec(pm[2]);if(!sm)continue;const sourceSegmentId=+attr(sm[1],'id'),conceptId=attr(pm[1],'con'),antecedent=(attr(pm[1],'ant')||'0 0').split(/\s+/).map(Number),conceptLabelAr=concepts.get(conceptId)?.labelAr??null;
      references.push({id:`qurana-pron-${verseId.replace(':','-')}-${sourceSegmentId}`,verseId,quranaSegmentId:sourceSegmentId,qacSegmentId:null,wordIndex:null,conceptId:conceptLabelAr==='null'?null:`qurana:${conceptId}`,conceptLabelAr:conceptLabelAr==='null'?null:conceptLabelAr,antecedent,sourceId:'qurana-0.1',status:conceptLabelAr==='null'?'unresolved_in_source':'source_annotation'});
    }
  }}
  const alignmentIssues=[],sourceAlignment={verses:segmentsByVerse.size,exactVerses:0,unresolvedVerses:0,legacyMappingDisagreements:0};
  const corpusById=new Map(corpus.verses.map(v=>[v.id,v]));
  for(const [verseId,segs]of segmentsByVerse){const verse=corpusById.get(verseId);if(!verse)throw new Error(`QurAna unknown verse ${verseId}`);const view=arabicView(verse),chars=[],starts=[],ends=[];
    for(let i=0;i<view.text.length;i++)if(/\p{Script=Arabic}/u.test(view.text[i])){chars.push(view.text[i]);starts.push(view.starts[i]);ends.push(view.ends[i]);}
    const canonical=chars.join('');let source='';const ranges=new Map();
    for(const seg of segs){const start=source.length;source+=alignmentForm(seg.text);ranges.set(seg.id,{start,end:source.length});}
    // A standalone interrogative hamza and the following alif may be split
    // across source segments. Collapse only when the canonical text proves it;
    // never merge a word-final hamza with the next word's alif indiscriminately.
    const sourceToCanonical=[];let sourceIndex=0,canonicalIndex=0,valid=true;
    while(sourceIndex<source.length&&canonicalIndex<canonical.length){if(source[sourceIndex]===canonical[canonicalIndex]){sourceToCanonical[sourceIndex++]=canonicalIndex++;}
      else if(source[sourceIndex]==='ء'&&source[sourceIndex+1]==='ا'&&canonical[canonicalIndex]==='ا'){sourceToCanonical[sourceIndex++]=canonicalIndex;sourceToCanonical[sourceIndex++]=canonicalIndex++;}
      else{valid=false;break;}}
    if(!valid||sourceIndex!==source.length||canonicalIndex!==canonical.length){sourceAlignment.unresolvedVerses++;alignmentIssues.push({verseId,kind:'qurana_letter_difference',source,canonical});continue;}sourceAlignment.exactVerses++;
    for(const seg of segs){const range=ranges.get(seg.id),start=starts[sourceToCanonical[range.start]],end=ends[sourceToCanonical[range.end-1]];if(range.end>range.start&&start!==undefined&&end!==undefined)seg.evidence={verseId,text:verse.arabic.slice(start,end),start,end,sourceId:'tanzil'};}
  }
  for(const ref of references){const seg=quranaSegments.get(ref.quranaSegmentId);ref.evidence=seg?.evidence??null;
    if(ref.evidence){const words=morphology.verses.get(ref.verseId)||[],word=words.find(w=>w.evidence&&w.evidence.start<=ref.evidence.start&&w.evidence.end>=ref.evidence.end);ref.wordIndex=word?.index??null;
      const candidates=word?.segments.filter(s=>s.tag==='PRON'&&alignmentForm(s.arabic)===alignmentForm(seg.text))||[];
      if(candidates.length===1){ref.qacSegmentId=candidates[0].id;bySegment.set(ref.qacSegmentId,ref);if(quranaToQac.get(ref.quranaSegmentId)!==ref.qacSegmentId)sourceAlignment.legacyMappingDisagreements++;}
    }else ref.status='alignment_unresolved';
    const start=quranaSegments.get(ref.antecedent[0]),end=quranaSegments.get(ref.antecedent[1]);ref.antecedentVerseId=start?.verseId??null;const from=start?.evidence,to=end?.evidence;
    ref.antecedentEvidence=from&&to&&from.verseId===to.verseId&&from.start<=to.end?{verseId:from.verseId,text:corpusById.get(from.verseId).arabic.slice(from.start,to.end),start:from.start,end:to.end,sourceId:'tanzil'}:null;
  }
  return {concepts,references,bySegment,qacToQurana,quranaToQac,alignmentIssues,sourceAlignment};
}
