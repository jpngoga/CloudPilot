
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../App.css'
import '../index.css'
import loginImage from '../assets/loginimage.webp'
import { API_BASE_URL } from '../lib/api'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(API_BASE_URL + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed.')
      }

      localStorage.removeItem('cloudpilot-token')
      sessionStorage.removeItem('cloudpilot-token')

      const storage = rememberMe ? localStorage : sessionStorage
      storage.setItem('cloudpilot-token', data.access_token)

      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to connect to CloudPilot.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <img
          src={loginImage}
           alt="CloudPilot infrastructure"
           className="login-background-image"
         />
        <div className="login-brand">
          <div className="brand-icon">C</div>
          <span>CloudPilot</span>
        </div>

        <div className="login-visual-content">
          <span className="login-eyebrow">
            YOUR INFRASTRUCTURE. UNDER CONTROL.
          </span>

          <h1>
            Take control of
            <br />
            your cloud
            <br />
            <span>infrastructure.</span>
          </h1>

          <p>
            Monitor services, manage deployments, and keep your
            infrastructure running smoothly from one powerful workspace.
          </p>

          <div className="login-status">
            <span className="status-dot"></span>
            Your infrastructure command center
          </div>
        </div>

        <div className="login-visual-footer">
          CLOUDPILOT PLATFORM © 2026
        </div>
      </section>

      <section className="login-form-section">
        <div className="login-form-wrapper">
          <div className="login-mobile-brand">
            <div className="brand-icon">C</div>
            <span>CloudPilot</span>
          </div>

          <span className="form-eyebrow">WELCOME BACK</span>

          <h2>Sign in to CloudPilot</h2>

          <p className="form-description">
            Enter your credentials to access your infrastructure dashboard.
          </p>
          {error && <p role="alert" className="login-error">{error}</p>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <div className="form-options">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                Remember me
              </label>

              <a href="#forgot-password">Forgot password?</a>
            </div>

            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in to CloudPilot'}
              <span>→</span>
            </button>
          </form>

          <div className="login-security">
            <span>🔒</span>
            Secure access to your infrastructure workspace
          </div>
        </div>
      </section>
    </main>
  )
}

export default Login
