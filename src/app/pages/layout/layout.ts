import { Component, signal, effect, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { UpperCasePipe } from '@angular/common'; // Import UpperCasePipe for portal tag rendering
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

// Import child feature components directly for single-page tab layouts
import { ProductsComponent } from '../products/products';
import { CartComponent } from '../cart/cart';
import { OrdersComponent } from '../orders/orders';
import { CheckoutComponent } from '../checkout/checkout';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    UpperCasePipe,
    ProductsComponent,
    CartComponent,
    OrdersComponent,
    CheckoutComponent
  ], // Register child selector components
  templateUrl: './layout.html',
  styleUrl: './layout.css'
})
export class LayoutComponent implements OnInit {
  private router = inject(Router);
  protected authService = inject(AuthService);
  protected cartService = inject(CartService); // Inject CartService to manage active tab selection

  // Theme state
  protected readonly isDarkMode = signal<boolean>(localStorage.getItem('theme') === 'dark');

  // Portal selection state ('admin' | 'billing' | null)
  protected readonly portalMode = signal<string | null>(null);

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

  ngOnInit(): void {
    // Verify session freshness on Layout mount using sessionStorage
    const token = sessionStorage.getItem('token');
    if (token) {
      this.authService.getUserProfile().catch((err) => {
        console.warn('[Session Verification] Token validation failed on startup. Redirecting to login...', err);
        this.authService.logout();
      });

      // Load portal mode from session storage if it exists
      const cachedPortal = sessionStorage.getItem('portalMode');
      if (cachedPortal === 'admin' || cachedPortal === 'billing') {
        this.portalMode.set(cachedPortal);
      }

      // Synchronize shopping cart details from session on startup
      this.cartService.loadUserCart();
    }
  }

  /**
   * Sets the portal mode and handles default tab redirects.
   */
  protected selectPortal(mode: 'admin' | 'billing'): void {
    this.portalMode.set(mode);
    sessionStorage.setItem('portalMode', mode);
    
    if (mode === 'billing') {
      this.cartService.activeTab.set('cart'); // Default tab for billing is Shopping Cart
    } else {
      this.cartService.activeTab.set('products'); // Default tab for admin is Products Catalog
    }
  }

  /**
   * Returns back to portal selection screen.
   */
 protected switchPortal(): void {
  sessionStorage.removeItem('portalMode');
  this.router.navigate(['/portal-select']);
}

  /**
   * Toggles the active navigation tab.
   */
  protected selectTab(tab: string): void {
    this.cartService.activeTab.set(tab);
  }

  protected toggleTheme(): void {
    this.isDarkMode.update(dark => !dark);
  }

  // Global logout handler
  protected logout(): void {
    sessionStorage.removeItem('portalMode'); // Clear portal state on logout
    this.authService.logout();
  }
}
