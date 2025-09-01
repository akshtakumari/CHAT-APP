import { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

const backendUrl = import.meta.env.VITE_BACKEND_URL;
axios.defaults.baseURL = backendUrl;

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [socket, setSocket] = useState(null);

  const setAuthToken = (tok) => {
    if (tok) {
      localStorage.setItem("token", tok);
      axios.defaults.headers.common["Authorization"] = `Bearer ${tok}`;
      setToken(tok);
    } else {
      localStorage.removeItem("token");
      delete axios.defaults.headers.common["Authorization"];
      setToken(null);
    }
  };

  const checkAuth = async () => {
    try {
      const { data } = await axios.get("/api/auth/check-auth");
      if (data.success) {
        setAuthUser(data.user || data.userData);
        if (!socket || !socket.connected) connectSocket(data.user || data.userData);
      } else {
        setAuthToken(null);
        setAuthUser(null);
      }
    } catch (error) {
      setAuthToken(null);
      setAuthUser(null);
      toast.error(error.response?.data?.message || "Session expired. Please log in again.");
    }
  };

  const login = async (state, credentials) => {
    try {
      const path = state === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const { data } = await axios.post(path, credentials);

      if (data.success) {
        const receivedToken = data.token;
        setAuthToken(receivedToken);
        setAuthUser(data.userData || data.user);
        connectSocket(data.userData || data.user);
        toast.success(data.message || "Logged in");
      } else {
        toast.error(data.message || "Login failed");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const logout = () => {
    setAuthToken(null);
    setAuthUser(null);
    setOnlineUsers([]);
    socket?.disconnect();
    setSocket(null);
    toast.success("Logged out successfully");
  };

  const updateProfile = async (body) => {
    try {
      const token = localStorage.getItem("token");
      const { data } = await axios.put("/api/auth/update-profile", body, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setAuthUser(data.userData || data.user);
        toast.success("Profile updated successfully");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const connectSocket = (userData) => {
    if (!userData) return;
    if (socket?.connected) return;

    const newSocket = io(backendUrl, {
      query: { userId: userData._id }
    });

    setSocket(newSocket);
    newSocket.on("getOnlineUsers", (userIds) => setOnlineUsers(userIds));
    newSocket.on("connect_error", (err) => console.warn("Socket connect error:", err.message));
  };

  useEffect(() => {
    const stored = localStorage.getItem("token");
    if (stored) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${stored}`;
      setToken(stored);
      checkAuth();
    }
  }, []);

  useEffect(() => {
    return () => {
      socket?.disconnect();
    };
  }, [socket]);

  const value = {
    axios,
    authUser,
    onlineUsers,
    socket,
    login,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
