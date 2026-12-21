import axios from 'axios';
import DeviceInfo from 'react-native-device-info';
import Toast from 'react-native-toast-message';
import { getToken, clearAuth } from '../utils/secureStorage';
import { storage } from '../utils/storage';
import { USER_KEY } from '../constants/config';
import { store } from '../app/store';
import { logout } from '../features/auth/slice';
import { API_BASE_URL } from '../constants/config';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/`,
  headers: {
    'Content-Type': 'application/json',
    // Lets the server tell out-of-date apps to update (builds before 14 don't send it)
    'X-App-Version-Code': String(DeviceInfo.getBuildNumber()),
    'X-App-Version-Name': DeviceInfo.getVersion(),
  },
  timeout: 15000,
});

api.interceptors.request.use(
  async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Only a 401 (authentication failure / expired token) should clear the
    // session. A 403 means the token is valid but lacks permission for that
    // specific action — clearing auth here nukes the token and cascades every
    // subsequent request into a 401, breaking the whole app over one denied call.
    if (error.response && error.response.status === 401) {
      await clearAuth();
      // Expired/invalid session (tokens last 24 h): send the user back to the
      // login screen instead of leaving them in the app with no permissions,
      // an empty side menu and every request failing.
      const isLoginCall = String(error.config?.url || '').includes('auth/login');
      if (!isLoginCall && store.getState().auth.user) {
        await storage.remove(USER_KEY);
        store.dispatch(logout());
        Toast.show({ type: 'info', text1: 'Session expired', text2: 'Please log in again.' });
      }
    }
    return Promise.reject(error);
  },
);

export default api;
