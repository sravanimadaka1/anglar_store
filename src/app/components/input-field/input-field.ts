import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-input-field',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './input-field.html'
})
export class InputFieldComponent {
  // Input settings using Signals input
  readonly label = input<string>('');
  readonly id = input<string>('');
  readonly type = input<string>('text');
  readonly placeholder = input<string>('');
  readonly required = input<boolean>(false);

  // Two-way bound value using Signals model
  readonly value = model<any>('');
}
