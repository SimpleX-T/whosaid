/**
 * Seed script to populate the KOL database with well-known Farcaster users.
 * Run: bun run scripts/seed-kols.ts
 */
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error('DATABASE_URL is not set. Add it to .env')
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

// Popular Farcaster KOLs - update with real FIDs and profiles
const KOLS = [
  { fid: 3, username: 'dwr.eth', displayName: 'Dan Romero', difficulty: 'hard' },
  { fid: 2, username: 'v', displayName: 'Varun Srinivasan', difficulty: 'hard' },
  { fid: 99, username: 'jessepollak', displayName: 'Jesse Pollak', difficulty: 'easy' },
  { fid: 576, username: 'nonlinear.eth', displayName: 'Nonlinear', difficulty: 'medium' },
  { fid: 239, username: 'ted', displayName: 'Ted', difficulty: 'medium' },
  { fid: 5650, username: 'vitalik.eth', displayName: 'Vitalik Buterin', difficulty: 'easy' },
  { fid: 12142, username: 'ccarella.eth', displayName: 'Chris Carella', difficulty: 'medium' },
  { fid: 680, username: 'woj.eth', displayName: 'Woj', difficulty: 'medium' },
  { fid: 4085, username: 'degenfarmer', displayName: 'Degen Farmer', difficulty: 'hard' },
  { fid: 194, username: 'ace', displayName: 'Ace', difficulty: 'medium' },
  { fid: 617, username: 'cameron', displayName: 'Cameron Armstrong', difficulty: 'medium' },
  { fid: 3621, username: 'jacek', displayName: 'Jacek', difficulty: 'hard' },
  { fid: 7715, username: 'linda', displayName: 'Linda Xie', difficulty: 'easy' },
  { fid: 2433, username: 'nic', displayName: 'Nic', difficulty: 'hard' },
  { fid: 129, username: 'phil', displayName: 'Phil', difficulty: 'medium' },
]

async function main() {
  console.log('Seeding KOLs...')

  // Fetch profile info from Neynar if API key is available
  const neynarKey = process.env.NEYNAR_API_KEY
  const hasNeynar = neynarKey && neynarKey !== 'neynar-api-key'

  for (const kol of KOLS) {
    let pfpUrl: string | null = null
    let bio: string | null = null

    if (hasNeynar) {
      try {
        const res = await fetch(
          `https://api.neynar.com/v2/farcaster/user/bulk?fids=${kol.fid}`,
          {
            headers: { 'x-api-key': neynarKey! },
          }
        )
        const data = await res.json()
        const user = data.users?.[0]
        if (user) {
          pfpUrl = user.pfp_url || null
          bio = user.profile?.bio?.text || null
        }
      } catch (e) {
        console.warn(`  Could not fetch profile for ${kol.username}`)
      }
    }

    await prisma.kOL.upsert({
      where: { fid: kol.fid },
      update: {
        username: kol.username,
        displayName: kol.displayName,
        difficulty: kol.difficulty,
        pfpUrl,
        bio,
        lastFetched: new Date(),
      },
      create: {
        fid: kol.fid,
        username: kol.username,
        displayName: kol.displayName,
        difficulty: kol.difficulty,
        pfpUrl,
        bio,
        lastFetched: new Date(),
      },
    })

    console.log(`  ✓ ${kol.displayName} (@${kol.username})`)
  }

  console.log(`\nSeeded ${KOLS.length} KOLs successfully!`)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
