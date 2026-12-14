// Side-view courier and pony. Origin is the road under the saddle, +x is forward.
// The four hooves plant in succession. Only the saddle and body bob on a stance
// frame: each planted hoof stays on the road, travelling back ~96 px per cycle.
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

// Key poses are positions of the carpus/hock and fetlock, hoof rotation, and
// (for the hind limbs) the stifle. The first three intervals are stance.
const FRONT = [
  [ 9,-16, 14,-3,0],
  [ 5,-15,  6,-3,0],
  [ 2,-14, -2,-3,0],
  [-2,-15,-10,-3,.15],
  [-3,-15,-14,-7,.83],
  [ 0,-14,-12,-10,1.33],
  [ 4,-13, -8,-12,1.62],
  [ 9,-14, -3,-12,1.5],
  [12,-16,  3,-10,1.1],
  [14,-18, 11,-8,.58],
  [15,-19, 19,-8,-.13],
  [14,-18, 20,-6,-.25],
];
const HIND = [
  [ 2,-14, 13,-3,0,    11,-21],
  [-3,-13,  5,-3,0,     9,-19],
  [-7,-13, -3,-3,0,     6,-20],
  [-10,-14,-11,-3,.12,   3,-21],
  [-11,-16,-18,-6,.66,   1,-22],
  [-11,-16,-21,-10,.98,  1,-23],
  [-11,-15,-18,-9,1.18,  2,-21],
  [-8,-13,-12,-7,1.15,   6,-19],
  [-5,-12, -4,-7,1.14,   8,-18],
  [ 0,-12,  6,-8,.73,   11,-17],
  [ 4,-12, 13,-8,.44,   13,-18],
  [ 6,-13, 17,-6,.09,   13,-20],
];
const STANDING = [[1,-15,2,-3,0],[-4,-14,-1,-3,0,6,-20]];
const FOLDED = [[10,-19,-1,-17,1.66],[-9,-17,-18,-11,1.05,2,-22]];
function jointPose(phase, hind, idle, jump) {
  const n = hind ? 1 : 0;
  if (idle) return STANDING[n];
  const frames = hind ? HIND : FRONT;
  const t = (phase - Math.floor(phase)) * frames.length;
  const i = Math.floor(t), f = t - i;
  return frames[i].map((v,k) => {
    const next = frames[(i + 1) % frames.length][k];
    const t0 = (next - frames[(i + frames.length - 1) % frames.length][k]) * .5;
    const t1 = (frames[(i + 2) % frames.length][k] - v) * .5;
    const smooth = mix(v,next,f*f*(3-2*f)) + f*(1-f)*(t0*(1-f)-t1*f);
    return mix(k === 3 ? Math.min(-3,smooth) : smooth,FOLDED[n][k],jump);
  });
}
function leg(c, coat, phase, hind, far, bob, idle, jump) {
  const [fur,shade,,,,,back,sock] = coat;
  const [kx,ky,ax,ay,angle,sx,sy] = jointPose(phase,hind,idle,jump);
  const top = hind ? -27 : -26;
  const color = far ? back : fur;
  const upper = hind ? [0,top+bob,sx,sy+bob,kx,ky] : [0,top+bob,kx,ky];
  c.save();
  c.translate((hind ? -17 : 14) + (far ? (idle ? -5 : -3) : 0),0);
  // Taper each bone as it approaches the fetlock. Round endpoints form the
  // joints without pinching the leg, even in the folded jumping pose.
  function limb(x1,y1,x2,y2,a,b,color) {
    const dx = y1-y2, dy = x2-x1;
    const d = Math.hypot(dx,dy) || 1, u = dx/d, v = dy/d;
    c.beginPath();
    c.moveTo(x1+u*a,y1+v*a); c.lineTo(x2+u*b,y2+v*b);
    c.lineTo(x2-u*b,y2-v*b); c.lineTo(x1-u*a,y1-v*a);
    c.fillStyle = color; c.fill();
    spot(c,x1,y1,a,a,color);
    spot(c,x2,y2,b,b,color);
  }
  for (const w of [1,0]) {
    const paint = w ? INK : color;
    limb(kx,ky,ax,ay,2.7+w,1.9+w,paint);
    if (hind) limb(...upper.slice(2),4.25+w,2.75+w,paint);
    limb(...upper.slice(0,4),hind ? 6.7+w : 5.3+w,hind ? 4.25+w : 2.75+w,paint);
  }
  limb(mix(ax,kx,.33),mix(ay,ky,.33),ax,ay,2,1.9,far ? '#d6b7a1' : sock);
  if (!far) {
    // Soften the seam where the thigh turns into the haunch.
    c.save();
    c.translate(0,bob);
    if (hind) {
      shape(c,'M-7 -29 Q-3 -39 6 -35 L6 -33 Q3 -31 3 -25 L-4 -24 Z',fur);
      shape(c,'M-6 -27 Q-5 -32 0 -33 Q-6 -34 -6 -27',coat[2]);
    } else {
      shape(c,'M-5 -29 Q-4 -32 0 -33 L5 -32 L5 -26 Q1 -25 -5 -29',fur);
    }
    c.restore();
    spot(c,kx-.6,ky,1.2,1.45,shade);
  }
  c.translate(ax,ay);
  c.rotate(angle);
  shape(c,'M-2 -1 Q0 -1.8 2 -1 L3.5 1 Q4.2 2.5 2.4 2.5 H-2 Q-3 2.5 -2.6 1 Z','#382331',INK,.8);
  if (!far) shape(c,'M.6 -.1 L1.7 -.2 2.6 1.2 1.4 1.2 Z','#88605a');
  c.restore();
}

