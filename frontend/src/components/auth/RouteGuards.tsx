import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { homePathForRole, useAuth } from '../../context/AuthContext';
import { FirstSignInConsentScreen } from './FirstSignInConsentScreen';

export function PatientOrCaregiverGuard() {
  const { isLoading, isConsentLoading, user, role, consent } = useAuth();
  const location = useLocation();

  // Emergency health card works without sign-in or consent gate for anyone
  if (location.pathname === '/app/card') {
    return <Outlet />;
  }

  if (isLoading || (user && isConsentLoading)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas p-6 text-ink">
        <p className="type-body font-bold">Checking your session...</p>
      </div>
    );
  }

  if (user && (role === 'doctor' || role === 'admin')) {
    return <Navigate to={homePathForRole(role)} replace />;
  }

  // Require first sign-in consent for signed-in patients/caregivers (guests stay on Guest Demo)
  if (user && !consent) {
    return <FirstSignInConsentScreen />;
  }

  // Guests (demo), patients, and caregivers are allowed in /app/*
  return <Outlet />;
}

export function DoctorGuard() {
  const { isLoading, isConsentLoading, user, role, consent } = useAuth();

  if (isLoading || (user && isConsentLoading)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas p-6 text-ink">
        <p className="type-body font-bold">Checking your session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (role !== 'doctor') {
    return <Navigate to={homePathForRole(role)} replace />;
  }

  if (!consent) {
    return <FirstSignInConsentScreen />;
  }

  return <Outlet />;
}

export function AdminGuard() {
  const { isLoading, user, role } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas p-6 text-ink">
        <p className="type-body font-bold">Checking your session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (role !== 'admin') {
    return <Navigate to={homePathForRole(role)} replace />;
  }

  return <Outlet />;
}
