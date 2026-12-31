import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizeState, analyze, createIndex, resolvedEventChoice } from '../dist/engine.js';
import { applyMainDeck, changeMainConditions, preferredStyle } from '../dist/main-deck.js';
import { MAIN_DECK_GUIDE } from '../dist/main-deck-data.js';
import { RACE_DATA } from '../dist/race-data.js';
import { STYLES } from '../dist/recommendations.js';
import { skillMatchesRace } from '../dist/support-usage.js';
const catalog=JSON.parse(fs.readFileSync(new URL('../dist/data/catalog.json',import.meta.url)));
const update=JSON.parse(fs.readFileSync(new URL('../data/catalog-updates/2026-12-31.json',import.meta.url)));
const index=createIndex(catalog),skill=name=>catalog.skills.find(s=>s.name===name&&!s.inherited);
const deck=(style,patch={})=>applyMainDeck(normalizeState({courseId:'2027-01-cm',characterId:107601,style,...patch},catalog),catalog);
const golds=p=>p.mainDeck.reasons.flatMap(r=>r.gold);

test('12月に追加された4衣装・7サポートと既存3人の進化が、固有・目標レースまでそろっている',()=>{
  assert.equal(catalog.retrievedAt,'2026-12-31');
  for(const c of update.characters){
    const saved=index.characters.get(c.id);
    assert.equal(saved.name,c.title+c.characterName);assert.equal(saved.aptitude.length,10);
    assert.ok(RACE_DATA.goals[saved.characterId]?.length,saved.name);
    for(const id of [...saved.innate,...saved.awakening,...saved.unique,...saved.evolutions.map(e=>e.new)])assert.ok(index.skills.get(id).ownerIds.includes(saved.id),saved.name+id);
    assert.ok(saved.evolutions.every(e=>saved.awakening.includes(e.old)));
    assert.ok(catalog.skills.some(s=>s.inherited&&s.originalId===saved.unique[0]&&s.ownerIds.includes(saved.id)),'継承固有');
  }
  const shion=index.characters.get(111702);
  assert.equal(shion.name,'[レゾルート・スワン]ウインバリアシオン');
  assert.equal(index.skills.get(shion.unique[0]).name,'舞いて踊りて天翔けの夢');
  assert.deepEqual(shion.evolutions.map(e=>index.skills.get(e.new).name),['不滅の熾火','燎原に舞う白鳥']);
  for(const e of update.evolutionUpdates)assert.ok(index.characters.get(e.characterId).evolutions.some(x=>x.new===e.new&&x.old===e.old));
  for(const s of update.supports)assert.equal(index.supports.get(s.id).characterName,s.characterName);
});

test('芝直線○・芝コーナー○は芝の2開催だけで高優先度になり、ブライトのヒントで取得済みになる',()=>{
  for(const name of ['芝直線○','芝コーナー○']){
    const s=skill(name);
    assert.equal(skillMatchesRace(s,{surface:'芝',distance:2400},'追込'),true);assert.equal(skillMatchesRace(s,{surface:'ダート',distance:2400},'追込'),false);
    assert.equal(index.skills.get(s.upperId).name,name.replace('○','◎'));
    for(const courseId of ['2027-01-cm','2026-12-cm'])for(const style of STYLES){
      const without=normalizeState({courseId,characterId:111702,style,supports:[30312,30282,30304,30322,30289,30323]},catalog),before=analyze(without,catalog).rows.find(r=>r.name===name);
      assert.equal(before.priority,1);assert.equal(before.status,'factor');assert.equal(before.factorEligible,true);
      const after=analyze(normalizeState({...without,supports:[30312,30282,30304,30322,30330,30323]},catalog),catalog).rows.find(r=>r.name===name);
      assert.equal(after.status,'available');
    }
    assert.ok(!analyze(normalizeState({courseId:'2027-02-loh',characterId:111702,style:'追込'},catalog),catalog).rows.some(r=>r.name===name));
  }
});

test('1月の自動編成は攻略2件の編成例と一致し、同じカードの金を脚質に合わせて選ぶ',()=>{
  const expected={'逃げ':[30282,30298,30329,30322,30330,30323],'先行':[30282,30311,30329,30322,30330,30323],'差し':[30282,30317,30304,30322,30330,30323],'追込':[30282,30312,30304,30322,30330,30323]};
  for(const style of STYLES){
    const p=deck(style);assert.deepEqual(p.supports,expected[style],style);assert.equal(p.mainDeck.status,'reviewed');
    assert.equal(golds(p).includes('悠久走破'),['逃げ','先行'].includes(style));
    assert.equal(golds(p).includes('睥睨'),['差し','追込'].includes(style));
    assert.equal(new Set(analyze(p,catalog).rows.map(r=>r.name)).size,analyze(p,catalog).rows.length,'同じスキルを二重に出さない');
  }
  assert.ok(golds(deck('逃げ')).includes('勝負はここから！'));assert.ok(golds(deck('先行')).includes('怜悧清澄'));
  assert.deepEqual(deck('追込',{characterId:111702}).supports,expected['追込']);
  // 手動編成で択を選んでいない場合も同じ金を使う。
  for(const [style,name] of [['逃げ','勝負はここから！'],['先行','怜悧清澄'],['差し','怜悧清澄'],['追込','怜悧清澄']]){
    const state=normalizeState({courseId:'2027-01-cm',characterId:107601,style,supports:[null,null,30329,null,30330,30323]},catalog);
    const pick=id=>resolvedEventChoice(index.supports.get(id).events.find(e=>e.id===`evt_${id}_arrows3`),state,index,'main');
    assert.ok(pick(30329).skills.includes(skill(name).id),style);
    assert.ok(pick(30330).skills.includes(skill(['逃げ','先行'].includes(style)?'悠久走破':'睥睨').id),style);
  }
});

test('適性が並ぶキャラは、選択中の作戦を保ち、なければ進化スキルの作戦を初期設定する',()=>{
  const shion=index.characters.get(111702);
  assert.equal(preferredStyle(shion,'先行',catalog),'追込');assert.equal(preferredStyle(shion,'差し',catalog),'差し');
  const picked=changeMainConditions(normalizeState({},catalog),{characterId:111702},catalog,MAIN_DECK_GUIDE,{chooseStyle:true});
  assert.equal(picked.style,'追込');assert.ok(picked.supports.includes(30312));
  assert.equal(preferredStyle(null,'先行',catalog),'先行');
  for(const c of catalog.characters)assert.ok(STYLES.includes(preferredStyle(c,'先行',catalog)));
});
