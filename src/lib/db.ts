import { PrismaClient } from '~/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Add it to .env.local (e.g. postgresql://user:password@localhost:5432/whosaidgame)'
  )
}
try {
  const url = new URL(connectionString.replace(/^postgresql:\/\//, 'https://'))
  if (url.hostname === 'host') {
    throw new Error(
      'DATABASE_URL has placeholder "host". Replace with your DB host (e.g. localhost or your cloud DB host) in .env.local'
    )
  }
} catch (err) {
  if (err instanceof Error && err.message.startsWith('DATABASE_URL')) throw err
}

const adapter = new PrismaPg({
  connectionString,
})

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['query'] : [],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
