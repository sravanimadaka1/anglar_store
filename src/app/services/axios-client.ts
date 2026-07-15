import axios from 'axios';

// Create a unified Axios instance for all API calls
export const axiosClient = axios.create({
  baseURL: 'https://dummyjson.com',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Reference to execute global logout on 401 expiries (bound by AuthService)
let onUnauthorizedCallback: () => void = () => {};

export function setUnauthorizedCallback(callback: () => void): void {
  onUnauthorizedCallback = callback;
}

// Request Interceptor: Automatically inject Authorization header
axiosClient.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('token');
    if (token && token !== 'undefined') {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Queue management variables for concurrent requests during active silent token refresh
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response Interceptor: Capture global 401 errors and handle silent token refresh
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error status is 401 Unauthorized and request has not already been retried
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      // 1. Create a promise that queues this request and resolves with the retried client call
      const retryRequest = new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
      .then(token => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return axiosClient(originalRequest);
      })
      .catch(err => {
        return Promise.reject(err);
      });

      // 2. If no refresh is in progress, initiate the refresh process
      if (!isRefreshing) {
        isRefreshing = true;

        const refreshToken = sessionStorage.getItem('refreshToken');
        if (!refreshToken) {
          isRefreshing = false;
          onUnauthorizedCallback();
          processQueue(error, null); // Reject the queued requests (including this one)
          return retryRequest;
        }

        try {
          console.log('[Axios Client] 401 Unauthorized. Attempting silent token refresh...');

          // Call the DummyJSON token refresh endpoint using standalone axios instance
          // to prevent requests from looping back into this interceptor
          const refreshResponse = await axios.post('https://dummyjson.com/auth/refresh', {
            refreshToken: refreshToken,
            expiresInMins: 30
          }, {
            headers: { 'Content-Type': 'application/json' }
          });

          const newToken = refreshResponse.data.token || refreshResponse.data.accessToken;
          const newRefreshToken = refreshResponse.data.refreshToken;

          // Cache updated tokens in sessionStorage
          sessionStorage.setItem('token', newToken);
          if (newRefreshToken) {
            sessionStorage.setItem('refreshToken', newRefreshToken);
          }

          console.log('[Axios Client] Silent token refresh successful! Processing queued requests.');

          // Resolve all queued requests (including the trigger request) with the new token
          processQueue(null, newToken);
          isRefreshing = false;
        } catch (refreshError) {
          console.error('[Axios Client] Silent token refresh failed. Redirecting to login...', refreshError);
          
          // Reject all queued requests (including the trigger request)
          processQueue(refreshError, null);
          isRefreshing = false;
          onUnauthorizedCallback();
        }
      }

      // 3. Return the retry promise
      return retryRequest;
    }

    return Promise.reject(error);
  }
);
