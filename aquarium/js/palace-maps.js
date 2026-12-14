// The two floors share cell coordinates. Only the actor's feet decide which cell
// they occupy; opening a door in one era never moves the player in the other.
const relicNames = [
  ['호패', '청자 꽃병', '옥비녀'],
  ['나전 보석함', '백자 연적', '꽃무늬 부채'],
  ['목판', '왕실 서책', '왕실 인장'],
];

export function initialPalaceState() {
  return {past:false, seed:false, plant:-1, sluice:false, shelf:false};
}

function groundPlan(room, variant, width, height, start) {
  const floor = Array.from({length:height}, (_, y) =>
    Array.from({length:width}, (_, x) =>
      x === 0 || y === 0 || x === width-1 || y === height-1 ? 'wall' : 'floor'));
  return {room, variant, width, height, start, present:floor, past:floor.map(row => [...row]),
    objects:[], relics:[]};
}

function tile(map, x, y, now, then = now) {
  map.present[y][x] = now;
  map.past[y][x] = then;
}

function row(map, y, now, then = now) {
  for (let x=1; x<map.width-1; x++) tile(map, x, y, now, then);
}

function addRelic(map, x, y, past) {
  const index = map.relics.length;
  map.relics.push({type:'relic', index, name:relicNames[map.room][index], x, y, past});
}

// Positions of the gate, collapsed stretch of wall and old bridge are independent.
// The courtyards leave two clear approach cells behind the tall gate roof.
const gatePlans = [
  {gate:8, gap:4, bridge:12, finds:[11,7,4], trees:[[6,11],[10,8],[2,3],[12,1],[14,3]]},
  {gate:6, gap:11, bridge:6, finds:[3,14,12], trees:[[9,11],[8,8],[3,2],[10,3],[15,4]]},
  {gate:10, gap:6, bridge:3, finds:[14,10,8], trees:[[4,12],[13,8],[2,1],[7,4],[11,2]]},
  {gate:7, gap:12, bridge:9, finds:[4,5,14], trees:[[14,12],[7,9],[4,2],[9,2],[13,4]]},
  {gate:9, gap:3, bridge:8, finds:[6,13,3], trees:[[12,12],[6,8],[5,2],[10,4],[14,2]]},
];

function gateMap(variant) {
  const plan = gatePlans[variant];
  const map = groundPlan(0, variant, 17, 19, {x:plan.gate,y:16});
  map.gate = {x:plan.gate,y:14};
  row(map, 14, 'wall');
  tile(map, plan.gate, 14, 'rubble', 'gate');
  row(map, 10, 'wall');
  tile(map, plan.gap, 10, 'floor', 'wall');
  for (const offset of [-1,1]) tile(map, plan.gap+offset, 10, 'rubble', 'wall');
  for (const y of [5,6]) {
    row(map, y, 'water');
    tile(map, plan.bridge, y, 'water', 'bridge');
  }
  for (const side of [-3,3]) tile(map, plan.gate + side, 16, 'tree');
  for (const [x,y] of plan.trees) tile(map, x, y, 'tree');
  addRelic(map, plan.finds[0], 12, true);
  addRelic(map, plan.finds[1], 8, false);
  addRelic(map, plan.finds[2], 2, false);
  return map;
}

// Three separate islands, one movable sapling. A side channel cuts off one
// island's pavilion unless its sluice was shut in the past.
const gardenPlans = [
  {banks:[3,9,15], channel:0, valve:[2,15], finds:[2,10,14], rocks:[4,8,16]},
  {banks:[4,8,14], channel:2, valve:[12,15], finds:[3,7,16], rocks:[2,10,15]},
  {banks:[2,10,16], channel:1, valve:[5,15], finds:[4,9,15], rocks:[3,7,14]},
  {banks:[3,8,16], channel:2, valve:[14,14], finds:[4,10,13], rocks:[2,9,15]},
  {banks:[4,10,14], channel:0, valve:[7,13], finds:[2,8,16], rocks:[5,11,17]},
];

function gardenMap(variant) {
  const plan = gardenPlans[variant];
  const map = groundPlan(1, variant, 19, 19, {x:9,y:16});
  for (let y=8; y<=11; y++) row(map, y, 'water');
  for (let y=1; y<=7; y++) {
    for (const x of [6,12]) tile(map, x, y, 'water');
  }
  for (let x=1+6*plan.channel; x<=5+6*plan.channel; x++) tile(map, x, 5, 'channel', 'water');
  map.objects.push({type:'gardener', name:'정원사', x:8, y:15, past:true});
  const [x,y] = plan.valve;
  map.objects.push({type:'sluice', name:'수문', x,y, past:null});
  map.banks = plan.banks;
  for (const [index,bank] of plan.banks.entries()) {
    map.objects.push({type:'soil', name:'흙자리', x:bank, y:12, index, past:null});
    tile(map, plan.rocks[index], 4, 'rubble');
    tile(map, 1+6*index, 1, 'tree');
    tile(map, 5+6*index, 6, 'tree');
    addRelic(map, plan.finds[index], 2+(index+variant)%2, false);
  }
  for (const [tx,ty] of [[1,13],[17,13],[3,17],[14,17]]) tile(map, tx, ty, 'tree');
  return map;
}

