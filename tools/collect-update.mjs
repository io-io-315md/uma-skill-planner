// 更新に使う生データをまとめて research/ へ保存する（GitHub Actionsの「Collect game data」用）。
// 公開済みカタログより新しい衣装・サポカは、画像とイベント選択肢のページも取得する。
import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),research=path.join(root,'research');
const base='https://gametora.com/data/umamusume/';
const get=async(url,binary=false)=>{
  const response=await fetch(url,{signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error(`${response.status}: ${url}`);
  return binary?Buffer.from(await response.arrayBuffer()):response.text();
};
await fs.mkdir(path.join(research,'events'),{recursive:true});
await fs.mkdir(path.join(research,'art'),{recursive:true});
const manifestText=await get('https://gametora.com/data/manifests/umamusume.json'),manifest=JSON.parse(manifestText);
await fs.writeFile(path.join(research,'gametora-manifest.json'),manifestText);
await fs.writeFile(path.join(research,'race-manifest.json'),manifestText);
const save=async(key,name)=>{
  if(!/^[a-f0-9]{8}$/.test(manifest[key]??''))throw Error('マニフェストに '+key+' がありません');
  await fs.writeFile(path.join(research,name+'.json'),await get(`${base}${key}.${manifest[key]}.json`));
};
for(const key of ['skills','character-cards','support-cards'])await save(key,'gametora-'+key);
for(const key of ['races','ura-races','ura-objectives','race-fans'])await save(key,'race-'+key);
await save('db-files/succession_relation','relation-relation');
await save('db-files/succession_relation_member','relation-member');
await fs.writeFile(path.join(research,'relation-hashes.json'),JSON.stringify(Object.fromEntries(['db-files/succession_relation','db-files/succession_relation_member'].map(k=>[k,manifest[k]]))));
// コース形状（必要スタミナの試算に使う）。キー名が変わっても更新全体は止めない。
for(const key of Object.keys(manifest).filter(k=>/racetrack|course/i.test(k)))try{await save(key,'track-'+key.replace(/\W+/g,'-'));}catch(error){console.log('skip',key,error.message);}
for(const key of ['skills','events'])await fs.writeFile(path.join(research,key+'.json'),await get(`https://raw.githubusercontent.com/Tsuyuchan-jp/umamusume-data/main/data/${key}.json`));

const read=async name=>JSON.parse(await fs.readFile(path.join(research,name),'utf8'));
const catalog=JSON.parse(await fs.readFile(path.join(root,'dist/data/catalog.json'),'utf8'));
const known={characters:new Set(catalog.characters.map(c=>c.id)),supports:new Set(catalog.supports.map(c=>c.id))};
const today=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const characters=(await read('gametora-character-cards.json')).filter(c=>c.release&&c.release<=today&&!known.characters.has(c.card_id));
const supports=(await read('gametora-support-cards.json')).filter(c=>c.release&&c.release<=today&&!known.supports.has(c.support_id));
const failures=[];
for(const c of characters)try{
  await fs.writeFile(path.join(research,'art',`characters-${c.card_id}.png`),await get(`https://uma-cdn.pure-db.com/img/trained_charas/trained_${c.char_id}_${String(c.costume).padStart(6,'0')}_01.png`,true));
}catch(error){failures.push(`${c.card_id}: ${error.message}`);}
for(const c of supports){
  try{await fs.writeFile(path.join(research,'art',`supports-${c.support_id}.png`),await get(`https://media.gametora.com/umamusume/supports/full/small/${c.support_id}.png`,true));}catch(error){failures.push(`${c.support_id}: ${error.message}`);}
  try{
    const match=(await get(`https://gametora.com/ja/umamusume/supports/${c.url_name}`)).match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
    if(!match)throw Error('イベント情報なし');
    const page=JSON.parse(match[1]).props.pageProps;
    await fs.writeFile(path.join(research,'events',c.support_id+'.json'),JSON.stringify({itemData:page.itemData,eventData:page.eventData}));
  }catch(error){failures.push(`${c.support_id} events: ${error.message}`);}
}
await fs.writeFile(path.join(research,'collect-summary.json'),JSON.stringify({date:today,characters:characters.map(c=>[c.card_id,c.title_jp+c.name_jp,c.release]),supports:supports.map(c=>[c.support_id,c.title_ja+c.name_jp,c.release]),failures},null,2));
console.log(`新衣装${characters.length}件・新サポカ${supports.length}件・取得失敗${failures.length}件`);
