const STRATEGY = {
  逃げ: { hp: 0.95, pace: [1, 0.98, 0.962] },
  先行: { hp: 0.89, pace: [0.978, 0.991, 0.975] },
  差し: { hp: 1, pace: [0.938, 0.998, 0.994] },
  追込: { hp: 0.995, pace: [0.931, 1, 1] },
};
const DISTANCE_APTITUDE = { S: 1.05, A: 1, B: 0.9, C: 0.8, D: 0.6, E: 0.4, F: 0.2, G: 0.1 };
const MOOD = { 絶好調: 1.04, 好調: 1.02, 普通: 1, 不調: 0.98, 絶不調: 0.96 };
export const GOINGS = ['良', '稍重', '重', '不良'];
export const MOODS = Object.keys(MOOD);
export const APTITUDES = Object.keys(DISTANCE_APTITUDE);
export const ULTRA_MIN_DISTANCE = 3000;
export const MAX_STAMINA = 3000;
export const STAMINA_CHECK_FRACTION = 10 / 24;
export const RECOVERY_PERCENT = { gold: 5.5, white: 1.5, none: 0, circle: 1.5, double: 3.5 };

// GameTora JP racetracks.7d2f3355.json: courses 10810, 10506, 10606. 船橋(11404)はU-toolsのコース構成と補正ステータス。坂はU-toolsに記載がなく、GameWithは下り坂なしと説明。
// Tuples contain start/end in metres and the corner number or slope percent.
const COURSE_PROFILES = {
  '京都/芝/3000': { stats: ['power', 'wit'], corners: [[261, 511, 3], [511, 761, 4], [1250, 1450, 1], [1450, 1650, 2], [2100, 2350, 3], [2350, 2597, 4]],
    slopes: [[11, 111, 2], [111, 336, 1], [336, 486, -2], [1850, 1950, 2], [1950, 2175, 1], [2175, 2325, -2]] },
  '中山/芝/2500': { stats: ['stamina', 'guts'], corners: [[100, 246, 3], [246, 496, 4], [875, 1125, 1], [1125, 1375, 2], [1700, 1950, 3], [1950, 2190, 4]],
    slopes: [[621, 731, 2], [825, 1025, 1.5], [1125, 1525, -1.5], [2325, 2435, 2]] },
  '東京/芝/2400': { stats: [], corners: [[325, 575, 1], [575, 900, 2], [1350, 1625, 3], [1625, 1875, 4]],
    slopes: [[0, 40, 1.5], [1125, 1200, 2], [1250, 1500, -1.5], [1950, 2100, 1.5]] },
  '船橋/ダート/2400': { stats: ['stamina'], corners: [[370, 540, 3], [540, 690, 4], [1060, 1240, 1], [1240, 1400, 2], [1770, 1940, 3], [1940, 2092, 4]], slopes: [] },
};
const FLAT = { stats: [], slopes: [] };
const POWER_PENALTIES = { 芝: [0, 50, 50, 50], ダート: [100, 50, 100, 100] };
const KEEP_FACTOR = 1.04;

export function staminaCourseProfile(course) {
  return COURSE_PROFILES[`${course.venue}/${course.surface}/${course.distance}`];
}

// Each field is [default, minimum, maximum, step].
export const STAMINA_NUMBER_FIELDS = {
  speed: [2200, 1, 3000, 1],
  power: [1600, 1, 3000, 1],
  guts: [1200, 1, 3000, 1],
  wit: [1600, 1, 3000, 1],
  speedBonus: [0, 0, 400, 1],
  staminaBonus: [0, 0, 400, 1],
  gold: [0, 0, 12, 1],
  white: [0, 0, 12, 1],
  recoveryAt: [40, 1, 41, 1],
  extraRecovery: [0, 0, 50, 0.01],
  lateRecovery: [0, 0, 50, 0.01],
  midCost: [3, 0, 40, 0.01],
  spurtCost: [0, 0, 40, 0.01],
};
export const RUSH_SECONDS = [0, 3, 6, 9, 12];
const ULTRA_OPTIONS = ['none', 'circle', 'double'];

