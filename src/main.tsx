import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import 'highlight.js/styles/github-dark.css'
import './index.css'
import { createClientRouter } from './router.tsx'

if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}
window.scrollTo(0, 0)

const router = createClientRouter()
const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
)

if (container.hasChildNodes() && container.innerHTML !== '<!--app-html-->') {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
