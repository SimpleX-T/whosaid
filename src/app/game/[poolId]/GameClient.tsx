"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useMiniApp } from "@neynar/react";
import { useGameStore } from "~/lib/store/game-store";
import { TimerBar } from "~/components/game/TimerBar";
import { QuestionCard } from "~/components/game/QuestionCard";
import { OptionButton } from "~/components/game/OptionButton";
import { Leaderboard } from "~/components/game/Leaderboard";
import { ScorePopup } from "~/components/game/ScorePopup";

interface GameClientProps {
  poolId: number;
}

/** How often we poll /api/game/state during an active game (ms) */
const POLL_INTERVAL_ACTIVE = 2000;
/** How often we poll during lobby (ms) */
const POLL_INTERVAL_LOBBY = 3000;

interface ServerQuestion {
  id: number;
  questionNumber: number;
  totalQuestions: number;
  text: string;
  options: Array<{ fid: number; username: string; displayName: string; pfpUrl: string | null }>;
  remainingTime: number;
  timeLimit: number;
}

interface ServerReveal {
  questionId: number;
  questionNumber: number;
  totalQuestions: number;
  correctAnswer: string;
  correctKOL: { fid: number; username: string; displayName: string; pfpUrl: string | null };
  leaderboard: Array<{ fid: number; username: string | null; score: number; pfpUrl: string | null }>;
}

interface PollResponse {
  pool: {
    id: number;
    status: string;
    startTime: string;
    playerCount: number;
  };
  gamePhase: "lobby" | "question" | "revealing" | "finished";
  question: ServerQuestion | null;
  reveal: ServerReveal | null;
  leaderboard: Array<{ fid: number; username: string | null; score: number; pfpUrl: string | null }>;
  countdown: number | null;
  error: string | null;
}

