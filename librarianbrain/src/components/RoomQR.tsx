"use client";

import { useMemo } from "react";
import QRCode from "@/vendor/qr/index.js";

export default function RoomQR({ url }: { url: string }) {
  const matrix = useMemo(() => {
    if (!url) return null;
    const qr = new QRCode(0, 0); // automatic version, medium error correction
    qr.addData(url);
    qr.make();
    const size = qr.getModuleCount();
    const runs: string[] = [];
    for (let row = 0; row < size; row++) {
      let col = 0;
      while (col < size) {
        if (!qr.isDark(row, col)) {
          col++;
          continue;
        }
        const first = col;
        while (col < size && qr.isDark(row, col)) col++;
        const width = col - first;
        runs.push(`M${first + 4} ${row + 4}h${width}v1h-${width}z`);
      }
    }
    return { side: size + 8, path: runs.join("") };
  }, [url]);
  if (!matrix) return <div className="room-qr-skeleton" aria-label="QR 준비 중" />;
  return (
    <svg className="room-qr" viewBox={`0 0 ${matrix.side} ${matrix.side}`} role="img"
        aria-label="대회 참가용 QR 코드" shapeRendering="crispEdges">
      <rect width={matrix.side} height={matrix.side} fill="white" />
      <path d={matrix.path} fill="#101b19" />
    </svg>
  );
}
