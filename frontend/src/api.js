// frontend/api.js
import axios from "axios";
import { auth } from "./firebase";

export const API = axios.create({
  baseURL: "https://edugraph-mini-project-ty.onrender.com/api",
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
