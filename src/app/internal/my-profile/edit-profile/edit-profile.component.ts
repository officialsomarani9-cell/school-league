import { Component, OnInit, ViewChild } from '@angular/core'; 
import { AuthService } from '../../../_services/auth.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { IDropdownSettings } from 'ng-multiselect-dropdown';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../../_services/storage.service';
import { NgbDate, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { DateType, DateFormatterService } from 'ngx-hijri-gregorian-datepicker';
declare var jQuery: any;
@Component({
  selector: 'app-edit-profile',
  templateUrl: './edit-profile.component.html',
  styleUrls: ['./edit-profile.component.css']
})
export class EditProfileComponent implements OnInit {
  sportType: string = 'football';
  @ViewChild('datePicker') startDatePicker: any;
  date:  NgbDate;
  form: FormGroup;
  yobArray: any = [];
  selectedYOB: any = []; 
  minYear = 1990;
  //maxYear = (new Date()).getFullYear();
  maxYear = 2018;
  user: any;
  lang: any = '';
  mobNo: any;
  timeLeft: number = 240;
  countDown: any = '';
  interval: any;
  showOtpField = false; 
  isSuccessful = false;
  isSignUpFailed = false;
  isPhoneVerified = false;
  selectedLang: any = '';
  imgError = false;
  imagePath: any = '';
  originalUrl: any = '';
  thumbnailUrl: any = '';
  isThumbnailUrl = false;
  showCityError: boolean = false;
  dropdownSettings = {};
  dropdownSettings2 = {};
  dropdownSettings3 = {};
  types = [
        { id: 'saudi', name: 'Saudi' },
        { id: 'born_on_saudi', name: 'Born on Saudi' },
        { id: 'mother_is_saudi', name: 'Mother is Saudi' },
        { id: 'other', name: 'Other' }
    ];
  nationalitiesArray: any = [];
  allNationalitiesArray: any = [];
  countriesArray: any = [];
  allCountriesArray: any = [];
  allCitiesArray: any = [];
  citiesArray: any = [];
  countryNameFilter = new FormControl();
  countryNameList: any = {
  };
  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [CountryISO.UnitedStates, CountryISO.UnitedKingdom];
    phoneForm = new FormGroup({
    phone: new FormControl(undefined, [Validators.required])
  });
  public nationalitySearch: FormControl = new FormControl();
  public countryNamesearch: FormControl = new FormControl();
  public cityNamesearch: FormControl = new FormControl();
  constructor(
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    private dateFormatterService: DateFormatterService,
    public translate: TranslateService
    ) {
      this.lang = this.api.currentLanguage;
      this.form = this.fb.group({
        profileImage: [''],
        academyName: ['', Validators.required],
        country: ['', Validators.required],
        city: ['', Validators.required],
        phone: ['', Validators.required],
        phoneOtp: [''],
        email: ['', Validators.compose([ Validators.pattern(this.api.constants.EMAIL_REGEX)])],
        teamManagerName: ['', Validators.required],
        coachName: ['', Validators.required],
        ageGroup: ['', Validators.required]
      }); 
    }


 
 ngOnInit() {
  this.api.loaderOn(true);
  this.sportType = this.storageService.getItem('type');
    this.selectedLang = this.api.currentLanguage;
    //this.nationalities();
    this.getCountries();
    this.dropdownSettings = {
      singleSelection: true,
      idField: 'code',
      textField: this.selectedLang === 'en' ? 'name' : 'name_ar',
      selectAllText: 'Select All',
      unSelectAllText: 'UnSelect All',
      itemsShowLimit: 3,
      allowSearchFilter: true,
      searchPlaceholderText: this.api.currentLanguage == "en" ? 'Search' : 'يبحث',
      noDataAvailablePlaceholderText: this.api.currentLanguage == "en" ? 'No data available' : 'لا توجد بيانات متاحة',
    };
    this.dropdownSettings2 = {
      singleSelection: true,
      idField: '_id',
      textField: this.selectedLang === 'en' ? 'en' : 'ar',
      selectAllText: 'Select All',
      unSelectAllText: 'UnSelect All',
      itemsShowLimit: 3,
      allowSearchFilter: true,
      searchPlaceholderText: this.api.currentLanguage == "en" ? 'Search' : 'يبحث',
      noDataAvailablePlaceholderText: this.api.currentLanguage == "en" ? 'No data available' : 'لا توجد بيانات متاحة',
    };
    this.dropdownSettings3 = {
      singleSelection: false,
      enableCheckAll: true,
      idField: '_id',
      textField: 'en',
      selectAllText: 'Select All',
      unSelectAllText: 'UnSelect All',
      itemsShowLimit: 3,
      allowSearchFilter: false,
      noDataAvailablePlaceholderText: this.api.currentLanguage == "en" ? 'No data available' : 'لا توجد بيانات متاحة',
    };

    this.countryNamesearch.valueChanges
        .subscribe(() => {
            let search = this.countryNamesearch.value.toLowerCase(); 
            let dataall = this.allCountriesArray;
            if (search) {
                let filteredData: any = [];
                this.countriesArray = [];
                dataall.forEach(element => {
                    if(this.lang == 'en')
                    {
                        if (element.en.toLowerCase().indexOf(search) > -1) {
                            filteredData.push(element)
                        }
                    }
                    else 
                    {
                        if (element.ar.toLowerCase().indexOf(search) > -1) {
                            filteredData.push(element)
                        }
                    }
                });
                this.countriesArray = filteredData
            }
            else {
                this.countriesArray = this.allCountriesArray;
            }
        });

    this.cityNamesearch.valueChanges
        .subscribe(() => {
            let search = this.cityNamesearch.value.toLowerCase(); 
            let dataall = this.allCitiesArray;
            if (search) {
                let filteredData: any = [];
                this.citiesArray = [];
                dataall.forEach(element => {
                    if(this.lang == 'en')
                    {
                        if (element.en.toLowerCase().indexOf(search) > -1) {
                            filteredData.push(element)
                        }
                    }
                    else 
                    {
                        if (element.ar.toLowerCase().indexOf(search) > -1) {
                            filteredData.push(element)
                        }
                    }
                });
                this.citiesArray = filteredData
            }
            else {
                this.citiesArray = this.allCitiesArray;
            }
        });
    /*this.countryNameList = this.api.countryNameList;
    this.countryNameFilter.valueChanges.pipe().subscribe(() => {
      let search = this.countryNameFilter.value.toLowerCase();
      let dataall = this.api.countryNameList;
      let filteredData: any = [];
      this.countryNameList = [];
      if (search) {
        dataall.forEach((element) => {
          if (element.countryName.toLowerCase().indexOf(search) > -1) {
            filteredData.push(element);
          }
        });
        this.countryNameList = filteredData;
      } else {
        this.countryNameList = this.api.countryNameList;
      }
    });*/

    this.getProfile();
  }

  onClickDatepickerField() {
    jQuery('.customDatePkr .btn.btn-secondary').css('display', 'none');
    jQuery('.customDatePkr .btn.btn-primary').css('display', 'none');
  }

  getProfile() {
    let obj : any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.user = res.data;
        let years: any = [];
        for(let i = this.minYear; i<= this.maxYear; i++)
        {
          let item =  this.user.ageGroup.find(x => x == i);
          if(item && this.user.isAnyTeamJoined == true) {
            years.push({'_id':i, 'en': i, isDisabled: true}); 
          }
          else 
          {
            years.push({'_id':i, 'en': i, isDisabled: false}); 
          }
        }
        this.yobArray = years;
        console.log('this.yobArray', this.yobArray)
        //thumbnailUrl
        this.thumbnailUrl = this.user.profileImage.original ? this.user.profileImage.original : this.api.academyLogo;
        this.isThumbnailUrl = this.user.profileImage.original ? true : false;
        this.form.controls['academyName'].patchValue(this.user.academyName);
        this.form.controls['country'].patchValue(this.user.country.id);
        this.form.controls['city'].patchValue(this.user.city.id);
        let playerPhone: any;
        if(this.user.academyPhoneObj) {
          playerPhone = this.user.academyPhoneObj;
        }
        else 
        {
          playerPhone = this.user.countryCode+' '+this.user.phone;
        }
        //console.log('playerPhone- ', playerPhone)
        this.form.controls['phone'].patchValue(playerPhone);
        this.form.controls['email'].patchValue(this.user.email);
        this.form.controls['teamManagerName'].patchValue(this.user.teamManagerName);
        this.form.controls['coachName'].patchValue(this.user.coachName);
       /* this.yobArray.forEach(element => {
            //console.log('item', element);
          let item =  this.user.ageGroup.find(x => x == element._id);
          if(item) {
            element.isDisabled = true;
          }
            console.log('item2', element);
          });*/ 

        this.user.ageGroup.length > 0 ? this.form.controls['ageGroup'].patchValue(this.user.ageGroup) : 
        this.form.controls['ageGroup'].patchValue('');
        this.selectedYOB = this.user.ageGroup;
        if(this.user.isAnyTeamJoined == true)
        {
          this.form.disable();
          //this.isDOBdisable = true;
          this.dropdownSettings3 = {
            singleSelection: false,
            enableCheckAll: false,
            idField: '_id',
            textField: 'en',
            selectAllText: 'Select All',
            unSelectAllText: 'UnSelect All',
            itemsShowLimit: 3,
            allowSearchFilter: false
          };
          this.form.controls['country'].enable();
          this.form.controls['city'].enable();
          this.form.controls['teamManagerName'].enable();
          this.form.controls['coachName'].enable();
        }
          //this.form.controls['phoneOtp'].enable();
      }
    });
  }

  onYobSelect(event: any, val: any)
  {
    let data = this.form.controls['ageGroup'].value;
    this.selectedYOB = [];
    if(event)
    {
      if (val === 1) {
        data = event
      }
      if (data.length > 0) {
        data.filter(x => {
          this.selectedYOB.push(x._id)
        });
      }
    }
    if(this.selectedYOB.length == 0) {
      this.form.controls['ageGroup'].patchValue('');
      this.form.controls['ageGroup'].setValidators([Validators.required]);;
      this.form.controls['ageGroup'].updateValueAndValidity();
    }
  }

  uploadImg(file: any) {
    this.api.hideModal();
    this.thumbnailUrl = '';
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0)
        return;

    const mimeType = files[0].type;
    if (mimeType.match(/image\/*/) == null) {
        this.imgError = true;
        return;
    }
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe((res: any) => {
      if(res.status == 200)
      {
        this.thumbnailUrl = res.data.thumbnailUrl;
        this.originalUrl = res.data.originalUrl;
        this.isThumbnailUrl = true;
      }
    },
    (error) => {
      //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
    });
  }

  imgAction(template: any) {
    this.api.showModal(template, '');
  }

  removeImage() {
    this.thumbnailUrl = this.api.academyLogo;
    this.originalUrl = '';
    this.isThumbnailUrl = false;
    this.api.hideModal();
  }

  checkPasswords(group: FormGroup) {
      const pass = group.controls['password'].value;
      const confirmPass = group.controls['confirmPassword'].value;

      return pass === confirmPass ? null : { notSame: true };
  }

  nationalities() {
    let tempArr: any = [];
    this.api.getDataFromFile('../../../assets/json-files/CountriesName.json')
      .subscribe((data: any): void => {
        Object.keys(data).forEach(key => {
          tempArr.push(data[key]);
        });
      //console.log(tempArr)
      this.nationalitiesArray = tempArr;
      this.allNationalitiesArray = tempArr;
    });
  }


  getCountries() {
    let obj: any = {};
    obj.flag = 1;   
    this.api.getData(this.api.apiUrl.getData, obj).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.countriesArray = res.data.data;
        this.allCountriesArray = res.data.data;
      }
    });
  }

  onCountrySelect(event: any)
  {
    this.showCityError = false;
    this.citiesArray = [];
    if(event)
    {
      let obj: any = {};
      obj.flag = 2;   
      obj.countryId = event;   
      this.api.getData(this.api.apiUrl.getData, obj).subscribe((res: any) => {
        if(res.status === 200)
        {
          this.citiesArray = res.data.data;
          this.allCitiesArray = res.data.data;
        //console.log('citiesArray', this.citiesArray)
        }
    });

    }
  }

  onCountryDeSelect() {
    this.citiesArray = [];
  }

  verifyMobileNo(template: any) {
    this.api.hideModal();
    this.showOtpField = false;
    let obj: any = {};
    //this.form.controls['phone'].markAsTouched()
    let number = this.form.controls['phone'].value;
    let countryCode = number.dialCode;
    let phone = number.internationalNumber.split(countryCode);
    let phoneNo = phone[1].replace(/\s/g, "");
    obj.countryCode = countryCode;
    obj.phone = phoneNo;
    this.mobNo = countryCode+' '+phoneNo;
    this.form.controls['phoneOtp'].setValidators([]);
    this.form.controls['phoneOtp'].patchValue('');
    this.api.postData(this.api.apiUrl.verifyPhone, obj).subscribe((res: any) => {
      //console.log('res', res)
      if(res.status === 200)
      {
        this.api.showModal(template, '');
        this.showOtpField = true;
        this.startTimer();
        this.form.controls['phoneOtp'].setValidators([Validators.required, Validators.minLength(4), Validators.maxLength(4)]);
      }
      else if(res.status == 400)
      {
        this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
      }
    },
    (error) => {
      //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
    });
    this.form.controls['phoneOtp'].updateValueAndValidity();
  }

  startTimer() {
    this.timeLeft = 240;
    this.countDown = '';
    this.interval = setInterval(() => {
      if(this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.showOtpField = false;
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
    },1000)
  }
  
  verifyMobileNoOtp() {
    this.isPhoneVerified = false;
    let obj: any = {};
    let number = this.form.controls['phone'].value;
    let countryCode = number.dialCode;
    let phone = number.internationalNumber.split(countryCode);
    let phoneNo = phone[1].replace(/\s/g, "");
    obj.countryCode = countryCode;
    obj.phone = phoneNo;
    obj.flag = "signUp";
    obj.otp = this.form.controls['phoneOtp'].value;   
    this.api.putData(this.api.apiUrl.verifyOTP, obj).subscribe((res: any) => {
        this.isPhoneVerified = true;
        this.api.hideModal();
        this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
        this.timeLeft = 0;
        this.user.phone = phoneNo;
      },
    (error) => {
      //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
    });
  }

  hideVerifyModal() {
    this.form.controls['phoneOtp'].setValidators([]);
    this.form.controls['phoneOtp'].updateValueAndValidity();
    this.api.hideModal();
  }
 
  finalSubmit(template: any){
    let number = this.form.controls['ageGroup'].value;
    console.log('ageGroup', number)
        if (this.api.isFormValid(this.form)) { 
          this.api.loaderOn(true);
          this.isPhoneVerified = false;
          let number = this.form.controls['phone'].value;
            console.log('number', number)
          let countryCode = number.dialCode;
          let phone = number.e164Number.split(countryCode);
          let phoneNo = phone[1].replace(/\s/g, "");
          if(this.user.phone == phoneNo)
          {
            this.isPhoneVerified = true;
          }
          if(this.isPhoneVerified == false)
          {
            // show flash here and return
            //this.api.customError('REGISTER.VERIFY_NO_FIRST');
            this.verifyMobileNo(template);

          }
          else 
          {
            let obj: any = {};
            obj.academyName = this.form.controls['academyName'].value ? this.form.controls['academyName'].value : '';
            obj.email = this.form.controls['email'].value;
            
            obj.countryCode = countryCode;
            obj.phone = phoneNo;

            number.number = phoneNo;
            number.internationalNumber = phoneNo;
            number.nationalNumber = phoneNo;
            obj.academyPhoneObj = number;
            if(this.originalUrl != '')
            {
              obj.profileImage = {'original': this.originalUrl, 'thumbnail': this.thumbnailUrl} 
            }
            else if(this.isThumbnailUrl == false)
            {
              obj.profileImage = {'original': '', 'thumbnail': ''} 
            }
            if(this.form.controls['city'].value)
            {
              let selectedCity: any = [];
              selectedCity = this.citiesArray.filter(({ _id }) => _id == this.form.controls['city'].value);
              obj.city = {'id': selectedCity[0]._id, 'name': selectedCity[0].en, 'nameAr': selectedCity[0].ar};
            }
            if(this.form.controls['country'].value)
            {
              let selectedCountry: any = [];
              selectedCountry = this.countriesArray.filter(({ _id }) => _id == this.form.controls['country'].value);
              obj.country = {'id': selectedCountry[0]._id, 'name': selectedCountry[0].en, 'nameAr': selectedCountry[0].ar};
            }  
            obj.teamManagerName = this.form.controls['teamManagerName'].value ? this.form.controls['teamManagerName'].value : '';
            obj.coachName = this.form.controls['coachName'].value ? this.form.controls['coachName'].value : '';
            obj.ageGroup = this.selectedYOB.length ? this.selectedYOB : [] ;
            
            this.api.putData(this.api.apiUrl.update, obj).subscribe((res: any) => {
              if(res.status === 200)
              {
                this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);         
                this.api.navigate('/profile');
              }
            },
            (error) => {
              
            });
          }
        }
  }

  onClityFieldClick() {
    this.showCityError = false;
    if(!this.form.controls['country'].value)
    {
      this.showCityError = true;
    }
  }

}
