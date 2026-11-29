import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AuthShell, { AuthField, PasswordField } from '../components/AuthShell.jsx'
import { useAsyncAction } from '../hooks/useAsyncAction.js'
import { friendlyErrorMessage } from '../utils/errors.js'

export default function Login() {
  const { login, loginWithGoogle, resetPassword } = useAuth()
  const navigate = useNavigate()
  // Адрес, с которого ProtectedRoute отправил сюда. Прямой заход на /login
  // состояния не несёт — тогда ведём в обзор: он отвечает на вопрос «что
  // делать сегодня», а профиль после первой настройки почти не открывают.
  const cameFrom = useLocation().state?.from
  const redirectTo = cameFrom || '/dashboard'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy: submitting, error, setError, run } = useAsyncAction()
  const [showReset, setShowReset] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [resetting, setResetting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await run(() => login(email, password))
      navigate(redirectTo, { replace: true })
    } catch {
      // ошибка уже показана ниже через error
    }
  }

  async function handleGoogle() {
    try {
      await run(() => loginWithGoogle())
      navigate(redirectTo, { replace: true })
    } catch {
      // ошибка уже показана ниже через error
    }
  }

  async function handleReset(e) {
    e.preventDefault()
    setError(null)
    setResetSent(false)
    if (!email) {
      setError('Введите email, на который прислать письмо для сброса пароля')
      return
    }
    setResetting(true)
    try {
      await resetPassword(email)
      setResetSent(true)
    } catch (err) {
      setError(friendlyErrorMessage(err))
    } finally {
      setResetting(false)
    }
  }

  return (
    <AuthShell
      mode="login"
      kicker="ἄσκησις · упражнение"
      title="Вход"
      subtitle="Продолжай путь дисциплины и контроля."
      motto="«Привычка — вторая натура»"
      cameFrom={cameFrom}
    >
      <form onSubmit={handleSubmit}>
        <AuthField label="Email" type="email" name="email" autoComplete="email" placeholder="you@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <PasswordField label="Пароль" name="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit" className="button button--block auth__submit" disabled={submitting}>
          {submitting ? 'Входим...' : 'Войти'}
        </button>
      </form>

      <p className="auth__or">или</p>

      <button type="button" className="button button--secondary button--block" onClick={handleGoogle} disabled={submitting}>
        Войти через Google
      </button>

      <p className="auth__links">
        <button
          type="button"
          className="auth__link"
          aria-expanded={showReset}
          onClick={() => {
            setShowReset((v) => !v)
            setResetSent(false)
            setError(null)
          }}
        >
          Забыли пароль?
        </button>
        <Link to="/register" state={cameFrom ? { from: cameFrom } : undefined} className="auth__link">Создать аккаунт</Link>
      </p>

      {showReset && (
        <form onSubmit={handleReset} className="auth__reset">
          <AuthField label="Email для сброса пароля" type="email" autoComplete="email" placeholder="you@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button type="submit" className="button button--secondary button--block" disabled={resetting}>
            {resetting ? 'Отправляем...' : 'Отправить письмо для сброса'}
          </button>
          {resetSent && <p className="auth__note" role="status">Письмо отправлено, проверьте почту.</p>}
        </form>
      )}

      {error && <p className="auth__error" role="alert">{error}</p>}
    </AuthShell>
  )
}
