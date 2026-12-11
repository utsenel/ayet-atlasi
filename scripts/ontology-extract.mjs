import {createHash} from 'node:crypto';

export const sha256=text=>createHash('sha256').update(text,'utf8').digest('hex');
export const normalizeArabic=text=>String(text).normalize('NFKC').replace(/[\p{M}\u0640\u06E5\u06E6\u06DD\u06DE\u06E9]/gu,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ءا/g,'ا').replace(/\s+/g,' ').trim();

// Search normalization is derived only. Every evidence span points back into the
// untouched original Arabic string using JavaScript/UTF-16 string offsets.
export function arabicView(verse){
  const offset=verse.arabicBismillahIncluded&&verse.arabicBismillahPrefix&&verse.arabic.startsWith(verse.arabicBismillahPrefix)?verse.arabicBismillahPrefix.length:0;
  const original=verse.arabic;let text='';const starts=[],ends=[];
  for(let i=offset;i<original.length;){const cp=original.codePointAt(i),c=String.fromCodePoint(cp),size=c.length;let normalized=c.normalize('NFKC').replace(/[\p{M}\u0640\u06E5\u06E6\u06DD\u06DE\u06E9]/gu,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي');
    if(!normalized){if(ends.length)ends[ends.length-1]=i+size;i+=size;continue;}
    if(/\s/u.test(normalized)){if(text.endsWith(' ')){ends[ends.length-1]=i+size;i+=size;continue;}normalized=' ';}
    for(const n of normalized){if(n==='ا'&&text.endsWith('ء')){text=text.slice(0,-1)+'ا';ends[ends.length-1]=i+size;}else{text+=n;starts.push(i);ends.push(i+size);}}
    i+=size;
  }
  return {text,starts,ends,offset,original};
}

export function evidenceFor(view,start,length){
  const from=view.starts[start],to=view.ends[start+length-1];
  if(from===undefined||to===undefined)throw new Error('Unmappable Arabic evidence span');
  return {text:view.original.slice(from,to),start:from,end:to,sourceId:'tanzil',offsetUnit:'utf16',language:'ar'};
}

export function findArabic(view,pattern){
  const q=normalizeArabic(pattern);if(!q)return null;
  let start=view.text.indexOf(q);while(start>=0){
    const before=view.text[start-1]||'',after=view.text[start+q.length]||'';
    // A conjunction/preposition attached to the first token is retained in the
    // original evidence but may stand immediately before a supplied phrase.
    const leftOk=!before||before===' '||((before==='و'||before==='ف')&&(start<2||view.text[start-2]===' '));
    if(leftOk&&(!after||after===' '))return {index:start,length:q.length,evidence:evidenceFor(view,start,q.length)};
    start=view.text.indexOf(q,start+1);
  }return null;
}

export function lexicalMentions(verse,view,concepts){
  const result=[];
  for(const concept of concepts){if(!concept.lexicalForms?.length)continue;let first=null;
    for(const phrase of concept.lexicalForms){const hit=findArabic(view,phrase);if(hit&&(!first||hit.index<first.index))first=hit;}
    if(first)result.push({id:`mention-${verse.id.replace(':','-')}-${concept.id}`,verseId:verse.id,conceptId:concept.id,evidence:first.evidence,status:'lexical_candidate',method:'arabic_form_dictionary_v1',scopeNoteTr:'Arapça ifade tespiti; bu ayetin anlamına ilişkin doğrulanmış bir önerme değildir.'});
  }return result;
}

export function defaultContext(view){
  return {speakerId:null,addresseeId:null,scope:'verse_bound',narrativeId:null,contextVerseIds:[],quotationPresent:/(?:^| )[وف]?(?:قل|قال|قالت|قالوا|قلت|قلنا|قيل|يقول|يقولون)(?: |$)/u.test(view.text),conditionalPresent:/(?:^| )[وف]?(?:اذا|لو|لئن)(?: |$)/u.test(view.text)||view.original.includes('إِنْ'),resolution:'unresolved_unless_explicit'};
}

export function makeClaim({verse,view,record,status,method}){
  const hit=findArabic(view,record.patternAr);
  if(!hit)return null;
  if(record.originalPatternAr&&!hit.evidence.text.includes(record.originalPatternAr))return null;
  const polarity=record.polarity||'positive',modality=record.modality||'assertion';
  const context={...defaultContext(view),...(record.context||{})};
  if(modality.startsWith('conditional'))context.conditionalPresent=true;
  const stable=[verse.id,record.subjectId||'',record.predicateId,record.objectId||'',polarity,modality,normalizeArabic(record.patternAr)].join('|');
  return {id:`claim-${verse.id.replace(':','-')}-${sha256(stable).slice(0,12)}`,verseId:verse.id,subjectId:record.subjectId??null,predicateId:record.predicateId,objectId:record.objectId??null,polarity,modality,context,evidence:hit.evidence,status,method,labelTr:record.labelTr,scopeNoteTr:record.scopeNoteTr||'Bu kayıt ayetteki seçili bir ifadeyi modeller; ayetin bütün anlamını kapsamaz ve ilmî hakem onayı taşımaz.',...(record.ruleId?{ruleId:record.ruleId}:{})};
}

export function deriveRelations(claims,version,bridges=[]){
  const allowed=new Set(['worships','seeks_help_through','commands','forbids','establishes','gives','avoids','performs','prohibits_action','requires','instructs','observes','is_characterized_as','bears','accompanies','revealed_during','takes_refuge_in','enjoins','trusts','asks_for','teaches','has_purpose','protects','reflects_on','is_recompensed_by','has_origin','redeems','recites','creates','sends_down','has_attribute','loves','guides','supports','knows','professes_uniqueness','feeds','seeks_protection_from','receives','is_allocated_to','has_component']);
  const groups=new Map();
  for(const c of claims){if(!allowed.has(c.predicateId)||!c.objectId)continue;const key=[c.predicateId,c.objectId,c.polarity,c.modality].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(c);}
  const output=new Map();
  for(const [key,list] of groups){list.sort((a,b)=>numericVerse(a.verseId,b.verseId)||a.id.localeCompare(b.id));
    for(let i=0;i<list.length;i++){for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j];if(a.verseId===b.verseId)continue;
      // Opposite polarity/modalities are never collapsed. Different agents or
      // unknown agents are explicitly comparative, never equivalence claims.
      const genericRoles=new Set(['recipient','people','human','believers','praying_people','human_worshippers','unmixed_believers']);
      const sameNarrative=a.context?.narrativeId&&a.context.narrativeId===b.context?.narrativeId;
      const sameContext=['scope','speakerId','addresseeId'].every(field=>(a.context?.[field]??null)===(b.context?.[field]??null));
      const compatible=a.subjectId&&a.subjectId===b.subjectId&&!genericRoles.has(a.subjectId)&&(sameNarrative||(sameContext&&!a.context?.quotationPresent&&!b.context?.quotationPresent&&!a.context?.conditionalPresent&&!b.context?.conditionalPresent));
      const type=compatible?'semantic_parallel':'contextual_comparison';
      const pair=[a.verseId,b.verseId].sort(numericVerse),id=`ontology-link-${sha256(pair.join('|')+'|'+key).slice(0,16)}`;
      if(output.has(id))continue;
      const concepts=[a.subjectId,a.objectId,b.subjectId,b.objectId].filter(Boolean);
      output.set(id,{id,from:pair[0],to:pair[1],type,claimIds:[a.id,b.id],conceptIds:[...new Set(concepts)],reasonTr:sameNarrative?'Aynı kıssa olayı içinde aynı eylem ve nesne modellenmiş. Her anlatımın ek ayrıntıları kendi bağlamında korunur.':compatible?'Aynı özne, yüklem ve hedef, aynı kutupluluk ve kipte modellenmiş. Ayetlerin bağlam ve kapsamı ayrıca karşılaştırılır.':'Aynı yüklem ve hedef, farklı veya çözülmemiş kişi/alıntı bağlamlarında geçiyor; bu bir karşılaştırma önerisidir.',status:'derived_candidate',derivation:{method:sameNarrative?'shared_narrative_event_roles':'compatible_arabic_claim_roles',version},scopeNoteTr:'Önerme benzerliği, ayetlerin eşanlamlı veya aynı hükme sahip olduğu anlamına gelmez.'});
    }}
  }
  // Bridges are explicit editorial semantic questions with two independently
  // anchored claims. They may compare differing modalities; they never assert
  // equivalence or transfer a legal/interpretive conclusion between verses.
  for(const bridge of bridges){
    const resolve=selector=>claims.find(c=>c.verseId===selector.verseId&&c.predicateId===selector.predicateId&&(selector.objectId===undefined||c.objectId===selector.objectId)&&c.status==='editorial_draft');
    const a=resolve(bridge.from),b=resolve(bridge.to);
    if(!a||!b)throw new Error(`Unresolved semantic bridge ${bridge.id}`);
    const pair=[a.verseId,b.verseId].sort(numericVerse),id=`ontology-bridge-${bridge.id}`;
    output.set(id,{id,from:pair[0],to:pair[1],type:'contextual_comparison',claimIds:[a.id,b.id],conceptIds:[...new Set([a.subjectId,a.objectId,b.subjectId,b.objectId].filter(Boolean))],reasonTr:bridge.reasonTr,status:'derived_candidate',derivation:{method:'editorial_claim_bridge',version,questionTr:bridge.questionTr},scopeNoteTr:'Bu bağlantı iki Arapça anlam taslağı arasında inceleme önerisidir; ayetler arasında otomatik yorum veya hüküm aktarmaz.'});
  }
  return [...output.values()].sort((a,b)=>numericVerse(a.from,b.from)||numericVerse(a.to,b.to)||a.id.localeCompare(b.id));
}
export function numericVerse(a,b){const aa=a.split(':').map(Number),bb=b.split(':').map(Number);return aa[0]-bb[0]||aa[1]-bb[1];}
