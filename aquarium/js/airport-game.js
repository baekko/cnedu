import {FieldGame} from './field-base.js';
import {awardClue} from './clue-order.js';
import {beginScene} from './layout.js';
import {drawExplorer} from './heroes.js?v=155';
import {AIRPORT_CASES, LANGUAGES} from './airport-data.js';
import {AIRPORT_GUESTS, guestArt} from './airport-guests.js';
import {itemArt, itemLabel} from './airport-items.js';
import {makeAirportShelf, restoreAirportShelf, shelfPatterns} from './airport-shelf.js';
import {drawAirportRoom} from './airport-intro.js';

export const AIRPORT = Object.freeze({
  duration: Infinity, freeWords: 3, attempts: 2, flashes: 3, rounds: 9, answer: '수하물표',
  hints: ['도착지와 바코드가 적혀 있어 맡긴 짐을 찾을 때 쓰는 표예요.', '비행기에 맡긴 짐을 뜻하는 ‘수하물’ 뒤에 ‘표’를 붙여 보세요.'],
});

const options = [0, 1, 2, 3, 4, 5, 6, 7];
const departureTime = .65;
const casesById = new Map(AIRPORT_CASES.map(record => [record.id, record]));
const guestsById = new Map(AIRPORT_GUESTS.map(guest => [guest.id, guest]));

function shuffled(list, random) {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function validPlan(plan) {
  if (!Array.isArray(plan) || plan.length !== AIRPORT.rounds) return false;
  const languages = new Set();
  for (const entry of plan) {
    const record = casesById.get(entry?.caseId);
    const guest = guestsById.get(entry?.guestId);
    if (!record || !guest || guest.lang !== record.lang || languages.has(record.lang)) return false;
    if (record.guestId && record.guestId !== guest.id) return false;
    if (!Array.isArray(entry.order) || entry.order.length !== 8 ||
        !options.every(index => entry.order.includes(index))) return false;
    languages.add(record.lang);
  }
  return true;
}

const historyKey = 'playthebook-airport-last-completed-v1';
let recentPlan = [];
const pendingPlans = new Map();

function pendingPlan(scope) {
  if (!scope) return null;
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(historyKey + '.pending.' + scope) || 'null');
    if (validPlan(saved)) return saved;
  } catch { /* The current page keeps its own copy for storage-restricted devices. */ }
  return pendingPlans.get(scope);
}

function lastCompletedPlan() {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(historyKey) || 'null');
    if (validPlan(saved)) return saved;
  } catch { /* A full session still works without persistent storage. */ }
  return recentPlan;
}

export function makeAirportPlan(random = Math.random, previous = []) {
  const old = validPlan(previous) ? previous : [];
  const previousCases = new Set(old.map(entry => entry.caseId));
  const previousGuests = new Set(old.map(entry => entry.guestId));
  const previousLangs = new Set(old.map(entry => casesById.get(entry.caseId).lang));
  const availableLanguages = shuffled(Object.keys(LANGUAGES).filter(lang =>
    AIRPORT_CASES.some(record => record.lang === lang) && AIRPORT_GUESTS.some(guest => guest.lang === lang)
  ), random);
  const unseen = availableLanguages.filter(lang => !previousLangs.has(lang));
  const returning = availableLanguages.filter(lang => previousLangs.has(lang));
  const langs = shuffled([...unseen, ...returning].slice(0, AIRPORT.rounds), random);
  if (langs.length !== AIRPORT.rounds) throw Error('분실물센터의 손님 언어가 부족해요.');
  const usedKinds = new Set();
  const slots = shuffled(options, random);
  slots.push(shuffled(options.filter(slot => slot !== slots.at(-1)), random)[0]);
  const rounds = langs.map((lang, index) => {
    const available = shuffled(AIRPORT_CASES.filter(record => record.lang === lang), random);
    const record = available.find(entry => !usedKinds.has(entry.kind) && !previousCases.has(entry.id)) ||
      available.find(entry => !usedKinds.has(entry.kind)) || available[0];
    usedKinds.add(record.kind);
    const guests = AIRPORT_GUESTS.filter(guest => guest.lang === lang && (!record.guestId || record.guestId === guest.id));
    const nextGuests = guests.filter(guest => !previousGuests.has(guest.id));
    const roster = nextGuests.length ? nextGuests : guests;
    const guest = roster[Math.floor(random() * roster.length)];
    const order = shuffled(options.filter(option => option !== record.target), random);
    order.splice(slots[index], 0, record.target);
    return {caseId: record.id, guestId: guest.id, order};
  });
  const patterns = shuffled(shelfPatterns, random);
  return rounds.map((entry, i) => ({
    ...entry, shelf: makeAirportShelf(casesById.get(entry.caseId), patterns[i], random),
  }));
}

