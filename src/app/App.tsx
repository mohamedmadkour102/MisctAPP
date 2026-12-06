import { useEffect, useState } from 'react';
import { HashRouter, useRoutes } from 'react-router-dom';
import { routes } from './routes';
import { Splash } from '@/features/auth/Splash';

function Routes() {
  return useRoutes(routes);
}

/** The learner product. Shows the splash once per page load while the stored session is restored. */
export function LearnerApp() {
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    document.documentElement.dataset.app = '1';
    return () => {
      delete document.documentElement.dataset.app;
    };
  }, []);
  useEffect(() => {
    const id = window.setTimeout(() => setBooting(false), 900);
    return () => window.clearTimeout(id);
  }, []);
  if (booting) return <Splash />;
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes />
    </HashRouter>
  );
}
