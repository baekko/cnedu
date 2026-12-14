// Positive X is forward. A gait cycle begins on the far hind hoof and ends
// after the leading forehoof has left the ground and the limbs have gathered.
export const STRIDE = 126;
const TAU = Math.PI * 2;
const INK = '#392333';
const RED = '#c04036';
const GOLD = '#ffd288';
const LEATHER = '#643135';
const COATS = [
  // Body, shade, lit fur, mane, mane glint, muzzle, rear legs, feathering.
  ['#ca6833','#a44325','#ee9550','#512133','#87392c','#ffcb91','#93412b','#ffebcc'],
  ['#fff4da','#c5b5b7','#fffdf4','#55607a','#8a97ae','#f6c39d','#b5a4a8','#fffdf6'],
  ['#47506b','#2f3454','#697790','#211c34','#464360','#9990a2','#28253e','#eee0cf'],
  ['#eca856','#c27639','#ffd788','#532634','#955132','#ffe4b2','#905031','#fff2cc'],
];
const ROBES = {
  doyun:['#197ba2','#174366','#e74c31'],
  haru:['#ed9c32','#a14e26','#197e88'],
  narin:['#e7624b','#983144','#198789'],
  soi:['#9d66b4','#613c80','#f47941'],
};

// Most shapes are fixed paths. Dynamic ones (such as the reins) stay transient.
const lines = new Map();
function shape(c, d, fill, edge, weight = 1.25) {
  let p = d;
  if (typeof d === 'string') {
    p = lines.get(d);
    if (!p) { p = new Path2D(d); lines.set(d,p); }
  }
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (edge) { c.lineWidth = weight; c.strokeStyle = edge; c.stroke(p); }
}
function spot(c, x, y, w, h, color, edge, weight = 1) {
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,TAU);
  c.fillStyle = color;
  c.fill();
  if(edge) { c.strokeStyle = edge; c.lineWidth = weight; c.stroke(); }
}
function mix(a, b, t) { return a + (b - a) * t; }
const unit=v=>Math.max(0,Math.min(1,v));
const ease=t=>t*t*(3-2*t);
const wrap=p=>p-Math.floor(p);
function wash(c,top,bottom,a,b,d){
  const g=c.createLinearGradient(0,top,0,bottom);
  g.addColorStop(0,a);g.addColorStop(.51,b);g.addColorStop(1,d);
  return g;
}
function line(c,d,color,w){shape(c,d,null,color,w);}

