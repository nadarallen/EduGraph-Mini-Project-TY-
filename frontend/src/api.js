// frontend/api.js
import axios from "axios";
import { auth } from "./firebase";

// Environment detection
const isLocal = window.location.hostname === "localhost" || 
                window.location.hostname === "127.0.0.1" || 
                window.location.hostname.startsWith("192.168.") ||
                window.location.hostname.endsWith(".local");

export const API = axios.create({
  // Use 127.0.0.1 specifically to avoid DNS resolution issues with 'localhost'
  baseURL: isLocal 
    ? "http://127.0.0.1:5001/api" 
    : "https://edugraph-mini-project-ty.onrender.com/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach Firebase ID token to every request
API.interceptors.request.use(
  async (config) => {
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        const idToken = await currentUser.getIdToken();
        config.headers.Authorization = `Bearer ${idToken}`;
      }
    } catch (err) {
      console.error("Error attaching auth token:", err);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
