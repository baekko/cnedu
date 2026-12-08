"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { BookMark, ContestArt, GameIcon } from "./Identity";
import ContestBoard from "./ContestBoard";
import StarMap, { preloadStarOpening } from "./StarMap";
import { callContest, contestTime, getEntryRoom, useContest } from "@/game/client";
import type { Action, ContestResponse } from "@/game/contract";

// Keep the original picture lane key for participants returning on the same phone.
type Lane = "menu" | "count" | "find" | "stars";
type Sport = Exclude<Lane, "menu">;
type Player = { room: string; token: string; name: string; lane: Lane };
type AnswerAction = Extract<Action, { action: "count" | "tap" | "starTap" }>;
type JoinAttempt = { room: string; name: string; requestId: string };
const storageKey = (room: string) => "brain2026:player:" + room;
const joinKey = (room: string) => "brain2026:joining:" + room;
const write = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* The current tab still keeps the session. */ }
};
function read<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) || "null") as T | null; } catch { return null; }
}
function remove(key: string) {
  try { localStorage.removeItem(key); } catch { /* Storage may be disabled. */ }
}
function storedPlayer(room: string) {
  const player = read<Player>(storageKey(room));
  if (!player || player.room !== room || !player.name || !player.token) return null;
  if (!["menu", "count", "find", "stars"].includes(player.lane)) player.lane = "menu";
  return player;
}
function errorText(error: unknown) {
  return error instanceof Error ? error.message : "연결이 끊겼습니다. 다시 시도해 주세요.";
}
function errorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
}

function Cover({ onEnter }: { onEnter: () => void }) {
  return (
    <main className="participant-cover">
      <div className="p-wordmark"><BookMark /><span>PLAY THE BOOK</span></div>
      <div className="p-cover-poster">
        <h1 className="p-title" aria-label="2026 충남교육청 사서 두뇌왕">
          <span className="p-title-edition">2026 충남교육청</span>
          <span className="p-title-main">사서 <em>두뇌왕</em></span>
        </h1>
        <div className="p-cover-art" aria-hidden="true"><ContestArt /></div>
      </div>
      <div className="p-cover-foot">
        <button type="button" className="btn p-primary" onClick={onEnter}>입장하기</button>
      </div>
    </main>
  );
}

function Mast({ who, onHome, busy }: { who?: string; onHome?: () => void; busy?: boolean }) {
  return <header className="p-mast">
    <div className="p-mast-brand"><BookMark /><span>사서 두뇌왕</span></div>
    {onHome && <button type="button" className="p-home" onClick={onHome} disabled={busy}>처음으로</button>}
    {who && <span className="p-mast-name"><UserRound size={15} aria-hidden="true" />{who}</span>}
  </header>;
}

function NameForm({ onJoin, onHome, busy, feedback }: {
  onJoin: (name: string) => void; onHome: () => void; busy: boolean; feedback: string;
}) {
  const [name, setName] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim() && !busy) onJoin(name.trim());
  }
  return <main className="p-page">
    <Mast onHome={onHome} busy={busy} />
    <form className="p-entry-form" onSubmit={submit}>
      <div className="p-entry-content">
        <h1 className="p-heading">이름을<br />입력해 주세요.</h1>
        <div className="p-field-row">
          <label htmlFor="p-name">참가자 이름</label>
          <input id="p-name" className="field" value={name} onChange={e => setName(e.target.value)}
            required autoFocus autoComplete="nickname" enterKeyHint="done" placeholder="이름 입력" />
        </div>
        <p className="p-feedback" role="status">{feedback}</p>
      </div>
      <button className="btn p-primary" type="submit" disabled={busy || !name.trim()}>{busy ? "입장 중…" : "확인"}</button>
    </form>
  </main>;
}

function Menu({ player, legacy, onSelect, busy, feedback }: {
  player: Player; legacy: boolean; onSelect: (lane: Sport) => void; busy: boolean; feedback: string;
}) {
  const sports: Sport[] = legacy ? ["count", "find"] : ["count", "find", "stars"];
  const labels = { count: "세기", find: legacy ? "찾기" : "외우기", stars: "찾기" };
  return <main className="p-page">
    <Mast who={player.name} />
    <section className="p-menu">
      <h1 className="p-heading">게임 선택</h1>
      <div className={"p-choices" + (legacy ? "" : " p-three-choices")}>
        {sports.map(lane => <button key={lane} type="button" className={`p-choice p-${lane}-choice`}
          onClick={() => onSelect(lane)} disabled={busy}>
          <GameIcon kind={lane} /><strong>{labels[lane]}</strong>
        </button>)}
      </div>
      <p className="p-feedback" role="status">{feedback}</p>
    </section>
  </main>;
}