// Every selectable part and its contextual meaning are authored together. Spaces,
// punctuation and the writing direction remain part of the original sentence.
export function parseAirportLine(line) {
  const parts = [], matcher = /\[([^\]|]+)\|([^\]]+)\]/g;
  let from = 0;
  for (const match of line.matchAll(matcher)) {
    if (match.index > from) parts.push({text: line.slice(from, match.index)});
    parts.push({text: match[1], meaning: match[2], key: match[1].normalize('NFC').toLowerCase()});
    from = match.index + match[0].length;
  }
  if (from < line.length) parts.push({text: line.slice(from)});
  return parts;
}

export class AirportGame extends FieldGame {
  constructor({onEvent, random = Math.random, runPlan, plan, historyScope} = {}) {
    super(AIRPORT.duration, onEvent);
    const requested = runPlan ?? plan;
    this.historyScope = historyScope || null;
    const previous = validPlan(requested) ? requested : pendingPlan(this.historyScope);
    this.runPlan = validPlan(previous) ? previous.map((entry, round) => ({
      ...entry, order: [...entry.order], shelf: restoreAirportShelf(entry, casesById.get(entry.caseId), round),
    })) : makeAirportPlan(random, lastCompletedPlan());
    this.started = false;
    this.round = 0;
    this.flashes = AIRPORT.flashes;
    this.answers = [];
    this.misses = 0;
    this.revision = 0;
    this.resetDesk();
  }

  resetDesk() {
    const entry = this.runPlan[this.round];
    this.record = casesById.get(entry.caseId);
    this.guest = guestsById.get(entry.guestId);
    this.order = entry.order;
    this.shelf = entry.shelf;
    this.parts = parseAirportLine(this.record.line);
    this.words = this.parts.map((part, index) => part.meaning ? index : -1).filter(index => index >= 0);
    this.cursorArea = 'words';
    this.wordCursor = this.words[0];
    this.shelfCursor = 0;
    this.lookups = new Map();
    this.rejected = new Set();
    this.selected = null;
    this.passArmed = false;
    this.feedback = '';
    this.feedbackLeft = 0;
    this.arrivedAt = this.elapsed;
    this.phase = 'visit';
    this.revision++;
  }

  get canMove() { return false; }
  get canEdit() { return !this.ended && this.phase === 'visit'; }
  get guestReply() {
    const language = LANGUAGES[this.guest.lang];
    if (this.phase === 'handoff') return language.thanks;
    if (this.phase === 'wrong') return language.rejection;
    return '';
  }
  get guestDeparting() {
    return this.feedbackLeft <= departureTime && (
      this.phase === 'handoff' || (this.phase === 'wrong' && this.rejected.size === AIRPORT.attempts)
    );
  }
  get canAct() {
    if (!this.canEdit) return false;
    if (this.cursorArea === 'shelf') return !this.rejected.has(this.order[this.shelfCursor]);
    return this.lookups.has(this.parts[this.wordCursor].key) || this.lookups.size < AIRPORT.freeWords || this.passArmed;
  }
  get canUsePass() { return this.canEdit && this.lookups.size === AIRPORT.freeWords && this.flashes > 0 && !this.passArmed; }
  get itemKind() { return 'airportWord'; }
  get itemLabel() { return '단어권'; }
  get itemTip() { return `단어 ${AIRPORT.freeWords}개의 뜻을 확인한 뒤 한 단어 더 보기 · ${AIRPORT.flashes}회 사용 가능`; }
  get actionLabel() {
    if (this.cursorArea === 'words') return '뜻 보기';
    return this.selected === null ? '보기' : '건네기';
  }
  get statusDescription() { return `${this.round + 1} / 9`; }
  get prompt() { return ''; }

