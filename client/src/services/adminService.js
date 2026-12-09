import api from "./api";

export const getAdminStats = async () => {
  const response = await api.get("/admin/stats");
  return response.data;
};

export const getAnalytics = async (params = {}) => {
  const response = await api.get("/admin/analytics", { params });
  return response.data;
};

export const getVolunteers = async () => {
  const response = await api.get("/admin/volunteers");
  return response.data;
};

export const getAdminRequests = async () => {
  const response = await api.get("/admin/requests");
  return response.data;
};

export const approveAdminRequest = async (id) => {
  const response = await api.post(`/admin/requests/${id}/approve`);
  return response.data;
};

export const rejectAdminRequest = async (id) => {
  const response = await api.post(`/admin/requests/${id}/reject`);
  return response.data;
};

export const getAdmins = async () => {
  const response = await api.get("/admin/admins");
  return response.data;
};

export const updateAdminLevel = async (id, adminLevel) => {
  const response = await api.patch(`/admin/admins/${id}/level`, { adminLevel });
  return response.data;
};

export const updateAdminStatus = async (id, isActive) => {
  const response = await api.patch(`/admin/admins/${id}/status`, { isActive });
  return response.data;
};

export const demoteAdminToVolunteer = async (id) => {
  const response = await api.patch(`/admin/admins/${id}/demote`);
  return response.data;
};



