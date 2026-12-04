"use client";

import {useEffect, useState} from "react";
import {Ellipsis, Maximize, Minimize, PanelsTopLeft} from "lucide-react";
import {useContest} from "@/game/client";
import {apiUrl, brandHostUrl, guestUrl} from "@/game/network";
import type {EntryRoom} from "@/game/contract";
import ContestBoard from "./ContestBoard";
import RoomQR from "./RoomQR";

export default function Projector({room:explicitRoom="",onBack}:{room?:string;onBack?:()=>void}){
  const [latestRoom,setLatestRoom]=useState("");
  const [checked,setChecked]=useState(false);
  const [discoveryError,setDiscoveryError]=useState("");
  const [fullscreen,setFullscreen]=useState(false);
  const [toolsVisible,setToolsVisible]=useState(false);
  const room=explicitRoom || latestRoom;
  const {state,error}=useContest(room);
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
  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout> | undefined;
    const reveal=()=>{
      setToolsVisible(true);
      clearTimeout(timer);
      timer=setTimeout(()=>setToolsVisible(false),1700);
    };
    window.addEventListener("pointermove",reveal,{passive:true});
    window.addEventListener("pointerdown",reveal,{passive:true});
    return ()=>{clearTimeout(timer);window.removeEventListener("pointermove",reveal);window.removeEventListener("pointerdown",reveal);};
  },[]);
  async function toggleFullscreen(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{/* The normal projection layout also fills the available browser area. */}
  }
  function back(){
    if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
    if(onBack)onBack();else location.assign(brandHostUrl());
  }
  const controls=<details className="projection-tools" data-awake={toolsVisible}>
    <summary aria-label="상영 메뉴" title="상영 메뉴"><Ellipsis size={23} aria-hidden="true"/></summary>
    <div><button type="button" onClick={()=>void toggleFullscreen()}>{fullscreen?<Minimize/>:<Maximize/>}{fullscreen?"전체 화면 해제":"전체 화면"}</button>
      <button type="button" onClick={back}><PanelsTopLeft/>화면 선택</button></div>
  </details>;
  if(!state)return <main className="projection projection-wait">{controls}<p role="status">{error || discoveryError || (!explicitRoom && checked && !room?"휴대폰 조종석에서 대회를 열면 여기에 참가용 QR이 뜹니다.":"대회 화면을 불러오는 중입니다.")}</p></main>;
  if(state.phase==="lobby")return <main className="projection projection-lobby">{controls}
    <RoomQR url={guestUrl(state.room)}/>
    {(error || discoveryError) && <p className="projection-net" role="status">{error || discoveryError}</p>}
  </main>;
  const count=state.round<=2;
  return <main className={"projection projection-game projection-"+state.phase}>{controls}
    <header className="projection-head"><h1>{count?"정육면체 세기":"달라진 그림 찾기"}</h1>
      <span>{count?`문제 ${state.round} / 2`:`그림 ${state.round-2} / 3`}</span></header>
    <div className="projection-board"><ContestBoard state={state} projector/></div>
    {(error || discoveryError) && <p className="projection-net" role="status">{error || discoveryError}</p>}
  </main>;
}
