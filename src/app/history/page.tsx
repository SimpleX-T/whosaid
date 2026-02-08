import { Metadata } from 'next'
import HistoryClient from './HistoryClient'
import { APP_NAME } from '~/lib/constants'
import { getMiniAppEmbedMetadata } from '~/lib/utils'

export const metadata: Metadata = {
  title: `Game History - ${APP_NAME}`,
  other: {
    'fc:frame': JSON.stringify(getMiniAppEmbedMetadata()),
  },
}

export default function HistoryPage() {
  return <HistoryClient />
}
