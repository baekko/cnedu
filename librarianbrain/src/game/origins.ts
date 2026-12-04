export const BRAND_ORIGIN = "https://playthebook.kr";
export const SERVICE_ORIGIN = "https://librarian-brain-2026.navycarp20.chatgpt.site";

export function requestOriginAllowed(request: Request) {
  const origin=request.headers.get("origin");
  const browserSite=request.headers.get("sec-fetch-site");
  if(!origin) return browserSite !== "cross-site";
  return origin===BRAND_ORIGIN || origin===SERVICE_ORIGIN || origin===new URL(request.url).origin || browserSite==="same-origin";
}

export function contestCors(request:Request, response:Response) {
  const headers=new Headers(response.headers);
  const origin=request.headers.get("origin");
  if(origin && requestOriginAllowed(request)){
    headers.set("Access-Control-Allow-Origin",origin);
    headers.set("Access-Control-Allow-Methods","GET, POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers","Authorization, Content-Type, X-Contest-Host");
    headers.set("Access-Control-Max-Age","600");
  }
  headers.set("Vary","Origin, Authorization, X-Contest-Host, Cookie");
  headers.set("Cache-Control","private, no-store");
  return new Response(response.body,{status:response.status,headers});
}

export function contestPreflight(request:Request) {
  return contestCors(request,new Response(null,{status:requestOriginAllowed(request)?204:403}));
}
