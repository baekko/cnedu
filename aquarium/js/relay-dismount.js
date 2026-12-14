// Local frame of the two stopped horses. Pose data are in the same units as
// relay-horse: hoof line = 0, x = 0 under the first saddle, +114 under the next.
import {courierArt} from './relay-horse.js';

const {ROBES, sleeve, sash, bag, spot, shape, line, courierBoot, courierTorso, courierHead}=courierArt;
const ink='#392333', gold='#ffd288', leather='#643135';
const clamp=x=>Math.max(0,Math.min(x,1));
const ease=x=>{x=clamp(x); return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const pi=Math.PI;

// Share the same supported weight shift in reverse for mounting. Both hands
// grasp the saddle while the outside boot clears the cantle. The far hand
// keeps its grip until the outside leg can take the rider's weight.
// time | hip x,y,lean | near ankle | far ankle | near grip | far grip
const poses=[
 [0,     -6,  -41,  .24,  -1.5,-23,  -11,-34,  14,-44,   16,-46],
 [.06,   -5.3,-39.6,.26,   -.5,-24,  -15,-39,   6,-42,    9,-44],
 [.115,  -6.5,-41,  .52,   -.5,-24,  -25,-44,   4,-41,    8,-42],
 [.165,  -7,  -40.5,.56,   -.5,-24,  -23,-35,   4,-41,    8,-42],
 [.225,  -8,  -36,  .48,   -.5,-24,  -19,-21,   4,-41,    8,-42],
 [.285,  -9,  -29,  .32,    -1,-22,  -15,-10,   4,-41,    7,-42],
 [.35,   -9,  -20.6,.22,    -2,-14,  -14,-2.5,  2,-34,    5,-40],
 [.396,  -9,  -17.3,.26,    -4,-2.5, -14,-2.5, -6,-20,    4,-28],
 [.42,   -9,  -18,  .21,    -4,-2.5, -14,-2.5, -9,-17,    2,-21]
];
function slide(t,rise) {
  let n=0;
  while(n<poses.length-2&&poses[n+1][0]<t)n++;
  const a=poses[n], b=poses[n+1];
  const u=clamp((t-a[0])/(b[0]-a[0]));
  // Limit each tangent so a planting foot never dips below the road.
  const tangent=(l,r)=>l*r>0?2*l*r/(l+r):0;
  const prev=poses[n-1]||a,next=poses[n+2]||b;
  const p=a.map((v,i)=>{
    const d=b[i]-v;
    const inSlope=tangent(v-prev[i],d),outSlope=tangent(d,next[i]-b[i]);
    return mix(v,b[i],ease(u))+u*(1-u)*mix(inSlope,-outSlope,u);
  });
  const inset=rise?3*ease((t-.27)/.08):0;
  return {
    hip:[p[1]-inset,p[2]],lean:p[3],
    near:[p[4]-inset,p[5],-.08*ease((.396-t)/.11)],
    far:[p[6]-inset,p[7],1.4*ease((.32-t)/.17)],
    grip:[p[8]-inset,p[9]],other:[p[10]-inset,p[11]],
    contact:1-ease((t-.27)/.07),
    reveal:ease((t-.075)/.045),
    seat:1-ease(t/.115),
    ground:ease((t-.29)/.09),walk:0,swing:0
  };
}

// Alternate fixed heel-strike positions. Only the free leg moves, and each
// support foot stays exactly planted in ground space even as the camera pans.
const placements=[-14,-4,16,36,56,76,97,107];
const centres=[-9,6,26,46,66,86,102];
function crossing(time){
  const beat=clamp(time)*6;
  const i=Math.min(5,Math.floor(beat)),u=beat-i;
  const arc=Math.sin(pi*u);
  const progress=u+.14*u*(1-u)*(2*u-1);
  const x=mix(centres[i],centres[i+1],progress);
  const y=-18-1.85*arc*arc;
  const support=[placements[i+1],-2.5,0];
  const free=[mix(placements[i],placements[i+2],ease(u)),-2.5-6.5*arc,.8*arc*(1-u)];
  const walk=ease(beat)*ease(6-beat),swing=Math.cos(pi*beat);
  const reach=5.5-swing*(5.5+walk*5.5);
  return {
    hip:[x,y],lean:.21+walk*(.08+.045*swing),
    near:i%2?free:support,far:i%2?support:free,
    grip:[x+reach,y+1-5*walk-2*(1-swing)],
    other:[x+11-reach,y-3+2*(1-swing)-3*walk],
    seat:0,contact:0,ground:1,reveal:1,walk,swing
  };
}

function reins(c,x,bob,grips,held,visible){
  if(!visible)return;
  c.save();c.translate(x,bob);c.globalAlpha*=visible;
  for(const [index,hand] of grips.entries()){
    const path=new Path2D();
    path.moveTo(mix(7,hand[0],held),mix(-41,hand[1],held));
    path.quadraticCurveTo(25,-35+(index?7.5:3)+6*(1-held),39,-35);
    line(c,path,ink,1.85);line(c,path,'#bc6642',.65);
  }
  spot(c,39,-35,.9,.9,gold);c.restore();
}

export function drawHandoff(c,{leftX=0,y=0,t=0,images,character,phase=0,nextPhase=0}={}){
  const mounting=t>=1.12;
  const across=t>.42&&!mounting;
  const u=mounting?(1.56-t)*.42/.44:t;
  const p=across?crossing((t-.42)/.7):slide(u,mounting);
  const id=character?.id;
  const [robe,trim,cloth]=ROBES[id]||ROBES.doyun;
  const [x,h]=p.hip;
  const placed=mounting?114:0;
  const stride=mounting?nextPhase:phase;
  const oldWave=Math.sin(phase*2*pi),newWave=Math.sin(nextPhase*2*pi);
  const wave=mix(oldWave,newWave,ease((t-.42)/.7));
  const bob=.45*wave*p.seat;
  const m={wave:mix(wave,p.swing,p.walk),pace:.82*p.walk,phase:stride+t*2.5,
    duck:0,push:p.swing*p.walk,air:0};
  const tilt=p.lean;
  const shoulder={x:x+12*Math.sin(tilt),y:h-12*Math.cos(tilt)};
  const collar={x:x+15*Math.sin(tilt),y:h-15*Math.cos(tilt)};
  c.save();c.translate(leftX,y);c.lineJoin=c.lineCap='round';

  // Leave the reins over each saddle while the courier carries the dispatch.
  reins(c,0,.45*oldWave,[p.other,p.grip],mounting?0:p.seat,ease((1.56-t)/.25));
  reins(c,114,.45*newWave,[p.other,p.grip],mounting?p.seat:0,ease(t/.25));
  c.translate(placed,bob);
  if(p.ground)spot(c,x,0,15,2.45,'rgba(58,35,28,'+.28*p.ground+')');
  if(p.reveal){
    c.save();c.globalAlpha*=p.reveal;
    courierBoot(c,x,h,p.far,true,0);
    c.restore();
  }
  c.save();c.translate(x+6+(1-p.seat)*4.8,h+41-(1-p.seat)*4.4);bag(c,m);c.restore();
  sleeve(c,{x:shoulder.x+2,y:shoulder.y-.3},{x:p.other[0],y:p.other[1]},trim,leather,true,p.seat);
  courierBoot(c,x,h,p.near,false,p.contact);

  c.save();c.translate(x,h);
  c.rotate(.062*p.swing*p.walk);
  shape(c,'M-6 -5L2 -1L1 5Q-5 8 -11 4Z',robe,ink);
  line(c,'M-8 3Q-3 5 0 3',trim,1.6);
  c.restore();

  courierTorso(c,x,h,tilt,robe,trim);
  c.save();c.translate(collar.x-2,collar.y);sash(c,cloth,m);
  spot(c,2,0,5,3.6,cloth,ink,1);c.restore();
  sleeve(c,shoulder,{x:p.grip[0],y:p.grip[1]},robe,trim,false,p.seat);
  // Use the mounted pose's ear pivot at contact, then follow the walking collar.
  courierHead(c,images,id,mix(collar.x-.8,-.05,p.seat),mix(collar.y-2.6,-58.05,p.seat),
    mix(.04+(tilt-.10)*.58,.058,p.seat));
  c.restore();
}
