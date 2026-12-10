
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { Capacitor } from "@capacitor/core";
import api from "../services/api";

const AuthContext = createContext(null);

const getTokenStorage = () => {
  return Capacitor.isNativePlatform()
    ? localStorage
    : sessionStorage;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const getToken = () => {
    return getTokenStorage().getItem("medivault_token");
  };

  const saveToken = (token) => {
    getTokenStorage().setItem("medivault_token", token);
  };

  const removeToken = () => {
    getTokenStorage().removeItem("medivault_token");
  };

  const refreshUser = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setUser(null);
      return null;
    }

    try {
      const response = await api.get("/auth/me");

      const updatedUser = response.data.user;

      setUser(updatedUser);

      return updatedUser;
    } catch (error) {
      if (error.response?.status === 401) {
        removeToken();
        setUser(null);
      }

      throw error;
    }
  }, []);

  useEffect(() => {
    const verifyUser = async () => {
      try {
        const token = getToken();

        if (!token) {
          setUser(null);
          return;
        }

        await refreshUser();
      } catch (error) {
        console.error(
          "Authentication verification failed:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    verifyUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const response = await api.post(
      "/auth/login",
      credentials
    );

    saveToken(response.data.token);
    setUser(response.data.user);

    return response.data;
  };

  const register = async (details) => {
    const response = await api.post(
      "/auth/register",
      details
    );

    saveToken(response.data.token);
    setUser(response.data.user);

    return response.data;
  };

  const updateUser = useCallback((updatedDetails) => {
    setUser((previousUser) => {
      if (!previousUser) return previousUser;

      return {
        ...previousUser,
        ...updatedDetails,
      };
    });
  }, []);

  const logout = useCallback(() => {
    removeToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
