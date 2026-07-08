import { ElementRef } from '@angular/core';
import { fakeAsync, tick } from '@angular/core/testing';
import { FormControl, NgControl } from '@angular/forms';
import { AllowOnlyEnglishDirective } from './allow-only-english.directive';

describe('AllowOnlyEnglishDirective', () => {
  it('should create an instance', () => {
    const input = document.createElement('input');
    const directive = new AllowOnlyEnglishDirective(new ElementRef(input), null);
    expect(directive).toBeTruthy();
  });

  it('should strip non-English characters from the form control', fakeAsync(() => {
    const input = document.createElement('input');
    const control = new FormControl('مرحبا');
    const ngControl = { control } as unknown as NgControl;
    const directive = new AllowOnlyEnglishDirective(new ElementRef(input), ngControl);
    input.value = 'aبc';
    directive.onInputChange(new Event('input'));
    tick();
    expect(control.value).toBe('ac');
    expect(input.value).toBe('ac');
  }));
});
