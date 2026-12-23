import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COURSES } from '../dist/recommendations.js';
import { createIndex, normalizeState } from '../dist/engine.js';
import { lineagePlanKey } from '../dist/lineage-planner.js';
import { estimateMinimumStamina, STAMINA_CHECK_FRACTION, staminaCourseProfile } from '../dist/stamina.js';
import { planStaminaRecoveries } from '../dist/stamina-skills.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../dist/data/catalog.json', import.meta.url), 'utf8'));
const index = createIndex(catalog);
const courseOf = id => COURSES.find(c => c.id === id);
const [nakayama, tokyo, funabashi, pending] = ['2026-12-cm', '2027-01-cm', '2027-02-loh', '2027-03-cm'].map(courseOf);
const kyoto={confirmed:true,venue:'京都',surface:'芝',distance:3000,distanceType:'長距離',going:'ランダム'};
const flat = { confirmed: true, surface: '芝', distance: 1600, going: '良' };
const baseSettings = { speed: 1000, guts: 800, aptitude: 'A', midCost: 0 };

function recoveryPlan(patch) {
  const state = normalizeState({ courseId: '2026-12-cm', ...patch }, catalog);
  const course = COURSES.find(c => c.id === state.courseId);
  return planStaminaRecoveries(state, { course, index }, state.staminaSettings, lineagePlanKey(state));
}

test('平坦1600mの先行で、温存判定を満たす最初の整数スタミナを逆算する', () => {
  const pace = 20.4;
  const speedStatTerm = Math.sqrt(500 * 1000) * 0.002;
  const spurtSpeed = (pace * 0.975 + speedStatTerm + pace * 0.01) * 1.05 +
    speedStatTerm + 0.0001 * (450 * 800) ** 0.597;
  const cost = speed => 20 / speed * ((speed - pace + 12) / 12) ** 2;
  const opening = cost(pace * 0.978) * 1600 / 6;
  const halfMiddle = cost(pace * 0.991) * 1600 / 4;
  const final = cost(spurtSpeed) * (1 + 200 / Math.sqrt(600 * 800)) * 1600 / 3;
  const needed = opening + halfMiddle + 1.04 * (halfMiddle + final);
  const expected = Math.ceil((needed - 1600) / (0.8 * 0.89));
  assert.ok(expected < 1200);
  assert.equal(estimateMinimumStamina(flat, '先行', baseSettings).minimum, expected);
});

test('金・白・超長距離回復は実効量を比較し、◎は3000m以上でのみ計上する', () => {
  const estimate = patch => estimateMinimumStamina(kyoto, '先行', { gold: 2, ...patch });
  const baseline = estimate({}).minimum;
  const white = estimate({ white: 1 }).minimum;
  const ultra = estimate({ ultra: 'double' }).minimum;
  const gold = estimate({ gold: 3 }).minimum;
  assert.ok(baseline > white && white > ultra && ultra > gold);
  assert.equal(estimate({ ultra: 'circle' }).minimum, white);
  assert.equal(estimate({}).firstCheck, 1250);
  for (const course of [nakayama, tokyo]) {
    const result = estimateMinimumStamina(course, '先行', { ultra: 'double', going: '不良' });
    assert.equal(result.ultraAvailable, false);
    assert.equal(result.minimum, result.withoutRecovery);
    assert.equal(result.going, '良');
  }
  assert.equal(estimateMinimumStamina(pending, '先行'), null);
});

test('判定より後の回復は判定に遡って効かず、序盤の上限超過分も切り捨てる', () => {
  const baseline = estimateMinimumStamina(flat, '先行', baseSettings).minimum;
  const at = (fraction, percent) => estimateMinimumStamina(flat, '先行', baseSettings, [{ at: fraction, percent }]).minimum;
  assert.equal(at(0, 5.5), baseline);
  assert.ok(at(0.4, 5.5) < baseline);
  assert.equal(at(0.5, 5.5), baseline);
  assert.equal(at(0.85, 5.5), baseline);
  const cost = estimateMinimumStamina(kyoto, '先行', { gold: 2, rush: 6, spurtCost: 4 }).minimum;
  assert.ok(cost > estimateMinimumStamina(kyoto, '先行', { gold: 2 }).minimum);
});

