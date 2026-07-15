import { Component, signal, computed, inject, OnInit, effect } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { InputFieldComponent } from '../../components/input-field/input-field'; // Import InputFieldComponent

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, InputFieldComponent], // Register InputFieldComponent
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {
  private router = inject(Router);
  private authService = inject(AuthService);

  // Theme state
  protected readonly isDarkMode = signal<boolean>(localStorage.getItem('theme') === 'dark');

  // Form states using Signals (Username replacing Email)
  protected readonly username = signal('');
  protected readonly password = signal('');
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal('');

  constructor() {
    effect(() => {
      const dark = this.isDarkMode();
      if (dark) {
        document.documentElement.classList.add('theme-dark');
        localStorage.setItem('theme', 'dark');
      } else {
        document.documentElement.classList.remove('theme-dark');
        localStorage.setItem('theme', 'light');
      }
    });
  }

  protected toggleTheme(): void {
    this.isDarkMode.update(dark => !dark);
  }

  ngOnInit(): void {
    // Redirect logged in user straight to layout console
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/']);
    }
  }

  // Real-time validations
  protected readonly isUsernameValid = computed(() => {
    return this.username().trim().length >= 3;
  });

  protected readonly isPasswordValid = computed(() => {
    return this.password().length >= 6;
  });

  protected readonly canSubmit = computed(() => {
    return this.isUsernameValid() && this.isPasswordValid() && !this.isLoading();
  });

  /**
   * Automatically populates the credentials for demo purposes.
   */
  protected quickFill(): void {
    this.username.set('emilys');
    this.password.set('emilyspass');
  }

  protected handleLogin(event: Event): void {
    event.preventDefault();

    if (!this.canSubmit()) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    // Connect to actual AuthService API via Axios Promises
    this.authService.login(this.username().trim(), this.password())
      .then(() => {
        this.isLoading.set(false);
        this.router.navigate(['/portal-select']);
      })
      .catch((err) => {
        this.isLoading.set(false);
        // Display validation errors returned by the Axios API response
        this.errorMessage.set(err.response?.data?.message || 'Login failed. Please check your credentials.');
      });
  }
}
