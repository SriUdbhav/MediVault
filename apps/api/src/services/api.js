
import axios from "axios";
import { Capacitor } from "@capacitor/core";

const API_BASE_URL = Capacitor.isNativePlatform()
  ? "http://10.174.92.120:7000/api"
  : "http://localhost:7000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
});

const getToken = () => {
  const storage = Capacitor.isNativePlatform()
    ? localStorage
    : sessionStorage;

  return storage.getItem("medivault_token");
};

api.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
