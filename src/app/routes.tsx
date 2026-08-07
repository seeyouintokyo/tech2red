import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { NewsPage } from '../features/news/NewsPage';
import { SettingsPage } from '../features/news/SettingsPage';
import { SourcesPage } from '../features/news/SourcesPage';
import '../features/news/news.css';
import { CardEditorPage } from '../features/cards/CardEditorPage';
import '../features/cards/cards.css';

function Placeholder({ title }: { title: string }) {
  return <section><h1>{title}</h1></section>;
}

function AppLayout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <NavLink className="brand" to="/news">News to Card</NavLink>
        <nav aria-label="主导航">
          <NavLink to="/news">资讯</NavLink>
          <NavLink to="/sources">信源</NavLink>
          <NavLink to="/settings">设置</NavLink>
        </nav>
      </header>
      <main><Outlet /></main>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate replace to="/news" />} />
        <Route path="/news" element={<NewsPage />} />
        <Route path="/sources" element={<SourcesPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/cards/:draftId" element={<CardEditorPage />} />
        <Route path="*" element={<Placeholder title="页面不存在" />} />
      </Route>
    </Routes>
  );
}
