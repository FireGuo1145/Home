import { createBrowserRouter } from 'react-router'
import { MainLayout } from './layouts/MainLayout.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { SitesPage } from './pages/SitesPage.tsx'
import { StatusPage } from './pages/StatusPage.tsx'
import { LinksPage } from './pages/LinksPage.tsx'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'sites', element: <SitesPage /> },
      { path: 'status', element: <StatusPage /> },
      { path: 'links', element: <LinksPage /> },
      { path: '*', element: <HomePage /> },
    ],
  },
])
