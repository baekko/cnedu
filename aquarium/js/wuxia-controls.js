const buttons = [
  ['punch','공격','Z','M5 19L3 12c-.5-1.8 1.6-2.7 2.5-1.1L7 13V5.6c0-1.9 2.6-2 2.8 0l.1 5V4.7c0-2 2.7-2 2.8 0v5.8-5c0-1.8 2.7-1.9 2.8 0v5.5-4c0-1.6 2.5-1.7 2.5 0v6.7l-2.2 5.4Z'],
  ['guard','방어','X','M12 2l8 3v6c0 4-3.4 7.7-8 10-4.6-2.3-8-6-8-10V5Z M12 6v10'],
  ['kick','발차기','A','M5 3l5 2 3 6 7 1-1 4-10-1-4-5 M7 15l-4 4'],
  ['wave','장풍','S','M2 8h6m-7 5h6m-4 5h5 M8 17c3 0 3-9 8-9 3 0 5 3 4 5-1 3-6 5-12 4Z'],
  ['rise','비천각','D','M5 20c7-3 10-8 13-16m-6 2 6-2 2 6 M3 14l5-4'],
  ['break','파쇄장','F','M12 2l-1 6 6-4-3 7 7 1-7 3 2 6-5-5-5 4 2-7-6-2 7-2Z']
];
export const WUXIA_KEYS=Object.fromEntries(buttons.map(([id,,key])=>['Key'+key,id]));

export function createWuxiaPad(){
  const pad=document.createElement('div');
  pad.className='wuxia-pad';pad.hidden=true;
  pad.setAttribute('role','group');pad.setAttribute('aria-label','무공 조작');
  for(const [id,name,key,symbol] of buttons){
    const b=document.createElement('button');
    b.type='button';b.dataset.wuxiaMove=id;
    b.setAttribute('aria-keyshortcuts',key);
    b.setAttribute('aria-label',id==='guard'?'방어, 누르고 있기':id==='punch'?'공격, 주먹':name);
    b.title=name+' ('+key+')';
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbol+'"/></svg><span>'+name+'</span>';
    pad.append(b);
  }
  return pad;
}

export function syncWuxiaPad(pad,game,playing=true){
  const fighting=game.phase==='duel'||game.phase==='training';
  pad.hidden=!fighting;
  if(!fighting)return;
  const available=game.availableSkills;
  for(const b of pad.children){
    const id=b.dataset.wuxiaMove;
    b.hidden=id!=='guard'&&!available.includes(id);
    b.disabled=!playing||Boolean(game.duel?.outcome)||(id==='wave'&&game.duel?.heroHeight>0);
    const active=id==='guard'?!!game.duel?.guarding:game.duel?.heroAction?.id===id;
    b.classList.toggle('wuxia-pressed',active);
    const waiting=id!=='guard'&&!b.hidden&&!game.canPerform(id);
    b.classList.toggle('wuxia-wait',waiting&&!active);
    if(id==='guard')b.setAttribute('aria-pressed',String(active));
  }
}
