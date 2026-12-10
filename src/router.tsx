import type { RouteObject } from 'react-router'
import { createBrowserRouter } from 'react-router'
import { MainLayout } from './layouts/MainLayout.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { ProjectsPage } from './pages/ProjectsPage.tsx'
import { StatusPage } from './pages/StatusPage.tsx'
import { LinksPage } from './pages/LinksPage.tsx'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'sites', element: <ProjectsPage /> },
      { path: 'status', element: <StatusPage /> },
      { path: 'links', element: <LinksPage /> },
      { path: '*', element: <HomePage /> },
    ],
  },
]

export function createClientRouter() {
  return createBrowserRouter(routes)
}
