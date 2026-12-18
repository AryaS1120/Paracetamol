import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppSettingsProvider } from './context/AppSettingsContext';
import { AppShell } from './components/layout/AppShell';
import { LandingStubPage, StepPlaceholderPage } from './pages/StepPlaceholders';

export function App() {
  return (
    <AppSettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingStubPage />} />
          <Route element={<AppShell />}>
            <Route
              path="/today"
              element={
                <StepPlaceholderPage
                  title="Today"
                  stepLabel="Scheduled for Step 3"
                  summary="The Today day path timeline with preloaded guest demo data will be built in Step 3."
                />
              }
            />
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
            <Route
              path="/all"
              element={
                <StepPlaceholderPage
                  title="All"
                  stepLabel="Scheduled for Step 4"
                  summary="Grouped feature tiles with search will be built in Step 4."
                />
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppSettingsProvider>
  );
}