function Waiting({ lane, endedLabel }: { lane: Sport; endedLabel: string | null }) {
  return <div className="p-wait">
    <GameIcon kind={lane} />
    <h2>{endedLabel ? `${endedLabel} 대회가 끝났습니다.` : "잠시 기다려 주세요."}</h2>
  </div>;
}

export default function Participant() {
  const [page, setPage] = useState<"cover" | "name">("cover");
  const [player, setPlayer] = useState<Player | null>(null);
  const [feedback, setFeedback] = useState("");
  const [answer, setAnswer] = useState("");
  const [verticalAxis, setVerticalAxis] = useState(false);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState<AnswerAction | null>(null);
  const [knownLock, setKnownLock] = useState<{ token: string; room: string; round: number; until: number } | null>(null);
  const [checkingLock, setCheckingLock] = useState<number | null>(null);
  const [, tickCountdown] = useState(0);
  const lock = useRef(false);
  const joinRef = useRef<JoinAttempt | null>(null);
  const { state, error, errorCode: syncCode, apply, refresh } = useContest(player?.room || "", player?.token);

  const serverDeadline = state?.me?.countRetryAt ?? 0;
  const confirmedDeadline = knownLock && knownLock.token === player?.token && knownLock.room === state?.room && knownLock.round === state?.round ? knownLock.until : 0;
  const deadline = Math.max(serverDeadline, confirmedDeadline);
  const retryMs = state?.phase === "count" && deadline ? Math.max(0, deadline - contestTime(state)) : 0;
  const retrySeconds = Math.ceil(retryMs / 1000);
  const confirmingAnswerLock = !!state && checkingLock !== null && state.serverNow <= checkingLock;
  useEffect(() => {
    if (!state || !player || !serverDeadline) return;
    if (serverDeadline > confirmedDeadline) setKnownLock({ token: player.token, room: state.room, round: state.round, until: serverDeadline });
    if (retry?.action === "count" && retry.round === state.round) setRetry(null);
  }, [state, player, serverDeadline, confirmedDeadline, retry]);
  useEffect(() => {
    if (!retrySeconds) return;
    const delay = retryMs - (retrySeconds - 1) * 1000;
    const timer = setTimeout(() => tickCountdown(n => n + 1), delay + 10);
    return () => clearTimeout(timer);
  }, [retrySeconds, retryMs]);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("room")?.trim().toLowerCase() || "";
    if (code) {
      setPlayer(storedPlayer(code));
      joinRef.current = read<JoinAttempt>(joinKey(code));
    }
  }, []);
  useEffect(() => {
    setAnswer("");
    setVerticalAxis(false);
    setRetry(null);
    if (player?.lane) setFeedback("");
  }, [state?.round, player?.lane]);

  const activeRoom = player?.room;
  useEffect(() => { if (activeRoom) void preloadStarOpening(); }, [activeRoom]);
  const resetSession = useCallback(() => {
    if (!activeRoom) return;
    remove(storageKey(activeRoom));
    setPlayer(null);
    setPage("name");
    setFeedback("참가 정보를 다시 확인해 주세요.");
  }, [activeRoom]);
  useEffect(() => {
    if (syncCode === "participant_auth") resetSession();
  }, [syncCode, resetSession]);

  function retain(next: Player) {
    write(storageKey(next.room), next);
    setPlayer(next);
  }
  async function join(name: string) {
    if (lock.current) return;
    if ([...name].length > 16) { setFeedback("이름은 16자 이내로 입력해 주세요."); return; }
    lock.current = true; setBusy(true); setFeedback("");
    try {
      const qrRoom = new URLSearchParams(window.location.search).get("room")?.trim().toLowerCase();
      const code = qrRoom || await getEntryRoom();
      if (!code) {
        setFeedback("현재 입장할 수 있는 대회가 없습니다. 대형 화면에 참가용 QR이 뜨면 다시 확인을 눌러 주세요.");
        return;
      }
      const existing = storedPlayer(code);
      if (existing) {
        retain(existing);
      } else {
        const previous = joinRef.current || read<JoinAttempt>(joinKey(code));
        const attempt = previous?.room === code && previous.name === name ? previous :
          { room: code, name, requestId: crypto.randomUUID() };
        joinRef.current = attempt;
        write(joinKey(code), attempt);
        const reply = await callContest<ContestResponse>({ action: "join", ...attempt });
        if (!reply.token || !reply.state?.me) throw new Error("입장을 확인할 수 없습니다. 다시 눌러 주세요.");
        retain({ room: reply.state.room, token: reply.token, name: reply.state.me.name, lane: "menu" });
        apply(reply.state);
        remove(joinKey(code));
        joinRef.current = null;
      }
      const url = new URL(window.location.href);
      url.searchParams.set("room", code);
      window.history.replaceState({}, "", url);
    } catch (problem) {
      setFeedback(errorText(problem));
    } finally { lock.current = false; setBusy(false); }
  }

  async function select(lane: Lane) {
    if (lock.current || !player) return;
    if (lane !== "find") { retain({ ...player, lane }); return; }
    lock.current = true; setBusy(true); setFeedback("");
    try {
      const reply = await callContest<ContestResponse>({ action: "enterFind", room: player.room }, player.token);
      if (reply.state) apply(reply.state);
      retain({ ...player, lane });
    } catch (problem) {
      if (errorCode(problem) === "participant_auth") resetSession();
      else setFeedback(errorText(problem));
    } finally { lock.current = false; setBusy(false); }
  }

  async function submit(action: AnswerAction) {
    if (!player || lock.current) return;
    lock.current = true; setBusy(true); setFeedback("");
    try {
      const reply = await callContest<ContestResponse>(action, player.token);
      if (reply.state) apply(reply.state);
      setRetry(null);
      const message = {
        correct: "정답입니다!", wrong: "정답이 아닙니다.",
        hit: "찾았습니다!", miss: "이곳은 달라지지 않았어요.", repeat: "이미 찾은 곳입니다.",
      };
      if (action.action === "starTap") {
        if (reply.feedback === "miss") setFeedback("다른 별자리입니다.");
      } else if (reply.feedback) setFeedback(message[reply.feedback]);
      if (reply.feedback === "wrong") {
        setAnswer("");
        const result = reply.state;
        if (result?.me?.countRetryAt) setKnownLock({ token: player.token, room: result.room, round: result.round, until: result.me.countRetryAt });
      }
    } catch (problem) {
      const code = errorCode(problem);
      if (code === "participant_auth") resetSession();
      else {
        setFeedback(code === "cooldown" ? "" : errorText(problem));
        if (action.action === "count" && code === "cooldown" && state) setCheckingLock(state.serverNow);
        const serverError = typeof problem === "object" && problem !== null && "status" in problem && Number(problem.status) >= 500;
        setRetry(!code || code === "network" || serverError ? action : null);
        void refresh();
      }
    } finally { lock.current = false; setBusy(false); }
  }

  if (!player) {
    return page === "cover" ? <Cover onEnter={() => { setFeedback(""); setPage("name"); }} /> :
      <NameForm onJoin={join} onHome={() => setPage("cover")} busy={busy} feedback={feedback} />;
  }
  const legacy = state?.format === 1;
  if (player.lane === "menu") return <Menu player={player} legacy={legacy} onSelect={select} busy={busy || !state} feedback={feedback || error} />;

  const count = player.lane === "count";
  const memory = player.lane === "find";
  const stars = player.lane === "stars";
  const mine = !!state && (count ? state.stage === "count" : memory ? state.stage === "memory" : state.stage === "constellation");
  const endedLabel = count && (state?.stage === "memory" || state?.stage === "constellation") ? "세기" :
    memory && state?.stage === "constellation" ? "외우기" : null;
  const countOpen = mine && state?.phase === "count";
  const findOpen = mine && state?.phase === "find";
  const starsOpen = mine && state?.phase === "race";
  const used = state?.me?.attempts ?? 0;
  const remaining = Math.max(0, 6 - used);
  const submitAnswer = (event: FormEvent) => {
    event.preventDefault();
    if (!state || !/^\d+$/.test(answer.trim()) || !countOpen || retrySeconds > 0 || confirmingAnswerLock || retry || state.me?.countRank) return;
    void submit({ action: "count", room: player.room, round: state.round, answer: Number(answer), requestId: crypto.randomUUID() });
  };
  function tap(x: number, y: number) {
    if (!player || !state || !findOpen || !remaining || retry) return;
    void submit({ action: "tap", room: player.room, round: state.round, x, y, requestId: crypto.randomUUID() });
  }
  const starFound = state?.me?.starFound ?? 0;
  const pending = retry?.action === "starTap" && retry.step !== starFound ? null : retry;
  function observeStar(x: number, y: number) {
    if (!player || !state?.me || !state.race || !starsOpen || pending || starFound >= state.race.targets.length) return;
    void submit({ action: "starTap", room: player.room, round: 6, step: starFound, x, y, requestId: crypto.randomUUID() });
  }
  const answerLocked = busy || !!retry || retrySeconds > 0 || confirmingAnswerLock || !state?.me;
  const retryable = pending && state?.round === pending.round && ((countOpen && !retrySeconds && !confirmingAnswerLock) || findOpen || starsOpen);
  return <main className="p-page p-competition">
    <Mast who={player.name} />
    <section className="p-game">
      <div className="p-game-head">
        <h1>{count ? "정육면체 세기" : memory ? (legacy ? "달라진 그림 찾기" : "달라진 그림 외우기") : "별자리 찾기"}</h1>
        {mine && !stars && (memory || legacy) && <span>{state.stageRound} / {count ? "2문제" : "3판"}</span>}
      </div>
      {!state && <div className="p-wait" role="status"><h2>{error ? "대회에 연결할 수 없습니다." : "대회를 불러오는 중입니다."}</h2>
        {error && <button className="btn secondary" onClick={() => void refresh()}>다시 연결</button>}</div>}
      {state && !mine && <Waiting lane={player.lane} endedLabel={endedLabel} />}
      {state && mine && <>
        {stars && state.race
          ? <StarMap state={state} onObserve={observeStar} disabled={busy || !!pending || !state.me}
              finalBoard={state.phase === "final" ? <ContestBoard state={state} /> : undefined} />
          : <ContestBoard state={state} verticalAxis={count ? verticalAxis : undefined} onTap={memory ? tap : undefined} disabled={busy || !!retry || remaining === 0} />}
        {countOpen && (state.me?.countRank ? <p className="p-your-score" role="status"><strong>{state.me.countRank}등</strong>으로 정답을 맞혔습니다.</p> :
          <form className="p-answer-form" onSubmit={submitAnswer}>
            <label htmlFor="p-answer">정육면체는 모두 몇 개일까요?</label>
            <div className="p-answer-row">
              <button className="btn secondary p-axis" type="button" role="switch" aria-label="세로 회전" aria-checked={verticalAxis}
                onClick={() => setVerticalAxis(v => !v)}><span className="p-axis-track" aria-hidden="true" />{verticalAxis ? "세로 회전" : "가로 회전"}</button>
              <input id="p-answer" className="field" inputMode="numeric" pattern="[0-9]*"
              value={answer} disabled={answerLocked} maxLength={5} autoComplete="off" enterKeyHint="send" onChange={e => setAnswer(e.target.value.replace(/\D/g, ""))} placeholder="개수 입력" />
              <button className="btn" disabled={!answer || answerLocked} type="submit">{retrySeconds > 0 ? `${retrySeconds}초` : confirmingAnswerLock ? "확인 중" : "제출"}</button></div>
          </form>)}
        {memory && state.me && (state.phase === "find" || state.phase === "roundEnd" || state.phase === "memoryResult" || state.phase === "final") &&
          <div className="p-find-stats"><span>이번 판 <strong>{state.me.found.length} / 6</strong></span>
            <span>{findOpen ? <>남은 기회 <strong>{remaining}회</strong></> : <>누적 <strong>{state.me.total} / 18</strong></>}</span></div>}
        {findOpen && remaining === 0 && <p className="p-note">이번 판의 찾기 기회를 모두 사용했습니다.</p>}
        <p className="p-feedback p-game-feedback" role="status">{countOpen && retrySeconds > 0 ? "정답이 아닙니다. 남은 시간이 지나면 다시 입력할 수 있습니다." : stars && !starsOpen ? "" : feedback}</p>
        {!!retryable && pending && <button className="btn secondary" type="button" disabled={busy} onClick={() => void submit(pending)}>다시 전송</button>}
      </>}
      {state && error && <p className="p-note" role="status">연결을 확인하고 있습니다.</p>}
    </section>
    <footer className="p-room-footer"><button className="btn secondary" type="button" onClick={() => void select("menu")} disabled={busy}>게임선택하기</button></footer>
  </main>;
}
