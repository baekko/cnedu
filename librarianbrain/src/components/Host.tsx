"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {Gamepad2, MonitorPlay} from "lucide-react";
import {BookMark} from "./Identity";
import Projector from "./Projector";
import {formatRaceTime} from "@/game/format-time";
import {useContest} from "@/game/client";
import {guestUrl, hostRequest} from "@/game/network";
import type {Action, ContestResponse, ContestState} from "@/game/contract";

const phases:Record<ContestState["phase"],string> = {lobby:"입장 중", count:"정답 접수 중", reveal:"정답 공개", study:"그림 외우는 중", countdown:"달라진 그림 준비", find:"달라진 곳 찾는 중", memoryReview:"정답 확인 중", roundEnd:"이번 판 종료", memoryResult:"외우기 결과", race:"별자리 관측 중", final:"최종 순위"};
type Approval = {action:"create"|"force";room:string;round:number;scope?:"round"|"game"};

function stepsFor(format:ContestState["format"]){
  const memoryName=format===1?"찾기":"외우기";
  const memory=[1,2,3].map(n=>({round:n+2,name:`${memoryName} ${n}판`}));
  return format===1
    ? [{round:1,name:"세기 1번"},{round:2,name:"세기 2번"},...memory]
    : [{round:1,name:"세기"},...memory,{round:6,name:"찾기"}];
}

function Mast({onProject}:{onProject:()=>void}){
  return <header className="desk-mast"><span className="desk-brand"><BookMark />Play the Book</span>
    <button type="button" className="btn secondary desk-project-button" onClick={onProject}>
      <MonitorPlay aria-hidden="true" size={18}/>큰 화면 보기
    </button></header>;
}

function stageNote(s:ContestState){
  if(s.phase==="lobby")return "준비가 되면 게임 시작을 눌러 첫 문제를 여세요.";
  if(s.phase==="count")return "세 번째 정답자가 나오면 큰 화면에 순위가 뜹니다.";
  if(s.phase==="reveal" && s.nextRound===3)return s.format===1?"참가자에게 게임선택하기를 누른 뒤 찾기에 들어가도록 안내하세요.":"참가자에게 게임선택하기를 누른 뒤 외우기에 들어가도록 안내하세요.";
  if(s.phase==="reveal")return "결과를 안내한 뒤 다음 문제를 시작하세요.";
  if(s.phase==="memoryReview")return "참가자가 휴대폰에서 놓친 곳을 확인하는 시간입니다.";
  if(s.phase==="roundEnd")return "결과를 안내한 뒤 다음 그림을 시작하세요.";
  if(s.phase==="memoryResult")return "순위를 발표한 뒤 참가자에게 게임선택하기를 눌러 찾기에 들어가도록 안내하세요.";
  if(s.phase==="race")return `별자리 ${s.race?.targets.length}개를 모두 관측한 사람이 세 명 나오면 순위가 공개됩니다.`;
  if(s.phase==="final")return s.stage==="constellation"?`별자리 ${s.race?.targets.length}개를 모두 관측한 참가자의 순위입니다.`:"찾은 개수와 세 판의 합산 시간으로 순위를 정했습니다.";
  return "외우기 20초, 준비 3초, 찾기 30초로 진행됩니다.";
}

function approvalCopy(a:Approval,format:ContestState["format"]){
  const memoryName=format===1?"찾기":"외우기";
  if(a.action==="create")return {title:"새 대회를 만들까요?",detail:"새 QR과 새 참가 명단으로 시작합니다. 큰 화면도 새 대회를 표시합니다.",yes:"새 대회 만들기"};
  if(a.scope==="game" && a.round<=2)return {title:"세기를 끝낼까요?",detail:`지금까지의 정답자를 발표합니다. 이어서 ${memoryName} 첫 판을 시작할 수 있습니다.`,yes:"세기 종료"};
  if(a.round===6)return {title:"찾기를 끝낼까요?",detail:"목표 별자리를 모두 관측한 참가자까지 순위에 올리고 대회를 마칩니다.",yes:"찾기 종료"};
  if(a.scope==="game")return {title:`${memoryName}를 끝낼까요?`,detail:`지금까지의 기록으로 ${memoryName} 순위를 발표합니다.`,yes:memoryName+" 종료"};
  return {title:a.round<=2?"이 문제를 마칠까요?":"이번 판을 마칠까요?",detail:a.round<=2?"현재까지의 정답자로 순위를 발표합니다.":"그림 찾기를 마감하고 현재까지의 기록을 반영합니다.",yes:"지금 종료"};
}

