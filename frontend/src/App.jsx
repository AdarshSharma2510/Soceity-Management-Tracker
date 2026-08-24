import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './state/AuthContext.jsx';
import Layout from './components/Layout.jsx';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

import ResidentDashboard from './pages/resident/Dashboard.jsx';
import MyComplaints from './pages/resident/MyComplaints.jsx';
import CreateComplaint from './pages/resident/CreateComplaint.jsx';
import ComplaintDetails from './pages/resident/ComplaintDetails.jsx';
import ResidentNotices from './pages/resident/Notices.jsx';

import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminComplaints from './pages/admin/Complaints.jsx';
import AdminComplaintDetails from './pages/admin/ComplaintDetails.jsx';
import AdminNotices from './pages/admin/Notices.jsx';
import AdminSettings from './pages/admin/Settings.jsx';

function RequireAuth({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />;
  }
  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register />} />

      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        {/* Resident routes */}
        <Route path="/dashboard" element={<RequireAuth role="resident"><ResidentDashboard /></RequireAuth>} />
        <Route path="/complaints" element={<RequireAuth role="resident"><MyComplaints /></RequireAuth>} />
        <Route path="/complaints/new" element={<RequireAuth role="resident"><CreateComplaint /></RequireAuth>} />
        <Route path="/complaints/:id" element={<RequireAuth role="resident"><ComplaintDetails /></RequireAuth>} />
        <Route path="/notices" element={<RequireAuth role="resident"><ResidentNotices /></RequireAuth>} />

        {/* Admin routes */}
        <Route path="/admin/dashboard" element={<RequireAuth role="admin"><AdminDashboard /></RequireAuth>} />
        <Route path="/admin/complaints" element={<RequireAuth role="admin"><AdminComplaints /></RequireAuth>} />
        <Route path="/admin/complaints/:id" element={<RequireAuth role="admin"><AdminComplaintDetails /></RequireAuth>} />
        <Route path="/admin/notices" element={<RequireAuth role="admin"><AdminNotices /></RequireAuth>} />
        <Route path="/admin/settings" element={<RequireAuth role="admin"><AdminSettings /></RequireAuth>} />
      </Route>

      <Route path="*" element={<Navigate to={user ? (user.role === 'admin' ? '/admin/dashboard' : '/dashboard') : '/login'} replace />} />
    </Routes>
  );
}