// Upstairs has six reading rooms. Each route snakes through all six; every
// doorway connects exactly two adjacent rooms. The first is a hidden opening,
// the next an intact passage, and so on until the royal seal.
const archivePlans = [
  {shelf:9, lift:3, board:6, landing:[3,10], doors:[[6,9],[12,8],[16,6],[12,4],[6,2]], book:[9,10], seal:[3,3]},
  {shelf:6, lift:15, board:10, landing:[15,2], doors:[[14,6],[12,10],[8,6],[6,4],[3,6]], book:[16,9], seal:[2,10]},
  {shelf:12, lift:7, board:14, landing:[9,9], doors:[[6,8],[4,6],[6,2],[12,4],[15,6]], book:[2,9], seal:[16,10]},
  {shelf:8, lift:4, board:12, landing:[9,3], doors:[[12,2],[14,6],[12,10],[6,8],[2,6]], book:[16,4], seal:[4,2]},
  {shelf:11, lift:14, board:5, landing:[15,9], doors:[[16,6],[12,3],[6,4],[3,6],[6,9]], book:[14,2], seal:[9,10]},
];

function archiveMap(variant) {
  const plan = archivePlans[variant];
  const map = groundPlan(2, variant, 19, 21, {x:plan.shelf,y:18});
  row(map, 16, 'shelves');
  tile(map, plan.shelf, 16, 'shelfDoor', 'wall');
  row(map, 12, 'wall');
  row(map, 6, 'shelves');
  for (const x of [6,12]) {
    for (let y=1; y<12; y++) tile(map, x, y, 'shelves');
  }
  map.doors = plan.doors.map(([x,y], index) => ({x,y,past:index%2===1}));
  for (const door of map.doors) {
    if (door.past) tile(map, door.x, door.y, 'rubble', 'floor');
    else tile(map, door.x, door.y, 'secret', 'shelves');
  }
  for (const x of [1,7,13]) {
    for (const y of [1,7]) tile(map, x, y, 'shelves');
  }
  const [upperX,upperY] = plan.landing;
  map.objects.push(
    {type:'keeper',name:'서고지기',x:plan.shelf-3,y:18,past:true},
    {type:'shelf',name:'움직이는 책장',x:plan.shelf,y:16,past:true},
    {type:'lift',name:'승강기',x:plan.lift,y:14,up:true,past:null},
    {type:'lift',name:'승강기',x:upperX,y:upperY,up:false,past:null},
  );
  addRelic(map, plan.board, 14, false);
  addRelic(map, ...plan.book, false);
  addRelic(map, ...plan.seal, true);
  return map;
}

export function makePalaceMap(roomIndex, variant) {
  return [gateMap,gardenMap,archiveMap][roomIndex](variant);
}

export function terrainAt(map, state, x, y) {
  const tile = (state.past ? map.past : map.present)[y]?.[x] ?? 'wall';
  if (tile === 'shelfDoor') return state.shelf ? 'secret' : 'rubble';
  if (tile === 'channel') return state.sluice ? 'dry' : 'water';
  if (map.room === 1 && !state.past && y >= 8 && y <= 11 && map.banks[state.plant] === x) return 'log';
  return tile;
}

const blocked = new Set(['wall','tree','rubble','water','shelves']);
export function canStand(map, state, x, y) {
  if (blocked.has(terrainAt(map,state,x,y))) return false;
  return !state.past || !map.objects.some(o =>
    (o.type === 'gardener' || o.type === 'keeper') && o.x === x && o.y === y);
}

export function objectsAt(map, state, found = []) {
  const objects = map.relics.filter(o => o.past === state.past && !found[o.index]);
  for (const o of map.objects) {
    if (o.past !== null && o.past !== state.past) continue;
    if (o.type === 'soil' && state.plant === o.index) {
      if (state.past) objects.push({...o, type:'sapling',name:'묘목'});
    } else if (o.type === 'shelf' && state.shelf) {
      objects.push({...o, x:o.x+1});
    } else objects.push(o);
  }
  return objects;
}

export function interactionAt(map, state, x, y, found = []) {
  const visible = objectsAt(map,state,found);
  return visible.find(o => o.x === x && o.y === y)
    ?? visible.find(o => Math.abs(x-o.x)+Math.abs(y-o.y) === 1)
    ?? null;
}