// Relative carpus/hock, ankle, hoof angle, and stifle keyframes. The road
// passes under a planted hoof for 5/24 of one stride. The swing is longer.
const FRONT=[
 [8,-15,13,-3,0], [3,-15,2.5,-3,0], [-2,-15,-8,-3,.04],
 [-5,-16,-16,-6,.7],[-2,-16,-16,-10,1.0],[3,-18,-10,-14,1.36],
 [8,-19,-5,-16,1.56],[12,-21,0,-18,1.5],[15,-21,3,-17,1.42],
 [16,-20,10,-12,.7],[15,-18,19,-9,.04],[11,-16,21,-7,-.28],
];
const HIND=[
 [1,-13,13,-3,0, 12,-20],[-4,-13,2.5,-3,0,8,-19],[-8,-13,-8,-3,.04,4,-20],
 [-11,-16,-17,-5,.57,0,-21],[-12,-18,-23,-9,.78,-1,-23],[-11,-17,-23,-12,1.1,-1,-22],
 [-10,-15,-20,-12,1.21,2,-19],[-8,-13,-12,-11,1.35,5,-17],[-4,-11,-4,-10,1.22,8,-16],
 [1,-11,7,-9,.88,12,-16],[5,-12,15,-8,.35,15,-17],[5,-13,19,-6,-.05,14,-20],
];
const REST=[[0,-15,1,-3,0],[-5,-14,-2,-3,0,6,-20]];
// Near fore, near hind, far fore, far hind. One shoulder leads over a fence.
// The trailing hind leg finishes its push while the first hoof is tucked.
const LIFT=[
  [11,-24,1,-17,1.35],[-10,-17,-18,-9,.83,0,-21],
  [7,-19,-3,-12,1.44],[-12,-16,-23,-5,.44,-2,-20],
];
const TUCK=[
  [15,-23,2,-19,1.85],[-3,-16,-12,-13,1.4,8,-19],
  [6,-19,-3,-14,1.4],[-7,-17,-20,-11,1.1,4,-21],
];
const REACH=[
  [15,-18,21,-8,-.2],[-9,-16,-14,-8,.68,1,-22],
  [10,-16,17,-4,-.18],[-12,-18,-22,-9,1,-2,-23],
];
// Vertical movement at the saddle and rotation of the back. The two unequal
// load peaks are the hindquarters driving and the forelegs accepting weight.
const BACK=[
 [0,-.06],[1,-.12],[1.6,-.137],[.8,-.092],[0,-.03],[.6,.033],
 [1.65,.106],[1.2,.128],[-.65,.076],[-2.55,.018],[-3.24,-.02],[-2.26,-.035],
];
function sample(frames,t) {
  const p=wrap(t)*frames.length,i=Math.floor(p),u=p-i;
  const a=frames[(i+frames.length-1)%frames.length],b=frames[i];
  const c=frames[(i+1)%frames.length],d=frames[(i+2)%frames.length];
  return b.map((v,k)=>mix(v,c[k],ease(u))+.5*u*(1-u)*((c[k]-a[k])*(1-u)+(v-d[k])*u));
}
// Keep the tail, scarf and mane continuous when the stride is re-phased.
function flutter(m,lag){
  return mix(Math.sin(TAU*m.phase-lag),Math.sin(TAU*(m.footPhase??m.phase)-lag),m.touch??0);
}
function gait({phase=0,idle=false,pace=idle?0:1,jump=0,flight,landing=0,duck=0}){
  // Cover the rider by the time the 0.625 clearance threshold is reached.
  // The final part of the fold settles the weight into the saddle.
  duck=.9*ease(unit(duck/.72))+.1*duck;
  const p=unit(pace),u=unit(flight??.5),stride=wrap(phase),a=stride*TAU;
  const air=unit(jump),blend=flight==null?air:ease(unit(u*8))*ease(unit((1-u)*8));
  const impact=unit(landing),tilt=-.18*Math.sin(TAU*u)*Math.sin(Math.PI*u);
  // Approach the first contact of the foreleg on the way down, independent
  // of the galloping phase at takeoff. The game resumes on this same foot.
  const touch=flight==null?0:ease(unit((u-.6)/.4));
  const footPhase=touch>0 ? .335-1.7*(1-u) : phase;
  const [heave,roll]=sample(BACK,footPhase);
  const bob=mix(.45*Math.sin(a),heave,p)*(1-blend)+2*impact+.8*duck;
  const pitch=roll*p*(1-blend)+tilt+.073*impact;
  const wave=mix(Math.sin(a),Math.sin(footPhase*TAU),touch);
  const push=Math.sin(footPhase*TAU-.44)*p*(1-blend);
  // Extend at the poll on the propulsive beat. On landing the neck comes up
  // as a counterbalance. Head moves forward to make room for the low rider.
  const nod=.055*p+.099*push+.20*duck+.11*air-.53*pitch-.03*impact;
  return {phase,footPhase,touch,pace:p,air,flight:u,blend,impact,bob,pitch,nod,wave,push,duck};
}
function atWithers(c,m) {
  c.translate(0,-30+m.bob);
  c.rotate(m.pitch);
  c.translate(0,30);
}
function poses(m,hind,far) {
  const k=hind?1:0;
  const slot=k+(far?2:0);
  const t=wrap(m.footPhase-(hind?(far?0:.13):(far ? .334 : .46)));
  const joint=sample(hind?HIND:FRONT,t);
  // Lock the hoof to road speed until heel lift. Blend into swing for one
  // half keyframe so the toe rolls off the ground without a snapped angle.
  const swing=ease(unit((t-5/24)*24));
  joint[2]=mix(13-STRIDE*t,joint[2],swing);
  joint[3]=mix(-3,Math.min(joint[3],-3),swing);
  joint[4]*=swing;
  const f=unit(m.flight+(far ? .025 : -.025));
  const u=ease(unit((f-.15)/.37)),v=ease(unit((f-.53)/.36));
  return joint.map((value,i)=>{
    const run=mix(REST[k][i],value,m.pace);
    if(!m.blend)return run;
    const jump=mix(mix(LIFT[slot][i],TUCK[slot][i],u),REACH[slot][i],v);
    return mix(run,jump,m.blend);
  });
}
// Taper a limb on its own axis, rounding both attached ends.
function limb(c,x1,y1,x2,y2,a,b,color){
  const dx=y1-y2,dy=x2-x1,r=Math.hypot(dx,dy)||1,u=dx/r,v=dy/r;
  c.beginPath();
  c.moveTo(x1+u*a,y1+v*a);c.lineTo(x2+u*b,y2+v*b);
  c.lineTo(x2-u*b,y2-v*b);c.lineTo(x1-u*a,y1-v*a);
  c.closePath();c.fillStyle=color;c.fill();
  spot(c,x1,y1,a,a,color);spot(c,x2,y2,b,b,color);
}
function leg(c,coat,m,hind,far){
  const [fur,shade,light,,,,back,sock]=coat;
  const [kx,ky,ax,ay,rotation,sx=0,sy=0]=poses(m,hind,far);
  const root=(hind?-17:15)+(far?-3:1);
  const rise=m.bob+root*Math.sin(m.pitch);
  const hip=-29+rise;
  const knee=ky+.34*rise,stifle=sy+.70*rise;
  const color=far?back:fur;
  c.save();c.translate(root,0);
  for(const edge of [1,0]){
    const f=edge?INK:color;
    limb(c,kx,knee,ax,ay,2.28+edge,1.65+edge,f);
    if(hind){
      limb(c,sx,stifle,kx,knee,3.55+edge,2.4+edge,f);
      limb(c,0,hip,sx,stifle,6.45+edge,4+edge,f);
    }else limb(c,0,hip,kx,knee,5.75+edge,2.58+edge,f);
  }
  if(!far){
    // Haunch, shoulder blade and the leading edge of a flexed joint.
    c.save();c.translate(0,hip);
    if(hind){
      shape(c,'M-8 -3Q-5 -10 3 -8L6 -5L5 2L-4 5Z',fur);
      shape(c,'M-6 -3Q-5 -8 1 -7Q-3 -6 -6 -3',light);
    }else shape(c,'M-6 -2Q-3 -5 6 -3L5 2L-3 4Z',fur);
    c.restore();
    if(hind){
      // The sweep of the quadriceps follows the moving stifle.
      c.save();c.translate(0,hip);
      c.rotate(Math.atan2(stifle-hip,sx)-1.03);
      shape(c,'M-4 -1Q.5 -1 3 6Q2 3 -3 1Z',light);
      c.restore();
    }
    limb(c,kx-.45,knee,ax-.4,ay,1.35,1,shade);
    spot(c,kx+.65,knee-.74,1,.7,light);
    if(hind)limb(c,sx-.65,stifle+1,kx-.7,knee,1.62,1,shade);
  }
  limb(c,mix(ax,kx,.42),mix(ay,knee,.42),ax,ay,1.98,1.8,far?'#c9ad97':sock);
  c.translate(ax,ay);c.rotate(rotation);
  shape(c,'M-2.25 -1Q0 -1.7 2.2 -.8L3.6 1.75Q4 2.6 2.5 2.6H-2Q-3 2.5 -2.6 .9Z','#362331',INK,.8);
  if(!far)shape(c,'M.5 -.55L1.5 -.35L2.65 1.3L1 1.3Z','#88605a');
  c.restore();
}
function tail(c,coat,m){
  const [,,,mane,glint]=coat;
  c.save();c.translate(-24,-34);
  c.rotate(mix(-.99,-.02,m.pace)+.16*flutter(m,1.6)-.1*m.air);
  const v=3.7*flutter(m,2.4)*m.pace;
  const d=new Path2D();
  d.moveTo(3,3);
  d.bezierCurveTo(-7,-5,-6,13+v,-19,10+v);
  d.lineTo(-14,7+v);d.quadraticCurveTo(-20,10+v,-29,5+v);
  d.quadraticCurveTo(-23,5+v,-19,1+v);
  d.quadraticCurveTo(-24,2+v,-27,-1+v);
  d.bezierCurveTo(-13,2+v,-13,-13,-2,-6);
  d.lineTo(4,-3);
  shape(c,d,wash(c,-6,10,glint,mane,INK),INK,1.4);
  shape(c,'M-3 -4Q-9 -9 -14 .5L-10 -2L-13 3Q-9 -3 -3 -3Z',glint);
  shape(c,'M-8 -6L-5 -5L-5 1L-8 1Z',RED,INK,.8);
  line(c,'M-7 -4L-7 -1',GOLD,1.2);
  c.restore();
}
function body(c,coat){
  const [fur,shade,light]=coat;
  shape(c,'M-26 -21C-34 -30 -27 -45 -15 -41Q-4 -37 6 -41C19 -46 28 -38 23 -24Q19 -16 9 -18Q-2 -14 -15 -19Q-22 -16 -26 -21Z',
    wash(c,-43,-17,light,fur,shade),INK,1.55);
  shape(c,'M-23 -23Q-16 -22 -9 -21Q0 -17 11 -24Q17 -20 23 -28Q19 -16 6 -18Q-3 -16 -14 -19L-20 -19Z',shade);
  shape(c,'M-26 -33Q-23 -41 -15 -39Q-21 -37 -26 -33',light);
  // Woven saddle cloth, girth and padded seat.
  shape(c,'M5 -35Q8 -36 10 -30L6 -17L2 -17Z',LEATHER,INK,.85);
  shape(c,'M-17 -37Q-16 -30 -18 -24Q-11 -19 -2 -22L9 -25L12 -40Z','#174461',INK);
  shape(c,'M-14 -35L-16 -25Q-6 -21 7 -26L9 -36Z','#187d8c',GOLD,.9);
  shape(c,'M-12.5 -31l1.8 -2.5 1.8 2.5 -1.8 2.5Z M-14 -28l1 -1 1 1 -1 1Z',GOLD);
  shape(c,'M-17 -38L-16 -43Q-14 -46 -12 -42Q-6 -37 4 -42Q8 -46 10 -41L10 -37Q-2 -32 -14 -35Z',LEATHER,INK,1.4);
  line(c,'M-14 -39Q-9 -36 6 -39','#c87d53',1.3);
}

