import { Directive, ElementRef, HostListener } from '@angular/core';
import { AuthService } from './_services/auth.service';

@Directive({
  selector: '[appAllowEnglishAndArabicOnly]'
})
export class AllowEnglishAndArabicOnlyDirective {

  constructor(private el: ElementRef, public api: AuthService,) { }
  // /[^a-zA-Z\s]/g
  @HostListener('input', ['$event']) onInputChange(event: any) {
    
      const initialValue = this.el.nativeElement.value;
      const englishArabicSpaceRegex = /^[a-zA-Z\u0600-\u06FF\s]+$/;
      if (!englishArabicSpaceRegex.test(initialValue)) {
        // If input doesn't match, prevent default behavior and set value to empty
        event.preventDefault();
        this.el.nativeElement.value = '';
      }

  }

}
