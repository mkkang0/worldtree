// 서버 없이 친구와 주고받는 코드. 메신저로 복사해서 붙여넣는다.
// 누구나 만들 수 있는 코드라 위조를 막지 못한다. 서로 믿는 사이에서 쓰는 용도.
import { GIFT_MAX, WORKOUT_MIN_RANGE, HR_RANGE } from './config.js';
import { ACTIVITIES } from '../data/lists.js';
import { todayKey } from './dates.js';
import { stageOf, plantXp } from './scoring.js';
import { weekSummary, streakOf } from './records.js';
import { isleCount, builtCount, residentCount } from './island.js';

const PREFIX = 'SPR1.';

function encode(obj) {
  return PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
}

// 카톡 메시지를 통째로 붙여넣어도 되도록, 글 안의 'SPR1.' 부터 빈칸 전까지를 코드로 본다.
function decode(text) {
  const s = String(text);
  const i = s.indexOf(PREFIX);
  if (i < 0) return null;
  const t = s.slice(i + PREFIX.length).split(/\s/)[0];
  try {
    const obj = JSON.parse(decodeURIComponent(escape(atob(t))));
    return obj && typeof obj === 'object' ? obj : null;
  } catch {
    return null;
  }
}

export function makeFriendCode(state) {
  const w = weekSummary(state);
  return encode({
    k: 'f',
    id: state.me,
    n: state.settings.name,
    sp: state.plant.species,
    st: stageOf(plantXp(state)),
    wm: w.min,
    ws: w.sun,
    sm: w.studyMin,
    sk: streakOf(state),
    c: state.settings.cheer,
    t: todayKey(),
    // 섬 (4단계): 섬 수, 건물 수, 주민 수, 나라 이름 · 문장
    is: isleCount(state),
    bd: builtCount(state),
    rs: residentCount(state),
    nn: state.island.nation.name,
    ne: state.island.nation.emblem,
  });
}

export function makeGiftCode(state, gift) {
  const gid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return { gid, code: encode({ k: 'g', gid, from: state.me, n: state.settings.name, s: gift.sun, w: gift.water }) };
}

const clamp = (v, max) => Math.min(max, Math.max(0, Math.round(Number(v)) || 0));
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

// 코드를 읽어 안전한 값만 돌려준다. 읽을 수 없으면 null.
export function parseCode(raw) {
  const o = decode(raw);
  if (!o) return null;
  if (o.k === 'f' && typeof o.id === 'string') {
    return {
      kind: 'friend',
      friend: {
        id: text(o.id, 40),
        name: text(o.n, 10) || '친구',
        species: text(o.sp, 20) || 'yggdrasil',
        stage: clamp(o.st, 6),
        weekMin: clamp(o.wm, 5000),
        weekSun: clamp(o.ws, 2000),
        studyMin: clamp(o.sm, 10000),
        streak: clamp(o.sk, 1000),
        cheer: text(o.c, 30),
        updated: text(o.t, 10),
        isles: clamp(o.is, 9),
        buildings: clamp(o.bd, 72),
        residents: clamp(o.rs, 8),
        nation: text(o.nn, 12),
        emblem: text(o.ne, 4),
      },
    };
  }
  if (o.k === 'g' && typeof o.gid === 'string') {
    return {
      kind: 'gift',
      gift: { gid: text(o.gid, 30), from: text(o.from, 40), name: text(o.n, 10) || '친구', sun: clamp(o.s, GIFT_MAX), water: clamp(o.w, GIFT_MAX) },
    };
  }
  // Garmin 운동 (루틴 브리핑이 만든다): a = [[Garmin id, 날짜, 종류, 분, 평균 심박], …]
  if (o.k === 'w' && Array.isArray(o.a)) {
    const types = ACTIVITIES.map((x) => x.id);
    const list = o.a.slice(0, 20).flatMap((w) => {
      if (!Array.isArray(w)) return [];
      const [id, date, type, min, hr] = w;
      const m = Math.round(Number(min));
      const h = Math.round(Number(hr)) || 0;
      if (typeof id !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !types.includes(type)) return [];
      if (!(m >= WORKOUT_MIN_RANGE[0] && m <= WORKOUT_MIN_RANGE[1])) return [];
      return [{ gid: 'gm' + text(id, 24), date, type, min: m, hr: h >= HR_RANGE[0] && h <= HR_RANGE[1] ? h : 0 }];
    });
    return list.length ? { kind: 'workouts', list } : null;
  }
  return null;
}