function tail(c,coat,wave,idle) {
  const [,,,mane,glint] = coat;
  c.save();
  c.translate(-24,-33);
  c.rotate(idle ? -.92 + wave*.11 : wave*.145);
  shape(c,'M1 4 Q-3 -3 -7 3 Q-8 8 -14 11 L-12 7 Q-16 11 -25 9 Q-20 7 -19 4 Q-23 5 -27 3 C-17 3 -15 -9 -6 -8 Q1 -8 4 -2 Z',mane,INK,1.55);
  shape(c,'M-2 -4 Q-9 -11 -16 1 Q-10 -4 -7 -3 Q-12 -1 -13 3 Q-9 -2 -2 -1 Z',glint);
  shape(c,'M-7 -6 L-4 -6 L-5 1 L-8 1 Z',RED,INK,.8);
  shape(c,'M-7 -4 L-5 -4',null,GOLD,1.4);
  c.restore();
}

function body(c,coat) {
  const [fur,shade,light] = coat;
  shape(c,'M-26 -21 C-34 -30 -26 -43 -15 -40 Q-5 -38 5 -40 C18 -43 28 -37 23 -24 Q19 -17 9 -17 Q-2 -15 -15 -18 Q-21 -16 -26 -21 Z',fur,INK,1.55);
  shape(c,'M-25 -22 Q-13 -26 6 -22 Q19 -19 23 -30 C23 -14 4 -17 -14 -19 Q-20 -18 -25 -22 Z',shade);
  shape(c,'M-26 -31 Q-23 -39 -17 -37 Q-23 -36 -26 -31',light);
  shape(c,'M5 -35 Q8 -36 9 -30 L6 -17 L2 -17 Z',LEATHER,INK,.85);
  shape(c,'M-16 -36 Q-15 -30 -17 -25 Q-10 -21 -3 -23 L8 -25 L11 -39 Z','#145673',INK);
  shape(c,'M-14 -35 L-15 -26 Q-6 -22 7 -27 L9 -36 Z','#128d91',GOLD,1);
  shape(c,'M-12.5 -30 l1.4 -2 1.4 2 -1.4 2 Z M-9 -29 l1.2 -1.8 1.2 1.8 -1.2 1.8 Z',GOLD);
  shape(c,'M-17 -38 L-16 -43 Q-14 -45 -12 -42 Q-6 -37 4 -42 Q7 -45 10 -41 L10 -37 Q-2 -32 -14 -35 Z',LEATHER,INK,1.4);
  shape(c,'M-14 -39 Q-9 -36 6 -39',null,'#c87d53',1.3);
}

