import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import BrandMark from './BrandMark.jsx'
import AuthScene from './AuthScene.jsx'

// Общая оболочка входа и регистрации: сцена с каплями, знак, крупный
// заголовок и вкладки между /login и /register. Логика форм остаётся в
// страницах, сюда приходит только разметка (children).
//
// cameFrom — адрес, откуда человека увели на авторизацию: вкладки несут его
// дальше, чтобы после входа вернуть туда же.
export default function AuthShell({ mode, kicker, title, subtitle, motto, cameFrom, children }) {
  const state = cameFrom ? { from: cameFrom } : undefined
  return (
    <section className="auth">
      <div className="auth__veins" aria-hidden="true" />
      <AuthScene />
      <div className="auth__scrim" aria-hidden="true" />

      <div className="auth__panel">
        <div className="auth__lockup" aria-hidden="true">
          <BrandMark variant="simple" />
          <span className="brand-word">Askesis</span>
        </div>

        <header className="auth__head">
          <p className="auth__kicker">{kicker}</p>
          <h1 className="auth__title">{title}</h1>
          <p className="auth__subtitle">{subtitle}</p>
        </header>

        <nav className="auth__tabs" aria-label="Вход или регистрация">
          <Link to="/login" state={state} className="auth__tab" aria-current={mode === 'login' ? 'page' : undefined}>
            <span>Вход</span>
          </Link>
          <Link to="/register" state={state} className="auth__tab" aria-current={mode === 'register' ? 'page' : undefined}>
            <span>Регистрация</span>
          </Link>
        </nav>

        {children}
      </div>

      {motto && (
        <p className="auth__motto">
          <i>{motto}</i>
          <span>Askesis · тренировка тела и воли</span>
        </p>
      )}
    </section>
  )
}

// Поле-линия: подпись сверху, под полем линия, которая при фокусе
// заполняется акцентом. Подпись — настоящий <label>, на неё опираются
// и читалки, и e2e (getByLabel).
export function AuthField({ label, ...inputProps }) {
  return (
    <label className="auth-field">
      <span className="auth-field__label">{label}</span>
      <input {...inputProps} />
    </label>
  )
}

// Пароль с кнопкой «Показать». Кнопка стоит вне <label>, иначе её текст
// попал бы в имя поля («Пароль Показать»).
export function PasswordField({ label, ...inputProps }) {
  const id = useId()
  const [shown, setShown] = useState(false)
  return (
    <div className="auth-field auth-field--password">
      <label className="auth-field__label" htmlFor={id}>{label}</label>
      <input id={id} {...inputProps} type={shown ? 'text' : 'password'} />
      <button
        type="button"
        className="auth-field__toggle"
        aria-controls={id}
        aria-pressed={shown}
        onClick={() => setShown((v) => !v)}
      >
        {shown ? 'Скрыть' : 'Показать'}
      </button>
    </div>
  )
}
