
import axios from "axios";
import { Capacitor } from "@capacitor/core";

const isProduction = import.meta.env.MODE === "production";
const configuredBaseURL = import.meta.env.VITE_API_BASE_URL?.trim();
const API_BASE_URL =
  configuredBaseURL ||
  (!isProduction ? "http://localhost:7000/api" : "");

if (!API_BASE_URL) {
  throw new Error(
    "VITE_API_BASE_URL must be set to the production API URL."
  );
}

if (isProduction && new URL(API_BASE_URL).protocol !== "https:") {
  throw new Error("The production API URL must use HTTPS.");
}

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
