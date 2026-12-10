import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import './index.css'
import { createClientRouter } from './router.tsx'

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
