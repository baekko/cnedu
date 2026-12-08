// Airport visitors are authored individuals. Country and spoken language belong to the
// character record; neither is inferred from color, clothing, name or accessory.
const SKINS = [
  ['#593c37','#84533d','#b97850'], ['#784c39','#a76748','#c98a61'],
  ['#965d44','#c2835b','#dfa078'], ['#bd805c','#dfa578','#f0ba8f'],
  ['#d09973','#edb989','#ffcea5'], ['#dfa789','#f7c6a3','#ffdec1'],
  ['#e6b299','#f8cdb4','#ffe2c8'],
];
const HAIR = {
  black:['#252737','#414052'], espresso:['#352a34','#5d4546'],
  ink:['#282733','#434151'], chestnut:['#644037','#986149'],
  copper:['#9b563b','#c67c52'], ash:['#78695f','#ad9b8a'],
  gold:['#bb8955','#e3bd80'], gray:['#918c92','#c6bec0'],
};

// Main garment, lighter panel, trousers and contrasting trim/shoes.
const CLOTH = {
  sea:['#427984','#9bc4c0','#34465f','#efd8a7'],
  rust:['#ad634b','#e19a77','#3f5063','#f1d6a7'],
  moss:['#658664','#adbd88','#454657','#edd4a6'],
  berry:['#885775','#c18aa1','#494863','#e7cbc5'],
  navy:['#455b7a','#8ba6bc','#594c57','#e9d8bb'],
  plum:['#775e87','#b69bc6','#49465a','#e4cba4'],
  ochre:['#c18a4d','#eac38a','#4a5463','#eee2bd'],
  lilac:['#8c80ac','#c0b3d4','#525569','#f3ded1'],
  pine:['#487360','#91b797','#4b4d53','#efc777'],
  coral:['#bf6a68','#e8a49b','#4e566d','#f6e2be'],
  denim:['#547ba4','#9ab8cf','#465262','#edd1a1'],
  mint:['#72a79b','#b5d2b6','#4d5865','#f4d8b4'],
};

// Each row specifies a head silhouette, a garment silhouette and optional styling.
const roster = [
  ['en','maya','마야','미국','F',1,'espresso','puffs','overalls','mint','stud'],
  ['en','noah','노아','캐나다','M',5,'copper','quiff','coat','navy','glasses'],
  ['en','amelia','아멜리아','뉴질랜드','F',3,'chestnut','braid','sweater','ochre',''],
  ['en','oliver','올리버','영국','M',0,'black','crop','hoodie','sea',''],
  ['es','lucia','루시아','멕시코','F',3,'espresso','waves','cardigan','coral',''],
  ['es','mateo','마테오','아르헨티나','M',5,'chestnut','side','shirt','pine',''],
  ['es','valeria','발레리아','콜롬비아','F',1,'black','curls','coat','ochre','hoops'],
  ['es','hugo','우고','스페인','M',4,'espresso','buzz','sweater','berry','beard'],
  ['fr','ines','이네스','프랑스','F',3,'chestnut','bun','jacket','denim','glasses'],
  ['fr','idrissa','이드리사','세네갈','M',0,'black','twists','shirt','sea',''],
  ['fr','chloe','클로에','캐나다','F',6,'gold','bob','hoodie','plum',''],
  ['fr','louis','루이','벨기에','M',5,'gray','side','cardigan','moss','glasses'],
  ['de','greta','그레타','독일','F',6,'gray','waves','coat','berry','glasses'],
  ['de','felix','펠릭스','오스트리아','M',4,'chestnut','quiff','overalls','ochre',''],
  ['de','lena','레나','스위스','F',2,'ink','ponytail','sweater','navy','stud'],
  ['de','ben','벤','독일','M',6,'gold','part','jacket','rust',''],
  ['zh','mei','메이','중국','F',4,'ink','bob','coat','pine',''],
  ['zh','hao','하오','중국','M',3,'black','part','jacket','lilac','glasses'],
  ['zh','xinyi','신이','싱가포르','F',5,'espresso','bun','overalls','sea',''],
  ['ja','yui','유이','일본','F',5,'black','ponytail','cardigan','mint',''],
  ['ja','haruto','하루토','일본','M',4,'espresso','side','hoodie','rust',''],
  ['ja','ken','켄','일본','M',4,'gray','crop','coat','denim','glasses'],
  ['th','mali','말리','태국','F',3,'ink','braid','dress','moss','stud'],
  ['th','arun','아룬','태국','M',2,'espresso','quiff','shirt','ochre',''],
  ['th','phichaya','피차야','태국','F',4,'chestnut','pixie','jacket','plum',''],
  ['vi','linh','린','베트남','F',4,'black','bob','sweater','coral','glasses'],
  ['vi','minh','민','베트남','M',3,'black','part','cardigan','mint',''],
  ['vi','quan','꾸언','베트남','M',2,'espresso','crop','hoodie','berry',''],
  ['id','ayu','아유','인도네시아','F',3,'espresso','hijab','coat','lilac',''],
  ['id','rina','리나','인도네시아','F',2,'black','waves','overalls','rust','hoops'],
  ['id','bayu','바유','인도네시아','M',3,'ink','side','jacket','moss',''],
  ['sw','amina','아미나','케냐','F',0,'black','braids','cardigan','denim','stud'],
  ['sw','bakari','바카리','탄자니아','M',1,'espresso','curls','hoodie','coral',''],
  ['sw','juma','주마','케냐','M',0,'gray','buzz','jacket','ochre','glasses'],
  ['ar','salma','살마','이집트','F',3,'black','hijab','dress','sea',''],
  ['ar','karim','카림','레바논','M',3,'espresso','curls','sweater','mint','beard'],
  ['ar','nour','누르','모로코','F',2,'espresso','bun','cardigan','ochre','stud'],
  ['hi','asha','아샤','인도','F',2,'black','braid','dress','berry','hoops'],
  ['hi','arnav','아르나브','인도','M',3,'ink','part','coat','pine',''],
  ['hi','kabir','카비르','인도','M',1,'espresso','quiff','shirt','lilac','glasses'],
];