  goRoom() { return false; }
  move() {}
  movePlayer() { return false; }
  moveSelection(x, y) {
    if (!this.canEdit || (!x && !y)) return false;
    const rtl = LANGUAGES[this.record.lang].dir === 'rtl';
    // A tutorial can fast-forward before its panel is mounted. At a live desk
    // the rows always come from the displayed sentence and the two shelves.
    const rows = this.navigationRows?.() || [
      this.words.map((index, n) => ({area:'words', index, x:3 * (rtl ? this.words.length - 1 - n : n) / Math.max(1, this.words.length - 1)})).sort((a,b) => a.x - b.x),
      ...[0, 4].map(start => this.order.slice(start, start + 4).map((_, col) => ({area:'shelf', index:start + col, x:col}))),
    ];
    const index = this.cursorArea === 'words' ? this.wordCursor : this.shelfCursor;
    const rowIndex = rows.findIndex(row => row.some(cell => cell.area === this.cursorArea && cell.index === index));
    if (rowIndex < 0) return false;
    const row = rows[rowIndex], column = row.findIndex(cell => cell.index === index);
    const available = cell => cell.area === 'words' || !this.rejected.has(this.order[cell.index]);
    let next;
    if (y) {
      const step = Math.sign(y);
      for (let i = rowIndex + step; rows[i] && !next; i += step) {
        const candidates = rows[i].filter(available);
        for (const cell of candidates) {
          if (!next || Math.abs(cell.x - row[column].x) < Math.abs(next.x - row[column].x)) next = cell;
        }
      }
    } else if (this.cursorArea === 'words') {
      const step = Math.sign(x);
      next = row[column + step];
      if (!next) {
        const adjacent = rows[rowIndex + (rtl ? -step : step)];
        if (adjacent?.[0]?.area === 'words') next = step > 0 ? adjacent[0] : adjacent.at(-1);
      }
    } else {
      for (let n = 1; n < row.length && !next; n++) {
        const cell = row[(column + Math.sign(x) * n + row.length) % row.length];
        if (available(cell)) next = cell;
      }
    }
    if (!next) return false;
    this.cursorArea = next.area;
    if (next.area === 'words') {
      this.wordCursor = next.index;
      this.selected = null;
    } else {
      this.shelfCursor = next.index;
      if (this.selected !== null) this.selected = this.order[this.shelfCursor];
    }
    this.revision++;
    return true;
  }

  beginAction() { return this.act(); }
  releaseAction() { return false; }
  cancelAction() {}

  flash() {
    if (!this.canUsePass) return false;
    this.passArmed = true;
    this.selected = null;
    this.cursorArea = 'words';
    this.wordCursor = this.words.find(index => !this.lookups.has(this.parts[index].key)) ?? this.wordCursor;
    this.feedback = '뜻을 볼 단어를 하나 더 눌러요.';
    this.revision++;
    return true;
  }

  lookup(index) {
    const part = this.parts[index];
    if (!this.canEdit || !part?.meaning) return false;
    this.cursorArea = 'words';
    this.wordCursor = index;
    this.selected = null;
    this.revision++;
    const knownSpelling = this.lookups.has(part.key);
    if (!knownSpelling && this.lookups.size >= AIRPORT.freeWords && !this.passArmed) {
      this.feedback = this.lookups.size > AIRPORT.freeWords ? '이 손님에게서 볼 수 있는 뜻을 모두 확인했어요.' :
        this.flashes ? '한 단어를 더 보려면 단어권을 눌러요.' : `이번 손님의 단어 ${AIRPORT.freeWords}개 뜻을 모두 확인했어요.`;
      return false;
    }
    if (!knownSpelling && this.passArmed) {
      this.flashes--;
      this.passArmed = false;
    }
    // Count distinct spellings but display the gloss of the selected occurrence.
    this.lookups.set(part.key, part);
    this.feedback = this.passArmed ? '뜻을 볼 새 단어를 눌러요.' : '';
    return true;
  }

  examine(option) {
    if (!this.canEdit || !this.order.includes(option) || this.rejected.has(option)) return false;
    this.cursorArea = 'shelf';
    this.shelfCursor = this.order.indexOf(option);
    this.selected = option;
    this.feedback = '';
    this.revision++;
    return true;
  }

  putBack() {
    if (!this.canEdit || this.selected === null) return false;
    this.selected = null;
    this.revision++;
    return true;
  }

