import {beginScene} from './layout.js';
import {drawExplorer} from './heroes.js?v=155';
import {drawClueCard} from './clue-card-art.js';
import {drawWuxiaBriefing} from './wuxia-briefing.js';
import {paintWuxiaEnding} from './wuxia-ending.js';
import {WUXIA_MOVES} from './wuxia-moves.js';
import {shadow,questMarker,environment,fieldObstacle,trainingProp} from './wuxia-art.js';

const rooms=['inn','bamboo-dock','wind-canyon','snow-pavilion','dragon-hall'];
const rivalArt=['hongyeon','biryu','cheolsan','seolha','mukcheon'];
const heroRows={punch:0,guard:1,kick:2,wave:3,rise:4,break:5};
const jumpRows={haru:0,doyun:3,narin:6,soi:9};
const themes=['#efa8a0','#9ae6df','#edc38e','#cadbff','#d7b5f1'];
// Gathering hands sit behind the point of release in the sprite's first two frames.
const gathers={
  wave:[-15,22,17,28],fanSweep:[5,30,8,42],blueWave:[0,27,17,27],
  ironQuake:[12,4,17,7],snowNeedle:[8,32,13,29],dragonWave:[17,35,8,29],
};
const coachLines=[
  [['짚공이 돌아오면,','발로 차 봐!'],['한 번 더,','박자를 맞춰 봐!'],['좋았어!','발차기를 익혔구나.']],
  [['등불까지 바람을','보내 보게.'],['저 먼 등불도','보이는가?'],['그렇지!','바람이 닿았네.']],
  [['바람을 밟고','종을 울려 봐!'],[],['종소리 들었어?','이제 네 기술이야!']],
  [['내 방패가 닫힐 때','밀어붙여!'],['좋다,','한 번만 더!'],['멋지군!','방패를 꿰뚫었어.']],
];
const ground=397,vertical=1.85;

function loadImage(path){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error('무협 그림을 불러오지 못했어요. '+path));
    img.src=new URL('../assets/'+path,import.meta.url).href;
  });
}
export async function loadWuxiaAssets(character){
  const images={};
  const sheets=[...rooms,'entrance','veranda','mentors','air-heroes','fall-fighters','hero-'+character.id,...rivalArt.map(id=>'rival-'+id)];
  const entries=sheets.map(id=>[id,'wuxia/'+id+'.webp']);
  for(const pose of ['idle','walk']){
    const file=character.id+'-'+pose+'.webp';
    entries.push([file,'hero-v153/'+file]);
  }
  await Promise.all(entries.map(async([key,path])=>{images[key]=await loadImage(path);}));
  return images;
}

