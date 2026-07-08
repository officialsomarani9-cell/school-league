import { Directive, ElementRef, HostListener, Optional, Self } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
  selector: '[appAllowOnlyArabic]'
})
export class AllowOnlyArabicDirective {

  constructor(
    private el: ElementRef<HTMLInputElement>,
    @Optional() @Self() private ngControl: NgControl | null
  ) { }

  @HostListener('input', ['$event'])
  onInputChange(_event: Event): void {
    // Run after DefaultValueAccessor so the model is not overwritten with raw input.
    queueMicrotask(() => {
      const el = this.el.nativeElement;
      const newValue = el.value.replace(/[^\u0600-\u06FF\s]/g, '');
      el.value = newValue;
      const control = this.ngControl?.control;
      if (control && control.value !== newValue) {
        control.setValue(newValue, { emitEvent: true });
      }
    });
  }
}
