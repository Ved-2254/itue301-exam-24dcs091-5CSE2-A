import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const STAFF = ['agent', 'admin'];

// No token -> back to login (/). Wrong role -> that user's own home page
// (a customer opening /agent is sent to /my-parcels; staff opening customer pages go to /agent).
export default function ProtectedRoute({ roles, children }) {
  const { token, role } = useAuth();

  if (!token) return <Navigate to="/" replace />;
  if (roles && !roles.includes(role)) {
    return <Navigate to={STAFF.includes(role) ? '/agent' : '/my-parcels'} replace />;
  }
  return children;
}
