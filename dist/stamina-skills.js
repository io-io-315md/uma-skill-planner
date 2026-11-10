import { RECOVERY_SKILLS, INHERITED_RECOVERY_IDS } from './data/stamina-recoveries.js';
import { GOINGS, MOODS, STAMINA_CHECK_FRACTION, staminaCourseProfile } from './stamina.js';

const DISTANCE_TYPES = ['短距離', 'マイル', '中距離', '長距離'];
const STYLES = ['逃げ', '先行', '差し', '追込'];
const TRACK_IDS = { 札幌: 10001, 函館: 10002, 新潟: 10003, 福島: 10004, 中山: 10005,
  東京: 10006, 中京: 10007, 京都: 10008, 阪神: 10009, 小倉: 10010 };
const PHASES = [0, 1 / 6, 2 / 3, 5 / 6, 1];
const SPURT = PHASES[2];
const PHASE_KEYS = new Set(['phase', 'phase_random', 'phase_firsthalf', 'phase_firsthalf_random', 'phase_laterhalf_random']);
const LAYOUT_KEYS = new Set(['corner', 'is_finalcorner', 'is_last_straight', 'all_corner_random', 'straight_random', 'slope']);
const NEEDS_CONFIRMATION = /^(is_used_skill_id|activate_count_|is_activate_other_skill_detail|hp_per|is_badstart)/;
const TERM = /^(\w+)(==|!=|>=|<=|>|<)(-?\d+(?:\.\d+)?)$/;
const COMPARE = {
  '==': (a, b) => a === b, '!=': (a, b) => a !== b, '>=': (a, b) => a >= b,
  '<=': (a, b) => a <= b, '>': (a, b) => a > b, '<': (a, b) => a < b,
};
const INHERITED_IDS = [...new Set(Object.values(INHERITED_RECOVERY_IDS))];
const before = fraction => fraction - 0.00001;

export function normalizeStaminaSkillPlans(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const ids = values => Array.isArray(values) ? [...new Set(values.filter(id => Object.hasOwn(RECOVERY_SKILLS, id) && Number.isInteger(id)))].slice(0, 40) : [];
  return Object.fromEntries(Object.entries(raw).filter(([key, plan]) => key.length < 100 && plan && typeof plan === 'object').slice(-60)
    .map(([key, plan]) => [key, {
      choices: Object.fromEntries(Object.entries(plan.choices ?? {}).filter(([group, id]) =>
        /^\d+$/.test(group) && (id === 0 || Number.isInteger(id) && Object.hasOwn(RECOVERY_SKILLS, id))).slice(0, 40)),
      early: ids(plan.early),
      inherited: ids(plan.inherited).filter(id => INHERITED_IDS.includes(id)),
    }]));
}

function branches(raw) {
  return (raw || '').split('@').map(branch => branch.split('&').filter(Boolean).map(term => {
    const match = TERM.exec(term);
    return match ? [match[1], match[2], Number(match[3])] : [term];
  }));
}

function compatible(terms, values) {
  return terms.every(([key, op, value]) => !Object.hasOwn(values, key) ||
    Number.isFinite(values[key]) && COMPARE[op]?.(values[key], value));
}

function flatParts(sections, distance) {
  const starts = [0, ...sections.map(([, end]) => end)];
  return starts.map((start, i) => [start, sections[i]?.[0] ?? distance]).filter(([start, end]) => start < end);
}

function matchingLayout(key, op, value, profile, distance) {
  if (key === 'slope') {
    const slopes = profile.slopes.filter(([, , grade]) => COMPARE[op](grade > 0 ? 1 : 2, value));
    return COMPARE[op](0, value) ? [...slopes, ...flatParts(profile.slopes, distance)] : slopes;
  }
  const { corners } = profile;
  if (key === 'all_corner_random') return corners;
  const straights = flatParts(corners, distance);
  if (key === 'straight_random') return straights;
  if (key === 'is_finalcorner') return [[corners.at(-1)[0], distance]];
  if (key === 'is_last_straight') return [straights.at(-1)];
  const matches = corners.filter(([, , number]) => COMPARE[op](number, value));
  return COMPARE[op](0, value) ? [...matches, ...straights] : matches;
}

function timing(terms, values, prerequisite, profile) {
  let from = 0, to = 1, variable = false, timed = false, dependent = false;
  let segments = [[0, 1]];
  for (const [key, op, value] of terms) {
    if (Object.hasOwn(values, key)) continue;
    if (PHASE_KEYS.has(key)) {
      const phases = [0, 1, 2, 3].filter(phase => COMPARE[op](phase, value));
      if (!phases.length) return null;
      const start = PHASES[phases[0]], end = PHASES[phases.at(-1) + 1];
      const half = (start + end) / 2;
      from = Math.max(from, key.includes('laterhalf') ? half : start);
      to = Math.min(to, before(key.includes('firsthalf') ? half : end));
      variable ||= key.endsWith('_random');
      timed = true;
    } else if (['distance_rate', 'distance_rate_after_random', 'remain_distance'].includes(key)) {
      const left = key === 'remain_distance' ? 1 - value / values.course_distance : value / 100;
      const direction = key === 'remain_distance' ? -1 : 1;
      if (op === '==' || op?.startsWith(direction > 0 ? '>' : '<')) from = Math.max(from, left);
      if (op === '==' || op?.startsWith(direction > 0 ? '<' : '>')) to = Math.min(to, left);
      variable ||= key.endsWith('_random');
      timed = true;
    } else if (LAYOUT_KEYS.has(key) && profile && (key === 'corner' || key === 'slope' || op === '==' && value === 1)) {
      const matches = matchingLayout(key, op, value, profile, values.course_distance);
      segments = segments.flatMap(([a, b]) => matches.map(([start, end]) =>
        [Math.max(a, start / values.course_distance), Math.min(b, before(end / values.course_distance))]));
      timed = true;
      variable ||= key.endsWith('_random');
    } else if (op === '==' && (key === 'is_lastspurt' && value === 1 || key === 'lastspurt' && value === 2)) {
      from = Math.max(from, SPURT + 0.00001);
      timed = true;
      variable = true;
    } else {
      variable = true;
      dependent ||= NEEDS_CONFIRMATION.test(key);
    }
  }
  const windows = segments.map(([a, b]) => [Math.max(from, a), Math.min(to, b)])
    .filter(([a, b]) => a <= b).sort(([a], [b]) => a - b);
  if (!windows.length) return null;
  const [start, end] = variable ? windows.at(-1) : windows[0];
  const earlyWindow = windows.find(([a]) => a < STAMINA_CHECK_FRACTION);
  // An uncertain window spanning the first check uses its later part by default.
  const estimate = variable ? (Math.min(end, Math.max(start, STAMINA_CHECK_FRACTION)) + end) / 2 : start;
  const at = estimate === SPURT ? SPURT + 0.00001 : estimate;
  return { at, earlyAt: earlyWindow && at >= STAMINA_CHECK_FRACTION ?
    (earlyWindow[0] + Math.min(earlyWindow[1], before(STAMINA_CHECK_FRACTION))) / 2 : null,
    conditional: variable || prerequisite, optIn: dependent || prerequisite || !timed };
}

