export class HUD {
  constructor() {
    this.levelLabel = document.getElementById('level-label');
    this.timerLabel = document.getElementById('timer-label');
    this.overlay = document.getElementById('overlay');
    this.title = document.getElementById('modal-title');
    this.description = document.getElementById('modal-desc');
    this.button = document.getElementById('modal-btn');
    document.getElementById('restart-btn').addEventListener('click', () => this.onRestart?.());
    this.button.addEventListener('click', () => this.onNext?.());
  }

  showLevel(level) {
    this.levelLabel.textContent = `关卡 ${level}`;
    this.overlay.classList.add('hidden');
  }

  updateTimer(seconds) {
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    const remaining = String(seconds % 60).padStart(2, '0');
    this.timerLabel.textContent = `${minutes}:${remaining}`;
  }

  showEnd(win, timeLeft) {
    this.title.textContent = win ? '恭喜过关！' : '时间到！';
    this.description.textContent = win
      ? `剩余时间 ${timeLeft} 秒`
      : '未能在规定时间内清空积木';
    this.button.textContent = win ? '下一关' : '再试一次';
    this.button.dataset.win = win ? '1' : '0';
    this.overlay.classList.remove('hidden');
  }
}