import { Metadata } from 'next'
import PoolsClient from './PoolsClient'
import { APP_NAME } from '~/lib/constants'
import { getMiniAppEmbedMetadata } from '~/lib/utils'

export const metadata: Metadata = {
  title: `Pools - ${APP_NAME}`,
  other: {
    'fc:frame': JSON.stringify(getMiniAppEmbedMetadata()),
  },
}

export default function PoolsPage() {
  return <PoolsClient />
}
