/** Contest results display hundredths of a second on every screen. */
export function formatRaceTime(ms: number | null | undefined) {
  return typeof ms === "number" && Number.isFinite(ms)
    ? (Math.round(Math.max(0, ms) / 10) / 100).toFixed(2) + "초"
    : "—";
}