function neck(c,coat,m){
  const [fur,shade,light,mane,glint]=coat;
  c.save();c.translate(18,-30);c.rotate(m.nod);
  // A long curved throat connects the poll to the rotating shoulder.
  shape(c,'M-12 -6C-5 -10 -5 -27 10 -27L18 -16C8 -9 10 1 2 8',wash(c,-25,9,light,fur,shade),INK,1.4);
  shape(c,'M4 5Q7 -7 14 -14L9 -19Q5 -13 3 -6Q5 -11 5 -16Q-5 -12 -6 -5Q-2 2 4 5Z',shade);
  c.save();c.translate(8,-25);
  c.rotate(.095*flutter(m,1.4)*m.pace);
  shape(c,'M5 3Q-5 0 -6 7Q-8 16 -18 14L-14 11Q-17 14 -24 10Q-19 11 -17 6L-22 5C-17 3 -15 -5 -6 -4Q0 -5 5 -2Z',wash(c,-5,12,glint,mane,INK),INK,1.28);
  shape(c,'M-1 -1Q-6 -5 -15 5Q-8 -1 -5 1Q-11 3 -14 10Q-7 2 -1 2Z',glint);
  line(c,'M-16 7Q-14 2 -9 1','#fff3d366',.79);
  c.restore();
  shape(c,'M-10 -9L-7 -12Q-2 -6 9 -6L8 -2Q-2 -2 -10 -9Z',RED,INK,1.05);
  line(c,'M-9 -10Q-1 -5 7 -5',GOLD,.92);
  // A knotted tassel swings from the breast strap, behind the direction of travel.
  c.save();c.translate(2,-4.3);
  c.rotate(.1+.95*m.pace+.24*flutter(m,1.4)+.33*m.air-m.nod);
  shape(c,'M0 1Q3 4 2.1 8L.4 7L0 9L-2.6 8Q-2.8 4 0 1Z','#b62935',INK,.88);
  shape(c,'M-1.2 3Q.2 4 -.8 8Q-2 7 -1.2 3','#ff6943');
  line(c,'M-1.4 3L1.3 3',GOLD,.8);
  c.restore();
  spot(c,2,-4.3,2.35,2.35,GOLD,LEATHER,.8);
  spot(c,2,-4.6,1.2,1.2,'#0d8690');
  // Ears, cheeks, blaze and muzzle sit on the same pivot as the bit.
  shape(c,'M13 -21Q14 -29 20 -30Q20 -24 16 -20Z',shade,INK);
  shape(c,'M7 -23Q13 -28 19 -23Q21 -21 24 -15L31 -9Q35 -4 27 -1Q24 -.5 17 -4Q11 -3 7 -9Q4 -15 7 -23Z',
    wash(c,-24,-3,light,fur,shade),INK,1.5);
  shape(c,'M17 -23Q20 -22 23 -16L27 -12 24 -9Q18 -14 17 -23Z',coat[7]);
  shape(c,'M20 -6Q20 -11 26 -12Q31 -9 31 -6Q31 -2 26 -2Q23 -2 20 -6Z',coat[5]);
  shape(c,'M8 -11Q13 -7 18 -8L20 -4.1C12 -4 9 -7 8 -11Z',shade);
  shape(c,'M10 -22C9 -26 5 -31 2 -31Q1 -24 7 -19',fur,INK,1.4);
  shape(c,'M7 -22Q3 -24 4 -28Q7 -26 7 -22Z','#bf6157');
  shape(c,'M8 -21Q11 -25 17 -25Q21 -24 24 -20Q20 -21 18 -20Q16 -18 11 -17L12 -20Q11 -17 6 -16Z',mane,INK,1.05);
  shape(c,'M10 -22Q14 -24 18 -22Q14 -22 10 -20Z',glint);
  const blink=(1-m.pace)*ease(unit(1-Math.abs(wrap(m.phase)-.66)/.05));
  c.save();c.translate(16.25,-14.2);c.scale(1,1-.96*blink);
  spot(c,0,0,3,3.35,'#fff9e8');
  spot(c,.75,-.2,2.35,2.85,'#251b2a');
  spot(c,1.5,-1.4,.92,.92,'#fff');
  c.restore();
  if(blink>.5)line(c,'M13.8 -14Q16.7 -12 19 -14',INK,1);
  line(c,'M13.9 -16.5Q16.6 -18.8 19.2 -16.9',INK,.8);
  spot(c,15.6,-10,2,1,'#ff876892');
  spot(c,27.6,-7.3,1,1.23,LEATHER);
  line(c,'M24 -5Q25 -3 29 -4',LEATHER,.87);
  const bridle='M10 -21L12 -8L21 -5Q21 -10 26 -12';
  line(c,bridle,INK,2.9);line(c,bridle,RED,1.6);
  shape(c,'M9 -20L10 -22L12 -20L10 -18Z',GOLD,LEATHER,.7);
  spot(c,12,-8,1.8,1.8,GOLD,LEATHER,.8);
  spot(c,21,-5,2.15,2.15,GOLD,LEATHER,.9);
  line(c,'M6 -12Q5 -9 8 -7',light,.8);
  c.restore();
}