function sprite(c,img,col,row,x,y,size,facing){
  const cell=192,k=size/cell;
  c.save();c.translate(x,y);c.scale(facing,1);
  c.drawImage(img,col*cell,row*cell,cell,cell,-96*k,-180*k,size,size);c.restore();
}
function mentor(c,img,room,x,y,size,facing=1){
  const cell=img.width/4,ratio=size/img.height;
  c.save();c.translate(x,y);c.scale(facing,1);
  c.drawImage(img,room*cell,0,cell,img.height,-cell*ratio*.5,-234*ratio,cell*ratio,size);c.restore();
}
function roundedBox(c,x,y,w,h,r,fill){
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
const fighterColors={
  hero:{light:'#a6fcec',dark:'#289d90',edge:'#9eddd4'},
  enemy:{light:'#ffbbad',dark:'#d05e68',edge:'#edaaa7'},
};

function duelMeter(c,x,name,current,total,feedback,side){
  const w=177,y=10,h=52,right=side==='enemy',colors=fighterColors[side];
  c.save();
  c.translate(right?x+w:x,y);
  if(right)c.scale(-1,1);
  c.beginPath();c.moveTo(7,0);c.lineTo(w-11,0);c.lineTo(w,11);c.lineTo(w,45);
  c.lineTo(w-7,h);c.lineTo(0,h);c.lineTo(0,7);c.closePath();
  c.fillStyle='#202a3a';c.fill();c.strokeStyle=colors.edge;c.lineWidth=1.25;c.stroke();
  const bx=6,by=26,bw=w-12,bh=20;
  roundedBox(c,bx,by,bw,bh,3,'#101d2c');
  c.save();c.clip();
  const fraction=Math.max(0,Math.min(1,current/total));
  if(feedback?.amount>0 && feedback.left>0){
    const delay=Math.min(1,feedback.left/feedback.duration*1.6);
    c.fillStyle='#ffe4b2';
    c.fillRect(bx,by,Math.min(1,fraction+feedback.amount/total*delay)*bw,bh);
  }
  const g=c.createLinearGradient(0,by,0,by+bh);
  g.addColorStop(0,colors.light);g.addColorStop(.34,colors.light);g.addColorStop(1,colors.dark);
  c.fillStyle=g;c.fillRect(bx,by,bw*fraction,bh);
  for(let i=1;i<=3;i++){
    c.fillStyle='rgba(19,37,49,.46)';c.fillRect(bx+bw*i/4,by,1.3,bh);
  }
  c.restore();c.restore();
  c.save();c.textBaseline='middle';c.textAlign=right?'right':'left';
  c.font='bold 14px system-ui, sans-serif';c.fillStyle='#fff9ec';
  c.fillText(name,right?x+w-10:x+10,y+14,w-20);
  c.textAlign='center';c.font='bold 14px system-ui, sans-serif';
  c.fillStyle='#fff';c.strokeStyle='#1b2a3c';c.lineWidth=3;c.lineJoin='round';
  const digits=current+' / '+total;
  c.strokeText(digits,x+w/2,y+36.5);c.fillText(digits,x+w/2,y+36.5);
  c.restore();
}

function drawDuelHud(c,d,name){
  duelMeter(c,8,name,d.hp,d.maxHp,d.heroFeedback,'hero');
  duelMeter(c,205,d.enemyName,d.enemyHp,d.enemyMaxHp,d.enemyFeedback,'enemy');
  c.save();c.translate(195,46);c.rotate(Math.PI/4);
  roundedBox(c,-10,-10,20,20,2,'#293347');
  c.lineWidth=1.4;c.strokeStyle='#e0c9af';c.stroke();c.rotate(-Math.PI/4);
  c.fillStyle='#fff5dd';c.font='bold 9px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('VS',0,.5);c.restore();
}

function impact(c,feedback,x,y,toward){
  if(!feedback||feedback.amount<=0)return;
  const progress=(feedback.duration-feedback.left)/.20;
  if(progress<0||progress>=1)return;
  const size=1+progress*.7,color=feedback.target==='hero'?'#ffad9d':'#abf4df';
  c.save();c.globalAlpha=1-progress;c.translate(x+toward*13,y);c.scale(size,size);
  c.fillStyle='#fff6d3';c.strokeStyle=color;c.lineWidth=2;
  c.beginPath();
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6, r=i%2===0?13:4;
    const px=Math.cos(angle)*r,py=Math.sin(angle)*r;
    if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
  }
  c.closePath();c.fill();c.stroke();
  for(let i=0;i<3;i++){
    const angle=-1.1+i*1.0;
    c.beginPath();c.moveTo(toward*Math.cos(angle)*20,Math.sin(angle)*20);
    c.lineTo(toward*Math.cos(angle)*28,Math.sin(angle)*28);c.stroke();
  }
  c.restore();
}

function hitLabel(c,event,x,y,outward,previous){
  if(!event||event.left<=0)return null;
  const amount=event.amount>0?'−'+event.amount:'0';
  const age=Math.max(0,Math.min(1,1-event.left/event.duration));
  c.save();c.font='bold 13px system-ui, sans-serif';
  const labelWidth=c.measureText(event.label).width;
  c.font='bold 19px system-ui, sans-serif';
  const numberWidth=c.measureText(amount).width, w=labelWidth+numberWidth+23;
  const center=Math.max(w/2+5,Math.min(385-w/2,x+outward*25));
  const left=center-w/2;
  let top=y-12-14*age;
  if(previous && top+30>previous.y && previous.y+30>top &&
     left<previous.x+previous.w+3 && previous.x<left+w+3)top=previous.y-33;
  c.globalAlpha=Math.min(1,(1-age)*4);
  const accent=event.target==='hero'&&event.amount>0?'#ffac9e':'#aef2e3';
  roundedBox(c,left,top,w,28,7,'#263042');c.strokeStyle=accent;c.lineWidth=1.4;c.stroke();
  c.textBaseline='middle';c.textAlign='left';c.fillStyle='#fff8ed';c.font='bold 13px system-ui, sans-serif';
  c.fillText(event.label,left+8,top+14.5);c.fillStyle=accent;c.font='bold 19px system-ui, sans-serif';
  c.fillText(amount,left+15+labelWidth,top+14.5);c.restore();
  return {x:left,y:top,w};
}