export const AIRPORT_GUESTS = Object.freeze(roster.map(
  ([lang,key,name,country,gender,skin,hair,style,garment,palette,accessory]) =>
    Object.freeze({id:lang+'-'+key,name,country,lang,gender,skin,hair,style,garment,palette,accessory})
));

const INK='#25283b';
const path=(commands,fill,stroke=INK,width=2.4)=>
  '<path d="'+commands+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const line=(commands,color=INK,width=2)=>path(commands,'none',color,width);
const oval=(x,y,rx,ry,color,outline='none',width=2)=>
  '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+color+'" stroke="'+outline+'" stroke-width="'+width+'"/>';

const bangs = {
  side:'M39 75 Q31 55 45 35 Q57 19 84 19 Q101 17 116 31 Q130 42 126 58 L121 73 Q116 70 113 56 Q108 59 100 64 Q105 55 102 50 Q95 61 81 65 Q88 56 86 51 Q73 65 62 68 L66 59 Q57 67 52 70 L49 81 Q43 80 42 72Z',
  quiff:'M39 77 Q30 58 40 43 L35 46 Q35 30 54 26 Q52 21 56 17 Q62 22 69 23 Q78 11 97 14 L92 20 Q106 14 115 17 Q110 21 109 25 Q124 29 128 45 Q130 65 120 74 L114 55 Q105 63 92 65 L97 55 Q84 64 69 67 Q74 62 74 58 Q63 67 53 69 L48 81 Q43 80 43 72Z',
  part:'M38 77 Q30 64 36 46 Q41 25 66 22 Q80 16 92 22 Q110 18 122 34 Q135 50 124 71 L119 76 L115 58 Q104 52 93 41 Q94 54 105 62 Q88 59 80 49 Q71 62 56 67 L62 58 Q51 65 49 80 Q43 82 42 72Z',
  bob:'M36 82 Q29 60 36 41 Q45 17 79 18 Q112 14 125 37 Q136 58 126 81 L121 93 Q117 86 116 66 Q111 62 108 53 L107 63 L99 64 L97 56 L95 64 Q81 68 70 66 L71 56 L67 64 L57 65 L57 60 Q49 73 47 87 Q39 86 39 78Z',
  pixie:'M37 76 Q29 57 36 44 Q37 30 50 28 L44 26 Q61 19 73 21 Q89 13 107 19 L102 23 Q126 29 126 48 L130 45 Q131 61 119 74 L114 57 Q106 61 92 63 Q97 56 95 54 Q79 62 64 65 L68 58 Q55 61 50 76 L46 82Z',
  crop:'M38 77 Q30 57 38 39 Q41 30 52 30 Q57 19 70 23 Q78 16 88 22 Q100 16 111 25 Q127 28 127 45 Q131 58 120 75 L115 57 Q108 58 102 53 Q97 59 88 56 Q78 61 70 57 Q61 64 54 61 L49 79 Q45 81 42 72Z',
  buzz:'M39 77 Q30 56 40 38 Q55 17 83 19 Q111 18 123 36 Q133 54 120 75 L116 64 Q117 52 112 47 Q104 45 98 50 Q71 45 52 54 Q48 59 49 71 L47 80Z',
  waves:'M36 80 Q26 60 37 38 Q45 20 67 21 Q83 10 104 21 Q121 24 126 39 Q138 60 128 77 L121 83 Q117 71 115 59 Q100 58 91 45 Q84 58 71 60 Q75 56 76 51 Q62 65 52 68 L48 83Z',
  ponytail:'M38 79 Q29 58 37 41 Q47 20 72 22 Q95 14 114 27 Q131 40 125 65 L120 76 L114 54 Q104 53 95 43 Q88 59 71 65 L74 57 Q62 69 53 69 L48 81Z',
  bun:'M37 75 Q28 53 40 34 Q49 20 73 22 Q98 12 116 29 Q132 42 125 66 L120 76 L114 57 Q100 50 90 42 Q77 60 54 67 L48 80Z',
  braid:'M37 76 Q29 59 36 41 Q44 22 69 21 Q91 13 110 25 Q130 34 126 61 L120 77 L115 62 Q102 58 94 46 Q81 61 64 64 L70 55 Q59 64 52 68 L48 80Z',
};
function drawHair(guest) {
  const [base,light]=HAIR[guest.hair];
  const [cloth,scarf]=CLOTH[guest.palette];
  const style=guest.style;
  let back='',front='';
  if(style==='hijab'){
    back=path('M35 66 Q33 29 61 19 Q106 6 124 39 Q134 63 126 88 Q130 111 140 129 Q128 143 102 141 L71 139 Q51 145 25 128 Q36 106 33 90Z',cloth);
    front=path('M35 88 Q21 53 41 30 Q63 7 93 16 Q117 18 128 47 Q139 74 123 98 Q114 111 100 117 Q78 128 57 113 Q45 107 35 88Z M49 62 Q46 81 54 94 Q65 108 85 109 Q103 108 113 96 Q122 83 116 63 Q114 53 104 44 Q84 55 63 54 Q53 53 49 62Z',cloth).replace('<path ','<path fill-rule="evenodd" ')+
      line('M38 55 Q43 21 80 21 M88 114 Q112 110 123 95 M50 112 Q65 128 84 131',scarf,2.5);
    return {back,front};
  }
  if(style==='waves'||style==='bob'){
    back=path(style==='bob'?'M40 54 Q24 85 33 111 Q42 111 52 105 Q61 112 70 106 L100 108 Q117 114 130 103 Q123 80 126 60Z':'M41 47 Q29 65 31 82 Q34 94 28 103 Q22 116 35 121 Q46 127 51 121 Q61 132 75 118 L103 120 Q119 129 131 119 Q139 110 130 99 Q136 84 127 69 L123 46Z',base);
  }
  if(style==='bun'){
    back=path('M47 39 Q32 36 35 24 Q33 10 49 8 Q63 4 70 15 Q81 24 67 36Z',base)+line('M44 25 Q44 15 55 13',light,2);
  }
  if(style==='ponytail'){
    back=path('M55 39 Q45 24 30 34 Q17 45 22 68 Q26 90 12 97 Q35 109 45 91 Q55 78 49 61 L61 47Z',base)+line('M24 77 Q35 73 32 53',light,2)+path('M47 38 Q49 31 57 34 L58 46 L49 48Z',scarf,INK,1.7);
  }
  if(style==='braid'||style==='braids'){
    function plait(x){return path('M'+x+' 78 q-9 6 -5 17 q-7 8 -2 16 q-7 8 -1 16 q-5 8 1 12 l8 -1 q5 -8 0 -14 q7 -9 1 -16 q7 -8 2 -17 q5 -10 -4 -13Z',base)+line('M'+(x-5)+' 97 l8 6 m-9 9 l8 6 m-9 10 l7 5',light,1.6)+path('M'+(x-7)+' 136 l11 -1 l0 4 l-11 1Z',scarf,INK,1.5);}
    back=plait(39)+(style==='braids'?plait(126):'');
  }
  if(['curls','puffs','twists','braids'].includes(style)){
    if(style==='puffs'){
      back=path('M48 37 Q42 25 32 29 Q24 21 16 30 Q7 30 8 42 Q0 52 9 60 Q7 70 19 71 Q26 80 36 71 Q47 72 48 61Z M112 33 Q118 19 128 26 Q139 20 145 32 Q155 35 151 45 Q159 55 149 64 Q147 74 136 71 Q126 78 117 66Z',base)+line('M13 47 Q9 38 18 35 M132 32 Q141 29 143 38',light,2);
    }
    front=path('M37 77 Q28 74 31 64 Q24 54 32 48 Q28 35 40 31 Q42 19 54 22 Q60 13 71 18 Q82 10 92 17 Q106 11 114 22 Q128 21 129 34 Q140 40 134 51 Q139 62 128 69 L119 77 L115 57 Q106 60 100 53 Q92 62 82 56 Q73 65 65 59 Q59 66 53 63 L48 79 Q43 83 41 74Z',base)+line('M39 50 Q34 41 44 38 M53 29 Q60 22 67 28 M77 26 Q86 18 94 25 M103 33 Q113 27 118 36 M52 51 Q57 43 65 46',light,2);
    if(style==='twists'||style==='braids'){
      for(const [i,x] of [47,57,68,78,89,100,111].entries()){
        const length=[19,17,18,15,14,16,14][i];
        front+=path('M'+x+' 40 q-4 4 -2 11 l-2 '+(length-11)+' q1 5 6 2 l4 -'+length+' q1 -6 -6 -5Z',base,INK,1.5)+line('M'+(x+1)+' 45 l-1 7',light,1.3);
      }
    }
  }else{
    front=path(bangs[style],base);
    if(style==='buzz') front+=line('M52 41 l2 -3 m7 1 2 -3 m6 -2 2 -2 m26 4 3 2',light,1.7);
    else front+=line('M44 48 Q46 36 58 31 M66 29 Q76 24 87 25 M108 34 Q116 38 119 46',light,2.2);
  }
  return {back,front};
}
function face(guest,pose){
  const [shade,skin,light]=SKINS[guest.skin];
  const [hair]=HAIR[guest.hair];
  let art=oval(43,82,9,12,skin,INK,2.5)+oval(120,81,7,10,skin,INK,2.2)+
    path('M42 62 Q44 35 78 33 Q115 28 122 60 Q126 74 120 91 Q113 106 99 112 Q86 120 69 112 Q56 110 49 99 Q41 93 42 82Z',skin)+
    path('M51 91 Q59 107 79 110 Q103 118 117 94 Q110 112 92 115 Q70 119 53 102Z',shade,'none')+
    line('M39 82 q3 -4 7 2',shade,2)+line('M77 70 Q70 65 61 71 M99 68 Q106 63 113 69',hair,2.8);
  function eye(x,y){
    return oval(x,y,7.3,9.8,'#fff8e9',INK,1.3)+oval(x+1,y-1,5.7,8.5,'#2c2e43')+
      oval(x+2,y+4,3.3,3.1,'#4b4e68')+oval(x+2,y-4.8,2.15,2.45,'#fffdf1')+
      line('M'+(x-7)+' '+(y-3)+' Q'+(x-6)+' '+(y-12)+' '+(x+3)+' '+(y-10),INK,2.3);
  }
  const eyes=eye(69,82)+eye(105,80);
  const blink=pose==='idle'?'<animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .09;1 1;1 1" keyTimes="0;.67;.69;.72;1" dur="4.3s" repeatCount="indefinite"/>':'';
  art+='<g transform="translate(0 81)"><g>'+blink+'<g transform="translate(0 -81)">'+eyes+'</g></g></g>'+
    oval(58,94,6.8,3.5,shade)+oval(113,91.8,4.7,2.8,shade)+
    line('M90 87 q3 2 0 3',shade,1.8);
  if(guest.accessory==='beard'){
    art+=path('M51 92 Q58 100 68 103 Q74 102 82 100 Q90 97 98 101 Q110 97 118 88 Q116 106 102 112 Q87 122 69 113 Q55 108 51 92Z',hair,'none');
  }
  if(pose==='handoff')
    art+=path('M80 99 Q91 104 101 96 Q96 111 85 107 Q82 105 80 99Z','#914f50',INK,1.8)+path('M86 105 Q92 102 96 104 Q91 109 86 105Z','#ed9385','none');
  else art+=line('M83 99 Q89 104 97 97',guest.accessory==='beard'?light:'#774b48',2.2);
  if(guest.accessory==='glasses'){
    art+=path('M55 76 Q65 72 78 75 L78 84 Q77 90 68 91 Q57 92 55 84Z M96 74 Q107 71 116 73 L116 82 Q116 88 107 89 Q98 89 96 83Z','none','#495263',2.3)+line('M78 78 Q87 74 96 77 M46 77 l9 2 M116 75 l4 -2','#495263',2.2);
  }
  if(guest.accessory==='stud') art+=oval(44,91,2.1,2.4,'#efc772','#8a724f',.8);
  if(guest.accessory==='hoops') art+=oval(43,94,3.6,5.8,'none','#f1c269',2.4)+oval(120,92,2.7,4.6,'none','#f1c269',2);
  return art;
}

