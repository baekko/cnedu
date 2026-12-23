export const WITHDRAWN_FINALISTS=Object.freeze(['illusion','bumper','crane','fishing','ice','mine']);
export function isWithdrawnFinalist(id){return WITHDRAWN_FINALISTS.includes(id);}
const retiredPlaces=new Set(['science','conservation','garden','market','palace',...WITHDRAWN_FINALISTS]);
export const isRetiredPlace=id=>retiredPlaces.has(id);
const withdrawnResearchPlaces=new Set(['excavation','cartography']);
export const isWithdrawnResearchPlace=id=>withdrawnResearchPlaces.has(id);

// Resume at the last available place when a save points to a retired one.
export function withoutRetiredPlaces(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return data;
 // Keep old final-stage results apart from the playable route. Do not replace
 // the actual relay result with a withdrawn game's clues, timer or hints.
 if(isWithdrawnFinalist(data.stage)||isWithdrawnFinalist(data.unlockedThrough)||WITHDRAWN_FINALISTS.some(id=>Object.hasOwn(data,id))){
  data={...data,unlockedThrough:'relay'};
  if(isWithdrawnFinalist(data.stage)){data.stage='relay';data.phase='briefing';}
  data.relay??={phase:'title',clues:[]};
  const archived={...data.withdrawnResults};
  for(const id of WITHDRAWN_FINALISTS)if(Object.hasOwn(data,id)){
   archived[id]=data[id];
   delete data[id];
  }
  if(Object.keys(archived).length)data.withdrawnResults=archived;
 }
 // Place 31 changed games. Keep the unlock but start the courier with fresh rewards.
 if(data.stage==='palace'||data.unlockedThrough==='palace'||data.palace){
  data={...data};
  if(data.stage==='palace'){data.stage='relay';data.phase='briefing';}
  data.unlockedThrough='relay';
  data.relay??={phase:'title',clues:[]};
  delete data.palace;
 }
 if(data.stage==='market'||data.unlockedThrough==='market'||Object.hasOwn(data,'market')){
  const next={...data};
  delete next.market;
  if(next.stage==='market'){
   next.stage='hospital';
   next.hospital??={phase:'title',clues:[]};
  }
  if(next.unlockedThrough==='market')next.unlockedThrough='hospital';
  data=next;
 }
 // The next step after 데이터센터 is 시청 now. Keep later unlocks and
 // records when an older save has already advanced beyond the removed game.
 if(data.stage==='conservation'||data.unlockedThrough==='conservation'||Object.hasOwn(data,'conservation')){
  const next={...data};
  delete next.conservation;
  if(next.stage==='conservation'){
   next.stage='cityhall';
   next.phase='briefing';
  }
  if(next.unlockedThrough==='conservation')next.unlockedThrough='cityhall';
  data=next;
 }
 if(data.stage==='garden'||data.unlockedThrough==='garden'||Object.hasOwn(data,'garden')){
  const next={...data};
  delete next.garden;
  if(next.stage==='garden'){
   next.stage='observatory';
   next.phase='briefing';
   next.observatory||={phase:'title',clues:[]};
  }
  if(next.unlockedThrough==='garden')next.unlockedThrough='observatory';
  data=next;
 }
 const withdrawnStage=isWithdrawnResearchPlace(data.stage);
 if(withdrawnStage||isWithdrawnResearchPlace(data.unlockedThrough)){
  data={...data,stage:withdrawnStage?'memory':data.stage,unlockedThrough:'memory'};
 }
 const legacyGym=Object.hasOwn(data,'gym')&&data.gym?.edition!=='dodgeball';
 const legacyCinema=Object.hasOwn(data,'cinema')&&data.cinema?.edition!=='moviequiz';
 const retiredStage=isRetiredPlace(data.stage)||(data.stage==='gym'&&legacyGym)||(data.stage==='cinema'&&data.cinema?.edition!=='moviequiz');
 const hasRetiredRecord=[...retiredPlaces].some(id=>Object.hasOwn(data,id));
 const retiredUnlock=isRetiredPlace(data.unlockedThrough)||(data.unlockedThrough==='gym'&&legacyGym)||(data.unlockedThrough==='cinema'&&data.cinema?.edition!=='moviequiz');
 if(!retiredStage&&!hasRetiredRecord&&!retiredUnlock&&!legacyGym&&!legacyCinema)return data;
 const next={...data,unlockedThrough:'cityhall'};
 for(const id of retiredPlaces)delete next[id];
 if(legacyGym)delete next.gym;
 if(legacyCinema)delete next.cinema;
 if(data.gym?.edition==='dodgeball'&&!retiredStage)next.unlockedThrough='gym';
 if(data.cinema?.edition==='moviequiz'&&!retiredStage)next.unlockedThrough='cinema';
 if(retiredStage){
  next.stage='cityhall';next.phase='briefing';
  if(!next.cityhall)next.cityhall={phase:'title',clues:[]};
 }
 return next;
}
