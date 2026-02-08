import { GoogleGenerativeAI } from '@google/generative-ai'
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

/**
 * Fallback quotes keyed by KOL username.
 * Used when OpenAI is unavailable (quota exceeded, no key, etc.).
 * Each KOL has multiple quotes so games stay varied.
 */
const FALLBACK_QUOTES: Record<string, string[]> = {
  'dwr.eth': [
    'The future of social is decentralized. We\'re just getting started.',
    'Ship fast, iterate faster. That\'s how you win.',
    'Protocols > Platforms. Every time.',
    'The best communities are built one conversation at a time.',
    'If you\'re not building on open protocols, you\'re building on borrowed time.',
  ],
  'v': [
    'Decentralized identity is the foundation for everything we\'re building.',
    'The protocol should be boring. The apps should be exciting.',
    'Think in decades, not quarters. Infrastructure takes time.',
    'Sufficiently decentralized means nobody can take it away from you.',
    'Open protocols create permissionless innovation at every layer.',
  ],
  'jessepollak': [
    'Base is for everyone. Come build with us.',
    'Onchain is the next online. We\'re bringing a billion users.',
    'Making crypto accessible isn\'t optional, it\'s the whole point.',
    'Every day I wake up more bullish on Ethereum and Layer 2s.',
    'The best way to bring people onchain is to build things they actually want to use.',
  ],
  'nonlinear.eth': [
    'The intersection of art and technology is where magic happens.',
    'Creativity on-chain unlocks entirely new business models.',
    'The best NFT projects tell stories that evolve with their communities.',
    'Web3 is giving creators the ownership they always deserved.',
    'Culture moves faster than code. Ship art daily.',
  ],
  'ted': [
    'Great products solve real problems. Everything else is noise.',
    'The best founders I know are obsessed with their users, not their competitors.',
    'Building in public isn\'t a strategy, it\'s a lifestyle.',
    'Startups die from indigestion, not starvation. Focus.',
    'The best pitch is a product people can\'t stop using.',
  ],
  'vitalik.eth': [
    'Scalability, decentralization, security. The trilemma is real but solvable.',
    'Public goods are undervalued and underfunded. Quadratic funding helps.',
    'We need to think about what Ethereum looks like in 20 years, not just next year.',
    'The merge was just the beginning. The roadmap is long and exciting.',
    'Account abstraction will do more for user experience than any L2.',
  ],
  'ccarella.eth': [
    'Community building is an art form. You can\'t fake authenticity.',
    'The best DAOs are the ones where everyone actually ships.',
    'Crypto native doesn\'t mean crypto exclusive. Bring everyone along.',
    'If your community isn\'t growing, it\'s dying. Keep iterating.',
    'Token-gated experiences are just the beginning of on-chain membership.',
  ],
  'woj.eth': [
    'Design matters in crypto more than people think.',
    'The best interfaces disappear. Users shouldn\'t think about the blockchain.',
    'Aesthetics and usability aren\'t luxury, they\'re requirements.',
    'Good design in web3 means no one asks what web3 is.',
    'Every pixel is a promise to your user. Don\'t break it.',
  ],
  'degenfarmer': [
    'Risk management is the difference between farming and gambling.',
    'The alpha is in the contracts nobody\'s reading.',
    'DeFi summer never ended. The yields just moved.',
    'If you can\'t explain the yield, you are the yield.',
    'Ape responsibly. Size your positions. Touch grass occasionally.',
  ],
  'ace': [
    'Consistency beats intensity. Show up every day.',
    'The Farcaster community is built different. Genuine builders here.',
    'Good vibes and good code. That\'s the recipe.',
    'Social graphs on open protocols change everything about discovery.',
    'Some days you ship features, some days you fix bugs. Both matter.',
  ],
  'cameron': [
    'Content is king, but distribution is the kingdom.',
    'The creator economy needs better rails. Crypto provides them.',
    'Every great platform starts as a weird niche community.',
    'Betting big on social protocols. The upside is asymmetric.',
    'The next billion-dollar creator tool will be built on open social.',
  ],
  'jacek': [
    'Infrastructure work is unglamorous but essential.',
    'The best systems are the ones you never notice.',
    'Performance isn\'t a feature. It\'s the feature.',
    'Every millisecond counts when you\'re building at scale.',
    'Good architecture decisions compound. Bad ones do too.',
  ],
  'linda': [
    'Crypto investing is about finding teams that can execute through bear markets.',
    'The best projects have strong communities AND strong technology.',
    'DeFi primitives are still incredibly underexplored.',
    'NFTs are digital property rights. That\'s a massive unlock.',
    'Patience in crypto is the ultimate competitive advantage.',
  ],
  'nic': [
    'The on-chain data tells a story most people aren\'t reading.',
    'Permissionless composability is crypto\'s real superpower.',
    'Bear markets build the foundations for the next bull run.',
    'If it\'s not verifiable, it\'s not really decentralized.',
    'Smart contract security isn\'t optional. Audit everything.',
  ],
  'phil': [
    'The social layer of crypto is severely underestimated.',
    'Building tools for builders. That\'s the infinite game.',
    'Open-source communities outperform closed ones over long enough timelines.',
    'Web3 social needs to be 10x better than web2, not just decentralized.',
    'The next generation of social apps will own their distribution.',
  ],
}