function recoveriesForRace(course, style, settings, index) {
  const profile = staminaCourseProfile(course);
  const values = {
    course_distance: course.distance,
    distance_type: DISTANCE_TYPES.indexOf(course.distanceType) + 1,
    ground_type: course.surface === 'ダート' ? 2 : 1,
    ground_condition: GOINGS.indexOf(GOINGS.includes(course.going) ? course.going : settings.going) + 1,
    track_id: TRACK_IDS[course.venue],
    motivation: MOODS.length - MOODS.indexOf(settings.mood),
    running_style: STYLES.indexOf(style) + 1,
  };
  return id => {
    const skill = index.skills.get(id);
    if (!skill) return null;
    for (const [amount, condition, precondition] of RECOVERY_SKILLS[id] ?? []) {
      const prerequisites = branches(precondition).filter(terms => compatible(terms, values));
      if (!prerequisites.length) continue;
      const prerequisite = prerequisites.every(terms => terms.some(([key]) => !Object.hasOwn(values, key)));
      const windows = branches(condition).filter(terms => compatible(terms, values))
        .map(terms => timing(terms, values, prerequisite, profile)).filter(Boolean).sort((a, b) => a.at - b.at);
      if (!windows.length) continue;
      if (!amount) return null;
      return { id, name: skill.name, percent: amount / 100, ...windows.at(-1),
        owner: index.characters.get(skill.ownerIds?.[0])?.characterName,
        earlyAt: windows.find(window => window.earlyAt != null)?.earlyAt ?? null };
    }
    return null;
  };
}

export function planStaminaRecoveries(state, { course, index }, settings, key) {
  const selection = state.staminaSkillPlans?.[key] ?? { choices: {}, early: [], inherited: [] };
  const option = recoveriesForRace(course, state.style, settings, index);
  const char = index.characters.get(state.characterId);
  const groups = new Map();
  const excluded = new Set(state.excluded);

  function add(groupId, id, source, automatic) {
    const candidate = option(id);
    if (!candidate || source !== '本体固有' && excluded.has(candidate.name)) return;
    const group = groups.get(groupId) ?? { groupId, source, options: [] };
    if (!group.options.some(choice => choice.id === id)) {
      group.options.push({ ...candidate, automatic: automatic && !candidate.optIn });
    }
    groups.set(groupId, group);
  }

  if (char) {
    // The end of the unique list is the 3-star version.
    if (char.unique.length) add(char.unique.at(-1), char.unique.at(-1), '本体固有', true);
    const learned = new Set([...char.innate, ...char.awakening]);
    const available = new Set([...learned, ...char.eventSkills]);
    const family = id => {
      const upper = index.skills.get(id)?.upperId;
      return available.has(upper) ? upper : id;
    };
    for (const id of available) add(family(id), id, '自前', learned.has(id));
    for (const { old, new: id } of char.evolutions) add(family(old), id, '自前', true);
  }
  const plan = state.lineagePlans?.[key];
  for (const [i, node] of (plan?.nodes ?? []).entries()) {
    const parent = index.characters.get(node.characterId);
    const id = INHERITED_RECOVERY_IDS[parent?.unique.at(-1)];
    if (id) add(id, id, i < 2 ? `継承固有（親${i + 1}）` : '継承固有（祖父母）', i < 2);
  }
  for (const id of selection.inherited) {
    if (!groups.has(id)) add(id, id, '継承固有（試算）', true);
  }

  const rows = [...groups.values()].map(group => {
    group.options.sort((a, b) => b.percent - a.percent || a.at - b.at);
    const desired = selection.choices[group.groupId];
    const chosen = desired === 0 ? null : group.options.find(o => o.id === desired) ?? group.options.find(o => o.automatic);
    const at = chosen?.earlyAt != null && selection.early.includes(chosen.id) ? chosen.earlyAt : chosen?.at;
    return { ...group, chosen, at };
  });
  const choices = INHERITED_IDS.filter(id => !groups.has(id) && !char?.unique.some(own => INHERITED_RECOVERY_IDS[own] === id))
    .map(option).filter(o => o && !excluded.has(o.name)).sort((a, b) => a.name.localeCompare(b.name, 'ja'));
  return { key, selection, rows, choices, events: rows.filter(row => row.chosen).map(row => ({ at: row.at, percent: row.chosen.percent })) };
}