function sash(c,color,m){
  // Pin both strips to the collar; the wave reaches their tips a beat later.
  const lag=flutter(m,1.85),p=m.pace;
  const length=17+11*p,tip=p*lag*3+3-m.duck*2;
  c.save();c.rotate(-.92*(1-p)+.07*m.push);
  const d=new Path2D();
  d.moveTo(0,-3);
  d.bezierCurveTo(-10,-1,-13,-11+4*m.wave,-length,tip-4);
  d.quadraticCurveTo(-length+5,tip-5,-length+9,tip-2);
  d.quadraticCurveTo(-length+6,tip-2,-length+3,tip+3);
  d.bezierCurveTo(-14,-4+3*m.wave,-8,6,0,2);
  shape(c,d,color,INK,1.12);
  const stripe=new Path2D();
  stripe.moveTo(-2,0);stripe.bezierCurveTo(-8,1,-12,-6+3*m.wave,-length+9,tip-2);
  shape(c,stripe,null,GOLD,1.04);
  c.restore();
}
function courierLeg(c,x,y,robe,trim,m) {
  // The boot rests in a fixed stirrup. Solve the knee at the intersection
  // of two circles around the hip and ankle as the seat rocks.
  const footX=-.5+1.2*m.push-1.4*m.air-2.6*m.duck;
  const footY=-24+.7*m.push-1.2*m.duck;
  courierBoot(c,x,y,[footX,footY,.035*m.push-.08+.22*m.duck],false,1);
  c.save();c.translate(x,y);
  c.rotate(.05*m.push-.14*m.air+.13*m.duck);
  shape(c,'M-6 -5L2 -1L1 5Q-5 8 -11 4Z',robe,INK);
  line(c,'M-8 3Q-3 5 0 3',trim,1.6);c.restore();
}
function courierBoot(c,x,y,[footX,footY,angle],far,contact) {
  const ax=footX-x,ay=footY-y,len=Math.max(.01,Math.hypot(ax,ay));
  const reach=Math.sqrt(Math.max(0,10.65**2-len**2/4));
  const kneeX=x+ax*.5+ay/len*reach,kneeY=y+ay*.5-ax/len*reach;
  for(const w of [1,0]){
    const color=w?INK:far?'#b9a69f':'#fff1d7';
    limb(c,x,y+1,kneeX,kneeY,4.7+w,3.7+w,color);
    limb(c,kneeX,kneeY,footX,footY,3.7+w,2.15+w,color);
  }
  if(!far){
    limb(c,x+1,y+3,kneeX-1,kneeY+1,2.4,2,'#b9a69f');
    limb(c,kneeX-1.1,kneeY+1,footX,footY,1.7,2,'#b9a69f');
  }
  c.save();c.translate(footX,footY);c.rotate(angle);
  shape(c,'M-1 -7L5 -5L3 -1Q9 -1 7 2L-3 2Z',far?'#211f32':'#30314b',INK);
  line(c,'M-1 -6L4 -4','#c07948',1.2);
  if(contact){
    c.globalAlpha*=contact;
    line(c,'M-1 -3Q-4 3 0 3L5 3L4 -3',GOLD,1.1);
  }
  c.restore();
}
function sleeve(c,a,b,robe,trim,far) {
  const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y);
  const bend=Math.sqrt(Math.max(1,8.16**2-d*d*.25))*.86;
  const ex=a.x+x*.5-y*bend/d,ey=a.y+y*.5+x*bend/d;
  for(const w of [1,0]){
    limb(c,a.x,a.y,ex,ey,3.7+w,3.1+w,w?INK:robe);
    limb(c,ex,ey,b.x,b.y,3.1+w,2.5+w,w?INK:robe);
  }
  limb(c,ex,ey,mix(ex,b.x,.35),mix(ey,b.y,.35),1.4,1.2,trim);
  c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.y-ey,b.x-ex));
  shape(c,'M-5 -3L-1 -3L-1 3L-5 3Z',far?'#bf957e':'#ffe2ac',trim,.66);
  spot(c,0,0,3,2.55,far?'#dc9162':'#ffca90',INK,1.05);
  c.restore();
}
function riderPose(c,images,character,m,reins){
  const id=character?.id;
  const [robe,trim,cloth]=ROBES[id]||ROBES.doyun;
  const {pace,air,duck,push,nod,impact}=m;
  // Fold from the saddle through the waist to the base of the neck.
  // Slide the seat back while the two hands follow the horse's neck.
  const x=mix(-4.8+.9*push-.5*air,-7.2+.32*push,duck);
  const y=mix(-39.6+Math.min(.6,m.bob*-.54)-1.4*air,-39.6-.26*m.bob,duck);
  const lean=.10+.24*pace+.072*push-m.pitch*.63+.34*air+.12*impact;
  const tilt=mix(lean,1.13+.027*push-.29*m.pitch,duck);
  const shoulder={x:x+12*Math.sin(tilt),y:y-12*Math.cos(tilt)};
  const collar={x:x+15*Math.sin(tilt),y:y-15*Math.cos(tilt)};
  const hand={
    x:mix(11.3+2.5*pace+1.45*push+3.8*air,16.35+.42*push,duck),
    y:mix(-43.5+push*1.4+impact*1.3,-35.3+.65*push+1.6*nod,duck)
  };
  const farHand={x:hand.x+2.55,y:hand.y-2.3};
  const bitX=18+21*Math.cos(nod)+5*Math.sin(nod),bitY=-30+21*Math.sin(nod)-5*Math.cos(nod);
  if(reins){
    for(const grip of [farHand,hand]){
      const path=new Path2D();
      path.moveTo(grip.x,grip.y);
      path.quadraticCurveTo(25,Math.max(grip.y,bitY)+(grip===farHand?3:7.5)-3*air,bitX,bitY);
      shape(c,path,null,INK,1.85);shape(c,path,null,'#bc6642',.65);
    }
    spot(c,bitX,bitY,.9,.9,GOLD);
  }
  sleeve(c,{x:shoulder.x+2,y:shoulder.y-.3},farHand,trim,LEATHER,true);
  courierLeg(c,x,y,robe,trim,m);
  courierTorso(c,x,y,tilt,robe,trim,duck);
  c.save();c.translate(collar.x-2,collar.y-3*duck);
  c.rotate(.16*duck);
  sash(c,cloth,m);
  spot(c,2,0,5,3.6,cloth,INK,1);
  c.restore();
  const near={x:shoulder.x-1.85*duck,y:shoulder.y+2.2*duck};
  const drawHead=()=>courierHead(c,images,id,collar.x+1.25+5.3*duck,
    collar.y-11.95+.36*flutter(m,1.2)*pace+6.48*duck,
    .04+.115*pace+.021*push+.14*air+.193*duck-m.pitch*.79);
  // Tuck the chin behind the leading sleeve without a sudden layer swap.
  if(duck>0)drawHead();
  sleeve(c,near,hand,robe,trim,false);
  if(duck<1){
    c.save();c.globalAlpha*=1-ease(duck);drawHead();c.restore();
  }
}
function courierTorso(c,x,y,tilt,robe,trim,duck=0){
  if(duck>0){
    // Bend the jacket around the belt instead of swinging a straight
    // torso like a board. All control points share the seat and shoulder.
    const point=(u,v)=>{
      const a=tilt-.71*duck*ease(unit((v+14)/14));
      return [x+Math.cos(a)*u-Math.sin(a)*v,y+Math.sin(a)*u+Math.cos(a)*v];
    };
    const d=new Path2D();
    d.moveTo(...point(-5,-17));d.bezierCurveTo(...point(-3,-20),...point(2,-20),...point(5,-17));
    d.lineTo(...point(7,-10));d.lineTo(...point(6,2));
    d.quadraticCurveTo(...point(-1,4),...point(-8,3));
    d.lineTo(...point(-6,-9));d.closePath();
    shape(c,d,wash(c,y-16,y+1,robe,robe,trim),INK);
    const lapel=new Path2D();
    lapel.moveTo(...point(-5,-17));
    for(const v of [[1,-12],[5,-17],[6,-14],[1,-9],[-6,-15]])lapel.lineTo(...point(...v));
    lapel.closePath();shape(c,lapel,'#fff4e2',trim,.65);
    const belt=new Path2D();
    belt.moveTo(...point(-7,-6));belt.quadraticCurveTo(...point(0,-3),...point(6,-7));
    belt.lineTo(...point(6,-3));belt.quadraticCurveTo(...point(0,0),...point(-7,-3));belt.closePath();
    shape(c,belt,trim,INK,.8);
    spot(c,...point(4,-4.3),1.28,1.28,GOLD);
    return;
  }
  c.save();c.translate(x,y);c.rotate(tilt);
  shape(c,'M-5 -17C-3 -20 2 -20 5 -17L7 -10L6 2Q-1 4 -8 3L-6 -9Z',
    wash(c,-18,1,robe,robe,trim),INK);
  shape(c,'M-5 -17L1 -12L5 -17L6 -14L1 -9L-6 -15Z','#fff4e2',trim,.65);
  shape(c,'M-7 -6Q0 -3 6 -7L6 -3Q0 0 -7 -3Z',trim,INK,.8);
  spot(c,4,-4.3,1.28,1.28,GOLD);
  c.restore();
}
function courierHead(c,images,id,x,y,angle){
  // The real player portrait has a different neckline in each atlas.
  const face=images?.[id+'-idle.webp'];
  if(!face)return;
  const chin={doyun:125,haru:128,narin:124,soi:118}[id]||125;
  const scale=.249;
  c.save();
  c.translate(x,y);c.rotate(angle);
  c.drawImage(face,816,9,160,chin-9,-80*scale,-(chin-9)*scale/2,160*scale,(chin-9)*scale);
  c.restore();
}

