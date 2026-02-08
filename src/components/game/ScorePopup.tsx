'use client'

import { motion, AnimatePresence } from 'motion/react'

interface ScorePopupProps {
  points: number
  isCorrect: boolean
  show: boolean
}

export function ScorePopup({ points, isCorrect, show }: ScorePopupProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.6 }}
          animate={{ opacity: 1, y: -40, scale: 1 }}
          exit={{ opacity: 0, y: -80, scale: 0.8 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="fixed top-1/3 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
        >
          <div
            className={`
              text-5xl font-black tracking-tight
              ${isCorrect
                ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-gradient'
                : 'bg-gradient-to-r from-red-400 to-rose-400 text-gradient'
              }
            `}
            style={{
              textShadow: isCorrect
                ? '0 0 40px rgba(52,211,153,0.4)'
                : '0 0 40px rgba(239,68,68,0.4)',
            }}
          >
            {isCorrect ? `+${points}` : 'Wrong!'}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
