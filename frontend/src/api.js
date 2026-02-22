// frontend/api.js
import axios from "axios";

export const API = axios.create({
  baseURL: "http://localhost:5001/api", // backend base URL
  headers: {
    "Content-Type": "application/json", // ensures JSON body is sent correctly
  },
});
