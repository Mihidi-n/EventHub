import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext';
import { Loading } from './UI';

const LOGIN = { attendee: '/login', organiser: '/business/login', admin: '/admin/login' };

// UX-level guard only. The REAL security check happens in the backend (JWT + role middleware).
export default function ProtectedRoute({ role }) {
  const { user, loading } = useAuth(); const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to={LOGIN[role]} state={{ from: loc.pathname }} replace />;
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
