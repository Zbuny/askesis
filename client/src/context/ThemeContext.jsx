import { createContext, useContext, useCallback, useEffect, useState } from 'react'

const ThemeContext = createContext(null)
const STORAGE_KEY = 'askesis:theme'

// Оформления приложения. Основное — современное, в тёмной или светлой
// схеме; «Киберпанк» и «Монохром» — отдельные темы, только тёмные. Значение
// одно на <html data-theme>: правила светлой схемы в index.css смотрят на
// 'light', всё остальное наследует тёмную основу, а отдельные темы
// добавляют поверх свою.
const THEMES = ['dark', 'light', 'cyber', 'mono']

// Темы, которые включают и выключают в профиле: кнопка схемы в шапке
// их не трогает.
const STANDALONE_THEMES = ['cyber', 'mono']

const THEME_COLOR = { dark: '#08080a', light: '#f5f4f0', cyber: '#050505', mono: '#09090a' }

// Шрифты отдельных тем нужны только им: грузим, когда тему включили,
// а не на каждом первом визите. Тот же список повторён в index.html.
const THEME_FONTS = {
  cyber: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Oswald:wght@500;600;700&display=swap',
  mono: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400&family=Manrope:wght@300;400;500;600&display=swap',
}

function getInitialTheme() {
  let stored = null
  try {
    stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
  } catch {
    // Хранилище недоступно — берём системную схему.
  }
  if (THEMES.includes(stored)) return stored
  const prefersLight = typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(prefers-color-scheme: light)').matches
  return prefersLight ? 'light' : 'dark'
}

function ensureThemeFonts(theme) {
  const href = THEME_FONTS[theme]
  const id = `askesis-${theme}-fonts`
  if (!href || typeof document === 'undefined' || document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    ensureThemeFonts(theme)
    // Цвет строки состояния у установленного приложения — по выбранной теме,
    // а не по системной: иначе светлая тема получает чёрную полосу сверху.
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', THEME_COLOR[theme] ?? THEME_COLOR.dark)
    })
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Приватный режим — тема просто не запомнится.
    }
  }, [theme])

  const setTheme = useCallback((next) => {
    if (THEMES.includes(next)) setThemeState(next)
  }, [])

  // Кнопка в шапке переключает только схему современной темы. Отдельные
  // темы включают и выключают в профиле, поэтому из них кнопка ведёт в
  // светлую, как из тёмной.
  const toggleTheme = useCallback(() => {
    setThemeState((current) => (current === 'light' ? 'dark' : 'light'))
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, standalone: STANDALONE_THEMES.includes(theme) }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