/** Generic fallback quotes for KOLs without specific ones */
const GENERIC_QUOTES = [
  'Building in public is the best way to learn and grow.',
  'The future is on-chain and I\'m here for it.',
  'Crypto isn\'t just about money. It\'s about coordination.',
  'Open protocols beat closed platforms in the long run.',
  'We\'re still so early. The best is yet to come.',
  'Ship something today. Perfect is the enemy of good.',
  'Community > Everything. That\'s the web3 way.',
  'Decentralization isn\'t a feature, it\'s a philosophy.',
  'The best time to build was yesterday. The second best is now.',
  'If you\'re reading this, you\'re early. Keep building.',
]

export class QuestionGenerator {
  private genai: GoogleGenerativeAI | null = null

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY
    if (apiKey && apiKey !== 'your-gemini-key') {
      this.genai = new GoogleGenerativeAI(apiKey)
    }
  }

  /**
   * Generate a quiz question by:
   * 1. Picking a random KOL from the database
   * 2. Trying OpenAI for impersonation
   * 3. Falling back to pre-written quotes if OpenAI fails
   * 4. Selecting 3 distractors
   */
  async generate(difficulty: string = 'medium'): Promise<GeneratedQuestion> {
    // Get all KOLs from database
    const kols = await prisma.kOL.findMany()

    if (kols.length < 4) {
      throw new Error('Need at least 4 KOLs in database to generate questions. Run: bun run db:seed')
    }

    // Select the correct KOL based on difficulty
    const correctKOL = this.selectKOL(kols, difficulty)

    // Generate impersonation (Gemini with fallback)
    let impersonation: string
    try {
      impersonation = await this.generateImpersonation(correctKOL, difficulty)
    } catch (error) {
      console.warn(`[QuestionGen] Gemini failed, using fallback quote:`, error instanceof Error ? error.message : error)
      impersonation = this.getFallbackQuote(correctKOL.username)
    }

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

  /**
   * Get a random fallback quote for a KOL.
   */
  private getFallbackQuote(username: string): string {
    const quotes = FALLBACK_QUOTES[username] || GENERIC_QUOTES
    return quotes[Math.floor(Math.random() * quotes.length)]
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

  /**
   * Try to generate an impersonation via Google Gemini.
   * Throws on failure so the caller can fall back.
   */
  private async generateImpersonation(
    kol: { fid: number; username: string; displayName: string },
    difficulty: string
  ): Promise<string> {
    if (!this.genai) {
      throw new Error('Gemini not configured')
    }

    // Fetch recent casts (best effort)
    const recentCasts = await this.fetchRecentCasts(kol.fid)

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

    const model = this.genai.getGenerativeModel({
      model: 'gemini-2.0-flash',
      generationConfig: {
        temperature: 0.85,
        maxOutputTokens: 150,
      },
    })

    const result = await model.generateContent(prompt)
    const text = result.response.text()?.trim()

    return text || this.getFallbackQuote(kol.username)
  }

  async fetchRecentCasts(fid: number): Promise<string[]> {
    const neynarKey = process.env.NEYNAR_API_KEY
    if (!neynarKey || neynarKey === 'neynar-api-key') {
      return ['Building something cool today.']
    }

    try {
      const response = await fetch(
        `https://api.neynar.com/v2/farcaster/feed/user/${fid}?limit=10`,
        {
          headers: {
            'x-api-key': neynarKey,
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
