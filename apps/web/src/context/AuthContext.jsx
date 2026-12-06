
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch the latest logged-in user details.
  const refreshUser = useCallback(async () => {
    const token = sessionStorage.getItem("medivault_token");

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
        sessionStorage.removeItem("medivault_token");
        setUser(null);
      }

      throw error;
    }
  }, []);

  // Verify authentication when the application loads.
  useEffect(() => {
    const verifyUser = async () => {
      try {
        const token = sessionStorage.getItem("medivault_token");

        if (!token) {
          setUser(null);
          return;
        }

        await refreshUser();
      } catch (error) {
        console.error("Authentication verification failed:", error);
      } finally {
        setLoading(false);
      }
    };

    verifyUser();
  }, [refreshUser]);

  // Login
  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);

    sessionStorage.setItem("medivault_token", response.data.token);

    setUser(response.data.user);

    return response.data;
  };

  // Registration
  const register = async (details) => {
    const response = await api.post("/auth/register", details);

    sessionStorage.setItem("medivault_token", response.data.token);

    setUser(response.data.user);

    return response.data;
  };

  // Update user details in application state.
  const updateUser = useCallback((updatedDetails) => {
    setUser((previousUser) => {
      if (!previousUser) return previousUser;

      return {
        ...previousUser,
        ...updatedDetails,
      };
    });
  }, []);

  // Logout
  const logout = useCallback(() => {
    sessionStorage.removeItem("medivault_token");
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
