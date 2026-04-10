import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api/v1";

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 3000,
  headers: {
    "Content-Type": "application/json"
  }
});

export const fetchLatestReading = async () => {
  const response = await apiClient.get("/sensor-data/latest");
  return response.data?.data ?? null;
};

export const fetchSensorHistory = async (limit = 100) => {
  const response = await apiClient.get("/sensor-data/history", {
    params: { limit }
  });

  return response.data?.data ?? [];
};

export default {
  fetchLatestReading,
  fetchSensorHistory
};
