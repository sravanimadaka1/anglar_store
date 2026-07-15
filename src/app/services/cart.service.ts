import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private authService = inject(AuthService);

  // Reactive cart states
  readonly activeCart = signal<any>(null);
  readonly isLoading = signal(false);

  // Tab navigation state - defaults to 'products' tab on startup
  readonly activeTab = signal<string>('products');

  constructor() {
    // Attempt automatic cart loading on initialization if already logged in
    if (sessionStorage.getItem('isLoggedIn') === 'true') {
      this.loadUserCart();
    }
  }

  /**
   * Reads the cart state from sessionStorage cache.
   * If not found, registers a new blank state.
   */
  loadUserCart(): Promise<any> {
    const cachedCart = sessionStorage.getItem('activeCart');
    if (cachedCart) {
      try {
        const parsed = JSON.parse(cachedCart);
        this.activeCart.set(parsed);
        return Promise.resolve(parsed);
      } catch (e) {
        // Fallback to creating a new cart if parsing fails
      }
    }

    // Initialize fresh empty cart details in session
    const user = this.authService.currentUser();
    const userId = user?.id || 15;

    const defaultCart = {
      id: userId,
      products: [],
      total: 0,
      discountedTotal: 0,
      userId: userId,
      totalProducts: 0,
      totalQuantity: 0
    };

    this.saveCartToSessionStorage(defaultCart);
    return Promise.resolve(defaultCart);
  }

  /**
   * Appends a new product item or increments quantity of existing product.
   * Saves updates in session cache.
   */
  addToCart(product: any): Promise<any> {
    const current = this.activeCart();
    if (!current) return Promise.resolve();

    const existingProductIndex = current.products.findIndex((p: any) => p.id === product.id);
    const updatedProducts = [...current.products];

    if (existingProductIndex > -1) {
      updatedProducts[existingProductIndex].quantity += 1;
      updatedProducts[existingProductIndex].total = Number((updatedProducts[existingProductIndex].quantity * updatedProducts[existingProductIndex].price).toFixed(2));
    } else {
      updatedProducts.push({
        id: product.id,
        title: product.title,
        price: product.price,
        quantity: 1,
        total: product.price,
        thumbnail: product.thumbnail
      });
    }

    this.recalculateCart(updatedProducts);
    return Promise.resolve();
  }

  /**
   * Adjusts the product item quantity. Removes from list if new quantity is 0.
   */
  updateQuantity(productId: number, quantity: number): Promise<any> {
    const current = this.activeCart();
    if (!current) return Promise.resolve();

    const updatedProducts = current.products.map((p: any) => {
      if (p.id === productId) {
        const newQty = Math.max(0, quantity);
        return {
          ...p,
          quantity: newQty,
          total: Number((newQty * p.price).toFixed(2))
        };
      }
      return p;
    }).filter((p: any) => p.quantity > 0);

    this.recalculateCart(updatedProducts);
    return Promise.resolve();
  }

  /**
   * Clears all items in the cart.
   */
  clearCart(): Promise<any> {
    this.recalculateCart([]);
    return Promise.resolve();
  }

  /**
   * Helper to write state signal and sessionStorage cache.
   */
  private saveCartToSessionStorage(cart: any): void {
    sessionStorage.setItem('activeCart', JSON.stringify(cart));
    this.activeCart.set(cart);
  }

  /**
   * Recalculates total values and saves state in session.
   */
  private recalculateCart(products: any[]) {
    const totalProducts = products.length;
    const totalQuantity = products.reduce((sum, p) => sum + p.quantity, 0);
    const totalRaw = products.reduce((sum, p) => sum + p.total, 0);
    const total = Number(totalRaw.toFixed(2));
    const discountedTotal = Number((total * 0.9).toFixed(2)); // 10% discount

    const updatedCart = {
      ...this.activeCart(),
      products,
      totalProducts,
      totalQuantity,
      total,
      discountedTotal
    };

    this.saveCartToSessionStorage(updatedCart);
  }
}
