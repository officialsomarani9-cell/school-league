import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
 
@Component({
  selector: 'app-forget-password',
  templateUrl: './forget-password.component.html',
  styleUrls: ['./forget-password.component.css']
})
export class ForgetPasswordComponent {
  sportType: string = 'football';
  form: FormGroup;
  selectedTab = 'phoneNo';
  email: any = '';
  phoneNoObj: any;
  lang: any = '';
  showOtpField = false; 
  isPhoneVerified = false;
  timeLeft: number = 30;
  interval: any;
  isLoggedIn = false;
  isLoginFailed = false;
  errorMessage = '';
  roles: string[] = [];
  type: string = '';
  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [CountryISO.UnitedStates, CountryISO.UnitedKingdom];
    phoneForm = new FormGroup({
    phone: new FormControl(undefined, [Validators.required])
  });
  constructor( 
    public api: AuthService,
    private storageService: StorageService,
    private fb: FormBuilder,) {
      this.lang = this.api.currentLanguage;
      this.form = this.fb.group({
        phone: ['', Validators.required],
        phoneOtp: ['', Validators.required]
      }); 
    }

  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type');
    if (this.storageService.isLoggedIn()) {
      this.isLoggedIn = true;
      this.roles = this.storageService.getUser().roles;
    }
    this.selectedTab = this.storageService.getItem('selectedTab');
    this.selectedTab = this.selectedTab ? this.selectedTab : 'phoneNo';
    this.email = this.storageService.getItem('email');
    this.phoneNoObj = this.storageService.getItem('phoneNoObj');
    if(this.selectedTab == 'email' && this.email) {
      this.form.controls['email'].patchValue(this.email);
      this.selectTab('email');
    }
    if(this.selectedTab == 'phoneNo' && this.phoneNoObj) {
      let number = JSON.parse(this.phoneNoObj);
      this.form.controls['phone'].patchValue(number);
      this.selectTab('phoneNo');
    }
  }

  selectTab(type: any) {
   
    if(type == 'phoneNo') {
      this.form.controls['phone'].setValidators([Validators.required]);
    }
    this.form.controls['phone'].updateValueAndValidity();
    this.selectedTab = type;
  }

  verifyMobileNo() {
    this.showOtpField = false;
    let obj: any = {};
    //this.form.controls['phone'].markAsTouched()
    if(this.selectedTab == 'phoneNo')
    {
      var number = this.form.controls['phone'].value;
      let countryCode = number.dialCode;
      let phone = number.internationalNumber.split(countryCode);
      let phoneNo = phone[1].replace(/\s/g, "");
      obj.countryCode = countryCode;
      obj.phone = phoneNo;
      obj.flag= "forgotPassword",
      // obj.type = 'phone';
      number.number = phoneNo;
      number.internationalNumber = phoneNo;
      number.nationalNumber = phoneNo;
      this.storageService.setItem('phoneNoObj', JSON.stringify(number));
      this.storageService.setItem('code', countryCode);
      this.storageService.setItem('no', phoneNo);
      this.storageService.removeItem('email');
    }
    
      this.storageService.setItem('selectedTab', this.selectedTab);
   
    this.api.putData(this.api.apiUrl.sendOTP, obj).subscribe((res: any) => {
      //console.log('res', res)
      if(res.status === 201)
      {
        this.sendMobileNoOtp()
        
        
      }
      else if(res.status == 400)
      {
        //this.api.toastr.error(res.message);
      }
    },
    (error) => {
      //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
    });
    this.form.controls['phoneOtp'].updateValueAndValidity();
  }

  startTimer() {
    this.timeLeft = 30;
    this.interval = setInterval(() => {
      if(this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.showOtpField = false;
        //this.timeLeft = 30;
      }
    },1000)
  }

sendMobileNoOtp() {
    this.isPhoneVerified = false;
    let obj: any = {};
    let number = this.form.controls['phone'].value;
    let countryCode = number.dialCode;
    let phone = number.internationalNumber.split(countryCode);
    console.log("phone==>",phone);
    
    // let phoneNo = phone[1].replace(/\s/g, "");
    obj.countryCode = countryCode;
    obj.phone = phone[0];
    obj.flag = "forgotPassword";
    // obj.otp = this.form.controls['phoneOtp'].value;   
    this.api.putData(this.api.apiUrl.sendOTP, obj).subscribe((res: any) => {
        this.timeLeft = 0;
        this.isPhoneVerified = true;
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.api.navigate('/enterOTP');
      },
    (error) => {
      //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
    });
  }

}