  act() {
    if (!this.canAct) return false;
    if (this.cursorArea === 'words') return this.lookup(this.wordCursor);
    if (this.selected === null) return this.examine(this.order[this.shelfCursor]);
    const option = this.selected;
    this.selected = null;
    this.revision++;
    const item = this.shelf[option];
    if (item.kind !== this.record.kind || item.variant !== this.record.target) {
      this.rejected.add(option);
      this.misses++;
      this.phase = 'wrong';
      this.feedbackLeft = this.rejected.size < AIRPORT.attempts ? 1.35 : 2.2;
      this.feedback = this.rejected.size < AIRPORT.attempts
        ? '기회가 1번 남았어요.'
        : '두 번 모두 틀렸어요.';
      return false;
    }
    this.phase = 'handoff';
    this.feedbackLeft = 1.9;
    this.feedback = '물건을 돌려줬어요!';
    this.passArmed = false;
    this.answers.push(this.record.id);
    const id = awardClue(this, this.round + 1);
    if (id) {
      this.effects.push({type: 'card', id, x: 166, y: 94, age: 0});
      this.onEvent({type: 'card', id, x: 166, y: 264});
    }
    return true;
  }

  tick(dt) {
    if (this.phase !== 'wrong' && this.phase !== 'handoff') return;
    this.feedbackLeft -= dt;
    if (this.feedbackLeft > 1e-8) return;
    if (this.phase === 'wrong' && this.rejected.size < AIRPORT.attempts) {
      this.phase = 'visit';
      // The returned item is now disabled. Leave the cursor on a usable item,
      // including when every item on its row has already been ruled out.
      if (!this.moveSelection(1, 0)) this.moveSelection(0, this.shelfCursor < 4 ? 1 : -1);
      this.revision++;
    } else if (this.round === AIRPORT.rounds - 1) {
      this.finish(true);
    } else {
      this.round++;
      this.resetDesk();
    }
  }

  update(dt) {
    if (this.ended || !Number.isFinite(dt) || dt <= 0) return;
    if (!this.started) {
      this.started = true;
      if (this.historyScope) {
        pendingPlans.set(this.historyScope, this.runPlan);
        try {
          globalThis.localStorage?.setItem(historyKey + '.pending.' + this.historyScope, JSON.stringify(this.runPlan));
        } catch {}
      }
    }
    // The desk has no moving physics or deadline. Advance feedback to its
    // boundary once, so a delayed frame starts the next guest at the right time.
    if (this.effects.length) {
      this.effects.forEach(effect => { effect.age += dt; });
      this.effects = this.effects.filter(effect => effect.age < 1.2);
    }
    if (this.phase === 'handoff' || this.phase === 'wrong') {
      const transition = Math.min(dt, this.feedbackLeft);
      this.elapsed += transition;
      this.tick(transition);
      dt -= transition;
    }
    if (!this.ended) this.elapsed += dt;
  }

  finish(survived = true) {
    if (this.ended) return;
    if (survived && this.historyScope && this.started) {
      recentPlan = this.runPlan;
      const active = pendingPlan(this.historyScope);
      const same = active && JSON.stringify(active) === JSON.stringify(this.runPlan);
      if (same) pendingPlans.delete(this.historyScope);
      try {
        globalThis.localStorage?.setItem(historyKey, JSON.stringify(this.runPlan));
        if (same) globalThis.localStorage?.removeItem(historyKey + '.pending.' + this.historyScope);
      } catch {}
    }
    super.finish(survived);
  }

  restoreResult(record) {
    super.restoreResult(record);
    this.round = Math.min(AIRPORT.rounds - 1, this.banked.size);
    this.answers = this.runPlan.slice(0, this.banked.size).map(entry => entry.caseId);
  }
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(Error('분실물센터 캐릭터를 불러오지 못했어요.'));
    image.src = url;
  });
}

export async function loadAirportAssets(character) {
  const idle = character.id + '-idle.webp', walk = character.id + '-walk.webp';
  const atlasURL = name => new URL('../assets/hero-v153/' + name, import.meta.url).href;
  const illustration = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">' + itemArt('suitcase', 0) + '</svg>';
  const [idleImage, walkImage, suitcase] = await Promise.all([
    loadImage(atlasURL(idle)), loadImage(atlasURL(walk)),
    loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(illustration)),
  ]);
  return {[idle]: idleImage, [walk]: walkImage, suitcase};
}

