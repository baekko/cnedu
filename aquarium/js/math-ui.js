// The same panel is mounted once in the game and once in the inert tutorial.
export class MathUI {
  constructor(host, {beforeAction = () => {}, onChange = () => {}, demo = false} = {}) {
    this.host = host;
    this.beforeAction = beforeAction;
    this.onChange = onChange;
    this.demo = demo || host.classList.contains('demo-math-layer');
    host.classList.add('math-answer-layer');
    host.hidden = true;
    host.innerHTML = `<form class="math-answer-form" aria-label="쌓기나무 개수 입력">
      <label class="math-answer-title"><span>정육면체 개수</span>
        <input class="math-guess" type="text" inputmode="none" maxlength="2" pattern="[0-9]{1,2}" autocomplete="off" value="0" aria-label="정육면체 개수">
      </label>
      <button type="button" class="math-rotation" role="switch" aria-label="세로 회전" aria-checked="false">↔ 가로 회전</button>
      <div class="math-steps">
        <button type="button" data-math-delta="1" aria-label="개수 올리기">▴</button>
        <button type="button" data-math-delta="-1" aria-label="개수 내리기">▾</button>
      </div>
      <button type="submit" class="math-submit">제출</button>
      <span class="math-feedback" role="status" aria-live="polite"></span>
    </form>`;
    this.input = host.querySelector('input');
    this.rotation = host.querySelector('.math-rotation');
    this.submit = host.querySelector('[type="submit"]');
    this.message = host.querySelector('.math-feedback');
    this.buttons = [...host.querySelectorAll('[data-math-delta]')];
    this.game = null;
    this.currentRound = -1;
    this.lastPainted = null;
    if (this.demo) {
      host.inert = true;
      host.setAttribute('aria-hidden', 'true');
      return;
    }
    this.input.id = 'math-guess';
    this.submit.id = 'math-submit';
    this.rotation.addEventListener('click', () => this.perform(game => game.toggleRotation()));
    this.input.addEventListener('focus', () => this.input.select());
    this.input.addEventListener('input', () => {
      this.input.value = this.input.value.replace(/[^0-9]/g, '').slice(0,2);
      const value = Number(this.input.value);
      this.perform(game => game.setAnswer(value));
    });
    this.input.addEventListener('keydown', event => {
      const delta = {ArrowUp:1, ArrowDown:-1, ArrowRight:10, ArrowLeft:-10}[event.key];
      if (delta) {
        event.preventDefault(); event.stopPropagation();
        this.perform(game => game.adjustAnswer(delta));
      }
    });
    this.input.addEventListener('blur', () => {
      if (this.game) this.input.value = String(this.game.value);
    });
    host.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      if (this.game?.canAct && this.input.value !== '') this.perform(game => game.act());
    });
    for (const button of this.buttons) this.setupStep(button);
  }

  setupStep(button) {
    const delta = Number(button.dataset.mathDelta);
    let repeated = false;
    const adjust = () => this.perform(game => game.adjustAnswer(delta));
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !this.game?.canEdit) return;
      this.stopRepeat();
      repeated = false;
      button.setPointerCapture(event.pointerId);
      this.repeat = setTimeout(() => {
        repeated = true;
        adjust();
        this.repeat = setInterval(adjust, 110);
      }, 380);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, () => this.stopRepeat());
    }
    button.addEventListener('click', event => {
      if (!event.detail || !repeated) adjust();
      repeated = false;
    });
  }

  stopRepeat() { clearTimeout(this.repeat); clearInterval(this.repeat); this.repeat = null; }

  perform(change) {
    if (this.host.hidden || !this.game) return;
    const game = this.game, round = game.round;
    this.beforeAction();
    if (this.host.hidden || this.game !== game || game.round !== round || game.ended) return;
    change(game);
    this.onChange();
    if (!this.host.hidden && this.game) this.render(this.game, true);
  }

  render(game, visible) {
    const show = Boolean(visible && game && !game.ended);
    if (!show) {
      if (!this.host.hidden) this.stopRepeat();
      this.host.hidden = true;
      this.game = null;
      this.lastPainted = null;
      return;
    }
    const newProblem = this.game !== game || this.currentRound !== game.round;
    this.game = game;
    this.currentRound = game.round;
    this.host.hidden = false;
    const vertical = String(game.verticalRotation);
    if (this.rotation.getAttribute('aria-checked') !== vertical) {
      this.rotation.setAttribute('aria-checked', vertical);
      this.rotation.textContent = game.verticalRotation ? '↕ 세로 회전' : '↔ 가로 회전';
    }
    if (newProblem || this.lastPainted !== game.value || document.activeElement !== this.input) {
      const value = String(game.value);
      if (this.input.value !== value) this.input.value = value;
    }
    this.lastPainted = game.value;
    this.input.disabled = !game.canEdit;
    this.submit.disabled = !game.canAct || this.input.value === '';
    this.buttons.forEach(button => { button.disabled = !game.canEdit; });
    const feedback = game.phase === 'locked' ? `다시 세어 보세요 · ${Math.ceil(game.lockLeft)}초 후 제출`
      : game.phase === 'feedback' ? '맞았어요!' : '';
    if (this.message.textContent !== feedback) this.message.textContent = feedback;
    this.host.dataset.state = game.phase;
  }
}
