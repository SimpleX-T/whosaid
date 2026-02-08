import Pusher from 'pusher'
import PusherClient from 'pusher-js'

const PLACEHOLDER_VALUES = ['pusher-key', 'pusher-app-id', 'pusher-secret', '']

function isPusherConfigured(): boolean {
  const key = process.env.NEXT_PUBLIC_PUSHER_KEY ?? ''
  const appId = process.env.PUSHER_APP_ID ?? ''
  const secret = process.env.PUSHER_SECRET ?? ''
  return (
    !PLACEHOLDER_VALUES.includes(key) &&
    !PLACEHOLDER_VALUES.includes(appId) &&
    !PLACEHOLDER_VALUES.includes(secret)
  )
}

// No-op Pusher server that silently swallows trigger calls
const noopPusherServer = {
  trigger: async () => ({}),
} as unknown as Pusher

// Server-side Pusher instance
let pusherServer: Pusher | null = null

export function getPusherServer(): Pusher {
  if (!isPusherConfigured()) {
    return noopPusherServer
  }
  if (!pusherServer) {
    pusherServer = new Pusher({
      appId: process.env.PUSHER_APP_ID!,
      key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET!,
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      useTLS: true,
    })
  }
  return pusherServer
}

// Client-side Pusher instance
let pusherClient: PusherClient | null = null

export function getPusherClient(): PusherClient {
  if (!pusherClient) {
    pusherClient = new PusherClient(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    })
  }
  return pusherClient
}
