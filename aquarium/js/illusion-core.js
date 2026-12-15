import {FieldGame,clamp} from './field-base.js';
import {CLUE_PUZZLES} from './clue-puzzles.js';

export const ILLUSION = Object.freeze({
  rooms:['거인의 방','뒤바뀐 세상','시간의 방'],
  duration:120, flashes:2, freezeSeconds:5, turnSeconds:.30,
  ...CLUE_PUZZLES.illusion
});

// Projection is shared with the painter. A step is 45 degrees clockwise from
// the near side. Decks in different depth planes meet only in the picture.
export const TILT=.88, STEP=Math.PI/4;
export const project=(b,a,x,y,lift=0)=>({
  x:b.x+x*Math.cos(a*STEP)-y*Math.sin(a*STEP),
  y:b.y+TILT*(x*Math.sin(a*STEP)+y*Math.cos(a*STEP))-lift
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const approach=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const mod8=n=>((n%8)+8)%8;

function exhibit(kind,turn,start,goal,opts={}){
  const b={kind,turn,start,goal,x:195,y:256,r:115,reach:41,rise:0,...opts};
  // The longitudinal coordinate is the ordinate of the artwork. Sampling
  // arc length prevents a curved handle from being faster than a straight deck.
  const points=[];
  let total=0;
  for(let j=0;j<=160;j++){
    const u=j/160,y=(1-2*u)*b.r;
    let x=0;
    if(kind==='cup')x=68*(1-(y/b.r)**2);
    if(kind==='glasses'){
      const v=(Math.abs(y)-59)/49;
      x=Math.sign(y)*49*Math.sqrt(Math.max(0,1-v*v));
    }
    if(kind==='frame')x=Math.min(b.r*.58,(b.r-Math.abs(y))*1.65);
    if(kind==='window')x=-Math.sin(Math.PI*u)*b.r*.7;
    const p={x,y,lift:u*b.rise};
    if(j)total+=distance(points[j-1],p);
    p.s=total;
    points.push(p);
  }
  return {...b,points,length:total};
}
const top={x:195,y:168,r:73,reach:34};
const bottom={x:195,y:168+214*TILT,r:73,reach:34};
export const EXHIBITS = [
  [exhibit('cup',-2,0,4)],
  [exhibit('pencil',-1,1,3)],
  [exhibit('glasses',1,6,3)],
  [exhibit('stairs',0,0,6,{rise:38})],
  [exhibit('window',2,1,4,bottom),exhibit('stairs',-1,0,5,{...top,rise:27})],
  [exhibit('frame',0,7,4,bottom),exhibit('window',2,0,3,top)],
  [exhibit('clock',1,0,4,{swing:-2,period:2.4})],
  [exhibit('gear',-1,1,4,bottom),exhibit('gear',1,0,5,{...top,drive:-1,period:1.5})],
  [exhibit('carousel',-2,7,4,{...bottom,drive:1,period:1.65}),
   exhibit('clock',2,0,3,{...top,swing:2,period:1.65})]
];

// Each automatic exhibit dwells at a station, then travels to the next one.
// The timer and player movement are independent of this animation clock.
function motion(b,time){
  if(!b.period)return 0;
  const u=time/b.period,n=Math.floor(u),k=smooth(clamp((u-n-.51)/.49,0,1));
  return b.drive?(n+k)*b.drive:(n%2?1-k:k)*b.swing;
}

// A frozen exhibit must still be reachable with 45-degree turns. If the
// button is pressed in transit, land on the closest usable notch. A swinging
// island has an extra notch halfway along its two-step journey.
function freezeAt(b,time){
  if(!b)return time;
  const u=time/b.period,n=Math.floor(u),f=u-n;
  if(f<=.51)return time;
  const k=smooth((f-.51)/.49);
  const notch=b.drive?(k < .5 ? .51 : 1):[.51,.755,1][Math.round(2*k)];
  return (n+notch)*b.period;
}

export function platform(b,end,time){
  const a=end?b.goal+(b.swing?motion(b,time):0):b.start;
  const point=(extra)=>project(b,a,0,b.r+extra,end?b.rise:0);
  return {a,edge:point(0),center:point(b.reach)};
}
export function bridgePoint(b,a,s){
  if(s<=0)return project(b,a,0,b.r);
  if(s>=b.length)return project(b,a,0,-b.r,b.rise);
  let l=0,h=b.points.length-1;
  while(l+1<h){const m=(l+h)>>1;if(b.points[m].s<=s)l=m;else h=m;}
  const p=b.points[l],q=b.points[h],t=(s-p.s)/(q.s-p.s);
  return project(b,a,approach(p.x,q.x,t),approach(p.y,q.y,t),approach(p.lift,q.lift,t));
}
export function socket(b,a,end,time){
  const pad=platform(b,end,time);
  const d0=distance(bridgePoint(b,a,0),pad.edge);
  const d1=distance(bridgePoint(b,a,b.length),pad.edge);
  return {...pad,tip:d0<d1?0:1,joined:Math.min(d0,d1)<10};
}

export class IllusionGame extends FieldGame{
  constructor({onEvent=()=>{}}={}){
    super(ILLUSION.duration,onEvent);
    this.flashes=ILLUSION.flashes;
    this.itemKind='illusionFreeze';
    this.itemLabel='시간 정지';
    this.freezeLeft=0;
    this.loadStage(0);
  }
  loadStage(index){
    if(!Number.isInteger(index)||!EXHIBITS[index])throw Error('Unknown illusion stage');
    this.stepIndex=index;
    this.room=Math.floor(index/3);
    this.section=index%3;
    this.bridges=EXHIBITS[index];
    this.turns=this.bridges.map(b=>b.turn);
    this.leg=0;
    this.autoTime=0;
    this.sceneTime=0;
    this.transitionLeft=0;
    this.effects=[];
    this.message='';this.messageLeft=0;
    this.resetFooting();
  }
  resetFooting(landed=false){
    this.zone='start';this.s=0;this.overhang=0;this.fallLeft=0;
    this.landingGrace=landed ? .38 : 0;
    this.turn=null;this.queuedMove=null;
    Object.assign(this.player,this.near.center,{dir:'up',moving:false,walk:0});
  }
  get bridge(){return this.bridges[this.leg];}
  get canRotate(){return super.canMove&&!this.turn&&!this.fallLeft;}
  get canMove(){return this.canRotate;}
  get canFreeze(){return super.canMove&&this.room===2&&this.flashes>0&&this.freezeLeft<=0&&!this.fallLeft;}
  get near(){return socket(this.bridge,this.angle(),false,this.autoTime);}
  get far(){return socket(this.bridge,this.angle(),true,this.autoTime);}
  get goal(){return platform(this.bridges.at(-1),true,this.autoTime).center;}
  angle(index=this.leg){
    const b=this.bridges[index];
    const fraction=this.turn&&index===this.leg?this.turn.sign*smooth(this.turn.age/ILLUSION.turnSeconds):0;
    return this.turns[index]+fraction+(b.drive?motion(b,this.autoTime):0);
  }
  // Room changes follow the nine pickups. No side exit can skip a puzzle.
  goRoom(){return false;}
  rotate(sign){
    if(!this.canRotate||![-1,1].includes(sign))return false;
    this.turn={age:0,sign};
    this.landingGrace=0;
    this.player.moving=false;
    this.overhang=0;
    this.queuedMove=null;
    this.message='';this.messageLeft=0;
    return true;
  }
  flash(){
    if(!this.canFreeze)return false;
    this.autoTime=freezeAt(this.bridges.slice(this.leg).find(b=>b.period),this.autoTime);
    Object.assign(this.player,this.position());
    this.flashes--;this.freezeLeft=ILLUSION.freezeSeconds;
    this.effects.push({type:'freeze',age:0});
    return true;
  }
  beginAction(){return false;}
  releaseAction(){}
  cancelAction(){this.queuedMove=null;}
  position(){
    const b=this.bridge;
    if(this.zone==='bridge')return bridgePoint(b,this.angle(),this.s);
    const pad=this.zone==='start'?this.near:this.far;
    const k=this.s/b.reach;
    return {x:approach(pad.center.x,pad.edge.x,k),y:approach(pad.center.y,pad.edge.y,k)};
  }
  fall(dt){
    this.overhang+=dt;
    if(this.overhang<.36)return;
    this.fallLeft=.64;
    this.queuedMove=null;
    this.overhang=0;
    this.say('발자국이 보일 때 건너세요.',1.65);
  }
  reachIsland(){
    if(this.leg<this.bridges.length-1){
      this.leg++;
      this.resetFooting(true);
      this.say('다음 전시물을 돌려 보세요.',1.25);
      return;
    }
    const p=this.goal;
    this.player.x=p.x;this.player.y=p.y;this.player.moving=false;
    this.zone='finish';this.queuedMove=null;
    this.transitionLeft=.85;
    this.freezeLeft=0;this.message='';this.messageLeft=0;
    this.award(this.stepIndex+1,p.x,p.y-21);
  }
  move(dt,input){
    this.sceneTime+=dt;
    if(this.zone==='finish'){
      this.player.moving=false;
      if(this.transitionLeft===0&&this.stepIndex<8)this.loadStage(this.stepIndex+1);
      return;
    }
    this.autoTime+=Math.max(0,dt-this.freezeLeft);
    this.freezeLeft=Math.max(0,this.freezeLeft-dt);
    if(this.fallLeft){
      this.fallLeft=Math.max(0,this.fallLeft-dt);
      if(!this.fallLeft)this.resetFooting(true);
      return;
    }
    const b=this.bridge,p=this.player;
    p.moving=false;
    if(this.turn){
      this.turn.age+=dt;
      if(this.turn.age+1e-7>=ILLUSION.turnSeconds){
        this.turns[this.leg]=mod8(this.turns[this.leg]+this.turn.sign);
        this.turn=null;
      }
      if(this.zone!=='start')Object.assign(p,this.position());
      return;
    }
    let x=Number(input.x)||0,y=Number(input.y)||0;
    if(this.queuedMove){
      if(!x&&!y)({x,y}=this.queuedMove);
      this.queuedMove.left-=dt;
      if(this.queuedMove.left<=0)this.queuedMove=null;
    }
    const span=Math.hypot(x,y),a=this.angle();
    const prev=this.position();
    Object.assign(p,prev);
    if(!span){this.overhang=0;this.landingGrace=0;return;}
    // Absorb the held direction from the previous crossing at a checkpoint.
    if(this.landingGrace>0){this.landingGrace=Math.max(0,this.landingGrace-dt);return;}
    x/=span;y/=span;
    // Follow the visible axis with one direction held, including curved
    // handles. Also accept a horizontal push along a sharply bent rim.
    const speed=103*dt;
    let pushed=false,walking=false;
    if(this.zone==='bridge'){
      const dot=x*Math.sin(a*STEP)-y*Math.cos(a*STEP);
      let direction=Math.abs(dot)>.49?Math.sign(dot):0;
      if(!direction){
        const q=bridgePoint(b,a,this.s+4),r=bridgePoint(b,a,this.s-4);
        const tangent=((q.x-r.x)*x+(q.y-r.y)*y)/(distance(q,r)||1);
        if(Math.abs(tangent)>.64)direction=Math.sign(tangent);
      }
      const next=this.s+direction*speed;
      this.s=clamp(next,0,b.length);
      if(next<0||next>b.length){
        const tip=next<0?0:1,near=this.near,far=this.far;
        if(far.joined&&far.tip===tip){this.zone='exit';this.s=b.reach-1;}
        else if(near.joined&&near.tip===tip){this.zone='start';this.s=b.reach-1;}
        else pushed=true;
      }
      walking=!!direction;
    }else{
      const pad=this.zone==='start'?this.near:this.far;
      const dot=x*Math.sin(pad.a*STEP)-y*Math.cos(pad.a*STEP);
      const dir=Math.abs(dot)>.49?Math.sign(dot):0;
      const next=this.s+dir*speed;
      this.s=clamp(next,0,b.reach);
      if(next>b.reach){
        if(pad.joined){this.zone='bridge';this.s=pad.tip?b.length-1:1;}
        else pushed=true;
      }else if(next<=6&&this.zone==='exit'&&dir<0){
        this.reachIsland();return;
      }
      walking=!!dir;
    }
    if(pushed)this.fall(dt);else this.overhang=0;
    const pos=this.position(),dx=pos.x-prev.x,dy=pos.y-prev.y;
    p.moving=walking&&Math.hypot(dx,dy)>.01;
    if(p.moving){
      p.dir=Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
      p.walk+=dt;
    }
    Object.assign(p,pos);
  }
  tick(){}
  restoreResult(rec){
    this.loadStage(Math.min(8,rec.clues?.length??0));
    super.restoreResult({...rec,room:this.room});
  }
}