export function normalizeStaminaSettings(raw) {
  const numbers = Object.fromEntries(Object.entries(STAMINA_NUMBER_FIELDS).map(([key, [fallback, min, max, step]]) => {
    const value = raw?.[key];
    return [key, Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value * (1 / step)) / (1 / step))) : fallback];
  }));
  return {
    ...numbers,
    aptitude: APTITUDES.includes(raw?.aptitude) ? raw.aptitude : 'S',
    going: GOINGS.includes(raw?.going) ? raw.going : '重',
    mood: MOODS.includes(raw?.mood) ? raw.mood : '普通',
    rush: RUSH_SECONDS.includes(raw?.rush) ? raw.rush : 0,
    ultra: ULTRA_OPTIONS.includes(raw?.ultra) ? raw.ultra : 'none',
  };
}

function baseStat(raw, mood) {
  return Math.min(2000, (raw > 1200 ? 1200 + Math.floor((raw - 1200) / 2) : raw) * mood);
}

function courseSpeedFactor(stats, required) {
  if (!required.length) return 1;
  const bonus = required.reduce((sum, key) => sum + Math.min(4, Math.ceil(stats[key] / 300)) * 0.05, 0);
  return 1 + bonus / required.length;
}

function groundConsumption(surface, going) {
  if (going === '不良') return 1.02;
  if (going === '重') return surface === 'ダート' ? 1.01 : 1.02;
  return 1;
}

function staminaMatchBonus(rawStamina, distance) {
  if (distance <= 2100 || rawStamina <= 1200) return 0;
  const distanceFactor = distance <= 2200 ? 0.5 : distance <= 2400 ? 1 : distance <= 2600 ? 1.5 : 1.8;
  return Math.sqrt(rawStamina - 1200) * 0.0085 * distanceFactor;
}

function recoveryEvents(settings, distance, skills) {
  const normal = settings.gold * RECOVERY_PERCENT.gold + settings.white * RECOVERY_PERCENT.white + settings.extraRecovery;
  const ultra = distance >= ULTRA_MIN_DISTANCE ? RECOVERY_PERCENT[settings.ultra] : 0;
  return [
    { at: settings.recoveryAt / 100 * distance, percent: normal },
    { at: distance * 0.4, percent: ultra },
    { at: distance * 2 / 3, percent: settings.lateRecovery },
    ...skills.map(event => ({ at: event.at * distance, percent: event.percent })),
  ].filter(event => event.percent > 0).sort((a, b) => a.at - b.at);
}

function createRaceBudget(course, strategy, settings, going, profile) {
  const { distance, surface } = course;
  const mood = MOOD[settings.mood];
  const stats = Object.fromEntries(['speed', 'power', 'guts', 'wit'].map(key => [key, baseStat(settings[key], mood)]));
  const powerPenalty = (POWER_PENALTIES[surface] ?? POWER_PENALTIES.芝)[GOINGS.indexOf(going)];
  const power = Math.max(1, stats.power - powerPenalty);
  const uphill = profile.slopes.filter(([, , grade]) => grade > 0);
  const baseSpeed = 20 - (distance - 2000) / 1000;
  const [openingSpeed, middleSpeed, lateBase] = strategy.pace.map(coefficient => baseSpeed * coefficient);
  const openingEnd = distance / 6;
  const spurtStart = distance * 2 / 3;
  const checkStart = distance * STAMINA_CHECK_FRACTION;
  const goingFactor = groundConsumption(surface, going);
  const gutsFactor = 1 + 200 / Math.sqrt(600 * stats.guts);
  const hpPerSecond = speed => 20 * ((speed - baseSpeed + 12) / 12) ** 2 * goingFactor;
  const rushPerMetre = hpPerSecond(middleSpeed) * 0.6 / middleSpeed;
  const rushEnd = Math.min(checkStart, openingEnd + middleSpeed * settings.rush);

  function movementCost(start, end, speed, multiplier = 1) {
    if (end <= start) return 0;
    const hpPerMetre = hpPerSecond(speed) / speed;
    let cost = hpPerMetre * (end - start);
    for (const [from, to, grade] of uphill) {
      const overlap = Math.min(end, to) - Math.max(start, from);
      if (overlap <= 0) continue;
      const uphillSpeed = Math.max(baseSpeed * 0.85, speed - grade * 200 / power);
      cost += overlap * (hpPerSecond(uphillSpeed) / uphillSpeed - hpPerMetre);
    }
    return cost * multiplier;
  }

  const preSpurtCost = at => movementCost(0, Math.min(at, openingEnd), openingSpeed) +
    movementCost(openingEnd, at, middleSpeed) + rushPerMetre * Math.max(0, Math.min(at, rushEnd) - openingEnd);
  const fromCheckToSpurt = preSpurtCost(spurtStart) - preSpurtCost(checkStart);
  const spurtCost = (speed, until = distance) => movementCost(spurtStart, until, speed, gutsFactor);
  const spurtByCourseFactor = new Map();

  function forStamina(displayStamina) {
    const stamina = baseStat(displayStamina, mood);
    const maxHP = distance + 0.8 * strategy.hp * (stamina + settings.staminaBonus);
    const courseFactor = courseSpeedFactor({ ...stats, stamina }, profile.stats);
    if (!spurtByCourseFactor.has(courseFactor)) {
      const raceSpeed = Math.max(1, Math.min(2000, stats.speed * courseFactor - (going === '不良' ? 50 : 0))) + settings.speedBonus;
      const speedTerm = Math.sqrt(500 * raceSpeed) * DISTANCE_APTITUDE[settings.aptitude] * 0.002;
      const lateSpeed = lateBase + speedTerm;
      const maxSpurtSpeed = (lateSpeed + baseSpeed * 0.01) * 1.05 + speedTerm + (450 * stats.guts) ** 0.597 * 0.0001;
      spurtByCourseFactor.set(courseFactor, {
        speed: maxSpurtSpeed,
        nominal: spurtCost(maxSpurtSpeed),
        startHP: spurtCost(maxSpurtSpeed, distance - 60),
      });
    }
    const spurt = spurtByCourseFactor.get(courseFactor);
    const speedBonus = staminaMatchBonus(displayStamina * mood + settings.staminaBonus, distance);
    return {
      maxHP,
      keepHP: KEEP_FACTOR * (fromCheckToSpurt + spurt.nominal),
      startHP: spurt.startHP,
      finishCost: at => spurtCost(spurt.speed + speedBonus, at),
    };
  }

  return { preSpurtCost, checkStart, spurtStart, distance, forStamina };
}

