import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// Use local machine IP for physical device testing with Expo Go
// Standard Expo env var support (SDK 49+)
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.12:5001/api';

const client = axios.create({
  baseURL: API_URL,
});

client.interceptors.request.use(async (config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default client;
