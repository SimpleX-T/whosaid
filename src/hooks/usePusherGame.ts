'use client'

import { useEffect, useRef } from 'react'
import { getPusherClient } from '~/lib/pusher'
import { useGameStore } from '~/lib/store/game-store'
import type { QuestionData, RevealData } from '~/lib/store/game-store'

/**
 * Custom hook that connects to Pusher and handles real-time game events.
 * Manages the game lifecycle: question → answer → reveal → next question.
 */
export function usePusherGame(poolId: number | null) {
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const {
    setQuestion,
    setReveal,
    setPhase,
    setTimeLeft,
    setConnected,
    phase,
    selectedAnswer,
    currentQuestion,
  } = useGameStore()

  useEffect(() => {
    if (!poolId) return

    const pusher = getPusherClient()
    const channel = pusher.subscribe(`pool-${poolId}`)

    channel.bind('pusher:subscription_succeeded', () => {
      setConnected(true)
    })

    // Game started
    channel.bind('game-started', () => {
      setPhase('lobby')
    })

    // New question received
    channel.bind('question', (data: QuestionData) => {
      setQuestion(data)
      startTimer(data.timeLimit)
    })

    // Answer revealed
    channel.bind('reveal', (data: RevealData) => {
      stopTimer()
      setReveal(data)
    })

    // Game ended
    channel.bind('game-ended', () => {
      stopTimer()
      setPhase('finished')
    })

    return () => {
      stopTimer()
      channel.unbind_all()
      pusher.unsubscribe(`pool-${poolId}`)
      setConnected(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolId])

  const startTimer = (duration: number) => {
    stopTimer()
    let timeLeft = duration

    timerRef.current = setInterval(() => {
      timeLeft -= 0.1
      setTimeLeft(timeLeft)

      if (timeLeft <= 0) {
        stopTimer()
      }
    }, 100)
  }

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  return { phase, selectedAnswer, currentQuestion }
}
