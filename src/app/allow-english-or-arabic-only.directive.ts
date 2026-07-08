import { Directive, ElementRef, HostListener } from '@angular/core';
import { AuthService } from './_services/auth.service';

@Directive({
  selector: '[appAllowEnglishOrArabicOnly]'
})
export class AllowEnglishOrArabicOnlyDirective {

  constructor(private el: ElementRef, public api: AuthService,) { }
  // /[^a-zA-Z\s]/g
  @HostListener('input', ['$event']) onInputChange(event: any) {
    if (this.api.currentLanguage == 'en') {
      const initialValue = this.el.nativeElement.value;
      const regex = /^[a-zA-Z\s]*$/; // Regular expression to match alphabet characters and spaces

      if (!regex.test(initialValue)) {
        const newValue = initialValue.replace(/[^a-zA-Z\s]/g, ''); // Remove non-alphabet characters
        this.el.nativeElement.value = newValue;
        event.preventDefault();
      }
    } else {
      const inputValue = this.el.nativeElement.value;
      const arabicRegex = /^[\u0600-\u06FF\s]+$/;
      if (!arabicRegex.test(inputValue)) {
        const newValue = inputValue.replace(/[^\u0600-\u06FF\s]/g, ''); // Remove non-alphabet characters
        this.el.nativeElement.value = newValue;
        // If input doesn't match, prevent default behavior and set value to empty
        event.preventDefault();
        
      }
    }

  }

}
