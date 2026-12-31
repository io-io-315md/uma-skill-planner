import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizeState, analyze } from '../dist/engine.js';
import { applyMainDeck } from '../dist/main-deck.js';
import { RACE_DATA } from '../dist/race-data.js';
import { needsFactor } from '../dist/factor-planner.js';
import { COURSES, RECOMMENDATIONS } from '../dist/recommendations.js';
const catalog=JSON.parse(fs.readFileSync(new URL('../dist/data/catalog.json',import.meta.url)));

test('デアタクの固有・金スキルと排他的な中距離／マイル進化を取り込む',()=>{
  const character=catalog.characters.find(c=>c.id===107501);
  assert.equal(character.title,'[白光のレガリア]');
  assert.deepEqual(character.unique,[100751]);
  assert.deepEqual(character.evolutions.filter(e=>e.old===203591).map(e=>e.new).sort(),[107501211,107501221]);
  assert.equal(catalog.skills.find(s=>s.id===107501211).name,'雪中の松柏');
  assert.ok(RACE_DATA.goals[character.characterId]?.length);
  assert.ok(catalog.characters.find(c=>c.id===101703).evolutions.length>=2,'既存衣装の進化を更新時に欠落させない');
});

test('1月のデアタクは12月末の編成例を使い、自前進化で補える加速を不足因子にしない',()=>{
  const state=applyMainDeck(normalizeState({courseId:'2027-01-cm',characterId:107501,style:'差し'},catalog),catalog);
  const analysis=analyze(state,catalog),row=name=>analysis.rows.find(r=>r.name===name);
  assert.deepEqual(state.supports,[30282,30317,30304,30322,30330,30323]);
  assert.ok(state.supports.every(id=>catalog.supports.find(s=>s.id===id).characterId!==1075));
  assert.equal(row('会心の一歩').status,'native-acceleration');
  assert.equal(needsFactor(row('会心の一歩')),false);
  for(const name of ['連綿','静寂を裂いて','芝直線○','芝コーナー○'])assert.equal(row(name).status,'available',name);
  // ノーリーズンへ手動で入れ替えた場合も、所持スキルの取得経路を判定する。
  const manual=analyze(normalizeState({...state,supports:[30282,30317,30324,30322,30330,30323]},catalog),catalog);
  for(const name of ['真っ直ぐな走り','狼煙を上げて'])assert.equal(manual.rows.find(r=>r.name===name).status,'available',name);
  assert.ok(row('黄金を訪ねて'));
});

test('終了した11月の保存を最初の開催へ補正し、履歴とチェックを保持する',()=>{
  const state=normalizeState({courseId:'2026-11-loh',characterId:107501,prepared:['レースの真髄・体'],plans:[{label:'11月の記録',state:{courseId:'2026-11-loh'}}]},catalog);
  assert.equal(state.courseId,'2027-01-cm');
  assert.deepEqual(state.prepared,['レースの真髄・体']);
  assert.equal(state.plans[0].state.courseId,'2026-11-loh');
  assert.ok(!COURSES.some(c=>c.id==='2026-11-loh'));
  assert.ok(RECOMMENDATIONS.every(r=>r.courses.every(id=>COURSES.some(c=>c.id===id))));
  assert.equal(analyze({...state,courseId:'2026-12-cm'},catalog).rows.some(r=>r.status==='native-acceleration'),false,'中距離進化を長距離の加速に流用しない');
});
