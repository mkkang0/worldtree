// 장면 조립: 배경 → 하늘 소품 → 세계수(잎 색 · 꽃·열매 · 가지 장식) → 대지 소품 → 정령 친구 → 정령 → 빛 효과.
// 각 층은 art/ 안의 같은 이름 파일이 그린다. 층 순서를 바꾸려면 이 파일만 고치면 된다.
// 대지·친구는 여러 개를 놓을 수 있고, 아이템마다 위치(custom[id].pos)와 색(custom[id].hue)을 고를 수 있다.
import { nextUid, radial, linear, hueDefs, tint, rng, times, n, glow } from './svg.js';
import { treeArt, BASE } from './tree.js';
import { spiritArt } from './spirit.js';
import { worldArt, lightOf } from './worlds.js';
import { skyArt } from './sky.js';
import { ornamentArt } from './ornaments.js';
import { landArt } from './land.js';
import { companionArt, WIDE_COMPANIONS } from './companions.js';
import { effectArt } from './effects.js';
import { leafTree } from './leaves.js';
import { bloomArt } from './blooms.js';
import { HUES, placed } from '../data/items/index.js';

export const VIEW = { w: 300, h: 360 };

// 위치 옮기기. 대지 소품은 왼쪽에 그려져 있어서 '오른쪽'은 좌우를 뒤집는다.
// 친구는 왼쪽(x≈76)에 있어서 오른쪽으로 밀어 옮긴다 (뒤집으면 정령과 겹친다).
const PLACE = {
  land: { right: 'matrix(-1 0 0 1 300 0)' },
  companion: { tree: 'translate(48 2)', right: 'translate(196 0)' },
};
const move = (slot, id, pos, body) => {
  const tf = PLACE[slot]?.[pos];
  if (!tf || !body || (slot === 'companion' && WIDE_COMPANIONS.includes(id))) return body;
  return `<g transform="${tf}">${body}</g>`;
};

// 축제 동안 장면에 날리는 것 (섬 지도와 같은 종류: 눈 · 꽃잎 · 낙엽 · 물방울). 움직이는 요소라 붓 질감 필터는 씌우지 않는다.
function festivalFall(kind) {
  const r = rng('scene-fest-' + kind);
  return times(18, () => {
    const x = n(r() * VIEW.w);
    const d = n(r() * 8);
    const rot = n(r() * 180);
    if (kind === 'bubble') return `<circle class="rise" style="animation-delay:-${d}s" cx="${x}" cy="${n(270 + r() * 70)}" r="${n(2 + r() * 3)}" fill="#ffffff55" stroke="#fff" stroke-width=".8"/>`;
    const shape =
      kind === 'leaf'
        ? `<path d="M0 -5 Q4 -1 0 5 Q-4 -1 0 -5Z" fill="${['#e0784a', '#f0a050', '#c0502a', '#ffc65a'][Math.floor(r() * 4)]}" transform="rotate(${rot})"/>`
        : kind === 'snow'
          ? `<circle r="${n(1.6 + r() * 2)}" fill="#fff" stroke="#9db9d6" stroke-width=".6" opacity=".95"/>`
          : `<ellipse rx="3" ry="1.8" fill="#ffc6d9" transform="rotate(${rot})"/>`;
    return `<g class="fall" style="animation-delay:-${d}s;animation-duration:${n(8 + r() * 5)}s"><g transform="translate(${x} ${n(-30 + r() * 200)})">${shape}</g></g>`;
  });
}

