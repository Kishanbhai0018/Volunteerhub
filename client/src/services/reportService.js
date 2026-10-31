import api from "./api";

export const getSummaryReport = async (params = {}) => {
  const response = await api.get("/reports/summary", { params });
  return response.data;
};

export const exportCSV = async (params = {}) => {
  const response = await api.get("/reports/export-csv", {
    params,
    responseType: "blob",
  });
  return response.data;
};

export const exportPDF = async (params = {}) => {
  const response = await api.get("/reports/export-pdf", {
    params,
    responseType: "blob",
  });
  return response.data;
};
