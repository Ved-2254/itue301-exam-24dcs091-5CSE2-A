import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import TopBar from './components/TopBar';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';

// Lazy-loaded: Vite splits AgentPanel into its own chunk, downloaded only when /agent is opened.
const AgentPanel = lazy(() => import('./pages/AgentPanel'));

export default function App() {
  const { token } = useAuth();

  return (
    <div className={token ? 'shell' : 'shell shell--public'}>
      {token && <NavBar />}
      <div className="shell__main">
        {token && <TopBar />}
        <main>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route
              path="/book"
              element={
                <ProtectedRoute roles={['customer']}>
                  <BookParcelPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-parcels"
              element={
                <ProtectedRoute roles={['customer']}>
                  <MyParcelsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agent"
              element={
                <ProtectedRoute roles={['agent', 'admin']}>
                  <Suspense fallback={<p className="loading">Loading agent tools…</p>}>
                    <AgentPanel />
                  </Suspense>
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}