// 겨울: 수관 맨 위쪽 잎 뭉치마다 눈이 얹힌다. 위를 다른 뭉치가 덮고 있는 뭉치는 건너뛴다(나무 한가운데에 눈이 떠 보이지 않게).
function snowCaps(clusters) {
  return clusters
    .filter((c) => !clusters.some((d) => d !== c && d.y < c.y - c.r * 0.2 && Math.abs(d.x - c.x) < (c.r + d.r) * 0.6))
    .map((c) => {
      const { x, y, r } = c;
      return (
        `<path d="M${n(x - r * 0.74)} ${n(y - r * 0.5)} Q${n(x - r * 0.56)} ${n(y - r * 0.92)} ${n(x)} ${n(y - r * 0.9)} Q${n(x + r * 0.56)} ${n(y - r * 0.92)} ${n(x + r * 0.74)} ${n(y - r * 0.5)}` +
        ` Q${n(x + r * 0.5)} ${n(y - r * 0.62)} ${n(x + r * 0.26)} ${n(y - r * 0.56)} Q${n(x)} ${n(y - r * 0.74)} ${n(x - r * 0.28)} ${n(y - r * 0.58)} Q${n(x - r * 0.5)} ${n(y - r * 0.64)} ${n(x - r * 0.74)} ${n(y - r * 0.5)}Z" fill="#ffffff" stroke="#c9dbee" stroke-width=".5" opacity=".9"/>`
      );
    })
    .join('');
}

// 오늘 한 일이 나무에 보인다. marks = core/records.js의 dayMarks() (각 0~1).
//   sun(운동)  → 수관 뒤 금빛 후광 + 잎 위 금빛 반짝임 (낮에는 빛줄기도)
//   water(식단·물) → 잎 끝에 맺힌 이슬방울
//   star(공부) → 나무 위에 떠 있는 작은 별
// 조금이라도 했으면 하나는 보이고, 하루 한도에 가까울수록 많아진다. 움직이는 요소라 붓 질감 필터는 씌우지 않는다.
const SPARK = 'M0 -3.2 L.9 -.9 L3.2 0 L.9 .9 L0 3.2 L-.9 .9 L-3.2 0 L-.9 -.9Z';
function dayMarksArt(marks, t, uid, hour) {
  const count = (v, max) => (v > 0 ? Math.max(1, Math.round(v * max)) : 0);
  const sun = count(marks.sun, 8);
  const dew = count(marks.water, 7);
  const star = count(marks.star, 6);
  if (!sun && !dew && !star) return { back: '', front: '' };
  // 수관이 없는 씨앗·새싹은 싹 둘레의 작은 자리로 대신한다
  const cl = t.clusters.length ? t.clusters : [{ x: BASE.x, y: t.top + 12, r: 20 }];
  const box = t.canopy || { x: BASE.x, y: t.top + 12, rx: 26, ry: 20 };
  const r = rng('marks-' + cl.length);
  const pick = (i, step) => cl[(i * step + 1) % cl.length];
  const back = sun ? glow(`dm-${uid}`, n(box.x), n(box.y), n(box.rx * 1.35 + 14), '#ffe08a', n(0.14 + 0.3 * marks.sun)) : '';
  const day = hour >= 5 && hour < 20;
  const rays =
    sun >= 3 && day
      ? times(3, (i) => {
          const x = n(box.x - box.rx * 0.7 + i * box.rx * 0.6);
          const w = n(10 + i * 3);
          return `<path class="ray" style="animation-delay:-${i * 2}s" d="M${n(x - 70)} -10 L${n(x - 70 + w)} -10 L${n(x + w * 1.6)} ${n(box.y + box.ry * 0.6)} L${x} ${n(box.y + box.ry * 0.6)}Z" fill="url(#dr-${uid})"/>`;
        })
      : '';
  const beams = rays ? `<defs>${linear(`dr-${uid}`, [[0, '#fff3c4', 0.9], [1, '#fff3c4', 0]])}</defs><g opacity="${n(0.16 + 0.12 * marks.sun)}">${rays}</g>` : '';
  const glints = times(sun, (i) => {
    const c = pick(i, 3);
    const x = n(c.x + (r() - 0.5) * c.r * 1.3);
    const y = n(c.y - c.r * (0.15 + r() * 0.7));
    return `<path class="twinkle" style="animation-delay:-${n(r() * 3)}s" transform="translate(${x} ${y}) scale(${n(1.1 + r() * 0.7)})" d="${SPARK}" fill="#fff3b0" stroke="#f2c14e" stroke-width=".35"/>`;
  });
  const drops = times(dew, (i) => {
    const c = pick(i, 5);
    const x = n(c.x + (r() - 0.5) * c.r * 1.4);
    const y = n(c.y + c.r * (0.45 + r() * 0.4));
    return `<g class="shimmer" style="animation-delay:-${n(r() * 2.6)}s" transform="translate(${x} ${y})"><path d="M0 -3.4 C2.4 -.4 2.8 1.2 2.8 2.2 A2.8 2.8 0 0 1 -2.8 2.2 C-2.8 1.2 -2.4 -.4 0 -3.4Z" fill="#bfe6ff" stroke="#6fb6e8" stroke-width=".5"/><circle cx="-.9" cy="1.6" r=".8" fill="#fff"/></g>`;
  });
  const stars = times(star, (i) => {
    const x = n(box.x + (i - (star - 1) / 2) * Math.min(26, (box.rx * 1.7) / star) + (r() - 0.5) * 8);
    const y = n(Math.max(16, t.top - 12 - r() * 20));
    return `<g class="float-slow" style="animation-delay:-${n(r() * 6)}s"><path class="twinkle" style="animation-delay:-${n(r() * 3)}s" transform="translate(${x} ${y}) scale(${n(1.2 + r() * 0.6)})" d="${SPARK}" fill="#efe6ff" stroke="#b79cf0" stroke-width=".4"/></g>`;
  });
  return { back, front: `<g pointer-events="none">${beams}${glints}${drops}${stars}</g>` };
}

