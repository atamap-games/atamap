// 最終結果。4つの賞と、予想で取った点の合計の順位を出す。上の3人は表彰台に乗せる。
import { showScreen, showToast, el, openSheet, closeSheet } from './ui.js';
import { totalPoints, awards } from './score.js';
import { playerById } from './game.js';
import { drawResultImage } from './result-image.js';
import { popIn, flyIn, riseUp, landOn, crownDrop, confetti, burstAt, haptic, reduced } from './fx.js';
import { sfx, drumroll, stopDrumroll } from './sound.js';

const sheet = document.getElementById('share');
const sheetPart = (name) => sheet.querySelector(`[data-share="${name}"]`);

const screen = document.querySelector('[data-screen="end"]');
const part = (name) => screen.querySelector(`[data-end="${name}"]`);

let resolveCurrent = null;
let ended = null; // { game, topics }
let image = null; // { blob, url, file, summary }

// 演出のタイマー（画面をはなれたら止める）
let timers = [];
function later(ms, fn) {
  timers.push(window.setTimeout(fn, ms));
}
function clearTimers() {
  timers.forEach((id) => window.clearTimeout(id));
  timers = [];
}

// 表彰台の台の高さ（1位を1としたときの割合）
const PODIUM_HEIGHT = { 1: 1, 2: 0.72, 3: 0.5 };
// 1位の前のドキドキ（ミリ秒）
const PODIUM_DRUM_MS = 900;

/**
 * @param {object} options
 * @param {object} options.game ゲーム
 * @param {object[]} options.topics お題の一覧（結果画像に使う）
 * @param {boolean} [options.canRestart] 「もう一度」を出すか（部屋で遊ぶときはホストだけ）
 * @returns {Promise<'again'|'home'>} 次にすること
 */
export function showEnd({ game, topics, canRestart = true }) {
  clearTimers();
  ended = { game, topics };
  forgetImage();
  part('again').hidden = !canRestart;
  screen.querySelector('[data-action="end-share"]').parentElement.classList.toggle('actions--split', canRestart);
  const totals = totalPoints(game);
  const sorted = [...game.players].sort((a, b) => totals[b.id] - totals[a.id]);
  // 同じ点なら同じ順位
  let rank = 0;
  let last = null;
  const ranked = sorted.map((player, index) => {
    if (totals[player.id] !== last) {
      rank = index + 1;
      last = totals[player.id];
    }
    return { player, rank, points: totals[player.id] };
  });
  const awardList = renderAwards(game);
  const podium = renderPodium(ranked.slice(0, 3));
  const restRows = ranked.slice(3).map(rankRow);
  const body = [awardList, podium];
  if (restRows.length) {
    const rest = el('ol', `ranking ranking--rest${restRows.length > 1 ? ' ranking--two' : ''}`);
    rest.start = 4;
    rest.append(...restRows);
    body.push(rest);
  }
  part('body').replaceChildren(...body);
  showScreen('end');
  ceremony({ awardList, podium, restRows });
  return new Promise((resolve) => {
    resolveCurrent = resolve;
  });
}

// 4位から下の札
function rankRow({ player, rank, points }) {
  const row = el('li', `rank-row${rank === 1 ? ' rank-row--top' : ''}`);
  row.style.setProperty('--player-color', player.color);
  row.append(el('span', 'rank-row__rank', `${rank}位`), el('span', 'rank-row__name', player.name), el('span', 'rank-row__points', `${points}点`));
  return row;
}

// 表彰台（上の3人）。並びは左から 2番目・1番目・3番目。同じ点なら台の高さも同じ
function renderPodium(top) {
  const podium = el('ol', 'podium');
  podium.setAttribute('aria-label', '表彰台');
  top.forEach(({ player, rank, points }, index) => {
    const place = el('li', `podium__place podium__place--${index + 1}`);
    place.dataset.rank = String(rank);
    place.style.setProperty('--player-color', player.color);
    place.style.setProperty('--k', String(PODIUM_HEIGHT[rank] ?? 0.4));
    const who = el('div', 'podium__who');
    who.append(el('span', 'podium__name', player.name), el('span', 'podium__points', `${points}点`));
    const block = el('div', 'podium__block');
    const number = el('span', 'podium__rank', String(rank));
    number.append(el('small', '', '位'));
    block.append(number);
    place.append(who, block);
    podium.append(place);
  });
  return podium;
}

// 演出：4位から下が飛びこむ → 3位・2位の台がせり上がる → ドキドキ → 1位の台と王冠 → 紙ふぶきが噴き上がる → 賞のカード
function ceremony({ awardList, podium, restRows }) {
  const places = [...podium.children];
  const tops = places.filter((place) => place.dataset.rank === '1');
  if (reduced()) {
    tops.forEach((place) => crownDrop(place.querySelector('.podium__who')));
    sfx('fanfare');
    return;
  }
  // 前の画面からの切りかえが終わるころに始める
  let t = 380;
  // 下の順位から1人ずつ
  [...restRows].reverse().forEach((row, i) => {
    flyIn(row, { delay: t + i * 90 });
    later(t + i * 90, () => sfx('rankRow', 0));
  });
  if (restRows.length) t += restRows.length * 90 + 260;
  // 表彰台は、3番目・2番目・1番目の順。1番目の前だけ、ドキドキをはさむ
  const order = [...places].reverse();
  order.forEach((place, i) => {
    const isLast = i === order.length - 1;
    if (isLast && order.length > 1) {
      later(t, () => drumroll(PODIUM_DRUM_MS));
      t += PODIUM_DRUM_MS;
    }
    riseUp(place.querySelector('.podium__block'), { delay: t });
    landOn(place.querySelector('.podium__who'), { delay: t + 280 });
    const at = t;
    later(at, () => (isLast ? (stopDrumroll(), sfx('reveal')) : sfx('rankRow', i + 1)));
    t += 440;
  });
  // 1位（同点なら全員）に王冠が落ちてくる
  const crownAt = t + 120;
  tops.forEach((place, i) => crownDrop(place.querySelector('.podium__who'), { delay: crownAt + i * 120 }));
  later(crownAt + 380, () => {
    haptic([20, 40, 20]);
    sfx('fanfare');
    confetti({ cannon: true, duration: 3400, count: 130 });
    tops.forEach((place) => burstAt(place.querySelector('.podium__block'), { count: 14, spread: 70, stars: true }));
  });
  // 最後に、賞のカードが1枚ずつ出る
  [...awardList.children].forEach((card, i) => popIn(card, { delay: crownAt + 560 + i * 120, from: 'scale(0.4) rotate(-6deg)' }));
}

