import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [DecimalPipe, FormsModule], // Removed RouterLink
  templateUrl: './cart.html',
  styleUrl: './cart.css'
})
export class CartComponent implements OnInit {
  private router = inject(Router);
  private authService = inject(AuthService);
  private productService = inject(ProductService);
  protected cartService = inject(CartService);

  // Barcode scanner states using Signals
  protected readonly barcodeInput = signal('');
  protected readonly scanLoading = signal(false);
  protected readonly scanSuccessMessage = signal('');
  protected readonly scanErrorMessage = signal('');

  ngOnInit(): void {
    // Route guard checks
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    // Refresh cart details on page load to sync state
    this.cartService.loadUserCart();
  }

  /**
   * Updates the shared activeTab signal to checkout tab.
   */
  protected navigateToCheckout(): void {
    this.cartService.activeTab.set('checkout');
  }

  /**
   * Simulates scanning a product barcode by its numeric ID.
   */
  protected handleScan(event?: Event): void {
    if (event) {
      event.preventDefault();
    }

    const val = this.barcodeInput().trim();
    if (!val) return;

    const productId = parseInt(val, 10);
    if (isNaN(productId) || productId < 1 || productId > 194) {
      this.scanErrorMessage.set('Invalid barcode format. Please enter a product ID number (1-100).');
      this.scanSuccessMessage.set('');
      return;
    }

    this.scanLoading.set(true);
    this.scanErrorMessage.set('');
    this.scanSuccessMessage.set('');

    this.productService.getProductById(productId)
      .then(product => {
        this.cartService.addToCart(product).then(() => {
          this.scanLoading.set(false);
          this.scanSuccessMessage.set(`[SCANNED] Added "${product.title}" to cart!`);
          this.barcodeInput.set('');
          
          setTimeout(() => this.scanSuccessMessage.set(''), 3500);
        });
      })
      .catch(err => {
        this.scanLoading.set(false);
        this.scanErrorMessage.set(`Product barcode #${productId} not found on the server.`);
      });
  }

  /**
   * Helper preset scanner shortcut
   */
  protected scanPreset(id: number): void {
    this.barcodeInput.set(id.toString());
    this.handleScan();
  }

  /**
   * Increases the product item quantity inside the cart.
   */
  protected incrementQty(productId: number, currentQty: number): void {
    this.cartService.updateQuantity(productId, currentQty + 1);
  }

  /**
   * Decreases the product item quantity inside the cart.
   * Removes from cart if it drops below 1.
   */
  protected decrementQty(productId: number, currentQty: number): void {
    this.cartService.updateQuantity(productId, currentQty - 1);
  }

  /**
   * Removes item from the cart completely.
   */
  protected removeItem(productId: number): void {
    this.cartService.updateQuantity(productId, 0);
  }

  /**
   * Clears the entire cart items list.
   */
  protected clear(): void {
    this.cartService.clearCart();
  }
}
