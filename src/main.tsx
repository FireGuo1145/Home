import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import 'highlight.js/styles/github-dark.css'
import 'katex/dist/katex.min.css'
import './index.css'
import { createClientRouter } from './router.tsx'
import { I18nProvider } from './i18n/index.tsx'

if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}
window.scrollTo(0, 0)

const router = createClientRouter()
const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  </StrictMode>
)

if (container.hasChildNodes() && container.innerHTML !== '<!--app-html-->') {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
