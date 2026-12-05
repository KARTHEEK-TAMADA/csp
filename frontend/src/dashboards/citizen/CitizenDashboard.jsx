import { Routes, Route, Navigate } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, FileText, Bell, User } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import CitizenHome from './CitizenHome';
import ReportIssuePage from './ReportIssuePage';
import MyComplaintsPage from './MyComplaintsPage';
import ComplaintDetailsPage from '../../pages/ComplaintDetailsPage';
import NotificationsPage from '../../pages/NotificationsPage';
import ProfilePage from '../../pages/ProfilePage';

export default function CitizenDashboard() {
  const navItems = [
    { to: '/citizen/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/citizen/report', label: 'Report Issue', icon: PlusCircle },
    { to: '/citizen/complaints', label: 'My Complaints', icon: FileText },
    { to: '/citizen/notifications', label: 'Notifications', icon: Bell },
    { to: '/citizen/profile', label: 'Profile', icon: User }
  ];

  return (
    <DashboardLayout
      title="Citizen Portal"
      navItems={navItems}
      notificationsRoute="/citizen/notifications"
    >
      <Routes>
        <Route path="dashboard" element={<CitizenHome />} />
        <Route path="report" element={<ReportIssuePage />} />
        <Route path="complaints" element={<MyComplaintsPage />} />
        <Route path="complaints/:id" element={<ComplaintDetailsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </DashboardLayout>
  );
}
