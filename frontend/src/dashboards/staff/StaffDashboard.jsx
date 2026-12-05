import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  AlertTriangle,
  FileCheck,
  Map as MapIcon,
  Wallet,
  Receipt,
  BarChart3,
  User
} from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import StaffHome from './StaffHome';
import StaffIssuesPage from './StaffIssuesPage';
import StaffMapView from './StaffMapView';
import StaffFundsPage from './StaffFundsPage';
import StaffExpendituresPage from './StaffExpendituresPage';
import StaffReportsPage from './StaffReportsPage';
import ComplaintDetailsPage from '../../pages/ComplaintDetailsPage';
import NotificationsPage from '../../pages/NotificationsPage';
import ProfilePage from '../../pages/ProfilePage';

export default function StaffDashboard() {
  const [emergencyCount, setEmergencyCount] = useState(0);

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => {
        setEmergencyCount(res.data?.data?.emergencyIssues?.length || 0);
      })
      .catch(() => {});
  }, []);

  const navItems = [
    { to: '/staff/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/staff/issues', label: 'All Issues', icon: ListTodo },
    { to: '/staff/emergency', label: 'Emergency Issues', icon: AlertTriangle, badge: emergencyCount },
    { to: '/staff/normal', label: 'Normal Issues', icon: FileCheck },
    { to: '/staff/map', label: 'Map View', icon: MapIcon },
    { to: '/staff/funds', label: 'Fund Management', icon: Wallet },
    { to: '/staff/expenditures', label: 'Expenditure Records', icon: Receipt },
    { to: '/staff/reports', label: 'Reports', icon: BarChart3 },
    { to: '/staff/profile', label: 'Profile', icon: User }
  ];

  return (
    <DashboardLayout
      title="Grama Sachivalayam Staff Portal"
      navItems={navItems}
      notificationsRoute="/staff/notifications"
    >
      <Routes>
        <Route path="dashboard" element={<StaffHome />} />
        <Route path="issues" element={<StaffIssuesPage mode="all" />} />
        <Route path="emergency" element={<StaffIssuesPage mode="emergency" />} />
        <Route path="normal" element={<StaffIssuesPage mode="normal" />} />
        <Route path="issues/:id" element={<ComplaintDetailsPage />} />
        <Route path="map" element={<StaffMapView />} />
        <Route path="funds" element={<StaffFundsPage />} />
        <Route path="expenditures" element={<StaffExpendituresPage />} />
        <Route path="reports" element={<StaffReportsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </DashboardLayout>
  );
}
