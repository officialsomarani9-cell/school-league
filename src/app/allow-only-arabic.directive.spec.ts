import { ElementRef } from '@angular/core';
import { fakeAsync, tick } from '@angular/core/testing';
import { FormControl, NgControl } from '@angular/forms';
import { AllowOnlyArabicDirective } from './allow-only-arabic.directive';

describe('AllowOnlyArabicDirective', () => {
  it('should create an instance', () => {
    const input = document.createElement('input');
    const directive = new AllowOnlyArabicDirective(new ElementRef(input), null);
    expect(directive).toBeTruthy();
  });

  it('should strip non-Arabic characters from the form control', fakeAsync(() => {
    const input = document.createElement('input');
    const control = new FormControl('hello');
    const ngControl = { control } as unknown as NgControl;
    const directive = new AllowOnlyArabicDirective(new ElementRef(input), ngControl);
    input.value = 'abج';
    directive.onInputChange(new Event('input'));
    tick();
    expect(control.value).toBe('ج');
    expect(input.value).toBe('ج');
  }));
});