// 受賞した人の名前。3人以上が同点なら「〇人が同点」とまとめる
function winnerNames(game, ids) {
  if (ids.length >= 3) return `${ids.length}人が同点`;
  return ids.map((id) => playerById(game, id).name).join('・');
}

function renderAwards(game) {
  const { telepathy, mysterious, bestPair, zure } = awards(game);
  const pairText = bestPair.pairs.length >= 2
    ? `${bestPair.pairs.length}組が同点`
    : bestPair.pairs[0].map((id) => playerById(game, id).name).join('＆');
  const cards = [
    {
      key: 'telepathy',
      title: '以心伝心王',
      winner: telepathy.points > 0 ? winnerNames(game, telepathy.playerIds) : '該当なし',
      note: telepathy.points > 0 ? `予想で合計${telepathy.points}点` : 'だれも当たらず',
    },
    {
      key: 'mysterious',
      title: 'ミステリアス賞',
      winner: winnerNames(game, mysterious.playerIds),
      note: `みんなが取れたのは${mysterious.points}点`,
    },
    {
      key: 'pair',
      title: 'ベストペア',
      winner: bestPair.points > 0 ? pairText : '該当なし',
      note: bestPair.points > 0 ? `おたがいに${bestPair.points}点` : 'おたがい当たらず',
    },
    {
      key: 'zure',
      title: '今日のズレ大賞',
      winner: zure ? `「${zure.word}」` : '該当なし',
      note: zure ? `${playerById(game, zure.mainId).name}さん・平均${Math.round(zure.average)}ズレ` : '',
    },
  ];
  const list = el('ul', 'awards');
  list.append(...cards.map(({ key, title, winner, note }) => {
    const card = el('li', `award award--${key}`);
    card.append(el('p', 'award__title', title), el('p', 'award__winner', winner), el('p', 'award__note', note));
    return card;
  }));
  return list;
}

function finish(value) {
  clearTimers();
  stopDrumroll();
  closeSheet('share');
  forgetImage();
  const resolve = resolveCurrent;
  resolveCurrent = null;
  resolve?.(value);
}

function forgetImage() {
  if (image) URL.revokeObjectURL(image.url);
  image = null;
  sheetPart('image').removeAttribute('src');
}

// 公開しているページのアドレス（GitHub Pages で開いているときだけ、投稿の文に入れる）
function siteUrl() {
  return location.hostname.endsWith('github.io') ? `${location.origin}${location.pathname}` : '';
}

// Xの投稿画面を開くリンク（文と #アタマップ を入れておく）
function postUrl(summary) {
  const lines = ['アタマップで遊んだよ！'];
  if (summary) lines.push(`今日のズレ大賞は「${summary.word}」（${summary.mainName}さんのお題「${summary.topicTitle}」）`);
  lines.push('あなたならどこに置く？');
  const params = new URLSearchParams({ text: lines.join('\n'), hashtags: 'アタマップ' });
  const url = siteUrl();
  if (url) params.set('url', url);
  return `https://twitter.com/intent/tweet?${params}`;
}

// 画像をファイルのまま、ほかのアプリ（Xなど）に渡せるか
function canShareFile(file) {
  try {
    return Boolean(navigator.canShare?.({ files: [file] }));
  } catch {
    return false;
  }
}

async function openShare() {
  if (!ended) return;
  openSheet('share');
  if (!image) {
    sheetPart('note').textContent = '画像を作っています…';
    try {
      const { blob, summary } = await drawResultImage(ended.game, ended.topics);
      const file = new File([blob], 'atamap.png', { type: 'image/png' });
      image = { blob, file, summary, url: URL.createObjectURL(blob) };
    } catch (error) {
      console.error(error);
      sheetPart('note').textContent = '画像を作れませんでした';
      return;
    }
  }
  sheetPart('image').src = image.url;
  sheetPart('x').href = postUrl(image.summary);
  const share = canShareFile(image.file);
  sheetPart('save').textContent = share ? '画像を共有（Xなど）' : '画像を保存';
  sheetPart('note').textContent = share
    ? '共有から、Xなどに画像をそのまま送れます'
    : '保存した画像を、Xの投稿につけてね';
}

async function saveImage() {
  if (!image) return;
  if (canShareFile(image.file)) {
    try {
      await navigator.share({ files: [image.file], text: '#アタマップ' });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return; // 共有をやめたとき
    }
  }
  // 共有できないときは、ファイルとして保存する
  const link = el('a');
  link.href = image.url;
  link.download = 'atamap.png';
  document.body.append(link);
  link.click();
  link.remove();
  showToast('画像を保存しました');
}

export const endActions = {
  'end-again': () => finish('again'),
  'end-home': () => finish('home'),
  'end-share': () => openShare(),
  'share-image': () => saveImage(),
  'close-share': () => closeSheet('share'),
};
