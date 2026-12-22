import * as bumper from './bumper.js';
import * as crane from './crane.js';
import * as fishing from './fishing.js';
import * as ice from './ice.js';
import * as mine from './mine.js';
import {candidates} from './candidate-list.js';
import {beginScene} from './layout.js';
import {drawExplorer} from './heroes.js?v=155';
import {drawClueCard} from './clue-card-art.js';
export const games={bumper,crane,fishing,ice,mine};
export async function loadCandidates(character){
 const images={characterId:character.id};
 await Promise.all(['walk','idle'].map(async pose=>{
  const name=character.id+'-'+pose+'.webp',img=new Image();
  img.src=new URL('../assets/hero-v153/'+name,import.meta.url).href;await img.decode();images[name]=img;
 }));
 return images;
}
function art(c,imgs,character){
 return {
  hero(x,y,size,dir='down',moving=false,walk=0){
   drawExplorer(c,imgs,character,{x,y,dir,moving,walk,hammerAge:99},size/56);
  },
  head(x,y,size){
   c.drawImage(imgs[character.id+'-idle.webp'],46,5,164,145,x-size*.5,y-size*.44,size,size*.88);
  }
 };
}
class CandidateRenderer{
 constructor(canvas,imgs){this.ctx=canvas.getContext('2d');this.images=imgs;}
 briefing(c,ch,t){
  c.save();c.translate(90,55);c.scale(.83,.83);c.translate(-90,-64);c.lineCap=c.lineJoin='round';this.module.emblem(c,t,art(c,this.images,ch));c.restore();
 }
 drawWaiting(g,ch){this.draw(g,ch)}
 effect(){}
 draw(g,ch){
  const c=this.ctx;
  c.save();beginScene(c);c.translate(0,170);c.beginPath();c.rect(0,0,390,500);c.clip();c.lineCap=c.lineJoin='round';
  c.save();this.module.draw(c,g,art(c,this.images,ch));c.restore();
  for(const e of g.effects){
   if(e.type!=='card'||e.age>.88)continue;
   const f=e.age/.88;
   c.save();c.translate(e.x,e.y);c.globalAlpha=1-f*f;
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,d=(9+50*f)*(.55+(i%2)*.45);
    c.fillStyle=i%2?'#fffac7':'#ffbe59';c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,2.9-2*f,0,Math.PI*2);c.fill();
   }
   drawClueCard(c,0,-42*f,27,35);c.restore();
  }
  if(g.messageLeft>0&&g.message){
   c.save();c.font='bold 14px sans-serif';c.textAlign='center';c.textBaseline='middle';
   const w=Math.min(380,c.measureText(g.message).width+32);
   c.fillStyle='#123047dd';c.beginPath();c.roundRect(195-w/2,450,w,34,16);c.fill();
   c.fillStyle='#fff';c.fillText(g.message,195,467,348);c.restore();
  }
  c.restore();
 }
}
export const candidateFields=Object.fromEntries(Object.entries(games).map(([id,m])=>[id,{
 ...candidates[id],rules:candidates[id],Game:m.Game,Renderer:class extends CandidateRenderer{get module(){return m}}
}]));
