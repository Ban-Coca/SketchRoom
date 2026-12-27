// import { useMemo } from 'react'
// import type { User } from '@/auth/authContext'
// import { useAuth } from '@/auth/useAuth'
// import { colorFor } from '@/state/presence'
// import { BoardApp } from './EditorPage'

// export default function HomePage() {
//   const { state } = useAuth()
//   return state.status === 'signed-in' ? <SignedInBoard user={state.user} /> : null
// }

// function SignedInBoard({ user }: { user: User }) {
//   const identity = useMemo(
//     () => ({ id: user.id, name: user.displayName, color: colorFor(user.id) }),
//     [user.id, user.displayName],
//   )
//   return <BoardApp identity={identity} />
// }