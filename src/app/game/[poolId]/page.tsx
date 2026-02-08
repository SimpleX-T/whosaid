import { Metadata } from 'next'
import GameClient from './GameClient'
import { APP_NAME } from '~/lib/constants'
import { getMiniAppEmbedMetadata } from '~/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ poolId: string }>
}): Promise<Metadata> {
  const { poolId } = await params
  return {
    title: `Game #${poolId} - ${APP_NAME}`,
    other: {
      'fc:frame': JSON.stringify(getMiniAppEmbedMetadata()),
    },
  }
}

export default async function GamePage({
  params,
}: {
  params: Promise<{ poolId: string }>
}) {
  const { poolId } = await params
  return <GameClient poolId={parseInt(poolId)} />
}