test('嫁カフェは差しで本体5.5%、継承では1.5%。先行の計算からは外れる', () => {
  const own = recoveryPlan({ characterId: 102503, style: '差し' });
  assert.equal(own.rows.find(row => row.source === '本体固有').chosen.percent, 5.5);
  assert.deepEqual(own.events, [{ percent: 5.5, at: 1 / 6 }]);
  assert.equal(recoveryPlan({ characterId: 102503, style: '先行' }).events.length, 0);

  const key = '2026-12-cm:差し:101703';
  const borrowed = recoveryPlan({
    characterId: 101703, style: '差し',
    lineagePlans: { [key]: { nodes: [{ characterId: 102503 }, {}, { characterId: 101102 }] } },
  });
  assert.equal(borrowed.rows.find(row => row.source === '継承固有（親1）').chosen.percent, 1.5);
  assert.equal(borrowed.rows.find(row => row.source === '継承固有（祖父母）').chosen, undefined);
  assert.ok(borrowed.events.some(event => event.percent === 1.5 && event.at < STAMINA_CHECK_FRACTION));
});

test('下位・金・進化を同じ択にし、別の進化を選んでも重複計上しない', () => {
  const key = '2026-12-cm:先行:107703';
  const original = recoveryPlan({ characterId: 107703, style: '先行' });
  const group = original.rows.find(row => row.groupId === 203731);
  assert.deepEqual(new Set(group.options.map(option => option.id)), new Set([203731, 203732, 107703111]));
  const selected = recoveryPlan({
    characterId: 107703, style: '先行',
    staminaSkillPlans: { [key]: { choices: { 203731: 107703111 } } },
  });
  assert.equal(selected.rows.find(row => row.groupId === 203731).chosen.id, 107703111);
  assert.equal(selected.events.length, original.events.length);
});

test('50%の継承固有は早発扱いせず、距離限定の回復分岐をコースで切り替える', () => {
  const key = '2026-12-cm:先行:107703';
  const plan = recoveryPlan({
    characterId: 107703, style: '先行',
    staminaSkillPlans: { [key]: { inherited: [900761], early: [900761] } },
  });
  const inherited = plan.rows.find(row => row.groupId === 900761);
  assert.equal(inherited.chosen.percent, 3.5);
  assert.ok(inherited.at >= 0.5);
  assert.equal(inherited.chosen.earlyAt, null);
  const tidebreaker = course => {
    const state=normalizeState({courseId:'2026-12-cm',characterId:108902,style:'先行'},catalog);
    return planStaminaRecoveries(state,{course,index},state.staminaSettings,lineagePlanKey(state)).rows.find(row=>row.groupId===110891);
  };
  assert.equal(tidebreaker(kyoto).chosen.percent, 5.5);
  assert.equal(tidebreaker(nakayama), undefined);
});

test('船橋ダート2400mはコース形状を使い、ランダムのバ場は選んだ状態で試算する', () => {
  const profile = staminaCourseProfile(funabashi);
  assert.deepEqual(profile.stats, ['stamina']);
  assert.deepEqual(profile.slopes, []);
  assert.ok(profile.corners.every(([from, to]) => from < to && to <= funabashi.distance));
  assert.ok(!profile.corners.some(([from, to]) => from <= 1600 && 1600 < to), '終盤開始の1600mは直線');
  const good = estimateMinimumStamina(funabashi, '差し', { going: '良' });
  const heavy = estimateMinimumStamina(funabashi, '差し', { going: '不良' });
  assert.equal(good.fixedGoing, false);
  assert.equal(good.hasCourseProfile, true);
  assert.ok(good.minimum < heavy.minimum);
});
