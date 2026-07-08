import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
 
@Component({
  selector: 'app-enter-otp',
  templateUrl: './enter-otp.component.html',
  styleUrls: ['./enter-otp.component.css']
})
export class EnterOTPComponent {
  sportType: string = 'football';
  form: FormGroup;
  lang: any = '';
  mobNo: any = '';
  email: any = '';
  code: any = '';
  no: any = '';
  selectedTab: any = '';
  isEdit = false; 
  showOtpField = false; 
  isPhoneVerified = false;
  timeLeft: number = 240;
  countDown: any = '';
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
        phone: [''],
        email: [''],
        phoneOtp: ['', Validators.required]
      }); 
    }

  ngOnInit(): void {
    this.type = this.storageService.getItem('type');
    this.sportType = this.storageService.getItem('type');
    if (this.storageService.isLoggedIn()) {
      this.isLoggedIn = true;
      this.roles = this.storageService.getUser().roles;
    }
    this.selectedTab = this.storageService.getItem('selectedTab');
    this.code = this.storageService.getItem('code');
    this.no = this.storageService.getItem('no');
    this.email = this.storageService.getItem('email');
    if(!this.selectedTab)
    {
      this.api.navigate('/forgotPassword');
    }
    this.mobNo = this.email ? this.email : this.code+' '+this.no;
    this.startTimer();
  }

  verifyMobileNo() {
    this.showOtpField = false;
    let obj: any = {};
    if(!this.isEdit)
    {
      if(this.selectedTab == 'email')
      {
        obj.email = this.email;
        obj.type = 'email';
      }
      else {
        obj.countryCode = this.code;
        obj.phone = this.no;
        obj.type = 'phone';
      }
    }
    else if(this.isEdit)
    {
      if(this.selectedTab == 'phoneNo')
      {
        var number = this.form.controls['phone'].value;
        let countryCode = number.dialCode;
        let phone = number.internationalNumber.split(countryCode);
        let phoneNo = phone[1].replace(/\s/g, "");
        obj.countryCode = countryCode;
        obj.phone = phoneNo;
        //obj.type = 'phone';
        obj.flag= "forgotPassword",
        number.number = phoneNo;
        number.internationalNumber = phoneNo;
        number.nationalNumber = phoneNo;
        this.storageService.setItem('phoneNoObj', JSON.stringify(number));
        this.storageService.setItem('code', countryCode);
        this.storageService.setItem('no', phoneNo);
        this.storageService.removeItem('email');
      }
      // else if(this.selectedTab == 'email')
      // {
      //   obj.email = this.form.controls['email'].value;
      //   obj.type = 'email';
      //   this.storageService.setItem('email', obj.email);
      //   this.storageService.removeItem('code');
      //   this.storageService.removeItem('no');
      //   this.storageService.removeItem('phoneNoObj');
        
      // }
    }
    this.form.controls['phoneOtp'].patchValue('');
    this.api.putData(this.api.apiUrl.sendOTP, obj).subscribe((res: any) => {
      //console.log('res', res)
      if(res.status === 201)
      {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.isEdit = false;
        this.ngOnInit();
        //this.startTimer();
      }
    },
    (error) => {
      
    });
  }

  goBack() {
    this.api.navigate('/forgotPassword');
  }

  edit() {
    this.isEdit = true;
    //this.form.controls['phoneOtp'].removeValidators([Validators.required, Validators.minLength(4), Validators.maxLength(4)]);
    if(this.selectedTab == 'phoneNo') {
      let phoneNoObj = this.storageService.getItem('phoneNoObj');
      this.form.controls['phone'].patchValue(phoneNoObj ? JSON.parse(phoneNoObj) : '');
    }
    if(this.selectedTab == 'email') {
      this.form.controls['email'].patchValue(this.mobNo);
    }
    this.selectTab(this.selectedTab);
  }

  selectTab(type: any) {
    if(type == 'email') {
      this.form.controls['email'].setValidators(Validators.compose([Validators.required, Validators.pattern(this.api.constants.EMAIL_REGEX)]));
      this.form.controls['phone'].setValidators([]);
    }
    if(type == 'phoneNo') {
      this.form.controls['email'].setValidators([]);
      this.form.controls['phone'].setValidators([Validators.required]);
    }

    this.form.controls['email'].updateValueAndValidity();
    this.form.controls['phone'].updateValueAndValidity();
    this.selectedTab = type;
  }

  startTimer() {
    this.timeLeft = 240;
    this.countDown = '';
    clearInterval(this.interval); // Clear any existing interval
    
    this.interval = setInterval(() => {
      if(this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.showOtpField = false;
        clearInterval(this.interval); // Stop the timer when time is up
        //this.timeLeft = 30;
      }
      let totalSeconds = this.timeLeft;
      let hours: any = Math.floor(totalSeconds / 3600);
      totalSeconds %= 3600;
      let minutes: any = Math.floor(totalSeconds / 60);
      let seconds: any = totalSeconds % 60;
  
      // If you want strings with leading zeroes:
      minutes = String(minutes).padStart(2, "0");
      hours = String(hours).padStart(2, "0");
      seconds = String(seconds).padStart(2, "0");
      //console.log("TIME: ",hours + ":" + minutes + ":" + seconds);
      this.countDown = minutes + ":" + seconds;
    }, 1000);
  }
  

  verifyMobileNoOtp() {
    if (this.api.isFormValid(this.form)) {
      this.isPhoneVerified = false;
      let obj: any = {};
      if(this.selectedTab == 'phoneNo') 
      {
        obj.countryCode = this.code;
        obj.phone = this.no;
        // obj.type = 'phone';
      } 
      else if(this.selectedTab == 'email')
      {
        obj.email = this.email;
        obj.type = 'email';
      }
      obj.flag = "forgotPassword";
      obj.otp = this.form.controls['phoneOtp'].value;   
      this.isEdit = false;
      this.api.putData(this.api.apiUrl.verifyOTP, obj).subscribe((res: any) => {
          this.timeLeft = 0;
          this.isPhoneVerified = true;
          this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
          this.storageService.removeItem('code');
          this.storageService.removeItem('no');
          this.api.navigate('resetPassword',res.data.userId);
        },
      (error) => {
        //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
      });
    }
  }

}
