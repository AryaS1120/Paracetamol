import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function PatientOrCaregiverGuard() {
  const { isLoading, user, role } = useAuth();
  const location = useLocation();

  // Emergency health card works without sign-in for anyone
  if (location.pathname === '/app/card') {
    return <Outlet />;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas p-6 text-ink">
        <p className="type-body font-bold">Checking your session...</p>
      </div>
    );
  }

  // Doctors belong in /doctor/*, never in patient /app/*
  if (user && role === 'doctor') {
    return <Navigate to="/doctor" replace />;
  }

  // Guests (demo), patients, and caregivers are allowed in /app/*
  return <Outlet />;
}

export function DoctorGuard() {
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

  if (role !== 'doctor') {
    return <Navigate to="/app/today" replace />;
  }

  return <Outlet />;
}
