// 演出の部品：はじける粒・波紋・ハンコ・紙ふぶき・ぽんっと出る動き。
// スマホが「動きを減らす」設定のときは、何もしない。
// どれも画面のじゃまをしない（指の操作をさえぎらない）ように作る。

const COLORS = ['#E5007F', '#19B4F0', '#FFFFFF', '#6E36E0', '#FFD60A'];

/** 動きを減らす設定になっているか */
export function reduced() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

let layer = null;

function fxLayer() {
  if (!layer || !layer.isConnected) {
    layer = document.createElement('div');
    layer.className = 'fx-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
  }
  return layer;
}

/**
 * 画面の (x, y) から、色つきの粒がはじける。
 * @param {number} x 画面の左からの位置（px）
 * @param {number} y 画面の上からの位置（px）
 * @param {object} [options]
 * @param {number} [options.count] 粒の数
 * @param {number} [options.spread] 飛ぶ距離（px）
 * @param {boolean} [options.stars] 星の形もまぜる
 */
export function burst(x, y, { count = 12, spread = 60, stars = false } = {}) {
  if (reduced()) return;
  const root = fxLayer();
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('span');
    const star = stars && i % 2 === 0;
    bit.className = `fx-bit${star ? ' fx-bit--star' : ''}`;
    const size = star ? 14 : 8 + Math.random() * 6;
    bit.style.width = bit.style.height = `${size}px`;
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    bit.style.background = COLORS[i % COLORS.length];
    root.append(bit);
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const distance = spread * (0.6 + Math.random() * 0.6);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    bit.animate(
      [
        { transform: 'translate(0, 0) scale(0.4) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(1) rotate(${Math.random() * 180}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx * 1.15}px, ${dy * 1.15 + 18}px) scale(0.6)`, opacity: 0 },
      ],
      { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
    ).finished.then(() => bit.remove(), () => bit.remove());
  }
}

/** 要素のまんなかから、粒がはじける */
export function burstAt(element, options) {
  if (!element || reduced()) return;
  const rect = element.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, options);
}

/**
 * マップの上の場所に、波紋を出す（ワードを置いたとき）。
 * @param {HTMLElement} map マップ
 * @param {{ x: number, y: number }} pos マップの座標（0〜100）
 */
export function ripple(map, pos, size = 64) {
  if (reduced() || !map) return;
  const ring = document.createElement('span');
  ring.className = 'fx-ripple';
  ring.style.left = `${pos.x}%`;
  ring.style.top = `${pos.y}%`;
  map.append(ring);
  ring.animate(
    [
      { width: '0px', height: '0px', margin: '0px', opacity: 0.9 },
      { width: `${size}px`, height: `${size}px`, margin: `${-size / 2}px 0 0 ${-size / 2}px`, opacity: 0 },
    ],
    { duration: 520, easing: 'ease-out' },
  ).finished.then(() => ring.remove(), () => ring.remove());
}

/**
 * マップの上の場所から、小さな土ぼこりが左右に立つ（ピンが着地したとき）。
 * @param {HTMLElement} map マップ
 * @param {{ x: number, y: number }} pos マップの座標（0〜100）
 */
export function dust(map, pos) {
  if (reduced() || !map) return;
  for (let i = 0; i < 6; i++) {
    const bit = document.createElement('span');
    bit.className = 'fx-dust';
    bit.style.left = `${pos.x}%`;
    bit.style.top = `${pos.y}%`;
    map.append(bit);
    const dir = i < 3 ? -1 : 1;
    const dx = dir * (12 + (i % 3) * 9);
    const dy = -4 - (i % 3) * 3;
    bit.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 0.9, offset: 0.5 },
        { transform: `translate(calc(-50% + ${dx * 1.3}px), calc(-50% + ${dy + 2}px)) scale(0.3)`, opacity: 0 },
      ],
      { duration: 440, easing: 'ease-out' },
    ).finished.then(() => bit.remove(), () => bit.remove());
  }
}

/**
 * ワードを置いたとき：少し上から落ちてきて、着地でぺたっとつぶれて弾む。名札はあとから弾む。
 * @param {HTMLElement} pin ピン（大きさ0の入れ物。点の場所が中心）
 * @param {HTMLElement} map マップ
 * @param {{ x: number, y: number }} pos マップの座標（0〜100）
 */