function duelOutcome(c,d){
  const won=d.outcome==='won',draw=d.outcome==='draw';
  c.save();
  roundedBox(c,103,99,184,76,8,'rgba(28,38,55,.94)');
  c.strokeStyle=won?fighterColors.hero.edge:fighterColors.enemy.edge;c.lineWidth=1.6;c.stroke();
  c.textAlign='center';c.textBaseline='middle';c.font='bold 23px system-ui, sans-serif';
  c.fillStyle=won?'#b0f4df':'#ffbcb5';c.fillText(draw?'무승부':won?'대련 승리':'대련 패배',195,122);
  c.fillStyle='#fff8ed';c.font='bold 14px system-ui, sans-serif';
  c.fillText(draw?'대련 시작을 눌러요':'남은 체력 '+d.hp+' · 반격 '+(d.countersLanded||0)+'회',195,152,172);c.restore();
}


function paintField(c,images,g,character,t){
  const layers=[],markers=[];
  for(const a of g.currentChapter.objects){
    layers.push({y:a.y+a.h,paint:()=>fieldObstacle(c,a)});
  }
  for(const s of g.spots){
    const teacher=s.kind==='teacher',size=teacher?62:g.room===4?78:68;
    layers.push({y:s.y,paint:()=>{
      shadow(c,s.x,s.y,teacher?13:16);
      if(teacher)mentor(c,images.mentors,g.room,s.x,s.y+Math.sin(t*2)*.5,size,s.x>g.player.x?-1:1);
      else sprite(c,images['rival-'+rivalArt[g.room]],0,0,s.x,s.y+Math.sin(t*2.1)*.5,size,s.x>g.player.x?-1:1);
      if(s.active)markers.push([s.x,s.y-size*.88,g.nearTarget&&g.target?.id===s.id]);
    }});
  }
  const p=g.player;
  layers.push({y:p.y,paint:()=>{shadow(c,p.x,p.y,13);drawExplorer(c,images,character,{...p,hammerAge:99},1.05);}});
  layers.sort((a,b)=>a.y-b.y);
  for(const item of layers)item.paint();
  for(const [x,y,near] of markers)questMarker(c,x,y,t,near);
}