function neck(c,coat,wave,nod) {
  const [fur,shade,light,mane,glint] = coat;
  // Back edge of the neck, fanned mane and breast collar.
  c.save();
  c.translate(19,-29);
  c.rotate(nod);
  shape(c,'M-11 -6 C-6 -12 -5 -26 10 -26 L16 -15 C6 -9 10 0 2 7',fur,INK,1.45);
  shape(c,'M4 4 Q8 -6 14 -15 L8 -16 Q5 -12 3 -6 Q5 -11 5 -16 Q-5 -12 -6 -5 Q-2 2 4 4 Z',shade);
  c.save();
  c.translate(8,-24);
  c.rotate(wave*.075);
  shape(c,'M4 3 Q-4 1 -5 8 Q-6 15 -15 15 L-13 12 Q-16 15 -22 11 Q-18 11 -16 6 L-21 6 C-15 3 -14 -1 -9 -3 Q-5 -5 0 -3 Z',mane,INK,1.3);
  shape(c,'M-1 -1 Q-6 -5 -14 4 Q-11 3 -9 3 Q-11 7 -15 9 Q-10 9 -7 4 Q-5 0 -1 -1 Z',glint);
  c.restore();
  shape(c,'M-9 -9 L-6 -12 Q-1 -6 8 -6 L7 -2 Q-2 -2 -9 -9 Z',RED,INK,1.05);
  shape(c,'M-7 -11 Q-1 -5 7 -5',null,GOLD,.85);
  spot(c,3,-4.6,2.4,2.4,GOLD,LEATHER,.8);
  spot(c,3,-4.8,1,1,'#f27a35');
  // Profile. The muzzle, bridle, bit and ears share the same nod pivot.
  shape(c,'M13 -21 Q14 -29 19 -29 Q20 -24 16 -20 Z',shade,INK);
  shape(c,'M8 -22 Q12 -27 19 -22 Q22 -20 24 -15 L30 -9 Q34 -4 27 -1 Q24 0 17 -4 Q11 -4 8 -8 Q3 -12 6 -18 Z',fur,INK,1.55);
  shape(c,'M17 -22 Q20 -22 23 -16 L27 -12 24 -9 Q18 -14 17 -22 Z',coat[7]);
  shape(c,'M20 -6 Q20 -11 26 -12 Q31 -9 30 -6 Q31 -2 26 -2 Q23 -2 20 -6 Z',coat[5]);
  shape(c,'M8 -11 Q13 -7 18 -8 L20 -4.1 C12 -4 10 -7 8 -11 Z',shade);
  shape(c,'M10 -22 C9 -26 5 -31 3 -30 Q1 -23 7 -19',fur,INK,1.4);
  shape(c,'M7 -22 Q3 -24 4 -28 Q7 -26 7 -22 Z','#bf6157');
  shape(c,'M8 -21 Q11 -25 17 -24 Q21 -24 23 -20 Q20 -21 18 -20 Q16 -18 11 -17 L12 -20 Q11 -17 6 -16 Z',mane,INK,1.05);
  shape(c,'M10 -21 Q14 -24 18 -22 Q14 -22 10 -20 Z',glint);
  spot(c,16.4,-14.2,2.75,3.25,'#fff9e8');
  spot(c,17,-14.4,2.35,2.85,'#251b2a');
  spot(c,17.75,-15.6,.87,.91,'#fff');
  spot(c,15.6,-10.2,2.15,1,'#ff876892');
  spot(c,27.6,-7.3,1,1.23,LEATHER);
  shape(c,'M24 -5 Q25 -3 29 -4',null,LEATHER,.86);
  shape(c,'M10 -21 L12 -8 L21 -5 Q21 -10 26 -12',null,INK,2.8);
  shape(c,'M10 -21 L12 -8 L21 -5 Q21 -10 26 -12',null,RED,1.7);
  spot(c,12,-8,1.8,1.8,GOLD,LEATHER,.8);
  spot(c,21,-5,2.15,2.15,GOLD,LEATHER,.9);
  shape(c,'M6 -12 Q5 -9 8 -7',null,light,.8);
  c.restore();
}