export function landPin(pin, map, pos) {
  if (!pin || reduced()) return;
  pin.animate(
    [
      { transform: 'translateY(-46px) scale(0.85, 1.25)', opacity: 0 },
      { transform: 'translateY(0) scale(0.85, 1.2)', opacity: 1, offset: 0.42, easing: 'ease-out' },
      { transform: 'scale(1.35, 0.7)', offset: 0.58 },
      { transform: 'scale(0.9, 1.12)', offset: 0.74 },
      { transform: 'scale(1.04, 0.97)', offset: 0.88 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 620, easing: 'ease-in' },
  );
  pin.querySelector('.pin__label')?.animate(
    [{ scale: '0.6', rotate: '-10deg' }, { scale: '1.1', rotate: '4deg', offset: 0.6 }, { scale: '1', rotate: '0deg' }],
    { duration: 380, delay: 300, easing: 'ease-out' },
  );
  window.setTimeout(() => {
    dust(map, pos);
    ripple(map, pos, 50);
  }, 260);
}

/**
 * ドラッグで動かしたワードを離したとき：持ち上げていたピンが、ぎゅっとつぶれて着地する。
 * @param {HTMLElement} pin ピン
 * @param {HTMLElement} map マップ
 * @param {{ x: number, y: number }} pos マップの座標（0〜100）
 */
export function dropPin(pin, map, pos) {
  if (!pin || reduced()) return;
  pin.animate(
    [
      { transform: 'translateY(-6px) scale(1.2)' },
      { transform: 'scale(1.3, 0.78)', offset: 0.3 },
      { transform: 'scale(0.92, 1.08)', offset: 0.6 },
      { transform: 'none' },
    ],
    { duration: 420, easing: 'ease-out' },
  );
  ripple(map, pos, 50);
}

/**
 * ドラッグで持ち上げたピン（指についてくる写し）を、元の場所からふわっと浮かせる。
 * @param {HTMLElement} ghost 指についてくるピン
 * @param {number} lift 指より上に出している高さ（px）。その分だけ下から持ち上げる
 */
export function liftPin(ghost, lift) {
  if (!ghost || reduced()) return;
  ghost.animate(
    [{ translate: `0 ${lift}px`, scale: '1' }, { translate: '0 -6px', scale: '1.2' }],
    { duration: 180, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.3)' },
  );
}

/**
 * ぽんっと大きくなって出てくる。
 * @param {Element} element
 * @param {object} [options]
 * @param {number} [options.delay] 始まるまでの時間（ミリ秒）
 * @param {string} [options.from] はじめの大きさなど（transform の書き方）
 * @param {string} [options.base] もともと付いている位置ずらし（例：'translate(-50%, -50%)'）
 */
export function popIn(element, { delay = 0, from = 'scale(0.3)', base = '' } = {}) {
  if (!element || reduced()) return;
  element.animate(
    [
      { transform: `${base} ${from}`, opacity: 0 },
      { transform: `${base} scale(1.12)`, opacity: 1, offset: 0.65 },
      { transform: `${base} scale(1)`, opacity: 1 },
    ],
    { duration: 460, delay, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.3)', fill: 'backwards' },
  );
}

/**
 * 見出しの大きな文字が、ゴムのように横に伸びたり縦に伸びたりしてから止まる（びよーん）。
 * @param {Element} element
 * @param {object} [options]
 * @param {number} [options.delay] 始まるまでの時間（ミリ秒）
 */
export function rubberIn(element, { delay = 0 } = {}) {
  if (!element || reduced()) return;
  element.animate(
    [
      { transform: 'scale(0.3)', opacity: 0 },
      { transform: 'scale(1.35, 0.65)', opacity: 1, offset: 0.3 },
      { transform: 'scale(0.8, 1.2)', offset: 0.45 },
      { transform: 'scale(1.12, 0.88)', offset: 0.6 },
      { transform: 'scale(0.96, 1.04)', offset: 0.78 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 780, delay, easing: 'ease-out', fill: 'backwards' },
  );
}

/**
 * 予想のピンが、地面からにょきっと生える（点が伸びて、名札が下からぴょこっと顔を出す）。
 * @param {HTMLElement} pin ピン
 * @param {HTMLElement} map マップ
 * @param {{ x: number, y: number }} pos マップの座標（0〜100）
 */
export function sproutPin(pin, map, pos) {
  if (!pin || reduced()) return;
  const origin = '50% 100%';
  pin.querySelector('.pin__dot')?.animate(
    [
      { transform: 'scale(0.3, 0)', transformOrigin: origin },
      { transform: 'scale(0.8, 1.6)', transformOrigin: origin, offset: 0.4 },
      { transform: 'scale(1.2, 0.8)', transformOrigin: origin, offset: 0.62 },
      { transform: 'scale(0.95, 1.05)', transformOrigin: origin, offset: 0.82 },
      { transform: 'none', transformOrigin: origin },
    ],
    { duration: 520, easing: 'ease-out' },
  );
  // 名札は位置合わせに transform を使っているので、translate と scale で動かす
  pin.querySelector('.pin__label')?.animate(
    [
      { translate: '0 12px', scale: '0.3', opacity: 0 },
      { translate: '0 -5px', scale: '1.08', opacity: 1, offset: 0.6 },
      { translate: '0 0', scale: '1', opacity: 1 },
    ],
    { duration: 420, delay: 140, easing: 'ease-out', fill: 'backwards' },
  );
  ripple(map, pos, 34);
}

/** 答えが落ちてきて、マップに着地するまでの時間（ミリ秒）。音などはこの時間に合わせる */
export const ANSWER_IMPACT_MS = 265;

/**
 * 主役の答えが、勢いよく落ちてきてドーン！マップがへこみ、白く光って衝撃の輪が広がり、輪がはじけるように出る。
 * @param {HTMLElement} pin 答えのピン
 * @param {HTMLElement} map マップ
 * @param {{ x: number, y: number }} pos 答えの場所（0〜100）
 * @returns {number} 着地するまでの時間（ミリ秒）。動きを減らす設定のときは 0
 */
export function answerDrop(pin, map, pos) {
  if (!pin || !map || reduced()) return 0;
  pin.animate(
    [
      { transform: 'translateY(-160px) scale(0.8, 1.3)', opacity: 0 },
      { transform: 'translateY(0) scale(0.8, 1.3)', opacity: 1, offset: 0.4, easing: 'ease-out' },
      { transform: 'scale(1.45, 0.62)', offset: 0.52 },
      { transform: 'scale(0.9, 1.12)', offset: 0.7 },
      { transform: 'scale(1.03, 0.98)', offset: 0.86 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 660, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
  );
  const rings = [...map.querySelectorAll('.ring')];
  const base = 'translate(-50%, -50%)';
  // 輪は着地してから出す（それまでは見せない）
  rings.forEach((ring, i) => ring.animate(
    [
      { transform: `${base} scale(0)`, opacity: 0 },
      { transform: `${base} scale(1.25)`, opacity: 1, offset: 0.55 },
      { transform: `${base} scale(1)`, opacity: 1 },
    ],
    { duration: 380, delay: ANSWER_IMPACT_MS + 60 + i * 80, easing: 'ease-out', fill: 'backwards' },
  ));
  window.setTimeout(() => {
    if (!map.isConnected) return;
    map.animate(
      [
        { transform: 'none', transformOrigin: '50% 100%' },
        { transform: 'scale(1.03, 0.95)', transformOrigin: '50% 100%', offset: 0.3 },
        { transform: 'scale(0.99, 1.01)', transformOrigin: '50% 100%', offset: 0.65 },
        { transform: 'none', transformOrigin: '50% 100%' },
      ],
      { duration: 340, easing: 'ease-out' },
    );
    const flash = document.createElement('span');
    flash.className = 'fx-flash';
    map.append(flash);
    flash.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' })
      .finished.then(() => flash.remove(), () => flash.remove());
    const shock = document.createElement('span');
    shock.className = 'fx-shock';
    shock.style.left = `${pos.x}%`;
    shock.style.top = `${pos.y}%`;
    shock.style.width = shock.style.height = `${Math.round(map.clientWidth * 1.4)}px`;
    map.append(shock);
    shock.animate(
      [{ transform: 'translate(-50%, -50%) scale(0)', opacity: 0.9 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }],
      { duration: 650, easing: 'ease-out' },
    ).finished.then(() => shock.remove(), () => shock.remove());
    burstAt(pin.querySelector('.pin__dot'), { count: 24, spread: 95, stars: true });
  }, ANSWER_IMPACT_MS);
  return ANSWER_IMPACT_MS;
}

/**
 * 札が、くるっと裏返って中身が変わる（点数の札）。
 * @param {HTMLElement} element 札
 * @param {() => void} change 裏返った瞬間に、中身を変える関数
 * @param {number} [delay] 始まるまでの時間（ミリ秒）
 * @returns {number} 終わるまでの時間（ミリ秒）
 */
export function flipTo(element, change, delay = 0) {
  if (!element || reduced()) {
    change();
    return 0;
  }
  const HALF = 150;
  window.setTimeout(() => {
    element.animate(
      [{ transform: 'perspective(300px) rotateX(0deg)' }, { transform: 'perspective(300px) rotateX(90deg)' }],
      { duration: HALF, easing: 'ease-in' },
    );
    window.setTimeout(() => {
      change();
      element.animate(
        [
          { transform: 'perspective(300px) rotateX(-90deg)' },
          { transform: 'perspective(300px) rotateX(14deg)', offset: 0.7 },
          { transform: 'none' },
        ],
        { duration: 300, easing: 'ease-out' },
      );
    }, HALF);
  }, delay);
  return delay + HALF + 300;
}

/** 右から勢いよく飛びこんで、ななめにかたむいてからガタッと止まる（順位の行） */
export function flyIn(element, { delay = 0 } = {}) {
  if (!element || reduced()) return;
  element.animate(
    [
      { transform: 'translateX(130%) skewX(-16deg)' },
      { transform: 'translateX(-6%) skewX(9deg)', offset: 0.55 },
      { transform: 'translateX(2%) skewX(-3deg)', offset: 0.78 },
      { transform: 'none' },
    ],
    { duration: 460, delay, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'backwards' },
  );
  element.animate(
    [{ translate: '0 0' }, { translate: '0 2px' }, { translate: '0 -1px' }, { translate: '0 0' }],
    { duration: 140, delay: delay + 330 },
  );
}

/** ハンコのように、大きい所からどんっと押される（見出しの文字） */
export function stampIn(element, { delay = 0 } = {}) {
  if (!element || reduced()) return;
  element.animate(
    [{ transform: 'scale(3)', opacity: 0 }, { transform: 'scale(0.9)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }],
    { duration: 380, delay, easing: 'ease-in', fill: 'backwards' },
  );
}

const CROWN_SVG = '<svg viewBox="0 0 30 24" aria-hidden="true"><path d="M2 8l7 6 6-12 6 12 7-6-3 15H5z" fill="#FFD60A" stroke="#161616" stroke-width="2" stroke-linejoin="round"/><circle cx="15" cy="16" r="2.5" fill="#E5007F"/></svg>';

/**
 * 1位の札に、王冠が上から落ちてきて乗る。王冠は札に残す。
 * @param {HTMLElement} row 1位の札（position: relative にしておく）
 * @param {object} [options]
 * @param {number} [options.delay] 落ちはじめるまでの時間（ミリ秒）
 */
export function crownDrop(row, { delay = 0 } = {}) {
  if (!row) return;
  row.querySelector('.fx-crown')?.remove();
  const crown = document.createElement('span');
  crown.className = 'fx-crown';
  crown.innerHTML = CROWN_SVG;
  row.append(crown);
  if (reduced()) return;
  crown.animate(
    [
      { transform: 'translateY(-90px) rotate(-40deg)', opacity: 0 },
      { transform: 'translateY(0) rotate(10deg)', opacity: 1, offset: 0.6, easing: 'ease-out' },
      { transform: 'translateY(-6px) rotate(-6deg)', offset: 0.8 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 640, delay, easing: 'ease-in', fill: 'backwards' },
  );
  window.setTimeout(() => {
    if (!crown.isConnected) return;
    const rect = crown.getBoundingClientRect();
    sparkle(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }, delay + 420);
}

/** 星がきらきらと、そこに出ては消える */
export function sparkle(x, y, { count = 6, radius = 26 } = {}) {
  if (reduced()) return;
  const root = fxLayer();
  for (let i = 0; i < count; i++) {
    const star = document.createElement('span');
    star.className = 'fx-bit fx-bit--star';
    star.style.width = star.style.height = '14px';
    star.style.left = `${x + Math.cos(i * 2.4) * radius * (0.6 + (i % 3) * 0.25)}px`;
    star.style.top = `${y + Math.sin(i * 2.4) * radius * (0.6 + (i % 2) * 0.4)}px`;
    star.style.background = i % 2 ? '#FFFFFF' : '#FFD60A';
    root.append(star);
    star.animate(
      [
        { transform: 'scale(0) rotate(0deg)', opacity: 1 },
        { transform: 'scale(1.2) rotate(90deg)', opacity: 1, offset: 0.5 },
        { transform: 'scale(0) rotate(180deg)', opacity: 0 },
      ],
      { duration: 700, delay: i * 90, easing: 'ease-out', fill: 'backwards' },
    ).finished.then(() => star.remove(), () => star.remove());
  }
}

/** 上から落ちてきて、はねる（答え合わせの、主役の答え） */
export function dropIn(element, { delay = 0 } = {}) {
  if (!element || reduced()) return;
  element.animate(
    [
      { transform: 'translateY(-120px)', opacity: 0 },
      { transform: 'translateY(0)', opacity: 1, offset: 0.55 },
      { transform: 'translateY(-14px)', offset: 0.75 },
      { transform: 'translateY(0)' },
    ],
    { duration: 700, delay, easing: 'ease-out', fill: 'backwards' },
  );
}

/** 下から台がせり上がって、少し伸びすぎてからもどる（表彰台） */
export function riseUp(element, { delay = 0 } = {}) {
  if (!element || reduced()) return;
  element.animate(
    [
      { transform: 'scaleY(0)' },
      { transform: 'scaleY(1.08)', offset: 0.7 },
      { transform: 'none' },
    ],
    { duration: 420, delay, easing: 'ease-out', fill: 'backwards' },
  );
}

/** 上から落ちてきて、とんっと乗る（表彰台の名札） */
export function landOn(element, { delay = 0 } = {}) {
  if (!element || reduced()) return;
  element.animate(
    [
      { transform: 'translateY(-30px)', opacity: 0 },
      { transform: 'translateY(3px) scale(1.06, 0.9)', opacity: 1, offset: 0.7 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 360, delay, easing: 'ease-out', fill: 'backwards' },
  );
}

/** 横からすべりこむ（順位やまとめの行） */
export function slideIn(element, { delay = 0 } = {}) {
  if (!element || reduced()) return;
  element.animate(
    [
      { transform: 'translateX(-30px)', opacity: 0 },
      { transform: 'translateX(4px)', opacity: 1, offset: 0.7 },
      { transform: 'translateX(0)', opacity: 1 },
    ],
    { duration: 420, delay, easing: 'ease-out', fill: 'backwards' },
  );
}

/**
 * 待合室に入ってきた人の名札：右からすべりこんで、あいさつするようにゆらゆら。色の点から輪が広がる。
 * @param {HTMLElement} chip 名札（.member）
 * @param {object} [options]
 * @param {number} [options.delay] 始まるまでの時間（ミリ秒）
 */
export function slideWave(chip, { delay = 0 } = {}) {
  if (!chip || reduced()) return;
  chip.animate(
    [{ transform: 'translateX(150px)', opacity: 0 }, { transform: 'translateX(-5px)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }],
    { duration: 420, delay, easing: 'ease-out', fill: 'backwards' },
  );
  chip.animate(
    [{ rotate: '0deg' }, { rotate: '-8deg' }, { rotate: '7deg' }, { rotate: '-5deg' }, { rotate: '3deg' }, { rotate: '0deg' }],
    { duration: 650, delay: delay + 420, easing: 'ease-in-out' },
  );
  window.setTimeout(() => ringFrom(chip.querySelector('.member__dot')), delay + 420);
}

// 小さな点から、同じ色の輪が広がって消える
function ringFrom(dot) {
  if (!dot || !dot.isConnected) return;
  const rect = dot.getBoundingClientRect();
  if (!rect.width) return;
  const ring = document.createElement('span');
  ring.className = 'fx-ring';
  ring.style.left = `${rect.left + rect.width / 2}px`;
  ring.style.top = `${rect.top + rect.height / 2}px`;
  ring.style.borderColor = getComputedStyle(dot).backgroundColor;
  fxLayer().append(ring);
  ring.animate(
    [{ transform: 'translate(-50%, -50%) scale(0.3)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }],
    { duration: 620, easing: 'ease-out' },
  ).finished.then(() => ring.remove(), () => ring.remove());
}

/** ぶるっとふるえる */
export function shake(element) {
  if (!element || reduced()) return;
  element.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-6px) rotate(-2deg)' },
      { transform: 'translateX(6px) rotate(2deg)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 380, easing: 'ease-in-out' },
  );
}

/** 数字などを、少しだけ大きくしてもどす（残り時間が1秒へったとき） */
export function bump(element) {
  if (!element || reduced()) return;
  element.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
}

/**
 * マップの上に、ハンコをどんっと押す（ロックしたとき）。
 * @param {HTMLElement} container ハンコを押す場所（マップ）
 * @param {string} text ハンコの文字
 */
export function stamp(container, text) {
  if (!container) return;
  container.querySelector('.fx-stamp')?.remove();
  const mark = document.createElement('span');
  mark.className = 'fx-stamp';
  mark.textContent = text;
  mark.setAttribute('aria-hidden', 'true');
  container.append(mark);
  if (reduced()) return;
  // 勢いよく落ちてきて、どんっと押される
  const base = 'translate(-50%, -50%) rotate(-12deg)';
  mark.animate(
    [
      { transform: `${base} scale(3.2)`, opacity: 0 },
      { transform: `${base} scale(0.85)`, opacity: 1, offset: 0.5, easing: 'ease-out' },
      { transform: `${base} scale(1.08)`, offset: 0.72 },
      { transform: `${base} scale(1)`, opacity: 1 },
    ],
    { duration: 520, easing: 'cubic-bezier(0.55, 0, 0.9, 0.4)' },
  );
  window.setTimeout(() => {
    if (!mark.isConnected) return;
    // マップがゆれて、衝撃の輪とインクのしぶきが広がり、星がはじける
    container.animate(
      [{ transform: 'none' }, { transform: 'translateY(5px) scale(1.02, 0.97)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(1px)' }, { transform: 'none' }],
      { duration: 320, easing: 'ease-out' },
    );
    const width = container.clientWidth;
    const shock = document.createElement('span');
    shock.className = 'fx-shock';
    shock.style.width = shock.style.height = `${Math.round(width * 1.3)}px`;
    container.append(shock);
    shock.animate(
      [{ transform: 'translate(-50%, -50%) scale(0)', opacity: 0.9 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }],
      { duration: 600, easing: 'ease-out' },
    ).finished.then(() => shock.remove(), () => shock.remove());
    for (let i = 0; i < 8; i++) {
      const drop = document.createElement('span');
      drop.className = 'fx-splat';
      const angle = i * 0.8;
      const far = width * (0.24 + (i % 3) * 0.05);
      drop.style.left = `calc(50% + ${Math.round(Math.cos(angle) * far)}px)`;
      drop.style.top = `calc(50% + ${Math.round(Math.sin(angle) * far * 0.7)}px)`;
      drop.style.width = drop.style.height = `${8 + (i % 3) * 4}px`;
      container.append(drop);
      drop.animate(
        [{ transform: 'translate(-50%, -50%) scale(0)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.2)', opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }],
        { duration: 700, easing: 'ease-out' },
      ).finished.then(() => drop.remove(), () => drop.remove());
    }
    const rect = container.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2, { count: 16, spread: 100, stars: true });
  }, 260);
}

/**
 * 紙ふぶき（最終結果）。ふつうは上から降らせる。
 * cannon のときは、画面の下の左右のすみから噴き上がって、ひらひら落ちてくる。
 */
export function confetti({ duration = 2600, count = 110, cannon = false } = {}) {
  if (reduced()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-confetti';
  canvas.setAttribute('aria-hidden', 'true');
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  // 噴き上げるとき：画面の高さの6〜9割まで届く速さにする
  const gravity = cannon ? 0.28 : 0.04;
  const launch = Math.sqrt(2 * gravity * height);
  const pieces = Array.from({ length: count }, (_, i) => {
    const base = {
      w: 7 + Math.random() * 7,
      h: 10 + Math.random() * 8,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.3,
      color: COLORS[i % COLORS.length],
    };
    if (!cannon) {
      return { ...base, x: Math.random() * width, y: -20 - Math.random() * height * 0.6, vx: (Math.random() - 0.5) * 2.2, vy: 2 + Math.random() * 3 };
    }
    const left = i % 2 === 0;
    const vy = -launch * (0.78 + Math.random() * 0.17);
    // てっぺんに着くまでに、横へ画面の幅の1〜5割ほど進む
    const vx = (left ? 1 : -1) * (width * (0.1 + Math.random() * 0.4)) / (-vy / gravity);
    return { ...base, x: left ? -6 : width + 6, y: height + 10, vx, vy, delay: Math.random() * 160 };
  });
  const start = performance.now();
  let before = start;
  function frame(now) {
    const t = now - start;
    // 画面の書きかえが速い機種でも、同じ速さで動くようにする
    const step = Math.min(3, (now - before) / (1000 / 60));
    before = now;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = t > duration - 500 ? Math.max(0, (duration - t) / 500) : 1;
    for (const p of pieces) {
      if (p.delay && t < p.delay) continue;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vy += gravity * step;
      // 噴き上がったあとは、ゆっくりひらひら落ちる
      if (cannon && p.vy > 2.2) {
        p.vy = 2.2;
        p.vx = p.vx * 0.97 + Math.sin((t + p.w * 90) / 260) * 0.12;
      }
      p.angle += p.spin * step;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (t < duration) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}

/** スマホを短くふるわせる（できる機種だけ） */
export function haptic(pattern = 10) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // ふるえなくても困らない
  }
}

/**
 * 答え合わせのスポットライトを、なめらかな曲線でマップの上をめぐらせる。
 * 答えの場所とは関係なく、みんなの予想とランダムな場所を通る（止まる場所で答えが先にわからないように）。
 * 終わりに近づくほど、ゆっくりになる。
 * @param {HTMLElement} spot 動かすスポットライト（left・top を % で入れる）
 * @param {{ x: number, y: number }[]} guesses みんなの予想の場所（0〜100）
 * @param {number} [total] めぐる時間（ミリ秒）
 * @returns {() => void} とちゅうで止める関数
 */
// 次に通る場所としてよいか：前の場所から少しはなれていて、来た向きと逆もどりしない（角ばった動きにしない）
function goodNext(points, pos) {
  const last = points.at(-1);
  if (!last) return true;
  if (Math.hypot(pos.x - last.x, pos.y - last.y) < 22) return false;
  const before = points.at(-2);
  if (!before) return true;
  const a = Math.atan2(last.y - before.y, last.x - before.x);
  const b = Math.atan2(pos.y - last.y, pos.x - last.x);
  let turn = Math.abs(a - b);
  if (turn > Math.PI) turn = 2 * Math.PI - turn;
  return turn < (Math.PI * 100) / 180;
}

export function moveSpotlight(spot, guesses, total = 5000) {
  // 通る場所：1秒に2か所くらい（前の半分くらいの速さ）。となりの場所とは、少しはなす
  const count = Math.max(4, Math.round((total / 1000) * 2));
  const points = [];
  for (let i = 0; i <= count; i++) {
    let pos;
    let tries = 0;
    do {
      pos = guesses.length && Math.random() < 0.45
        ? guesses[Math.floor(Math.random() * guesses.length)]
        : { x: 12 + Math.random() * 76, y: 12 + Math.random() * 76 };
      tries += 1;
    } while (tries < 40 && !goodNext(points, pos));
    points.push(pos);
  }
  // 点をなめらかにつなぐ曲線（カトマル－ロム）。曲線はマップの中に収める
  const at = (u) => {
    const seg = Math.min(points.length - 2, Math.floor(u * (points.length - 1)));
    const t = u * (points.length - 1) - seg;
    const p0 = points[Math.max(0, seg - 1)];
    const p1 = points[seg];
    const p2 = points[seg + 1];
    const p3 = points[Math.min(points.length - 1, seg + 2)];
    const curve = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const clampPos = (v) => Math.min(94, Math.max(6, v));
    return { x: clampPos(curve(p0.x, p1.x, p2.x, p3.x)), y: clampPos(curve(p0.y, p1.y, p2.y, p3.y)) };
  };
  const start = performance.now();
  let frame = 0;
  const step = (now) => {
    // 最初のコマの時刻は、動かしはじめより少し前のことがあるので、0〜1 に収める
    const t = Math.min(1, Math.max(0, (now - start) / total));
    // だんだんゆっくり
    const pos = at(1 - (1 - t) ** 1.5);
    spot.style.left = `${pos.x}%`;
    spot.style.top = `${pos.y}%`;
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
