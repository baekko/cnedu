import {candidates,candidateIds,candidate} from './candidate-list.js';
// One ordered catalogue drives entrances, progression, Back and replay choices.
// Add future playable stages here; reached stages stay in replay maps.
export const PLACES=Object.freeze([
 {id:'aquarium',name:'수족관',playable:true,icon:'submarine',description:'작은 잠수함으로 바닷속 단서를 찾아요.'},
 {id:'art',record:'museum',name:'미술관',playable:true,icon:'painting',description:'미술관에서 사라진 색을 되찾아 주세요.'},
 {id:'history',name:'박물관',playable:true,icon:'hourglass',description:'타임머신을 타고 세 시대의 단서를 찾아요.'},
 {id:'exchange',name:'증권거래소',playable:true,icon:'chart',description:'시대의 흐름을 읽고 투자의 단서를 찾아요.'},
 {id:'temple',name:'신전',playable:true,icon:'temple',description:'신들의 시련을 지나 이타카로 돌아가요.'},
 {id:'robot',name:'로봇연구소',playable:true,icon:'robot',description:'부품을 모아 로봇을 고치고 단서를 찾아요.'},
 {id:'space',name:'우주정거장',playable:true,icon:'space',description:'우주를 유영하며 흩어진 관측 기록을 찾아요.'},
 {id:'writer',name:'동화작가의 방',playable:true,icon:'writer',description:'여섯 문학작품 속에서 이야기의 단서를 찾아요.'},
 {id:'language',name:'언어연구소',playable:true,icon:'language',description:'낱말을 완성해 아홉 가지 실험을 깨워요.'},
 {id:'newspaper',name:'신문사',playable:true,icon:'newspaper',description:'사진과 제목을 골라 오늘의 신문을 완성해요.'},
 {id:'dream',name:'꿈연구소',playable:true,icon:'dream',description:'바닥과 천장을 뒤집어 세 가지 꿈을 달려요.'},
 {id:'zoo',name:'동물원',playable:true,icon:'paw',description:'먹이를 던져 아홉 동물의 단서를 모아요.'},
 {id:'literature',name:'문학관',playable:true,icon:'literature',description:'아홉 세계 명작이 살아 움직이는 전시실을 둘러봐요.'},
 {id:'ai',name:'AI상상출력실',playable:true,icon:'ai',description:'특징을 스캔해 AI와 함께 원본처럼 그림을 생성해요.'},
 {id:'dessert',name:'디저트 공방',playable:true,icon:'dessert',description:'세 오븐의 초록불을 보고 디저트 아홉 개를 꺼내요.'},
 {id:'detective',name:'탐정사무소',playable:true,icon:'detective',description:'경비원의 시야를 피해 사라진 원고의 증거를 찾아요.'},
 {id:'monastery',name:'사찰',playable:true,icon:'lantern',description:'바람과 장애물을 지나 아홉 연등을 산사에 걸어요.'},
 {id:'photo',name:'사진관',playable:true,icon:'camera',description:'구도와 초점을 맞춰 특별한 순간 아홉 장을 찍어요.'},
 {id:'observatory',name:'천문대',playable:true,icon:'observatory',description:'망원경을 움직여 밤하늘에 숨은 별자리를 찾아 기록해요.'},
 {id:'datacenter',name:'데이터센터',playable:true,icon:'server',description:'분기 레버를 바꿔 자료를 목적지 서버로 보내요.'},
 {id:'cityhall',name:'시청',playable:true,icon:'cityhall',description:'시장으로서 여섯 안건을 결재하고 지지율에 따라 단서를 모아요.'},
 {id:'gym',name:'체육관',playable:true,icon:'gym',description:'던지는 방향을 보고 공을 피하며 아홉 단서를 모아요.'},
 {id:'cinema',name:'영화관',playable:true,icon:'cinema',description:'픽셀 영화의 제목을 맞히며 아홉 단서를 모아요.'},
 {id:'memory',name:'기억연구소',playable:true,icon:'memory',description:'그림을 기억해 달라진 곳을 찾고 단서를 모아요.'},
 {id:'pursuit',name:'국제수사본부',playable:true,icon:'pursuit',description:'그림 단서를 보고 세계의 도시를 찾아 범인을 추적해요.'},
 {id:'postal',name:'우체국',playable:true,icon:'postal',description:'마을지도를 기억하고 자전거로 편지를 배달해요.'},
 {id:'hospital',name:'동물병원',playable:true,icon:'hospital',description:'동물병원을 둘러보며 강아지, 고양이, 토끼를 세어요.'},
 {id:'math',name:'수학체험관',kdc:415,playable:true,icon:'cubes',description:'쌓기나무 모형을 살펴보며 정육면체가 모두 몇 개인지 세어요.'},
 {id:'airport',name:'공항 분실물 센터',kdc:700,playable:true,icon:'airport',description:'여행객의 말을 읽고 잃어버린 물건을 찾아주세요.'},
 {id:'wuxia',name:'무협책방',kdc:800,playable:true,icon:'wuxia',description:'무협소설 속 마을을 탐험하고 고수와 대련해요.'},
 {id:'relay',name:'조선역참',kdc:900,playable:true,icon:'relay',description:'역참에서 말을 갈아타며 한양까지 달려요.'},
 ...candidateIds.map(id=>({id,name:candidates[id].name,kdc:candidates[id].kdc,playable:true,icon:id,description:candidates[id].description})),
].map(Object.freeze));
export const placeId=id=>id==='museum'?'art':id;
export const placeInfo=id=>PLACES.find(p=>p.id===placeId(id))||PLACES[0];
export const previousPlaces=id=>PLACES.slice(0,Math.max(0,PLACES.findIndex(p=>p.id===placeId(id)))).filter(p=>p.playable);
export const nextPlace=id=>PLACES[PLACES.findIndex(p=>p.id===placeId(id))+1]?.id||null;
// Replaying a lower stage never lowers this high-water mark. Existing saves
// predate unlockedThrough, so recover visits from their per-stage records too.
export function unlockedPlace(journey={}){
 const index=id=>PLACES.findIndex(p=>p.id===placeId(id));
 let last=Math.max(0,index(journey.stage),index(journey.unlockedThrough));
 PLACES.forEach((p,i)=>{const record=journey[p.record||p.id];if(record&&['title','briefing','result'].includes(record.phase))last=Math.max(last,i);});
 return PLACES.slice(0,last+1).filter(p=>p.playable).at(-1).id;
}
export const replayPlaces=journey=>PLACES.slice(0,PLACES.findIndex(p=>p.id===unlockedPlace(journey))+1).filter(p=>p.playable);
const shapes={
 bumper:'<path d="M11 37L20 16 29 37M7 37H33" stroke="#9c3c47"/><circle fill="#faedbd" cx="20" cy="16" r="12"/><path d="M8 16h24M20 4v24M11 7l18 18M11 25 29 7"/><circle cx="20" cy="16" r="4" fill="#ffa527"/><g fill="#f56c77"><circle cx="8" cy="16" r="4"/><circle cx="32" cy="16" r="4"/><circle cx="20" cy="4" r="3"/><circle cx="20" cy="28" r="4"/></g>',
 crane:'<path d="M30 8v13M5 31L9 7H15L19 31Z M4 8l8-5 25 5v4H4Z" fill="#ffb531"/><rect x="3" y="29" width="19" height="7" rx="2" fill="#df7a30"/><circle cx="30" cy="26" r="7" fill="#859ab9"/><path d="M26 25l3-3" stroke="#fff"/>',
 fishing:'<path d="M4 32Q10 -4 31 8V18" stroke="#733f43"/><path d="M4 32L10 18" stroke="#f5814b" stroke-width="5"/><path fill="#38c3e3" d="M14 25C20 19 31 16 38 25C31 35 18 34 14 29L7 35V19Z"/><path d="M28 20Q22 28 29 32M33 25h.1"/><path d="M3 37q8-4 16 0t16 0" stroke="#439bd3"/>',
 ice:'<path d="M6 35H31Q39 35 38 30M11 29V35M28 28V35"/><path fill="#a5daff" d="M6 28L4 6H19Q18 19 30 20Q37 20 36 28Z"/><path fill="#fcfcff" d="M4 4H20V10H4Z"/><path d="M14 14h7M16 18h7M19 22h7" stroke="#6763b3"/>',
 mine:'<path fill="#68e6d7" d="M5 19L10 9 16 12 21 3 27 7 26 17 32 9 38 17 25 25Z"/><path fill="#a07aca" d="M3 17H37L32 29H9Z"/><path d="M13 20v6m7-6v6m7-6v6"/><circle cx="12" cy="33" r="4" fill="#71839c"/><circle cx="28" cy="33" r="4" fill="#71839c"/>',
 submarine:'<circle fill="#20b9e1" cx="20" cy="20" r="12"/><circle fill="#fff0a4" cx="20" cy="20" r="7"/><path d="M8 17H3v7h5M17 8V4h7v4M30 16h6v9h-6"/>',
 painting:'<rect fill="#ffeab3" x="5" y="7" width="30" height="26" rx="2"/><path fill="#40c080" d="M9 27l8-10 7 7 5-6 3 9ZM9 11h22"/><circle fill="#ffb94e" cx="27" cy="14" r="2"/>',
 hourglass:'<g stroke="none" fill="#eeb245"><path d="M12 6h16v6l-8 8 8 8v6H12v-6l8-8-8-8Z" fill="#fffaf0"/><path d="M13 13h14l-7 7Zm0 16 7-7 7 7Z"/></g><path d="M8 5h24M8 35h24M12 5v7l16 16v7M28 5v7L12 28v7M12 12h16M12 30h16"/>',
 chart:'<path fill="#3cc788" d="M5 31h30M7 27V17h6v10M17 27V12h6v15M27 27V6h6v21M5 12l10-6 8 1 10-4"/>',
 temple:'<g stroke="none" fill="#f5cf85"><path d="M9 15h22v15H9Z" fill="#fff4db"/><path d="M10 15h3v15h-3Zm9 0h3v15h-3Zm9 0h3v15h-3Z" fill="#f5cf85"/></g><path fill="#f5cf85" d="m4 12 16-8 16 8ZM5 35h30M8 30h24M11 15v15M20 15v15M29 15v15"/>',
 robot:'<rect fill="#64baf9" x="6" y="12" width="28" height="22" rx="5"/><path d="M20 12V5M14 27h12"/><circle fill="#ffd254" cx="14" cy="20" r="2"/><circle fill="#ffd254" cx="26" cy="20" r="2"/>',
 space:'<circle fill="#e8eaf7" cx="20" cy="20" r="8"/><path fill="#498de7" d="M12 14 3 10v20l9-4M28 14l9-4v20l-9-4M20 12V5M20 28v7"/>',
 writer:'<g stroke="none" fill="#4777bc"><path d="M9 20h22v13H9ZM13 15h12v5H13Z"/><path d="M26 5c7-3 9 3 5 7l-12 9 4-12Z" fill="#eea348"/></g><path d="M5 33h30M9 33V20h22v13M13 20v-5h12v5M26 5c7-3 9 3 5 7l-12 9 4-12Z"/>',
 language:'<g stroke="none" fill="#36c5b6"><rect x="24" y="4" width="12" height="24" rx="2" fill="#ffce62"/></g><rect fill="#36c5b6" x="4" y="8" width="22" height="25" rx="3"/><path d="M9 15h9v11M23 4h13v24h-7M13 15v6l-4 5M29 10v10M28 15h6"/>',
 newspaper:'<path fill="#fffdf5" d="M7 5h24v29H9a4 4 0 0 1-4-4V13h5v17M31 13h5v17a4 4 0 0 1-4 4M14 11h12M14 23h12M14 28h12"/><rect fill="#48b7df" x="14" y="15" width="12" height="5"/><path d="M14 11h12" stroke="#ec625d"/>',
 dream:'<path fill="#ffd752" d="M29 5A15 15 0 1 0 35 28 14 14 0 0 1 29 5Z"/><path fill="#ba8bec" d="m11 6 1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM32 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
 paw:'<path fill="#bb763e" d="M12 26c2-3 4-8 8-8s6 5 8 8c2 4 0 8-4 7l-4-1-4 1c-4 1-6-3-4-7Z"/><ellipse fill="#da9460" cx="8" cy="17" rx="3" ry="4" transform="rotate(-25 8 17)"/><ellipse fill="#da9460" cx="15" cy="10" rx="3" ry="4" transform="rotate(-12 15 10)"/><ellipse fill="#da9460" cx="25" cy="10" rx="3" ry="4" transform="rotate(12 25 10)"/><ellipse fill="#da9460" cx="32" cy="17" rx="3" ry="4" transform="rotate(25 32 17)"/>',
 literature:'<g stroke="none" fill="#ffe9a3"><path d="M5 12v22l15 3 15-3V12Z" fill="#ed7b65"/></g><path fill="#ffe9a3" d="M20 11C13 7 7 8 4 10v23c5-2 10-2 16 2 6-4 11-4 16-2V10c-3-2-9-3-16 1Zm0 0v24M9 16h6M9 22h6M25 16h6M25 22h6"/>',
 ai:'<g stroke="none" fill="#54c8ec"><path d="m5 23 6-14 12-5 12 12-4 16-14 4Z"/><path d="M23 4l12 12-18 20Z" fill="#bf92f4"/></g><path d="m5 23 6-14 12-5 12 12-4 16-14 4-12-13 18-19m-12 5 20 23M5 23l30-7"/><circle fill="#54c8ec" cx="11" cy="9" r="3"/><circle fill="#54c8ec" cx="23" cy="4" r="3"/><circle fill="#54c8ec" cx="31" cy="32" r="3"/><circle fill="#bf92f4" cx="17" cy="22" r="4"/>',
 dessert:'<g stroke="none" fill="#8fbce7"><path d="M11 19h18v10H11Z"/></g><path fill="#8fbce7" d="M5 13h30v22H5ZM4 8h32v5H4ZM10 19h20v10H10Z"/><path d="M12 22h16M12 26h16"/><path d="M11 4v3M20 3v4M29 4v3" stroke="#f38350"/>',
 detective:'<circle fill="#78def0" cx="17" cy="17" r="10"/><path d="M12 16h10M12 20h6"/><path d="m25 25 11 11" stroke-width="4.5"/><path d="m27 27 8 8" stroke="#e6a84d" stroke-width="2.4"/>',
 lantern:'<path fill="#f47c70" d="M20 4v5M13 9h14M11 13c-8 7-5 17 9 21 14-4 17-14 9-21-3 1-6 3-9 9-3-6-6-8-9-9Z"/><path fill="#ffd374" d="M20 34v3M10 19c1 7 4 11 10 15 6-4 9-8 10-15M20 22v12"/>',
 camera:'<rect fill="#ee7e84" x="4" y="11" width="32" height="23" rx="4"/><path d="M10 11V8h6l2 3m11 5h2"/><circle fill="#75c5fa" cx="20" cy="23" r="7"/>',
 observatory:'<path fill="#7699f5" d="m5 22 25-12 4 8L9 30Zm21-10 4 8M17 26v10m0-9 9 9m-9-9-9 9M32 4v4m-2-2h4"/><path d="M32 4v4m-2-2h4" stroke="#ffd267"/>',
 server:'<rect fill="#75b4de" x="8" y="4" width="24" height="32" rx="3"/><path d="M8 14h24M8 25h24M13 9h9M13 20h9M13 31h9"/><circle fill="#fbce63" cx="27" cy="9" r="1"/><circle fill="#fbce63" cx="27" cy="20" r="1"/><circle fill="#fbce63" cx="27" cy="31" r="1"/>',
 cityhall:'<g stroke="none" fill="#ee9172"><path d="M10 15h20v19H10Z"/></g><path fill="#ee9172" d="m8 15 12-8 12 8ZM10 15v19m20-19v19M7 35h26M20 7V3h8M14 20h3m6 0h3m-12 5h3m6 0h3m-9 9v-5h6v5"/>',
 gym:'<circle fill="#f79b4f" cx="20" cy="20" r="16"/><path d="M5 16c10-5 20-3 30 7M11 7c-1 12 7 22 20 24M28 6c-7 6-9 17-6 30"/>',
 cinema:'<rect fill="#8888e2" x="5" y="14" width="24" height="18" rx="3"/><circle fill="#e1ccff" cx="11" cy="9" r="5"/><circle fill="#e1ccff" cx="24" cy="9" r="5"/><path fill="#8888e2" d="m29 20 8-4v15l-8-4M14 32v5m-6 0h14"/>',
 memory:'<rect fill="#8dd7b1" x="5" y="6" width="27" height="26" rx="3"/><path d="m10 25 6-7 5 5m-11-12h13"/><circle fill="#ffd369" cx="27" cy="26" r="6"/><path d="m31 31 5 5"/>',
 pursuit:'<circle fill="#58caee" cx="18" cy="21" r="13"/><path d="M6 17h24M6 25h24M18 8c-8 5-8 21 0 26 8-5 8-21 0-26M29 11l6-7m0 0v7m0-7h-7"/><path d="M29 11l6-7m0 0v7m0-7h-7" stroke="#ffd96c"/>',
 postal:'<rect fill="#fff1bf" x="4" y="9" width="32" height="22" rx="3"/><path d="m5 11 15 11 15-11M5 29l10-9m20 9-10-9"/><circle cx="20" cy="22" r="2.1" fill="#eb736c" stroke="none"/>',
 hospital:'<g stroke="none" fill="#fffefa"><path d="M8 14V5h20v9h3v18H5V14Z"/></g><path d="M8 17V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12M8 14H5v18h26V14h-3M15 32v-8h6v8"/><path d="M14 10h8m-4-4v8" stroke="#dc5e60"/>',
 cubes:'<path fill="#eab16d" d="m6 17 8-4 8 4v10l-8 4-8-4Zm0 0 8 4 8-4m-8 4v10m8-14 8-4 7 4v10l-7 4-8-4m0-10 8 4 7-4m-7 4v10M14 13V7l8-4 8 4v6m-16-6 8 4 8-4m-8 4v6"/>',
 relay:'<path fill="#75473c" d="M22 8Q6 8 5 21l5-2-6 11 9-1 7-10Z"/><path fill="#df8a50" d="M8 36q0-17 11-25l-2-8q6 0 8 8 5 1 6 6l6 8q1 4-3 6t-7-1l-6-5q-2 5 2 11Z"/><path fill="#ffe1b9" d="M29 30q-4-7 5-9l3 4q1 4-3 6t-5-1Z"/><path stroke="#247fa5" stroke-width="2.7" d="M15 15 28 30M26 27l7-7"/><circle cx="26" cy="16.5" r="1.6" fill="#243948" stroke="none"/><path d="M34 25.4v.2"/><circle cx="23" cy="24" r="2.3" fill="#ffe0a7" stroke="#874e35" stroke-width="1.3"/>',
 wuxia:'<path fill="#814570" d="M6 8 27 4l7 4v25l-22 4-6-4Z"/><path fill="#faf0d7" d="M7 8 27 4l6 3-21 4Z"/><path d="M12 11v26M15 17l6-1m-6 5 6-1"/><path fill="#fa766c" d="m23 9 4-.8v13l-2.2-1.3L23 23Z"/>',
 airport:'<rect fill="#ac83e4" x="5" y="12" width="30" height="21" rx="4"/><path d="M15 12V9a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3M11 13v19m17-4v4M11 33v2m17-2v2m-9-19 5-2 5 8-5 3Z"/><path d="M19 16l5-2 5 8-5 3Z" fill="#ffab63"/>',
};
export const placeIcon=id=>`<svg viewBox="0 0 40 40" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="20" fill="#e3f4ed"/><g transform="translate(3.6 3.6) scale(.82)" stroke="#213e4c" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${shapes[placeInfo(id).icon]}</g></svg>`;
