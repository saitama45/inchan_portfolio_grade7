import Layout from './components/Layout';
import { SiteDataProvider } from './context/SiteData';
import HomePage from './pages/HomePage';
import ManagePage from './pages/ManagePage';
import NotFoundPage from './pages/NotFoundPage';
import OutputsPage from './pages/OutputsPage';
import ProfilePage from './pages/ProfilePage';
import { usePathname } from './router';

export default function App() {
  const pathname = usePathname();

  if (pathname === '/manage') return <ManagePage />;

  let page;
  if (pathname === '/') page = <HomePage />;
  else if (pathname === '/profile') page = <ProfilePage />;
  else if (
    pathname === '/outputs' ||
    pathname === '/outputs/written-work' ||
    pathname === '/outputs/performance-tasks'
  ) {
    page = <OutputsPage />;
  } else {
    page = <NotFoundPage />;
  }

  return (
    <SiteDataProvider>
      <Layout>{page}</Layout>
    </SiteDataProvider>
  );
}
