import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppSettingsProvider } from './context/AppSettingsContext';
import { DemoFamilyProvider } from './context/DemoFamilyContext';
import { AppShell } from './components/layout/AppShell';
import {
  AllStubPage,
  LandingStubPage,
  StepPlaceholderPage,
  TodayStubPage,
} from './pages/StepPlaceholders';
import { HealthProfilePage } from './pages/HealthProfilePage';
import { EmergencyCardPage } from './pages/EmergencyCardPage';

export function App() {
  return (
    <AppSettingsProvider>
      <DemoFamilyProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingStubPage />} />
            <Route element={<AppShell />}>
              <Route path="/today" element={<TodayStubPage />} />
              <Route path="/profile" element={<HealthProfilePage />} />
              <Route path="/card" element={<EmergencyCardPage />} />
              <Route
                path="/medicines"
                element={
                  <StepPlaceholderPage
                    title="Medicines"
                    stepLabel="Placeholder · Full logic in Phase 2"
                    summary="Your medicine list and add-medicine flow will live here."
                  />
                }
              />
              <Route
                path="/safety"
                element={
                  <StepPlaceholderPage
                    title="Safety"
                    stepLabel="Placeholder · Full logic in Phase 2"
                    summary="Rule-based safety warnings with What, Why, What to do, and source citations will live here."
                  />
                }
              />
              <Route
                path="/family"
                element={
                  <StepPlaceholderPage
                    title="Family"
                    stepLabel="Placeholder · Full logic in Phase 3"
                    summary="Caregiver dashboard, missed-dose alerts, and sharing permissions will live here."
                  />
                }
              />
              <Route path="/all" element={<AllStubPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </DemoFamilyProvider>
    </AppSettingsProvider>
  );
}
