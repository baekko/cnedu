"use client";
import {apiUrl} from "./network";
import {useCallback,useEffect,useRef,useState} from "react";
import type {ContestResponse,ContestState,ContestError,EntryRoom} from "./contract";

const offsets = new WeakMap<ContestState,number>();
export function contestTime(state:ContestState) {
  if(!offsets.has(state)) offsets.set(state,state.serverNow-performance.now());
  return performance.now()+offsets.get(state)!;
}
export class ContestApiError extends Error {
  constructor(message:string,public code:string,public status:number){super(message);}
}
async function readResponse<T>(url:string,init:RequestInit):Promise<T> {
  const t0=performance.now();
  let res:Response;
  try {res=await fetch(apiUrl(url),{...init,cache:"no-store",credentials:"same-origin"});}
  catch {throw new ContestApiError("연결이 끊겼습니다. 인터넷 연결을 확인해 주세요.","network",0);}
  const data=await res.json().catch(()=>null) as Partial<ContestResponse & ContestError> | null;
  if(!res.ok || !data) throw new ContestApiError(data?.error||"대회에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",data?.code||"request",res.status);
  if(data.state) offsets.set(data.state,data.state.serverNow-(performance.now()+t0)/2);
  return data as T;
}
export async function getEntryRoom() {
  const result = await readResponse<EntryRoom>("/api/contest?entry=1", {});
  return result.room;
}
export function callContest<T=ContestResponse>(body:object,token?:string):Promise<T>{
  return readResponse<T>("/api/contest",{method:"POST",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body)});
}
export function useContest(room:string,token?:string) {
  const [state,setState]=useState<ContestState|null>(null);
  const [error,setError]=useState("");
  const [errorCode,setErrorCode]=useState("");
  const roomKey=room+"|"+(token||"");
  const latestKey=useRef(roomKey);
  latestKey.current=roomKey;
  const generation=useRef(0);
  const latest=useRef<ContestState|null>(null);
  const apply=useCallback((incoming:ContestState|null)=>{
    if(!incoming||incoming.room!==room||latestKey.current!==roomKey)return;
    if(latest.current && latest.current.room===room && latest.current.serverNow>incoming.serverNow)return;
    latest.current=incoming;setState(incoming);setError("");setErrorCode("");
  },[room,roomKey]);
  const refresh=useCallback(async()=>{
    if(!room)return;
    const gen=generation.current;
    try{
      const response=await readResponse<ContestResponse>("/api/contest?room="+encodeURIComponent(room),{headers:token?{Authorization:"Bearer "+token}:{}});
      if(gen===generation.current && latestKey.current===roomKey)apply(response.state);
    }catch(e){
      if(gen===generation.current && latestKey.current===roomKey){setError(e instanceof Error?e.message:"연결을 확인해 주세요.");setErrorCode(e instanceof ContestApiError?e.code:"network");}
    }
  },[room,token,roomKey,apply]);
  useEffect(()=>{
    generation.current++;latest.current=null;setState(null);setError("");setErrorCode("");
    if(!room)return;
    let active=true,timer:ReturnType<typeof setTimeout>;
    async function tick(){
      await refresh();
      if(!active)return;
      const s=latest.current;
      const remaining=s?.phaseEndsAt?s.phaseEndsAt-contestTime(s):Infinity;
      const gap=document.hidden?4000:(s?.phase==="final"?6500:1350);
      timer=setTimeout(tick,remaining>0?Math.min(gap,remaining+40):Math.min(450,gap));
    }
    void tick();
    function foreground(){if(document.visibilityState==="visible")void refresh();}
    document.addEventListener("visibilitychange",foreground);window.addEventListener("online",foreground);
    return ()=>{active=false;generation.current++;clearTimeout(timer);document.removeEventListener("visibilitychange",foreground);window.removeEventListener("online",foreground);};
  },[refresh,room]);
  return {state:state?.room===room?state:null,error,errorCode,refresh,apply};
}
