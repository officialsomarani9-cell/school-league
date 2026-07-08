import {
  EventEmitter, Input, OnInit, Output, AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, TemplateRef, ViewChild
} from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IDropdownSettings } from 'ng-multiselect-dropdown';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../../_services/storage.service';
import { NgbDate, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { MatStepper } from '@angular/material/stepper';
import { DateType, DateFormatterService } from 'ngx-hijri-gregorian-datepicker';
import { firstValueFrom } from 'rxjs';
import { LeagueScopeService } from 'src/app/_services/league-scope.service';
declare var jQuery: any;

@Component({
  selector: 'app-individual-player-add-member-popup',
  templateUrl: './add-member-popup.component.html',
  styleUrls: ['./add-member-popup.component.css']
})
export class IndividualPlayerAddMemberPopupComponent {
  sportType: string = 'football';
  @ViewChild('stepper') private myStepper: MatStepper;
  @Output() memberAdded: EventEmitter<any> = new EventEmitter();
  @Input() data: any = null
  @Input() role: any = 'editMember'
  @Input() recievedMemberId = null
  lang: any = '';
  user: any;
  addedUser: any;
  isMainBoolean: boolean = false;
  currentAddingUserRole: any;
  isPhoneVerified: boolean = false;
  originalUrl: any = '';
  thumbnailUrl: any = '';
  thumbnailIdImgUrl: any = '';
  originalIdImgUrl: any = '';
  thumbnailIBANUrl: any = '';
  originalIBANUrl: any = '';
  thumbnailLicUrl: any = '';
  originalLicUrl: any = '';
  reg_steps: any;
  imgError = false;
  selectedChoiceValue: any = 'id';
  nationalitiesArray: any = [];
  date: NgbDate;
  maxGreg: any = {};
  minGreg: any = {};
  minHijri: any = {};
  maxHijri: any = {};
  convertedDOB: any;
  hijeriDOB: boolean = false;
  gorginaDOB: boolean = false;
  selectedDateType = DateType.Gregorian;  // or DateType.Gregorian
  selectedDate: NgbDateStruct;
  customDatePkr: any = 'customDatePkr';
  dropdownSettings = {};
  selectedLang: any = '';
  eduArray: any = [
    { '_id': 'option_1', 'en': 'option 1', 'ar': 'option 1' },
    { '_id': 'option_2', 'en': 'option 2', 'ar': 'option 2' }
  ];
  public nationalitySearch: FormControl = new FormControl();
  separateDialCode = true;
  verifyIdTimer: any;
  lastCheckedId: string = "";

  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [CountryISO.UnitedStates, CountryISO.UnitedKingdom];
  isIqamaImage = true
  public bankNameSearch: FormControl = new FormControl();
  public schoolIdSearch: FormControl = new FormControl();
  isIbanImage = true
  isLicImage = true
  sportTypeArr: any[];
  personalInformation = this._formBuilder.group({
    sportType: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    middleName: ['', Validators.required],
    firstNameArabic: ['', Validators.required],
    middleNameArabic: ['', Validators.required],
    lastNameArabic: ['', Validators.required],
    saudiId: ['', [Validators.required,
    Validators.pattern(this.api.constants.START_WITH_ONE)]],
    //iqamaId:['',Validators.compose([Validators.pattern(this.api.constants.START_WITH_TWO)])],
    iqamaId: ['', [
      Validators.pattern(this.api.constants.START_WITH_TWO)]],
    iqamaNationality: ['',],
    dob: ['', Validators.required],
    phone: ['', Validators.required],
    isMain: ['', Validators.required],
    iqamaIdCopy: [{ thumbnail: '', original: '' }],
  });

  bankDetails = this._formBuilder.group({
    bankName: ['',],
    ibanNo: [{ value: '', disabled: true }, [Validators.required, Validators.maxLength(22), Validators.minLength(22)]],
    accountOwnerName: ['', Validators.required],
    ibanCopy: [{ 'thumbnail': '', 'original': '' }, Validators.required],
    //ibanCopy: ['', ],
    freelanceNo: ['',],
    freelanceCopy: [{ 'thumbnail': '', 'original': '' }],
  });
  isLinear = false;
  regObjData: any = {};
  saudiIdAlreadyExist: boolean;
  iqamaIdAlreadyExist: boolean;
  allBankList: any = [];
  isBankCodeValid: boolean = true;
  nationalitiesArrayAll: any;
  allOldBankList: any = [];
  leagueStatusSettings: { singleSelection: boolean; idField: string; textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean; };
  filteredSportsTypeList: any[];
  selectedSportsType: any;
  memberDetail: any;
  public disableKeeperRole: any;
  public disableWorkerRole: any;
  public shownIsRegEnabled: boolean = false;
  public shownIsHide: boolean = false;
  public workerEnable: boolean = false;
  public keeperEnable: boolean = false;
  public workerHide: boolean = false;
  public keeperHide: boolean = false;
  filteredDataSportTypeBased: any;
  role_type: any;
  userRole: any;

  constructor(
    private _formBuilder: FormBuilder,
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    private dateFormatterService: DateFormatterService,
    public translate: TranslateService,
    private leagueScopeService: LeagueScopeService
  ) {
    this.lang = this.api.currentLanguage;
  }

  ngOnInit(): void {
    this.leagueStatusSettings = {
      singleSelection: false,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 3,
      allowSearchFilter: false,
    }
    this.sportType = this.storageService.getItem('type');
    this.user = this.storageService.getUser();
    this.selectedLang = this.api.currentLanguage;
    // Initialize userRole early so it's available for getProfile()
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
    this.getRegInfoFromStorage();
    this.nationalities();
    this.getMinDate();
    this.getAllBanks()
    this.dropdownSettings = {
      singleSelection: true,
      idField: 'code',
      textField: this.selectedLang === 'en' ? 'name' : 'name_ar',
      selectAllText: 'Select All',
      unSelectAllText: 'UnSelect All',
      itemsShowLimit: 3,
      allowSearchFilter: true
    };
    if (this.role == 'editMember' && this.recievedMemberId) {
      this.getMember();
      //this.getTeamData(this.recievedTeamId)
    }
    this.nationalitySearch.valueChanges
      .subscribe(() => {

        let search = this.nationalitySearch.value.toLowerCase();
        let dataall = this.nationalitiesArray;
        if (search) {
          let filteredData: any = [];
          if (this.api.currentLanguage == 'en') {
            dataall.forEach(element => {
              if (element.name.toLowerCase().indexOf(search) > -1) {
                filteredData.push(element)
              }
            });
          } else {
            dataall.forEach(element => {
              if (element.name_ar.toLowerCase().indexOf(search) > -1) {
                filteredData.push(element)
              }
            });
          }

          this.nationalitiesArray = filteredData
        }
        else {
          this.nationalitiesArray = this.nationalitiesArrayAll;
        }
      });
    this.bankNameSearch.valueChanges
      .subscribe(() => {

        let search = this.bankNameSearch.value.toLowerCase();

        let dataall = this.allBankList;
        if (search) {
          let filteredData: any = [];
          if (this.api.currentLanguage == 'en') {
            dataall.forEach(element => {
              if (element.en.toLowerCase().indexOf(search) > -1) {
                filteredData.push(element)
              }
            });

          } else {
            dataall.forEach(element => {
              if (element.ar.toLowerCase().indexOf(search) > -1) {
                filteredData.push(element)
              }
            });
          }
          this.allBankList = filteredData
        }
        else {
          this.allBankList = this.allOldBankList;
        }
      });

    this.getDisableUserRoleData();
  }

  goBack() {
    this.myStepper.selectedIndex = 0;
  }

  addMemeber(type: any) {
    if (this.currentAddingUserRole != type) {
      this.personalInformation.reset();
      this.bankDetails.reset();
      this.thumbnailIBANUrl = '';
      this.originalIBANUrl = '';
      this.bankDetails.controls['ibanCopy'].patchValue({
        thumbnail: '',
        original: ''
      });
      this.thumbnailLicUrl = '';
      this.originalLicUrl = ''
      this.thumbnailUrl = ''
      this.originalUrl = ''
      this.myStepper.selectedIndex = 0;
    }
    this.currentAddingUserRole = type;
    // this.getDisableUserRoleData()
    this.getProfile();
  }

  getMember() {
    this.api.loaderOn(true);
    let obj: any = {};
    obj.id = this.recievedMemberId;
    this.api.getData(this.api.apiUrl.users, obj).subscribe((res: any) => {
      if (res.status === 200) {
        let member: any;
        member = res.data.data[0];
        this.memberDetail = res.data.data[0];
        this.currentAddingUserRole = member.role;
        this.thumbnailUrl = member.profileImage.thumbnail ? member.profileImage.thumbnail : '';
        this.originalUrl = member.profileImage.original ? member.profileImage.original : '';
        const enabledSportTypes = this.leagueScopeService.getEnabledSportTypes?.() || [];
        const shouldUseScope = enabledSportTypes.length > 0;
        this.filteredSportsTypeList = this.api.sportsTypeList
          .filter(item =>
            (Array.isArray(this.user?.sportType) ? this.user.sportType.includes(item._id) : true) &&
            (shouldUseScope ? enabledSportTypes.includes(item._id) : true)
          );
        const preselectedItem = this.filteredSportsTypeList.filter(item =>
          member.sportType.includes(item._id)
        );

        if (preselectedItem) {
          this.selectedSportsType = preselectedItem; // Set the preselected value
          this.personalInformation.controls['sportType'].patchValue(this.selectedSportsType);
        }
        this.personalInformation.controls['firstName'].patchValue(member.firstName);
        this.personalInformation.controls['middleName'].patchValue(member.middleName);
        this.personalInformation.controls['lastName'].patchValue(member.lastName);
        this.personalInformation.controls['firstNameArabic'].patchValue(member.firstNameArabic);
        this.personalInformation.controls['middleNameArabic'].patchValue(member.middleNameArabic);
        this.personalInformation.controls['lastNameArabic'].patchValue(member.lastNameArabic);

        if (member.idType == 'Iqama') {
          this.selectedChoiceValue = 'Iqama';
          this.personalInformation.controls['iqamaId'].patchValue(member.iqamaId);
          this.personalInformation.controls['iqamaNationality'].patchValue(member.iqamaNationality ? member.iqamaNationality[0].code : '');
          this.personalInformation.get('saudiId')?.removeValidators(Validators.required);

          this.personalInformation.get('saudiId')?.updateValueAndValidity();
          //  this.personalInformation.get('iqamaId')?.updateValueAndValidity();

          // Patch iqamaIdCopy if it exists
          if (member.iqamaIdCopy) {
            this.personalInformation.controls['iqamaIdCopy'].patchValue({
              thumbnail: member.iqamaIdCopy.thumbnail ? member.iqamaIdCopy.thumbnail : '',
              original: member.iqamaIdCopy.original ? member.iqamaIdCopy.original : ''
            });
            // Check if it's a PDF by checking the file extension or mime type
            const thumbnailUrl = member.iqamaIdCopy.thumbnail || '';
            this.isIqamaImage = !thumbnailUrl.toLowerCase().endsWith('.pdf') && !thumbnailUrl.includes('pdf');
          }
        }
        else {
          this.selectedChoiceValue = 'id';
          this.personalInformation.controls['saudiId'].patchValue(member.saudiId);
          this.thumbnailIdImgUrl = member.idProofCopy.thumbnail ? member.idProofCopy.thumbnail : '';
          this.originalIdImgUrl = member.idProofCopy.original ? member.idProofCopy.original : '';
        }
        this.gorginaDOB = member.gorginaDOB;
        this.hijeriDOB = member.hijeriDOB;
        this.selectedDate = member.dob;
        this.personalInformation.controls['dob'].patchValue(member.dob);
        this.personalInformation.controls['phone'].patchValue(member.phoneObj);
        // Enable phone field in edit mode to allow updates
        this.personalInformation.controls['phone'].enable();
        this.personalInformation.controls['isMain'].patchValue(member.isMain === true ? 'true' : 'false');
        this.isMainBoolean = member.isMain;
        this.bankDetails.patchValue(member.bankDetails);
        this.bankDetails.get('bankName')?.patchValue(member.bankDetails.bankName._id)
        this.thumbnailIBANUrl = member.bankDetails.ibanCopy.thumbnail ? member.bankDetails.ibanCopy.thumbnail : '';
        this.originalIBANUrl = member.bankDetails.ibanCopy.original ? member.bankDetails.ibanCopy.original : '';
        // Patch IBAN copy as object
        if (member.bankDetails.ibanCopy) {
          this.bankDetails.get('ibanCopy')?.patchValue({
            thumbnail: member.bankDetails.ibanCopy.thumbnail || '',
            original: member.bankDetails.ibanCopy.original || ''
          });
        }
        // Check if IBAN copy is PDF
        if (this.thumbnailIBANUrl) {
          const ibanUrl = this.thumbnailIBANUrl.toLowerCase();
          this.isIbanImage = !ibanUrl.endsWith('.pdf') && !ibanUrl.includes('pdf');
        }

        this.thumbnailLicUrl = member.bankDetails.freelanceCopy.thumbnail ? member.bankDetails.freelanceCopy.thumbnail : '';
        this.originalLicUrl = member.bankDetails.freelanceCopy.original ? member.bankDetails.freelanceCopy.original : '';

        // In edit mode, show only the tab matching the member's role and hide the other
        // Reset flags first to ensure clean state when switching between members
        if (this.role == 'editMember') {
          // Reset all flags first
          this.workerHide = false;
          this.workerEnable = false;
          this.keeperHide = false;
          this.keeperEnable = false;
          
          // Then set flags based on member's role
          if (member.role === 'worker') {
            // Member is a worker - show worker tab, hide keeper tab
            this.workerHide = true;
            this.workerEnable = true;
            this.keeperHide = false;
            this.keeperEnable = false;
          } else if (member.role === 'keeper') {
            // Member is a keeper - show keeper tab, hide worker tab
            this.keeperHide = true;
            this.keeperEnable = true;
            this.workerHide = false;
            this.workerEnable = false;
          }
        }

      }
    });
  }

  getMinDate() {
    const isAthleticOrTaekwondo = this.sportType === 'athletic' || this.sportType === 'taekwondo';

    if (isAthleticOrTaekwondo) {
      // Worker/keeper DOB for athletic/taekwondo: 1970–2008 only
      this.minGreg = { year: 1970, month: 1, day: 1 };
      this.maxGreg = { year: 2008, month: 12, day: 31 };
      this.minHijri = { year: 1389, month: 1, day: 1 };
      this.maxHijri = { year: 1430, month: 12, day: 30 };
    } else {
      // Regular process: max = end of previous year, no min restriction
      let dateObj = new Date();
      let year = dateObj.getUTCFullYear();
      this.maxGreg = { year: year - 1, month: 12, day: 31 };
      this.maxHijri = { year: (this.dateFormatterService.GetTodayHijri().year) - 1, month: 12, day: 30 };
      this.minGreg = {};
      this.minHijri = {};
    }
  }

  uploadImg(file: any, imgType: any) {
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0)
      return;

    const mimeType = files[0].type;
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe((res: any) => {
      if (res.status == 200) {
        if (imgType == 'profileImg') {
          this.thumbnailUrl = res.data.thumbnailUrl;
          this.originalUrl = res.data.originalUrl;
        }
        if (imgType == 'idNoImg') {
          this.thumbnailIdImgUrl = res.data.thumbnailUrl;
          this.originalIdImgUrl = res.data.originalUrl;
        }
        if (imgType == 'ibanCopy') {
          this.thumbnailIBANUrl = res.data.thumbnailUrl;
          this.originalIBANUrl = res.data.originalUrl;
          this.bankDetails.controls['ibanCopy'].patchValue({
            thumbnail: res.data.thumbnailUrl,
            original: res.data.originalUrl
          });
          // this.bankDetails.value.ibanCopy = this.originalIBANUrl;
          if (mimeType == 'application/pdf') {
            this.isIbanImage = false
          } else {
            this.isIbanImage = true
          }
        }
        if (imgType == 'licCopy') {
          this.thumbnailLicUrl = res.data.thumbnailUrl;
          this.originalLicUrl = res.data.originalUrl;

          if (mimeType == 'application/pdf') {

            this.isLicImage = false
          } else {
            this.isLicImage = true
          }
        }
        if (imgType == 'IqamaIdNoImg') {

          this.personalInformation.controls['iqamaIdCopy'].patchValue({
            thumbnail: res.data.thumbnailUrl,
            original: res.data.originalUrl,
          });
          if (mimeType == 'application/pdf') {
            this.isIqamaImage = false
          } else {
            this.isIqamaImage = true
          }
        }


      }
    },
      (error) => {
        //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
      });
  }

  selectedChoice(event: any) {
    this.saudiIdAlreadyExist = false
    this.iqamaIdAlreadyExist = false
    if (event.target.value != 'id') {
      this.personalInformation.get('saudiId')?.removeValidators(Validators.required);
      this.personalInformation.get('iqamaId')?.setValidators([Validators.required,
      Validators.pattern(this.api.constants.START_WITH_TWO)]);
      this.personalInformation.get('iqamaNationality')?.setValidators([Validators.required]);
      this.personalInformation.get('saudiId')?.updateValueAndValidity();
      this.personalInformation.get('iqamaId')?.updateValueAndValidity();
      this.personalInformation.get('iqamaId')?.reset();
      this.personalInformation.get('iqamaNationality')?.reset();
      this.personalInformation.get('iqamaNationality')?.updateValueAndValidity();

    }
    if (event.target.value != 'Iqama') {
      this.personalInformation.get('saudiId')?.setValidators([Validators.required,
      Validators.pattern(this.api.constants.START_WITH_ONE)]);
      this.personalInformation.get('saudiId')?.reset();
      this.personalInformation.get('saudiId')?.updateValueAndValidity();
      this.personalInformation.get('iqamaId')?.removeValidators(Validators.required);
      this.personalInformation.get('iqamaNationality')?.removeValidators(Validators.required);
      // Reset iqamaId and iqamaNationality when switching to ID
      this.personalInformation.get('iqamaId')?.reset();
      this.personalInformation.get('iqamaNationality')?.reset();
      this.personalInformation.get('iqamaIdCopy')?.patchValue({ thumbnail: '', original: '' });
      this.personalInformation.get('iqamaId')?.updateValueAndValidity();
      this.personalInformation.get('iqamaNationality')?.updateValueAndValidity();
    }

    this.selectedChoiceValue = event.target.value
  }

  getIsMainWorkerKeeperStatus(event: any) {
    let isMain = event.target.value;
    this.isMainBoolean = false;
    if (isMain == "true") {
      this.isMainBoolean = true;
      this.api.loaderOn(true);
      let obj: any = {};
      this.recievedMemberId ? obj.userId = this.recievedMemberId : '';
      obj.role = this.currentAddingUserRole;
      this.api.getData(this.api.apiUrl.getIsMainWorkerKeeperStatus, obj).subscribe((res: any) => {
        if (res.status === 200) {
        }
      },
        (error) => {
          this.personalInformation.patchValue({ isMain: '' }); // reset radio
        });
    }
  }

  getRegInfoFromStorage() {
    this.reg_steps = this.storageService.getItem('reg_steps')
    this.reg_steps = this.reg_steps ? JSON.parse(this.reg_steps) : '';
  }


  onClickDatepickerField() {
    jQuery('.customDatePkr .btn.btn-secondary').css('display', 'none');
    jQuery('.customDatePkr .btn.btn-primary').css('display', 'none');
  }

  getDate(event: any) {
    this.hijeriDOB = false;
    this.gorginaDOB = false;
    this.personalInformation.controls['dob'].patchValue('');
    if (event != null) {
      this.personalInformation.controls['dob'].patchValue(event);
    }
    setTimeout(() => {
      let btnType = '';
      btnType = jQuery('.btn.active').text();
      btnType = btnType.toString().trim();
      this.gorginaDOB = (btnType == 'Gregorian' || btnType == 'ميلادي') ? true : false;
      this.hijeriDOB = (btnType == 'Hijri' || btnType == 'هجري') ? true : false;
      if (event != null) {
        if (this.hijeriDOB == true) {
          this.convertedDOB = this.dateFormatterService.ToGregorian(event);
        }
        if (this.gorginaDOB == true) {
          this.convertedDOB = event;
        }
      }

    }, 1000);
  }

  nationalities() {
    let tempArr: any = [];
    this.api.getDataFromFile('../../../assets/json-files/CountriesName.json')
      .subscribe((data: any): void => {
        Object.keys(data).forEach(key => {
          tempArr.push(data[key]);
        });
        this.nationalitiesArray = tempArr;
        this.nationalitiesArrayAll = tempArr
        this.sportTypeArr = this.api.sportsTypeList;
        this.getProfile();
      });
  }

  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {};
    // Determine profile API: use individual/v1/profile only for individual_player role
    // For all other roles (coaches, referees, coordinators, etc.), use school/v1/profile
    const apiUrl = this.userRole === 'individual_player' 
      ? this.api.apiUrl.individualProfile 
      : this.api.apiUrl.profile;
    this.api.getData(apiUrl, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.user = res.data;
        if (this.user) {
          const enabledSportTypes = this.leagueScopeService.getEnabledSportTypes?.() || [];
          const shouldUseScope = enabledSportTypes.length > 0;
          const userSportTypes = Array.isArray(this.user?.sportType) ? this.user.sportType : [];
          // Only include sports allowed for user and enabled in league scope (if provided)
          this.filteredSportsTypeList = (this.sportTypeArr || [])
            .filter(type => userSportTypes.includes(type._id) && (shouldUseScope ? enabledSportTypes.includes(type._id) : true));
          let updatedRoles = this.disableWorkerRole.map(role => {
            return {
              ...role,
              disabled: role.isRegEnabled === false // agar false hai toh disabled true ho jayega
            }
          });

          this.filteredDataSportTypeBased = this.currentAddingUserRole == 'worker' ? this.disableWorkerRole : this.currentAddingUserRole == 'keeper' ? this.disableKeeperRole : '';

          const updatedSportTypeList = (this.filteredSportsTypeList || []).map(sport => {
            const found = (this.filteredDataSportTypeBased || []).find((r: any) => r.sportType === sport._id);
            return {
              ...sport,
              isDisabled: !(found && found.isRegEnabled) // true if not enabled
            };
          });

          this.filteredSportsTypeList = updatedSportTypeList;
        }
      }
    });
  }

  submitPersonalInformation() {
    if (this.userRole == 'play_ground_co') {
      const control = this.personalInformation.get('sportType');

      control?.setValue('');            // clear input
      control?.setValidators([]);       // empty validator
      control?.updateValueAndValidity();
    }

    if (this.api.isFormValid(this.personalInformation)) {
      if (!this.recievedMemberId) {
        this.regObjData.role = this.currentAddingUserRole;
        //this.regObjData.sportType = this.reg_steps.sports_type;
        this.regObjData.isPhoneVerified = false;
        this.regObjData.gender = this.reg_steps.userType;
        this.regObjData.deviceType = 'web';
        this.regObjData.addedBy = this.user._id;
      }
      let personalInformation: any = {};
      // Create a copy of form value to avoid mutating the form
      personalInformation = { ...this.personalInformation.value };

      if (this.selectedChoiceValue == 'id') {
        // Remove iqama-related fields when ID is selected
        delete personalInformation.iqamaId;
        delete personalInformation.iqamaNationality;
        delete personalInformation.iqamaIdCopy;
      }
      else if (this.selectedChoiceValue == 'Iqama') {
        // Remove saudi ID related fields when Iqama is selected
        delete personalInformation.saudiId;
        //delete personalInformation.idProofCopy;
      }
      personalInformation.convertedDOB = this.convertedDOB;
      personalInformation.idType = this.selectedChoiceValue == 'id' ? 'Saudi' : 'Iqama';
      personalInformation.hijeriDOB = this.hijeriDOB;
      personalInformation.gorginaDOB = this.gorginaDOB;
      if (this.originalUrl != '') {
        personalInformation.profileImage = { 'original': this.originalUrl, 'thumbnail': this.thumbnailUrl }
      }
      if (this.originalIdImgUrl != '') {
        personalInformation.idProofCopy = { 'original': this.originalIdImgUrl, 'thumbnail': this.thumbnailIdImgUrl }
      }
      if (this.personalInformation.get('iqamaIdCopy')?.value?.thumbnail) {
        personalInformation.iqamaIdCopy = { 'original': this.personalInformation.get('iqamaIdCopy')?.value?.thumbnail, 'thumbnail': this.personalInformation.get('iqamaIdCopy')?.value?.thumbnail }
      }

      personalInformation.phone = this.personalInformation.controls['phone'].value;

      // Verify Mobile no if exists or not, if not then move to next form
      let obj: any = {};
      let number = personalInformation.phone;
      let countryCode = number.dialCode;
      let phone = !this.isPhoneVerified ? number.internationalNumber.split(countryCode) : number.e164Number.split(countryCode);
      let phoneNo = phone[1].replace(/\s/g, "");
      obj.countryCode = countryCode;
      obj.phone = phoneNo;
      obj.flag = 'user';
      number.number = phoneNo;
      number.internationalNumber = phoneNo;
      number.nationalNumber = phoneNo;
      // Include phone in both add and edit mode
      personalInformation.phoneObj = number;
      personalInformation.phone = phoneNo;
      personalInformation.countryCode = countryCode;
      this.regObjData.personalInformation = personalInformation;
      if (personalInformation.idType == 'Iqama') {
        let nationalityObj: any = {}
        nationalityObj = this.nationalitiesArray.find((obj) => obj.code == this.personalInformation.get('iqamaNationality')?.value)
        personalInformation.iqamaNationality = [{
          code: nationalityObj?.code,
          name: nationalityObj?.name,
          name_ar: nationalityObj?.name_ar
        }]
      }
      if (this.role == 'editMember' && this.recievedMemberId) {
        this.myStepper.next();
      } else {
        this.api.postData(this.api.apiUrl.verifyPhone, obj).subscribe((res: any) => {
          if (res.status === 200) {
            this.myStepper.next();
          }
        },
          (error) => {
          });
      }
    }
    else {
      this.api.toastr.error(this.translate.instant('REGISTER.ENTER_REQ_FIELDS'))
    }
  }

  submitBankInformation(template: any) {
    // Check if IBAN copy is provided
    const ibanCopyValue = this.bankDetails.get('ibanCopy')?.value;
    const hasIbanCopy = (this.originalIBANUrl && this.originalIBANUrl != '') ||
      (ibanCopyValue && ibanCopyValue.thumbnail && ibanCopyValue.thumbnail != '');

    // Update validation based on whether IBAN copy exists
    if (!hasIbanCopy) {
      this.bankDetails.get('ibanCopy')?.setErrors({ required: true });
      this.bankDetails.get('ibanCopy')?.markAsTouched();
    } else {
      this.bankDetails.get('ibanCopy')?.setErrors(null);
    }

    if (this.api.isFormValid(this.bankDetails)) {
      if (!this.isBankCodeValid) {
        return
      }
      if (this.api.isFormValid(this.personalInformation)) {
        let bankDetails: any = {};
        bankDetails = this.bankDetails.value;
        this.bankDetails.get('ibanNo')?.value ? bankDetails.ibanNo = this.bankDetails.get('ibanNo')?.value : '';
        bankDetails.bankName = this.allBankList.find((obj) => obj._id == this.bankDetails.get('bankName')?.value)
        if (this.originalIBANUrl != '') {
          bankDetails.ibanCopy = { 'original': this.originalIBANUrl, 'thumbnail': this.thumbnailIBANUrl }
        } else if (ibanCopyValue && ibanCopyValue.thumbnail) {
          bankDetails.ibanCopy = { 'original': ibanCopyValue.original || ibanCopyValue.thumbnail, 'thumbnail': ibanCopyValue.thumbnail }
        }
        if (this.originalLicUrl != '') {
          bankDetails.freelanceCopy = { 'original': this.originalLicUrl, 'thumbnail': this.thumbnailLicUrl }
        }
        this.regObjData.bankDetails = bankDetails;
        if (!this.recievedMemberId) {
          this.regObjData.isContractSigned = false;
        }
        if (!this.recievedMemberId) {
          this.addMember(template);
        }
        if (this.recievedMemberId) {
          this.updateMemberConfirm(template);
        }
      }
      else {
        this.myStepper.previous();
      }
    }
  }

  addMember(template: any) {
    if (this.userRole == 'play_ground_co') {
      this.regObjData.sportType = this.personalInformation.get('sportType')?.setValue(this.sportType);
      this.regObjData.sportType = [this.sportType];
      delete this.regObjData.personalInformation.sportType;
      delete this.regObjData.personalInformation.isMain;

    } else if (this.userRole != 'play_ground_co') {
      this.regObjData.sportType = this.regObjData.personalInformation.sportType ? this.regObjData.personalInformation.sportType.map((obj) => obj._id) : '';
      this.regObjData.isMain = this.isMainBoolean;
      delete this.regObjData.personalInformation.sportType;
      delete this.regObjData.personalInformation.isMain;
    }
    this.api.postData(this.api.apiUrl.signUp, this.regObjData).subscribe((res: any) => {
      if (res.status === 200) {
        this.addedUser = res.data;
        this.api.hideModal();
        this.memberAdded.emit(res);
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        setTimeout(() => {
          this.api.showModal(template, 'dialog-centered');
          jQuery('.fade').addClass('open-contractZoom');
        }, 500);
      }
    },
      (error) => {
      });
  }

  updateMemberConfirm(template: any) {
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  afterConfirm(event: any) {
    if (event.case == 'editMember') {
      if (this.userRole == 'play_ground_co') {
        this.regObjData.sportType = this.personalInformation.get('sportType')?.setValue(this.sportType);
        this.regObjData.sportType = [this.sportType];
        delete this.regObjData.personalInformation.sportType;
        delete this.regObjData.personalInformation.isMain;
      }

      if (this.userRole != 'play_ground_co') {
        this.regObjData.sportType = [];
        let sp: any = '';
        if (this.regObjData.personalInformation?.sportType[0]?._id) {
          sp = this.regObjData.personalInformation.sportType.map((obj) => obj._id)
          this.regObjData.sportType = sp
        } else {
          sp = this.regObjData.personalInformation.sportType;
          this.regObjData.sportType = sp;
        }
      }
      this.memberDetail.isMain != this.isMainBoolean ? this.regObjData.isMain = this.isMainBoolean : '';
      delete this.regObjData.personalInformation.isMain;
      // this.regObjData.sportType = this.regObjData.personalInformation.sportType[0]._id ? this.regObjData.personalInformation.sportType.map((obj) => obj._id).join(',') : this.regObjData.personalInformation.sportType;
      delete this.regObjData.personalInformation.sportType;
      this.api.loaderOn(true);

      this.api.putData(this.api.apiUrl.user + `/${this.recievedMemberId}`, this.regObjData).subscribe((res: any) => {
        if (res.status === 200) {
          this.memberDetail.isMain != this.isMainBoolean && this.isMainBoolean === true ? this.markMemberIsMainOrSub() : this.getMember();
          this.api.hideModal();
          this.memberAdded.emit(res);
          this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
          jQuery('.fade').remove();
        }
      });
    }
  }

  markMemberIsMainOrSub() {
    this.api.putData(this.api.apiUrl.markMemberAsMain + `?userId=${this.recievedMemberId}`, {}).subscribe((res: any) => {
      if (res.status === 200) {
        this.getMember();
      }
    });
  }

  /**
   * True when Continue to Bank Detail / Confirm should be disabled because verifyID API returned status 400 (ID already registered).
   */
  isConfirmDisabledDueToIdAlreadyRegistered(): boolean {
    return !!(this.saudiIdAlreadyExist || this.iqamaIdAlreadyExist);
  }

  checkIdAlreadyExistence(event, type) {
    this.saudiIdAlreadyExist = false;
    this.iqamaIdAlreadyExist = false;

    let idValue = event?.target.value;

    // ❌ Prevent duplicate API call for same value
    // if (this.lastCheckedId === idValue) {
    //   return;
    // }

    // Update last checked value
    this.lastCheckedId = idValue;

    // ❌ Validation check
    if (type === 'saudi' && this.personalInformation.controls['saudiId'].hasError('pattern')) {
      return;
    }
    if (type === 'iqama' && this.personalInformation.controls['iqamaId'].hasError('pattern')) {
      return;
    }

    // ❌ Clear previous debounce timer (fixes double paste event)
    clearTimeout(this.verifyIdTimer);

    // ⏳ Debounce before calling API
    this.verifyIdTimer = setTimeout(() => {

      if (idValue.length === 10) {
        this.api
          .getData(this.api.apiUrl.verifyID, {
            idNumber: idValue,
            // forPlayer: true
          })
          .subscribe({
            next: () => {
              if (type === 'saudi') {
                this.saudiIdAlreadyExist = false;
              } else {
                this.iqamaIdAlreadyExist = false;
              }
            },
            error: () => {
              if (type === 'saudi') {
                this.saudiIdAlreadyExist = true;
              } else {
                this.iqamaIdAlreadyExist = true;
              }
            }
          });
      }

    }, 400); // debounce 400ms
  }

  getAllBanks() {
    this.api.getData(this.api.apiUrl.bankList, {}).subscribe((resp: any) => {
      this.allBankList = resp.data.data
      this.allOldBankList = resp.data.data
    })
  }
  verifyBankIDNumber() {
    let bankId = this.bankDetails?.get('ibanNo')?.value
    if (bankId?.length == 22) {
      let obj = {
        id: this.bankDetails?.get('bankName')?.value,
        ibanNumber: 'SA' + this.bankDetails?.get('ibanNo')?.value
      }
      this.api.getData(this.api.apiUrl.verifyIbanNo, obj).subscribe({
        next: (resp) => {
          this.isBankCodeValid = true
        }, error: () => {
          this.isBankCodeValid = false
        }
      })
    }
  }
  hidingModal() {
    this.api.hideModal()
    jQuery('.fade').remove();
    // this.api.loaderOn(true)
    // this.api.putData(this.api.apiUrl.update, { oneTimePopup: false }).subscribe((resp) => {
    //   this.api.hideModal()

    // })
  }
  onBankNameChange(event) {
    this.bankDetails.get('ibanNo')?.enable();
    this.bankDetails.get('ibanNo')?.reset("");
  }

  onIbanPaste(event: ClipboardEvent | any) {
    try {
      if (event && event.clipboardData) {
        event.preventDefault();
        const pasted = event.clipboardData.getData('text') || '';
        // remove spaces, optional leading SA, keep digits only, limit to 22
        let cleaned = pasted.replace(/\s+/g, '');
        if (/^SA/i.test(cleaned)) cleaned = cleaned.slice(2);
        cleaned = cleaned.replace(/\D+/g, '').slice(0, 22);
        this.bankDetails.get('ibanNo')?.setValue(cleaned);
        const inputEl = event.target as HTMLInputElement;
        if (inputEl) {
          inputEl.value = cleaned;
        }
        if (typeof this.verifyBankIDNumber === 'function') {
          setTimeout(() => this.verifyBankIDNumber(), 0);
        }
      }
    } catch (e) {
      // silent
    }
  }

  onIbanInput(event: Event | any) {
    try {
      const input = event.target as HTMLInputElement;
      if (!input) return;
      let cleaned = (input.value || '').replace(/\s+/g, '');
      if (/^SA/i.test(cleaned)) cleaned = cleaned.slice(2);
      cleaned = cleaned.replace(/\D+/g, '').slice(0, 22);
      if (input.value !== cleaned) {
        input.value = cleaned;
        this.bankDetails.get('ibanNo')?.setValue(cleaned);
      } else {
        this.bankDetails.get('ibanNo')?.setValue(cleaned);
      }
      if (typeof this.verifyBankIDNumber === 'function') {
        this.verifyBankIDNumber();
      }
    } catch (e) {
      // silent
    }
  }
  deleteImage(imgType) {
    if (imgType == 'ibanCopy') {
      this.thumbnailIBANUrl = '';
      this.originalIBANUrl = '';
      this.bankDetails.controls['ibanCopy'].patchValue({
        thumbnail: '',
        original: ''
      });

    }
    if (imgType == 'licCopy') {
      this.thumbnailLicUrl = '';
      this.originalLicUrl = ''
    }
    if (imgType == 'IqamaIdNoImg') {
      this.personalInformation.controls['iqamaIdCopy'].patchValue({
        thumbnail: '',
        original: '',
      });
      this.isIqamaImage = true; // Reset to default
    }
  }


  getDisableUserRoleData = (): void => {
    // this.currentAddingUserRole = 'worker'
    const getAuthData: any = JSON.parse(localStorage.getItem('auth-user') || '{}');
    const getData: any = {};
    getData['gender'] = getAuthData?.gender;
    getData['isWorkerKeeper'] = true;
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
    console.log(this.userRole);
    console.log(this.role_type);

    this.api.getData(this.api.apiUrl.getDisableUserRole, getData).subscribe((res) => {
      let filteredData = res?.data.roles.filter(
        (item) => getAuthData?.sportType.includes(item.sportType)
      );

      const disableKeeperRole = filteredData.filter((res) => res.role == 'keeper');
      const disableWorkerRole = filteredData.filter((res) => res.role == 'worker');
      this.disableWorkerRole = disableWorkerRole;
      this.disableKeeperRole = disableKeeperRole;
      
      // In edit mode, don't override the flags set by getMember() - they control which tab to show
      // Only set flags in add mode to prevent overriding edit mode settings
      if (this.role != 'editMember') {
        // 🔹 Priority based logic
        const keeperHide = disableKeeperRole.some(item => item.isRegHide === true);
        this.keeperHide = keeperHide;
        const workerHide = disableWorkerRole.some(item => item.isRegHide === true);
        this.workerHide = workerHide;

        this.keeperEnable = disableKeeperRole.some(item => item.isRegEnabled);
        this.workerEnable = disableWorkerRole.some(item => item.isRegEnabled);
        this.currentAddingUserRole = this.workerEnable ? 'worker' : this.keeperEnable ? 'keeper' : '';
      }
    });
  };




}

