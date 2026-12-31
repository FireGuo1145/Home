import type { RouteObject } from 'react-router'
import { createBrowserRouter } from 'react-router'
import { MainLayout } from './layouts/MainLayout.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { ProjectsPage } from './pages/ProjectsPage.tsx'
import { ArticlesPage } from './pages/ArticlesPage.tsx'
import { CollectionDetailPage } from './pages/CollectionDetailPage.tsx'
import { LinksPage } from './pages/LinksPage.tsx'
import { PostDetailPage } from './pages/PostDetailPage.tsx'
import { TaxonomyPage } from './pages/TaxonomyPage.tsx'
import { NotFoundPage } from './pages/NotFoundPage.tsx'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'projects', element: <ProjectsPage activeTab="repos" /> },
      { path: 'sites', element: <ProjectsPage activeTab="sites" /> },
      { path: 'status', element: <ProjectsPage activeTab="status" /> },
      { path: 'playlist', element: <ProjectsPage activeTab="playlist" /> },
      { path: 'archives', element: <ArticlesPage activeTab="articles" /> },
      { path: 'archives/page/:page', element: <ArticlesPage activeTab="articles" /> },
      { path: 'collections', element: <ArticlesPage activeTab="collections" /> },
      { path: 'collections/:slug', element: <CollectionDetailPage /> },
      { path: 'memo', element: <ArticlesPage activeTab="memo" /> },
      { path: 'archives/:slug', element: <PostDetailPage /> },
      { path: 'tags', element: <TaxonomyPage mode="tags" /> },
      { path: 'tags/:name', element: <TaxonomyPage mode="tags" /> },
      { path: 'categories', element: <TaxonomyPage mode="categories" /> },
      { path: 'categories/:name', element: <TaxonomyPage mode="categories" /> },
      { path: 'links', element: <LinksPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export function createClientRouter() {
  return createBrowserRouter(routes)
}
