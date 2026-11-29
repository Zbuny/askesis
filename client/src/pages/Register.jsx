import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AuthShell, { AuthField, PasswordField } from '../components/AuthShell.jsx'
import { useAsyncAction } from '../hooks/useAsyncAction.js'

export default function Register() {
  const { register, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  // См. Login.jsx: возвращаем туда, откуда человека увели на авторизацию.
  const cameFrom = useLocation().state?.from
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [consent, setConsent] = useState(false)
  const { busy: submitting, error, setError, run } = useAsyncAction()

  // Отметку о согласии ставим один раз и только если её ещё нет: через
  // «Войти через Google» на эту страницу заходит и тот, кто регистрировался
  // раньше, — его исходную дату затирать нельзя.
  // Firestore тянем динамически: страница входа не должна тащить его SDK
  // в стартовый бандл (см. AuthContext).
  //
  // Заодно отвечает, нужен ли человеку онбординг: профиль здесь всё равно
  // читается, и отдельный запрос ради того же ответа был бы лишним.
  async function recordConsent() {
    try {
      const { api } = await import('../api/firestore.js')
      const profile = await api.getMyProfileData()
      if (!profile.dataConsentAt) {
        await api.updateMyProfileData({ dataConsentAt: new Date().toISOString() })
      }
      return !profile.onboardedAt
    } catch {
      // Аккаунт уже создан, и галочку человек поставил — не ломаем вход
      // из-за неудачной записи отметки. Онбординг в этом случае не навязываем.
      return false
    }
  }

  // Если человека увели на регистрацию с конкретной страницы, туда и
  // возвращаем: анкета важна, но не важнее того, зачем он сюда шёл.
  function destination(needsOnboarding) {
    if (cameFrom) return cameFrom
    return needsOnboarding ? '/onboarding' : '/dashboard'
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      const needsOnboarding = await run(async () => {
        await register(name, email, password)
        return recordConsent()
      })
      navigate(destination(needsOnboarding), { replace: true })
    } catch {
      // ошибка уже показана ниже через error
    }
  }

  async function handleGoogle() {
    // Кнопка Google живёт вне формы, поэтому required у чекбокса её не
    // прикрывает — проверяем согласие сами.
    if (!consent) {
      setError('Отметьте согласие на обработку персональных данных')
      return
    }
    try {
      const needsOnboarding = await run(async () => {
        await loginWithGoogle()
        return recordConsent()
      })
      navigate(destination(needsOnboarding), { replace: true })
    } catch {
      // ошибка уже показана ниже через error
    }
  }

  return (
    <AuthShell
      mode="register"
      kicker="ἄσκησις · начало пути"
      title="Регистрация"
      subtitle="Минута, и ты внутри системы."
      motto="«Начни с малого»"
      cameFrom={cameFrom}
    >
      <form onSubmit={handleSubmit}>
        <AuthField label="Имя" name="name" autoComplete="given-name" placeholder="Как к тебе обращаться" value={name} onChange={(e) => setName(e.target.value)} required />
        <AuthField label="Email" type="email" name="email" autoComplete="email" placeholder="you@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {/* Firebase не примет пароль короче шести символов — говорим об этом
            до отправки, а не ошибкой после. */}
        <PasswordField label="Пароль · не короче 6 символов" name="new-password" autoComplete="new-password" minLength={6} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <label className="consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked)
              // Иначе упрёк «отметьте согласие» висит уже после того,
              // как человек его отметил.
              if (e.target.checked) setError(null)
            }}
            required
          />
          <span>Я согласен на обработку персональных данных</span>
        </label>

        {error && <p className="auth__error" role="alert">{error}</p>}

        <button type="submit" className="button button--block auth__submit" disabled={submitting}>
          {submitting ? 'Создаём...' : 'Создать аккаунт'}
        </button>
      </form>

      <p className="auth__or">или</p>

      <button type="button" className="button button--secondary button--block" onClick={handleGoogle} disabled={submitting}>
        Войти через Google
      </button>

      <p className="auth__links auth__links--end">
        <Link to="/login" state={cameFrom ? { from: cameFrom } : undefined} className="auth__link">Уже есть аккаунт</Link>
      </p>
    </AuthShell>
  )
}
