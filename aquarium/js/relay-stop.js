// The two roadside landmarks are painted once at retina scale. Only the cloth
// banners and hanging lanterns need to be drawn again as the rider passes.
const TAU=Math.PI*2;
const tileInk='#212237',woodInk='#412331';
const cache=new Map();

function wash(c,x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
const skyLight=(c,y,z,...cols)=>wash(c,0,y,0,z,...cols);
const sideLight=(c,x,z,...cols)=>wash(c,x,0,z,0,...cols);
function box(c,x,y,w,h,color,r=0){
  c.fillStyle=color;
  if(!r){c.fillRect(x,y,w,h);return;}
  c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function path(c,d,fill,stroke,width=1){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}
function line(c,x,y,u,v,color,w=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function dot(c,x,y,rx,ry,color,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=color;c.fill();
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'#ffc87500');
  box(c,x-r,y-r,r*2,r*2,g);
}
function at(c,x,y,kx,ky,fn){
  c.save();c.translate(x,y);c.scale(kx,ky);fn();c.restore();
}
function seed(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}

// Curved pans, individual raised cap tiles and the shaded ends of rafters.
// The centre of the eave is local y=0. The corner ridges flare up and out.
function roof(c,y,w,h,sunset){
  at(c,0,y,w/136,h/66,()=>{
    const edge=t=>-5*t*t-15*Math.pow(t,6);
    const ridge=t=>-50-6*t*t;
    const face='M-136 -20 Q-105 -12 -86 -56 Q0 -44 86 -56 Q105 -12 136 -20 C120 11 -120 11 -136 -20Z';
    path(c,'M-136 -20 Q-132 -8 -116 2 Q0 21 116 2 Q132 -8 136 -20 Q0 3 -136 -20Z',
      skyLight(c,-10,12,'#6e4134','#2a3840','#312035'),tileInk,1.6);
    for(let i=-18;i<=18;i++){
      const t=i/19,x=t*135,ey=edge(t);
      line(c,x,ey+1,x*.92,ey+9,'#402635',5.6);
      line(c,x,ey+1,x*.92,ey+9,'#21645e',4.1);
      dot(c,x*.96,ey+6.4,2.15,1.55,'#ffbe72');
    }
    path(c,face,skyLight(c,-52,2,'#202338','#39536a','#55798a','#33465d'),tileInk,1.8);
    for(let i=-19;i<=19;i++){
      const t=i/19,x=136*t,v=edge(t),a=t*86,b=ridge(t),k=t*t*t;
      const rib=(dx,dy)=>'M'+(a+dx*.55)+' '+(b+dy)+' Q'+(a+10*t+dx*.72)+' '+(-17-9*k*k+dy)+' '+(x+dx)+' '+(v+dy);
      path(c,rib(-1.7,-.6),null,'#19243bd4',3.9);
      path(c,rib(0,0),null,skyLight(c,-55,0,'#334663','#7397a2','#47687e'),3.1);
      path(c,rib(.75,0),null,sunset?'#ffbf8fb8':'#d6eaecad',.76);
      for(let k=1;k<=3;k++){
        const u=k/4,z=1-u;
        const qx=z*z*a+2*u*z*(a+10*t)+u*u*x;
        const qy=z*z*b+2*u*z*(-17-9*Math.pow(t,6))+u*u*v;
        line(c,qx-1.35,qy,qx+1.2,qy-.62*t,'#18253894',.8);
      }
      if(i!==-19){
        const q=t+1/38;
        dot(c,136*q,edge(q)+.5,3.85,1.8,'#141b32',-q*q*q*.44);
      }
      dot(c,x,v+1.1,2.85,2.85,tileInk);
      dot(c,x,v,2.29,2.1,sunset?'#947989':'#647d99');
      dot(c,x,v+.2,1.5,1.4,'#283e53');
      dot(c,x+.3,v-.2,.68,.7,'#edc389');
    }
    path(c,'M-90 -61Q0 -49 90 -61L86 -54Q0 -44 -86 -54Z',
      skyLight(c,-61,-48,'#9fa9aa','#52637b','#384560'),tileInk,1.4);
    path(c,'M-89 -60Q0 -48 89 -60',null,sunset?'#ffd1a3':'#cee1e3',1.36);
    for(const dir of [-1,1])at(c,0,0,dir,1,()=>{
      path(c,'M79 -58Q86 -58 90 -64L93 -64Q93 -55 84 -53Z','#364964',tileInk,1.4);
      path(c,'M85 -57Q88 -58 91 -63',null,'#c6b9ad',1.3);
      path(c,'M86 -54Q105 -13 132 -23L135 -28Q141 -22 132 -16Q103 -10 83 -52Z',
        '#435478',tileInk,1.4);
      path(c,'M87 -53Q106 -12 133 -21L135 -26',null,sunset?'#fdca97':'#a8c5cc',1.7);
      dot(c,135,-22,1.6,1.8,'#fed691');
    });
  });
}

function bracket(c,x,y){
  at(c,x,y,1,1,()=>{
    path(c,'M-14 -1H14L11 5H8L7 8H4V12H-4V8H-7L-8 5H-11Z','#134241','#302334',.8);
    box(c,-13,0,26,2.4,'#498f7d');
    box(c,-8,2,16,4,'#bf4335',1.3);
    box(c,-6,5,12,3,'#4faaa0',.9);
    dot(c,0,4,3.1,3.1,'#184945');
    for(let i=0;i<5;i++)dot(c,1.65*Math.cos(i*TAU/5),4+1.65*Math.sin(i*TAU/5),1,1,'#f37956');
    dot(c,0,4,1.05,1.05,'#ffdd92');
  });
}
function trim(c,y,w){
  box(c,-w,y,w*2,13,'#503040');
  box(c,-w,y+2,w*2,7,'#195350');
  box(c,-w,y+4,w*2,1,'#579288');
  box(c,-w,y+8,w*2,1.35,'#f1ae63');
  box(c,-w,y+10,w*2,1.7,'#9f3226');
  for(let x=0;x<w-3;x+=9){
    for(const sign of [-1,1]){
      dot(c,x*sign,y+5.5,2.9,1.35,'#52937a',sign*-.35);
      dot(c,(x+4)*sign,y+5,1.1,1.2,'#ef9460');
    }
  }
}
function pillar(c,x,y,h,w,sunset=false){
  const l=x-w/2;
  box(c,l-1,y,w+2,h,woodInk);
  box(c,l,y,w,h,sideLight(c,l,l+w,'#632637','#a03d29','#ce6040','#94412b','#63222b'));
  box(c,l+1.5,y,w*.1,h,'#f89d555e');
  box(c,l+.5,y+2,w-1,h*.35,skyLight(c,y,y+h*.35,'#21152ad6','#56192000'));
  box(c,l-1,y+h-8,w+2,3,sunset?'#622535':'#682e25');
  box(c,l-2,y+h-6,w+4,7,skyLight(c,y+h-6,y+h,'#dec899','#876753','#635657'),1);
  box(c,l-1,y+h-6,w+1,1,'#f5d391');
}
function plaque(c,y,text){
  box(c,-32,y-11,64,27,'#221627ab',3.6);
  box(c,-31,y-13,62,27,'#63332b',2);
  box(c,-30,y-12,60,24,'#ffcb78',2);
  box(c,-29,y-11,58,22,'#352228',1.8);
  box(c,-27,y-10,54,20,skyLight(c,y-10,y+10,'#202337','#2d3b44'),1.2);
  for(const i of [-1,1])for(const j of [-1,1])dot(c,i*24.5,y+j*7.5,.82,.82,'#f1c67c');
  c.textAlign='center';c.textBaseline='middle';
  c.font='900 15px "Noto Serif KR", "AppleMyungjo", "Batang", "Noto Sans KR", sans-serif';
  c.fillStyle='#161421';c.fillText(text,0,y+2);
  c.fillStyle='#fff0b5';c.fillText(text,0,y);
}
function lightWindow(c,x,y,w,h,sunset=false){
  box(c,x-2,y-2,w+4,h+4,'#48222c');
  box(c,x,y,w,h,skyLight(c,y,y+h,...(sunset?['#cf6240','#ffd074','#fff1b2']:['#826255','#e6b575','#f8dbab','#d09864'])));
  const spacing=w/5;
  for(let n=0;n<=5;n++)box(c,x+n*spacing-.75,y,1.5,h,'#764034');
  for(const v of [0,4,h*.48,h-4,h])box(c,x,y+v-1,w,1.8,'#723727');
  for(const v of [6,h-7])box(c,x,y+v,w,.72,'#974f32');
  box(c,x-1.5,y,1.25,h,'#cd8149');
  box(c,x,y,w,h*.4,skyLight(c,y,y+h*.4,'#461e3273','#461e3200'));
}

function straw(c,x,y,k){
  at(c,x,y,k,k,()=>{
    const r=seed(82);
    dot(c,0,0,18,4,'#41213250');
    path(c,'M-16 -1Q-11 -15 -5 -18L-6 -24L5 -24L4 -18L17 0Q7 3 -16 -1Z',
      skyLight(c,-22,0,'#b67332','#ffce6f','#bc772d'),'#724027',1.3);
    for(let i=0;i<31;i++){
      const fx=(r()-.5)*32;
      path(c,'M'+fx*.23+' -22Q'+fx*.13+' -16 '+fx+' '+(r()*4-2),null,i%2?'#8c4d2769':'#ffe094ab',.75);
    }
    path(c,'M-6 -18Q-1 -16 6 -18M-7 -16Q-2 -14 7 -16',null,'#763626',1.35);
  });
}
function barrel(c,x,y,k){
  at(c,x,y,k,k,()=>{
    dot(c,0,0,15,4,'#34223562');
    path(c,'M-10 -23Q-12 -12 -10 -1Q0 2 10 -1Q12 -12 10 -23Z',
      sideLight(c,-10,10,'#66352f','#9a5838','#d99854','#b26338','#5a2b2c'),woodInk,1.1);
    for(let i=-8;i<10;i+=4)line(c,i,-20,i,-1,'#773e2f',.8);
    for(const v of [-18,-5]){
      box(c,-11,v,22,2.5,'#392f38',1);
      box(c,-9,v,13,.7,'#d7ad81');
    }
    dot(c,0,-23,10.8,2.8,woodInk);dot(c,0,-23,9.2,1.8,'#c6884a');
  });
}
function stable(c){
  const r=seed(346);
  dot(c,0,188,147,8,'#39263646');
  // Raised porch, sections of plaster, and an open bay into a second courtyard.
  box(c,-110,83,220,88,skyLight(c,83,171,'#391f29','#ac6b46','#ffe1a4'));
  box(c,-107,118,212,52,'#da9969');
  box(c,-43,86,86,81,'#492932');
  box(c,-34,99,68,67,skyLight(c,99,166,'#9ea5ab','#ffe6b1','#df9652'));
  path(c,'M-34 124L-8 109L15 125L34 115V140H-34Z','#859768');
  box(c,-34,134,68,24,'#dfb27d');
  path(c,'M-34 138L-13 118Q9 122 34 119V137Z','#545673');
  for(let x=-31;x<35;x+=8)line(c,x,135,x+5,122,'#9291a2',.75);
  for(let x=-33;x<34;x+=13)box(c,x,138,3,23,'#9d5037');
  path(c,'M-19 161L-5 143L1 141L5 142L18 161Z','#fff0b6');
  box(c,-38,97,76,53,skyLight(c,97,149,'#1e151fde','#33293700'));
  box(c,-116,165,232,16,skyLight(c,165,181,'#e7b678','#7d6054','#5c4951'));
  for(let x=-114;x<=96;x+=21){
    box(c,x,169,20,7,r()>.52?'#b2987c':'#a8876c',1);
    box(c,x,169,20,1,'#f7d1a0');
  }
  box(c,-114,158,228,8,woodInk);
  box(c,-115,159,230,2.2,'#df9051');
  box(c,-111,163,222,1.2,'#844130');
  for(let i=0;i<3;i++){
    const w=38+6*i,y=164+6*i;
    box(c,-w,y,2*w,7,'#704e46',1);
    box(c,-w,y,w*2,4.5,'#b58c6e',.8);
    box(c,-w+.5,y,2*w-1,1.3,'#ecc694');
  }
  for(const s of [-1,1]){
    // Carved door panels, slightly sunken within the wall.
    at(c,s*73,0,s,1,()=>{
      for(const q of [-26,1]){
        box(c,q-2,94,29,64,'#8d402c');
        lightWindow(c,q+1,102,22,39);
        box(c,q,146,24,9,'#56242a');
        box(c,q+1,147,22,7,'#a85434');
        line(c,q+2,153,q+22,153,'#f39a4a');
      }
      dot(c,0,143,2,2,'#dfaa61');
      dot(c,0,143,1.2,1.3,woodInk);
    });
    // Profiled wooden gate sashes in the shadow of the roof.
    at(c,38*s,0,s,1,()=>{
      path(c,'M-17 104L0 98L0 160L-17 156Z','#7d3931',woodInk,1);
      for(let j=-15;j<0;j+=3)line(c,j,103,j,155,'#492030',.7);
      for(const v of [112,135,149]){
        line(c,-17,v,0,v+2,woodInk,3);
        dot(c,-12,v+.5,1,1,'#efbc73');dot(c,-4,v+1,1,1,'#ffc775');
      }
    });
  }
  box(c,-109,84,218,43,skyLight(c,84,127,'#2d1b31f5','#4e1f2d00'));
  for(const x of [-108,-39,39,108])pillar(c,x,86,79,11);
  // Slanted shadow between the bracket ends and the raised roof corners.
  path(c,'M-117 72Q0 84 117 72V85H-117Z','#312135');
  trim(c,80,117);
  for(let i=-4;i<=4;i++)bracket(c,i*26,87);
  roof(c,74,139,67,false);
  plaque(c,96,'역참');

  // Paddock, rope post and stacked luggage.
  for(const x of [-148,-121,88,118,147]){
    box(c,x-3,149,6,39,sideLight(c,x-3,x+3,'#553437','#d7874e','#63342f'),1);
    dot(c,x,149,3,1.6,'#f8c57b');
    box(c,x-3,154,6,4,'#dfb373');
    box(c,x-3,156,6,1,woodInk);
  }
  for(const x of [-148,88,118]){
    path(c,'M'+x+' 156q14 13 28 0',null,'#632d28',2.9);
    path(c,'M'+x+' 155.6q14 13 28 0',null,'#edba76',1.6);
  }
  straw(c,-134,174,1.23);straw(c,-116,185,1.35);straw(c,-138,189,1.1);
  barrel(c,-99,187,1.08);barrel(c,-80,191,.86);
  barrel(c,117,191,1.1);straw(c,136,190,.93);

  for (const x of [-148, -66, 73, 96, 149]){
    const y=188+r()*3;
    for(let i=-2;i<=2;i++){
      dot(c,x+i*1.35,y-2,1.16,2.8+r()*1.9,i%2?'#48733c':'#849c39',i*.39);
    }
    if(x===73||x===-66){
      dot(c,x+2,y-6,1.6,1.6,'#ffae31');dot(c,x+3.8,y-5.5,1.4,1.8,'#ffdc54');
      dot(c,x+3,y-6,1.1,1.1,'#fdf1b7');
    }
  }

  // A thin rolling wash breaks up the timber into lighter flecks of grain.
  for(let i=0;i<260;i++){
    const x=r()*211-105,y=101+r()*62;
    if(Math.abs(x)<37)continue;
    line(c,x,y,x+r()*2.4,y,'#ffbd6e35',.48);
  }
}

function capital(c){
  const r=seed(201);
  dot(c,0,190,154,7,'#36233155');
  // Distant light at the open end of the arch.
  box(c,-50,110,100,79,skyLight(c,110,186,'#ff955c','#ffefb6','#e38455','#ffbf6c'));
  path(c,'M-43 154L-35 149L-22 151L-10 146L4 153L25 137L45 144V170H-43Z','#bb6274');
  for(const i of [-1,1])at(c,0,0,i,1,()=>{
    path(c,'M1 167 L25 149 L40 152V177L3 171Z','#744052');
    path(c,'M-1 163L27 144H33L5 164Z','#3f3553');
    path(c,'M7 164H10V169H7ZM13 162H16V169H13ZM19 158H23V167H19Z','#ffd690');
    path(c,'M4 170L39 175V188H24Z','#9c5753');
    path(c,'M7 169L14 174L11 174Z','#fff5c1');
  });
  glow(c,1,158,34,'#ffe598bd');
  // The masonry follows the vault. The bevel between rows stays readable at
  // gameplay scale while the rotated arch stones radiate from a single centre.
  const wall='M-146 191L-133 106L-113 94H113L133 106L146 191H36V146 A36 36 0 0 0 -36 146 V191Z';
  path(c,wall,'#644151','#3d3042',2);
  c.save();c.clip(new Path2D(wall));
  const stones=['#bf876f','#ba8877','#ad7b68','#c48567','#c98e70','#ab766a','#bd8f80'];
  for(let row=0;row<9;row++)for(let x=-157-(row%2)*12;x<147;x+=25){
    const y=96+row*11.1;
    box(c,x,y,24.2,10.2,stones[Math.floor(r()*stones.length)],1);
    box(c,x+.7,y+.28,21+r()*2,1,'#ffd399a8');
    box(c,x+22.7,y+.7,1.4,8,'#65384b59');
    for(let j=0;j<4;j++){
      const u=x+r()*20,v=y+2+r()*6;
      line(c,u,v,u+r()*3,v-.4,'#5d3d4e38',.7);
    }
  }
  box(c,-155,90,310,101,skyLight(c,90,191,'#532137b8','#b3482100','#80525d20','#3c244465'));
  c.restore();
  for(let i=0;i<15;i++)at(c,0,146,1,1,()=>{
    c.rotate(Math.PI*(i-7)/15);
    const k=i===7?5:0;
    path(c,'M-4 -36L-5.6 '+(-51-k)+'L5.6 '+(-51-k)+'L4 -36Z',
      skyLight(c,-54,-36,i%2?'#ffd79c':'#edba91','#a16a60'),'#69404b',1);
    line(c,-4.2,-49,4.2,-49,'#ffebad',.92);
  });
  for(const sign of [-1,1])at(c,0,146,sign,1,()=>{
    for(let y=0;y<44;y+=11){
      box(c,35.6,y,14.4,10.1,sideLight(c,36,50,'#875256','#d99577','#d5a181'),.8);
      box(c,36,y,13,1,'#edb18a');
    }
    box(c,34,41,19,4.5,'#604352',.55);
    box(c,34,41,19,1.7,'#dfac83');
    path(c,'M35 -23L21 -17V33L35 44Z','#632936','#3c1f33',1);
    line(c,23,-14,23,32,'#b55741');
    for(let y=-11;y<33;y+=8)for(let x=25;x<=34;x+=4)dot(c,x,y,1,1,'#e29b5f');
  });
  path(c,'M-35 189V146 A35 35 0 0 1 35 146V189L24 180V151A24 24 0 0 0 -24 151V180Z',
    skyLight(c,111,175,'#241c34','#342039d9','#57253700'));
  path(c,'M-35 190V146A35 35 0 0 1 35 146V190',null,'#563240',1.6);

  box(c,-33,189,66,2.5,'#a66a59');
  line(c,-32,189,32,189,'#ffd484',1.2);
  for(const sign of [-1,1])at(c,0,0,sign,1,()=>{
    path(c,'M55 191L146 191L143 180L55 188Z','#63425759');
    box(c,52,188,95,3,'#634455');
    line(c,54,188,146,188,'#e8ac7e',1);
  });

  // Stone parapet and the red upper guard halls.
  box(c,-134,94,268,7,skyLight(c,94,101,'#ffa765','#673342','#48283c'));
  for(let i=-7;i<=7;i++){
    const x=i*17-7;
    box(c,x,84,15,11,skyLight(c,84,95,'#ac6b5c','#d7a182'),.8);
    box(c,x-1,83,17,2.6,'#583b50');
    box(c,x+6,87,3,4,'#643042');
  }
  box(c,-93,44,186,52,'#753034');
  for(let k=-3;k<=3;k++)lightWindow(c,k*26-11,71,22,19,true);
  for(let k=-3.5;k<=3.5;k++)pillar(c,k*26,66,29,4,true);
  path(c,'M-101 56Q0 61 101 56V62H-101Z','#392337');
  trim(c,59,101);
  for(let k=-3;k<=3;k++)bracket(c,k*27,67);
  roof(c,57,128,30,true);
  box(c,-69,30,138,16,'#963833');
  for(let i=-3;i<=3;i++)lightWindow(c,i*19-8,32,16,11,true);
  for(let i=-3.5;i<=3.5;i++)pillar(c,i*19,31,13,3,true);
  trim(c,22,74);
  roof(c,31,101,30,true);
  plaque(c,80,'한양');
  glow(c,-68,84,43,'#ff9a432d');
  glow(c,68,84,43,'#ff9a432d');
}
function lantern(c,x,y,t,k,blue=false){
  at(c,x,y,k,k,()=>{
    c.rotate(.047*Math.sin(t*3.45+x));
    line(c,0,0,0,8,woodInk,1.8);
    glow(c,0,20,25,'#ff9a407f');
    box(c,-8,6,16,25,blue?'#224e6d':'#b52c32',6);
    box(c,-6,6,12,25,skyLight(c,6,31,'#ff6441','#ffcc56','#fff2a8','#ff6943'),5);
    box(c,-5,4,10,3,'#4c2433',.8);
    for(const y of [11,24,27])line(c,-7,y,7,y,'#64243e55',.72);
    for(const s of [-4,0,4])line(c,s,7,s,29,'#b42e3e62',.84);
    box(c,-5,29,10,3,'#562333',.8);
    dot(c,0,32,2,2,'#f79f39');
    path(c,'M-.5 33L-2.5 40L3 39L1 33Z','#cc3237','#742938',.65);
  });
}
function pennant(c,x,y,t,reverse){
  at(c,x,y,reverse?-1:1,1,()=>{
    box(c,-1.5,0,3,139,sideLight(c,-1.5,1.5,'#442436','#e3994a','#5b2e32'));
    dot(c,0,0,2.8,3.7,'#794035');dot(c,0,-1,1.9,2.6,'#ffe28b');
    const a=2.7*Math.sin(t*4.3+x);
    path(c,'M1 4 Q12 '+(8+a)+' 25 '+(4+a)+'L20 17L25 '+(30+a)+'Q13 '+(32+a)+' 1 29Z',
      sideLight(c,0,25,...(reverse?['#9d172c','#f65639','#c82e24']:['#173e5e','#3d7998','#284571'])),'#553347',1.1);
    path(c,'M2 7Q12 '+(11+a)+' 22 '+(7+a)+'M2 26Q12 '+(29+a)+' 21 '+(27+a),null,'#ffeb9e',.9);
    path(c,'M11 12l5 5-5 5-5-5Z','#ffe6a7');
  });
}
function paintedBuilding(finish) {
  if(cache.has(finish))return cache.get(finish);
  const canvas=document.createElement('canvas');
  canvas.width=930;canvas.height=615;
  const c=canvas.getContext('2d');
  c.setTransform(3,0,0,3,465,0);
  c.lineCap=c.lineJoin='round';
  if(finish)capital(c);
  else stable(c);
  cache.set(finish,canvas);
  return canvas;
}
export function drawStation(c,x,y,time,finish=false) {
  const image=paintedBuilding(finish);
  c.save();
  c.translate(x,y-205);
  c.lineCap=c.lineJoin='round';
  if (!finish) {
    pennant(c,-126,18,time,true);
    pennant(c,126,18,time,false);
  }
  c.drawImage(image,-155,0,310,205);
  if (finish) {
    lantern(c,-113,61,time,.89);
    lantern(c,113,61,time+.2,.89);
  } else {
    lantern(c,-81,91,time,.92);
    lantern(c,81,91,time+.3,.92,true);
  }
  c.restore();
}
