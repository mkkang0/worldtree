// 장면 조립: 배경 → 하늘 소품 → 세계수(잎 색 · 꽃·열매 · 가지 장식) → 대지 소품 → 정령 친구 → 정령 → 빛 효과.
// 각 층은 art/ 안의 같은 이름 파일이 그린다. 층 순서를 바꾸려면 이 파일만 고치면 된다.
// 대지·친구는 여러 개를 놓을 수 있고, 아이템마다 위치(custom[id].pos)와 색(custom[id].hue)을 고를 수 있다.
import { nextUid, radial, hueDefs, tint, rng, times, n } from './svg.js';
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

// opts: { growth 0~1, stage, tree(data/trees.js 항목), equipped, custom, mood, hour, spirit(정령 표시 여부), festival(축제의 particle 이름) }
export function renderScene({ growth = 0, stage = 0, tree, equipped = {}, custom = {}, mood = 'calm', hour = 12, spirit = true, label = '세계수', festival = '' }) {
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
  const layers = [
    hueDefs(uid, HUES),
    worldArt(one('world'), uid, hour),
    skyArt(one('sky'), uid),
    fit(
      t.svg +
        (stage >= 2 ? tint(bloomArt(one('bloom'), t.clusters, uid), uid, hue(one('bloom'))) : '') +
        (stage >= 2 ? tint(ornamentArt(one('ornament'), t.anchors, uid), uid, hue(one('ornament'))) : '')
    ),
    many('land', (id) => landArt(id, uid)),
    many('companion', (id) => companionArt(id, uid)),
    spirit
      ? spiritArt({ x: 214, y: 302, scale: 0.5, mood, wardrobe: wear, hues: Object.fromEntries(Object.entries(wear).map(([s, id]) => [s, hue(id)])), tree, uid, motion: one('motion'), light })
      : '',
    // 장면 전체에 배경의 빛을 얹어 나무·소품·정령이 같은 빛 아래 있는 것처럼
    `<rect width="${VIEW.w}" height="${VIEW.h}" fill="${light.color}" opacity="${light.wash}" style="mix-blend-mode:multiply" pointer-events="none"/>`,
    tint(effectArt(one('fx'), uid, t), uid, hue(one('fx'))),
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