function desk(c, x, foot, w) {
  const y = foot - 25;
  c.fillStyle = '#526862'; c.fillRect(x + 4, y + 7, w - 7, 24);
  c.fillStyle = '#c19b79'; c.fillRect(x + 5, y + 7, w - 9, 20);
  c.fillStyle = '#d6b693'; c.fillRect(x + 7, y + 8, w - 13, 3);
  c.fillStyle = '#678079'; c.fillRect(x + 1, y + 2, w, 6);
  c.fillStyle = '#b4cec3'; c.fillRect(x, y, w + 2, 4);
  c.fillStyle = '#547771'; c.fillRect(x + w - 39, y - 15, 19, 13);
  c.fillStyle = '#c7dfd9'; c.fillRect(x + w - 37, y - 13, 15, 8);
  c.fillStyle = '#6f8580'; c.fillRect(x + w - 32, y - 3, 5, 4);
  c.fillStyle = '#f6ebd2'; c.fillRect(x + 15, y - 2, 19, 2);
}

// The field renderer and its controls use the same 390 × 500 scene as the other rooms.
const counterHeight = 112;

export class AirportRenderer {
  constructor(canvas, images, {tutorial = false} = {}) {
    this.c = canvas.getContext('2d');
    this.images = images;
    this.tutorial = tutorial;
  }

  draw(game, character) {
    const c = this.c;
    beginScene(c);
    c.clearRect(0, 0, 390, 844);
    c.save();
    c.translate(0, 170);
    const height = counterHeight, foot = height - 12;
    if (!this.tutorial) {
      c.fillStyle = '#e9efdf'; c.fillRect(0, 0, 390, 500);
    }
    drawAirportRoom(c, 390, height);
    desk(c, 161, foot - 7, 62);
    if (!this.tutorial) {
      c.fillStyle = '#405d502b';
      for (const x of [137, 249]) {
        c.beginPath(); c.ellipse(x, foot + 1, 12, 3, 0, 0, Math.PI * 2); c.fill();
      }
    }
    drawExplorer(c, this.images, character, {x: 249, y: foot, dir: 'left', moving: false, walk: 0, hammerAge: 99});
    c.restore();
  }

  drawWaiting(game, character) { this.draw(game, character); }
  effect() {}

  briefing(c, character, time = 0) {
    c.save();
    const wave = (1 - Math.cos(time * 1.7)) / 2;
    drawExplorer(c, this.images, character, {x: 42 + wave * 15, y: 95, dir: 'right', moving: true, walk: time, hammerAge: 99}, 1);
    c.imageSmoothingEnabled = true;
    c.drawImage(this.images.suitcase, 102 - wave * 27, 56 - wave * 5, 39, 39);
    c.restore();
  }
}

function node(tag, className, value) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (value !== undefined) result.textContent = value;
  return result;
}

