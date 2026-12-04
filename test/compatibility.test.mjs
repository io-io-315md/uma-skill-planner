import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRelationIndex, relationPoints, compatibilityBreakdown, compatibilityMark } from '../dist/compatibility.js';

const data=JSON.parse(fs.readFileSync(new URL('../dist/data/relations.json',import.meta.url)));
const catalog=JSON.parse(fs.readFileSync(new URL('../dist/data/catalog.json',import.meta.url)));
const index=createRelationIndex(data);
const id=name=>catalog.characters.find(c=>c.characterName===name).characterId;

test('相性データは全キャラを含む',()=>{
  for(const c of catalog.characters)assert.ok(index.members.has(c.characterId),c.name);
});

test('2人の相性はU-toolsの公開値と一致する',()=>{
  const cafe=id('マンハッタンカフェ');
  const expected={ステイゴールド:20,スペシャルウィーク:25,ナリタトップロード:17,メジロブライト:27,ナイスネイチャ:24,サクラローレル:30,サトノダイヤモンド:27,ナリタブライアン:24};
  for(const [name,value] of Object.entries(expected))assert.equal(relationPoints(index,cafe,id(name)),value,name);
  assert.equal(relationPoints(index,id('ステイゴールド'),id('スペシャルウィーク')),29);
  assert.equal(relationPoints(index,id('ナリタトップロード'),id('ビワハヤヒデ')),39);
  assert.equal(relationPoints(index,id('スペシャルウィーク'),id('ナリタブライアン')),37);
});

test('3人の相性は2人の値を超えない',()=>{
  const [a,b,c]=['マンハッタンカフェ','ステイゴールド','メジロブライト'].map(id);
  const triple=relationPoints(index,a,b,c);
  assert.ok(triple<=relationPoints(index,a,b)&&triple<=relationPoints(index,a,c));
});

test('7項目＋共通GⅠ＋アビリティで合計する',()=>{
  const nodes=['ステイゴールド','ナリタトップロード','メジロブライト','ナイスネイチャ','スペシャルウィーク','ナリタブライアン'].map(id);
  const g1={total:324,pairs:[]};
  const result=compatibilityBreakdown(index,id('マンハッタンカフェ'),nodes,g1,{ability:true,target:500});
  assert.equal(result.available,true);
  assert.equal(result.items.length,7);
  assert.equal(result.items[0].value,20);
  assert.equal(result.items[1].value,17);
  assert.equal(result.items[2].value,19);
  assert.equal(result.base,result.items.reduce((n,i)=>n+i.value,0));
  assert.equal(result.ability,60);
  assert.equal(result.total,result.base+324+60);
  assert.equal(result.shortfall,Math.max(0,500-result.total));
  const off=compatibilityBreakdown(index,id('マンハッタンカフェ'),nodes,g1,{ability:false,target:500});
  assert.equal(off.total,result.total-60);
});

test('未選択の枠はアビリティを加算せず、相性計算不可として扱う',()=>{
  const result=compatibilityBreakdown(index,id('マンハッタンカフェ'),[id('ステイゴールド'),null,null,null,null,null],null,{ability:true});
  assert.equal(result.available,false);
  assert.equal(result.ability,10);
});

test('相性の記号',()=>{
  assert.equal(compatibilityMark(50),'△');assert.equal(compatibilityMark(51),'○');
  assert.equal(compatibilityMark(150),'○');assert.equal(compatibilityMark(151),'◎');
});
