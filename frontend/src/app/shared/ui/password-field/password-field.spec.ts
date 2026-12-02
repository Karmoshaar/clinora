import { FormControl, Validators } from '@angular/forms';
import { TestBed } from '@angular/core/testing';

import { PasswordField } from './password-field';

describe('PasswordField', () => {
  it('toggles password visibility and updates aria-pressed', () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(PasswordField);
    fixture.componentRef.setInput(
      'control',
      new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    );
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector<HTMLInputElement>('input')!;
    const toggle = el.querySelector<HTMLButtonElement>('button')!;

    expect(input.type).toBe('password');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');

    toggle.click();
    fixture.detectChanges();

    expect(input.type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  });
});
