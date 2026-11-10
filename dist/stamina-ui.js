import { estimateMinimumStamina, normalizeStaminaSettings, STAMINA_NUMBER_FIELDS, STAMINA_CHECK_FRACTION,
  GOINGS, MOODS, APTITUDES, RUSH_SECONDS, MAX_STAMINA, RECOVERY_PERCENT } from './stamina.js';
import { planStaminaRecoveries, normalizeStaminaSkillPlans } from './stamina-skills.js';
import { lineagePlanKey } from './lineage-planner.js';
import { escape } from './ui.js';

const format = n => n.toLocaleString('ja-JP');
const resultLabel = n => n == null ? `${format(MAX_STAMINA)}超` : format(n);
const numberField = (key, label, hint = '') => {
  const [, min, max, step] = STAMINA_NUMBER_FIELDS[key];
  return `<label>${label}${hint ? `<small>${hint}</small>` : ''}<input type="number" inputmode="${step < 1 ? 'decimal' : 'numeric'}" min="${min}" max="${max}" step="${step}" data-stamina="${key}"></label>`;
};
const selectField = (key, label, choices) => `<label>${label}<select data-stamina="${key}">${choices.map(choice => {
  const [value, text] = Array.isArray(choice) ? choice : [choice, choice];
  return `<option value="${value}">${text}</option>`;
}).join('')}</select></label>`;
const timingLabel = at => at < STAMINA_CHECK_FRACTION ? '温存判定前' : at <= 2 / 3 ? '最初の判定後・終盤前' : '終盤';

function skillRow(row) {
  return `<li><label><span>${row.source}</span><select data-recovery-choice="${row.groupId}">
    <option value="0">計上しない</option>
    ${row.options.map(option => `<option value="${option.id}" ${row.chosen?.id === option.id ? 'selected' : ''}>${escape(option.name)} ${format(option.percent)}%</option>`).join('')}
    </select></label>
    ${row.chosen ? `<small>${timingLabel(row.at)}${row.chosen.conditional ? 'の想定 · 発動条件あり' : ''}</small>` : `<small>${escape(row.options[0].name)}を使う場合は選択</small>`}
    ${row.chosen?.earlyAt != null ? `<label class="stamina-early-toggle"><input type="checkbox" data-recovery-early="${row.chosen.id}" ${row.at < STAMINA_CHECK_FRACTION ? 'checked' : ''}> 温存判定前に出る想定</label>` : ''}</li>`;
}

