'use client'

import { motion } from 'motion/react'

interface TimerBarProps {
  timeLeft: number
  totalTime: number
}

export function TimerBar({ timeLeft, totalTime }: TimerBarProps) {
  const progress = (timeLeft / totalTime) * 100
  const isUrgent = timeLeft <= 1.5

  const barColor = isUrgent
    ? 'from-red-500 to-rose-500'
    : progress > 50
      ? 'from-emerald-400 to-teal-400'
      : 'from-amber-400 to-orange-400'

  return (
    <div className="w-full">
      <div className="w-full h-2.5 bg-white/[0.06] rounded-full overflow-hidden backdrop-blur-sm">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
          initial={{ width: '100%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.1, ease: 'linear' }}
          style={{
            boxShadow: isUrgent
              ? '0 0 16px rgba(239, 68, 68, 0.5)'
              : '0 0 12px rgba(52, 211, 153, 0.3)',
          }}
        />
      </div>
      <div className="text-center mt-2">
        <span
          className={`text-base font-mono font-black tracking-wide ${
            isUrgent ? 'text-red-400' : 'text-white/60'
          }`}
        >
          {timeLeft.toFixed(1)}s
        </span>
      </div>
    </div>
  )
}
