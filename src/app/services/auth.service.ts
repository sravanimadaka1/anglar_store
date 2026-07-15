import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { axiosClient, setUnauthorizedCallback } from './axios-client';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private router = inject(Router);

  // Reactive signal representing the currently logged in user
  readonly currentUser = signal<any>(null);

  constructor() {
    // 1. Link Axios 401 response interceptor to this logout routine
    setUnauthorizedCallback(() => this.logout());

    // 2. Rehydrate local state from sessionStorage on instantiation
    const cachedUser = sessionStorage.getItem('user');
    if (cachedUser) {
      try {
        this.currentUser.set(JSON.parse(cachedUser));
      } catch (e) {
        // Safe json fallbacks
      }
    }

    // 3. Verify session freshness on load if token is found
    const token = sessionStorage.getItem('token');
    if (token) {
      this.getUserProfile().catch((err) => {
        console.warn('[Auth Service Startup] Token validation failed. Logging out...', err);
        this.logout();
      });
    }
  }

  /**
   * Fetches the current logged in user's profile details using Axios.
   * Returns a Promise resolving to the user profile metadata.
   */
  getUserProfile(): Promise<any> {
    return axiosClient.get('/auth/me')
      .then(response => {
        const user = response.data;
        // Cache user details inside sessionStorage
        sessionStorage.setItem('user', JSON.stringify(user));
        sessionStorage.setItem('isLoggedIn', 'true');
        
        // Update the reactive signal
        this.currentUser.set(user);
        return user;
      });
  }

  /**
   * Sends user credentials to dummyjson login API via Axios.
   * Returns a Promise.
   */
  login(username: string, password: string): Promise<any> {
    return axiosClient.post('/user/login', {
      username,
      password,
      expiresInMins: 30
    })
    .then(response => {
      // Safe check for both 'token' and 'accessToken' properties returned by the API
      const token = response.data.token || response.data.accessToken;
      const refreshToken = response.data.refreshToken;
      
      sessionStorage.setItem('token', token);
      if (refreshToken) {
        sessionStorage.setItem('refreshToken', refreshToken);
      }
      
      // Fetch full profile info from /auth/me to populate local state
      return this.getUserProfile();
    });
  }

  /**
   * Destroys active session tokens and clears cached metadata from sessionStorage.
   * Redirects to the login screen.
   */
  logout(): void {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('refreshToken');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('activeCart'); // Clear shopping cart cache on logout
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  /**
   * Simple check to determine if the user is authenticated.
   */
  isAuthenticated(): boolean {
    return this.currentUser() !== null || sessionStorage.getItem('isLoggedIn') === 'true';
  }
}
