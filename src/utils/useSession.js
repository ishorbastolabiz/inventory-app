import { useEffect, useState } from 'react'
import { watchSession } from '../data/api'

// The logged-in user's id, null when logged out, or undefined while checking.
export function useSession() {
  const [userId, setUserId] = useState(undefined)
  useEffect(() => watchSession(setUserId), [])
  return userId
}
