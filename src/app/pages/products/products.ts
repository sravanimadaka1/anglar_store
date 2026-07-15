import { Component, OnInit, inject, signal, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { useAuth } from '../../hooks/use-auth';
import { CartService } from '../../services/cart.service';
import { ProductService } from '../../services/product.service';
import { SearchBarComponent } from '../../components/search-bar/search-bar'; // Import SearchBarComponent
import { InputFieldComponent } from '../../components/input-field/input-field'; // Import InputFieldComponent

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [FormsModule, SearchBarComponent, InputFieldComponent], // Register InputFieldComponent
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class ProductsComponent implements OnInit, AfterViewInit, OnDestroy {
  private router = inject(Router);
  private cartService = inject(CartService); // Inject CartService to add items
  private productService = inject(ProductService); // Inject ProductService for CRUD operations
  
  // Element reference to scroll sentinel
  @ViewChild('scrollSentinel', { static: false }) scrollSentinel!: ElementRef;

  // 1. Custom Injection Hook for Session details
  protected readonly authService = useAuth();

  // 2. Search query state
  protected readonly searchQuery = signal('');

  // 3. Local products collection for reactive changes (updating lists on edit / scroll)
  protected readonly productsList = signal<any[]>([]);

  // 4. Work portal checks
  protected readonly isAdminPortal = signal(false);

  // 5. Infinite Scroll states
  protected readonly isLoading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly hasMore = signal(true);

  private readonly limit = 20;
  private skip = 0;
  private total = 0;
  private observer!: IntersectionObserver;

  // 6. Edit popup form signals
  protected readonly editingProduct = signal<any | null>(null);
  protected readonly editTitle = signal('');
  protected readonly editPrice = signal(0);
  protected readonly editDescription = signal('');
  protected readonly editCategory = signal('');
  protected readonly isSaving = signal(false);

  ngOnInit(): void {
    // Route guard check
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    // Determine if user workspace portal is admin
    const portal = sessionStorage.getItem('portalMode');
    this.isAdminPortal.set(portal === 'admin');

    // Execute initial load of products
    this.fetchNextBatch(true);
  }

  ngAfterViewInit(): void {
    this.setupIntersectionObserver();
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  /**
   * Configures the IntersectionObserver on the scroll sentinel element.
   */
  private setupIntersectionObserver(): void {
    this.observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !this.isLoading() && this.hasMore()) {
        this.fetchNextBatch(false);
      }
    }, {
      root: null, // use viewport scroll container
      threshold: 0.1
    });

    if (this.scrollSentinel) {
      this.observer.observe(this.scrollSentinel.nativeElement);
    }
  }

  /**
   * Fetches the next page of products from the server.
   * @param resetList If true, clears the current items and resets skips to 0.
   */
  protected fetchNextBatch(resetList: boolean): void {
    if (this.isLoading()) return;

    this.isLoading.set(true);
    this.error.set(null);

    if (resetList) {
      this.skip = 0;
      this.productsList.set([]);
      this.hasMore.set(true);
    }

    const query = this.searchQuery().trim();
    const requestPromise = (query !== '') 
      ? this.productService.searchProducts(query, this.limit, this.skip)
      : this.productService.getProducts(this.limit, this.skip);

    requestPromise
      .then((data) => {
        const newProducts = data.products || [];
        this.total = data.total || 0;
        
        // Append items to local list
        this.productsList.update((prev) => [...prev, ...newProducts]);
        
        // Increment skip count
        this.skip += newProducts.length;

        // Evaluate if more products remain
        const loadedCount = this.productsList().length;
        this.hasMore.set(loadedCount < this.total && newProducts.length > 0);

        this.isLoading.set(false);
      })
      .catch((err) => {
        this.error.set(err.message || 'Failed to retrieve products from API.');
        this.isLoading.set(false);
      });
  }

  /**
   * Opens the edit popup modal dialog and sets control values.
   */
  protected openEditModal(product: any): void {
    this.editingProduct.set(product);
    this.editTitle.set(product.title);
    this.editPrice.set(product.price);
    this.editDescription.set(product.description || '');
    this.editCategory.set(product.category || '');
  }

  /**
   * Closes the edit popup modal dialog.
   */
  protected closeEditModal(): void {
    this.editingProduct.set(null);
    this.isSaving.set(false);
  }

  /**
   * Submits the mock PUT request to ProductService, updates local state reactively, and closes popup.
   */
  protected saveProductChanges(event: Event): void {
    event.preventDefault();
    const product = this.editingProduct();
    if (!product || this.isSaving()) return;

    this.isSaving.set(true);

    const payload = {
      title: this.editTitle(),
      price: this.editPrice(),
      description: this.editDescription(),
      category: this.editCategory()
    };

    this.productService.updateProduct(product.id, payload)
      .then(() => {
        // Update local collection signal directly
        this.productsList.update((list) => 
          list.map((p) => (p.id === product.id ? { ...p, ...payload } : p))
        );
        this.closeEditModal();
      })
      .catch((err) => {
        console.error('[Admin Console] Product edit failed:', err);
        // Fallback: update locally anyway for testing demonstration purposes
        this.productsList.update((list) => 
          list.map((p) => (p.id === product.id ? { ...p, ...payload } : p))
        );
        this.closeEditModal();
      });
  }

  /**
   * Triggers the products API query with the search term, resetting pagination keys.
   */
  protected handleSearch(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    this.fetchNextBatch(true);
  }

  /**
   * Resets the search term and fetches all products.
   */
  protected clearSearch(): void {
    this.searchQuery.set('');
    this.fetchNextBatch(true);
  }

  /**
   * Handles adding the selected item into the cart.
   */
  protected handleAdd(product: any): void {
    this.cartService.addToCart(product).then(() => {
      console.log('[Products Page] Item added to cart:', product.title);
    });
  }
}
