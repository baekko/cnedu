"use client";

import {useCallback, useEffect, useRef, useState, type FormEvent} from "react";
import {Gamepad2, MonitorPlay, Smartphone, LockKeyhole} from "lucide-react";
import {BookMark} from "./Identity";
import Projector from "./Projector";
import {formatRaceTime} from "@/game/format-time";
import {useContest} from "@/game/client";
import {connectHost, forgetHost, guestUrl, hasHostSession, hostRequest} from "@/game/network";
import type {Action, ContestResponse, ContestState} from "@/game/contract";

const steps = ["참가자 입장", "세기 1번", "세기 2번", "찾기 1판", "찾기 2판", "찾기 3판"];
const stageNames = ["참가자 입장", "세기 첫 번째 문제", "세기 두 번째 문제", "찾기 첫 번째 그림", "찾기 두 번째 그림", "찾기 세 번째 그림"];
const phases = {lobby:"입장 중", count:"정답 접수 중", reveal:"정답 공개", study:"그림 외우기", countdown:"찾기 준비", find:"그림 찾는 중", roundEnd:"이번 판 종료", final:"최종 순위"};
type Mode = "choose" | "control" | "screen";
type Approval = {action:"create"|"force";room:string;round:number;scope?:"round"|"game"};

function readMode(): Mode {
  const view=new URLSearchParams(location.search).get("view");
  return view==="screen" || view==="control" ? view : "choose";
}

function Mast({onChoose}:{onChoose?:()=>void}){
  return <header className="desk-mast"><span className="desk-brand"><BookMark />Play the Book</span>
    {onChoose && <button type="button" className="desk-link" onClick={onChoose}>화면 선택</button>}</header>;
}

function stageNote(s:ContestState){
  if(s.phase==="lobby")return "참가자들이 입장하면 첫 문제를 시작하세요.";
  if(s.phase==="count")return "세 번째 정답자가 나오면 큰 화면에 순위가 뜹니다.";
  if(s.phase==="reveal" && s.nextRound===3)return "참가자에게 게임선택하기를 누른 뒤 찾기로 들어가도록 안내하세요.";
  if(s.phase==="reveal")return "결과를 안내한 뒤 다음 문제를 시작하세요.";
  if(s.phase==="roundEnd")return "결과를 안내한 뒤 다음 그림을 시작하세요.";
  if(s.phase==="final")return "찾은 개수와 세 판의 합산 시간으로 순위를 정했습니다.";
  return "외우기 20초, 준비 3초, 찾기 30초로 진행됩니다.";
}

function approvalCopy(a:Approval){
  if(a.action==="create")return {title:"새 대회를 만들까요?",detail:"새 QR과 새 참가 명단으로 시작합니다. 큰 화면도 새 대회를 표시합니다.",yes:"새 대회 만들기"};
  if(a.scope==="game" && a.round<=2)return {title:"세기 게임을 끝낼까요?",detail:"지금까지의 정답자를 발표합니다. 안내를 마친 뒤 찾기 첫 판을 시작할 수 있습니다.",yes:"세기 게임 종료"};
  if(a.scope==="game" || a.round===5)return {title:"찾기 대회를 끝낼까요?",detail:"지금까지의 기록으로 최종 순위를 발표합니다.",yes:"찾기 대회 종료"};
  return {title:a.round<=2?"이 문제를 마칠까요?":"이번 판을 마칠까요?",detail:a.round<=2?"현재까지의 정답자로 순위를 발표합니다.":"그림 찾기를 마감하고 현재까지의 기록을 반영합니다.",yes:"지금 종료"};
}