function actionColumn(action,move,hero){
  const startup=action.startup??move.startup;
  if(action.age<startup)return action.age<startup*(hero ? .70 : .60)?0:1;
  const activeAge=action.age-startup;
  if(activeAge<move.active)return hero&&activeAge<move.active*.32?1:2;
  return 3;
}
function arc(c,x,y,r,start,end,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,start,end);c.stroke();
}
function curve(c,points,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(points[0],points[1]);
  c.bezierCurveTo(points[2],points[3],points[4],points[5],points[6],points[7]);c.stroke();
}
function charge(c,x,y,r,p,color){
  c.save();c.translate(x,y);c.globalAlpha=.36+.6*p;
  arc(c,0,0,r*(1.4-.4*p),p*4,p*4+Math.PI*1.45,color,2);
  arc(c,0,0,r*.66,-p*4,-p*4+Math.PI*1.5,'#fff2cf',1.5);c.restore();
}
// The drawn stroke follows the descending hand or foot in the aerial contact frame.
function aerialStroke(c,id,reach){
  if(id==='punch'){
    curve(c,[38,-62,45,-62,reach-3,-56,reach+3,-54],'#b8f4eb',2.1);
    curve(c,[42,-60,49,-59,reach-1,-55,reach+4,-56],'#fff1d4',1.2);
  }else{
    curve(c,[33,-39,44,-35,reach-16,-34,reach,-24],'#a3eee6',2.8);
    curve(c,[43,-36,53,-34,reach-8,-31,reach+1,-27],'#fff4d5',1.4);
  }
}
function takeoff(c,d){
  const height=d.heroHeight;
  if(height<=0||height>=26||d.heroVelocity<=0||d.riseFlight)return;
  const p=height/26;
  c.save();c.translate(d.heroX,ground+1);c.globalAlpha=(1-p)*.8;c.lineCap='round';
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    curve(c,[8+3*p,-1,13+6*p,-1,18+8*p,-2,19+9*p,-5-p],'#f6e6c4',1.7);
    c.restore();
  }
  c.restore();
}
function technique(c,id,action,face,x,foot,hero,room,airborne=false){
  const move=WUXIA_MOVES[id],time=action.age,startup=action.startup??move.startup;
  if(time>=startup+move.active)return;
  const p=Math.min(1,time/startup),range=move.reach,color=hero?'#a8f1e6':themes[room];
  c.save();c.translate(x,foot);c.scale(face,1);c.lineCap='round';c.lineJoin='round';
  if(move.projectile){
    if(time<startup){
      const [x0,h0,x1,h1]=gathers[id];
      const stage=p<(hero ? .70 : .60)?0:1;
      const flash=Math.max(0,(p-.84)/.16);
      const x=stage?x1:x0,h=stage?h1:h0;
      const originX=move.projectile.originX;
      charge(c,x+(originX-x)*flash,-(h+(move.projectile.height-h)*flash)*vertical,4+5*p,p,color);
    }else{
      // The brief release glint is on the same coordinate as the physical shot.
      const launch=(time-startup)/move.active;
      c.globalAlpha=1-launch;
      arc(c,move.projectile.originX,-move.projectile.height*vertical,3+launch*8,-1.4,1.1,color,1.5);
    }
  }else if(time<startup){
    if(!hero){
      const w=Math.max(20,range);
      const fade=c.createLinearGradient(0,0,w,0);fade.addColorStop(0,'rgba(255,222,162,0)');fade.addColorStop(1,'rgba(255,203,142,.50)');
      c.fillStyle=fade;c.beginPath();c.ellipse(w*.5,0,w*.5,3.5,0,0,2*Math.PI);c.fill();
    }
    if(id==='break'||id==='ironFist'||id==='dragonBreak')charge(c,21,-50,9+9*p,p,color);
  }else{
    const level=Math.max(3,(move.low+move.high)*.5)*vertical;
    c.globalAlpha=.94;
    if(airborne){
      aerialStroke(c,id,range);c.restore();return;
    }
    switch(id){
      case 'punch': case 'ironFist':
        for(let i=0;i<3;i++)curve(c,[20+i*5,-level-7+i*7,30,-level+i*5,range-13,-level+i*5,range-2,-level+i*3],i===1?'#ffefd6':color,i===1?2.4:1.3);
        break;
      case 'kick': case 'blueDash': case 'snowPalm':
        curve(c,[9,-30,25,-18,48,-28,range,-level],color,4);
        curve(c,[20,-24,41,-19,57,-29,range-1,-level+8],'#fff4d7',1.8);break;
      case 'fanPalm':
        for(let i=0;i<3;i++)curve(c,[16,-90+i*5,45,-100+i*5,72,-85+i*5,range-i*3,-45+i*4],i===0?'#fff4db':color,i===1?3:1.5);
        break;
      case 'rise':
        curve(c,[7,-10,37,-19,53,-61,range-4,-99],color,4);
        curve(c,[12,-4,46,-19,57,-52,range+1,-84],'#fff6d4',1.6);break;
      case 'dragonClaw':
        for(let i=0;i<3;i++)curve(c,[18,-96+i*6,41,-103+i*6,56,-74+i*6,range-i*3,-53+i*6],i===1?'#f3d6f2':color,2.2);
        break;
      case 'break': case 'dragonBreak':
        curve(c,[18,-35,38,-31,range-8,-46,range,-62],color,4);
        curve(c,[21,-73,43,-85,range-13,-69,range,-59],'#fff1cc',2);
        for(let i=0;i<3;i++)arc(c,range-15,-59,9+i*5,-.95,.82,color,1.15);
        break;
    }
  }
  c.restore();
}

function projectile(c,s,t){
  const x=s.x,y=ground-s.height*vertical,r=s.radius;
  c.save();c.translate(x,y);c.scale(s.facing,1);c.lineCap='round';
  switch(s.move){
    case 'trainingRing':
    case 'ironQuake':{
      const training=s.move==='trainingRing';
      c.strokeStyle=training?'#4d7479':'#655449';c.lineWidth=4;
      c.beginPath();c.ellipse(0,0,r*.86,r*vertical,0,0,Math.PI*2);c.stroke();
      c.strokeStyle=training?'#a0f3da':'#ffd19b';c.lineWidth=1.7;c.stroke();
      if(!training)for(let i=0;i<3;i++){
        curve(c,[-r-12-i*6,9,-r-4-i*6,1,-r-7-i*4,-8,-r-2-i*4,-12],'#e6be92',1.5);
      }
      break;
    }
    case 'snowNeedle':
      c.fillStyle='#d8eeff';c.strokeStyle='#658eb8';c.lineWidth=1.4;c.beginPath();
      c.moveTo(-r*2,0);c.lineTo(-r*.5,-r*.65);c.lineTo(r,0);c.lineTo(-r*.5,r*.65);c.closePath();c.fill();c.stroke();
      curve(c,[-r*3,2,-r*2,1,-r,1,r*.25,0],'#fff',1.3);break;
    case 'fanSweep':
      curve(c,[-r*3.3,8,-r*1.5,3,-r,-12,r,0],'#ffb9a1',4);
      curve(c,[-r*2.8,12,-r,9,-r*.5,-4,r,0],'#fff3c6',1.7);break;
    default:{
      const dragon=s.move==='dragonWave',foam=s.move==='blueWave';
      const mid=dragon?'#d79ddd':foam?'#7dd5ef':'#98eedb',outer=dragon?'#975c96':foam?'#4394b7':'#419b94';
      for(let i=0;i<2;i++){
        curve(c,[-r*3.2,-r+i*1.1*r,-r*1.65,-r*1.5+i*2*r,-r*1.2,r*.5-i*r,r*.2,0],mid,2);
      }
      c.beginPath();c.ellipse(0,0,r,r*1.06,0,0,2*Math.PI);c.fillStyle=outer;c.fill();
      c.fillStyle=mid;c.beginPath();c.ellipse(1,-1,r*.72,r*.82,0,0,2*Math.PI);c.fill();
      const ang=t*7;arc(c,0,0,r*.58,ang,ang+4.15,'#fff8e3',2);break;
    }
  }
  c.restore();
}

