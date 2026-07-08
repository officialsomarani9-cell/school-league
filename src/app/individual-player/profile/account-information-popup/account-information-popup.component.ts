import { Component, EventEmitter, OnInit, Output } from '@angular/core';

import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { CountryISO, PhoneNumberFormat, SearchCountryField } from 'ngx-intl-tel-input';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
declare var jQuery: any;
@Component({
  selector: 'app-individual-player-account-information-popup',
  templateUrl: './account-information-popup.component.html',
  styleUrls: ['./account-information-popup.component.css']
})
export class IndividualPlayerAccountInformationPopupComponent implements OnInit {
  sportType: string = 'football';
  @Output() afterSubmit = new EventEmitter<any>()
  isEditable = false
  accountFormGroup: any;
  regObjData: any;
  showOtpField: boolean;
  isPhoneVerified: boolean;
  editPhone_no: boolean;
  editPhoneNo: any;
  form: any;
  timeLeft: number;
  lang: string;
  resendBtn: boolean;
  countDown: string;
  interval: number;
  preferredCountries: CountryISO[] = [CountryISO.UnitedStates, CountryISO.UnitedKingdom];
  phoneForm = new FormGroup({
    phone: new FormControl(undefined, [Validators.required])
  });
  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  passwordType = 'password';
  confPasswordType = 'password';
  mobNo: any;
  userRole: any;

  constructor(
    private _formBuilder: FormBuilder,
    private storageService: StorageService,
    public api: AuthService
  ) {
    this.accountFormGroup = this._formBuilder.group({

      password: ['', [
        Validators.required,
        //Validators.pattern('^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$'),
        Validators.minLength(8)
      ]],
      confirmPassword: ['', Validators.required],
    }, { validator: this.checkPasswords }

    );

  }
  ngOnInit(): void {
    this.disableAccountInfo();
    this.sportType = this.storageService.getItem('type');
    const role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = role_type.role;
  }

  checkPasswords(group: FormGroup) {
    const pass = group.controls['password'].value;
    const confirmPass = group.controls['confirmPassword'].value;

    return pass === confirmPass ? null : { notSame: true };
  }

  viewIconClick(field: any) {
    if (field == 'password') {
      this.passwordType = this.passwordType == 'password' ? 'text' : 'password';
    }
    if (field == 'confPassword') {
      this.confPasswordType = this.confPasswordType == 'password' ? 'text' : 'password';
    }
  }

  UpdateAccountInformationConfirm(template: any) {
    if (this.api.isFormValid(this.accountFormGroup)) {
      this.api.showModal(template, 'dialog-centered');
      jQuery('.fade').addClass('open-contractZoom');
    }
  }

  afterConfirm(event: any) {
    this.UpdateAccountInformation();
  }

  UpdateAccountInformation() {
    // Use individualProfile API for individual players
    const apiUrl = this.userRole === 'individual_player'
      ? this.api.apiUrl.update
      : this.api.apiUrl.update;
    
    this.api.putData(apiUrl, { password: this.accountFormGroup.get('password').value }).subscribe((resp: any) => {
      this.api.toastr.success(this.api.currentLanguage == 'en' ? resp.message.en : resp.message.ar);
      //this.api.hideModal();
      jQuery('.fade').remove();
      this.afterSubmit.emit(true);
    })

  }
  disableAccountInfo() {
    this.accountFormGroup.disable()
  }
  enableAccountInfo() {
    this.accountFormGroup.enable()
    this.isEditable = true
  }
}

