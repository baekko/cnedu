// The selected explorer follows the invitation on the open page.
export function drawWuxiaBriefing(ctx, image, drawPlayer, time) {
 const beat=time%5.6;
 const approach=Math.min(1,beat/1.3);
 const jump=Math.max(0,Math.min(1,(beat-2.0)/1.15));
 const arc=Math.sin(jump*Math.PI);
 const bookX=130, bookY=78;
 ctx.save();
 ctx.drawImage(image,77,7,99,99);
 if(jump<1){
  const x=20+approach*33+jump*(bookX-53), y=97+(bookY-97)*jump-arc*36;
  drawPlayer(x,y,.70*(1-jump*.87),'right',beat<1.3||jump>0,time);
 }
 for(let n=0;n<4;n++){
  const p=(beat*.65+n/4)%1;
  const x=bookX-8+14*Math.sin(p*4+n), y=bookY-p*31;
  const radius=(1-p)*(beat>2.0&&beat<3.7?3.8:2.1);
  ctx.fillStyle='rgba(212,137,47,'+(1-p)+')';
  ctx.beginPath();ctx.moveTo(x,y-radius);ctx.lineTo(x+radius*.45,y);
  ctx.lineTo(x,y+radius);ctx.lineTo(x-radius*.45,y);ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
