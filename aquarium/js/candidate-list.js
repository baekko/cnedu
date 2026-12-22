export const candidates={
 bumper:{name:'놀이공원',kdc:600,duration:60,buttons:['돌진','제동'],label:'범퍼카',timer:'남은 시간',item:'충격파',symbol:'bumperPulse',flashes:2,itemTip:'주변 범퍼카를 밀어내요 · 2회 사용 가능',goal:'왕관을 차지하고 달리세요',description:'범퍼카를 몰고 왕관을 빼앗아 오래 지켜요.',rooms:['왕관 쟁탈전'],result:'왕관 쟁탈전을 마쳤어요!'},
 crane:{name:'공사장',kdc:500,duration:Infinity,buttons:['당기기','발사'],label:'철거 장비',timer:'남은 철구',item:'강화',symbol:'craneBoost',flashes:1,itemTip:'다음 철구가 더 크고 강해져요 · 1회 사용 가능',goal:'철구로 별 상자를 깨뜨리세요',description:'철구로 건물을 무너뜨려 별 상자 아홉 개를 깨뜨려요.',rooms:['철거 작전'],result:'별 상자를 모두 깨뜨렸어요!'},
 fishing:{name:'낚시터',kdc:600,duration:Infinity,buttons:['감기','풀기'],label:'낚싯바늘',timer:'남은 기회',item:'황금미끼',symbol:'lure',flashes:1,itemTip:'황금 물고기를 불러요 · 1회 사용 가능',goal:'낚싯줄을 풀어 피라미를 잡으세요',description:'줄을 감고 풀면서 작은 물고기로 큰 물고기를 낚아요.',rooms:['호수 낚시'],result:'낚시 목표를 달성했어요!'},
 ice:{name:'아이스링크',kdc:600,duration:80,buttons:['밀기','버티기'],label:'빙판 대결',timer:'남은 시간',item:'얼음벽',symbol:'iceWall',flashes:2,itemTip:'5초 동안 물에 빠지지 않아요 · 2회 사용 가능',goal:'상대를 빙판 밖으로 밀어내세요',description:'갈라지는 빙판 위에서 펭귄과 북극곰을 밀어내요.',rooms:['빙판 대결'],result:'빙판 대결에서 이겼어요!'},
 mine:{name:'광산',kdc:500,duration:135,buttons:['곡괭이','점프'],label:'채굴 구역',timer:'남은 시간',item:'폭약',symbol:'mineBlast',flashes:3,itemTip:'주변 바위를 부수고 보석을 캐요 · 3회 사용 가능',goal:'땅을 파고 보석을 찾으세요',description:'폐광과 수정 동굴을 지나 용암 지대까지 보석을 캐요.',rooms:['폐광','수정 동굴','용암 지대'],result:'광산에서 보석을 모두 찾았어요!'}
};
export const candidateIds=Object.keys(candidates);
export const candidate=id=>Object.hasOwn(candidates,id);
export function meter(id,g){
 if(id==='crane'||id==='fishing'){
  const n=id==='crane'?g.shotsLeft:g.tries;
  return {value:n+'회',fraction:n/(id==='crane'?6:5),urgent:n<=1};
 }
 const t=Math.ceil(g.remaining);
 return {value:Math.floor(t/60)+':'+String(t%60).padStart(2,'0'),fraction:g.remaining/g.duration,urgent:t<=10};
}
export const canItem=(id,g)=>!!g.flashes&&!g.ended&&(g.canFlash??g.canUse??g.ready??(g.canMove&&!g.boom));
