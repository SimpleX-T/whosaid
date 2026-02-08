import OpenAI from 'openai'
import { prisma } from '~/lib/db'

export interface KOLOption {
  fid: number
  username: string
  displayName: string
  pfpUrl: string | null
}

export interface GeneratedQuestion {
  id: string
  text: string
  correctAnswer: string
  correctKOL: KOLOption
  options: KOLOption[]
  difficulty: string
  timestamp: number
}

export class QuestionGenerator {
  private openai: OpenAI

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  }

  /**
   * Generate a quiz question by:
   * 1. Picking a random KOL from the database
   * 2. Fetching their recent casts from Neynar
   * 3. Using OpenAI to generate an impersonation
   * 4. Selecting 3 distractors
   */
  async generate(difficulty: string = 'medium'): Promise<GeneratedQuestion> {
    // Get all KOLs from database
    const kols = await prisma.kOL.findMany()

    if (kols.length < 4) {
      throw new Error('Need at least 4 KOLs in database to generate questions')
    }

    // Select the correct KOL based on difficulty
    const correctKOL = this.selectKOL(kols, difficulty)

    // Fetch recent casts
    const recentCasts = await this.fetchRecentCasts(correctKOL.fid)

    // Generate impersonation using OpenAI
    const impersonation = await this.generateImpersonation(
      correctKOL,
      recentCasts,
      difficulty
    )

    // Select 3 distractors
    const distractors = this.selectDistractors(correctKOL, kols, 3)

    // Shuffle all options
    const allOptions = this.shuffle([
      {
        fid: correctKOL.fid,
        username: correctKOL.username,
        displayName: correctKOL.displayName,
        pfpUrl: correctKOL.pfpUrl,
      },
      ...distractors.map((k) => ({
        fid: k.fid,
        username: k.username,
        displayName: k.displayName,
        pfpUrl: k.pfpUrl,
      })),
    ])

    return {
      id: this.generateId(),
      text: impersonation,
      correctAnswer: correctKOL.username,
      correctKOL: {
        fid: correctKOL.fid,
        username: correctKOL.username,
        displayName: correctKOL.displayName,
        pfpUrl: correctKOL.pfpUrl,
      },
      options: allOptions,
      difficulty,
      timestamp: Date.now(),
    }
  }

  private selectKOL(
    kols: Array<{ fid: number; username: string; displayName: string; pfpUrl: string | null; difficulty: string }>,
    difficulty: string
  ) {
    // Filter by difficulty, fall back to all if none match
    const filtered = kols.filter((k) => k.difficulty === difficulty)
    const pool = filtered.length >= 4 ? filtered : kols
    return pool[Math.floor(Math.random() * pool.length)]
  }

  private selectDistractors(
    correct: { fid: number },
    allKols: Array<{ fid: number; username: string; displayName: string; pfpUrl: string | null }>,
    count: number
  ) {
    const others = allKols.filter((k) => k.fid !== correct.fid)
    const shuffled = this.shuffle(others)
    return shuffled.slice(0, count)
  }

  private async generateImpersonation(
    kol: { username: string; displayName: string },
    recentCasts: string[],
    difficulty: string
  ): Promise<string> {
    const difficultyInstructions = {
      easy: 'Make it very characteristic and easy to identify. Include their catchphrases or well-known opinions.',
      medium:
        'Make it moderately characteristic. Use their general style but avoid obvious catchphrases.',
      hard: 'Make it subtle and hard to identify. Use their general tone but avoid any obvious markers.',
    }

    const prompt = `You are impersonating the Farcaster user "${kol.displayName}" (@${kol.username}).

Here are their recent posts for style reference:
${recentCasts.map((c, i) => `${i + 1}. "${c}"`).join('\n')}

Generate a single short statement (1-2 sentences max) that ${kol.displayName} would plausibly say.
It should sound like something they'd actually post on Farcaster.
${difficultyInstructions[difficulty as keyof typeof difficultyInstructions] || difficultyInstructions.medium}

IMPORTANT:
- Do NOT use their name or username in the statement
- Do NOT use quotation marks
- Return ONLY the statement text, nothing else
- Keep it under 280 characters`

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.85,
      max_tokens: 150,
    })

    return response.choices[0].message.content?.trim() || 'Building in public is the way.'
  }

  async fetchRecentCasts(fid: number): Promise<string[]> {
    try {
      const response = await fetch(
        `https://api.neynar.com/v2/farcaster/feed/user/${fid}?limit=10`,
        {
          headers: {
            'x-api-key': process.env.NEYNAR_API_KEY!,
          },
        }
      )

      if (!response.ok) {
        console.error(`Neynar API error: ${response.status}`)
        return ['Building something cool today.']
      }

      const data = await response.json()
      return (data.casts || [])
        .filter((c: { text: string }) => c.text && c.text.length > 10)
        .map((c: { text: string }) => c.text)
        .slice(0, 10)
    } catch (error) {
      console.error('Error fetching casts:', error)
      return ['Building something cool today.']
    }
  }

  private shuffle<T>(array: T[]): T[] {
    const newArray = [...array]
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
    }
    return newArray
  }

  private generateId(): string {
    return `q_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }
}
