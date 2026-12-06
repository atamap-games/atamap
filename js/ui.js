// 画面の切り替えや、お知らせの表示など、どの画面でも使う部品
import { reduced, popIn } from './fx.js';

/**
 * 要素を作る小さな手伝い。
 * @param {string} tag タグ名
 * @param {string} [className] クラス
 * @param {string} [text] 中の文字
 */
export function el(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// 最後に指で触れた場所（画面の切りかえの丸は、そこから広がる）
let lastTouch = null;
window.addEventListener('pointerdown', (event) => {
  lastTouch = { x: event.clientX, y: event.clientY, time: performance.now() };
}, true);

// ---------- ボタン：押すとぷにっとつぶれ、はなすとゴムのように弾んでもどり、白い光が走る ----------
// （光は css の .is-shine。動きを減らす設定のときは、css の :active で沈むだけ）
const PRESSED = 'translateY(4px) scale(1.04, 0.9)';
let pressed = null;
const shineTimers = new WeakMap();

function pressable(target) {
  const button = target instanceof Element ? target.closest('.btn, .icon-btn') : null;
  if (!button || button.disabled || button.classList.contains('btn--text')) return null;
  return button;
}

function spring(button, from) {
  button.animate(
    [
      { transform: from },
      { transform: 'translateY(-2px) scale(0.96, 1.06)', offset: 0.4 },
      { transform: 'scale(1.02, 0.98)', offset: 0.7 },
      { transform: 'none' },
    ],
    { duration: 420, easing: 'ease-out' },
  );
}

function release() {
  if (!pressed) return;
  const { button, squash } = pressed;
  pressed = null;
  squash.cancel();
  spring(button, PRESSED);
}

window.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || reduced()) return;
  const button = pressable(event.target);
  if (!button) return;
  release();
  const squash = button.animate([{ transform: 'none' }, { transform: PRESSED }], { duration: 90, easing: 'ease-out', fill: 'forwards' });
  pressed = { button, squash };
}, true);
window.addEventListener('pointerup', release, true);
window.addEventListener('pointercancel', release, true);

window.addEventListener('click', (event) => {
  if (reduced()) return;
  const button = pressable(event.target);
  if (!button) return;
  // キーボードで押したとき（指やマウスで押していないとき）は、ここで弾ませる
  if (event.detail === 0) spring(button, 'scale(0.96)');
  button.classList.remove('is-shine');
  void button.offsetWidth;
  button.classList.add('is-shine');
  window.clearTimeout(shineTimers.get(button));
  shineTimers.set(button, window.setTimeout(() => button.classList.remove('is-shine'), 500));
}, true);

// 画面の切りかえ：丸が広がる時間と、丸がしぼんで次の画面が出る時間（ミリ秒）
const WIPE_COVER_MS = 260;
const WIPE_OPEN_MS = 420;
let wipe = null;

/**
 * 指定した画面だけを表示する。
 * 画面は index.html の <section data-screen="名前"> で用意する。
 * 画面はすぐに入れかえる（このあとすぐに大きさを測る画面があるため）。
 * 前の画面の写しを上に重ね、その上でマゼンタの丸を広げてから、丸をしぼませて次の画面を見せる。
 * @param {string} name 表示する画面の名前（例：'top'）
 */
export function showScreen(name) {
  const screens = [...document.querySelectorAll('[data-screen]')];
  const current = screens.find((screen) => !screen.hidden);
  const animate = Boolean(current) && current.dataset.screen !== name && !reduced();
  if (animate) startWipe(current);
  screens.forEach((screen) => {
    const show = screen.dataset.screen === name;
    // 丸の切りかえをしないとき（最初に開いたときなど）は、ぽんっと出てくる動きを付ける（css の .is-entering）
    if (show && screen.hidden && !animate) {
      screen.classList.remove('is-entering');
      void screen.offsetWidth;
      screen.classList.add('is-entering');
      window.setTimeout(() => screen.classList.remove('is-entering'), 400);
    }
    if (!show) screen.classList.remove('is-final');
    screen.hidden = !show;
  });
}