export class AirportUI {
  constructor(host, {beforeAction = () => {}, onChange = () => {}} = {}) {
    this.host = host;
    this.beforeAction = beforeAction;
    this.onChange = onChange;
    host.classList.add('airport-ui');
    host.hidden = true;
    host.innerHTML = `
      <div class="airport-people">
        <div class="airport-guest" aria-hidden="true"></div><div class="airport-exchange-object" aria-hidden="true"></div>
        <p class="airport-reply" role="status" aria-live="polite" aria-atomic="true"></p>
      </div>
      <section class="airport-letter" aria-label="손님 접수">
        <header class="airport-person"><div><strong class="airport-name"></strong><span class="airport-country"></span></div><span class="airport-language"></span></header>
        <div class="airport-request" aria-label="손님의 말"></div>
        <div class="airport-glosses" aria-label="확인한 뜻"></div>
        <span class="airport-free"></span>
      </section>
      <section class="airport-cabinet" aria-label="분실물 보관대">
        <header><strong>분실물 보관대</strong><span>물건을 누르면 확대돼요</span></header>
        <div class="airport-options"></div>
        <button type="button" class="airport-inspect" data-action="back" aria-label="확대 그림 닫기" hidden>
          <span class="airport-zoom"></span>
          <span class="airport-zoom-text"><strong class="airport-inspect-title"></strong><small>그림을 누르면 보관대로 돌아가요.</small></span>
        </button>
      </section>
      <p class="airport-feedback" aria-live="polite" aria-atomic="true"></p>`;
    for (const name of ['people','guest','exchange-object','reply','letter','name','country','language','request','glosses','free','cabinet','options','feedback','inspect','inspect-title','zoom']) {
      this[name] = host.querySelector('.airport-' + name);
    }
    this.readRows = () => this.measureRows();
    if (typeof ResizeObserver === 'function') {
      this.resize = new ResizeObserver(() => {
        if (!this.host.isConnected) this.resize.disconnect();
        else this.revealWord();
      });
    }
    host.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button && host.contains(button)) this.activate(button);
    });
  }

  measureRows() {
    const rows = [];
    const place = (cells, area) => {
      let row, centerY;
      const boxes = cells.map(([button, index]) => {
        const rect = button.getBoundingClientRect();
        return {area, index, x:rect.left + rect.width / 2, y:rect.top + rect.height / 2, height:rect.height};
      }).filter(cell => cell.height > 0).sort((a,b) => a.y - b.y || a.x - b.x);
      for (const cell of boxes) {
        if (!row || Math.abs(cell.y - centerY) > cell.height / 2) {
          row = []; rows.push(row); centerY = cell.y;
        }
        row.push(cell);
      }
    };
    place(this.wordNodes.map(([button]) => [button, Number(button.dataset.word)]), 'words');
    place(this.optionNodes.map((button, index) => [button, index]), 'shelf');
    if (rows[0]?.[0]?.area !== 'words' || rows.at(-1)?.[0]?.area !== 'shelf') return null;
    return rows.map(row => row.sort((a,b) => a.x - b.x));
  }

  revealWord() {
    if (this.host.hidden || this.game?.cursorArea !== 'words') return;
    const button = this.request.querySelector('[data-word="' + this.game.wordCursor + '"]');
    if (!button || !this.request.offsetHeight) return;
    const pane = this.request.getBoundingClientRect(), rect = button.getBoundingClientRect();
    const scale = pane.height / this.request.offsetHeight;
    if (!scale) return;
    if (rect.top < pane.top) this.request.scrollTop += (rect.top - pane.top) / scale - 1;
    else if (rect.bottom > pane.bottom) this.request.scrollTop += (rect.bottom - pane.bottom) / scale + 1;
  }

  focusSelection() {
    if (!this.game || this.host.hidden || this.host.closest('[inert]')) return;
    this.host.querySelector('.airport-word.is-current, .airport-option.is-current')?.focus({preventScroll: true});
  }

  activate(button) {
    const game = this.game;
    if (!game || this.host.hidden || button.disabled) return;
    const round = game.round;
    this.beforeAction();
    if (game !== this.game || this.host.hidden || game.ended || game.round !== round) return;
    if (button.dataset.word !== undefined) game.lookup(Number(button.dataset.word));
    if (button.dataset.option !== undefined) game.examine(Number(button.dataset.option));
    if (button.dataset.action === 'back') game.putBack();
    this.onChange();
    if (this.game === game && !this.host.hidden) this.render(game, true);
  }

  buildVisit(game) {
    const {guest, record} = game;
    this.name.textContent = guest.name;
    this.country.textContent = guest.country;
    const lang = LANGUAGES[record.lang];
    this.language.textContent = lang.name;
    this.pose = null;
    this.guest.classList.remove('is-arriving', 'is-departing');
    void this.guest.offsetWidth;
    this.guest.classList.add('is-arriving');
    this.request.replaceChildren();
    this.request.setAttribute('lang', record.lang);
    this.request.dir = lang.dir || (record.lang === 'ar' ? 'rtl' : 'ltr');
    this.reply.lang = guest.lang;
    this.reply.dir = lang.dir || 'ltr';
    this.wordNodes = [];
    game.parts.forEach((part, index) => {
      if (!part.meaning) {
        this.request.append(document.createTextNode(part.text));
        return;
      }
      const word = node('button', 'airport-word', part.text);
      word.type = 'button';
      word.dataset.word = String(index);
      word.setAttribute('aria-pressed', 'false');
      this.request.append(word);
      this.wordNodes.push([word, part]);
    });
    this.request.scrollTop = 0;
    this.options.replaceChildren();
    this.optionNodes = [];
    game.order.forEach((option, index) => {
      const item = game.shelf[option];
      const button = node('button', 'airport-option');
      button.type = 'button'; button.dataset.option = String(option);
      button.setAttribute('aria-label', (index + 1) + '번 · ' + itemLabel(item.kind, item.variant));
      const art = node('span', 'airport-object');
      art.setAttribute('aria-hidden', 'true');
      art.innerHTML = itemArt(item.kind, item.variant);
      button.append(art, node('span', 'airport-ticket', String(index + 1).padStart(2, '0')));
      this.options.append(button);
      this.optionNodes.push(button);
    });
    const answer = game.shelf[record.target];
    this['exchange-object'].innerHTML = itemArt(answer.kind, answer.variant);
  }

  render(game, visible) {
    if (this.game && (this.game !== game || !visible || game.ended) && this.game.navigationRows === this.readRows)
      this.game.navigationRows = null;
    if (!visible || !game || game.ended) {
      this.resize?.disconnect();
      this.host.hidden = true;
      this.game = null;
      this.lastRound = -1;
      this.lastRevision = -1;
      return;
    }
    this.host.hidden = false;
    const fresh = this.game !== game || this.lastRound !== game.round;
    this.game = game;
    if (fresh) {
      this.lastRound = game.round;
      this.buildVisit(game);
      game.navigationRows = this.readRows;
      this.resize?.observe(this.request);
    }
    let pose = game.elapsed - game.arrivedAt < .48 ? 'arrive' : 'idle';
    if (game.phase === 'wrong') pose = 'idle';
    if (game.phase === 'handoff') pose = 'handoff';
    if (game.guestDeparting) pose = 'leave';
    if (pose !== 'arrive') this.guest.classList.remove('is-arriving');
    this.guest.classList.toggle('is-departing', game.guestDeparting);
    if (pose !== this.pose) {
      this.pose = pose;
      this.guest.innerHTML = guestArt(game.guest, pose);
    }
    if (!fresh && this.lastRevision === game.revision) return;
    this.lastRevision = game.revision;
    this.host.dataset.phase = game.phase;
    for (const [button, part] of this.wordNodes) {
      const glossVisible = game.lookups.get(part.key) === part;
      button.setAttribute('aria-pressed', String(glossVisible));
      const current = game.cursorArea === 'words' && Number(button.dataset.word) === game.wordCursor;
      button.classList.toggle('is-current', current);
      button.disabled = !game.canEdit;
    }
    this.glosses.replaceChildren();
    for (const part of game.lookups.values()) {
      const chip = node('span', 'airport-gloss');
      const word = node('bdi', '', part.text);
      word.lang = game.record.lang;
      chip.append(word, document.createTextNode(' · ' + part.meaning));
      this.glosses.append(chip);
    }
    if (!game.lookups.size) this.glosses.append(node('span', 'airport-empty-gloss', '손님의 말에서 뜻이 궁금한 단어를 눌러요.'));
    this.free.textContent = `뜻을 본 단어 ${Math.min(game.lookups.size, AIRPORT.freeWords)} / ${AIRPORT.freeWords}`;
    this.reply.textContent = game.guestReply;
    this.feedback.textContent = game.feedback;
    this.revealWord();
    for (const button of this.optionNodes) {
      const rejected = game.rejected.has(Number(button.dataset.option));
      button.disabled = rejected || !game.canEdit;
      button.classList.toggle('is-rejected', rejected);
      button.classList.toggle('is-current', game.cursorArea === 'shelf' && Number(button.dataset.option) === game.order[game.shelfCursor]);
    }
    const isExamining = game.selected !== null;
    const wasExamining = !this.inspect.hidden;
    this.inspect.hidden = !isExamining;
    this.options.inert = isExamining;
    if (isExamining) {
      if (this.lastExamined === game.selected && !fresh && wasExamining) return;
      this.lastExamined = game.selected;
      this['inspect-title'].textContent = (game.order.indexOf(game.selected) + 1) + '번 분실물';
      const item = game.shelf[game.selected];
      this.zoom.innerHTML = itemArt(item.kind, item.variant);
      this.zoom.setAttribute('role', 'img');
      this.zoom.setAttribute('aria-label', itemLabel(item.kind, item.variant));
    }
  }
}
