"use client";

import {useEffect, useState} from "react";
import Cube from "./Cube";
import StarMap from "./StarMap";
import {contestTime} from "../game/client";
import {assetUrl} from "../game/network";
import {formatRaceTime} from "../game/format-time";
import type {ContestState, Found, SceneView, Standing} from "../game/contract";

type RoundRecord = {score:number; elapsedMs:number|null};

function RoundDetails({rounds}:{rounds:RoundRecord[]}) {
  return <ol className="board-rounds">{rounds.map((record,index)=><li key={index}>
    <span>{index+1}회전</span>
    <b>{record.elapsedMs===null?"—":record.score+"개"}</b>
    <span>{formatRaceTime(record.elapsedMs)}</span>
  </li>)}</ol>;
}

function Results({state:s,projector}:{state:ContestState;projector:boolean}) {
  const counting=s.stage==="count";
  const memory=s.stage==="memory";
  const title=counting?"세기 결과":memory && s.format===2?"외우기 최종 순위":"찾기 최종 순위";
  const rows=counting?s.winners:s.top;
  const ownSummary=memory && !projector && s.me?.rounds;
  return <section className={"board-result "+(memory?"board-find-result":"board-count-result")} aria-label={title}>
    <header className="board-result-head">
      <h2>{counting?<><span>정답</span> <b>{s.answer}개</b></>:title}</h2>
      {memory && <p>찾은 개수순 · 동점은 합산 시간이 짧은 순</p>}
      {s.race && <p>별자리 {s.race.targets.length}개를 모두 관측한 순서</p>}
    </header>
    {rows.length ? <div className="board-ranking">
      <div className={`board-rank-line board-rank-label ${memory?"finding":"counting"}`} aria-hidden="true">
        <span>순위</span><span>이름</span>
        {memory && <><span>정답</span><span className="board-round-cell">1회전</span><span className="board-round-cell">2회전</span><span className="board-round-cell">3회전</span></>}
        <span>{memory?"합산 시간":"걸린 시간"}</span>
      </div>
      <ol className="board-standings">{rows.map(row=><li key={row.rank}>
        <RankLine row={row} memory={memory} />
        {memory && !projector && row.rounds && <details className="board-row-detail">
          <summary>{row.name} 회전별 기록</summary><RoundDetails rounds={row.rounds}/>
        </details>}
      </li>)}</ol>
    </div>:<p className="board-no-rank">{counting?"이 문제의 정답자가 없습니다.":memory?(s.format===2?"외우기":"찾기")+" 참가 기록이 없습니다.":`별자리 ${s.race?.targets.length}개를 모두 관측한 참가자가 없습니다.`}</p>}
    {ownSummary && s.me && <div className="board-my-rounds">
      <h3>내 기록 <span>{s.me.total}개 · {formatRaceTime(s.me.elapsedMs)}</span></h3>
      <RoundDetails rounds={ownSummary} />
    </div>}
  </section>;
}

function RankLine({row,memory}:{row:Standing;memory:boolean}) {
  return <div className={`board-rank-line ${memory?"finding":"counting"}`}>
    <span className={`board-place place-${row.rank}`}>{row.rank}<small>위</small></span>
    <strong className="board-rankname">{row.name}</strong>
    {memory && <><strong>{row.score}개</strong>{[0,1,2].map(i=>{
      const r=row.rounds?.[i];
      return <span className="board-round-cell" key={i}>{r && r.elapsedMs!==null ? <>{r.score}개 <small>{formatRaceTime(r.elapsedMs)}</small></> : "—"}</span>;
    })}</>}
    <span className="board-rank-time">{formatRaceTime(row.elapsedMs)}</span>
  </div>;
}

function SceneImage({scene,url,original,marks=[],missed=[],onTap}:{scene:SceneView;url:string;original?:boolean;marks?:Found[];missed?:Found[];onTap?:(x:number,y:number)=>void}) {
  return <div className={"board-image"+(onTap?" interactive":"")} style={{aspectRatio:scene.width+"/"+scene.height}}
    onClick={onTap?event=>{
      const rect=event.currentTarget.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width, y=(event.clientY-rect.top)/rect.height;
      if(x>=0&&x<1&&y>=0&&y<1) onTap(x,y);
    }:undefined}>
    <img draggable={false} className="board-scene" src={assetUrl(url)} width={scene.width} height={scene.height} alt={scene.title+(original?" 원본 그림":" 달라진 그림")}/>
    {[...marks,...missed].map((m,i)=><img key={m.id} className={i<marks.length?"board-pencil":"board-pencil board-pencil-missed"} src={assetUrl("/pencil-circle.png")} style={{left:m.x*100+"%",top:m.y*100+"%"}} alt="" aria-hidden="true" draggable={false}/>)}
  </div>;
}

