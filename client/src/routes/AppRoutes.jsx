import { Routes, Route } from "react-router-dom";

import Landing from "../pages/Landing";
import Login from "../pages/Login";
import Register from "../pages/Register";
import Dashboard from "../pages/Dashboard";
import Events from "../pages/Events";
import MyApplications from "../pages/MyApplications";
import Volunteers from "../pages/Volunteers";
import Reports from "../pages/admin/Reports";
import EventDetails from "../pages/EventDetails";
import CreateEvent from "../admin/CreateEvent";
import EditEvent from "../admin/EditEvent";
import ManageEvents from "../admin/ManageEvents";
import AdminApplications from "../pages/admin/AdminApplications";
import AdminDashboard from "../pages/admin/AdminDashboard";
import Profile from "../pages/Profile";
import SecurityLogs from "../pages/admin/SecurityLogs";
import AdminRequests from "../pages/admin/AdminRequests";

import ProtectedRoute from "./ProtectedRoute";
import AdminRoute from "./AdminRoute";

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Authenticated User Pages */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/events"
        element={
          <ProtectedRoute>
            <Events />
          </ProtectedRoute>
        }
      />
      <Route
        path="/events/:id"
        element={
          <ProtectedRoute>
            <EventDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/applications"
        element={
          <ProtectedRoute>
            <MyApplications />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* Admin Only Pages Guarded by AdminRoute */}
      <Route
        path="/admin/dashboard"
        element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <AdminRoute>
            <ManageEvents />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/events/create"
        element={
          <AdminRoute>
            <CreateEvent />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/events/edit/:id"
        element={
          <AdminRoute>
            <EditEvent />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/applications"
        element={
          <AdminRoute>
            <AdminApplications />
          </AdminRoute>
        }
      />
      <Route
        path="/volunteers"
        element={
          <AdminRoute>
            <Volunteers />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <AdminRoute>
            <Reports />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/security-logs"
        element={
          <AdminRoute>
            <SecurityLogs />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/requests"
        element={
          <AdminRoute>
            <AdminRequests />
          </AdminRoute>
        }
      />
    </Routes>
  );
};

export default AppRoutes;
