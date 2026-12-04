import { Outlet } from 'react-router';

export function MainLayout() {
  return (
    <main className="mx-auto w-full max-w-6xl p-4">
      <Outlet />
    </main>
  );
}
