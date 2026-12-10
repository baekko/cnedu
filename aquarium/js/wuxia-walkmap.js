// Each outline follows the painted ground in the 390 × 500 exploration scene.
// Coordinates refer to the center between the explorer's feet. The outline is
// inset slightly along ledges, posts, and walls so the shoes stay on the floor.
const ground = {
  inn: [
    [18,259],[48,253],[79,245],[108,237],[130,233],[152,229],[207,229],
    [219,237],[252,237],[262,231],[338,232],[350,241],[372,240],
    [372,447],[359,451],[350,464],[338,472],[61,472],[50,459],
    [36,453],[29,438],[18,429],
  ],
  dock: [
    [18,289],[26,289],[30,298],[54,298],[59,288],[104,288],[110,298],
    [134,298],[138,288],[173,288],[180,291],[187,288],[303,288],
    [308,298],[333,298],[339,288],[364,288],[370,298],[372,298],
    [372,472],[18,472],
  ],
  canyon: [
    [18,273],[51,269],[81,268],[107,265],[146,266],[177,263],[198,262],
    [218,265],[248,265],[281,268],[304,272],[324,270],[347,273],[372,274],
    [372,472],[18,472],
  ],
  snow: [
    [18,279],[45,277],[68,271],[90,271],[117,269],[145,269],[157,272],
    [179,269],[242,269],[270,269],[291,272],[312,270],[338,275],[355,282],
    [372,283],[372,472],[18,472],
  ],
  throne: [
    [18,262],[34,260],[42,250],[88,249],[107,248],[127,247],
    [146,226],[153,220],[244,220],[251,226],[270,247],[291,249],
    [350,249],[362,251],[369,262],[372,262],[372,472],[18,472],
  ],
};

export function isWuxiaWalkable(roomId,x,y){
  const outline=ground[roomId];
  if(!outline||!Number.isFinite(x)||!Number.isFinite(y))return false;
  let inside=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [ax,ay]=outline[j], [bx,by]=outline[i];
    // Treat the boundary as ground; moving along it slides the player.
    if(x>=Math.min(ax,bx)&&x<=Math.max(ax,bx)&&y>=Math.min(ay,by)&&y<=Math.max(ay,by)&&
       Math.abs((x-ax)*(by-ay)-(y-ay)*(bx-ax))<1e-7)return true;
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}
