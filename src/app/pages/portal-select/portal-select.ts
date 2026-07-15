import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-portal-select',
  standalone: true,
  imports: [],
  templateUrl: './portal-select.html',
  styleUrl: './portal-select.css'
})
export class PortalSelectComponent {
  private router = inject(Router);

  protected selectPortal(mode: 'admin' | 'billing'): void {
    sessionStorage.setItem('portalMode', mode);
    this.router.navigate([mode]);
  }
}