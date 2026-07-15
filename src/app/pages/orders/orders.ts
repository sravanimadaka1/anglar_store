import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { SearchBarComponent } from '../../components/search-bar/search-bar'; // Import SearchBarComponent

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [DatePipe, FormsModule, SearchBarComponent], // Register SearchBarComponent
  templateUrl: './orders.html',
  styleUrl: './orders.css'
})
export class OrdersComponent implements OnInit {
  private router = inject(Router);
  private authService = inject(AuthService);

  // Past Orders History state
  protected readonly pastOrders = signal<any[]>([]);

  // Local reactive search query state
  protected readonly orderSearchQuery = signal('');

  // Computed list filtering orders list reactively on keyup search terms
  protected readonly filteredOrders = computed(() => {
    const query = this.orderSearchQuery().toLowerCase().trim();
    const list = this.pastOrders();
    if (!query) return list;

    return list.filter((order) => {
      const orderIdMatch = order.orderId.toLowerCase().includes(query);
      const addressMatch = (order.shippingAddress || '').toLowerCase().includes(query);
      const methodMatch = (order.paymentMethod || '').toLowerCase().includes(query);
      const productMatch = order.products.some((p: any) => p.title.toLowerCase().includes(query));
      
      return orderIdMatch || addressMatch || methodMatch || productMatch;
    });
  });

  ngOnInit(): void {
    // Route guard checks
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    // Load past orders list from session storage cache
    this.loadOrdersHistory();
  }

  /**
   * Resets the reactive search query term.
   */
  protected clearOrderSearch(): void {
    this.orderSearchQuery.set('');
  }

  /**
   * Reads past orders list from sessionStorage cache.
   */
  protected loadOrdersHistory(): void {
    const existingOrdersRaw = sessionStorage.getItem('orders');
    if (existingOrdersRaw) {
      try {
        const parsed = JSON.parse(existingOrdersRaw);
        
        // Sort orders by timestamp descending so newest order displays first
        const sortedOrders = parsed.sort((a: any, b: any) => {
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        });
        
        this.pastOrders.set(sortedOrders);
      } catch (e) {
        this.pastOrders.set([]);
      }
    } else {
      this.pastOrders.set([]);
    }
  }
}