function Confirmation({approval,format,busy,onCancel,onConfirm}:{approval:Approval;format:ContestState["format"];busy:boolean;onCancel:()=>void;onConfirm:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const copy=approvalCopy(approval,format);
  useEffect(()=>{
    const element=ref.current;
    if(element && !element.open)element.showModal();
    return ()=>{if(element?.open)element.close();};
  },[]);
  return <dialog ref={ref} className="desk-confirm" aria-labelledby="desk-confirm-title"
    onCancel={event=>{event.preventDefault();if(!busy)onCancel();}}>
    <strong id="desk-confirm-title">{copy.title}</strong><p>{copy.detail}</p>
    <div className="desk-actions"><button className="btn secondary" autoFocus disabled={busy} onClick={onCancel}>취소</button>
      <button className="btn" disabled={busy} onClick={onConfirm}>{copy.yes}</button></div>
  </dialog>;
}

async function hostData(path:string,init?:RequestInit){
  const res=await hostRequest(path,init);
  const data=await res.json().catch(()=>null) as (ContestResponse & {error?:string}) | null;
  if(!res.ok || !data) throw new Error(data?.error || "요청을 완료하지 못했습니다. 다시 시도해 주세요.");
  return data;
}

function Controller({onProject}:{onProject:()=>void}){
  const [saved,setSaved]=useState<ContestState|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [approval,setApproval]=useState<Approval|null>(null);
  const [copyMessage,setCopyMessage]=useState("");
  const [showAddress,setShowAddress]=useState(false);
  const lock=useRef(false);
  const createId=useRef("");
  const room=saved?.room || "";
  const live=useContest(room);
  const s=live.state?.room===room && saved && live.state.serverNow>=saved.serverNow ? live.state : saved;
  const failure=useCallback((e:unknown)=>{
    setError(e instanceof Error?e.message:"인터넷 연결을 확인하고 다시 시도해 주세요.");
  },[]);

  const latest=useCallback(async(signal?:AbortSignal)=>{
    setLoading(true);setError("");
    try{
      const data=await hostData("/api/contest",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"openLobby"}),signal
      });
      if(!data.state)throw new Error("대기방을 열지 못했습니다. 다시 시도해 주세요.");
      if(!signal?.aborted)setSaved(data.state);
    }catch(e){if(!signal?.aborted)failure(e);}
    finally{if(!signal?.aborted)setLoading(false);}
  },[failure]);
  useEffect(()=>{
    const ctl=new AbortController();void latest(ctl.signal);
    return ()=>ctl.abort();
  },[latest]);
  async function run(action:"create"|"advance"|"force",scope?:"round"|"game"){
    if(lock.current || (action!=="create" && !s))return;
    lock.current=true;setBusy(true);setError("");
    try{
      if(action==="create" && !createId.current)createId.current=crypto.randomUUID();
      const cmd:Action=action==="create"?{action,requestId:createId.current}
        :action==="advance"?{action,room,round:s!.round}
        :{action,room,round:s!.round,scope:scope!};
      const data=await hostData("/api/contest",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(cmd)});
      if(!data.state)throw new Error("대회 진행 상태를 확인할 수 없습니다.");
      setSaved(data.state);
      if(room===data.state.room)live.apply(data.state);
      setApproval(null);
      if(action==="create"){createId.current="";setCopyMessage("");setShowAddress(false);}
    }catch(e){failure(e);if(room)void live.refresh();}
    finally{lock.current=false;setBusy(false);}
  }
  const joinedUrl=room?guestUrl(room):"";
  async function copyJoin(){
    try{await navigator.clipboard.writeText(joinedUrl);setCopyMessage("참가 주소를 복사했습니다.");}
    catch{setShowAddress(true);setCopyMessage("아래 참가 주소를 복사해 주세요.");}
  }

  if(!s)return <main className="desk-page"><Mast onProject={onProject}/><section className="desk-dialog">
    <span className="desk-icon"><Gamepad2 aria-hidden="true"/></span><h1>진행자 조종석</h1>
    {loading?<p role="status">대기방을 여는 중입니다.</p>:<>
      <p role="alert">{error}</p><button className="btn" onClick={()=>void latest()}>다시 불러오기</button>
    </>}</section></main>;
  const next=s.nextRound;
  const retiredCount=s.format===2 && s.round===2;
  const steps=stepsFor(s.format);
  const nextStep=steps.find(step=>step.round===next);
  const memoryActive=s.phase==="study" || s.phase==="countdown" || s.phase==="find";
  const memoryResults=s.phase==="memoryResult" || (s.stage==="memory" && s.phase==="final");
  const raceResults=s.stage==="constellation" && s.phase==="final";
  const memoryName=s.format===1?"찾기":"외우기";
  let stageName=steps.find(step=>step.round===s.round)?.name || "참가자 입장";
  if(s.stage==="constellation")stageName=raceResults?"찾기 최종 순위":"별자리 찾기";
  if(s.stage==="count" && s.format===2)stageName="정육면체 세기";
  if(memoryResults)stageName=memoryName+" 최종 순위";
  const rows=memoryResults || raceResults?s.top:s.stage==="count" || s.stage==="constellation"?s.winners:[];
  const forceRound=(memoryActive && s.stageRound<3) || (s.format===1 && s.phase==="count" && s.round===1);
  const forceGame=s.phase==="count" || (s.format===1 && s.phase==="reveal" && s.nextRound===2) || memoryActive || s.phase==="roundEnd" || s.phase==="race";
  const guard=approval && approval.room===s.room && approval.round===s.round &&
    (approval.action==="create" || (approval.scope==="game"?forceGame:forceRound)) ? approval : null;
  return <main className="desk-page"><Mast onProject={onProject}/>
   <div className="desk-title"><h1>진행자 조종석</h1><span className="desk-attendance">참가 <strong>{s.joined}</strong>명</span></div>
   <ol className="desk-track" aria-label="진행 순서">{steps.map(step=><li key={step.round} aria-current={s.round===step.round?"step":undefined} data-past={s.round>step.round}><i aria-hidden="true"/>{step.name}</li>)}</ol>
   <section className="desk-control">
     {retiredCount?<><h2>세기 종료</h2><p>참가자에게 게임선택하기를 누른 뒤 외우기에 들어가도록 안내하세요.</p></>:<>
     <p className="desk-status">{s.forced?"진행자가 마감 · ":""}{phases[s.phase]}</p>
     <h2>{stageName}</h2><p>{stageNote(s)}</p>
     {s.phase==="count" && <p className="desk-value">정답자 <strong>{s.winners.length} / 3</strong></p>}
     {s.phase==="reveal" && <p className="desk-value">정답 <strong>{s.answer}개</strong></p>}
     {s.phase==="race" && <p className="desk-value">{s.race?.targets.length}개 관측 완료 <strong>{s.winners.length} / 3명</strong></p>}
     </>}
     {nextStep && s.canAdvance && <button className="btn desk-go" disabled={busy} onClick={()=>void run("advance")}>{s.phase==="lobby"?"게임 시작":nextStep.name+" 시작"}</button>}
     {!retiredCount && (forceRound || forceGame) && <div className="desk-force">
       {forceRound && <button className="btn secondary" disabled={busy} onClick={()=>setApproval({action:"force",room,round:s.round,scope:"round"})}>{s.stage==="count"?"이번 문제 강제 종료":"이번 판 강제 종료"}</button>}
       {forceGame && <button className="btn secondary" disabled={busy} onClick={()=>setApproval({action:"force",room,round:s.round,scope:"game"})}>{s.stage==="count"?"세기":s.stage==="memory"?memoryName:"찾기"} 강제 종료</button>}
     </div>}
     {(error || live.error) && <p className="desk-error" role="alert">{error || live.error}</p>}
   </section>
   {guard && <Confirmation approval={guard} format={s.format} busy={busy} onCancel={()=>setApproval(null)} onConfirm={()=>void run(guard.action,guard.scope)}/>}
   {!retiredCount && rows.length>0 && <ol className="desk-results" aria-label="참가자 순위">{rows.map(r=><li key={r.rank}><b>{r.rank}위</b><span>{r.name}</span>{r.score!==undefined && <em>{r.score}개</em>}<time>{formatRaceTime(r.elapsedMs)}</time></li>)}</ol>}
   <section className="desk-utilities"><div className="desk-actions"><button className="btn secondary" onClick={()=>void copyJoin()}>참가 주소 복사</button></div>
      {copyMessage && <p role="status">{copyMessage}</p>}{showAddress && <input className="field" readOnly aria-label="참가 주소" value={joinedUrl} onFocus={e=>e.target.select()}/>}
   </section>
   <footer className="desk-foot"><button className="desk-link" disabled={busy} onClick={()=>setApproval({action:"create",room,round:s.round})}>새 대회 만들기</button></footer>
  </main>;
}

export default function Host(){
  const [projecting,setProjecting]=useState<boolean|null>(null);
  useEffect(()=>{
    function restoreView(){
      const url=new URL(location.href);
      const legacyView=url.searchParams.get("view");
      if(legacyView!==null){
        url.searchParams.delete("view");
        url.searchParams.delete("room");
        history.replaceState({...history.state,brainProjection:legacyView==="screen" ? "bookmark" : null},"",url);
      }
      setProjecting(Boolean(history.state?.brainProjection));
    }
    restoreView();
    window.addEventListener("popstate",restoreView);
    return ()=>window.removeEventListener("popstate",restoreView);
  },[]);

  function showProjection(){
    history.pushState({...history.state,brainProjection:"fromDesk"},"",location.href);
    setProjecting(true);
  }
  function showControls(){
    if(history.state?.brainProjection==="fromDesk"){
      history.back();
      return;
    }
    history.replaceState({...history.state,brainProjection:null},"",location.href);
    setProjecting(false);
  }
  if(projecting===null)return <main className="desk-page"><p role="status">대회 화면을 불러오는 중입니다.</p></main>;
  return projecting ? <Projector onBack={showControls}/> : <Controller onProject={showProjection}/>;
}
