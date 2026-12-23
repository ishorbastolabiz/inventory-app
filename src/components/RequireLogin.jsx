import { Fragment } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useSession } from '../utils/useSession'
import Loading from './Loading'

export default function RequireLogin() {
  const userId = useSession()
  if (userId === undefined) return <Loading />
  if (!userId) return <Navigate to="/login" replace />
  // The key reloads every screen if a different user logs in.
  return (
    <Fragment key={userId}>
      <Outlet />
    </Fragment>
  )
}
