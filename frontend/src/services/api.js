import axios from 'axios';

// Base URL comes from the Vite env variable, e.g. VITE_API_URL=http://localhost:5000
const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/v1`,
});

export const authHeader = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

// Pull the server's { success:false, message } out of an axios error.
export const errorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || fallback;

export default api;
