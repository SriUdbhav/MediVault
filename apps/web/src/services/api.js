
import axios from "axios";
import { Capacitor } from "@capacitor/core";

const api = axios.create({
  baseURL: "http://localhost:7000/api",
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
