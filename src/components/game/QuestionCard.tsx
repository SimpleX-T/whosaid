'use client'

import { motion } from 'motion/react'

interface QuestionCardProps {
  text: string
  questionNumber: number
  totalQuestions: number
}

export function QuestionCard({ text, questionNumber, totalQuestions }: QuestionCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="relative"
    >
      {/* Top badges */}
      <div className="flex justify-between items-center mb-3 px-1">
        <span className="text-[11px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-3 py-1 rounded-full">
          Q{questionNumber}/{totalQuestions}
        </span>
        <span className="text-[11px] text-white/30 font-medium">Who said this?</span>
      </div>

      {/* Quote card */}
      <div className="relative overflow-hidden rounded-2xl">
        {/* Gradient accent top */}
        <div className="h-[2px] bg-gradient-to-r from-violet-500 via-purple-500 to-pink-500" />

        <div className="glass-strong p-6 relative">
          {/* Quote marks */}
          <div className="absolute top-3 left-4 text-5xl bg-gradient-to-br from-violet-400/20 to-pink-400/20 text-gradient font-serif leading-none select-none">
            &ldquo;
          </div>

          <p className="text-white text-lg leading-relaxed pl-7 pr-2 italic font-medium">
            {text}
          </p>

          <div className="absolute bottom-2 right-4 text-5xl bg-gradient-to-br from-violet-400/20 to-pink-400/20 text-gradient font-serif leading-none select-none">
            &rdquo;
          </div>
        </div>
      </div>
    </motion.div>
  )
}
