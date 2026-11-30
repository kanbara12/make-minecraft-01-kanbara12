// The screen furniture: shard count and pips, the draining light, hearts, both altar meters, the
// hotbar built from the block list, the crosshair, the toast line, and the title, win and lose
// screens. It only reads the numbers it is handed and writes them into the page.
import { ALTAR_NEED, BLOCKS, HEART_MAX, HOTBAR, SHARD_GOAL } from './config.js';

function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function createHud() {
  const byId = (id) => document.getElementById(id);
  const hud = byId('hud');
  const title = byId('title');
  const win = byId('win');
  const lose = byId('lose');
  const loseReason = byId('lose-reason');
  const winStats = byId('win-stats');
  const shardCount = byId('shard-count');
  const shardTotal = document.createElement('span');
  shardTotal.textContent = `/ ${SHARD_GOAL}`;
  const pipRow = byId('shard-pips');
  const lightTime = byId('light-time');
  const lightFill = byId('light-fill');
  const lightPlate = byId('light-plate');
  const heartRow = byId('hearts');
  const altarLabels = [byId('altar-0'), byId('altar-1')];
  const hotbar = byId('hotbar');
  const toastEl = byId('toast');

  const pips = [];
  for (let i = 0; i < SHARD_GOAL; i += 1) {
    const pip = document.createElement('i');
    pipRow.append(pip);
    pips.push(pip);
  }

  const hearts = [];
  for (let i = 0; i < HEART_MAX; i += 1) {
    const heart = document.createElement('b');
    heart.textContent = '♥';
    heartRow.append(heart);
    hearts.push(heart);
  }

  const slots = HOTBAR.map((id, i) => {
    const block = BLOCKS[id];
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.style.setProperty('--swatch', block.base);
    const key = document.createElement('em');
    key.textContent = String(i + 1);
    slot.append(key, block.label);
    hotbar.append(slot);
    return slot;
  });

  const last = { shards: -1, hearts: -1, slot: -1, clock: '', fill: -1, altars: [-1, -1], low: null };
  let toastTimer = 0;

  function update(view) {
    if (view.shards !== last.shards) {
      last.shards = view.shards;
      shardCount.textContent = `${view.shards} `;
      shardCount.append(shardTotal);
      pips.forEach((pip, i) => pip.classList.toggle('on', i < view.shards));
    }
    if (view.hearts !== last.hearts) {
      last.hearts = view.hearts;
      hearts.forEach((heart, i) => { heart.style.opacity = i < view.hearts ? '1' : '0.2'; });
    }
    if (view.slot !== last.slot) {
      last.slot = view.slot;
      slots.forEach((slot, i) => slot.classList.toggle('on', i === view.slot));
    }
    const clock = formatClock(view.light);
    if (clock !== last.clock) {
      last.clock = clock;
      lightTime.textContent = clock;
    }
    const fill = Math.round((view.light / view.lightMax) * 100);
    if (fill !== last.fill) {
      last.fill = fill;
      lightFill.style.width = `${fill}%`;
    }
    const low = view.light <= 45;
    if (low !== last.low) {
      last.low = low;
      lightPlate.classList.toggle('low', low);
      document.body.classList.toggle('urgent', low);
    }
    for (let i = 0; i < 2; i += 1) {
      if (view.altars[i] !== last.altars[i]) {
        last.altars[i] = view.altars[i];
        altarLabels[i].textContent = `${view.altars[i]} / ${ALTAR_NEED}`;
      }
    }
  }

  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 1700);
  }

  /** Show one screen: 'title', 'play', 'win', 'lose'. */
  function show(which) {
    title.hidden = which !== 'title';
    win.hidden = which !== 'win';
    lose.hidden = which !== 'lose';
    hud.hidden = which !== 'play';
  }

  function setLoseReason(text) {
    loseReason.textContent = text;
  }

  function setWinStats(text) {
    winStats.textContent = text;
  }

  function bind(handlers) {
    // Blur after a click: a focused button would otherwise catch the next Space as a press of
    // itself, and Space is jump.
    const press = (handler) => (event) => {
      event.currentTarget.blur();
      handler();
    };
    byId('start').addEventListener('click', press(handlers.start));
    byId('win-restart').addEventListener('click', press(handlers.restart));
    byId('lose-restart').addEventListener('click', press(handlers.restart));
  }

  return { update, toast, show, bind, setLoseReason, setWinStats };
}