export default function ContestBoard({state:s,projector=false,onTap,disabled=false,verticalAxis}:{
  state:ContestState; projector?:boolean; verticalAxis?:boolean; onTap?:(x:number,y:number)=>void; disabled?:boolean;
}) {
  const [,update]=useState(0);
  useEffect(()=>{
    if(!s.phaseEndsAt)return;
    const id=setInterval(()=>update(x=>x+1),100);
    return ()=>clearInterval(id);
  },[s.phaseEndsAt]);
  useEffect(()=>{
    const preload=s.phase==="study"?s.scene?.original:s.phase==="countdown"?s.scene?.changed:undefined;
    if(preload){const img=new Image();img.src=assetUrl(preload);}
  },[s.phase,s.scene?.original,s.scene?.changed]);
  const now=contestTime(s);
  const finished=s.phase==="reveal" || s.phase==="memoryResult" || s.phase==="final";
  const roundEnd=s.phase==="roundEnd";
  const usedAllAttempts=!projector && s.phase==="find" && (s.me?.attempts ?? 0)>=6;
  let body;
  if(s.format===2 && s.round===2){
    body=<div className="board-cover" role="status"><h2>세기 종료</h2><p>진행자가 외우기 1판을 시작할 때까지 기다려 주세요.</p></div>;
  } else if(s.stage==="constellation"){
    body=finished?<div className="board-outcome board-star-outcome">
      <div className="board-backdrop" aria-hidden="true"><StarMap state={s} projector/></div>
      <Results state={s} projector={projector}/>
    </div>:<StarMap state={s} projector/>;
  } else if(s.scene?.changed && (s.phase==="memoryReview" || usedAllAttempts)){
    const me=projector?null:s.me;
    const review=me?.review;
    const missed=review && now<review.endsAt ? review.missed : [];
    const message=!me ? "휴대폰에서 놓친 곳을 확인하세요." : missed.length ? `놓친 곳 ${missed.length}곳을 확인하세요.`
      : me.found.length===6 ? "여섯 곳을 모두 찾았어요!" : "이번 회전의 찾기를 마쳤습니다.";
    body=<>
      <div className="board-status"><span role="status">{message}</span></div>
      <SceneImage key={s.round} scene={s.scene} url={s.scene.changed} marks={me?.found} missed={missed}/>
    </>;
  } else if(finished || roundEnd){
    body=<div className={"board-outcome "+(s.phase==="reveal"?"board-cubes-outcome":"board-picture-outcome")}>
      <div className="board-backdrop" aria-hidden="true">
        {s.heights && <Cube key={s.round} heights={s.heights} allowSwitch={false}/>}
        {s.scene?.changed && <SceneImage scene={s.scene} url={s.scene.changed}/>}
      </div>
      {finished?<Results state={s} projector={projector}/>:<div className="board-round-end" role="status"><h2>{s.stageRound}회전 종료</h2></div>}
    </div>;
  } else if(s.phase==="count" && s.heights) {
    body=<div className="board-cube-puzzle"><Cube key={s.round} heights={s.heights} allowSwitch={!projector} verticalAxis={projector?undefined:verticalAxis}/></div>;
  } else if(s.stage==="memory" && s.scene) {
    const elapsed=now-s.startedAt;
    const countdown=(s.phase==="study" || s.phase==="countdown") && elapsed>=20000 && elapsed<23000;
    if(elapsed<0) body=<div className="board-cover"><h2>그림을 준비합니다</h2></div>;
    else if(elapsed>=53000) body=<div className="board-cover"><h2>찾기 시간이 끝났습니다</h2></div>;
    else if(countdown) body=<div className="board-cover board-countdown"><span>찾기 준비</span><strong>{Math.ceil((23000-elapsed)/1000)}</strong></div>;
    else {
      const studying=s.phase==="study" && elapsed<20000;
      const playing=s.phase==="find";
      const url=studying?s.scene.original:playing?s.scene.changed:null;
      const remaining=(studying?20000:53000)-elapsed;
      body=url?<><div className="board-status"><span>{studying?"그림을 기억하세요":"달라진 곳을 찾으세요"}</span><span className="board-clock">{Math.max(0,Math.ceil(remaining/1000))}초</span></div>
        <SceneImage scene={s.scene} url={url} original={studying} marks={playing&&!projector?s.me?.found:undefined} onTap={playing&&!disabled&&!projector?onTap:undefined}/>
      </>:<div className="board-cover"><h2>그림을 불러오는 중입니다</h2></div>;
    }
  } else body=null;
  return <div className={"board"+(projector?" board-projector":"")}>{body}</div>;
}
