import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The CLINORA mark. `animated` draws the two ribbons one after the other.
 * Colours come from --logo-dark; add the class "on-dark" on dark backgrounds.
 */
@Component({
  selector: 'app-logo',
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {
  readonly animated = input(false);
}
