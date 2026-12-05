import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCog,
  MapPinned,
  ClipboardList,
  AlertTriangle,
  Landmark,
  Receipt,
  BarChart3,
  History,
  Settings
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import AdminHome from './AdminHome';
import AdminUsersPage from './AdminUsersPage';
import AdminVillagesPage from './AdminVillagesPage';
import AdminComplaintsPage from './AdminComplaintsPage';
import AdminFundsPage from './AdminFundsPage';
import AdminExpendituresPage from './AdminExpendituresPage';
import AdminAnalyticsPage from './AdminAnalyticsPage';
import AdminActivityLogsPage from './AdminActivityLogsPage';
import AdminSettingsPage from './AdminSettingsPage';
import ComplaintDetailsPage from '../../pages/ComplaintDetailsPage';
import NotificationsPage from '../../pages/NotificationsPage';

export default function AdminDashboard() {
  const navItems = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/citizens', label: 'Manage Citizens', icon: Users },
    { to: '/admin/staff', label: 'Manage Staff', icon: UserCog },
    { to: '/admin/villages', label: 'Manage Villages', icon: MapPinned },
    { to: '/admin/complaints', label: 'All Complaints', icon: ClipboardList },
    { to: '/admin/emergency', label: 'Emergency Complaints', icon: AlertTriangle },
    { to: '/admin/funds', label: 'Fund Allocation', icon: Landmark },
    { to: '/admin/expenditures', label: 'Expenditure Reports', icon: Receipt },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/logs', label: 'Activity Logs', icon: History },
    { to: '/admin/settings', label: 'Settings', icon: Settings }
  ];

  return (
    <DashboardLayout
      title="Admin Control Center"
      navItems={navItems}
      notificationsRoute="/admin/notifications"
    >
      <Routes>
        <Route path="dashboard" element={<AdminHome />} />
        <Route path="citizens" element={<AdminUsersPage roleMode="citizen" />} />
        <Route path="staff" element={<AdminUsersPage roleMode="staff" />} />
        <Route path="villages" element={<AdminVillagesPage />} />
        <Route path="complaints" element={<AdminComplaintsPage mode="all" />} />
        <Route path="emergency" element={<AdminComplaintsPage mode="emergency" />} />
        <Route path="complaints/:id" element={<ComplaintDetailsPage />} />
        <Route path="funds" element={<AdminFundsPage />} />
        <Route path="expenditures" element={<AdminExpendituresPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="logs" element={<AdminActivityLogsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </DashboardLayout>
  );
}
