import assert from 'node:assert/strict';
import test from 'node:test';
import {WuxiaGame,WUXIA_CHAPTERS} from '../js/wuxia-core.js';
import {isWuxiaWalkable} from '../js/wuxia-walkmap.js';

// Locations sampled against the rendered 390 × 500 background plates.
const surfaces = {
  inn:    {ground:[[30,278],[186,238],[303,242]], blocked:[[22,235],[234,222],[290,142],[31,463]]},
  dock:   {ground:[[68,293],[208,292],[352,300]], blocked:[[91,253],[238,248],[118,293],[320,293]]},
  canyon: {ground:[[40,284],[195,265],[305,283]], blocked:[[72,236],[193,220],[304,250]]},
  snow:   {ground:[[65,282],[198,271],[347,283]], blocked:[[87,244],[151,247],[196,208],[362,274]]},
  throne: {ground:[[45,262],[195,224],[314,257]], blocked:[[17,242],[88,226],[137,220],[195,194],[373,242]]},
};
// Footpaths include detours around the drawn objects between the two people.
const paths = {
  inn:[[143,320],[238,281]],
  dock:[[212,363],[145,362],[95,347]],
  canyon:[[166,348],[243,340],[287,325]],
  snow:[[191,362],[106,345]],
  throne:[],
};

function walkTo(g,x,y) {
  for(let i=0;i<500;i++){
    const dx=x-g.player.x,dy=y-g.player.y,n=Math.hypot(dx,dy);
    if(n<.55 || g.phase==='prefight')return;
    g.update(Math.min(1/60,n/g.speed),{x:dx/n,y:dy/n});
    assert.ok(isWuxiaWalkable(g.currentChapter.id,g.player.x,g.player.y),'feet left the painted floor');
  }
  assert.fail(g.currentChapter.id+' route blocked before '+[x,y]);
}

for(const [room,c] of WUXIA_CHAPTERS.entries()){
  test(c.name+' keeps feet on its floor and allows both approaches',()=>{
    for(const [x,y] of surfaces[c.id].blocked) assert.equal(isWuxiaWalkable(c.id,x,y),false,'scenery '+[x,y]);
    for(const [x,y] of surfaces[c.id].ground) assert.equal(isWuxiaWalkable(c.id,x,y),true,'floor '+[x,y]);
    const g=new WuxiaGame();
    g.room=room;
    g.step=c.teacher?0:1;
    Object.assign(g.player,c.spawn);
    for(const point of [c.spawn,...c.spots]) assert.equal(g.blocked(point.x,point.y),false,'placement '+[point.x,point.y]);
    if(c.teacher){
      walkTo(g,g.target.x,g.target.y);
      assert.ok(g.nearTarget && g.canAct);
      g.learnedSkills.add(c.skill);g.step=1;
    }
    for(const [x,y] of paths[c.id])walkTo(g,x,y);
    walkTo(g,g.target.x,g.target.y);
    assert.equal(g.phase,'prefight');
    assert.ok(g.nearTarget && isWuxiaWalkable(c.id,g.player.x,g.player.y));
    // Start far from the people so crossing this terrain is the only input.
    g.phase='explore';Object.assign(g.player,{x:30,y:383});
    // Holding up on the original broad field must stop at this painting's edge.
    g.update(2,{y:-1});
    assert.ok(isWuxiaWalkable(c.id,g.player.x,g.player.y));
    assert.equal(g.blocked(g.player.x,g.player.y-3),true);
  });
}

test('the dock edge holds during diagonal input without blocking movement along the planks',()=>{
  const g=new WuxiaGame();
  g.room=1;
  Object.assign(g.player,{x:70,y:288});
  g.update(.18,{x:1,y:-1});
  assert.ok(g.player.x>82);
  assert.ok(g.player.y>=288);
  assert.ok(isWuxiaWalkable('dock',g.player.x,g.player.y));
});
