export const ANIMAL_CLUE_PROMPT='조합한 그림 속 동물의 이름은 무엇일까요?';

// Places already using an animal puzzle keep their original picture and hints.
export const CLUE_PUZZLES=Object.freeze({
 bumper:{asset:'candidates/bumper-clue.svg',answer:'회전목마',aliases:['회전 목마'],prompt:'그림 속 놀이기구의 이름은 무엇일까요?',hints:['둥근 지붕 아래에서 아이들이 말을 타요.','말을 타고 빙글빙글 도는 네 글자 놀이기구예요.']},
 crane:{asset:'candidates/crane-clue.svg',answer:'굴착기',aliases:['굴삭기','포클레인','포크레인'],prompt:'그림 속 땅을 파는 건설 기계는 무엇일까요?',hints:['긴 팔 끝에 커다란 삽이 달려 있어요.','땅을 파는 일을 ‘굴착’이라고 해요.']},
 fishing:{asset:'candidates/fishing-clue.svg',answer:'물총새',aliases:['물총 새'],prompt:'그림 속 물고기를 사냥하는 새의 이름은 무엇일까요?',hints:['푸른 등과 주황색 배가 있고 부리가 길어요.','물을 쏘는 장난감 이름에 ‘새’를 붙여 보세요.']},
 ice:{asset:'candidates/ice-clue.svg',answer:'눈사람',aliases:['눈 사람'],prompt:'그림 속 겨울에 눈을 뭉쳐 만든 것은 무엇일까요?',hints:['동그란 머리와 몸을 눈으로 만들었어요.','사람의 모습을 닮은 세 글자예요.']},
 mine:{asset:'candidates/mine-clue.svg',answer:'박쥐',hints:['동굴 천장에 거꾸로 매달려 쉬어요.','날개가 있는 포유류로 이름의 끝 글자는 쥐예요.']},
 dessert:{image:'pig.webp',answer:'돼지',hints:['둥글고 납작한 주둥이와 짧은 다리가 있어요.','꿀꿀 울고, 꼬리가 동그랗게 말린 모습으로 자주 그려요.']},
 detective:{image:'tiger.webp',answer:'호랑이',hints:['사자처럼 몸집이 큰 고양잇과 동물이에요.','주황색 털에 검은 줄무늬가 있고, 옛이야기에서 곶감을 무서워해요.']},
 monastery:{image:'turtle.webp',answer:'거북이',aliases:['거북'],hints:['몸을 감싸는 단단한 등딱지가 있어요.','동화에서 토끼와 달리기 경주를 한 동물이에요.']},
 photo:{image:'dog.webp',answer:'강아지',aliases:['개'],hints:['사람과 산책하는 모습을 자주 볼 수 있어요.','반가우면 꼬리를 흔들고 멍멍 짖어요.']},
 observatory:{image:'frog.webp',answer:'개구리',hints:['물가에서 살고, 긴 뒷다리로 멀리 뛰어요.','새끼 때는 올챙이라고 불러요.']},
 datacenter:{image:'monkey.webp',answer:'원숭이',hints:['손으로 물건이나 나뭇가지를 잘 잡아요.','나무를 잘 타고, 동화에서 바나나를 들고 자주 나오는 동물이에요.']},
 cityhall:{image:'rhino.webp',answer:'코뿔소',hints:['몸집이 크고 피부가 두꺼운 동물이에요.','코 위에 크고 뾰족한 뿔이 있어요.']},
 gym:{image:'ostrich.webp',answer:'타조',hints:['목과 다리가 길고 몸집이 아주 큰 새예요.','날지 못하지만 두 다리로 빠르게 달려요.']},
 cinema:{image:'shark.webp',answer:'상어',hints:['바다에 사는 물고기로, 종류에 따라 몸집이 아주 커요.','뾰족한 이빨이 여러 줄 있고, 헤엄칠 때 등지느러미가 물 위로 보이기도 해요.']},
 memory:{image:'sheep.webp',answer:'양',hints:['풀을 먹고, 몸이 복슬복슬한 털로 덮여 있어요.','매애 하고 울고, 이 동물의 털로 따뜻한 옷을 만들어요.']},
 pursuit:{image:'horse.webp',answer:'말',hints:['목 뒤로 긴 갈기가 늘어지고, 발굽이 있어요.','사람을 등에 태우고 달릴 수 있고, 히힝 하고 울어요.']},
 postal:{image:'duck.webp',answer:'오리',hints:['부리가 납작하고, 물갈퀴가 있어 헤엄을 잘 쳐요.','꽥꽥 울고, 땅 위에서는 뒤뚱뒤뚱 걸어요.']},
 relay:{asset:'relay/mapae.svg',answer:'마패',aliases:['마 패','馬牌'],prompt:'그림 속 물건의 이름은 무엇일까요?',hints:['조선 시대에 나랏일을 맡은 사람이 역참에서 말을 빌릴 때 썼어요.','말 그림이 새겨진 패로, 암행어사가 지니고 다녔어요.']},
 palace:{asset:'palace/mirror.svg',answer:'청동거울',aliases:['청동 거울','거울','동경','동거울','청동경','손거울','손 거울'],prompt:'과거와 현재를 오갈 때 쓴 이 물건의 이름은 무엇일까요?',hints:['동그랗고 매끄러운 면에 내 얼굴이 비쳐요.','금속인 청동으로 만든 거울이에요.']},
 wuxia:{asset:'wuxia/fan.webp',answer:'부채',aliases:['접부채','접이식 부채','접이식부채','쥘부채','합죽선','붉은 부채','빨간 부채'],prompt:'조합한 그림 속 붉은 물건의 이름은 무엇일까요?',hints:['여러 개의 가느다란 살이 한곳에 모여 있어요.','손에 쥐고 흔들면 시원한 바람이 불어요.']},
 airport:{asset:'airport/luggage-label.webp',answer:'수하물표',aliases:['수하물 표','수하물 태그','수하물태그','수하물 택','수하물택','수하물 꼬리표','수하물꼬리표','짐표','baggage tag','luggage tag'],prompt:'그림 속 여행 가방에 매단 표의 이름은 무엇일까요?',hints:['도착지와 바코드가 적혀 있어 맡긴 짐을 찾을 때 쓰는 표예요.','비행기에 맡긴 짐을 뜻하는 ‘수하물’ 뒤에 ‘표’를 붙여 보세요.']},
 math:{image:'otter.webp',answer:'수달',hints:['강이나 냇가에서 살며 헤엄을 잘 쳐요.','갈색 털에 긴 꼬리가 있고, 물속에서 물고기를 잡아먹어요.']},
 hospital:{image:'cat.webp',answer:'고양이',hints:['뾰족한 귀와 긴 수염이 있고 발걸음이 조용해요.','야옹 하고 울고, 앞발로 물건을 톡톡 건드리기도 해요.']},
});

export function applyCluePuzzle(root,place){
 const spec=CLUE_PUZZLES[place];
 root.classList.toggle('configured-puzzle',!!spec);
 if(spec){
  const image=new URL('../assets/'+(spec.asset||'animal-clues/'+spec.image),import.meta.url);
  root.style.setProperty('--configured-clue-image',`url("${image.href}")`);
 }else root.style.removeProperty('--configured-clue-image');
}
