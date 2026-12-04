"use client";
import {BRAND_ORIGIN,SERVICE_ORIGIN} from "./origins";

const basePath="/librarianbrain/";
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
export function hostRequest(path:string,init:RequestInit={}){
  const headers=new Headers(init.headers);
  headers.set("X-Contest-Host","controller");
  return fetch(apiUrl(path),{...init,headers,credentials:"omit",cache:"no-store"});
}