function guard(c,x,y,face,t,color,braced=false){
  c.save();c.translate(x,y);c.scale(face,1);
  if(braced){
    // A compact shield follows the leading arm while a braced strike is winding up.
    c.translate(25,-67);
    c.strokeStyle=color;c.fillStyle='rgba(40,53,68,.72)';c.lineWidth=1.9;c.beginPath();
    c.moveTo(0,-12);c.quadraticCurveTo(7,-10,12,-9);c.lineTo(11,1);
    c.quadraticCurveTo(8,9,0,13);c.quadraticCurveTo(-6,9,-9,3);
    c.lineTo(-11,-8);c.closePath();c.fill();c.stroke();
    c.strokeStyle='#fff7dd';c.lineWidth=1.4;c.beginPath();c.moveTo(-4,-1);c.lineTo(-1,3);c.lineTo(5,-4);c.stroke();
    arc(c,0,0,16,-.98,.74,color,1.4);c.restore();return;
  }
  const radius=25+Math.sin(t*3)*1.4;
  c.fillStyle='rgba(154,224,221,.10)';c.strokeStyle=color;c.lineWidth=2.4;
  c.beginPath();c.moveTo(21,-90);c.quadraticCurveTo(25+radius,-73,25+radius,-61);
  c.quadraticCurveTo(24+radius,-42,24,-29);c.quadraticCurveTo(33,-58,21,-90);c.fill();c.stroke();c.restore();
}

function downedFighter(c,atlas,row,d,side,size){
  const fall=d.knockdown[side],p=fall.progress,height=d[side+'Height'];
  const facing=-fall.direction,x=d[side+'X'],y=ground-height*vertical;
  let col=0;
  if(fall.landed||(p>=.91&&height<.6))col=3;
  else if(p>=.52&&height<12)col=2;
  else if(p>=.15)col=1;
  c.save();c.translate(x,y);
  if(col===1)c.rotate(-facing*.045*Math.sin(p*Math.PI));
  sprite(c,atlas,col,row,0,0,size,facing);c.restore();
  const sinceImpact=d.fallAge-fall.impactTime;
  if(sinceImpact<0||sinceImpact>.23||height>2)return;
  const spread=sinceImpact/.23;
  c.save();c.translate(x,ground+1);c.globalAlpha=.78*(1-spread);c.lineCap='round';
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    curve(c,[17+spread*17,0,25+spread*15,-1,32+spread*11,-1,37+spread*12,-3-spread*3],'#f2debb',2);
    c.restore();
  }
  c.restore();
}
function finalContact(c,d,t){
  const age=d.fallAge;
  if(!d.finishingHits||age>=.24)return;
  const fade=1-age/.24;
  for(const hit of [d.finishingHits.hero,d.finishingHits.enemy]){
    if(!hit)continue;
    if(d.hitstop&&hit.projectile){
      const shot=WUXIA_MOVES[hit.move]?.projectile;
      if(shot)projectile(c,{move:hit.move,x:hit.shotX,height:hit.shotHeight,facing:hit.facing,radius:shot.radius},t);
    }
    const x=hit.x,y=ground-hit.height*vertical;
    c.save();c.translate(x,y);c.scale(hit.facing,1);c.globalAlpha=fade;
    const radius=7+(1-fade)*8;
    c.lineCap='round';c.lineWidth=2.1;c.strokeStyle='#ffddab';
    for(const angle of [-2.3,-.95,.08,.94]){
      c.beginPath();c.moveTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
      c.lineTo(Math.cos(angle)*(radius+7),Math.sin(angle)*(radius+7));c.stroke();
    }
    c.fillStyle='#fff2c6';c.beginPath();
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4,r=i%2?2.7:radius*.85;
      const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
      if(i)c.lineTo(dx,dy);else c.moveTo(dx,dy);
    }
    c.closePath();c.fill();c.restore();
  }
}
function fighterShadow(c,x,height,base,fall){
  if(!fall){shadow(c,x,ground,Math.max(10,base-height*.15));return;}
  c.save();c.translate(x,ground);c.scale(1,1-.42*fall.progress);
  shadow(c,0,0,Math.max(10,base+fall.progress*25-height*.16));c.restore();
}

