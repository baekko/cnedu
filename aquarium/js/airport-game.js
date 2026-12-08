import {FieldGame} from './field-base.js';
import {awardClue} from './clue-order.js';
import {beginScene} from './layout.js';
import {drawExplorer} from './heroes.js?v=155';
import {AIRPORT_CASES, LANGUAGES} from './airport-data.js';
import {AIRPORT_GUESTS, guestArt} from './airport-guests.js';
import {itemArt, itemLabel} from './airport-items.js';
import {drawAirportRoom} from './airport-intro.js';

export const AIRPORT = Object.freeze({
  duration: 150, flashes: 3, rounds: 9, answer: '수하물표',
  hints: ['도착지와 바코드가 적혀 있어 맡긴 짐을 찾을 때 쓰는 표예요.', '비행기에 맡긴 짐을 뜻하는 ‘수하물’ 뒤에 ‘표’를 붙여 보세요.'],
});

const options = [0, 1, 2, 3, 4, 5, 6, 7];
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
  return langs.map((lang, index) => {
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
    this.runPlan = validPlan(previous) ? previous.map(entry => ({...entry, order: [...entry.order]})) : makeAirportPlan(random, lastCompletedPlan());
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
    this.parts = parseAirportLine(this.record.line);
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
  get canAct() { return this.canEdit && this.selected !== null && !this.rejected.has(this.selected); }
  get canUsePass() { return this.canEdit && this.lookups.size === 2 && this.flashes > 0 && !this.passArmed; }
  get itemKind() { return 'airportWord'; }
  get itemLabel() { return '단어권'; }
  get itemTip() { return '무료 단어 두 개를 확인한 뒤 한 단어 더 보기 · 한 판에 3회'; }
  get actionLabel() { return '건네기'; }
  get statusDescription() { return `${this.round + 1} / 9`; }
  get prompt() { return ''; }

  goRoom() { return false; }
  move() {}
  movePlayer() { return false; }
  beginAction() { return this.act(); }
  releaseAction() { return false; }
  cancelAction() {}

  flash() {
    if (!this.canUsePass) return false;
    this.passArmed = true;
    this.feedback = '뜻을 볼 단어를 하나 더 눌러요.';
    this.revision++;
    return true;
  }

  lookup(index) {
    const part = this.parts[index];
    if (!this.canEdit || !part?.meaning) return false;
    if (this.lookups.has(part.key)) return true;
    if (this.lookups.size >= 2 && !this.passArmed) {
      this.feedback = this.lookups.size >= 3 ? '이 손님에게서 볼 수 있는 뜻을 모두 확인했어요.' :
        this.flashes ? '한 단어를 더 보려면 단어권을 눌러요.' : '이번 손님의 무료 단어 두 개를 모두 확인했어요.';
      this.revision++;
      return false;
    }
    if (this.passArmed) {
      this.flashes--;
      this.passArmed = false;
    }
    this.lookups.set(part.key, part);
    this.feedback = '';
    this.revision++;
    return true;
  }

  examine(option) {
    if (!this.canEdit || !this.order.includes(option) || this.rejected.has(option)) return false;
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
    const option = this.selected;
    this.selected = null;
    this.revision++;
    if (option !== this.record.target) {
      this.rejected.add(option);
      this.misses++;
      this.phase = 'wrong';
      this.feedbackLeft = .85;
      this.feedback = '제 물건이 아니에요. 다시 살펴봐 주세요.';
      return false;
    }
    this.phase = 'handoff';
    this.feedbackLeft = .95;
    this.feedback = '제 물건이에요. 감사합니다!';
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
    if (this.phase === 'wrong') {
      this.phase = 'visit';
      this.revision++;
    } else if (this.round === AIRPORT.rounds - 1) {
      this.finish(true);
    } else {
      this.round++;
      this.resetDesk();
    }
  }

  update(dt, input) {
    if (!this.ended && !this.started && Number.isFinite(dt) && dt > 0) {
      this.started = true;
      if (this.historyScope) {
        pendingPlans.set(this.historyScope, this.runPlan);
        try {
          globalThis.localStorage?.setItem(historyKey + '.pending.' + this.historyScope, JSON.stringify(this.runPlan));
        } catch {}
      }
    }
    if (!this.ended && this.phase === 'handoff' && Number.isFinite(dt) && dt > 0) {
      // Reading time belongs to the next visitor only after the return animation.
      const transition = Math.min(this.feedbackLeft, dt);
      this.tick(transition);
      dt -= transition;
    }
    super.update(dt, input);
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
  const [idleImage, walkImage] = await Promise.all([loadImage(atlasURL(idle)), loadImage(atlasURL(walk))]);
  return {[idle]: idleImage, [walk]: walkImage};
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

// Spend extra portrait height on the illustrated terminal as well as the word
// board, while keeping the two actors on one shared, unscaled floor line.
function counterRoomHeight() {
  const viewport = document.getElementById('game-viewport');
  const height = viewport?.clientHeight || 640;
  return Math.min(235, Math.max(150, Math.round(150 + (height - 640) * .48)));
}

export class AirportRenderer {
  constructor(canvas, images) {
    this.c = canvas.getContext('2d');
    this.images = images;
  }

  draw(game, character) {
    const c = this.c;
    beginScene(c);
    c.clearRect(0, 0, 390, 844);
    c.save();
    c.translate(0, 170);
    c.fillStyle = '#e9efdf'; c.fillRect(0, 0, 390, 500);
    const height = counterRoomHeight(), foot = height - 18;
    drawAirportRoom(c, 390, height, game.elapsed);
    desk(c, 161, foot - 7, 62);
    c.fillStyle = '#405d502b';
    for (const x of [137, 249]) {
      c.beginPath(); c.ellipse(x, foot + 1, 12, 3, 0, 0, Math.PI * 2); c.fill();
    }
    drawExplorer(c, this.images, character, {x: 249, y: foot, dir: 'left', moving: false, walk: 0, hammerAge: 99});
    c.restore();
  }

  drawWaiting(game, character) { this.draw(game, character); }
  effect() {}

  briefing(c, character, time = 0) {
    c.save();
    drawAirportRoom(c, 180, 115, time);
    const wave = (1 - Math.cos(time * 1.7)) / 2;
    drawExplorer(c, this.images, character, {x: 42 + wave * 15, y: 95, dir: 'right', moving: true, walk: time, hammerAge: 99}, 1);
    desk(c, 80, 91, 67);
    c.fillStyle = '#a45547'; c.fillRect(98 - wave * 14, 58 - wave * 5, 20, 13);
    c.strokeStyle = '#654f48'; c.lineWidth = 2; c.strokeRect(103 - wave * 14, 54 - wave * 5, 9, 5);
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
      <div class="airport-people" aria-hidden="true"><div class="airport-guest"></div><div class="airport-exchange-object"></div></div>
      <section class="airport-letter" aria-label="손님 접수">
        <header class="airport-person"><div><strong class="airport-name"></strong><span class="airport-country"></span></div><span class="airport-language"></span></header>
        <div class="airport-request" aria-label="손님의 말"></div>
        <div class="airport-glosses" aria-label="확인한 뜻"></div>
        <div class="airport-word-tools"><span class="airport-free"></span><button type="button" data-action="pass"></button></div>
      </section>
      <section class="airport-cabinet" aria-label="분실물 보관대">
        <header><strong>분실물 보관대</strong><span>물건을 눌러 살펴봐요</span></header>
        <div class="airport-options"></div>
      </section>
      <p class="airport-feedback" aria-live="polite" aria-atomic="true"></p>
      <div class="airport-inspect" role="dialog" aria-label="선택한 분실물" aria-modal="true" hidden>
        <div class="airport-inspect-card">
          <strong class="airport-inspect-title"></strong>
          <div class="airport-zoom"></div>
          <div class="airport-inspect-actions"><button type="button" data-action="back">다시 보기</button><button type="button" data-action="deliver">건네기</button></div>
        </div>
      </div>`;
    for (const name of ['people','guest','exchange-object','letter','name','country','language','request','glosses','free','cabinet','options','feedback','inspect','inspect-title','zoom']) {
      this[name] = host.querySelector('.airport-' + name);
    }
    this.pass = host.querySelector('[data-action="pass"]');
    this.back = host.querySelector('[data-action="back"]');
    host.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button && host.contains(button)) this.activate(button);
    });
    host.addEventListener('keydown', event => this.keydown(event));
  }

  keydown(event) {
    if (this.inspect.hidden || !['Escape','Tab'].includes(event.key)) return;
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.activate(this.back);
      return;
    }
    const deliver = this.inspect.querySelector('[data-action="deliver"]');
    if (event.shiftKey && document.activeElement === this.back) { event.preventDefault(); deliver.focus(); }
    else if (!event.shiftKey && document.activeElement === deliver) { event.preventDefault(); this.back.focus(); }
  }

  activate(button) {
    const game = this.game;
    if (!game || this.host.hidden || button.disabled) return;
    const round = game.round;
    this.beforeAction();
    if (game !== this.game || this.host.hidden || game.ended || game.round !== round) return;
    if (button.dataset.word !== undefined) game.lookup(Number(button.dataset.word));
    if (button.dataset.option !== undefined) game.examine(Number(button.dataset.option));
    switch (button.dataset.action) {
      case 'pass': game.flash(); break;
      case 'back': game.putBack(); break;
      case 'deliver': game.act(); break;
    }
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
    this.guest.classList.remove('is-arriving');
    void this.guest.offsetWidth;
    this.guest.classList.add('is-arriving');
    this.request.replaceChildren();
    this.request.setAttribute('lang', record.lang);
    this.request.dir = lang.dir || (record.lang === 'ar' ? 'rtl' : 'ltr');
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
      const button = node('button', 'airport-option');
      button.type = 'button'; button.dataset.option = String(option);
      button.setAttribute('aria-label', (index + 1) + '번 · ' + itemLabel(record.kind, option));
      const art = node('span', 'airport-object');
      art.setAttribute('aria-hidden', 'true');
      art.innerHTML = itemArt(record.kind, option);
      button.append(art, node('span', 'airport-ticket', String(index + 1).padStart(2, '0')));
      this.options.append(button);
      this.optionNodes.push(button);
    });
    this['exchange-object'].innerHTML = itemArt(record.kind, record.target);
  }

  render(game, visible) {
    if (!visible || !game || game.ended) {
      this.host.hidden = true;
      this.game = null;
      this.lastRound = -1;
      this.lastRevision = -1;
      return;
    }
    this.host.hidden = false;
    const roomHeight = counterRoomHeight();
    if (this.roomHeight !== roomHeight) {
      this.roomHeight = roomHeight;
      this.host.style.setProperty('--airport-room-h', roomHeight + 'px');
    }
    const fresh = this.game !== game || this.lastRound !== game.round;
    this.game = game;
    if (fresh) { this.lastRound = game.round; this.buildVisit(game); }
    let pose = game.elapsed - game.arrivedAt < .48 ? 'arrive' : 'idle';
    if (game.phase === 'handoff') pose = game.feedbackLeft > .44 ? 'handoff' : 'leave';
    if (pose !== this.pose) {
      this.pose = pose;
      this.guest.innerHTML = guestArt(game.guest, pose);
    }
    if (!fresh && this.lastRevision === game.revision) return;
    this.lastRevision = game.revision;
    this.host.dataset.phase = game.phase;
    for (const [button, part] of this.wordNodes) {
      const read = game.lookups.has(part.key);
      button.setAttribute('aria-pressed', String(read));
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
    this.free.textContent = '무료 단어 ' + Math.min(game.lookups.size, 2) + ' / 2';
    this.pass.textContent = game.passArmed ? '단어 선택 중' : '단어권 × ' + game.flashes;
    this.pass.disabled = !game.canUsePass;
    this.pass.setAttribute('aria-pressed', String(game.passArmed));
    this.feedback.textContent = game.feedback;
    for (const button of this.optionNodes) {
      const rejected = game.rejected.has(Number(button.dataset.option));
      button.disabled = rejected || !game.canEdit;
      button.classList.toggle('is-rejected', rejected);
    }
    const isExamining = game.selected !== null;
    const wasExamining = !this.inspect.hidden;
    this.inspect.hidden = !isExamining;
    this.letter.inert = isExamining;
    this.cabinet.inert = isExamining;
    if (isExamining) {
      this.lastExamined = game.selected;
      this['inspect-title'].textContent = (game.order.indexOf(game.selected) + 1) + '번 분실물';
      this.zoom.innerHTML = itemArt(game.record.kind, game.selected);
      this.zoom.setAttribute('role', 'img');
      this.zoom.setAttribute('aria-label', itemLabel(game.record.kind, game.selected));
      if (!wasExamining) this.back.focus({preventScroll: true});
    } else if (wasExamining && game.canEdit && !fresh) {
      this.optionNodes.find(button => Number(button.dataset.option) === this.lastExamined)?.focus({preventScroll: true});
    }
  }
}
