"use client";
import {BRAND_ORIGIN,SERVICE_ORIGIN} from "./origins";

const basePath="/librarianbrain/";
const hostStore="playthebook.librarianbrain.host-session.v1";
let activeToken="";
function brandedPage(){
  return typeof window!=="undefined" && window.location.pathname.startsWith(basePath);
}
export function apiUrl(path:string){
  return brandedPage()?new URL(path,SERVICE_ORIGIN).href:path;
}
export function assetUrl(path:string) {
  return brandedPage()?new URL(path,SERVICE_ORIGIN).href:path;
}
function urlFor(page:string,room?:string) {
  const url=new URL(basePath+page+"/",BRAND_ORIGIN);
  if(room) url.searchParams.set("room",room);
  return url.href;
}
export function guestUrl(room:string){return urlFor("gest",room);}
export function brandHostUrl(room?:string){return urlFor("host",room);}
function hostToken(){
  if(!activeToken && typeof window!=="undefined"){
    try{activeToken=localStorage.getItem(hostStore)||"";}catch{}
  }
  return activeToken;
}
export function hasHostSession(){return !!hostToken();}
export function forgetHost(){
  activeToken="";
  try{localStorage.removeItem(hostStore);}catch{}
}
export async function hostRequest(path:string,init:RequestInit={}){
  const headers=new Headers(init.headers);
  const token=hostToken();
  if(token) headers.set("X-Contest-Host",token);
  const response=await fetch(apiUrl(path),{...init,headers,credentials:"omit",cache:"no-store"});
  if(response.status===401)forgetHost();
  return response;
}
export async function connectHost(code:string){
  const res=await fetch(apiUrl("/api/host-session"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code}),credentials:"omit",cache:"no-store"});
  const data=await res.json().catch(()=>null) as {token?:string;error?:string}|null;
  if(!res.ok || !data?.token)throw new Error(data?.error||"진행자 연결을 확인해 주세요.");
  activeToken=data.token;
  try{localStorage.setItem(hostStore,activeToken);}catch{}
}
