import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[appAllownumbersonly]'
})
export class AllownumbersonlyDirective {
  @Input('appAllownumbersonly') type!: string; // "id", "iqama", "decimal", or blank

  constructor(private el: ElementRef) {}

  @HostListener('input', ['$event'])
  onInput(event: any) {
    let value = event.target.value;

    // ✅ Agar decimal field hai (weight, etc.), allow numbers and one decimal point
    if (this.type === 'decimal') {
      // Allow numbers and one decimal point
      value = value.replace(/[^0-9.]/g, '');
      // Ensure only one decimal point
      const parts = value.split('.');
      if (parts.length > 2) {
        value = parts[0] + '.' + parts.slice(1).join('');
      }
      // Prevent multiple decimal points
      if (value.indexOf('.') !== value.lastIndexOf('.')) {
        value = value.substring(0, value.lastIndexOf('.'));
      }
    }
    // ✅ Agar ID ya Iqama field hai
    else if (this.type === 'id' || this.type === 'iqama') {
      value = value.replace(/[^0-9]/g, ''); // sirf digits rakho
      // sirf 10 digits tak hi allow
      if (value.length > 10) {
        value = value.substring(0, 10);
      }

      // sirf 1 ya 2 se start hona chahiye
      if (value && value.length === 1 && !['1', '2'].includes(value.charAt(0))) {
        value = ''; // first digit agar invalid hai toh clear
      }
    }
    // ✅ agar koi aur field hai (normal), toh sirf digits
    else {
      value = value.replace(/[^0-9]/g, ''); // sirf digits rakho
    }

    event.target.value = value;
  }
}