function Confirmation({approval,busy,onCancel,onConfirm}:{approval:Approval;busy:boolean;onCancel:()=>void;onConfirm:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const copy=approvalCopy(approval);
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
  if(!res.ok || !data) throw Object.assign(new Error(data?.error || "요청을 완료하지 못했습니다. 다시 시도해 주세요."),{status:res.status});
  return data;
}

function Controller({onChoose,onProject}:{onChoose:()=>void;onProject:()=>void}){
  const [verified,setVerified]=useState(false);
  const [checked,setChecked]=useState(false);
  const [code,setCode]=useState("");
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
  const live=useContest(verified ? room : "");
  const s=live.state?.room===room && saved && live.state.serverNow>=saved.serverNow ? live.state : saved;
  const closeControls=useCallback(()=>{
    forgetHost();setCode("");setVerified(false);setSaved(null);setApproval(null);setError("");
  },[]);

  useEffect(()=>{setVerified(hasHostSession());setChecked(true);},[]);
  const failure=useCallback((e:unknown)=>{
    if(e && typeof e==="object" && "status" in e && (e.status===401 || e.status===403))closeControls();
    setError(e instanceof Error?e.message:"인터넷 연결을 확인하고 다시 시도해 주세요.");
  },[closeControls]);

  const latest=useCallback(async(signal?:AbortSignal)=>{
    setLoading(true);setError("");
    try{
      const data=await hostData("/api/contest?host=1",{cache:"no-store",signal});
      if(!signal?.aborted)setSaved(data.state);
    }catch(e){if(!signal?.aborted)failure(e);}
    finally{if(!signal?.aborted)setLoading(false);}
  },[failure]);
  useEffect(()=>{
    if(!verified)return;
    const ctl=new AbortController();void latest(ctl.signal);
    return ()=>ctl.abort();
  },[verified,latest]);
  async function login(e:FormEvent){
    e.preventDefault();
    if(lock.current || !code.trim())return;
    lock.current=true;setBusy(true);setError("");
    try{await connectHost(code.trim());setCode("");setVerified(true);setLoading(true);}
    catch(e){setError(e instanceof Error?e.message:"진행자 암호를 확인해 주세요.");}
    finally{lock.current=false;setBusy(false);}
  }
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
  const guard=approval && s && approval.room===s.room && approval.round===s.round ? approval : null;
  const joinedUrl=room?guestUrl(room):"";
  async function copyJoin(){
    try{await navigator.clipboard.writeText(joinedUrl);setCopyMessage("참가 주소를 복사했습니다.");}
    catch{setShowAddress(true);setCopyMessage("아래 참가 주소를 복사해 주세요.");}
  }

  if(!checked)return <main className="desk-page"><Mast onChoose={onChoose}/><p role="status">조종석을 여는 중입니다.</p></main>;
  if(!verified)return <main className="desk-page"><Mast onChoose={onChoose}/><section className="desk-dialog">
    <span className="desk-icon"><LockKeyhole aria-hidden="true"/></span><h1>진행자 조종석</h1>
    <form className="desk-login" onSubmit={login}><label htmlFor="host-key">진행자 암호</label>
      <input className="field" id="host-key" type="password" value={code} onChange={e=>setCode(e.target.value)} autoComplete="current-password" required/>
      <p className="desk-help">이 기기는 다음에도 조종석을 열 수 있습니다.</p>
      {error && <p className="desk-error" role="alert">{error}</p>}
      <button className="btn" disabled={!code.trim()||busy}>조종석 열기</button>
    </form></section></main>;
  if(!s)return <main className="desk-page"><Mast onChoose={onChoose}/><section className="desk-dialog">
    <span className="desk-icon"><Gamepad2 aria-hidden="true"/></span><h1>진행자 조종석</h1>
    {loading?<p role="status">대회를 불러오는 중입니다.</p>:<>
      <p>{error || "대회를 만들면 노트북 큰 화면에 참가용 QR이 뜹니다."}</p>
      <button className="btn" disabled={busy} onClick={()=>error && !createId.current?void latest():void run("create")}>{error && !createId.current?"다시 불러오기":"대회 만들기"}</button>
    </>}</section></main>;
  const next=s.nextRound;
  const active=["count","study","countdown","find"].includes(s.phase);
  const rows=s.phase==="final"?s.top:s.round<=2?s.winners:[];
  return <main className="desk-page"><Mast onChoose={onChoose}/>
   <div className="desk-title"><h1>진행자 조종석</h1><span className="desk-attendance">참가 <strong>{s.joined}</strong>명</span></div>
   <ol className="desk-track" aria-label="진행 순서">{steps.slice(1).map((v,i)=><li key={v} aria-current={s.round===i+1?"step":undefined} data-past={s.round>i+1}><i aria-hidden="true"/>{v}</li>)}</ol>
   <section className="desk-control">
     <p className="desk-status">{s.forced && (s.phase==="reveal" || s.phase==="roundEnd" || s.phase==="final")?"진행자가 마감 · ":""}{phases[s.phase]}</p>
     <h2>{s.phase==="final"?"찾기 최종 순위":stageNames[s.round]}</h2><p>{stageNote(s)}</p>
     {s.phase==="count" && <p className="desk-value">정답자 <strong>{s.winners.length} / 3</strong></p>}
     {s.phase==="reveal" && <p className="desk-value">정답 <strong>{s.answer}개</strong></p>}
     {next!==null && s.canAdvance && <button className="btn desk-go" disabled={busy} onClick={()=>void run("advance")}>{stageNames[next]} 시작</button>}
     {s.round>0 && s.phase!=="final" && <div className="desk-force">
       {active && s.round!==2 && s.round!==5 && <button className="btn secondary" disabled={busy} onClick={()=>setApproval({action:"force",room,round:s.round,scope:"round"})}>{s.round<3?"이번 문제 강제 종료":"이번 판 강제 종료"}</button>}
       {(s.round>2 || (s.forced!=="game" && (s.round===1 || active))) && <button className="btn secondary" disabled={busy} onClick={()=>setApproval({action:"force",room,round:s.round,scope:"game"})}>{s.round<=2?"세기 종료 · 찾기로":"찾기 대회 종료"}</button>}
     </div>}
     {(error || live.error) && <p className="desk-error" role="alert">{error || live.error}</p>}
   </section>
   {guard && <Confirmation approval={guard} busy={busy} onCancel={()=>setApproval(null)} onConfirm={()=>void run(guard.action,guard.scope)}/>}
   {rows.length>0 && <ol className="desk-results" aria-label="참가자 순위">{rows.map(r=><li key={r.rank}><b>{r.rank}위</b><span>{r.name}</span>{r.score!==undefined && <em>{r.score}개</em>}<time>{formatRaceTime(r.elapsedMs)}</time></li>)}</ol>}
   <section className="desk-utilities"><div className="desk-actions"><button className="btn secondary" onClick={onProject}><MonitorPlay aria-hidden="true" size={18}/>큰 화면으로 전환</button>
      <button className="btn secondary" onClick={()=>void copyJoin()}>참가 주소 복사</button></div>
      {copyMessage && <p role="status">{copyMessage}</p>}{showAddress && <input className="field" readOnly aria-label="참가 주소" value={joinedUrl} onFocus={e=>e.target.select()}/>}
   </section>
   <footer className="desk-foot"><button className="desk-link" disabled={busy} onClick={()=>setApproval({action:"create",room,round:s.round})}>새 대회 만들기</button>
    <button className="desk-link" disabled={busy} onClick={closeControls}>조종석 잠그기</button></footer>
  </main>;
}

export default function Host(){
  const [mode,setMode]=useState<Mode>("choose");
  useEffect(()=>{
    const update=()=>setMode(readMode());update();
    window.addEventListener("popstate",update);return ()=>window.removeEventListener("popstate",update);
  },[]);
  const choose=(next:Mode)=>{
    const url=new URL(location.href);url.searchParams.delete("room");
    if(next==="choose")url.searchParams.delete("view");else url.searchParams.set("view",next);
    history.replaceState(null,"",url);setMode(next);
  };
  if(mode==="screen")return <Projector onBack={()=>choose("choose")}/>;
  if(mode==="control")return <Controller onChoose={()=>choose("choose")} onProject={()=>choose("screen")}/>;
  return <main className="desk-page"><Mast/><section className="desk-dialog desk-picker">
    <h1>진행 화면 선택</h1><p>2026 충남교육청 사서직 두뇌왕</p>
    <div className="desk-options"><button onClick={()=>choose("control")}><Smartphone aria-hidden="true"/><strong>휴대폰 조종석</strong><span>문제 시작 · 종료</span></button>
      <button onClick={()=>choose("screen")}><MonitorPlay aria-hidden="true"/><strong>노트북 큰 화면</strong><span>참가용 QR · 문제 상영</span></button></div>
  </section></main>;
}
