// 더보기 > 세계수의 숲 (완성한 세계수 모음)
import { STAGES, LAST_STAGE, plantXp, stageOf } from '../core/scoring.js';
import { TREES, treeById } from '../data/trees.js';
import { renderScene, groveArt } from '../art/scene.js';
import { seasonOf } from '../art/worlds.js';
import { JOURNEY_DAYS } from '../core/config.js';
import { esc, backButton, title } from '../ui/dom.js';
import { journey } from '../ui/components.js';

export function view(state) {
  const done = new Set(state.dex.map((d) => d.species));
  const j = journey(state);
  const xpNow = plantXp(state);
  // 숲 풍경: 완성한 나무는 다 자란 모습, 키우는 나무는 지금 크기, 나머지는 빈 자리
  const grove = groveArt(
    TREES.map((t) =>
      done.has(t.id)
        ? { tree: t, growth: 1, stage: LAST_STAGE, state: 'done' }
        : state.plant.species === t.id
          ? { tree: t, growth: Math.min(1, xpNow / STAGES[LAST_STAGE].at), stage: stageOf(xpNow), state: 'growing' }
          : { tree: t, growth: 0, stage: 0, state: 'empty' }
    ),
    { hour: new Date().getHours(), season: seasonOf(), label: `세계수의 숲: 완성한 나무 ${done.size}그루` }
  );
  return `${backButton}
    <header class="page-head"><h1>세계수의 숲</h1><span class="tiny">${done.size} / ${TREES.length} 완성</span></header>
    <section class="card">
      <div class="grove">${grove}</div>
      <p class="tiny">완성한 세계수는 이 언덕에 함께 서 있어요. 금빛 고리가 지금 키우는 나무, 작은 싹은 아직 빈 자리예요.</p>
    </section>
    <section class="card">
      ${title('세계수 도감', { iconName: 'forest' })}
      <p class="tiny">${JOURNEY_DAYS}일의 여정을 마친 세계수는 이곳에 심어져요. 포인트와 아이템은 그대로 이어져요.</p>
      <div class="grid">${TREES.map((t) => {
        const have = done.has(t.id);
        const growing = state.plant.species === t.id;
        // 완성한 나무는 다 자란 모습, 키우는 중이면 지금 크기 그대로, 못 만난 나무는 중간 크기 실루엣
        const xp = plantXp(state);
        const mine = growing && !have;
        const art = renderScene({ growth: have ? 1 : mine ? Math.min(1, xp / STAGES[LAST_STAGE].at) : 0.62, stage: have ? LAST_STAGE : mine ? stageOf(xp) : 4, tree: t, spirit: false, hour: 12, label: t.label });
        return `<div class="forest-card ${have || growing ? '' : 'locked'}">
          <div class="art">${art}</div>
          <b>${have || growing ? t.label : '???'}</b>
          <span class="tiny">${have ? t.tagline : growing ? `키우는 중 · ${j.stageName}` : '아직 만나지 못했어요'}</span>
        </div>`;
      }).join('')}</div>
    </section>
    <section class="card">${title('심은 기록', { iconName: 'scroll' })}${
      state.dex.length
        ? `<ul class="log">${state.dex.map((d) => `<li><span>${treeById(d.species).label} · 정령 ${esc(d.name)}</span><span class="tiny">${esc(d.date)}</span></li>`).join('')}</ul>`
        : `<p class="muted">아직 완성한 세계수가 없어요. 지금 ${STAGES[j.stage].name} 단계, ${j.day}일째예요.</p>`
    }</section>`;
}

export const actions = {};