function gait(phase,idle,jump,duck) {
  const t = phase * TAU;
  const wave = Math.sin(t);
  const bob = (idle ? .45*wave : 1.18*Math.sin(2*t-.4) + .52*wave) * (1-jump);
  const nod = (idle ? .02 : .054)*Math.sin(t+.65) - .075*jump + .13*duck;
  return {wave,bob,nod};
}

function riderPose(c, images, character, motion, duck, jump, idle, reins) {
  const id = character?.id;
  const [robe,trim,sash] = ROBES[id] || ROBES.doyun;
  const {wave,nod} = motion;
  const lift = (idle ? 0 : .72*wave) * (1-duck) - jump*1.4;
  const lean = (idle ? .12 : .29 + .035*wave) + .23*jump + .84*duck;
  const handX = 12 + 3*jump + 5*duck;
  const handY = -43 + 11*duck + lift;
  if (reins) {
    // Leads stay attached to the moving bit while the horse raises its head.
    const bitX = 19 + 21*Math.cos(nod) + 5*Math.sin(nod);
    const bitY = -29 + 21*Math.sin(nod) - 5*Math.cos(nod);
    const path = new Path2D();
    path.moveTo(handX,handY);
    path.quadraticCurveTo(25,-26 + 7*duck,bitX,bitY);
    shape(c,path,null,INK,2.05);
    shape(c,path,null,'#bc6642',.78);
  }
  // Bag tied behind the saddle, sealed message tucked into its front.
  c.save();
  c.translate(-19,-39);
  c.rotate(-.26+wave*.04);
  shape(c,'M-5 -7 L4 -7 L5 4 Q0 6 -6 4 Z','#8e4234',INK,1.1);
  shape(c,'M-5 -7 L4 -7 L4 -2 L0 0 L-5 -2 Z','#fff1c7',INK,.82);
  spot(c,0,-1.3,1.55,1.55,RED);
  c.restore();

  c.save();
  c.translate(-4,-39+lift);
  c.rotate(lean);
  shape(c,'M-5 -17 Q-1 -20 4 -18 L7 -11 L6 1 L-8 3 L-6 -9 Z',robe,INK);
  shape(c,'M-5 -17 L1 -12 L5 -17 L6 -14 L1 -9 L-6 -15 Z','#fff1cc',trim,.6);
  shape(c,'M-7 -6 Q-.1 -3 6 -7 L6 -3 Q0 0 -7 -3 Z',trim,INK,.92);
  spot(c,4,-4.3,1.4,1.4,GOLD);
  c.restore();

  c.save();
  c.translate(-4,-39+lift);
  c.rotate(-jump*.39 + .03*wave);
  // Folded leg, boot, iron and coat skirts.
  shape(c,'M-4 0 Q0 -2 8 1 Q11 2 9 8 L5 14 L0 13 L1 7 Q-7 7 -6 2 Z','#e7dfcf',INK);
  shape(c,'M-6 2 Q0 5 5 5 L3 8 L-5 8 Z','#b9a599');
  shape(c,'M-8 -5 Q-4 -2 2 -3 L1 6 Q-3 7 -11 4 Z',robe,INK,1);
  shape(c,'M-10 2 Q-5 5 0 4',null,trim,1.5);
  shape(c,'M1 8 L7 10 L6 13 Q11 13 10 16 L-.5 16 Z','#31334b',INK);
  shape(c,'M.5 9 L6 11',null,'#c07948',1.2);
  shape(c,'M1 12 L.3 16 Q4 18 9 16 L6 12',null,'#ffce81',1.1);
  c.restore();

  const shoulderX = -4 + 12*Math.sin(lean) - duck*6;
  const shoulderY = -39 + lift - 12*Math.cos(lean) + duck*8;
  c.save();
  c.translate(shoulderX,shoulderY);
  const len = Math.hypot(handY-shoulderY,handX-shoulderX);
  c.rotate(Math.atan2(handY-shoulderY,handX-shoulderX));
  c.scale(len/14,1);
  shape(c,'M1 -4 Q4 -4 7 -2 L11 -3 L12 3 Q4 6 -1 4 Q-5 1 1 -4 Z','#ffefd0',INK);
  shape(c,'M1 -4 L6 -2 L5 5 L0 4 Q-4 1 1 -4 Z',robe,trim,.85);
  shape(c,'M9 -2 L11 -3 L12 3 L10 3 Z',trim,INK,.4);
  spot(c,13.3,0,3.1,2.6,'#ffce91',INK,1.05);
  c.restore();

  // Two loose ends of the courier's sash trail in the slipstream.
  c.save();
  c.translate(-3 + duck*3,-54 + duck*11 + lift);
  c.rotate((idle ? -.42 : .02) + wave*.1);
  shape(c,'M1 3 Q-6 4 -13 2 Q-17 2 -22 4 Q-19 -1 -16 -2 L-24 -2 Q-19 -7 -13 -5 Q-6 -2 2 -2 Z',sash,INK,1.06);
  shape(c,'M-17 -3 Q-10 0 -3 0',null,GOLD,.9);
  c.restore();

  // Keep the exact profile of the chosen hero. The atlas chin differs by
  // character; end the crop at the collar rather than showing modern clothing.
  const face = images?.[id+'-idle.webp'];
  if (!face) return;
  const chin = {doyun:125,haru:128,narin:124,soi:118}[id] || 125;
  const side = .24;
  c.save();
  c.translate((idle ? -2 : 2.1) + 4*jump + 11*duck, -69+lift+22.5*duck+2*jump);
  c.rotate(.12 + (idle ? 0 : wave*.023) + .22*jump + .16*duck);
  c.drawImage(face,768+48,9,160,chin-9,-80*side,-(chin-9)*side/2,160*side,(chin-9)*side);
  c.restore();
}

