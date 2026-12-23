// Each collision hull is a slightly inset, bevelled copy of the visible car.
// w and h already contain perspective. The support radius of the octagon
// along an axis equals the rectangular radius less its clipped corner.
function hull(v){
 const c=Math.cos(v.angle),s=Math.sin(v.angle);
 const w=v.w*.485,h=v.h*.484,k=Math.min(w*.24,h*.17);
 return {c,s,w,h,k};
}
function extent(h,x,y){
 const u=Math.abs(x*h.c+y*h.s),v=Math.abs(y*h.c-x*h.s);
 return h.w*u+h.h*v-h.k*Math.min(u,v);
}
export function vehicleRadius(v){return extent(hull(v),1,0);}

// Continuous SAT on the 8 face normals of both cars (4 unique per car).
// The narrow-phase also sees an impact that starts and ends between frames.
// Steering and perspective are resampled at least 120 times per second.
export function vehicleContact(a,b,sweep=true){
 const ax=sweep?a.prevX??a.x:a.x,ay=sweep?a.prevY??a.y:a.y;
 const bx=sweep?b.prevX??b.x:b.x,by=sweep?b.prevY??b.y:b.y;
 const x=bx-ax,y=by-ay,dx=b.x-a.x-x,dy=b.y-a.y-y;
 const r=(a.w+a.h+b.w+b.h)*.5;
 if(Math.abs(x)>r+Math.abs(dx)||Math.abs(y)>r+Math.abs(dy))return null;
 const A=hull(a),B=hull(b),u=Math.SQRT1_2;
 let enter=-Infinity,leave=Infinity,depth=Infinity,nx=0,ny=0,ix=0,iy=0,stop=0;
 for(const h of [A,B]){
  const c=h.c,s=h.s;
  for(let i=0;i<4;i++){
   const mx=i===0?c:i===1?-s:i===2?(c-s)*u:(c+s)*u;
   const my=i===0?s:i===1?c:i===2?(c+s)*u:(s-c)*u;
   const radius=extent(A,mx,my)+extent(B,mx,my);
   const start=x*mx+y*my,delta=dx*mx+dy*my;
   const overlap=radius-Math.abs(start+delta);
   if(overlap<depth){
    const sign=start+delta<0?-1:1;
    depth=overlap;nx=sign*mx;ny=sign*my;
   }
   if(Math.abs(delta)<1e-10){
    if(Math.abs(start)>radius)return null;
    continue;
   }
   const side=delta<0?1:-1;
   const t=(side*radius-start)/delta;
   if(t>enter){enter=t;ix=side*mx;iy=side*my;stop=radius-side*(start+delta);}
   leave=Math.min(leave,(-side*radius-start)/delta);
   if(leave<0||enter>1||leave<enter)return null;
  }
 }
 if(enter>=0)return {nx:ix,ny:iy,depth:Math.max(0,stop),time:enter};
 if(depth<0)return null;
 return {nx,ny,depth,time:0};
}
