// Deployment references the same immutable corpus and meaning snapshot once.
// Rehydration reproduces the complete research document without changing its hash.
export function packSurahStudy(doc) {
  if (doc.transport) throw new Error('Sûre belgesi zaten paketlenmiş.');
  return {...doc, verses:[], propositions:[], relations:[], transport:{
    version:1,
    verseIds:doc.verses.map(v=>v.id),
    propositionIds:doc.propositions.map(p=>p.id),
    relationIds:doc.relations.map(r=>r.id),
  }};
}

export function hydrateSurahStudy(doc, corpus, meaning) {
  if (!doc.transport) return structuredClone(doc);
  if (doc.transport.version!==1) throw new Error('Sûre veri biçimi desteklenmiyor.');
  if (doc.metadata.arabicSourceHash!==meaning.metadata.arabicSourceHash ||
      doc.metadata.meaningSnapshotId!==meaning.metadata.snapshotId) {
    throw new Error('Anlam grafı sürümleri uyuşmadı. Sayfayı yenileyebilirsin.');
  }
  const {transport,...out}=structuredClone(doc);
  const labels=new Map(corpus.surahs.map(s=>[s.id,s.name]));
  const map=new Map(corpus.verses.map(v=>[v.id,{...v,labelTr:`${labels.get(v.surah)} ${v.ayah}`}])) ,
    props=new Map(meaning.propositions.map(p=>[p.id,p])),
    relations=new Map(meaning.relations.map(r=>[r.id,r]));
  function resolve(ids, source, kind) {
    if (!Array.isArray(ids)||new Set(ids).size!==ids.length) throw new Error(`Geçersiz sûre ${kind} başvuruları.`);
    return ids.map(id=>{if(!source.has(id))throw new Error(`Eksik sûre ${kind} kaydı: ${id}`);return structuredClone(source.get(id));});
  }
  out.verses=resolve(transport.verseIds,map,'ayet');
  out.propositions=resolve(transport.propositionIds,props,'önerme');
  out.relations=resolve(transport.relationIds,relations,'ilişki');
  return out;
}
