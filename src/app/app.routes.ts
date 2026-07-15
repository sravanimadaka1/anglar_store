import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login';
import { LayoutComponent } from './pages/layout/layout';
import { PortalSelectComponent } from './pages/portal-select/portal-select';
import { ProductsComponent } from './pages/products/products';
import { CartComponent } from './pages/cart/cart';
import { CheckoutComponent } from './pages/checkout/checkout';
import { OrdersComponent } from './pages/orders/orders';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'portal-select', component: PortalSelectComponent },

  {
    path: 'admin',
    component: LayoutComponent,
    children: [
      { path: '', redirectTo: 'products', pathMatch: 'full' },
      { path: 'products', component: ProductsComponent },
      { path: 'cart', component: CartComponent },
      { path: 'checkout', component: CheckoutComponent },
      { path: 'orders', component: OrdersComponent },
    ]
  },

  {
    path: 'billing',
    component: LayoutComponent,
    children: [
      { path: '', redirectTo: 'cart', pathMatch: 'full' },
      { path: 'cart', component: CartComponent },
      { path: 'checkout', component: CheckoutComponent },
    ]
  },

  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];