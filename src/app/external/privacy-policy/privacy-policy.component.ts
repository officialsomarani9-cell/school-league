import { Component, ElementRef, ViewChild } from '@angular/core';

@Component({
  selector: 'app-privacy-policy',
  templateUrl: './privacy-policy.component.html',
  styleUrls: ['./privacy-policy.component.css']
})
export class PrivacyPolicyComponent {
  @ViewChild('OWNER_AND_DATA_CONTROLLER') OWNER_AND_DATA_CONTROLLER: ElementRef;
  @ViewChild('OVERVIEW') OVERVIEW: ElementRef;
  @ViewChild('USER_REGISTRATION_AND_ACCOUNT') USER_REGISTRATION_AND_ACCOUNT: ElementRef;
  @ViewChild('ACCESS_AND_COST') ACCESS_AND_COST: ElementRef;
  @ViewChild('PAYMENT') PAYMENT: ElementRef;
  @ViewChild('INTELLECTUAL_PROPERTY_RIGHTS') INTELLECTUAL_PROPERTY_RIGHTS: ElementRef;
  @ViewChild('LICENSES') LICENSES: ElementRef;
  @ViewChild('TYPES_OF_COLLECTED_DATA') TYPES_OF_COLLECTED_DATA: ElementRef;
  @ViewChild('MODE_AND_PLACE_OF_PROCESSING_THE_DATA') MODE_AND_PLACE_OF_PROCESSING_THE_DATA: ElementRef;
  @ViewChild('THE_PURPOSE_OF_PROCESSING') THE_PURPOSE_OF_PROCESSING: ElementRef;
  @ViewChild('DEVICE_PERMISSIONS_FOR_PERSONAL_DATA_ACCESS') DEVICE_PERMISSIONS_FOR_PERSONAL_DATA_ACCESS: ElementRef;
  @ViewChild('DETAILED_INFORMATION_ON_THE_PROCESSING_OF_PERSONAL_DATA') DETAILED_INFORMATION_ON_THE_PROCESSING_OF_PERSONAL_DATA: ElementRef;
  @ViewChild('FURTHER_INFORMATION_ABOUT_THE_PROCESSING_OF_PERSONAL_DATA') FURTHER_INFORMATION_ABOUT_THE_PROCESSING_OF_PERSONAL_DATA: ElementRef;
  @ViewChild('THE_RIGHTS_OF_USERS') THE_RIGHTS_OF_USERS: ElementRef;
  @ViewChild('OWNERSHIP') OWNERSHIP: ElementRef;
  @ViewChild('LIMITION_OF_LIABILITY') LIMITION_OF_LIABILITY: ElementRef;
  @ViewChild('INDEMNIFICATION') INDEMNIFICATION: ElementRef;
  @ViewChild('GOVERNING_LAW_JURISDICTION') GOVERNING_LAW_JURISDICTION: ElementRef;
  @ViewChild('TERMINATION') TERMINATION: ElementRef;
  @ViewChild('LANGUAGE') LANGUAGE: ElementRef;
  @ViewChild('CONTACT_INFORMATION_AND_INQUIRES') CONTACT_INFORMATION_AND_INQUIRES: ElementRef;
  @ViewChild('UPDATES_TO_THESE_TERMS_OF_USE_AND_PRIVACY_POLICY') UPDATES_TO_THESE_TERMS_OF_USE_AND_PRIVACY_POLICY: ElementRef;
  @ViewChild('LEGAL_BASIS_AND_LATEST_UPDATES') LEGAL_BASIS_AND_LATEST_UPDATES: ElementRef;
  constructor(private elRef: ElementRef) { }
  scrollToSection(action: any) {
  if(action == 1){
  this.OWNER_AND_DATA_CONTROLLER.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 2){
    this.OVERVIEW.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 3){
    this.USER_REGISTRATION_AND_ACCOUNT.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 4){
    this.ACCESS_AND_COST.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 5){
    this.PAYMENT.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 6){
    this.INTELLECTUAL_PROPERTY_RIGHTS.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 7){
    this.LICENSES.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 8){
    this.TYPES_OF_COLLECTED_DATA.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 9){
    this.MODE_AND_PLACE_OF_PROCESSING_THE_DATA.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 10){
    this.THE_PURPOSE_OF_PROCESSING.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 11){
    this.DEVICE_PERMISSIONS_FOR_PERSONAL_DATA_ACCESS.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 12){
    this.DETAILED_INFORMATION_ON_THE_PROCESSING_OF_PERSONAL_DATA.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 13){
    this.FURTHER_INFORMATION_ABOUT_THE_PROCESSING_OF_PERSONAL_DATA.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 14){
    this.THE_RIGHTS_OF_USERS.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 15){
    this.OWNERSHIP.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 16){
    this.LIMITION_OF_LIABILITY.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 17){
    this.INDEMNIFICATION.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 18){
    this.GOVERNING_LAW_JURISDICTION.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 19){
    this.TERMINATION.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 20){
    this.LANGUAGE.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 21){
    this.CONTACT_INFORMATION_AND_INQUIRES.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 22){
    this.UPDATES_TO_THESE_TERMS_OF_USE_AND_PRIVACY_POLICY.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 23){
    this.LEGAL_BASIS_AND_LATEST_UPDATES.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if(action == 24){
    this.LEGAL_BASIS_AND_LATEST_UPDATES.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
}
