"use client";

import {useEffect, useState} from "react";
import {Maximize, Minimize, PanelsTopLeft} from "lucide-react";
import {useContest} from "@/game/client";
import {apiUrl, brandHostUrl, guestUrl} from "@/game/network";
import type {EntryRoom} from "@/game/contract";
import ContestBoard from "./ContestBoard";
import RoomQR from "./RoomQR";
import {preloadStarOpening} from "./StarMap";

export default function Projector({room:explicitRoom="",onBack}:{room?:string;onBack?:()=>void}){
  const [latestRoom,setLatestRoom]=useState("");
  const [checked,setChecked]=useState(false);
  const [discoveryError,setDiscoveryError]=useState("");
  const [fullscreen,setFullscreen]=useState(false);
  const room=explicitRoom || latestRoom;
  const {state,error}=useContest(room);
  useEffect(()=>{void preloadStarOpening();},[]);
  useEffect(()=>{
    if(explicitRoom)return;
    const ctl=new AbortController();
    let timer:ReturnType<typeof setTimeout> | undefined;
    async function discover(){
      try{
        const res=await fetch(apiUrl("/api/contest?display=1"),{cache:"no-store",signal:ctl.signal});
        if(!res.ok)throw new Error();
        const data=await res.json() as EntryRoom;
        if(!ctl.signal.aborted){setLatestRoom(data.room || "");setDiscoveryError("");setChecked(true);}
      }catch{
        if(!ctl.signal.aborted){setDiscoveryError("대회 연결을 확인하고 있습니다.");setChecked(true);}
      }finally{
        if(!ctl.signal.aborted)timer=setTimeout(discover,3000);
      }
    }
    void discover();
    return ()=>{ctl.abort();clearTimeout(timer);};
  },[explicitRoom]);
  useEffect(()=>{
    const update=()=>setFullscreen(Boolean(document.fullscreenElement));
    update();document.addEventListener("fullscreenchange",update);
    return ()=>document.removeEventListener("fullscreenchange",update);
  },[]);
  async function toggleFullscreen(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{/* The normal projection layout also fills the available browser area. */}
  }
  function back(){
    if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
    if(onBack)onBack();else location.assign(brandHostUrl());
  }
  const fullscreenLabel=fullscreen?"전체 화면 해제":"전체 화면";
  const controls=<nav className="projection-tools" aria-label="상영 도구">
    <button type="button" onClick={back}><PanelsTopLeft aria-hidden="true"/>조종 화면으로</button>
    <button type="button" onClick={()=>void toggleFullscreen()} aria-label={fullscreenLabel} title={fullscreenLabel}>
      {fullscreen?<Minimize aria-hidden="true"/>:<Maximize aria-hidden="true"/>}
    </button>
  </nav>;
  if(!state)return <main className="projection projection-wait">{controls}<p role="status">{error || discoveryError || (!explicitRoom && checked && !room?"휴대폰 조종석에서 대회를 열면 여기에 참가용 QR이 뜹니다.":"대회 화면을 불러오는 중입니다.")}</p></main>;
  if(state.phase==="lobby")return <main className="projection projection-lobby">{controls}
    <div className="projection-qr"><RoomQR url={guestUrl(state.room)}/></div>
    {(error || discoveryError) && <p className="projection-net" role="status">{error || discoveryError}</p>}
  </main>;
  const retiredCount=state.format===2 && state.round===2;
  const heading=retiredCount?"외우기 대기":state.stage==="count"?"정육면체 세기":state.stage==="memory"?(state.format===1?"달라진 그림 찾기":"외우기 · 달라진 그림"):"별자리 찾기";
  return <main className={"projection projection-game projection-"+state.phase}>
    <header className="projection-head"><h1>{heading}</h1>
      {state.stage==="memory" && <span>그림 {state.stageRound} / 3</span>}
      {state.stage==="count" && state.format===1 && <span>문제 {state.stageRound} / 2</span>}
      {controls}</header>
    <div className="projection-board"><ContestBoard state={state} projector/></div>
    {(error || discoveryError) && <p className="projection-net" role="status">{error || discoveryError}</p>}
  </main>;
}
