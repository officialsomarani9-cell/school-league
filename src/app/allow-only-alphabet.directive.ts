import { Directive, ElementRef, HostListener } from '@angular/core';

@Directive({
  selector: '[appAllowOnlyAlphabet]'
})
export class AllowOnlyAlphabetDirective {

  constructor(private el: ElementRef) { }
  // /[^a-zA-Z\s]/g
  @HostListener('input', ['$event']) onInputChange(event: any) {
    const initialValue = this.el.nativeElement.value;
    const regex = /^[a-zA-Z]*$/; // Regular expression to match alphabet characters

    if (!regex.test(initialValue)) {
      const newValue = initialValue.replace(/[^a-zA-Z\s]/g, ''); // Remove non-alphabet characters
      this.el.nativeElement.value = newValue;
      event.preventDefault();
    }
  }

}
