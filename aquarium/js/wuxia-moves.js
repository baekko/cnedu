// Horizontal ranges, heights and velocities are in the 390-unit game world.
// The vertical interval of a melee attack is measured from the attacker's feet.
const move = (id,name,damage,startup,active,recovery,reach,low,high,extra={}) =>
  Object.freeze({id,name,damage,startup,active,recovery,reach,low,high,...extra});
// Release points follow the extended palm, fan or stamping foot in the strike pose.
const shot = (speed,height,radius,originX) => ({speed,height,radius,originX});
export const WUXIA_MOVES = Object.freeze({
  punch:move('punch','주먹',8,.09,.085,.19,55,19,53),
  kick:move('kick','발차기',12,.16,.115,.25,76,14,49),
  wave:move('wave','장풍',15,.28,.10,.41,0,0,0,{projectile:shot(216,34,9,52)}),
  rise:move('rise','비천각',20,.16,.23,.43,57,13,58,{lift:285,stepSpeed:138}),
  break:move('break','파쇄장',26,.36,.14,.74,66,17,62,{guardBreak:true}),
  fanPalm:move('fanPalm','부채 휘두르기',12,.58,.16,.61,81,18,55),
  fanSweep:move('fanSweep','부채바람',14,.72,.16,.68,0,0,0,{projectile:shot(158,10,7,50)}),
  blueDash:move('blueDash','돌진차기',16,.56,.30,.59,58,14,55,{stepSpeed:198}),
  blueWave:move('blueWave','물결장',14,.62,.11,.55,0,0,0,{projectile:shot(178,33,10,46)}),
  ironFist:move('ironFist','쇄철권',21,.79,.17,.66,84,16,62,{brace:true}),
  ironQuake:move('ironQuake','진각',17,.82,.16,.68,0,0,0,{projectile:shot(170,9,8,30)}),
  snowNeedle:move('snowNeedle','빙월장',18,.54,.14,.55,0,0,0,{projectile:shot(211,32,9,46)}),
  snowPalm:move('snowPalm','설풍각',19,.62,.28,.58,65,7,58,{lift:165,stepSpeed:150}),
  dragonClaw:move('dragonClaw','흑룡권',21,.59,.22,.38,71,13,58,{stepSpeed:128,brace:true}),
  dragonWave:move('dragonWave','암영파',18,.65,.14,.43,0,0,0,{projectile:shot(222,37,11,52),brace:true}),
  dragonBreak:move('dragonBreak','쌍룡강림',27,.88,.22,.64,92,0,38,{stepSpeed:104,guardBreak:true,brace:true}),
});
export const WUXIA_HERO_SKILLS = Object.freeze(['punch','kick','wave','rise','break']);

const chapter = (id,name,enemyId,enemyName,enemyHp,teacher,skill,enemyMoves,coords,settings) => {
  const {teacherPoint,enemyPoint,spawn,objects} = coords;
  const spots = [];
  if (teacher) spots.push({id:'teacher',kind:'teacher',label:teacher,x:teacherPoint[0],y:teacherPoint[1]});
  spots.push({id:'enemy',kind:'duelist',label:enemyName,x:enemyPoint[0],y:enemyPoint[1]});
  return {id,name,enemyId,enemyName,enemyHp,teacher,skill,enemyMoves,spots,objects,spawn:{x:spawn[0],y:spawn[1]},...settings};
};
export const WUXIA_CHAPTERS = [
  chapter('inn','홍등객잔','fan','홍연',72,'객잔 주인 연 아줌마','kick',['fanPalm','fanSweep'],
    {spawn:[62,441],teacherPoint:[112,340],enemyPoint:[289,245],objects:[{kind:'table',x:187,y:353,w:44,h:18}]},
    {speed:78,pause:.43,range:67,description:'붉은 부채가 펼쳐지는 객잔'}),
  chapter('dock','청죽나루','blue','비류',85,'뱃사공 담 노인','wave',['blueDash','blueWave'],
    {spawn:[302,442],teacherPoint:[236,349],enemyPoint:[91,316],objects:[{kind:'rock',x:155,y:324,w:32,h:19}]},
    {speed:105,pause:.33,range:62,description:'대숲과 물안개가 만나는 나루'}),
  chapter('canyon','풍뢰협곡','iron','철산',100,'약초꾼 단비','rise',['ironFist','ironQuake'],
    {spawn:[58,437],teacherPoint:[137,346],enemyPoint:[304,297],objects:[{kind:'rock',x:195,y:293,w:36,h:22}]},
    {speed:70,pause:.33,range:70,description:'진각이 메아리치는 협곡'}),
  chapter('snow','설월정','snow','설하',115,'대장장이 무진','break',['snowNeedle','snowPalm'],
    {spawn:[301,441],teacherPoint:[225,351],enemyPoint:[87,301],objects:[{kind:'rock',x:140,y:300,w:30,h:19}]},
    {speed:98,pause:.28,range:75,description:'눈 덮인 정자와 수련 마당'}),
  chapter('throne','흑룡전','boss','흑룡문주 묵천',150,null,null,['dragonClaw','dragonWave','dragonBreak'],
    {spawn:[195,448],enemyPoint:[195,264],objects:[]},
    {speed:105,pause:.23,range:62,description:'흑룡문주가 기다리는 전각'}),
];
