import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import Field from '../components/Field'
import { signIn, signUp } from '../data/api'
import { useSession } from '../utils/useSession'

export default function LoginPage() {
  const userId = useSession()
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (userId) return <Navigate to="/products" replace />

  function switchMode() {
    setError('')
    setIsSignUp(!isSignUp)
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await (isSignUp ? signUp(email, password) : signIn(email, password))
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <form className="panel" onSubmit={submit}>
        <p className="brand">
          <span className="brand-mark" aria-hidden="true">CB</span>
          Corner Basket
        </p>
        <h1>{isSignUp ? 'Create your account' : 'Log in'}</h1>
        <p className="muted">{isSignUp ? 'Start tracking your stock in a minute.' : 'See what’s running low.'}</p>
        <Field label="Email">
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button button-primary" disabled={busy}>
          {busy ? 'Please wait…' : isSignUp ? 'Sign up' : 'Log in'}
        </button>
        <p className="muted">
          {isSignUp ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" className="link-button" onClick={switchMode}>
            {isSignUp ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </form>
    </main>
  )
}
