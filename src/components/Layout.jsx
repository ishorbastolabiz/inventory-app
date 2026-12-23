import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { signOut } from '../data/api'

export default function Layout() {
  const [error, setError] = useState('')

  async function handleSignOut() {
    setError('')
    try {
      await signOut() // RequireLogin then shows the login screen
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/products" className="brand">
            <span className="brand-mark" aria-hidden="true">CB</span>
            Corner Basket
          </Link>
          <nav className="nav">
            <NavLink to="/products" end>
              Products
            </NavLink>
          </nav>
          <button type="button" className="link-button" onClick={handleSignOut}>
            Log out
          </button>
        </div>
      </header>
      <main className="page">
        {error && <p className="error" role="alert">{error}</p>}
        <Outlet />
      </main>
    </>
  )
}