// 前の画面の写し（指では触れない）を、画面全体をおおう地の上の、同じ場所に重ねる
function ghostOf(screen) {
  const rect = screen.getBoundingClientRect();
  const copy = screen.cloneNode(true);
  copy.classList.add('screen-ghost__screen');
  copy.classList.remove('is-entering');
  copy.removeAttribute('data-screen');
  copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
  // 打ちかけの文字も写す
  const fields = screen.querySelectorAll('input, textarea');
  copy.querySelectorAll('input, textarea').forEach((field, i) => {
    if (fields[i]) field.value = fields[i].value;
  });
  Object.assign(copy.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  const ghost = el('div', 'screen-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.append(copy);
  screen.parentElement.append(ghost);
  return ghost;
}

function endWipe() {
  if (!wipe) return;
  wipe.ghost.remove();
  wipe.cover.remove();
  wipe = null;
}

function startWipe(current) {
  endWipe();
  const ghost = ghostOf(current);
  const cover = el('div', 'screen-wipe');
  cover.setAttribute('aria-hidden', 'true');
  document.body.append(cover);
  const mine = { ghost, cover };
  wipe = mine;
  // 押したところから丸が広がる（少し前に触れていなければ、画面のまん中から）
  const touched = lastTouch && performance.now() - lastTouch.time < 1500;
  const x = touched ? `${lastTouch.x}px` : '50%';
  const y = touched ? `${lastTouch.y}px` : '50%';
  cover.animate(
    [{ clipPath: `circle(0% at ${x} ${y})` }, { clipPath: `circle(150% at ${x} ${y})` }],
    { duration: WIPE_COVER_MS, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' },
  ).finished.then(() => {
    if (wipe !== mine) return;
    ghost.remove();
    return cover.animate(
      [{ clipPath: 'circle(150% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 12%)' }],
      { duration: WIPE_OPEN_MS, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
    ).finished;
  }).catch(() => {}).finally(() => {
    if (wipe === mine) endWipe();
  });
}

let toastTimer = 0;

/**
 * 画面の下に短いお知らせを出す。少したつと自動で消える。
 * @param {string} message 表示する文
 * @param {number} [duration=2600] 表示しておく時間（ミリ秒）
 */
export function showToast(message, duration = 2600) {
  const toast = document.querySelector('.toast');
  if (!toast) return;

  toast.textContent = message;
  // 続けて押されたときも、毎回出し直して時間を数え直す
  toast.hidden = true;
  void toast.offsetWidth;
  toast.hidden = false;

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, duration);
}

/**
 * 別窓（<dialog class="sheet">）を開く。外側の暗いところを押しても閉じる。
 * @param {string} id 別窓の id
 */
export function openSheet(id) {
  const sheet = document.getElementById(id);
  if (!sheet || sheet.open) return;
  if (!sheet.dataset.ready) {
    sheet.dataset.ready = '1';
    sheet.addEventListener('click', (event) => {
      // 別窓の外（暗いところ）を押したとき
      if (event.target === sheet) sheet.close();
    });
  }
  sheet.showModal();
  // まん中から、ゼリーのようにぷにっと伸び縮みして広がる。中身は少しずつずらして出す
  if (reduced()) return;
  sheet.animate(
    [
      { transform: 'scale(0.2)', opacity: 0 },
      { transform: 'scale(1.08, 0.92)', opacity: 1, offset: 0.45 },
      { transform: 'scale(0.96, 1.04)', offset: 0.7 },
      { transform: 'scale(1.01, 0.99)', offset: 0.86 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 560, easing: 'ease-out' },
  );
  [...sheet.querySelectorAll('.sheet__body > :not([hidden])')].slice(0, 8)
    .forEach((item, i) => popIn(item, { delay: 200 + i * 45, from: 'scale(0.6)' }));
}

/** 別窓を閉じる */
export function closeSheet(id) {
  document.getElementById(id)?.close();
}
