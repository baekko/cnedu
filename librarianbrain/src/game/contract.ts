export type Phase = "lobby" | "count" | "reveal" | "study" | "countdown" | "find" | "memoryReview" | "roundEnd" | "memoryResult" | "race" | "final";
export type Stage = "lobby" | "count" | "memory" | "constellation";
export type FindRoundResult = { score: number; elapsedMs: number | null };
export type Standing = { rank: number; name: string; score?: number; elapsedMs: number; rounds?: FindRoundResult[] };
export type ForceScope = "round" | "game";
export type Found = { id: number; x: number; y: number };
export type MemoryReview = { endsAt: number; missed: Found[] };
export type SceneView = { title: string; width: number; height: number; original?: string; changed?: string };
export type ContestState = {
  room: string;
  format: 1 | 2;
  stage: Stage;
  stageRound: number;
  round: number; // 0 lobby, 1 count (2 in older rooms), 3–5 memory, 6 constellation
  phase: Phase;
  serverNow: number;
  startedAt: number;
  phaseEndsAt: number | null;
  joined: number;
  canAdvance: boolean;
  nextRound: number | null;
  forced: ForceScope | null;
  winners: Standing[];
  top: Standing[];
  answer: number | null;
  heights: number[][] | null;
  scene: SceneView | null;
  race: { seed: string; targets: string[] } | null;
  me: { starFound: number; starRetryAt: number | null; starRank: number | null; name: string; countRank: number | null; countRetryAt: number | null; attempts: number; found: Found[]; review?: MemoryReview; total: number; elapsedMs: number | null; rounds: FindRoundResult[] | null } | null;
};
export type Action =
  | { action: "openLobby" }
  | { action: "create"; requestId: string }
  | { action: "join"; room: string; name: string; requestId: string }
  | { action: "enterFind"; room: string }
  | { action: "advance"; room: string; round: number }
  | { action: "force"; room: string; round: number; scope: ForceScope }
  | { action: "count"; room: string; round: number; answer: number; requestId: string }
  | { action: "starTap"; room: string; round: 6; step: number; x: number; y: number; requestId: string }
  | { action: "tap"; room: string; round: number; x: number; y: number; requestId: string };
export type ContestResponse = {
  state: ContestState | null;
  token?: string; // join only
  feedback?: "correct" | "wrong" | "hit" | "miss" | "repeat";
};
export type EntryRoom = { room: string | null };
export type ContestError = { error: string; code: string };