function findMinimum(race, settings, events) {
  const beforeSpurt = [...events.filter(event => event.at <= race.spurtStart), { at: race.checkStart, check: true }]
    .sort((a, b) => a.at - b.at).map(event => ({ ...event, spent: race.preSpurtCost(event.at) }));
  const afterSpurt = events.filter(event => event.at > race.spurtStart);
  const preSpurtCost = race.preSpurtCost(race.spurtStart);
  // Scan in displayed stat units. Nakayama's course speed bonus changes at stamina thresholds.
  candidate: for (let stamina = 1; stamina <= MAX_STAMINA; stamina++) {
    const { maxHP, keepHP, startHP, finishCost } = race.forStamina(stamina);
    let hp = maxHP;
    let spent = 0;
    for (const event of beforeSpurt) {
      hp -= event.spent - spent;
      if (hp < 0) continue candidate;
      spent = event.spent;
      if (event.check) {
        hp -= maxHP * settings.midCost / 100;
        if (hp < keepHP) continue candidate;
      } else {
        hp = Math.min(maxHP, hp + maxHP * event.percent / 100);
      }
    }
    hp -= preSpurtCost - spent;
    if (hp < startHP) continue;
    hp -= maxHP * settings.spurtCost / 100;
    spent = 0;
    for (const event of afterSpurt) {
      const at = finishCost(event.at);
      hp -= at - spent;
      if (hp < 0) continue candidate;
      spent = at;
      hp = Math.min(maxHP, hp + maxHP * event.percent / 100);
    }
    if (hp >= finishCost(race.distance) - spent) return stamina;
  }
  return null;
}

export function estimateMinimumStamina(course, style, raw, skillRecoveries = []) {
  if (!course?.confirmed || !Number.isFinite(course.distance) || course.distance <= 0 || !Object.hasOwn(STRATEGY, style)) return null;
  const settings = normalizeStaminaSettings(raw);
  const fixedGoing = GOINGS.includes(course.going);
  const going = fixedGoing ? course.going : settings.going;
  const profile = staminaCourseProfile(course);
  const race = createRaceBudget(course, STRATEGY[style], settings, going, profile ?? FLAT);
  const events = recoveryEvents(settings, course.distance, skillRecoveries);
  const withoutRecovery = findMinimum(race, settings, []);
  const hasRecovery = events.length > 0;
  return {
    minimum: hasRecovery ? findMinimum(race, settings, events) : withoutRecovery,
    withoutRecovery,
    hasRecovery,
    settings,
    going,
    fixedGoing,
    hasCourseProfile: Boolean(profile),
    ultraAvailable: course.distance >= ULTRA_MIN_DISTANCE,
    firstCheck: Math.ceil(race.checkStart),
  };
}
