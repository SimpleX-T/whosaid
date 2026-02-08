"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useMiniApp } from "@neynar/react";
import { useGameStore } from "~/lib/store/game-store";
import { usePusherGame } from "~/hooks/usePusherGame";
import { TimerBar } from "~/components/game/TimerBar";
import { QuestionCard } from "~/components/game/QuestionCard";
import { OptionButton } from "~/components/game/OptionButton";
import { Leaderboard } from "~/components/game/Leaderboard";
import { ScorePopup } from "~/components/game/ScorePopup";

interface GameClientProps {
  poolId: number;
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
    selectAnswer,
  } = useGameStore();

  const [showScorePopup, setShowScorePopup] = useState(false);

  useEffect(() => {
    setPoolId(poolId);
    if (fid) setFid(fid);
  }, [poolId, fid, setPoolId, setFid]);

  usePusherGame(poolId);

  const handleAnswer = useCallback(
    async (username: string) => {
      if (selectedAnswer || !currentQuestion || !fid) return;
      selectAnswer(username);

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
    [selectedAnswer, currentQuestion, fid, poolId, timeLeft, selectAnswer],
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
        {/* Header with glow effect during gameplay */}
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
              {/* Animated game icon */}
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

              {/* Animated waiting dots */}
              <div className="flex items-center gap-2 glass rounded-full px-5 py-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="w-2 h-2 rounded-full bg-violet-400"
                      animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        delay: i * 0.2,
                      }}
                    />
                  ))}
                </div>
                <span className="text-xs text-white/50">
                  Waiting for game to start...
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

                {/* Options */}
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
                      disabled={!!selectedAnswer || timeLeft <= 0}
                      onSelect={handleAnswer}
                    />
                  ))}
                </div>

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

              <Leaderboard entries={leaderboard} currentFid={fid} />

              <div className="mt-8">
                <a
                  href="/pools"
                  className="block w-full py-3.5 rounded-2xl font-bold text-white text-center transition-all duration-300 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-600/20 active:scale-[0.98]"
                >
                  Find Another Game
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