export function interact(map, state, x, y, found = []) {
  const object = interactionAt(map,state,x,y,found);
  if (!object) return null;
  const message = (text, changes) => ({x, y, state:changes ? {...state, ...changes} : state, message:text});
  switch (object.type) {
    case 'relic':
      return {...message(object.name+' 발견!'), relic:object.index};
    case 'gardener':
      if (state.seed) return message('다른 흙자리로 묘목을 옮겨 심을 수 있어요.');
      return message('묘목을 드릴게요. 연못가에 심어 보세요.', {seed:true});
    case 'soil':
      if (!state.past) return message('옛 정원에서는 이곳에 나무를 심었대요.');
      if (!state.seed) return message('먼저 정원사에게 묘목을 받아요.');
      return message(state.plant < 0 ? '묘목을 심었어요.' : '묘목을 옮겨 심었어요.', {plant:object.index});
    case 'sapling':
      return message('다른 흙자리를 조사하면 옮겨 심을 수 있어요.');
    case 'sluice':
      if (state.sluice) return message('수문이 닫혀 있어요.');
      if (!state.past) return message('수문이 녹슬었어요. 과거에는 움직였을 거예요.');
      return message('수문을 닫았어요. 물이 빠지려면 시간이 걸려요.', {sluice:true});
    case 'keeper':
      return message(state.shelf ? '위층에는 무너진 책장 뒤로 비밀 통로가 있어요.' : '저 책장을 밀어 보세요. 뒤에 문이 숨겨져 있어요.', {metKeeper:true});
    case 'shelf':
      return state.shelf ? message('벽에 숨은 문이 보여요.') : message('책장을 밀었어요. 벽에 금이 가 있어요.', {shelf:true});
    case 'lift': {
      if (!state.past) return message('승강기가 낡아서 움직이지 않아요.');
      const target = map.objects.find(o => o.type === 'lift' && o.up !== object.up);
      return {state, x:target.x, y:target.y, message:object.up ? '서고 위층에 도착했어요.' : '서고 아래층에 도착했어요.'};
    }
  }
}

const neighbors = [[0,-1],[1,0],[0,1],[-1,0]];
// Only the lift changes reachability during the same era. All the other
// mechanisms change the *opposite* era's terrain, which requires a switch.
export function canReachRelic(map, state, x, y, found = []) {
  if (!map.relics.some(o => o.past === state.past && !found[o.index])) return false;
  const queue = [[x,y]];
  const seen = new Set();
  for (let i=0; i<queue.length; i++) {
    const [cx,cy] = queue[i];
    const id = cy*map.width+cx;
    if (seen.has(id) || !canStand(map,state,cx,cy)) continue;
    seen.add(id);
    const object = interactionAt(map,state,cx,cy,found);
    if (object?.type === 'relic') return true;
    if (state.past && object?.type === 'lift') {
      const target = interact(map,state,cx,cy,found);
      queue.push([target.x,target.y]);
    }
    for (const [dx,dy] of neighbors) queue.push([cx+dx,cy+dy]);
  }
  return false;
}

export function palaceHint(map, state, found, x, y) {
  if (found.every(Boolean)) return '';
  if (map.room === 0) {
    if (y >= 14 && !state.past) return '정문의 옛 모습을 살펴보세요.';
    if (!found[0]) return '과거의 정문 안에서 호패를 찾아요.';
    if (y > 10) return '담장이 무너진 곳을 찾아요.';
    if (!found[1]) return '현재의 냇가에 청자 꽃병이 있어요.';
    if (y > 6) return '옛 돌다리를 찾아 건너세요.';
    return '현재의 뜰에서 옥비녀를 찾아요.';
  }
  if (map.room === 1) {
    if (!state.seed) return '과거의 정원사에게 말을 걸어요.';
    if (state.plant < 0) return '연못가 흙자리에 묘목을 심어요.';
    if (y < 8 && found[Math.floor(x/6)]) return '연못가로 돌아가세요.';
    if (state.past && !state.sluice) return '연못가의 수문을 살펴보세요.';
    if (found[state.plant]) return '다른 흙자리로 묘목을 옮겨 심어요.';
    if (y < 8 && !state.sluice && map.present[5][x] === 'channel') return '물이 빠져야 지나갈 수 있어요.';
    return state.past ? '묘목이 자란 모습을 확인해요.' : '쓰러진 나무를 건너 유물을 찾아요.';
  }
  if (!state.shelf) return state.metKeeper ? '과거에 움직이는 책장을 찾아요.' : '과거의 서고지기에게 말을 걸어요.';
  if (y > 16) return '책장 뒤에 숨은 문을 찾아요.';
  if (y >= 12) return found[0] ? '승강기를 타고 위층으로 가요.' : '현재의 아래층에서 목판을 찾아요.';
  if (state.past && !found[1]) return '책장 사이의 비밀 통로를 찾아요.';
  return found[1] ? '과거의 가장 안쪽 방에 인장이 있어요.' : '현재의 위층에서 서책을 찾아요.';
}