export default function GameClient({ poolId }: GameClientProps) {
  const { context } = useMiniApp();
  const fid = context?.user?.fid ?? null;

  const {
    phase,
    currentQuestion,
    selectedAnswer,
    timeLeft,
    score,
    questionNumber,
    totalQuestions,
    lastReveal,
    wasCorrect,
    pointsEarned,
    leaderboard,
    setPoolId,
    setFid,
    setQuestion,
    setTimeLeft,
    setPhase,
    setReveal,
    setLeaderboard,
    setScore,
    selectAnswer,
  } = useGameStore();

  const [showScorePopup, setShowScorePopup] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [poolStatus, setPoolStatus] = useState<string | null>(null);
  const [poolPlayerCount, setPoolPlayerCount] = useState<number | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Track the last question ID we've applied to avoid re-triggering setQuestion
  const lastAppliedQuestionId = useRef<number | null>(null);
  const lastAppliedRevealId = useRef<number | null>(null);
  // Ref for the server-synced time (used by the smooth countdown)
  const serverTimeRef = useRef<number>(5);

  useEffect(() => {
    setPoolId(poolId);
    if (fid) setFid(fid);
  }, [poolId, fid, setPoolId, setFid]);

  const fetchGameState = useCallback(async () => {
    try {
      const res = await fetch(`/api/game/state?poolId=${poolId}`);
      if (!res.ok) return;
      const data: PollResponse = await res.json();

      setPoolStatus(data.pool?.status ?? null);
      setPoolPlayerCount(data.pool?.playerCount ?? null);
      setCountdown(data.countdown);
      setServerError(data.error ?? null);

      // Update leaderboard
      if (Array.isArray(data.leaderboard)) {
        setLeaderboard(data.leaderboard);
        const me = fid
          ? data.leaderboard.find((entry) => entry.fid === fid)
          : null;
        if (me?.score !== undefined) {
          setScore(me.score);
        }
      }

      // Drive phase transitions from server response
      if (data.gamePhase === "question" && data.question) {
        const q = data.question;
        // Only apply setQuestion for NEW questions (resets selection, etc.)
        if (lastAppliedQuestionId.current !== q.id) {
          lastAppliedQuestionId.current = q.id;
          lastAppliedRevealId.current = null;
          setQuestion({
            questionId: q.id,
            questionNumber: q.questionNumber,
            totalQuestions: q.totalQuestions,
            text: q.text,
            options: q.options,
            timeLimit: q.timeLimit,
          });
        }
        // Sync authoritative time from server
        serverTimeRef.current = q.remainingTime;
        setTimeLeft(q.remainingTime);
      } else if (data.gamePhase === "revealing" && data.reveal) {
        if (lastAppliedRevealId.current !== data.reveal.questionId) {
          lastAppliedRevealId.current = data.reveal.questionId;
          setReveal({
            questionId: data.reveal.questionId,
            correctAnswer: data.reveal.correctAnswer,
            correctKOL: data.reveal.correctKOL,
            leaderboard: data.reveal.leaderboard,
          });
        }
      } else if (data.gamePhase === "finished") {
        setPhase("finished");
      } else if (data.gamePhase === "lobby") {
        if (phase !== "question" && phase !== "revealing") {
          setPhase("lobby");
        }
      }
    } catch (error) {
      console.error("Failed to fetch game state:", error);
    }
  }, [poolId, fid, phase, setLeaderboard, setScore, setQuestion, setTimeLeft, setReveal, setPhase]);

  // Poll the server
  useEffect(() => {
    fetchGameState();
    const interval = setInterval(
      fetchGameState,
      phase === "lobby" ? POLL_INTERVAL_LOBBY : POLL_INTERVAL_ACTIVE
    );
    return () => clearInterval(interval);
  }, [fetchGameState, phase]);

  // Smooth client-side countdown (ticks every 100ms for buttery animation)
  useEffect(() => {
    if (phase !== "question") return;
    const tick = setInterval(() => {
      setTimeLeft(Math.max(0, timeLeft - 0.1));
    }, 100);
    return () => clearInterval(tick);
  }, [phase, timeLeft, setTimeLeft]);

  // Submit or update answer on the server
  const submitAnswerToServer = useCallback(
    async (username: string) => {
      if (!currentQuestion || !fid) return;
      try {
        await fetch("/api/game/submit-answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            poolId,
            fid,
            questionId: currentQuestion.questionId,
            answer: username,
            timeElapsed: currentQuestion.timeLimit - timeLeft,
          }),
        });
      } catch (error) {
        console.error("Failed to submit answer:", error);
      }
    },
    [currentQuestion, fid, poolId, timeLeft],
  );

  // Handle selecting (or changing) an answer
  const handleAnswer = useCallback(
    (username: string) => {
      if (!currentQuestion || !fid || timeLeft <= 0) return;
      // Allow changing: if same answer tapped, do nothing
      if (selectedAnswer === username) return;
      selectAnswer(username);
      submitAnswerToServer(username);
    },
    [currentQuestion, fid, timeLeft, selectedAnswer, selectAnswer, submitAnswerToServer],
  );

  useEffect(() => {
    if (phase === "revealing" && wasCorrect !== null) {
      setShowScorePopup(true);
      const timeout = setTimeout(() => setShowScorePopup(false), 1500);
      return () => clearTimeout(timeout);
    }
  }, [phase, wasCorrect]);

  return (
    <div className="min-h-screen bg-[#08080d] text-white relative overflow-hidden">
      {/* Enhanced Background */}
      <div className="absolute inset-0 bg-grid pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-violet-600/15 rounded-full blur-[120px]" />
        <div className="absolute bottom-10 -right-10 w-[300px] h-[300px] bg-teal-500/10 rounded-full blur-[100px]" />
        <div className="absolute top-1/3 -left-10 w-[250px] h-[250px] bg-pink-500/8 rounded-full blur-[80px]" />
      </div>

      {/* Floating particles during active game */}
      {(phase === "question" || phase === "revealing") && (
        <div className="particles">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${15 + i * 15}%`,
                animationDelay: `${i * 0.7}s`,
                background:
                  i % 2 === 0
                    ? "rgba(139, 92, 246, 0.4)"
                    : "rgba(20, 184, 166, 0.4)",
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 max-w-md mx-auto px-5 py-5">
        {/* Header */}
        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-2.5 h-2.5 rounded-full ${phase === "question" ? "bg-emerald-400 pulse-glow" : "bg-emerald-400"} animate-pulse shadow-lg shadow-emerald-400/30`}
            />
            <span className="text-xs text-white/40 font-medium">
              Pool #{poolId}
            </span>
          </div>
          <div
            className={`glass rounded-full px-4 py-1.5 flex items-center gap-1.5 ${phase !== "lobby" ? "border-glow" : ""}`}
          >
            <span className="text-[10px] text-white/30">Score</span>
            <span className="text-sm font-mono font-black bg-gradient-to-r from-violet-300 to-pink-300 text-gradient">
              {score.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Score popup */}
        <ScorePopup
          points={pointsEarned}
          isCorrect={!!wasCorrect}
          show={showScorePopup}
        />

        {/* Phases */}
        <AnimatePresence mode="wait">
          {phase === "lobby" && (
            <motion.div
              key="lobby"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="w-24 h-24 rounded-3xl gradient-violet flex items-center justify-center mb-6 shadow-2xl shadow-violet-600/30 border border-white/10"
              >
                <span className="text-4xl">🎭</span>
              </motion.div>
              <h2 className="text-2xl font-black mb-2 neon-violet">
                Get Ready!
              </h2>
              <p className="text-white/40 text-sm text-center max-w-[260px] mb-6">
                AI-generated quotes are coming. Guess which KOL said each one to
                win ETH!
              </p>

              <div className="flex items-center gap-2 glass rounded-full px-5 py-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className={`w-2 h-2 rounded-full ${serverError ? "bg-red-400" : "bg-violet-400"}`}
                      animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        delay: i * 0.2,
                      }}
                    />
                  ))}
                </div>
                <span className={`text-xs ${serverError ? "text-red-300" : "text-white/50"}`}>
                  {formatLobbyStatus(countdown, poolStatus, poolPlayerCount, serverError)}
                </span>
              </div>
            </motion.div>
          )}

          {(phase === "question" || phase === "revealing") &&
            currentQuestion && (
              <motion.div
                key={`q-${currentQuestion.questionId}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {/* Timer */}
                {phase === "question" && (
                  <div className="mb-5">
                    <TimerBar
                      timeLeft={timeLeft}
                      totalTime={currentQuestion.timeLimit}
                    />
                  </div>
                )}

                {/* Question */}
                <div className="mb-5">
                  <QuestionCard
                    text={currentQuestion.text}
                    questionNumber={questionNumber}
                    totalQuestions={totalQuestions}
                  />
                </div>

                {/* Options - can change answer until time runs out */}
                <div className="grid grid-cols-1 gap-2.5 mb-6">
                  {currentQuestion.options.map((option, i) => (
                    <OptionButton
                      key={option.fid}
                      option={option}
                      index={i}
                      isSelected={selectedAnswer === option.username}
                      isCorrect={
                        phase === "revealing" && lastReveal
                          ? option.username === lastReveal.correctAnswer
                          : null
                      }
                      isRevealed={phase === "revealing"}
                      disabled={phase === "revealing" || timeLeft <= 0}
                      onSelect={handleAnswer}
                    />
                  ))}
                </div>

                {/* Hint that you can change */}
                {phase === "question" && selectedAnswer && timeLeft > 0 && (
                  <p className="text-center text-[10px] text-white/25 -mt-3 mb-4">
                    Tap another option to change your answer
                  </p>
                )}

                {/* Leaderboard (compact during game) */}
                {phase === "revealing" && leaderboard.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <Leaderboard
                      entries={leaderboard}
                      currentFid={fid}
                      compact
                    />
                  </motion.div>
                )}
              </motion.div>
            )}

          {phase === "finished" && (
            <FinishedPhase
              poolId={poolId}
              fid={fid}
              score={score}
              leaderboard={leaderboard}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function FinishedPhase({
  poolId,
  fid,
  score,
  leaderboard,
}: {
  poolId: number;
  fid: number | null;
  score: number;
  leaderboard: Array<{ fid: number; username: string | null; score: number; pfpUrl: string | null }>;
}) {
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [prizeStatus, setPrizeStatus] = useState<"loading" | "claimable" | "distributed" | "no-prize">("loading");
  const [myPrize, setMyPrize] = useState<string | null>(null);

  // Check prize status on mount
  useEffect(() => {
    fetch(`/api/game/claim-prize?poolId=${poolId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.distributed && data.txHash) {
          setTxHash(data.txHash);
          setPrizeStatus("distributed");
        } else if (
          data.gameFinished &&
          parseFloat(data.prizePool || "0") > 0 &&
          fid &&
          data.winners?.some((w: { fid: number }) => w.fid === fid)
        ) {
          setPrizeStatus("claimable");
          const me = data.winners.find((w: { fid: number }) => w.fid === fid);
          if (me) setMyPrize(me.prize);
        } else {
          setPrizeStatus("no-prize");
        }
      })
      .catch(() => setPrizeStatus("no-prize"));
  }, [poolId, fid]);

  const handleClaim = async () => {
    if (!fid) return;
    setClaiming(true);
    setClaimError(null);

    try {
      const res = await fetch("/api/game/claim-prize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poolId, fid }),
      });

      const result = await res.json();

      if (!res.ok) {
        setClaimError(result.error || "Failed to claim prize");
        return;
      }

      setTxHash(result.txHash);
      setPrizeStatus("distributed");
    } catch {
      setClaimError("Network error. Please try again.");
    } finally {
      setClaiming(false);
    }
  };

  const explorerUrl = txHash ? `https://basescan.org/tx/${txHash}` : null;

  return (
    <motion.div
      key="finished"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="py-8"
    >
      <div className="text-center mb-8">
        <div className="w-20 h-20 rounded-2xl gradient-amber mx-auto mb-4 flex items-center justify-center text-4xl shadow-lg shadow-amber-600/20">
          🏆
        </div>
        <h2 className="text-2xl font-black mb-2">Game Over!</h2>
        <p className="text-white/40">
          Final score:{" "}
          <span className="font-bold bg-gradient-to-r from-violet-300 to-pink-300 text-gradient">
            {score.toLocaleString()}
          </span>
        </p>
      </div>

      {/* Prize Claim Section */}
      {prizeStatus === "distributed" && txHash && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl border border-emerald-500/20 overflow-hidden mb-6"
        >
          <div className="h-[2px] bg-gradient-to-r from-emerald-400 to-teal-400" />
          <div className="p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-base">
                ✅
              </div>
              <div>
                <div className="text-sm font-bold text-emerald-300">Prizes Distributed</div>
                <div className="text-[10px] text-white/30">Sent to winner wallets on Base</div>
              </div>
            </div>
            <a
              href={explorerUrl!}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 mt-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-colors"
            >
              <span className="text-[10px] text-white/40 font-mono truncate flex-1">
                {txHash.slice(0, 10)}...{txHash.slice(-8)}
              </span>
              <span className="text-[10px] text-violet-400 font-semibold flex-shrink-0">
                View on BaseScan →
              </span>
            </a>
          </div>
        </motion.div>
      )}

      {prizeStatus === "claimable" && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl border border-amber-500/20 overflow-hidden mb-6"
        >
          <div className="h-[2px] bg-gradient-to-r from-amber-400 to-orange-400" />
          <div className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 flex items-center justify-center text-base">
                💰
              </div>
              <div className="flex-1">
                <div className="text-sm font-bold text-amber-300">You Won!</div>
                <div className="text-[10px] text-white/30">
                  Prize:{" "}
                  <span className="text-emerald-400 font-bold">{myPrize} ETH</span>
                  {" "}— claim to your wallet
                </div>
              </div>
            </div>
            <button
              onClick={handleClaim}
              disabled={claiming}
              className="w-full py-3 rounded-xl font-bold text-sm text-white transition-all
                bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400
                shadow-lg shadow-amber-500/20 active:scale-[0.98]
                disabled:opacity-50 disabled:cursor-not-allowed
                flex items-center justify-center gap-2"
            >
              {claiming ? (
                <>
                  <div className="spinner h-4 w-4" />
                  Distributing on-chain...
                </>
              ) : (
                <>💸 Claim Prize</>
              )}
            </button>
            {claimError && (
              <p className="text-red-400 text-[10px] mt-2 text-center">{claimError}</p>
            )}
          </div>
        </motion.div>
      )}

      <Leaderboard entries={leaderboard} currentFid={fid} />

      <div className="mt-8 space-y-3">
        <a
          href={`/results/${poolId}`}
          className="block w-full py-3.5 rounded-2xl font-bold text-white text-center transition-all duration-300 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-600/20 active:scale-[0.98]"
        >
          View Full Results
        </a>
        <a
          href="/pools"
          className="block w-full py-3 rounded-2xl font-semibold text-sm text-white/60 text-center transition-all glass hover:bg-white/[0.08] border border-white/5"
        >
          Find Another Game
        </a>
      </div>
    </motion.div>
  );
}

function formatLobbyStatus(
  countdown: number | null,
  poolStatus: string | null,
  playerCount: number | null,
  serverError: string | null
): string {
  if (serverError) {
    if (serverError.includes('KOLs')) return "Error: KOLs not seeded. Run: bun run db:seed";
    if (serverError.includes('Gemini') || serverError.includes('API')) return "Error: AI service unavailable";
    return `Error: ${serverError}`;
  }

  if (poolStatus === "STARTED") {
    return "Loading questions...";
  }

  if (countdown !== null && countdown > 0) {
    const minutes = Math.floor(countdown / 60);
    const seconds = countdown % 60;
    if (minutes > 60) return `Starts in ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
    if (minutes > 0) return `Starts in ${minutes}m ${seconds}s`;
    return `Starts in ${seconds}s`;
  }

  if (poolStatus === "OPEN") {
    return playerCount && playerCount >= 1
      ? "Starting soon..."
      : "Waiting for players...";
  }

  return "Loading...";
}
