import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Custom injection hook that simplifies accessing AuthService.
 */
export function useAuth() {
  return inject(AuthService);
}