function drawHero(c,images,character,d,t){
  if(d.knockdown?.hero&&!(d.hitstop&&d.finishingHits?.enemy&&d.heroAction)){
    downedFighter(c,images['fall-fighters'],jumpRows[character.id]/3,d,'hero',139);return;
  }
  const action=d.heroAction,pose=d.heroPose,face=action?.facing||d.heroFacing||1;
  const x=d.heroX,y=ground-d.heroHeight*vertical,img=images['hero-'+character.id];
  const airborneAttack=Boolean(action?.airborne&&d.heroHeight>0);
  c.save();
  if(action){
    const move=WUXIA_MOVES[action.id];
    const strike=d.finishingHits?.enemy;
    const contact=d.hitstop&&!strike?.projectile&&strike?.move===action.id;
    const col=contact?2:actionColumn(action,move,true);
    if(airborneAttack){
      const row=jumpRows[character.id]+(action.id==='punch'?1:2);
      sprite(c,images['air-heroes'],col,row,x,y,139,face);
    }else sprite(c,img,col,heroRows[action.id],x,y,139,face);
  }else if(pose==='guard'||d.guarding){
    sprite(c,img,2,heroRows.guard,x,y,139,face);
  }else if(pose==='hurt'){
    c.translate(x,y);c.rotate(-face*.12);sprite(c,img,3,heroRows.guard,0,0,139,face);
  }else if(pose==='jump'||d.heroHeight>0){
    // Select takeoff, tuck, apex and landing from actual flight, even at a low frame rate.
    const speed=d.heroVelocity;
    const col=speed>165?0:speed>32?1:speed>-135?2:3;
    sprite(c,images['air-heroes'],col,jumpRows[character.id],x,y,139,face);
  }else{
    c.translate(x,y);
    drawExplorer(c,images,character,{x:0,y:0,dir:face>0?'right':'left',moving:pose==='walk',walk:t,hammerAge:99},2.39,'flat');
  }
  c.restore();
  if(d.guarding)guard(c,x,y,face,t,'#b3f2e6');
  if(action)technique(c,action.id,action,face,x,y,true,0,airborneAttack);
}
function drawRival(c,images,g,d,t){
  if(d.knockdown?.enemy&&!(d.hitstop&&d.finishingHits?.hero&&d.enemyAction)){
    downedFighter(c,images['fall-fighters'],4+g.room,d,'enemy',g.room===4?154:137);return;
  }
  const room=g.room,action=d.enemyAction,face=action?.facing||d.enemyFacing||-1;
  const y=ground-d.enemyHeight*vertical,pose=d.enemyPose;
  let row=0,col=pose==='hurt'?3:d.enemyGuarding||pose==='guard'?2:pose==='walk'?1:0;
  if(action){
    row=1+g.currentChapter.enemyMoves.indexOf(action.id);
    const strike=d.finishingHits?.hero;
    const contact=d.hitstop&&!strike?.projectile&&strike?.move===action.id;
    col=contact?2:actionColumn(action,WUXIA_MOVES[action.id],false);
  }
  const x=d.enemyX;
  c.save();c.translate(x,y);
  if(pose==='hurt'||d.outcome==='won')c.rotate(-face*.1);
  sprite(c,images['rival-'+rivalArt[room]],col,row,0,pose==='walk'?Math.sin(t*9)*1.8:0,room===4?154:137,face);c.restore();
  if(action)technique(c,action.id,action,face,x,y,false,room);
  if(d.enemyGuarding)guard(c,x,y,face,t,themes[room],!!action);
}
function trainingHud(c,g){
  const tr=g.training,name=WUXIA_MOVES[tr.skill].name+' 수련';
  c.save();c.textBaseline='middle';c.textAlign='left';
  roundedBox(c,12,12,366,68,9,'rgba(31,46,58,.94)');
  c.strokeStyle=themes[g.room];c.lineWidth=1.3;c.stroke();
  c.font='bold 16px system-ui,sans-serif';c.fillStyle='#fff4dd';c.fillText(name,25,32);
  const after=35+c.measureText(name).width;
  c.font='600 12px system-ui,sans-serif';c.fillStyle='#d8e0da';
  c.fillText(g.currentChapter.teacher,after,32,285-after);
  c.textAlign='right';c.font='bold 15px system-ui,sans-serif';c.fillStyle=themes[g.room];
  c.fillText(tr.progress+' / '+tr.required,365,32);
  c.textAlign='left';c.fillStyle='#f2efe9';c.font='bold 14px system-ui,sans-serif';
  if(tr.skill==='rise'&&!tr.completeLeft){
    let x=25;
    for(const [done,label] of [[tr.clearedWave,'파동 넘기'],[tr.bellTouched,'종 울리기']]){
      c.strokeStyle=done?'#a8efcd':'#93a8ac';c.lineWidth=1.5;
      c.beginPath();c.arc(x+5,59,5,0,Math.PI*2);if(done){c.fillStyle='#a8efcd';c.fill();}else c.stroke();
      c.fillStyle='#f2efe9';c.fillText(label,x+16,59);x+=100;
    }
  }else{
    const objective=tr.completeLeft?'수련을 마쳤어요!':tr.skill==='break'?
      (tr.guarded?'방패 닫힘 · 파쇄장으로 격파':'방패 열림 · 닫힐 때를 기다려요'):tr.goal;
    c.fillText(objective,25,59,334);
  }
  c.restore();
}
function trainingFeedback(c,event,tr,d){
  if(!event||event.left<=0)return;
  const hero=event.target==='hero';
  const x=hero?d.heroX:(event.x??tr.targetX);
  const height=hero?d.heroHeight:(event.height??tr.targetHeight);
  const y=ground-height*vertical;
  c.save();c.textBaseline='middle';c.font='bold 14px system-ui,sans-serif';
  const w=c.measureText(event.label).width+17;
  const cx=Math.max(6+w/2,Math.min(384-w/2,x));
  const cy=hero?y-145:y-35-(1-event.left/event.duration)*10;
  c.globalAlpha=Math.min(1,event.left*5);
  roundedBox(c,cx-w/2,cy-12,w,24,6,'rgba(34,47,61,.93)');
  c.strokeStyle=event.amount?'#adebd1':'#f3d6ab';c.lineWidth=1.3;c.stroke();
  c.fillStyle='#fffae9';c.textAlign='center';c.fillText(event.label,cx,cy+1);
  c.restore();
  if(!hero&&event.amount>0)impact(c,event,x,y,0);
}
function trainingCoach(c,images,g){
  const tr=g.training,success=tr.progress>0&&Number.isFinite(tr.lastRepAt)&&tr.age-tr.lastRepAt<2;
  const speech=tr.completeLeft?2:success?1:tr.age<2.7?0:-1;
  const beat=speech===2?tr.age*9:speech>=0?tr.age*6:tr.age*2;
  // In the open veranda the wooden floor begins below the river-facing threshold.
  const coachFloor=g.room===0?387:362;
  shadow(c,46,coachFloor,13);
  c.save();c.translate(46,coachFloor);c.rotate(Math.sin(beat)*(speech>=0 ? .028 : .010));
  mentor(c,images.mentors,g.room,0,speech===2?-Math.abs(Math.sin(beat))*2:0,72,g.duel.heroX<46?-1:1);
  c.restore();
  if(speech<0)return;
  const lines=coachLines[g.room][speech];
  if(!lines.length)return;
  c.save();c.font='bold 13px system-ui,sans-serif';c.textAlign='left';c.textBaseline='middle';
  const x=12,y=coachFloor-136,w=Math.max(...lines.map(line=>c.measureText(line).width))+23,h=12+lines.length*17;
  c.strokeStyle='#584f52';c.lineWidth=1.4;
  roundedBox(c,x,y,w,h,9,'#fff5df');c.stroke();
  c.beginPath();c.moveTo(x+21,y+h-1);c.lineTo(x+30,y+h+10);c.lineTo(x+34,y+h-1);
  c.fillStyle='#fff5df';c.fill();c.stroke();
  c.fillStyle='#313240';
  lines.forEach((line,i)=>c.fillText(line,x+11,y+13+i*17));
  c.restore();
}
function drawSide(c,images,g,character,t){
  const d=g.duel,tr=g.training,heroY=ground-d.heroHeight*vertical;
  if(tr){
    trainingCoach(c,images,g);
    trainingProp(c,tr,ground,vertical,t);
  }else fighterShadow(c,d.enemyX,d.enemyHeight,24,d.knockdown?.enemy);
  fighterShadow(c,d.heroX,d.heroHeight,23,d.knockdown?.hero);
  if(!d.outcome)takeoff(c,d);
  // The falling figure stays in front of the standing opponent until it settles.
  const heroInFront=Boolean(d.knockdown?.hero&&!d.knockdown.enemy)||d.heroHeight>d.enemyHeight+18;
  if(!tr&&heroInFront){
    drawRival(c,images,g,d,t);drawHero(c,images,character,d,t);
  }else{
    drawHero(c,images,character,d,t);
    if(!tr)drawRival(c,images,g,d,t);
  }
  for(const shot of d.projectiles)projectile(c,shot,t);
  if(tr){
    trainingFeedback(c,d.heroFeedback,tr,d);trainingFeedback(c,d.enemyFeedback,tr,d);
    trainingHud(c,g);return;
  }
  const toward=d.heroFacing||1,enemyY=ground-d.enemyHeight*vertical;
  if(d.outcome)finalContact(c,d,d.time+d.fallAge);
  else{
    impact(c,d.heroFeedback,d.heroX,heroY-58,toward);
    impact(c,d.enemyFeedback,d.enemyX,enemyY-58,-toward);
  }
  const first=hitLabel(c,d.heroFeedback,d.heroX,Math.max(99,heroY-140),-toward);
  hitLabel(c,d.enemyFeedback,d.enemyX,Math.max(99,enemyY-140),toward,first);
  drawDuelHud(c,d,character.name||'탐험가');
  if(d.outcome&&d.fallAge>=.25)duelOutcome(c,d);
}

