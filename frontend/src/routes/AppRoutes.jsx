import { Route, Routes } from 'react-router';
import { MainLayout } from '../components/layout/MainLayout.jsx';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { Home } from '../pages/Home/Home.jsx';
import { NotFound } from '../pages/NotFound/NotFound.jsx';

// Pages that need a login go inside <Route element={<ProtectedRoute roles={[...]} />}>.
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path={ROUTE_PATHS.home} element={<Home />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
