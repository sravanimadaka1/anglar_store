import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './search-bar.html'
})
export class SearchBarComponent {
  // Input placeholder with default string value using Signals input
  readonly placeholder = input<string>('Search...');

  // Two-way bound state model using Signals model
  readonly value = model<string>('');

  /**
   * Clears the current search term value.
   */
  protected clear(): void {
    this.value.set('');
  }
}