export class WuxiaRenderer{
  constructor(canvas,images,{tutorial=false}={}){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.images=images;this.tutorial=tutorial;
  }
  briefing(c,character,t){
    drawWuxiaBriefing(c,this.images.entrance,(x,y,scale=1,dir='right',moving=false,walk=t)=>{
      drawExplorer(c,this.images,character,{x,y,dir,moving,walk,hammerAge:99},scale);
    },t);
  }
  prepareEnding(){
    if(!this.images.endingRequest){
      // Only the last chapter needs the summit and the ceremonial poses.
      const requests=['summit-dawn','summit-salute'].map(async id=>{
        this.images[id]=await loadImage('wuxia/'+id+'.webp');
      });
      this.images.endingRequest=Promise.allSettled(requests);
    }
    return this.images.endingRequest;
  }
  drawEnding(character,age){
    this.prepareEnding();
    const c=this.ctx;
    c.save();beginScene(c);c.translate(0,170);
    c.beginPath();c.rect(0,0,390,500);c.clip();
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    paintWuxiaEnding(c,this.images,character,age);
    c.restore();
  }
  drawWaiting(game,character){this.draw(game,character);}
  effect(){}
  draw(game,character){
    if(game.ending&&(game.phase==='ending'||game.phase==='complete')){
      this.drawEnding(character,game.ending.age);
      return;
    }
    if(!this.tutorial&&game.room===4&&!this.images.endingRequest&&
       (game.phase==='explore'||game.phase==='prefight'||game.phase==='duel'))this.prepareEnding();
    const c=this.ctx,images=this.images;
    const finishing=game.duel?.outcome?game.duel:null;
    const t=(game.elapsed||0)+(finishing?finishing.fallAge-finishing.outcomeAge:0);
    const side=game.phase==='training'||game.phase==='duel'||(game.phase==='complete'&&finishing?.outcome==='lost'),room=game.room;
    c.save();beginScene(c);c.translate(0,170);c.beginPath();c.rect(0,0,390,500);c.clip();
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    const scene=side&&room===0?'veranda':rooms[room];
    environment(c,images[scene],room,t);
    if(side)drawSide(c,images,game,character,t);else paintField(c,images,game,character,t);
    for(const e of game.effects||[]){
      if(e.type!=='card')continue;
      c.save();c.globalAlpha=Math.min(1,Math.max(0,1.6-e.age*1.35));drawClueCard(c,e.x,e.y-35-e.age*30,18,24);c.restore();
    }
    c.restore();
  }
}
