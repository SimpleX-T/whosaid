'use client'

import { motion } from 'motion/react'
import type { KOLOption } from '~/lib/store/game-store'

interface OptionButtonProps {
  option: KOLOption
  index: number
  isSelected: boolean
  isCorrect: boolean | null
  isRevealed: boolean
  disabled: boolean
  onSelect: (username: string) => void
}

const OPTION_ACCENTS = [
  'from-violet-500 to-indigo-500',
  'from-teal-500 to-emerald-500',
  'from-pink-500 to-rose-500',
  'from-blue-500 to-cyan-500',
]

export function OptionButton({
  option,
  index,
  isSelected,
  isCorrect,
  isRevealed,
  disabled,
  onSelect,
}: OptionButtonProps) {
  const getStyles = () => {
    if (!isRevealed) {
      return isSelected
        ? 'border-violet-500/60 bg-violet-500/10 shadow-lg shadow-violet-500/10'
        : 'border-white/[0.06] hover:border-white/15 hover:bg-white/[0.04]'
    }
    if (isCorrect)
      return 'border-emerald-500/60 bg-emerald-500/10 shadow-lg shadow-emerald-500/10'
    if (isSelected && !isCorrect)
      return 'border-red-500/60 bg-red-500/10 shadow-lg shadow-red-500/10'
    return 'border-white/[0.03] opacity-40'
  }

  return (
    <motion.button
      initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.07, duration: 0.3 }}
      whileTap={!disabled ? { scale: 0.97 } : undefined}
      onClick={() => !disabled && onSelect(option.username)}
      disabled={disabled}
      className={`
        w-full p-3.5 rounded-2xl border transition-all duration-200
        ${getStyles()}
        ${disabled ? 'cursor-default' : 'cursor-pointer'}
      `}
    >
      <div className="flex items-center gap-3">
        {/* Avatar with gradient ring */}
        <div className="relative flex-shrink-0">
          <div
            className={`w-11 h-11 rounded-xl overflow-hidden bg-gradient-to-br ${OPTION_ACCENTS[index % OPTION_ACCENTS.length]} p-[2px]`}
          >
            <div className="w-full h-full rounded-[10px] overflow-hidden bg-[#0d0d14]">
              {option.pfpUrl ? (
                <img
                  src={option.pfpUrl}
                  alt={option.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/40 text-sm font-bold bg-white/5">
                  {option.displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Name */}
        <div className="text-left flex-1 min-w-0">
          <div className="font-bold text-white text-sm truncate">
            {option.displayName}
          </div>
          <div className="text-[11px] text-white/30 truncate">@{option.username}</div>
        </div>

        {/* Reveal status */}
        {isRevealed && isCorrect && (
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 400 }}
            className="w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center"
          >
            <span className="text-emerald-400 text-sm font-bold">✓</span>
          </motion.div>
        )}
        {isRevealed && isSelected && !isCorrect && (
          <motion.div
            initial={{ scale: 0, rotate: 180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 400 }}
            className="w-7 h-7 rounded-full bg-red-500/20 flex items-center justify-center"
          >
            <span className="text-red-400 text-sm font-bold">✗</span>
          </motion.div>
        )}
      </div>
    </motion.button>
  )
}
