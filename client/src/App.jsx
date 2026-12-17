import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';

function AppShell() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="splash-screen">
        <div className="spinner" />
        <span>Loading Trackline workspace...</span>
      </div>
    );
  }

  return user ? <DashboardPage /> : <AuthPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
