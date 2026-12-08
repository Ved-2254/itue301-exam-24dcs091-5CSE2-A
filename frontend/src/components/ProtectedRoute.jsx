import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// No token -> back to login (/). Wrong role -> that user's own home page
// (a customer opening /agent is sent to /my-parcels).
export default function ProtectedRoute({ role, children }) {
  const { token, role: userRole } = useAuth();

  if (!token) return <Navigate to="/" replace />;
  if (role && userRole !== role) {
    return <Navigate to={userRole === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }
  return children;
}