const torsoOutline='M65 112 Q55 115 47 124 Q48 141 51 160 L50 166 Q75 177 110 166 L112 159 Q112 143 117 124 Q107 116 95 112 Q81 120 65 112Z';
function torso(guest){
  const [base,light,pants,trim]=CLOTH[guest.palette], style=guest.garment;
  let art=path(torsoOutline,base);
  if(style==='coat'||style==='cardigan'||style==='jacket'){
    const bottom=style==='coat'?178:165;
    art+=path('M66 112 Q80 123 94 112 L100 '+(bottom-3)+' Q83 '+(bottom+3)+' 66 '+(bottom-3)+'Z',trim)+
      path('M65 111 L78 126 L76 '+bottom+' Q62 '+(bottom+1)+' 48 '+(bottom-5)+' L52 133 L49 123 Q57 116 65 111Z M97 111 Q106 115 115 123 L111 143 L115 '+(bottom-5)+' Q103 '+(bottom+1)+' 89 '+bottom+' L86 126Z',base)+
      path('M65 112 L77 125 L71 140 L60 121Z M97 112 L89 125 L93 137 L104 121Z',light,INK,1.7)+
      line('M54 153 l12 2 M99 155 l10 -2',light,2.5);
    if(style==='jacket') art+=line('M54 162 Q80 171 109 162',light,2)+path('M54 134 l12 2 l-1 8 l-10 -2Z',light,INK,1.5);
  }else if(style==='hoodie'){
    art+=path('M61 113 Q69 120 81 122 Q88 121 98 113 L105 119 Q102 130 88 132 L81 127 Q73 131 59 123Z',light)+
      line('M76 128 l-2 12 M88 129 l1 10',trim,2.5)+
      path('M66 147 Q80 150 94 146 L99 156 Q83 162 61 157Z',base,light,1.8)+
      line('M53 163 Q81 172 110 162',light,2.5);
  }else if(style==='overalls'){
    art=path(torsoOutline,light)+path('M61 114 L68 114 L71 134 L94 133 L99 114 L105 117 L102 140 L109 159 L110 168 Q79 177 53 165 L57 148 L63 137Z',base)+path('M72 140 Q81 142 92 139 L92 148 Q83 155 72 149Z',light,INK,1.5)+oval(67,134,2,2,trim)+oval(98,134,2,2,trim);
  }else if(style==='dress'){
    art=path('M65 112 Q79 121 96 112 L114 124 L105 146 Q113 161 120 176 Q83 190 43 175 Q49 159 58 145 L49 125Z',base)+
      path('M62 115 Q73 128 82 124 Q92 129 99 115 Q90 121 80 119Z',light,INK,1.5)+
      line('M57 145 Q80 152 106 145 M49 172 Q84 184 113 172',light,3);
  }else if(style==='shirt'){
    art+=path('M65 111 L81 119 L72 131 L60 118Z M96 111 L82 119 L89 129 L103 118Z',light,INK,1.7)+line('M82 122 l1 42',light,2)+oval(84,137,1.5,1.5,trim)+oval(84,150,1.5,1.5,trim)+path('M94 131 l12 -1 l-1 9 l-6 4 l-5 -3Z',light,INK,1.3);
  }else{ // knit pullover
    art+=path('M64 112 Q80 123 95 112 L99 117 Q83 131 61 117Z',light,INK,1.7)+
      path('M51 140 Q77 147 112 139 L111 147 Q84 156 52 148Z',light,'none')+
      line('M53 162 Q80 171 109 161',light,2);
  }
  return art;
}
function animatedRotate(values,duration,loop=true) {
  return '<animateTransform attributeName="transform" type="rotate" values="'+values+'" dur="'+duration+'s" '+(loop?'repeatCount="indefinite"':'fill="freeze"')+'/>';
}
function arm(guest,side,pose){
  const [base,light,,trim]=CLOTH[guest.palette], [,skin]=SKINS[guest.skin];
  let movement='';
  if(pose==='handoff'&&side==='left') movement=animatedRotate('0 52 124;23 52 124;53 52 124;50 52 124',.52,false);
  if(pose==='arrive'||pose==='leave') movement=animatedRotate((side==='left'?'-7 52 124;7 52 124;-7 52 124':'7 52 124;-7 52 124;7 52 124'),.65);
  const sleeveColor=guest.garment==='overalls'?light:base;
  const sleeve=path('M53 117 Q41 118 36 135 L31 148 Q33 155 45 157 Q51 148 56 138 L60 126Z',sleeveColor)+
    path('M32 146 Q39 151 47 150 L45 157 Q38 160 30 153Z',guest.garment==='sweater'||guest.garment==='hoodie'?light:sleeveColor,INK,1.7);
  const hand=path('M32 151 Q29 154 29 161 Q29 169 35 170 Q40 172 44 167 Q47 165 46 160 L44 155Z',skin)+line('M41 164 Q44 162 43 159',SKINS[guest.skin][0],1.4);
  return '<g'+(side==='right'?' transform="translate(163 0) scale(-1 1)"':'')+'><g>'+movement+hand+sleeve+'</g></g>';
}
function legs(guest,pose){
  const [,skin]=SKINS[guest.skin], [base,light,pants,trim]=CLOTH[guest.palette];
  const walking=pose==='arrive'||pose==='leave';
  function leg(mirror){
    let swing='';
    if(walking) swing=animatedRotate(mirror?'6 65 160;-7 65 160;6 65 160':'-7 65 160;6 65 160;-7 65 160',.65);
    const trouser=guest.garment==='dress'?
      path('M57 163 L77 163 L75 195 Q63 199 57 193Z',skin)+path('M58 186 Q65 189 75 186 L75 196 L57 198Z','#faf2dd',INK,1.6):
      path('M54 160 L81 159 L77 176 L74 195 Q63 200 53 192 L55 176Z',guest.garment==='overalls'?base:pants)+line('M55 189 Q64 195 75 190',guest.garment==='overalls'?light:'#908c9b',1.7);
    const sneaker=path('M55 191 Q63 195 74 191 Q78 194 77 202 Q77 209 69 211 L48 210 Q42 208 44 204 Q45 198 54 195Z',trim)+
      path('M44 203 Q50 207 60 206 L76 205 Q78 210 70 212 L48 211 Q43 210 44 203Z','#fff7df',INK,1.7)+line('M54 197 l8 2 M52 200 l7 2',pants,1.4);
    return '<g'+(mirror?' transform="translate(165 0) scale(-1 1)"':'')+'><g>'+swing+trouser+sneaker+'</g></g>';
  }
  return leg(false)+leg(true);
}

// The CSS/DOM owner places this full-body sprite. SVG paths scale cleanly on every
// portrait screen. Movement rotates connected limbs about shoulders and hips.
export function guestArt(guest,pose='idle'){
  if(!guest) return '';
  const styling=drawHair(guest), [shade,skin]=SKINS[guest.skin];
  const bob=pose==='idle'?'<animateTransform attributeName="transform" type="translate" values="0 0;0 -1.2;0 0" dur="2.4s" repeatCount="indefinite"/>':'';
  const neck=path('M69 102 L97 102 L95 116 Q83 125 68 115Z',skin)+path('M70 106 Q80 114 95 109 L94 115 Q82 120 70 114Z',shade,'none');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 220" width="160" height="220" style="display:block;width:100%;height:100%" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">'+
    legs(guest,pose)+'<g>'+bob+styling.back+neck+arm(guest,'right',pose)+torso(guest)+arm(guest,'left',pose)+face(guest,pose)+styling.front+'</g></svg>';
}
