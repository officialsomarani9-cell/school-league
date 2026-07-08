import { Directive, ElementRef, HostListener, Optional, Self } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
  selector: '[appAllowOnlyEnglish]'
})
export class AllowOnlyEnglishDirective {

  constructor(
    private el: ElementRef<HTMLInputElement>,
    @Optional() @Self() private ngControl: NgControl | null
  ) { }

  @HostListener('input', ['$event'])
  onInputChange(_event: Event): void {
    queueMicrotask(() => {
      const el = this.el.nativeElement;
      const newValue = el.value.replace(/[^a-zA-Z\s]/g, '');
      el.value = newValue;
      const control = this.ngControl?.control;
      if (control && control.value !== newValue) {
        control.setValue(newValue, { emitEvent: true });
      }
    });
  }
}