// opts: { growth 0~1, stage, tree(data/trees.js 항목), equipped, custom, mood, hour, spirit(정령 표시 여부), festival(축제의 particle 이름), marks(오늘 한 일, dayMarks), season(기본 배경의 계절: spring·summer·autumn·winter),
//         grewFrom({ growth, stage }: 방금 자라기 전 모습. 주면 그 모습에서 지금 모습으로 자라나는 움직임을 넣는다 — 축하 창) }
export function renderScene({ growth = 0, stage = 0, tree, equipped = {}, custom = {}, mood = 'calm', hour = 12, spirit = true, label = '세계수', festival = '', marks = null, season = '', grewFrom = null }) {
  const uid = nextUid();
  const hue = (id) => custom[id]?.hue || 0;
  const one = (slot) => placed(equipped, slot)[0];
  const t = treeArt({ growth, stage, tree: leafTree(tree, one('leaf')), uid });
  const many = (slot, art) => placed(equipped, slot).map((id) => tint(move(slot, id, custom[id]?.pos, art(id)), uid, hue(id))).join('');
  const wear = Object.fromEntries(['hat', 'face', 'neck', 'hand'].map((s) => [s, one(s)]));
  const light = lightOf(one('world'), hour);
  // 다 자란 세계수는 수관이 장면 폭을 넘는다. 넘는 만큼만 가로로 좁혀(많아야 10%쯤) 양옆이 잘리지 않게 한다. 키는 그대로라 끝까지 자란다.
  const half = t.clusters.reduce((m, c) => Math.max(m, Math.abs(c.x - BASE.x) + c.r), 0) + 4;
  const sx = Math.min(1, (VIEW.w / 2 - 6) / half);
  const fit = (body) => (sx < 1 && body ? `<g transform="translate(${BASE.x} 0) scale(${sx.toFixed(3)} 1) translate(${-BASE.x} 0)">${body}</g>` : body);
  const today = marks ? dayMarksArt(marks, t, uid, hour) : { back: '', front: '' };
  // 자라는 순간: 이전 모습(grow-old)이 사라지면서 새 모습(grow-new)이 밑동에서 자라나고, 끝에 금빛 가루가 한 번 피어오른다 (css/motion.css)
  const grown = (body) => {
    if (!grewFrom) return body;
    const old = treeArt({ growth: grewFrom.growth, stage: grewFrom.stage, tree: leafTree(tree, one('leaf')), uid: `${uid}o` });
    const box = t.canopy || { x: BASE.x, y: t.top + 12, rx: 26, ry: 20 };
    const r = rng('grow-spark');
    const sparks = times(12, (i) => `<path class="grow-spark" style="animation-delay:${n(1.5 + r() * 0.7)}s" transform="translate(${n(box.x + (r() - 0.5) * box.rx * 2)} ${n(box.y + (r() - 0.5) * box.ry * 1.6)}) scale(${n(1 + r() * 0.9)})" d="${SPARK}" fill="#fff3b0" stroke="#f2c14e" stroke-width=".35"/>`);
    return `<g class="grow-old">${old.svg}</g><g class="grow-new">${body}</g>${sparks}`;
  };
  const when = one('world') ? '' : season; // 상점 배경을 쓰는 동안은 계절을 타지 않는다
  const layers = [
    hueDefs(uid, HUES),
    worldArt(one('world'), uid, hour, when),
    skyArt(one('sky'), uid),
    fit(
      today.back +
        grown(
          t.svg +
            (stage >= 2 ? tint(bloomArt(one('bloom'), t.clusters, uid), uid, hue(one('bloom'))) : '') +
            (stage >= 2 ? tint(ornamentArt(one('ornament'), t.anchors, uid), uid, hue(one('ornament'))) : '') +
            (when === 'winter' ? snowCaps(t.clusters) : '')
        )
    ),
    many('land', (id) => landArt(id, uid)),
    many('companion', (id) => companionArt(id, uid)),
    spirit
      ? spiritArt({ x: 214, y: 302, scale: 0.5, mood, wardrobe: wear, hues: Object.fromEntries(Object.entries(wear).map(([s, id]) => [s, hue(id)])), tree, uid, motion: one('motion'), light })
      : '',
    // 장면 전체에 배경의 빛을 얹어 나무·소품·정령이 같은 빛 아래 있는 것처럼
    `<rect width="${VIEW.w}" height="${VIEW.h}" fill="${light.color}" opacity="${light.wash}" style="mix-blend-mode:multiply" pointer-events="none"/>`,
    tint(effectArt(one('fx'), uid, t), uid, hue(one('fx'))),
    fit(today.front),
    festival ? `<g pointer-events="none">${festivalFall(festival)}</g>` : '',
    // 가장자리를 살짝 어둡게 해 깊이감을 준다
    `<defs>${radial(`vg-${uid}`, [[0.55, '#000', 0], [1, '#000', 0.22]], { r: 0.75 })}</defs><rect width="${VIEW.w}" height="${VIEW.h}" fill="url(#vg-${uid})" pointer-events="none"/>`,
  ];
  return (
    `<svg viewBox="0 0 ${VIEW.w} ${VIEW.h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><clipPath id="clip-${uid}"><rect width="${VIEW.w}" height="${VIEW.h}" rx="26"/></clipPath></defs>` +
    `<g clip-path="url(#clip-${uid})">${layers.join('')}</g></svg>`
  );
}

