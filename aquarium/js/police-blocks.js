// City parcels are fixed world objects. Every detail belongs to the same
// parcel even if a neighbouring render tile is generated in a different order.
const pen='#253c51',shade='#22344835',glint='#ffffff9e',half=Math.PI;
const palettes={
 A:['#c5d4dc','#f3e4d0','#9ab6c6'],B:['#f2dbb9','#ffebc9','#bf9e86'],
 C:['#edc29c','#ffdfb8','#c09275'],D:['#b3bfc7','#d7dce0','#8f9da9'],
 E:['#cde6cf','#feefcc','#8eb4a6']
};
const leaf=[
 ['#29775a','#50ba72','#9ce16e'],['#27807c','#46b68b','#98df83'],['#408252','#75bf51','#c9e965'],
 ['#bf647d','#f992a6','#ffcfcc'],['#bd7938','#f6ae3b','#ffe28b']
];
const colors=['#f25e54','#2facaa','#ffb745','#5b82cb','#ca6995','#5dac59'];
const span=(n,m)=>Math.max(1,Math.round(n/m));
function random(b){
 let seed=(Math.imul(b.x|0,15485863)^Math.imul(b.y|0,2246822519)^Math.imul((b.id|0)+1,3266489917))>>>0;
 return (n=1)=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296*n;};
}
function fill(c,f,s,l){
 if(f){c.fillStyle=f;c.fill();}
 if(s){c.lineWidth=l;c.strokeStyle=s;c.stroke();}
}
function box(c,x,y,w,h,f,s=null,r=2,l=1.45){
 c.beginPath();
 if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
 fill(c,f,s,l);
}
function circle(c,x,y,r,f,s=null,l=1.2){
 c.beginPath();c.arc(x,y,r,0,half*2);fill(c,f,s,l);
}
function line(c,s,l,...pts){
 c.beginPath();c.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
 fill(c,null,s,l);
}
function poly(c,f,s,...pts){
 c.beginPath();c.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
 c.closePath();fill(c,f,s,1.25);
}
function place(c,x,y,t=0,z=1){
 c.save();c.translate(x,y);if(t)c.rotate(t);if(z!==1)c.scale(z,z);
}
function tree(c,x,y,r,k){
 const [d,m,p]=leaf[k%leaf.length];
 place(c,x,y,0,r/16);
 circle(c,4,6,16,shade);
 circle(c,0,0,16,d,'#244444',1.3);
 for(const [a,b,R] of [[-6,3,8],[6,1,8],[1,-6,9],[-6,-5,7],[1,5,6]])circle(c,a,b,R,m);
 circle(c,-6,-6,5,p);circle(c,0,-10,3,p);
 line(c,p,2.5,4,2,7,-1);circle(c,-8,4,1.8,p);
 c.restore();
}
function planter(c,x,y,w,k){
 box(c,x+2,y+3,w,11,shade);
 box(c,x,y,w,11,'#f9efe2',pen,3,1.1);
 box(c,x+2,y+2,w-4,7,'#419669',null,3);
 for(let i=4;i<w-4;i+=6){
  circle(c,x+i,y+4.6+Math.sin(i),3.3,'#85c65f');
  circle(c,x+i+1,y+5,1.8,['#f54267','#ffb028','#ffeee2'][k%3]);
 }
}
function bench(c,x,y,t=0){
 place(c,x,y,t);box(c,-12,-4,27,13,shade);box(c,-13,-6,26,11,'#c47442',pen,2,1);
 line(c,'#ffca79',2,-11,-4,11,-4);line(c,'#7d4a3c',1,-12,0,12,0);
 for(const j of [-9,9])line(c,pen,2,j,-6,j,5);c.restore();
}
function fan(c,x,y,r){
 box(c,x-r+3,y-r+4,r*2,r*2,shade);
 box(c,x-r,y-r,r*2,r*2,'#d6e5e6',pen,2,1.2);
 circle(c,x,y,r*.74,'#608097',pen);
 place(c,x,y);
 for(let i=0;i<4;i++){c.rotate(half/2);line(c,'#a0c2ce',r*.28,-1,-1,1,-r*.52);}
 circle(c,0,0,r*.23,pen);c.restore();
}
function awning(c,x,y,w,f,d=13){
 const m=span(w,8),s=w/m;
 box(c,x+2,y+5,w,d+2,shade);
 box(c,x,y,w,d,'#fff2d9',pen,2);
 for(let i=0;i<m;i++){
  const k=i%2?'#fff1d4':f;
  box(c,x+i*s+.5,y+.7,s-.5,d-1,k,null,0);
  box(c,x+i*s,y+d-4,s,7,k,'#26394d99',2.8,.8);
 }
 line(c,glint,1.8,x+2,y+2,x+w-2,y+2);
}
function umbrella(c,x,y,k,r=17){
 circle(c,x+4,y+6,r+2,shade);
 place(c,x,y,0,r/17);
 for(let i=0;i<8;i++){
  c.rotate(half/4);poly(c,i%2?'#fff6de':colors[k%6],'#3a415b6e',0,0,17,0,12,12);
 }
 circle(c,0,0,2.5,'#fff6da',pen,1);c.restore();
}
function parked(c,x,y,f,angle=0,police=false){
 place(c,x,y,angle);
 box(c,-10,-20,26,47,shade,null,7);
 box(c,-13,-22,26,45,f,pen,7,1.8);
 box(c,-11,-13,22,28,'#295371',pen,5,1);
 poly(c,'#87bada',null,-8,-11,1,-11,-4,-6,-10,-6);
 box(c,-9,-6,18,16,f,pen,3,1);
 line(c,glint,1.4,-8,5,-8,-4,5,-4);
 for(const j of [-9,9]){
  line(c,'#fff4aa',3,j-1,-18,j+1,-18);line(c,'#de453d',3,j-1,19,j+1,19);
 }
 if(police){
  box(c,-10,-2,20,6,'#2a5faf',pen,2,1);box(c,-9,-1,9,4,'#fc4845');box(c,-1,-1,2,4,'#fff');
  box(c,-2.5,17,5,3,'#2256a5');
 }
 c.restore();
}
function parking(c,w,h,R,patrol=false){
 box(c,2,2,w-4,h-4,'#738799','#4d6171',4,1.1);
 const cols=Math.max(1,Math.floor((w-4)/36)),dw=(w-4)/cols;
 const rows=Math.max(1,Math.floor((h-2)/83)),dh=h/rows;
 for(let j=0;j<rows;j++){
  const y=dh*j+(dh-50)/2;
  if(!patrol&&j>0){
   const top=j*dh;
   for(let a=24;a<w-13;a+=63){
    place(c,a,top,j%2?half:0);
    poly(c,'#ffedac',null,-10,-2,2,-2,2,-6,11,0,2,6,2,2,-10,2);
    c.restore();
   }
   for(const x of [9,w-10]){
    box(c,x-6,top-11,12,22,'#ffe7b3',pen,5,1);
    tree(c,x,top,8,1);
   }
  }
  for(let i=0;i<cols;i++){
   const x=2+dw*i;
   line(c,'#e5ece7',1.7,x,y+49,x,y,x+dw,y,x+dw,y+49);
   line(c,'#fbce62',3,x+dw*.32,y+4,x+dw*.68,y+4);
   if(R()<.67||patrol&&i===0)parked(c,x+dw/2,y+26,patrol?'#f6fcff':colors[R(6)|0],R()<.35?half:0,patrol);
  }
 }
}
function lawn(c,w,h,R){
 box(c,0,0,w,h,'#9dd573','#508a6b',6);
 for(let i=0;i<(w*h)/1100;i++){
  const x=4+R(w-8),y=4+R(h-8);
  line(c,i%3?'#83c065':'#d5ee85',1.6,x-2,y-2,x,y,x+2,y-3);
 }
}
function park(c,w,h,R,pool){
 lawn(c,w,h,R);
 const r=Math.min(w,h)*.217,x=w/2,y=h/2;
 for(const [s,d] of [['#bd9658',20],['#fde2ad',17]]){
  line(c,s,d,0,y,x,y,w,y);line(c,s,d,x,0,x,h);
  circle(c,x,y,r+9,s);
 }
 if(pool){
  circle(c,x+2,y+4,r+3,shade);circle(c,x,y,r,'#fff5d9','#627b8a',2);
  circle(c,x,y,r-6,'#4ec5ce','#338bae',1.6);
  circle(c,x,y,r*.4,'#e3fcff','#9dddea',2);
  for(let i=0;i<8;i++){
   const a=i*half/4,dx=Math.cos(a),dy=Math.sin(a);
   line(c,'#d1f5ff',2.7,x+dx*r*.35,y+dy*r*.35,x+dx*r*.64,y+dy*r*.64);
   circle(c,x+dx*r*.69,y+dy*r*.69,2.6,'#fff');
  }
  circle(c,x,y,r*.204,'#7dcce4','#5196b9');
 }else{
  circle(c,x,y,r,'#64ad5d',pen);
  for(let i=0;i<18;i++)circle(c,x+Math.cos(i*.35)*r*.8,y+Math.sin(i*.35)*r*.8,3,i%2?'#fff4bf':'#f37a92');
  tree(c,x,y,r*.65,1);
 }
 const style=R()<.4?3:1;
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const a=x+dx*(x-23),b=y+dy*(y-24);
  tree(c,a,b,20,style);tree(c,a-dx*23,b+2,12,2);
  if(h>185)tree(c,a,b-dy*33,16,style);
  if(w>199)bench(c,x+dx*w*.31,y+dy*20,dy>0?half:0);
 }
}
function house(c,w,h,R,index){
 const [f,g]=[['#ff8362','#c85344'],['#72c4d7','#3075a9'],['#ffbe62','#d88643'],['#ac8ccc','#785ca3'],['#71c4a2','#468e81']][index%5];
 const d=R()<.45&&w>100?17:8,a=7,t=9,b=w-d,hg=h-(h>133?48:29),ww=b-a;
 box(c,2,2,w-4,h-4,'#9ecf71','#62985d',4,1);
 box(c,w/2-9,hg,18,h-hg,'#e6d2aa');
 box(c,a+6,t+8,ww,hg-t+12,shade,null,5);
 box(c,a+4,t+10,ww-8,hg-t+5,'#ffefcf',pen,3);
 for(let j=a+10;j<b-15;j+=22){
  box(c,j,hg+1,14,10,'#6294b5',pen,1,1);
  line(c,'#f1fbff',1,j+7,hg+2,j+7,hg+10);
 }
 box(c,w/2-8,hg-2,16,17,'#70474a',pen,1.4,1);
 box(c,w/2-12,hg+12,24,5,'#fff0db','#766157',1,1);
 // Hipped roof, shaded eaves, raised ridge tiles and a flue.
 const y=(t+hg)/2,hip=Math.min(ww*.25,(hg-t)*.46);
 box(c,a,t,ww,hg-t,f,pen,3,2);
 poly(c,g,pen,a,hg,a+hip,y,b-hip,y,b,hg);
 poly(c,shade,null,b,t,b,hg,b-hip,y);
 for(let u=a+hip+6;u<b-hip;u+=7)line(c,'#66254840',1.3,u,t+3,u,hg-3);
 line(c,'#fff4d5b0',2,a+2,t+2,b-3,t+2,b-hip,y,a+hip,y,a+2,t+2);
 box(c,a+hip-4,y-2,ww-2*hip+8,5,f,pen,2,1);
 box(c,b-24,t+8,12,12,'#d8ae89',pen,1,1);
 box(c,b-22,t+10,8,7,'#734c47');
 if(h>133){
  if(index%2){
   line(c,'#66565d',1.3,8,h-14,w*.51,h-14);
   for(let j=0;j<3;j++)box(c,11+j*10,h-15,8,9,colors[(j+index)%6],pen,1,.7);
  }else planter(c,6,h-15,w*.34,index);
 }
 tree(c,w-14,h-17,12+(h>133?4:0),index%4);
 if(d>10)tree(c,w-10,16,11,1);
}
function basketball(c,w,h){
 box(c,0,0,w,h,'#4998a9','#316177',4);
 box(c,8,8,w-16,h-16,'#df865e','#fff4db',0,1.5);
 line(c,'#fff4db',1.5,8,h/2,w-8,h/2);
 circle(c,w/2,h/2,13,null,'#fff4db',1.4);
 for(let i=0;i<2;i++){
  place(c,w/2,i?h-8:8,i?half:0);
  box(c,-13,0,26,35,'#f3ae62','#fff5cf',0,1.2);
  circle(c,0,35,13,null,'#fff4db',1.2);
  c.beginPath();c.arc(0,9,w*.32,0,half);fill(c,null,'#fff4db',1.3);
  line(c,pen,4,0,-4,0,6);line(c,pen,4,-10,7,10,7);line(c,'#fff',2,-9,7,9,7);
  circle(c,0,12,4,'#f9e0a4','#b84f3d',1.8);
  c.restore();
 }
}
function field(c,w,h){
 box(c,0,0,w,h,'#e5b273','#ba825e',4,1.5);
 box(c,7,6,w-14,h-12,'#c56752','#fff4db',Math.min(h*.44,w*.31));
 box(c,14,13,w-28,h-26,'#df8463','#fff4db',Math.min(h*.38,w*.27));
 box(c,25,20,w-50,h-40,'#87bc63','#fff',1);
 line(c,'#fff',1.3,w/2,20,w/2,h-20);
 circle(c,w/2,h/2,Math.min(w,h)*.12,null,'#fff');
 for(const x of [23,w-36])box(c,x,h/2-12,14,24,null,'#fff',1,1.2);
}
function glass(c,x,y,w,h,panels){
 box(c,x,y,w,h,'#4984b2',pen,2,1.5);
 for(let i=0;i<panels;i++){
  const dx=w/panels,u=x+i*dx;
  if(i%3===0)box(c,u+1,y+2,dx-2,h-4,'#69a9ce',null,0);
  poly(c,'#d5faff8a',null,u+dx*.61,y+1,u+dx*.91,y+1,u+dx*.41,y+h-2,u+dx*.1,y+h-2);
  if(i)line(c,'#254c6b',1.6,u,y+1,u,y+h-1);
 }
 line(c,'#fff9e9',1.8,x+1.6,y+2,w+x-2,y+2);
}
function badge(c,x,y,kind){
 place(c,x,y);
 if(kind==='station'){
  poly(c,'#ffcb4a',pen,-25,-8,-10,-7,0,-14,10,-7,25,-8,20,0,12,2,0,16,-12,2,-20,0);
  poly(c,'#2358a0',pen,-11,-7,0,-13,11,-7,10,3,0,13,-10,3);
  c.beginPath();
  for(let i=0;i<10;i++){
   const a=i*half*.2,r=i%2?4:9;
   c.lineTo(Math.sin(a)*r,-Math.cos(a)*r);
  }
  fill(c,'#ffda57','#ffef97',1);
 }else if(kind==='mall'){
  box(c,-11,-6,22,18,'#ffca5a',pen,3);
  c.beginPath();c.arc(0,-6,5,half,2*half);fill(c,null,pen,3);
  line(c,'#fff',2,-7,-2,-7,5);
 }else if(kind==='school'){
  for(const d of [-1,1])poly(c,'#fcf7e5',pen,0,-6,7*d,-9,16*d,-9,16*d,9,8*d,8,0,11);
  for(const d of [-1,1])for(const n of [-3,1,5])line(c,'#6aabc1',1.2,4*d,n,d*12,n-1);
 }else{
  circle(c,0,0,14,'#ffb636',pen,1.5);
  circle(c,0,0,10,null,'#ffde75',1.5);
  line(c,'#fff6d1',2.3,-6,-5,-3,6,0,-2,3,6,6,-5);line(c,'#fff6d1',1.5,-8,0,8,0);
 }
 c.restore();
}
function civic(c,w,h,R,kind){
 const [accent,cap]={
  station:['#2e65b5','#a2d3ed'],bank:['#9f6138','#efd4a5'],
  school:['#df7454','#ffc677'],mall:['#aa4d83','#fab5af']
 }[kind];
 const ext=h>218,deep=h-(ext?kind==='school'?Math.max(104,h*.44):78:41),mid=w/2;
 box(c,3,5,w-6,h-8,'#ddd6bf','#9c9889',4,1);
 box(c,10,14,w-12,deep+5,shade,null,7);
 box(c,9,10,w-18,deep+5,'#f5ecd5',pen,4);
 for(const side of [0,1]){
  const x=side?mid+19:16;
  glass(c,x,deep-8,mid-35,17,span(mid-35,13));
  if(kind==='bank')for(let i=0;i<4;i++)box(c,x+i*(mid-39)/3,deep-6,5,18,'#fff8de',pen,1,1);
 }
 glass(c,mid-15,deep-5,30,20,2);
 box(c,mid-22,deep+14,44,5,'#f4f3ec',pen,1,.9);
 box(c,mid-25,deep+19,50,4,'#cac7b9',pen,1,.9);
 box(c,5,4,w-10,deep-4,cap,pen,6,2);
 box(c,10,9,w-20,deep-14,'#ffffff4d',accent,4,1.4);
 line(c,glint,3,8,deep-9,8,8,w-12,8);
 const side=(w-84)/2;
 for(const x of [16,w-16-side]){
  if(side>23){
   glass(c,x,18,side,deep-38,span(side,14));
   for(let v=38;v<deep-30;v+=21)line(c,pen,1.55,x,v,x+side,v);
   if(kind==='school'){
    box(c,x,18,side,deep-38,'#e98662',pen);
    for(let v=24;v<deep-48;v+=8)line(c,'#fca77e',1.5,x+2,v,x+side-2,v);
    for(let u=26;u<deep-56;u+=48)glass(c,x+8,u,side-16,22,3);
   }else if(kind==='bank'){
    box(c,x,18,side,deep-38,'#e3ba7f',pen);
    for(let v=x+6;v<x+side-4;v+=10)line(c,'#bf905f',2,v,20,v,deep-22);
    fan(c,x+side/2,deep-46,15);fan(c,x+side/2,43,15);
   }else if(kind==='mall'){
    box(c,x,18,side,deep-38,'#f49482',pen,8);
    for(let v=26;v<deep-54;v+=44)glass(c,x+6,v,side-12,32,4);
   }
   box(c,x-4,deep-12,side+8,9,accent,pen,2,1);
  }else fan(c,x+side*.5,deep*.46,7);
 }
 if(deep>107){
  glass(c,mid-20,17,40,deep-80,3);
  for(let i=35;i<deep-70;i+=18)line(c,pen,1.5,mid-20,i,mid+20,i);
 }
 box(c,mid-30,deep-50,60,56,accent,pen,5,2);
 box(c,mid-25,deep-46,50,42,'#f6faff',pen,4);
 badge(c,mid,deep-25,kind);
 if(kind==='station'){
  box(c,mid-24,deep-3,48,9,pen);box(c,mid-21,deep-1,17,5,'#ff514d');
  box(c,mid+5,deep-1,16,5,'#48adff');box(c,mid-3,deep-1,7,5,'#fff');
 }
 if(mid>57){
  planter(c,8,deep+18,mid-37,1);planter(c,mid+29,deep+18,mid-37,0);
 }
 if(ext){
  place(c,6,deep+34);
  if(kind==='school')field(c,w-12,h-deep-38);
  else if(kind==='station'){
   c.scale(1,(h-deep-38)/56);parking(c,w-12,56,R,true);
  }else{
   for(let i=0;i<(w-12)/60-.5;i++) {
    const x=i*60+25;bench(c,x,26);tree(c,x-12,12,11,i%3);
   }
  }
  c.restore();
 }
 if(w>198)for(const x of [16,w-16])tree(c,x,deep,15,1);
}
function tower(c,w,h,R,k){
 const [base,roof,trim]=[
  ['#d4dde4','#93b6cd','#4e7896'],['#f4e7d4','#cebea7','#a97852'],
  ['#cce4e0','#7db4bd','#377b86'],['#dccde8','#b29bbd','#71577e']
 ][k%4];
 const cap=Math.min(27,h*.18),a=9+R(9),end=h-cap-18,d=w-a-11,rr=k%3?4:12;
 box(c,a+6,13,d,end+cap-5,shade,null,rr);
 box(c,a+2,18,d-4,end+cap-10,trim,pen,rr,1.7);
 const n=span(d-14,15);
 glass(c,a+7,end-4,d-14,cap+7,n);
 if(cap>19)line(c,pen,2,a+7,end+cap*.45,a+d-7,end+cap*.45);
 box(c,a,8,d,end-8,base,pen,rr,2);
 box(c,a+4,12,d-8,end-16,roof,trim,rr*.67,1.2);
 line(c,glint,2.6,a+3,18,a+3,end-10);
 if(k%4===2&&d>92&&end>80){
  // An atrium with trees on an office terrace.
  box(c,a+11,20,d-22,end-46,'#75b574',pen,4);
  for(let j=0;j<4;j++)tree(c,a+22+(d-44)*(j%2),32+(end-68)*(j>>1),12,(j+k)%3);
  glass(c,a+d/2-15,25,30,end-55,3);
 }else if(end>80&&d>80){
  const width=d-48;
  glass(c,a+12,20,width,end-40,span(width,16));
  for(let y=35;y<end-24;y+=15)line(c,'#324e71',1.3,a+12,y,a+12+width,y);
  for(let j=0;j<Math.min(3,Math.floor((end-24)/22));j++)fan(c,a+d-20,27+22*j,9);
 }else{
  for(let j=0;j<Math.min(3,Math.floor((d-15)/23));j++)fan(c,a+23+j*23,end/2+4,10);
 }
 if(k%3===1&&d>72)awning(c,a+(d-58)/2,end+cap-3,58,colors[k%6],9);
 else box(c,a+d/2-16,end+cap-4,32,8,base,pen,1);
 if(w>100){
  tree(c,13,h-18,13,k%3);
  if(w>150)planter(c,w-52,h-17,46,k);
 }
}
function stall(c,w,h,R,k){
 const cloth=colors[k%6],d=h*.56;
 box(c,4,6,w-4,h-6,shade);
 box(c,1,4,w-5,h-8,'#bd7547',pen,3);
 awning(c,0,1,w-3,cloth,d);
 const n=Math.max(2,Math.floor((w-7)/20)),ww=(w-8)/n;
 for(let i=0;i<n;i++){
  const x=i*ww+3,y=d+8;
  box(c,x,y,ww-1,h-d-14,'#edbc72','#7b482e',1,1.2);
  const z=(i+k)%5;
  if(z===4){
   for(let j=0;j<2;j++){
    const m=x+(j+.5)*ww/2;
    poly(c,'#9cc4d5',pen,m,y+1,m+3,y+5,m,y+11,m-3,y+5);
    poly(c,'#5195b7',pen,m,y+9,m+2,y+13,m-2,y+13);
   }
  }else{
   const cols=Math.floor(ww/6);
   for(let j=0;j<cols*2;j++){
    const xx=x+3.4+ww/cols*(j%cols),yy=y+4+(j>=cols?6:0)+R(1.6);
    circle(c,xx,yy,3.1,['#e84735','#ffb322','#71bf4d','#95588e'][z],'#5b5135',.7);
    circle(c,xx-.7,yy-.9,1,'#fff6b4');
   }
  }
 }
}
function bazaar(c,w,h,R,k){
 box(c,0,0,w,h,'#f0cc9b','#a87f6d',4,1.3);
 const cols=span(w,74),rows=Math.max(1,Math.floor(h/80));
 const dx=w/cols,dy=h/rows;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=i*dx,y=j*dy,angle=j%2?half:0,fr=(k+i+2*j+(R(3)|0))%6;
  place(c,x+(j%2?dx-3:3),y+(j%2?dy-6:5),angle);
  if(R()<.18&&dy>80){
   box(c,5,8,dx-17,54,'#aa7854',pen,4);
   const cols=2+Math.floor((dx-60)/18);
   for(let v=0;v<cols;v++)for(const u of [13,53]){
    const m=14+(dx-34)/cols*v;
    circle(c,m,u,5,'#f5db9a',pen);circle(c,m,u,2,'#f47553');
   }
   umbrella(c,dx*.5-4,32,fr,21);
  }else stall(c,dx-6,Math.min(74,dy-11),R,fr);
  c.restore();
 }
 for(const x of [0,w]){
  for(let i=0;i<h;i+=32){
   box(c,x-4,i,8,14,'#f75e54',pen,4,1);
   line(c,'#ffba63',2,x-2,i+4,x-2,i+9);
  }
 }
 if(h>138){
  // Festoon lamps across the market hall and handcarts in the centre aisle.
  const y=h/rows;
  c.beginPath();c.moveTo(0,y-11);c.quadraticCurveTo(w*.5,y+14,w,y-11);fill(c,null,'#643e38',1);
  for(let a=8;a<w;a+=19){
   const i=Math.floor(a/19),v=y-11+50*(a/w)*(1-a/w);
   circle(c,a,v+3,3,['#ffd85b','#f98563','#faf7d5'][i%3],pen,.65);
  }
  if(w>300)for(const x of [w*.15,w*.49,w*.85]){
   box(c,x-16,y+3,32,14,'#77513f',pen,2);
   for(const a of [-6,6]){
    box(c,x+a-5,y+4,10,11,'#edb775','#8c5940',1,.8);
    line(c,'#945c39',1.3,x+a-3,y+6,x+a+3,y+13);
   }
   line(c,pen,2.5,x-10,y+4,x-3,y+4);
  }
 }else if(k%2)umbrella(c,w*.84,h*.53,k,13);
}
function container(c,x,y,w,f){
 box(c,x+3,y+4,w,32,shade);
 box(c,x,y,w,32,f,pen,2,1.5);
 for(let j=5;j<w-6;j+=6){
  line(c,'#1c32484a',2.5,x+j,y+3,x+j,y+28);
  line(c,'#fff8dc61',1.4,x+j-1,y+3,x+j-1,y+28);
 }
 line(c,glint,2,x+3,y+2,x+w-3,y+2);
 box(c,x+w-21,y+6,16,8,'#ffffffad');
 line(c,'#272e43',1.3,x+w-18,y+10,x+w-9,y+10);
}
function rail(c,x,y,d){
 box(c,x,y,d,31,'#808e94',null,0);
 for(let i=0;i<d-4;i+=10)box(c,x+i,y+2,5,27,'#a97d5b','#483b37',0,1);
 for(const k of [6,24]){
  line(c,'#34404a',5,x,y+k,x+d,y+k);
  line(c,'#e2e4df',2,x,y+k-1,x+d,y+k-1);
 }
}
function yard(c,w,h,R){
 box(c,0,0,w,h,'#999f9f','#586a73',4,1.5);
 const t=h>175?48:0,n=Math.max(1,Math.floor((h-t)/43)),m=Math.max(1,Math.floor(w/88));
 const dw=w/m,dh=(h-t)/n;
 if(t){
  rail(c,0,6,w);
  for(let i=0;i<w-6;i+=12)line(c,'#fdcd57',4,i+3,39,i+7,45);
 }
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){
  const x=dw*i+7,y=dh*j+t+dh/2-16;
  if(R()<.22){
   box(c,x,y,dw-14,31,null,'#ece5c2',0,1);
   for(let a=1;a<dw-44;a+=17)line(c,'#ece5c2',1,x+a,y+30,x+a+23,y+1);
  }else container(c,x,y,dw-14,colors[R(6)|0]);
 }
 if(w>275){
  const dx=R(w-140)+55;
  // Yellow rolling gantry with a suspended hoist and black wheel bogies.
  box(c,dx+8,18,32,h-12,shade);
  box(c,dx-12,4,24,h-9,'#e6a338',pen,2);
  for(let i=16;i<h-22;i+=16)line(c,'#864b2d',1.8,dx-8,i,dx+8,i+8,dx-8,i+16);
  for(const a of [-1,1])line(c,'#ffe38f',3,dx+a*9,11,dx+a*9,h-13);
  for(const y of [7,h-27]){
   box(c,dx-20,y,40,21,'#f5b33a',pen,2);
   for(const i of [-17,9])box(c,dx+i,y+1,8,19,pen);
  }
  box(c,dx-16,h*.56,36,41,'#fec345',pen);
  glass(c,dx-9,h*.56+4,23,16,2);
  for(let i=0;i<4;i++)line(c,pen,3,dx-11+i*7,h*.56+34,dx-8+i*7,h*.56+27);
 }
}
function warehouse(c,w,h){
 box(c,4,8,w-4,h-6,shade);
 box(c,3,6,w-9,h-13,'#d29467',pen);
 box(c,1,1,w-5,h-26,'#86b8c9',pen,3,1.6);
 box(c,1,h*.5-12,w-5,h*.5-13,'#547b93',pen,1,1.5);
 for(let i=5;i<w-6;i+=6)line(c,'#c2e4eb7a',1.5,i,5,i,h-28);
 line(c,'#c4d8df',4,3,h*.5-12,w-6,h*.5-12);
 const n=span(w,69);
 for(let i=0;i<n;i++){
  const x=w*(i+.5)/n-20;
  glass(c,x,9,35,h*.34-12,3);
  box(c,x,h-25,36,17,'#80919e',pen);
  for(let j=1;j<4;j++)line(c,'#cad9de',1.5,x+2,h-24+j*3,x+34,h-24+j*3);
 }
}
function refinery(c,w,h){
 box(c,0,0,w,h,'#829aa4','#586b7e',3);
 const n=span(w,82),m=span(h,86),w1=w/n,h1=h/m,r=Math.min(w1,h1)*.38;
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const x=(i+.5)*w1,y=(j+.5)*h1;
  line(c,pen,8,x,0,x,y,w-1,y);line(c,'#f6af48',5,x,1,x,y,w-1,y);
 }
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const x=(i+.5)*w1,y=(j+.5)*h1;
  circle(c,x+5,y+8,r,shade);circle(c,x,y+4,r,'#8d9ea8',pen,1.7);
  circle(c,x,y,r,'#d0ded9',pen,1.7);circle(c,x,y,r-5,'#b8d2d6','#5c7486');
  circle(c,x,y,r*.47,'#ece8d5','#485e71');
  line(c,'#fefbee',3,x-r*.7,y-r*.36,x-r*.44,y-r*.64);
  circle(c,x,y,r*.24,'#96aab0','#4a6b7c');
 }
}
function industrial(c,w,h,R,k){
 if(k%3===0){
  yard(c,w,h,R);return;
 }
 if(h>188){
  rail(c,0,h-34,w);h-=40;
 }
 if(k%3===1)warehouse(c,w,h);
 else refinery(c,w,h);
}
function complex(c,w,h,R,kind){
 if(kind==='factory'){
  const h1=h*.46;
  warehouse(c,w*.64,h1);
  place(c,w*.66,0);refinery(c,w*.34,h1);c.restore();
  place(c,0,h1+12);yard(c,w,h-h1-12,R);c.restore();return;
 }
 // Break up the largest sites into a principal building, annexes and plazas.
 if(w>376&&h>=152){
  const m=(w-250)/2;
  for(const side of [0,1]){
   place(c,side?w-m:0,0);
   if(kind==='school'){
    const a=h*.41;
    tower(c,m,a,R,side+1);
    place(c,0,a+5);
    if(side)park(c,m,h-a-5,R,false);
    else{
     basketball(c,m,h-a-5);
     for(const j of [-1,1])tree(c,m/2+j*(m*.5-9),2,9,1);
    }
    c.restore();
   }else if(kind==='station'){
    if(side===0){
     parking(c,m,h,R,true);
    }else{
     box(c,0,0,m,h,'#8b9ea7',pen,4);
     const r=Math.min(m*.405,h*.38),x=m/2,y=h/2;
     circle(c,x,y,r,'#7295a1','#f8edb2',3);
     for(const i of [-1,1])line(c,'#fff',6,x+i*r*.32,y-r*.48,x+i*r*.32,y+r*.48);
     line(c,'#fff',6,x-r*.32,y,x+r*.32,y);
     for(const dx of [-1,1])for(const dy of [-1,1])
      circle(c,x+dx*(x-10),y+dy*(y-10),3,'#fdec86','#ea742a',2);
    }
   }else{
    if(side===1)park(c,m,h,R,true);
    else{
     tower(c,m,h*.54,R,2);
     place(c,0,h*.55);parking(c,m,h*.44,R);c.restore();
    }
   }
   c.restore();
  }
  place(c,m+4,0);civic(c,242,h,R,kind);c.restore();
 }else civic(c,w,h,R,kind);
}
function pond(c,w,h,R){
 lawn(c,w,h,R);
 for(const [fillColor,r] of [['#539c70',3],['#e0e19c',0],['#408faf',-3],['#6dd3d3',-6]]){
  c.beginPath();
  c.moveTo(w*.18-r,h*.2-r);
  c.bezierCurveTo(w*.25,h*.06-r,w*.42,h*.08-r,w*.6,h*.18-r);
  c.bezierCurveTo(w*.95+r,h*.29,w*.97+r,h*.69,w*.71+r,h*.82+r);
  c.bezierCurveTo(w*.51,h*1.02+r,w*.26,h*.77+r,w*.12-r,h*.62+r);
  c.bezierCurveTo(w*.06-r,h*.54,w*.08-r,h*.34,w*.18-r,h*.2-r);
  fill(c,fillColor);
 }
 for(let i=0;i<17;i++){
  const x=w*(R(.45)+.23),y=h*(.31+R(.33));
  line(c,'#acf2e0',1.7,x,y,x+5+R(8),y);
 }
 for(let i=0;i<3;i++){
  const x=w*(.35+.085*i),y=h*(.43+.07*i),r=i===0?5:3.3;
  circle(c,x,y,r+1,'#b6f6eb');circle(c,x,y,r,'#fff5c8',pen,.8);
  circle(c,x-r,y-r*.5,r*.7,'#ffefa5',pen,.8);circle(c,x-r*1.7,y-r*.5,r*.35,'#f48e41');
 }
 for(const sign of [-1,1]){
  tree(c,23,sign<0?21:h-23,17,sign<0?1:2);
  tree(c,w-25,sign<0?26:h-19,18,sign<0?3:1);
 }
 for(let i=0;i<5;i++){
  circle(c,w*.66+Math.cos(i)*9,h*.35+Math.sin(i)*9,5,'#58bc76','#38907d',1);
 }
 circle(c,w*.66,h*.35,6,'#ff9bb2');circle(c,w*.66,h*.35,3,'#fff9bb');
}
function boulevard(c,w,h,R,pool){
 if(w<300&&h<340){park(c,w,h,R,pool);return;}
 const tall=h>w;
 if(tall){place(c,w,0,half/2);[w,h]=[h,w];}
 const n=span(w,231),m=span(h,242);
 const dx=w/n,dy=h/m;
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  place(c,i*dx,j*dy);
  const a=dx-6,b=dy-6;
  if(i===Math.floor(n/2)&&j===Math.floor(m/2))
   park(c,a,b,R,pool);
  else if(i===0&&j===0)pond(c,a,b,R);
  else{
   lawn(c,a,b,R);
   c.beginPath();c.moveTo(-1,b*.53);c.bezierCurveTo(a*.54,0,a*.6,b+4,a+1,b*.48);
   c.lineWidth=18;c.strokeStyle='#f7dea9';c.stroke();
   for(let k=0;k<8;k++){
    const x=20+R(a-40),y=k%2?b-15-R(b*.15):16+R(b*.16);
    tree(c,x,y,10+R(10),k%4);
   }
   if((i+j)%2){
    umbrella(c,a*.26,b*.66,1,16);bench(c,a*.74,b*.35);
   }else{
    planter(c,a*.19,b*.61,a*.33,i+j);planter(c,a*.56,b*.26,a*.32,i+j+1);
   }
  }
  c.restore();
 }
 if(tall)c.restore();
}
function storeLogo(c,x,y,z){
 place(c,x,y);
 box(c,-14,-11,28,22,'#fff7df',pen,5,1.35);
 switch(z%3){
  case 0:
   // Coffee.
   circle(c,6,1,4,'#fff8e9','#804930',2);
   box(c,-8,-5,14,11,'#bb7950',pen,2,1.2);
   line(c,'#7b4c38',1.4,-9,8,8,8);line(c,'#ffd49b',1.4,-5,3,-5,-2);
   break;
  case 1:
   // Bakery.
   poly(c,'#ffd378',pen,-9,-2,-5,-6,5,-6,9,-2,9,5,-9,5);
   for(let i=-5;i<=5;i+=5)line(c,'#bc743b',1.3,i,-3,i+2,0);
   break;
  default:
   // Ice cream.
   poly(c,'#febe61',pen,-6,0,6,0,0,8);
   circle(c,0,-3,6,'#f28daa',pen,1);circle(c,-2,-5,1.4,'#ffe6ed');
 }
 c.restore();
}
function shops(c,w,h,R,k){
 const m=span(w,103),d=w/m;
 for(let i=0;i<m;i++){
  const x=i*d+4,z=(i+k)%6,b=h-42;
  box(c,x+4,11,d-6,b-2,shade);
  box(c,x,7,d-8,b-2,'#fff4cb',pen,3);
  glass(c,x+5,b-17,d-18,20,span(d-18,14));
  box(c,x-1,4,d-6,b-24,colors[z],pen);
  line(c,glint,2.4,x+2,10,x+2,7,x+d-14,7);
  if(b>70)glass(c,x+9,15,d-26,b-46,4);
  if(d>69&&b>64)fan(c,x+d-22,b-36,10);
  awning(c,x+2,b-7,d-11,colors[z],11);
  if(b>73)storeLogo(c,x+d*.5-4,b-24,z);
  if(z%2===0){
   umbrella(c,x+d*.52,b+27,z,13);
   for(const a of [-1,1])circle(c,x+d*.53+a*17,b+27,5,'#cd8861',pen);
  }else{
   planter(c,x+4,b+14,d-23,z);bench(c,x+d*.5,b+31);
  }
 }
}
function neighbourhood(c,w,h,zone,R,k){
 const bw={A:156,B:117,C:191,D:224,E:177}[zone]||160;
 const bh={A:172,B:126,C:162,D:199,E:173}[zone]||166;
 const n=Math.max(1,Math.floor(w/(bw*.76))),m=Math.max(1,Math.floor(h/(bh*.77)));
 const dx=w/n,dy=h/m;
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const x=dx*i,y=dy*j,t=(k+i+j*3)%13,a=dx-5,b=dy-5;
  const reverse=(j===0&&m>1)||(m===1&&k%4===0);
  place(c,x+3+(reverse?a:0),y+3+(reverse?b:0),reverse?half:0);
  if(zone==='D')industrial(c,a,b,R,t);
  else if(zone==='B'){
   if(t===4&&b>=121&&a>=116)park(c,a,b,R,false);
   else if(t===8&&b>=109)shops(c,a,b,R,k);
   else house(c,a,b,R,(R(5)|0)+t);
  }else if(zone==='C'){
   if(t%4===0)shops(c,a,b,R,t);
   else if(t%4===1)house(c,a,b,R,2*t);
   else bazaar(c,a,b,R,t);
  }else if(zone==='E'){
   if(t%4===0)park(c,a,b,R,true);
   else if(t%4===1)tower(c,a,b,R,t);
   else shops(c,a,b,R,k+i);
  }else{
   if(t===4||t===9)shops(c,a,b,R,t);
   else if(t===6)park(c,a,b,R,true);
   else tower(c,a,b,R,t+1);
  }
  c.restore();
 }
}
function curb(c,w,h,r,zone,R){
 const [base,top,joint]=palettes[zone]||palettes.A;
 box(c,0,0,w,h,base,null,r);
 const rr=Math.max(3,r-5);
 box(c,3,3,w-6,h-6,null,top,rr,5);
 box(c,5,5,w-10,h-10,null,joint,rr,1);
 for(let i=0;i<4;i++){
  place(c,i===1||i===2?w:0,i>=2?h:0,i*half/2);
  const len=i%2?h:w;
  for(let t=r+7;t<len-r;t+=20){
   line(c,joint,1,t,1,t,16);line(c,'#ffffff61',1,t+1,1,t+1,16);
  }
  line(c,joint,1,r,11,len-r,11);
  if(len>123+2*r){
   const x=r+12+R(len-2*r-40);
   box(c,x,1,17,6,'#475965',pen,1,.8);
   for(let z=2;z<17;z+=3)line(c,'#9aaeb1',1,x+z,2,x+z,6);
  }
  c.restore();
 }
}
function edges(c,w,h,r,zone,R,k){
 for(let i=0;i<4;i++){
  place(c,i===1||i===2?w:0,i>=2?h:0,i*half/2);
  const len=i%2?h:w;
  const n=Math.floor((len-r*2)/95);
  for(let j=0;j<n;j++){
   const x=r+(j+.5)*(len-2*r)/n;
   if(zone==='D'){
    for(let k=0;k<4;k++)line(c,j%2?'#b96638':'#f8c454',3,x+k*7-3,12,x+k*7+1,7);
   }else if((i+k+j)%4===0)bench(c,x,10);
   else if((i+k+j)%4===2)planter(c,x-16,5,32,k+j);
   else if(zone!=='C')tree(c,x,14,10+R(3),zone==='B'?3:R(3)|0);
  }
  c.restore();
 }
 box(c,1,1,w-2,h-2,null,pen,Math.max(0,r-1),2.3);
}
export function drawBlock(c,b){
 const {x,y,w,h,zone,kind}=b;
 if(w<4||h<4)return;
 const R=random(b),k=R(24)|0,r=Math.max(0,Math.min(b.radius??14,w*.5,h*.5));
 place(c,x,y);c.lineJoin=c.lineCap='round';
 c.beginPath();c.roundRect(0,0,w,h,r);c.clip();
 curb(c,w,h,r,zone,R);
 const d=Math.min(18,Math.min(w,h)*.15),a=w-2*d,v=h-2*d;
 place(c,d,d);
 c.beginPath();c.roundRect(-2,-2,a+4,v+4,Math.max(1,r-d+2));c.clip();
 if(a<58||v<54){
  box(c,0,0,a,v,'#7cbb79',null,3);
  for(let t=11;t<Math.max(a,v);t+=26)tree(c,a>v?t:a*.5,a>v?v*.5:t,Math.min(12,a*.48,v*.48),k%3);
 }else if(kind==='parking'){
  if(v>a){place(c,a,0,half/2);parking(c,v,a,R);c.restore();}
  else parking(c,a,v,R);
 }else if(kind==='market')bazaar(c,a,v,R,k);
 else if(kind==='yard')yard(c,a,v,R);
 else if(kind==='park')boulevard(c,a,v,R,k%3!==0);
 else if(kind==='station'){
  place(c,a,0,half/2);complex(c,v,a,R,kind);c.restore();
 }else if(['bank','mall','school','factory'].includes(kind))complex(c,a,v,R,kind);
 else neighbourhood(c,a,v,zone,R,k);
 c.restore();
 edges(c,w,h,r,zone,R,k);
 c.restore();
}
