import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { axiosClient } from '../../services/axios-client'; // Import axiosClient for simulated mock API post logging
import { InputFieldComponent } from '../../components/input-field/input-field'; // Import InputFieldComponent

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [FormsModule, DecimalPipe, InputFieldComponent], // Register InputFieldComponent
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class CheckoutComponent implements OnInit {
  private router = inject(Router);
  private authService = inject(AuthService);
  protected cartService = inject(CartService);

  // Billing shipping details
  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly address = signal('');

  // Card details
  protected readonly cardNumber = signal('');
  protected readonly cardExpiry = signal('');
  protected readonly cardCvv = signal('');

  // Payment & Order states
  protected readonly paymentMethod = signal('card'); // 'card' | 'upi'
  protected readonly isProcessing = signal(false);
  protected readonly isSuccess = signal(false);
  protected readonly txnId = signal('');
  protected readonly orderId = signal(''); // Store simulated billing order ID

  ngOnInit(): void {
    // Route guard checks
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    // Redirect back to products catalog tab if trying to checkout on an empty cart
    const cart = this.cartService.activeCart();
    if (!this.isSuccess() && (!cart || cart.products.length === 0)) {
      console.warn('[Checkout] Empty cart detected. Redirecting to catalog.');
      this.cartService.activeTab.set('products');
    }

    // Populate billing default names from authenticated user profile
    const user = this.authService.currentUser();
    if (user) {
      this.name.set(`${user.firstName} ${user.lastName}`);
      this.email.set(user.email);
    }
  }

  protected selectPaymentMethod(method: 'card' | 'upi'): void {
    this.paymentMethod.set(method);
  }

  /**
   * Simulates payment authorization, logs simulated post requests to DummyJSON,
   * and saves order records in the user session storage orders list.
   */
  protected handlePay(event: Event): void {
    event.preventDefault();
    if (this.isProcessing()) return;

    const cart = this.cartService.activeCart();
    if (!cart || cart.products.length === 0) return;

    this.isProcessing.set(true);

    // 1. Generate Transaction ID
    const mockTxn = 'TXN-' + Math.floor(10000000 + Math.random() * 90000000);
    this.txnId.set(mockTxn);

    // 2. Generate unique Billing Order ID
    const mockOrder = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
    this.orderId.set(mockOrder);

    // 3. Prepare payload simulating billing transaction status
    const orderPayload = {
      orderId: mockOrder,
      txnId: mockTxn,
      billingName: this.name(),
      billingEmail: this.email(),
      shippingAddress: this.address(),
      products: cart.products,
      amount: cart.discountedTotal,
      paymentMethod: this.paymentMethod(),
      paymentStatus: 'PAID', // Store status as PAID
      timestamp: new Date().toISOString()
    };

    // Simulate Payment Gateway call delay
    setTimeout(() => {
      // 4. Post simulated details to DummyJSON mock endpoint for API logging
      axiosClient.post('/posts/add', {
        title: `Order Checkout - ${mockOrder}`,
        body: JSON.stringify(orderPayload),
        userId: 1
      })
      .then(response => {
        console.log('[Mock API Client] Simulated order POST logged:', response.data);

        // 5. Store completed orders inside sessionStorage orders history cache list
        const existingOrdersRaw = sessionStorage.getItem('orders');
        const ordersList = existingOrdersRaw ? JSON.parse(existingOrdersRaw) : [];
        ordersList.push({
          ...orderPayload,
          mockApiRecordId: response.data.id
        });
        sessionStorage.setItem('orders', JSON.stringify(ordersList));

        // 6. Clear active cart signals & sessionStorage cache
        this.cartService.clearCart();

        // 7. Toggle Success states
        this.isSuccess.set(true);
        this.isProcessing.set(false);
      })
      .catch(err => {
        console.error('[Mock API Database] Order checkout POST failed. Falling back to session...', err);
        
        // Fallback: Cache locally even if network fails
        const existingOrdersRaw = sessionStorage.getItem('orders');
        const ordersList = existingOrdersRaw ? JSON.parse(existingOrdersRaw) : [];
        ordersList.push(orderPayload);
        sessionStorage.setItem('orders', JSON.stringify(ordersList));

        this.cartService.clearCart();
        this.isSuccess.set(true);
        this.isProcessing.set(false);
      });
    }, 2800);
  }

  /**
   * Updates shared navigation state back to the products catalog tab.
   */
  protected navigateToProducts(): void {
    this.cartService.activeTab.set('products');
  }
}
