import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppSettingsProvider } from './context/AppSettingsContext';
import { DemoFamilyProvider } from './context/DemoFamilyContext';
import { SafetyCheckProvider } from './context/SafetyCheckContext';
import { DoseLogProvider } from './context/DoseLogContext';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import { TodayPage } from './pages/TodayPage';
import { HealthProfilePage } from './pages/HealthProfilePage';
import { EmergencyCardPage } from './pages/EmergencyCardPage';
import { AllPage } from './pages/AllPage';
import { MedicinesPage } from './pages/MedicinesPage';
import { SafetyPage } from './pages/SafetyPage';
import { FamilyPage } from './pages/FamilyPage';
import { TestingPage } from './pages/TestingPage';

export function App() {
  return (
    <AppSettingsProvider>
      <DemoFamilyProvider>
        <SafetyCheckProvider>
          <DoseLogProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />

                {/* Patient app routes under /app/* (reserving /doctor/* and /admin/* for later phases) */}
                <Route path="/app" element={<AppShell />}>
                  <Route index element={<Navigate to="/app/today" replace />} />
                  <Route path="today" element={<TodayPage />} />
                  <Route path="profile" element={<HealthProfilePage />} />
                  <Route path="card" element={<EmergencyCardPage />} />
                  <Route path="medicines" element={<MedicinesPage />} />
                  <Route path="safety" element={<SafetyPage />} />
                  <Route path="family" element={<FamilyPage />} />
                  <Route path="testing" element={<TestingPage />} />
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
          </DoseLogProvider>
        </SafetyCheckProvider>
      </DemoFamilyProvider>
    </AppSettingsProvider>
  );
}
