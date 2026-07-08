import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { AuthService } from '../../../../_services/auth.service';
import { StorageService } from '../../../../_services/storage.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { ActivatedRoute, Router } from '@angular/router';
declare const jQuery: any;
@Component({
  selector: 'app-create-new-password',
  templateUrl: './create-new-password.component.html',
  styleUrls: ['./create-new-password.component.css']
})
export class CreateNewPasswordComponent {
  sportType: string = 'football';
  @ViewChild('thankyouPopup', { static: true }) thankyouPopup: TemplateRef<any>;

  form: FormGroup;
  passwordType = 'password';
  confPasswordType = 'password';
  lang: any = '';
  isLoggedIn = false;
  isLoginFailed = false;
  errorMessage = '';
  roles: string[] = [];
  type: string = '';
  loginToken: string = '';
  phoneNo: string = '';
  userId: string = '';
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
    private activeRoute: ActivatedRoute,
    private fb: FormBuilder,
    private changeDetection: ChangeDetectorRef) {
    
    const routeParams = this.activeRoute.snapshot.params;
    this.loginToken = routeParams ? routeParams['loginToken'] : '';
    //this.api.currentLanguage = routeParams ? routeParams['lang'] : 'en';
    this.lang = this.api.currentLanguage;
    if(this.loginToken == '')
    {
      this.api.navigate('/login')
    } 
    else 
    {
      this.getUserProfile();
    }
      this.form = this.fb.group({
        phone: ['', ],
        password: ['', [
          Validators.required,
          //Validators.pattern('^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$'),
          Validators.minLength(8)
        ]],
        confirmPassword: ['', Validators.required],
        }, { validator: this.checkPasswords }); 
    }

  ngOnInit(): void {
    this.type = this.storageService.getItem('type');
    this.sportType = this.storageService.getItem('type');
  }
  
  getUserProfile() {
    this.api.loaderOn(true);
    let obj : any = {};
    this.api.getData(this.api.apiUrl.createPassword+'/'+this.loginToken, obj).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.applySportTypeFromProfile(res?.data?.sportType);
        this.phoneNo = res.data.countryCode+' '+res.data.phone;
        if(res.data.phoneObj) {
          this.form.controls['phone'].patchValue(res.data.phoneObj);
          this.form.controls['phone'].disable();
        }
        //this.openModal(this.thankyouPopup)
      }
      
    },(error) => { 
      this.api.navigate('/login');
    });
    
  }

  openModal(template: TemplateRef<any>) {
  
    this.api.showModal(template, '');
    this.changeDetection.detectChanges();
  }

  signContract() {
    this.api.hideModal();
    this.api.navigate('/signContract', this.userId);
  }

  checkPasswords(group: FormGroup) {
      const pass = group.controls['password'].value;
      const confirmPass = group.controls['confirmPassword'].value;

      return pass === confirmPass ? null : { notSame: true };
  }

  onSubmit(): void {
    if (this.api.isFormValid(this.form)) {
      //console.log(this.form.value);
      let obj: any = {};
      obj.newPassword = this.form.controls['password'].value;
      
      this.api.putData(this.api.apiUrl.createPassword+'/'+this.loginToken, obj).subscribe((res: any) => {
        if(res.status === 200)
        {
          this.openModal(this.thankyouPopup)
          this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);  
        }
      },
      (error) => {
      });

    }
  }

  viewIconClick(field: any) {
    if(field == 'password') {
      this.passwordType = this.passwordType == 'password' ? 'text' : 'password';
    }
    if(field == 'confPassword') {
      this.confPasswordType = this.confPasswordType == 'password' ? 'text' : 'password';
    }
  }

  private applySportTypeFromProfile(sportTypeData: any): void {
    const resolvedSportType = this.resolveSportType(sportTypeData);
    if (!resolvedSportType) {
      return;
    }

    const normalizedSportType = resolvedSportType.toLowerCase();

    const regStepsRaw = this.storageService.getItem('reg_steps');
    let regSteps: any = {};

    if (regStepsRaw) {
      try {
        regSteps = JSON.parse(regStepsRaw);
      } catch (error) {
        regSteps = {};
      }
    }

    regSteps = regSteps && typeof regSteps === 'object' ? regSteps : {};
    regSteps.sports_type = normalizedSportType;

    this.storageService.setItem('reg_steps', JSON.stringify(regSteps));
    this.storageService.setItem('type', normalizedSportType);

    this.sportType = normalizedSportType;
    this.type = normalizedSportType;

    jQuery('body').attr('sport', normalizedSportType);
  }

  private resolveSportType(sportTypeData: any): string | null {
    if (!sportTypeData) {
      return null;
    }

    if (typeof sportTypeData === 'string') {
      return sportTypeData;
    }

    if (Array.isArray(sportTypeData) && sportTypeData.length > 0) {
      const firstEntry = sportTypeData[0];

      if (typeof firstEntry === 'string') {
        return firstEntry;
      }

      if (firstEntry && typeof firstEntry === 'object') {
        return firstEntry.sportType || firstEntry.sports_type || firstEntry._id || null;
      }
    }

    if (sportTypeData && typeof sportTypeData === 'object') {
      return sportTypeData.sportType || sportTypeData.sports_type || sportTypeData._id || null;
    }

    return null;
  }
}

