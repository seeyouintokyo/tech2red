import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';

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
        <Route path="/news" element={<Placeholder title="资讯" />} />
        <Route path="/sources" element={<Placeholder title="信源" />} />
        <Route path="/settings" element={<Placeholder title="设置" />} />
        <Route path="/cards/:draftId" element={<Placeholder title="卡片编辑器" />} />
        <Route path="*" element={<Placeholder title="页面不存在" />} />
      </Route>
    </Routes>
  );
}
