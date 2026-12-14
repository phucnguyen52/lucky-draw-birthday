import { Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout from '../layout/Auth/AuthLayout.jsx';
import MainLayout from '../layout/Main/MainLayout.jsx';
import GamePage from '../page/Game/GamePage.jsx';
import LoginPage from '../page/Login/LoginPage.jsx';
import EmployeesPage from '../page/Admin/EmployeesPage.jsx';
import PrizesPage from '../page/Admin/PrizesPage.jsx';
import ResultsPage from '../page/Admin/ResultsPage.jsx';
import BackgroundsPage from '../page/Admin/BackgroundsPage.jsx';
import EventPage from '../page/Admin/EventPage.jsx';
import SoundsPage from '../page/Admin/SoundsPage.jsx';
import SystemPage from '../page/Admin/SystemPage.jsx';

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<GamePage />} />

      <Route element={<AuthLayout />}>
        <Route path="/admin/login" element={<LoginPage />} />
      </Route>

      <Route path="/admin" element={<MainLayout />}>
        <Route index element={<Navigate to="employees" replace />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="prizes" element={<PrizesPage />} />
        <Route path="event" element={<EventPage />} />
        <Route path="results" element={<ResultsPage />} />
        <Route path="backgrounds" element={<BackgroundsPage />} />
        <Route path="sounds" element={<SoundsPage />} />
        <Route path="system" element={<SystemPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
