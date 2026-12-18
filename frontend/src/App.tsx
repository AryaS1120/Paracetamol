import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppSettingsProvider } from './context/AppSettingsContext';
import { DemoFamilyProvider } from './context/DemoFamilyContext';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import { TodayPage } from './pages/TodayPage';
import { HealthProfilePage } from './pages/HealthProfilePage';
import { EmergencyCardPage } from './pages/EmergencyCardPage';
import { AllPage } from './pages/AllPage';
import { StepPlaceholderPage } from './pages/StepPlaceholders';

export function App() {
  return (
    <AppSettingsProvider>
      <DemoFamilyProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            {/* Patient app routes under /app/* (reserving /doctor/* and /admin/* for later phases) */}
            <Route path="/app" element={<AppShell />}>
              <Route index element={<Navigate to="/app/today" replace />} />
              <Route path="today" element={<TodayPage />} />
              <Route path="profile" element={<HealthProfilePage />} />
              <Route path="card" element={<EmergencyCardPage />} />
              <Route
                path="medicines"
                element={
                  <StepPlaceholderPage
                    title="Medicines"
                    stepLabel="Phase 2"
                    summary="Your medicine list and add-medicine confirmation flow will live here."
                  />
                }
              />
              <Route
                path="safety"
                element={
                  <StepPlaceholderPage
                    title="Safety warnings"
                    stepLabel="Phase 2"
                    summary="Rule-based safety warnings with What, Why, What to do, and source citations will live here."
                  />
                }
              />
              <Route
                path="family"
                element={
                  <StepPlaceholderPage
                    title="Family and caregivers"
                    stepLabel="Phase 3"
                    summary="Caregiver dashboard, missed-dose alerts, and sharing permissions will live here."
                  />
                }
              />
              <Route path="all" element={<AllPage />} />
            </Route>

            {/* Convenience redirects for earlier root links */}
            <Route path="/today" element={<Navigate to="/app/today" replace />} />
            <Route path="/profile" element={<Navigate to="/app/profile" replace />} />
            <Route path="/card" element={<Navigate to="/app/card" replace />} />
            <Route path="/all" element={<Navigate to="/app/all" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </DemoFamilyProvider>
    </AppSettingsProvider>
  );
}
