import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router'
import { routes } from './router.tsx'

export async function render(url: string): Promise<string> {
  const { query, dataRoutes } = createStaticHandler(routes)
  const request = new Request(`https://fireguo.com${url}`)
  const context = await query(request)

  if (context instanceof Response) {
    throw context
  }

  const router = createStaticRouter(dataRoutes, context)
  return renderToString(
    <StrictMode>
      <StaticRouterProvider router={router} context={context} />
    </StrictMode>,
  )
}
