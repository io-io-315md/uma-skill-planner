// GameTora公開のゲームDB（succession_relation / succession_relation_member）から相性グループを生成する。
// 取得: node tools/build-relation-data.mjs --download （GitHub Actionsの「相性データ更新」でも実行）
import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const KEYS={relation:'db-files/succession_relation',member:'db-files/succession_relation_member'};
const research=path.join(root,'research');
const file=name=>path.join(research,`relation-${name}.json`);

if(process.argv.includes('--download')){
  await fs.mkdir(research,{recursive:true});
  const manifest=await(await fetch('https://gametora.com/data/manifests/umamusume.json')).json();
  const hashes={};
  for(const [name,key] of Object.entries(KEYS)){
    if(!manifest[key])throw Error('マニフェストに '+key+' がありません');
    hashes[key]=manifest[key];
    const response=await fetch(`https://gametora.com/data/umamusume/${key}.${manifest[key]}.json`);
    if(!response.ok)throw Error(`${key}: ${response.status}`);
    await fs.writeFile(file(name),await response.text());
  }
  await fs.writeFile(file('hashes'),JSON.stringify(hashes));
}

const read=async name=>JSON.parse(await fs.readFile(file(name),'utf8'));
const [relations,members,hashes]=await Promise.all(['relation','member','hashes'].map(read));
const catalog=JSON.parse(await fs.readFile(path.join(root,'dist/data/catalog.json'),'utf8'));

const points={};
for(const r of relations){
  if(!Number.isInteger(r.relation_type)||!Number.isInteger(r.relation_point))throw Error('相性グループの形式が不正: '+JSON.stringify(r));
  points[r.relation_type]=r.relation_point;
}
const byCharacter={};
for(const m of members){
  if(!(m.relation_type in points))throw Error('ポイント未定義の相性グループ: '+m.relation_type);
  (byCharacter[m.chara_id]??=[]).push(m.relation_type);
}
for(const list of Object.values(byCharacter))list.sort((a,b)=>a-b);
const missing=[...new Set(catalog.characters.map(c=>c.characterId))].filter(id=>!byCharacter[id]);
if(missing.length)throw Error('相性グループのないキャラ: '+missing.join(','));

const today=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const data={
  verifiedAt:today,schemaVersion:1,
  sources:{manifest:'https://gametora.com/data/manifests/umamusume.json',hashes},
  points,members:byCharacter
};
const target=path.join(root,'dist/data/relations.json');
let previous=null;try{previous=JSON.parse(await fs.readFile(target,'utf8'));}catch{}
// 内容が同じなら確認日だけで差分を作らない。
if(previous&&JSON.stringify({...previous,verifiedAt:0})===JSON.stringify({...data,verifiedAt:0})){
  console.log('相性データに変更なし');
}else{
  await fs.writeFile(target,JSON.stringify(data)+'\n');
  console.log(`相性データを更新: グループ${Object.keys(points).length}件・キャラ${Object.keys(byCharacter).length}人`);
}