export function createStaminaUI({ getState, getAnalysis, onChange }) {
  const panel = document.getElementById('stamina-panel');
  panel.innerHTML = `<h3 id="stamina-title">必要スタミナ</h3>
    <div id="stamina-result" class="stamina-result" aria-live="polite"></div>
    <div id="stamina-controls">
      <p class="stamina-hint">判定前に発動する追加の回復</p>
      <div class="stamina-grid stamina-recovery-inputs">
        ${numberField('gold', '金回復', `${RECOVERY_PERCENT.gold}% × 個数`)}
        ${numberField('white', '白回復', `${RECOVERY_PERCENT.white}% × 個数`)}
        ${selectField('ultra', '超長距離回復', [['none', 'なし'], ['circle', '○ 1.5%'], ['double', '◎ 3.5%']])}
      </div>
      <details class="stamina-details">
        <summary id="stamina-skill-summary">自前・継承の回復</summary>
        <ul id="stamina-skill-rows" class="stamina-skill-rows"></ul>
        <label class="stamina-inherit">継承固有を試算に追加<select id="stamina-add-inherited"></select></label>
        <p class="stamina-hint">因子ツリーの直接親は自動で候補に入ります。祖父母の固有は、継承できた場合に選択してください。</p>
      </details>
      <details class="stamina-details">
        <summary>ステータス・消費の設定</summary>
        <div class="stamina-grid stamina-advanced">
          ${numberField('speed', 'スピード')}${numberField('power', 'パワー')}
          ${numberField('guts', '根性')}${numberField('wit', '賢さ')}
          ${selectField('aptitude', '距離適性', APTITUDES)}${selectField('mood', 'やる気', MOODS)}
          ${selectField('going', 'バ場状態', GOINGS)}${selectField('rush', '掛かり', RUSH_SECONDS.map(n => [n, n ? `${n}秒` : 'なし']))}
          ${numberField('speedBonus', 'スピード緑スキル加算')}${numberField('staminaBonus', 'スタミナ緑スキル加算')}
          ${numberField('extraRecovery', '判定前のその他回復 (%)')}${numberField('recoveryAt', '入力した金・白等の発動位置 (%)')}
          ${numberField('lateRecovery', '判定後・終盤前の回復 (%)')}
          ${numberField('midCost', '序中盤の追加消費 (%)', '位置取り・持久力消費スキルなど')}
          ${numberField('spurtCost', '終盤の追加消費 (%)', 'がむしゃら・真髄・体など')}
        </div>
        <p class="stamina-hint">追加消費は初期HPに対する割合です。金・白・その他の判定前回復は指定位置でまとめて発動する想定です。</p>
      </details>
      <details class="stamina-details stamina-basis">
        <summary>計算の前提・出典</summary>
        <p>最初の温存判定で、残りの走行に必要な推定HPの1.04倍を確保し、終盤入りから最高速のスパートでゴールする条件を満たす最低値です。回復は発動する想定で、最大HPを超えた分は切り捨てます。</p>
        <p>前後にまたがる発動条件は、初期設定では最初の判定より後に計上します。順位や複数スキルに依存する回復は条件を確認し、不発を見込む場合は計上から外してください。</p>
        <p>コース補正・上り坂・スタミナ勝負を概算します。下り坂モード、全開スパート、個別の速度スキル、対戦相手による位置取りはモデル化せず、追加消費は入力した分を使います。</p>
        <p><a href="https://note.com/uma_analysis66/n/n07d06a3b2046" target="_blank" rel="noopener noreferrer">持久力温存の検証・計算モデル ↗</a><br>
        <a href="https://umamusu.wiki/Game:Mechanics" target="_blank" rel="noopener noreferrer">HP消費・脚質の解析式 ↗</a><br>
        <a href="https://gametora.com/data/manifests/umamusume.json" target="_blank" rel="noopener noreferrer">GameToraのコース・スキルデータ ↗</a><br>
        <a href="https://xn--gck1f423k.xn--1bvt37a.tools/skills/204292" target="_blank" rel="noopener noreferrer">超長距離回復◎の効果・発動条件 ↗</a></p>
      </details>
    </div>`;
  const $ = id => document.getElementById(id);
  const fields = [...panel.querySelectorAll('[data-stamina]')];
  let skillPlan;

  function render(editing = null) {
    const state = getState(), analysis = getAnalysis();
    const { course } = analysis;
    panel.hidden = false;
    const settings = normalizeStaminaSettings(state.staminaSettings);
    $('stamina-controls').hidden = !course.confirmed;
    if (!course.confirmed) {
      $('stamina-result').textContent = 'コース詳細発表待ち';
      return;
    }
    skillPlan = planStaminaRecoveries(state, analysis, settings, lineagePlanKey(state));
    const result = estimateMinimumStamina(course, state.style, settings, skillPlan.events);
    if (!result) return;
    for (const input of fields) {
      const key = input.dataset.stamina;
      if (input !== editing) input.value = key === 'going' ? result.going : settings[key];
      if (key === 'going') input.disabled = result.fixedGoing;
      if (key === 'ultra') input.closest('label').hidden = !result.ultraAvailable;
    }
    const early = skillPlan.events.filter(event => event.at < STAMINA_CHECK_FRACTION).reduce((sum, event) => sum + event.percent, 0);
    $('stamina-result').innerHTML = `<div><strong>${resultLabel(result.minimum)}</strong> <span>温存回避の目安</span></div>
      <p>${state.style}・${result.going}・${settings.mood}・距離${settings.aptitude} ／ スピ${format(settings.speed)}・根性${format(settings.guts)}</p>
      ${result.hasRecovery ? `<p>回復なし ${resultLabel(result.withoutRecovery)}${early ? ` ／ 自前・継承の判定前回復 ${format(early)}%` : ''}</p>` : ''}
      ${!result.hasCourseProfile ? '<p>勾配・コース補正は未登録</p>' : ''}`;
    $('stamina-skill-summary').textContent = `自前・継承の回復（計上 ${skillPlan.events.length}件）`;
    $('stamina-skill-rows').innerHTML = skillPlan.rows.length ? skillPlan.rows.map(skillRow).join('') : '<li>この条件の自前・継承回復候補なし</li>';
    const inherited = $('stamina-add-inherited');
    inherited.disabled = !skillPlan.choices.length;
    inherited.innerHTML = '<option value="">回復する継承固有を選択</option>' + skillPlan.choices.map(option =>
      `<option value="${option.id}">${escape(option.name)}（${option.owner ? `${escape(option.owner)}・` : ''}${format(option.percent)}%・${timingLabel(option.at)}）</option>`).join('');
  }

  function changeSettings(input, editing = null) {
    const key = input.dataset.stamina;
    const value = input.type === 'number' ? input.valueAsNumber : key === 'rush' ? Number(input.value) : input.value;
    onChange({ staminaSettings: normalizeStaminaSettings({ ...getState().staminaSettings, [key]: value }) });
    render(editing);
  }

  panel.addEventListener('input', ({ target: input }) => {
    if (input.dataset.stamina && input.type === 'number' && input.validity.valid && Number.isFinite(input.valueAsNumber)) {
      changeSettings(input, input);
    }
  });
  panel.addEventListener('change', event => {
    const input = event.target, { stamina, recoveryChoice, recoveryEarly } = input.dataset;
    if (stamina) {
      changeSettings(input);
      return;
    }
    const { key, selection } = skillPlan;
    const plan = { choices: { ...selection.choices }, early: [...selection.early], inherited: [...selection.inherited] };
    if (recoveryChoice) plan.choices[recoveryChoice] = Number(input.value);
    else if (recoveryEarly) {
      plan.early = plan.early.filter(id => id !== Number(recoveryEarly));
      if (input.checked) plan.early.push(Number(recoveryEarly));
    } else if (input.id === 'stamina-add-inherited' && input.value) {
      const id = Number(input.value);
      plan.inherited.push(id);
      plan.choices[id] = id;
    } else return;
    onChange({ staminaSkillPlans: normalizeStaminaSkillPlans({ ...getState().staminaSkillPlans, [key]: plan }) });
    render();
    if (recoveryChoice) panel.querySelector(`[data-recovery-choice="${recoveryChoice}"]`)?.focus();
    else if (recoveryEarly) panel.querySelector(`[data-recovery-early="${recoveryEarly}"]`)?.focus();
  });
  return { render };
}
