import { Metadata } from 'next'
import ResultsClient from './ResultsClient'
import { APP_NAME } from '~/lib/constants'
import { getMiniAppEmbedMetadata } from '~/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ poolId: string }>
}): Promise<Metadata> {
  const { poolId } = await params
  return {
    title: `Results #${poolId} - ${APP_NAME}`,
    other: {
      'fc:frame': JSON.stringify(getMiniAppEmbedMetadata()),
    },
  }
}

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ poolId: string }>
}) {
  const { poolId } = await params
  return <ResultsClient poolId={parseInt(poolId)} />
}