function bag(c,m){
  c.save();c.translate(-20,-39);
  c.rotate(-.26+m.wave*.04);
  shape(c,'M-6 -7L4 -7L5 4Q0 6 -7 4Z','#883b33',INK,1.12);
  shape(c,'M-5 -9L4 -9L4 -2L0 0L-5 -2Z','#fff2d3',INK,.82);
  spot(c,0,-1.3,1.6,1.6,RED);
  c.restore();
}
export function drawRelayRider(c,options={}){
  const {x=0,y=0,images,character}=options;
  const m=gait(options);
  c.save();c.lineJoin=c.lineCap='round';c.translate(x,y);atWithers(c,m);
  riderPose(c,images,character,m,false);c.restore();
}
export function drawRelayHorse(c,options={}){
  const {x=0,y=0,coat=0,images,character,rider=true}=options;
  const m=gait(options),palette=COATS[coat]||COATS[0];
  c.save();c.translate(x,y);c.lineJoin=c.lineCap='round';
  leg(c,palette,m,true,true);
  leg(c,palette,m,false,true);
  c.save();atWithers(c,m);
  tail(c,palette,m);
  body(c,palette);
  c.restore();
  leg(c,palette,m,true,false);
  leg(c,palette,m,false,false);
  atWithers(c,m);
  neck(c,palette,m);
  if(rider){bag(c,m);riderPose(c,images,character,m,true);}
  c.restore();
}

// Shared by the relay-station animator so outfit, pose and reins line up at handoff.
export const courierArt={
  ROBES,sleeve,sash,bag,limb,spot,shape,wash,line,courierBoot,courierTorso,courierHead,
};
