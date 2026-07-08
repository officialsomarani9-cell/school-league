import { Component, ElementRef, OnInit, ViewChild, EventEmitter, Output } from '@angular/core';
import SignaturePad from 'signature_pad';
import { AuthService } from '../../_services/auth.service';
@Component({
  selector: 'app-digital-sign',
  templateUrl: './digital-sign.component.html',
  styleUrls: ['./digital-sign.component.css']
})
export class DigitalSignComponent implements OnInit {
  signatureNeeded!: boolean;
  signaturePad!: SignaturePad;
  @ViewChild('canvas') canvasEl!: ElementRef;
  @Output() finalSubmit = new EventEmitter();
  signatureImg!: string;

  constructor(public api: AuthService) { }

  ngOnInit(): void {
  }
  ngAfterViewInit() {
    this.signaturePad = new SignaturePad(this.canvasEl.nativeElement);
  }

  startDrawing(event: Event) {
    // works in device not in browser
  }

  moved(event: Event) {
    // works in device not in browser
  }

  clearPad() {
    this.signaturePad.clear();
  }

  savePad() {
    const base64Data = this.signaturePad.toDataURL();
    this.signatureImg = base64Data;
    this.signatureNeeded = this.signaturePad.isEmpty();
    if (!this.signatureNeeded) {
      this.signatureNeeded = false;
      if(this.signatureImg)
      {
        let obj: any = {};
        obj.base64Img = this.signatureImg;
        this.finalSubmit.emit(obj);
        setTimeout(()=>{
          this.clearPad();
          this.api.hideModal();
        }, 600);
      }
    }
  }

}
