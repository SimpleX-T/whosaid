/**
 * AnswerMatcher provides fuzzy matching for user answers against correct KOL names.
 * Handles typos, partial names, and various input formats.
 */
export class AnswerMatcher {
  /**
   * Check if the user's selected answer matches the correct answer.
   * Since this is a multiple-choice game, we primarily do exact matching
   * on the option ID/username, but also support fuzzy matching for
   * free-text scenarios.
   */
  isCorrect(userAnswer: string, correctAnswer: string): boolean {
    const normalize = (s: string) => s.toLowerCase().trim().replace(/@/g, '')
    const userNorm = normalize(userAnswer)
    const correctNorm = normalize(correctAnswer)

    // 1. Exact match
    if (userNorm === correctNorm) return true

    // 2. Substring match (handles "jesse" → "jesse pollak")
    if (correctNorm.includes(userNorm) && userNorm.length >= 3) {
      return true
    }

    // 3. First name match
    const userFirst = userNorm.split(/[\s._-]/)[0]
    const correctFirst = correctNorm.split(/[\s._-]/)[0]
    if (userFirst === correctFirst && userFirst.length >= 3) {
      return true
    }

    // 4. Levenshtein distance for typo tolerance
    const distance = this.levenshteinDistance(userNorm, correctNorm)
    const threshold = Math.max(2, Math.floor(correctNorm.length * 0.2))
    if (distance <= threshold) return true

    return false
  }

  private levenshteinDistance(a: string, b: string): number {
    const matrix: number[][] = []

    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i]
    }
    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j
    }

    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1]
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1 // deletion
          )
        }
      }
    }

    return matrix[b.length][a.length]
  }
}

/**
 * Calculate points based on how quickly the user answered.
 * Faster answers earn more points.
 */
export function calculatePoints(timeLeftSeconds: number, totalTime: number = 5): number {
  const ratio = timeLeftSeconds / totalTime
  if (ratio > 0.8) return 1000
  if (ratio > 0.6) return 800
  if (ratio > 0.4) return 600
  if (ratio > 0.2) return 400
  return 200
}
