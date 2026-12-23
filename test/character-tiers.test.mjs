import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COURSES, STYLES } from '../dist/recommendations.js';
import { COURSE_TIERS, TIER_ORDER, TIER_SOURCES, TIER_VERIFIED_AT, getCourseTier } from '../dist/character-tiers.js';
const catalog=JSON.parse(fs.readFileSync(new URL('../dist/data/catalog.json',import.meta.url)));

test('各開催の衣装を当該開催の複数資料・noteで評価し、各意見の参照先を明示する',()=>{
  const december=COURSE_TIERS['2026-12-cm'];
  assert.equal(december.entries.length,10);
  assert.deepEqual([...new Set(december.entries.map(e=>e.tier))].sort(),TIER_ORDER.toSorted());
  for(const [id,board] of Object.entries(COURSE_TIERS)){
    assert.equal(getCourseTier(COURSES.find(c=>c.id===id)),board);
    assert.equal(new Set(board.entries.map(e=>e.characterId)).size,board.entries.length);
    assert.ok(board.sourceIds.some(key=>TIER_SOURCES[key].platform==='note'));
    for(const key of board.sourceIds){
      const source=TIER_SOURCES[key];
      assert.ok(source.contentAsOf>='2026-11-01'&&source.contentAsOf<=TIER_VERIFIED_AT);
      assert.equal(source.courseId,id);
      assert.ok(board.entries.some(entry=>entry.opinions.some(opinion=>opinion.source===key)));
    }
    for(const entry of board.entries){
      assert.ok(catalog.characters.find(c=>c.id===entry.characterId)?.image);
      assert.ok(entry.styles.every(style=>STYLES.includes(style)));
      assert.ok(entry.reason&&entry.caution&&entry.opinions.length);
      assert.ok(entry.opinions.every(opinion=>board.sourceIds.includes(opinion.source)));
      if(entry.opinions.length===1)assert.equal(entry.limitedEvidence,true);
    }
  }
});

test('11月の画面を終了し、東京2400mは12衣装を開催向けの資料で比較する',()=>{
  assert.ok(!COURSES.some(course=>course.id==='2026-11-loh'));
  assert.equal(COURSE_TIERS['2026-11-loh'],undefined);
  assert.equal(TIER_SOURCES.kyotoLab.url,'https://umamusumelabo.com/event/loh/loh-kyoto3000-202611');
  const jan=COURSE_TIERS['2027-01-cm'];
  assert.equal(jan.partial,undefined);assert.equal(jan.entries.length,12);
  assert.deepEqual(jan.entries.filter(e=>e.tier==='S').map(e=>e.characterId),[112901,107501,101703]);
  assert.ok(jan.sourceIds.filter(id=>TIER_SOURCES[id].contentAsOf>='2026-12-22').length>=2);
  assert.equal(getCourseTier(COURSES.find(c=>c.id==='2027-02-loh')),null,'比較資料が揃うまで船橋のTierは載せない');
  assert.equal(jan.entries.find(e=>e.characterId===107501).tier,'S');
  assert.equal(catalog.characters.find(c=>c.id===107501).title,'[白光のレガリア]');
  const top=COURSE_TIERS['2026-12-cm'].entries.filter(e=>e.tier==='S').map(e=>e.characterId);
  assert.deepEqual(top,[100903,107703,101703]);
  assert.ok(!top.includes(107501));
});

test('未発表または開催条件が変わった場合にはTierを流用しない',()=>{
  assert.equal(getCourseTier(undefined),null);
  for(const course of COURSES.filter(c=>!c.confirmed))assert.equal(getCourseTier(course),null);
  const known=COURSES.find(c=>c.id==='2026-12-cm');
  for(const patch of [{confirmed:false},{id:'2026-11-loh'},{distance:3200},{runners:12},{season:'秋'},{weather:'雨'},{going:'重'},{type:'LoH'}]){
    assert.equal(getCourseTier({...known,...patch}),null);
  }
});
