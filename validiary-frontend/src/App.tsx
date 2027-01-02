import Profile from './pages/Profile';
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import SharedDocument from './pages/SharedDocument';
import FamilySettings from './pages/FamilySettings';
import ReadinessHub from './pages/ReadinessHub';
import VaultSimulatorPage from './pages/VaultSimulatorPage';
import RemindersPage from './pages/RemindersPage';
import { ThemeProvider, useTheme } from './context/ThemeContext';

const AppContent: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <>
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          style: {
            borderRadius: '12px',
            background: isDark ? '#18181b' : '#ffffff',
            color: isDark ? '#f4f4f5' : '#09090b',
            border: isDark ? '1px solid #27272a' : '1px solid #e4e4e7',
            fontWeight: 'bold',
          },
        }}
      />

      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/signup" element={<Register />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/readiness" element={<ReadinessHub />} />
        <Route path="/simulator" element={<VaultSimulatorPage />} />
        <Route path="/reminders" element={<RemindersPage />} />
        <Route path="/shared/:token" element={<SharedDocument />} />
        <Route path="/family" element={<FamilySettings />} />
      </Routes>
    </>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;