// 숲 풍경: 세계수들이 한 언덕에 함께 서 있는 넓은 그림 (더보기 > 세계수의 숲).
// trees = [{ tree, growth, stage, state: 'done' | 'growing' | 'empty' }]. 'empty'는 아직 심지 않은 자리(흙더미와 작은 싹).
// 자리는 앞줄 가운데부터 채운다: 키우는 나무 → 완성한 나무 → 빈 자리 순. 금빛 고리가 지금 키우는 나무다.
// 세 줄(앞 3 · 가운데 2 · 뒤 3). 줄 사이를 수관 높이만큼 띄워서, 뒷줄 나무도 앞줄 수관 위로 잎이 보인다.
const GROVE_SPOTS = [
  { x: 150, y: 332, s: 0.26 }, { x: 46, y: 330, s: 0.26 }, { x: 254, y: 330, s: 0.26 },
  { x: 98, y: 314, s: 0.23 }, { x: 202, y: 314, s: 0.23 },
  { x: 150, y: 299, s: 0.2 }, { x: 46, y: 300, s: 0.2 }, { x: 254, y: 299, s: 0.2 },
];
export function groveArt(trees, { hour = 12, season = '', label = '세계수의 숲' } = {}) {
  const uid = nextUid();
  const rank = { growing: 0, done: 1, empty: 2 };
  const light = lightOf('', hour);
  const placedTrees = [...trees]
    .sort((a, b) => rank[a.state] - rank[b.state])
    .slice(0, GROVE_SPOTS.length)
    .map((it, i) => ({ ...it, ...GROVE_SPOTS[i], i }))
    .sort((a, b) => a.y - b.y); // 뒤에서 앞으로 그린다
  const body = placedTrees
    .map(({ tree, growth, stage, state, x, y, s, i }) => {
      if (state === 'empty')
        return (
          `<ellipse cx="${x}" cy="${y}" rx="${n(34 * s)}" ry="${n(9 * s)}" fill="#5b4332" opacity=".5"/>` +
          `<path d="M${x} ${y - 1} v${n(-14 * s)} M${x} ${n(y - 9 * s)} q${n(-12 * s)} ${n(-4 * s)} ${n(-14 * s)} ${n(-14 * s)} q${n(12 * s)} ${n(1 * s)} ${n(14 * s)} ${n(14 * s)} q${n(4 * s)} ${n(-12 * s)} ${n(15 * s)} ${n(-13 * s)} q${n(-1 * s)} ${n(11 * s)} ${n(-15 * s)} ${n(13 * s)}" fill="#8fb08a" stroke="#6f9070" stroke-width=".6" opacity=".7"/>`
        );
      const t = treeArt({ growth, stage, tree, uid: `${uid}g${i}` });
      return (
        `<ellipse cx="${x}" cy="${n(y + 1)}" rx="${n(70 * s)}" ry="${n(12 * s)}" fill="#000" opacity=".16"/>` +
        (state === 'growing' ? `<ellipse class="shimmer" cx="${x}" cy="${n(y + 1)}" rx="${n(82 * s)}" ry="${n(15 * s)}" fill="none" stroke="#ffd36b" stroke-width="1.4"/>` : '') +
        `<g transform="translate(${x} ${y}) scale(${s}) translate(${-BASE.x} ${-BASE.y})">${t.svg}${season === 'winter' ? snowCaps(t.clusters) : ''}</g>`
      );
    })
    .join('');
  return (
    `<svg viewBox="0 190 ${VIEW.w} 170" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">` +
    worldArt('', uid, hour, season) +
    body +
    `<rect y="190" width="${VIEW.w}" height="170" fill="${light.color}" opacity="${light.wash}" style="mix-blend-mode:multiply" pointer-events="none"/>` +
    `</svg>`
  );
}

// 정령만 크게 (상점 옷장 미리보기, 코디 카드). wear = { hat, face, neck, hand }, hues 같은 모양
export function spiritPortrait({ wear = {}, custom = {}, tree, mood = 'happy', motion = '', viewBox = '-52 -96 104 140' }) {
  const uid = nextUid();
  const hues = Object.fromEntries(Object.entries(wear).map(([s, id]) => [s, custom[id]?.hue || 0]));
  return (
    `<svg viewBox="${viewBox}" role="img" aria-label="정령" xmlns="http://www.w3.org/2000/svg">` +
    hueDefs(uid, HUES) +
    spiritArt({ x: 0, y: 0, scale: 1, mood, wardrobe: wear, hues, tree, uid, motion }) +
    `</svg>`
  );
}
