export class HUD{
 constructor(){
  this.level=document.getElementById('level-label');this.timer=document.getElementById('timer-label');
  this.overlay=document.getElementById('overlay');this.title=document.getElementById('modal-title');this.desc=document.getElementById('modal-desc');this.button=document.getElementById('modal-btn');
  document.getElementById('restart-btn').addEventListener('click',()=>this.onRestart?.());
  this.button.addEventListener('click',()=>this.onContinue?.());
 }
 showLevel(n){this.level.textContent=`关卡 ${n}`;this.hide();}
 setTime(seconds){this.timer.textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
 showEnd(win,seconds){this.title.textContent=win?'恭喜过关！':'时间到！';this.desc.textContent=win?`剩余时间 ${seconds} 秒`:'未能在规定时间内清空积木';this.button.textContent=win?'下一关':'再试一次';this.overlay.classList.remove('hidden');}
 hide(){this.overlay.classList.add('hidden');}
}