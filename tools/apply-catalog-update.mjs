// research/ の生データがない環境で、確認済みの追加分だけを公開カタログへ取り込む。
// data/catalog-updates/YYYY-MM-DD.json を日付順に適用する。何度実行しても結果は同じ。
import fs from 'node:fs';
import {parseSkillTargets} from '../dist/support-usage.js';

const root=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8'));
const catalog=read('dist/data/catalog.json'),overrides=read('data/support-event-overrides.json');
const upsert=(list,item)=>{const i=list.findIndex(x=>x.id===item.id);if(i<0)list.push(item);else list[i]=item;};
const files=fs.readdirSync(new URL('data/catalog-updates/',root)).filter(f=>/^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();

for(const file of files){
  const update=read('data/catalog-updates/'+file),base=update.source;
  for(const s of update.skills){
    upsert(catalog.skills,{id:s.id,name:s.name,rarity:s.rarity,lowerId:s.lowerId??null,upperId:s.upperId??null,cost:s.cost,ownerIds:s.ownerIds,versions:s.versions,description:s.description,targets:parseSkillTargets(s.description)});
    if(s.inheritedId)upsert(catalog.skills,{id:s.inheritedId,name:s.name,rarity:1,inherited:true,originalId:s.id,ownerIds:s.ownerIds});
  }
  const skills=new Map(catalog.skills.map(s=>[s.id,s]));
  const need=(id,label)=>{if(!skills.has(id))throw new Error(`${file}: ${label} のスキル ${id} がカタログにありません`);return skills.get(id);};
  for(const c of update.characters){
    upsert(catalog.characters,{id:c.id,characterId:c.characterId,name:c.title+c.characterName,characterName:c.characterName,title:c.title,
      aptitude:c.aptitude,innate:c.innate,awakening:c.awakening,eventSkills:c.eventSkills,unique:c.unique,evolutions:c.evolutions,
      source:`${base}/characters/${c.urlName}`,raceDressId:c.costume,image:`assets/characters/${c.id}.png`,
      imageSource:`https://uma-cdn.pure-db.com/img/trained_charas/trained_${c.characterId}_${String(c.costume).padStart(6,'0')}_01.png`});
    // 所有者は既存の生成規則と同じく、初期・覚醒・固有・進化に限る（イベントは含めない）。
    for(const id of [...c.innate,...c.awakening,...c.unique,...c.evolutions.map(e=>e.new)]){const s=need(id,c.characterName);if(!s.ownerIds.includes(c.id))s.ownerIds.push(c.id);}
    for(const id of c.eventSkills)need(id,c.characterName);
  }
  for(const e of update.evolutionUpdates){
    const c=catalog.characters.find(c=>c.id===e.characterId);if(!c)throw new Error('育成キャラなし: '+e.characterId);
    need(e.new,c.characterName);need(e.old,c.characterName);
    if(!c.evolutions.some(x=>x.new===e.new&&x.old===e.old))c.evolutions.push({new:e.new,old:e.old});
  }
  for(const s of update.supports){
    const events=overrides.cards.find(c=>c.id===s.id)?.events??[];
    const flat=events.map(e=>({id:e.id,label:e.label,selection:e.selection,skills:(e.skills??[]).map(x=>x.skillId),choices:(e.choices??[]).map(c=>({id:c.id,label:c.label,skills:c.skills.map(x=>x.skillId)})),defaultChoiceId:e.defaultChoiceId??null}));
    const known=new Set(flat.flatMap(e=>[...e.skills,...e.choices.flatMap(c=>c.skills)]));
    for(const id of [...s.hintSkills,...s.eventSkills,...known])need(id,s.characterName);
    upsert(catalog.supports,{id:s.id,characterId:s.characterId,name:s.title+s.characterName,title:s.title,characterName:s.characterName,rarity:s.rarity,type:s.type,releaseDate:s.releaseDate,
      hintSkills:s.hintSkills,eventSkills:s.eventSkills.filter(id=>!known.has(id)),events:flat,source:`${base}/supports/${s.urlName}`,image:`assets/supports/${s.id}.png`,imageSource:`https://media.gametora.com/umamusume/supports/full/small/${s.id}.png`});
  }
  if(update.verifiedAt>=catalog.retrievedAt){catalog.retrievedAt=update.verifiedAt;catalog.supportUsageVerifiedAt=update.verifiedAt;}
}
catalog.supports.sort((a,b)=>a.id-b.id);
catalog.sources.eventUpdates=overrides.cards.map(({id,source,verifiedAt})=>({id,source,verifiedAt}));
fs.writeFileSync(new URL('dist/data/catalog.json',root),JSON.stringify(catalog));
console.log(`Catalog: ${catalog.characters.length} characters, ${catalog.supports.length} supports, ${catalog.skills.length} skills (${files.join(', ')}).`);
