import { create } from 'zustand'

export interface KOLOption {
  fid: number
  username: string
  displayName: string
  pfpUrl: string | null
}

export interface QuestionData {
  questionId: number
  questionNumber: number
  totalQuestions: number
  text: string
  options: KOLOption[]
  timeLimit: number
}

export interface LeaderboardEntry {
  fid: number
  username: string | null
  score: number
  pfpUrl: string | null
  isAgent?: boolean
}

export interface RevealData {
  questionId: number
  correctAnswer: string
  correctKOL: KOLOption
  leaderboard: LeaderboardEntry[]
}

export type GamePhase =
  | 'lobby' // Waiting for game to start
  | 'question' // Question is active, timer counting
  | 'revealing' // Answer revealed, showing result
  | 'finished' // Game is over

interface GameState {
  // Connection
  poolId: number | null
  fid: number | null
  isConnected: boolean

  // Game state
  phase: GamePhase
  currentQuestion: QuestionData | null
  selectedAnswer: string | null
  timeLeft: number
  score: number
  questionNumber: number
  totalQuestions: number

  // Reveal state
  lastReveal: RevealData | null
  wasCorrect: boolean | null
  pointsEarned: number

  // Leaderboard
  leaderboard: LeaderboardEntry[]

  // Actions
  setPoolId: (poolId: number) => void
  setFid: (fid: number) => void
  setConnected: (connected: boolean) => void
  setPhase: (phase: GamePhase) => void
  setQuestion: (question: QuestionData) => void
  selectAnswer: (answer: string) => void
  setTimeLeft: (time: number) => void
  setReveal: (reveal: RevealData) => void
  setScore: (score: number) => void
  setLeaderboard: (leaderboard: LeaderboardEntry[]) => void
  resetGame: () => void
}

export const useGameStore = create<GameState>((set) => ({
  // Initial state
  poolId: null,
  fid: null,
  isConnected: false,
  phase: 'lobby',
  currentQuestion: null,
  selectedAnswer: null,
  timeLeft: 5,
  score: 0,
  questionNumber: 0,
  totalQuestions: 10,
  lastReveal: null,
  wasCorrect: null,
  pointsEarned: 0,
  leaderboard: [],

  // Actions
  setPoolId: (poolId) => set({ poolId }),
  setFid: (fid) => set({ fid }),
  setConnected: (connected) => set({ isConnected: connected }),
  setPhase: (phase) => set({ phase }),

  setQuestion: (question) =>
    set({
      currentQuestion: question,
      phase: 'question',
      selectedAnswer: null,
      timeLeft: question.timeLimit,
      questionNumber: question.questionNumber,
      totalQuestions: question.totalQuestions,
      wasCorrect: null,
      pointsEarned: 0,
    }),

  selectAnswer: (answer) => set({ selectedAnswer: answer }),

  setTimeLeft: (time) => set({ timeLeft: Math.max(0, time) }),

  setReveal: (reveal) =>
    set((state) => {
      const wasCorrect = state.selectedAnswer === reveal.correctAnswer
      const pointsEarned = wasCorrect ? calculatePoints(state.timeLeft) : 0
      return {
        lastReveal: reveal,
        phase: 'revealing',
        wasCorrect,
        pointsEarned,
        score: state.score + pointsEarned,
        leaderboard: reveal.leaderboard,
      }
    }),

  setScore: (score) => set({ score }),
  setLeaderboard: (leaderboard) => set({ leaderboard }),

  resetGame: () =>
    set({
      phase: 'lobby',
      currentQuestion: null,
      selectedAnswer: null,
      timeLeft: 5,
      score: 0,
      questionNumber: 0,
      lastReveal: null,
      wasCorrect: null,
      pointsEarned: 0,
      leaderboard: [],
    }),
}))

function calculatePoints(timeLeft: number): number {
  if (timeLeft > 4) return 1000
  if (timeLeft > 3) return 800
  if (timeLeft > 2) return 600
  if (timeLeft > 1) return 400
  return 200
}
