import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (bundled, same origin): no render-blocking request to Google. Latin subset only.
import '@fontsource-variable/geist/wght.css'
import '@fontsource-variable/geist-mono/wght.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './lib/auth'
import { PlanProvider } from './lib/paid'
import { LangProvider } from './lib/i18n'
import { ANALYTICS_SCRIPT } from './security/headers'

// Cookie-free page analytics (Cloudflare Web Analytics), only when a token is configured
const cf = import.meta.env.VITE_CF_ANALYTICS_TOKEN as string | undefined
if (cf) { const sc = document.createElement('script'); sc.defer = true; sc.src = ANALYTICS_SCRIPT; sc.dataset.cfBeacon = JSON.stringify({ token: cf }); document.head.appendChild(sc) }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider><AuthProvider><PlanProvider><App /></PlanProvider></AuthProvider></LangProvider>
  </StrictMode>,
)