export function drawRelayRider(c, {
  x=0,y=0,phase=0,duck=0,jump=0,idle=false,images,character,
} = {}) {
  const motion = gait(phase,idle,jump,duck);
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.translate(x,y+motion.bob);
  riderPose(c,images,character,motion,duck,jump,idle,false);
  c.restore();
}

export function drawRelayHorse(c, {
  x=0,y=0,phase=0,coat=0,duck=0,jump=0,rider=true,idle=false,images,character,
} = {}) {
  const palette = COATS[coat] || COATS[0];
  const motion = gait(phase,idle,jump,duck);
  const {wave,bob,nod} = motion;
  c.save();
  c.translate(x,y);
  c.lineJoin = c.lineCap = 'round';
  leg(c,palette,phase-.46,true,true,bob,idle,jump);
  leg(c,palette,phase+.15,false,true,bob,idle,jump);
  c.save();
  c.translate(0,bob);
  tail(c,palette,wave,idle);
  body(c,palette);
  c.restore();
  leg(c,palette,phase-.60,true,false,bob,idle,jump);
  leg(c,palette,phase,false,false,bob,idle,jump);
  c.translate(0,bob);
  neck(c,palette,wave,nod);
  if (rider) riderPose(c,images,character,motion,duck,jump,idle,true);
  c.restore();
}
