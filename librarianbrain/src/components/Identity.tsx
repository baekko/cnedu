import type {HTMLAttributes} from "react";
import {assetUrl} from "../game/network";

export function BookMark({className="",...props}: HTMLAttributes<HTMLSpanElement>) {
  return <span className={`book-mark ${className}`} aria-hidden="true" {...props}>
    <img src={assetUrl("/favicon.svg")} width="34" height="34" alt="" />
  </span>;
}

export function ContestArt({className="",...props}: HTMLAttributes<HTMLDivElement>) {
  return <div className={`contest-art ${className}`} aria-hidden="true" {...props}>
    <img src={assetUrl("/contest-flat.webp")} alt="" fetchPriority="high" />
  </div>;
}

export function GameIcon({kind}:{kind:"count"|"find"|"stars"}) {
  return <svg className="activity-icon" aria-hidden="true" viewBox="0 0 40 40" fill="none" strokeLinejoin="round" strokeLinecap="round">
    {kind==="count"?<>
      <path d="m4 25 16 8 16-8-16-8Z" fill="#8ab29a" stroke="#537e69"/>
      <path d="m4 19 16 8 16-8-16-8Z" fill="#b9ceb0" stroke="#537e69"/>
      <path d="m4 13 16 8 16-8-16-8Z" fill="#f6d596" stroke="#8d714b"/>
    </>:kind==="stars"?<>
      <path d="m6 27 7-17 8 11 12-8" stroke="#537a92" strokeWidth="2.2"/>
      {[[6,27],[13,10],[21,21],[33,13]].map(([x,y])=><circle key={x} cx={x} cy={y} r="3.4" fill="#f6d596" stroke="#79785e" strokeWidth="1.2"/>)}
    </>:<>
      <circle cx="17" cy="16" r="9" fill="#f7e7b3" stroke="#728e77" strokeWidth="2"/>
      <path d="m23.8 22.8 9 9M13 16h8m-4-4v8" stroke="#728e77" strokeWidth="2.6"/>
    </>}
  </svg>;
}
