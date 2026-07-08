import { system } from './../../_services/constants';
import { Component, OnInit, OnDestroy, ViewChild, NgZone, TemplateRef } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import {
  FormBuilder,
  FormGroup,
  Validators,
  FormControl,
  AbstractControl,
  FormsModule,
  ReactiveFormsModule,
  ValidatorFn,
  ValidationErrors,
  AsyncValidatorFn,
} from '@angular/forms';
import { MapsAPILoader } from '@agm/core';
import {
  SearchCountryField,
  CountryISO,
  PhoneNumberFormat,
} from 'ngx-intl-tel-input';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../_services/storage.service';
import { NgbDate, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { MatStepper } from '@angular/material/stepper';
import { DateType, DateFormatterService } from 'ngx-hijri-gregorian-datepicker';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Observable, catchError, firstValueFrom, map, of, Subject, Subscription } from 'rxjs';
declare var jQuery: any;
import { } from 'rxjs';
import { Route, Router } from '@angular/router';
import { MatSelect } from '@angular/material/select';


@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
})
export class RegisterComponent implements OnInit, OnDestroy {
  @ViewChild('schoolSelect') schoolSelect!: MatSelect;
  @ViewChild(MatSelect) matSelect!: MatSelect;
  @ViewChild('subEducationAdminSelect') subEducationAdminSelect?: MatSelect;
  @ViewChild('stepper') private myStepper: MatStepper;
  @ViewChild('individualPlayerPopup') individualPlayerPopup!: TemplateRef<any>;
  public idInput$ = new Subject<{ type: string, value: string }>();
  sportType: string = 'football';
  isIdImage = true
  isIbanImage = true
  isLicImage = true
  idFileType: 'image' | 'pdf' | 'document' = 'image';
  ibanFileType: 'image' | 'pdf' | 'document' = 'image';
  licFileType: 'image' | 'pdf' | 'document' = 'image';
  passwordType = 'password';
  confPasswordType = 'password';
  lang: any = '';
  mobNo: any;
  yobArray: any = [];
  selectedYOB: any = [];
  minYear = 1990;
  //maxYear = (new Date()).getFullYear();
  maxYear = 2018;
  timeLeft: number = 240;
  countDown: any = '';
  interval: any;
  private subscriptions: Subscription[] = [];
  private timeouts: any[] = [];
  showOtpField = false;
  resendBtn = false;
  fullNameError = false;
  isSuccessful = false;
  isSignUpFailed = false;
  isPhoneVerified = false;
  errorMessage = '';
  selectedType: any = '';
  selectedLang: any = '';
  imgError = false;
  imagePath: any = '';
  originalUrl: any = '';
  thumbnailUrl: any = '';
  thumbnailIdImgUrl: any = '';
  originalIdImgUrl: any = '';
  thumbnailIBANUrl: any = '';
  originalIBANUrl: any = '';
  thumbnailLicUrl: any = '';
  originalLicUrl: any = '';
  showCityError: boolean = false;
  editPhone_no: boolean = false;
  signBase64Img: any = '';
  contractImg: any = '';
  currentDate = new Date();
  noSpaceNoArabic = /^[^\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+$/;

  dropdownSettings = {};
  dropdownSettings2 = {};
  dropdownSettings3 = {};
  countriesArray: any = [];
  allCountriesArray: any = [];
  allCitiesArray: any = [];
  citiesArray: any = [];
  years: number[] = [];
  disableRoleStatus: { [role: string]: boolean } = {};
  roleStatusMap: {
    [role: string]: {
      isRegEnabled: boolean | undefined;
      contractImg: string;
      contractPdf: string;
    }
  } = {};
  selectedDates: Date = new Date();
  schoolTypeArray: any = [{
    name: 'Private',
    en: 'Private school',
    ar: 'مدرسة خاصة'
  },
  {
    name: 'Public',
    en: 'Public school',
    ar: 'مدرسة حكومية'
  }
    ,
  {
    name: 'International',
    en: 'International',
    ar: 'مدرسة عالمية'
  }
  ]
  allSchoolTypeArray: any = [{
    name: 'Private',
    en: 'Private school',
    ar: 'مدرسة خاصة'
  },
  {
    name: 'Public',
    en: 'Public school',
    ar: 'مدرسة حكومية'
  }
    ,
  {
    name: 'International',
    en: 'International',
    ar: 'مدرسة عالمية'
  }
  ]
  countryNameFilter = new FormControl();
  countryNameList: any = {};
  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [
    CountryISO.UnitedStates,
    CountryISO.UnitedKingdom,
  ];
  phoneForm = new FormGroup({
    phone: new FormControl(undefined, [Validators.required]),
  });
  public educationAdminIdSearch: FormControl = new FormControl();
  public subEducationAdminIdSearch: FormControl = new FormControl();
  public schoolTypeSearch: FormControl = new FormControl()
  public officeIdSearch: FormControl = new FormControl();
  public bankNameSearch: FormControl = new FormControl();
  public schoolIdSearch: FormControl = new FormControl();
  public fieldNameSearch: FormControl = new FormControl();

  public nationalitySearch: FormControl = new FormControl();
  public countryNamesearch: FormControl = new FormControl();
  public cityNamesearch: FormControl = new FormControl();

  firstFormGroup = this._formBuilder.group({
    //role: ['', Validators.required],
  });
  secondFormGroup = this._formBuilder.group({
    educationAdminId: ['', Validators.required],
    subEducationAdminId: [''],
    schoolTypeId: [''],
    officeId: [''],
    schoolId: [''],
    firstName: ['', Validators.required],
    firstNameArabic: ['', Validators.required],
    lastName: ['', Validators.required],
    lastNameArabic: ['', Validators.required],
    middleName: ['', Validators.required],
    middleNameArabic: ['', Validators.required],
    saudiId: [
      '',
      [
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_ONE),
        Validators.maxLength(10),
        Validators.minLength(10),
      ],
    ],
    iqamaId: [
      '',
      [
        Validators.pattern(this.api.constants.START_WITH_TWO),
        Validators.maxLength(10),
        Validators.minLength(10),
      ],
    ],
    iqamaNationality: [''],
    educationLevel: [''],
    dob: ['', Validators.required],
    club: [''],
    education: [''],
    email: [''],
    phone: ['', Validators.required],
    refereeOccupation: [''],
  });
  thirdFormGroup = this._formBuilder.group({
    bankName: ['', Validators.required],
    ibanNo: [{ value: '', disabled: true },
    [Validators.required, Validators.maxLength(22), Validators.minLength(22)],
    ],
    accountOwnerName: ['', Validators.required],
    ibanCopy: ['', Validators.required],
    //ibanCopy: ['', ],
    freelanceNo: [''],
    freelanceCopy: [{ thumbnail: '', original: '' }],
  });
  fieldInformation = this._formBuilder.group({
    fieldName: ['', Validators.required],
    location: [],
  });
  fourthFormGroup = this._formBuilder.group(
    {
      phone: ['', Validators.required],
      termsApproved: ['', Validators.required],

      password: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.pattern(this.noSpaceNoArabic)  // ❗ No space + No Arabic
        ],
      ],

      confirmPassword: ['', Validators.required], // ❗ No pattern here
    },
    { validators: this.checkPasswords.bind(this) }
  );
  form = this._formBuilder.group({
    phoneOtp: ['', Validators.required],
  });
  editPhoneNo = this._formBuilder.group({
    phone: ['', Validators.required],
  });

  contractFormGroup = this._formBuilder.group({
    validInfoAgreement: ['', Validators.required],
    toolsAssetsAgreement: ['', Validators.required],
    signImgUrl: ['', Validators.required],
  });

  regObjData: any = {};
  stepNo = 1;
  totalSteps = 4;
  reg_steps: any = {};
  isLinear = true;

  selectedChoiceValue: any = 'id';
  nationalitiesArray: any = [];
  ageGroupArray: any = [];
  date: NgbDate;
  maxGreg: any = {};
  minGreg: any = {};
  minHijri: any = {};
  maxHijri: any = {};
  convertedDOB: any;
  hijeriDOB: boolean = false;
  gorginaDOB: boolean = false;
  selectedDateType = DateType.Gregorian; // or DateType.Gregorian
  selectedDate: NgbDateStruct;
  customDatePkr: any = 'customDatePkr';
  eduArray: any = [];
  subEduArray: any = [];
  subEduArrayAll: any = [];
  officArray: any = [];
  schoolArray: any = [];
  fieldsArray: any = [];
  eduArrayAll: any = [];
  officArrayAll: any = [];
  schoolArrayAll: any = [];
  fieldsArrayAll: any = [];
  saudiIdAlreadyExist: boolean;
  iqamaIdAlreadyExist: boolean;
  saudiIdNotRecognized: boolean;
  iqamaIdNotRecognized: boolean;
  allBankList: any = [];
  isBankCodeValid: boolean = true;
  nationalitiesArrayAll: any = [];
  allOldBankLIst: any = []
  fieldLatitude: number;
  fieldLongitude: number;
  /** Map marker icon (built from sportType, e.g. assets/images/taekwondo/logo.svg). */
  public iconUrl = 'assets/images/football/logo.svg';

  /** After Maps API load: icon object with scaledSize so marker shows at fixed size. */
  mapMarkerIcon: any = null;
  private readonly markerIconSizePx = 48;

  /** Map marker icon URL: dynamic by sport type (football/taekwondo/athletic/etc). */
  getMapMarkerIconUrl(): string {
    const sport = (this.sportType || 'football').toLowerCase();
    return `assets/images/${sport}/logo.svg`;
  }

  title: string = 'AGM project';
  // latitude: number = 24.72034001;
  // longitude: number = 46.6294276919793;
  latitude: number;
  longitude: number;
  zoom: number = 8;
  address: string = '';
  geoCoder;
  lat: any;
  lng: any;
  disableUserRoleArr: any = [];
  athleticRoleData: any = null;
  isConfirmBtnClicked: boolean = false;
  personalInfoFields: any;
  hideShowRoleStatus: any = [];
  public filteredType: any;
  public permissionKeyList: any = [];
  public idNumber: any = '';
  public validMessage: boolean = false;
  public isVerifying: boolean = false;
  public isVerifyingOtp: boolean = false;
  // holds data returned from verifyId to be used on Register click
  public verifiedResData: any = null;
  /** Value for "All age group" option in taekwondo/athletic for FC, RTC, RC when verifyid returns educationLevel array */
  readonly ALL_AGE_GROUP = 'ALL_AGE_GROUP';
  /** FTC (technical_co) / sela_co in taekwondo/athletic: when showing "All age group", store all education level IDs for current gender for payload */
  ftcAllGenderEducationLevelIds: string[] = [];
  // Track if school type and school name were patched from verifiedResData (for field_co role)
  public schoolTypePatchedFromVerifiedData: boolean = false;
  public schoolNamePatchedFromVerifiedData: boolean = false;
  selectedIdType: string;
  public search: any = '';
  schoolPageNo = 0;


  pageNo = 1;
  limit = 10;
  totalData = 0;
  isLoading = false;
  isLastPage = false;
  totalCount = 0;

  subEducationAdminDisabled: boolean = false;

  lastVerifiedIban: string | null = null;
  btnDisabled: boolean;

  constructor(
    private _formBuilder: FormBuilder,
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    private dateFormatterService: DateFormatterService,
    public translate: TranslateService,
    private zone: NgZone,
    private mapsAPILoader: MapsAPILoader,
    private router: Router
  ) {
    //this.reg_steps.role ? this.storageService.removeItem('reg_steps') : '';
    this.lang = this.api.currentLanguage;

  }

  ngOnInit() {
    this.digitNumber();
    jQuery('body').addClass('registerUser');
    this.selectedLang = this.api.currentLanguage;
    this.sportType = this.storageService.getItem('type');
    this.getRegInfoFromStorage();
    this.nationalities();
    this.getMinDate();
    // this.eduAdminOfficeSchool(1, ''); // get by default all eduAdmin List, 1 for eduAdmin List, 2 for Office List, 3 for School List, 4 Field List
    this.getAllBanks();
    this.dropdownSettings = {
      singleSelection: true,
      idField: 'code',
      textField: this.selectedLang === 'en' ? 'name' : 'name_ar',
      selectAllText: 'Select All',
      unSelectAllText: 'UnSelect All',
      itemsShowLimit: 3,
      allowSearchFilter: true,
    };

    this.subscriptions.push(
      this.educationAdminIdSearch.valueChanges
        .subscribe(() => {
          let search = this.educationAdminIdSearch.value.toLowerCase();
          let dataall = this.eduArray;
          if (search) {
            let filteredData: any = [];
            this.eduArray = [];
            dataall.forEach(element => {
              if (element.en.toLowerCase().indexOf(search) > -1) {
                filteredData.push(element)
              }
            });
            this.eduArray = filteredData
          }
          else {
            this.eduArray = this.eduArrayAll;
          }
        })
    );

    this.subscriptions.push(
      this.subEducationAdminIdSearch.valueChanges
        .subscribe(() => {
          let search = this.subEducationAdminIdSearch.value.toLowerCase();
          let dataall = this.subEduArray;
          if (search) {
            let filteredData: any = [];
            this.eduArray = [];
            dataall.forEach(element => {
              if (element.en.toLowerCase().indexOf(search) > -1) {
                filteredData.push(element)
              }
            });
            this.subEduArray = filteredData
          }
          else {
            this.subEduArray = this.subEduArrayAll;
          }
        })
    );

    this.subscriptions.push(
      this.officeIdSearch.valueChanges
        .subscribe(() => {
          let search = this.officeIdSearch.value.toLowerCase();
          let dataall = this.officArray;
          if (search) {
            let filteredData: any = [];
            this.officArray = [];
            dataall.forEach(element => {
              if (element.en.toLowerCase().indexOf(search) > -1) {
                filteredData.push(element)
              }
            });
            this.officArray = filteredData
          }
          else {
            this.officArray = this.officArrayAll;
          }
        })
    );

    this.subscriptions.push(
      this.schoolIdSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe((searchTerm) => {
          if (searchTerm && searchTerm.trim()) {
            this.searchSchools(searchTerm);
          } else {
            // Reset to original data when search is cleared
            this.schoolArray = this.schoolArrayAll;
            this.pageNo = 0;
            this.isLastPage = false;
          }
        })
    );

    this.subscriptions.push(
      this.fieldNameSearch.valueChanges
        .subscribe(() => {
          let search = this.fieldNameSearch.value.toLowerCase();
          let dataall = this.fieldsArray;
          if (search) {
            let filteredData: any = [];
            this.fieldsArray = [];
            dataall.forEach(element => {
              if (element.en.toLowerCase().indexOf(search) > -1) {
                filteredData.push(element)
              }
            });
            this.fieldsArray = filteredData
          }
          else {
            this.fieldsArray = this.fieldsArrayAll;
          }
        })
    );
    this.subscriptions.push(
      this.nationalitySearch.valueChanges
        .subscribe(() => {

          let search = this.nationalitySearch.value.toLowerCase();
          let dataall = this.nationalitiesArray;
          if (search) {
            let filteredData: any = [];
            this.fieldsArray = [];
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
        })
    );
    this.subscriptions.push(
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
            this.allBankList = this.allOldBankLIst;
          }
        })
    );

    this.subscriptions.push(
      this.schoolTypeSearch.valueChanges.subscribe(() => {
        let search = this.schoolTypeSearch.value.toLowerCase();
        let dataall = this.schoolTypeArray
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
          this.schoolTypeArray = filteredData
        }
        else {
          this.schoolTypeArray = this.allSchoolTypeArray;
        }
      })
    );
    this.getEducationAdmin()
    //this.getSubEducationAdmin()
    this.disableUserRole();
    this.getEducationLevels();
    this.mapsAPILoader.load().then(() => {
      this.setCurrentLocation();
      this.geoCoder = new google.maps.Geocoder();
      // Build map marker icon with fixed size once Maps API is ready
      const size = new google.maps.Size(this.markerIconSizePx, this.markerIconSizePx);
      this.mapMarkerIcon = {
        url: this.getMapMarkerIconUrl(),
        scaledSize: size,
      };
    });
    const currentYear = new Date().getFullYear();
    this.years = Array.from({ length: 50 }, (_, i) => currentYear - 25 + i); // 50 years range

    const subEducationAdminControl = this.secondFormGroup.get('subEducationAdminId');
    if (subEducationAdminControl) {
      this.subscriptions.push(
        subEducationAdminControl.valueChanges.subscribe(() => {
          this.updateSubEducationAdminState();
        })
      );
      this.updateSubEducationAdminState();
    }
  }

  roleSelect(event: any, template: any) {
    this.idNumber = '';
    this.validMessage = false;
    this.reg_steps.role = event.target.value;

    // If individual_player role, show individual player registration component
    if (this.reg_steps.role === 'individual_player') {
      if (this.individualPlayerPopup) {
        this.api.showModal(this.individualPlayerPopup, 'dialog-centered', true);
        jQuery('.fade').addClass('roleSelect open-contractZoom');
      }
      return;
    }

    // Update date range when role changes (for athletic/taekwondo coaches)
    this.getMinDate();

    // For other roles, use the regular popup
    this.api.showModal(template, 'dialog-centered', true);
    jQuery('.fade').addClass('roleSelect open-contractZoom');
    this.setEducationLevelValidators();
    if (this.reg_steps.role !== 'scouter') {
      (this.secondFormGroup as FormGroup<any>).removeControl('email');
      (this.secondFormGroup as FormGroup<any>).removeControl('club');
      (this.secondFormGroup as FormGroup<any>).removeControl('education');
      // if (!this.secondFormGroup.contains('educationAdminId')) {
      //   (this.secondFormGroup as FormGroup<any>).addControl('educationAdminId', this._formBuilder.control('', Validators.required));
      // }
      if (!this.secondFormGroup.contains('schoolTypeId')) {
        (this.secondFormGroup as FormGroup<any>).addControl('schoolTypeId', this._formBuilder.control(''));
      }
      if (!this.secondFormGroup.contains('schoolId')) {
        (this.secondFormGroup as FormGroup<any>).addControl('schoolId', this._formBuilder.control(''));
      }
      // if (!this.secondFormGroup.contains('officeId')) {
      //   (this.secondFormGroup as FormGroup<any>).addControl('officeId', this._formBuilder.control('', Validators.required));
      // }
      if (!this.secondFormGroup.contains('saudiId')) {
        (this.secondFormGroup as FormGroup<any>).addControl('saudiId', this._formBuilder.control(
          '',
          [
            Validators.required,
            Validators.pattern(this.api.constants.START_WITH_ONE),
            Validators.maxLength(10),
            Validators.minLength(10),
          ],));
      }
      if (!this.secondFormGroup.contains('iqamaId')) {
        (this.secondFormGroup as FormGroup<any>).addControl('iqamaId', this._formBuilder.control(
          '',
          [
            Validators.required,
            Validators.pattern(this.api.constants.START_WITH_TWO),
            Validators.maxLength(10),
            Validators.minLength(10),
          ],));
      }
      if (!this.secondFormGroup.contains('dob')) {
        (this.secondFormGroup as FormGroup<any>).addControl('dob', this._formBuilder.control('', Validators.required));
      }

      // If selected role is referee, ensure refereeOccupation control exists
      if (this.reg_steps.role === 'referee') {
        // make refereeOccupation required
        this.secondFormGroup.get('refereeOccupation')?.setValidators([Validators.required]);
        this.secondFormGroup.get('refereeOccupation')?.updateValueAndValidity();
      } else {
        // clear validators when not referee
        this.secondFormGroup.get('refereeOccupation')?.clearValidators();
        this.secondFormGroup.get('refereeOccupation')?.updateValueAndValidity();
        this.secondFormGroup.get('refereeOccupation')?.patchValue('');
      }

    } else if (this.reg_steps.role === 'scouter') {
      //(this.secondFormGroup as FormGroup<any>).removeControl('educationAdminId');
      (this.secondFormGroup as FormGroup<any>).removeControl('schoolTypeId');
      (this.secondFormGroup as FormGroup<any>).removeControl('schoolId');
      //(this.secondFormGroup as FormGroup<any>).removeControl('officeId');
      (this.secondFormGroup as FormGroup<any>).removeControl('dob');
      // Replace email/club so validators apply even when user picked Scouter first (initial group already has these keys).
      const existingEmail = this.secondFormGroup.get('email')?.value ?? '';
      const existingClub = this.secondFormGroup.get('club')?.value ?? '';
      (this.secondFormGroup as FormGroup<any>).setControl(
        'email',
        this._formBuilder.control(existingEmail, {
          validators: [Validators.pattern(this.api.constants.EMAIL_REGEX)],
        })
      );
      (this.secondFormGroup as FormGroup<any>).setControl('club', this._formBuilder.control(existingClub));
      // Scouter: hide "education" field in UI and do not collect it.
      (this.secondFormGroup as FormGroup<any>).removeControl('education');

      // Scouter: ID number / Iqama flow should work same as technical_co (verify + payload).
      if (!this.secondFormGroup.contains('saudiId')) {
        (this.secondFormGroup as FormGroup<any>).addControl(
          'saudiId',
          this._formBuilder.control('', [
            Validators.required,
            Validators.pattern(this.api.constants.START_WITH_ONE),
            Validators.maxLength(10),
            Validators.minLength(10),
          ])
        );
      }
      if (!this.secondFormGroup.contains('iqamaId')) {
        (this.secondFormGroup as FormGroup<any>).addControl(
          'iqamaId',
          this._formBuilder.control('', [
            Validators.required,
            Validators.pattern(this.api.constants.START_WITH_TWO),
            Validators.maxLength(10),
            Validators.minLength(10),
          ])
        );
      }
      // this.personalInfoFields.club = [];
      // this.personalInfoFields.education = [];
      // ensure refereeOccupation not required for scouter
      this.secondFormGroup.get('refereeOccupation')?.clearValidators();
      this.secondFormGroup.get('refereeOccupation')?.updateValueAndValidity();
      this.secondFormGroup.get('refereeOccupation')?.patchValue('');
      // Default Saudi ID mode (same as other roles): only one ID block is required until verify sets Iqama from first digit.
      this.selectedIdType = 'id';
      this.selectedChoice({ target: { value: 'id' } } as any);
    }
    // this.setPersonalInfoFormFields();
    if (this.reg_steps.role == 'play_ground_co' || this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co'
      //||
      //  this.reg_steps.role == 'sela_co' ||
      //this.reg_steps.role == 'sela_media_co' ||
      // this.reg_steps.role == 'sela_reg_tech_co' ||
      // this.reg_steps.role == 'sela_reg_co'
    ) {
      this.totalSteps = 5;
    } else {
      this.totalSteps = this.reg_steps.role == 'scouter' ? 3 : 4;
    }
    if (!(this.reg_steps.role == 'referee' || this.reg_steps.role == 'sela_media_co' || this.reg_steps.role == 'sela_reg_tech_co' || this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co' || this.reg_steps.role == 'sela_reg_co')) {
      this.secondFormGroup.get('schoolTypeId')?.setValidators([Validators.required])
      this.secondFormGroup.get('schoolId')?.setValidators([Validators.required])
    } else {
      this.secondFormGroup.get('schoolTypeId')?.setValidators([])
      this.secondFormGroup.get('schoolId')?.setValidators([])
      //this.secondFormGroup.get('officeId')?.setValidators([Validators.required])
    }
    // if(this.reg_steps.role == 'sela_media_co'){
    //   this.secondFormGroup.get('officeId')?.setValidators([])
    // }

  }


  // setPersonalInfoFormFields() {
  //   // ✅ Store existing form values
  //   const existingValues = this.secondFormGroup?.value || {};

  //   // let personalInfoFields: any = {
  //   //   subEducationAdminId: ['', Validators.required],
  //   //   firstName: ['', Validators.required],
  //   //   firstNameArabic: ['', Validators.required],
  //   //   lastName: ['', Validators.required],
  //   //   lastNameArabic: ['', Validators.required],
  //   //   middleName: ['', Validators.required],
  //   //   middleNameArabic: ['', Validators.required],
  //   //   iqamaNationality: [''],
  //   //   phone: ['', Validators.required]
  //   // };

  //   if (this.reg_steps.role !== 'scouter') {
  //     this.personalInfoFields.educationAdminId = ['', Validators.required];
  //     this.personalInfoFields.schoolTypeId = [];
  //     this.personalInfoFields.schoolId = [];
  //     this.personalInfoFields.officeId = ['', Validators.required];
  //     this.personalInfoFields.saudiId = [
  //       '',
  //       [
  //         Validators.required,
  //         Validators.pattern(this.api.constants.START_WITH_ONE),
  //         Validators.maxLength(10),
  //         Validators.minLength(10),
  //       ],
  //     ];
  //     this.personalInfoFields.iqamaId = [
  //       '',
  //       [
  //         Validators.pattern(this.api.constants.START_WITH_TWO),
  //         Validators.maxLength(10),
  //         Validators.minLength(10),
  //       ],
  //     ];

  //     this.personalInfoFields.dob = ['', Validators.required];
  //   } else if (this.reg_steps.role === 'scouter') {
  //     this.personalInfoFields.email = [];
  //     this.personalInfoFields.club = [];
  //     this.personalInfoFields.education = [];
  //   }

  //   // ✅ Update the form with new structure
  //   this.secondFormGroup = this._formBuilder.group(this.personalInfoFields);

  //   // ✅ Patch back existing values (if they exist)
  //   this.secondFormGroup.patchValue(existingValues);
  // }


  onYearChange(event: Event) {
    const year = +(event.target as HTMLSelectElement).value;
    const date = new Date(this.selectedDates);
    date.setFullYear(year);
    this.selectedDates = date;
  }

  private setCurrentLocation() {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        this.fieldLatitude = position.coords.latitude;
        this.fieldLongitude = position.coords.longitude;
        this.zoom = 2;
        this.getAddress(this.fieldLatitude, this.fieldLongitude);
      });
    }
    else { }
  }

  getAddress(latitude, longitude) {
    this.geoCoder.geocode({ 'location': { lat: latitude, lng: longitude } }, (results, status) => {
      if (status === 'OK') {
        if (results[0]) {
          this.zoom = 12;
          this.address = results[0].formatted_address;


        } else {
          //window.alert('No results found');
        }
      } else {
        // window.alert('Geocoder failed due to: ' + status);
      }
    });
  }

  getMinDate() {
    // Get current sport type and role from registration steps
    const sport = this.reg_steps?.sports_type || this.sportType;
    const role = this.reg_steps?.role || '';
    const isAthleticOrTaekwondo = sport === 'athletic' || sport === 'taekwondo';

    // Only apply 1970-2008 for coaches and all user roles except players
    // Specifically for individual athletic/taekwondo registration
    // Note: individual_player role is already redirected to separate registration component
    if (isAthleticOrTaekwondo && role !== 'individual_player') {
      // For coaches and all other roles (except players) in athletic/taekwondo registration
      this.minGreg = { year: 1970, month: 1, day: 1 };
      this.maxGreg = { year: 2008, month: 12, day: 31 };
      // Convert to Hijri dates for Hijri calendar
      // 1970 Gregorian ≈ 1390-1391 Hijri
      // 2008 Gregorian ≈ 1429-1430 Hijri
      this.minHijri = { year: 1389, month: 1, day: 1 };
      this.maxHijri = { year: 1430, month: 12, day: 30 };
    } else {
      // For regular process (non-athletic/taekwondo), keep existing behavior
      // Set max date to current year - 1, no min restriction
      let dateObj = new Date();
      let year = dateObj.getUTCFullYear();
      this.maxGreg = { year: year - 1, month: 12, day: 31 };
      this.maxHijri = { year: (this.dateFormatterService.GetTodayHijri().year) - 1, month: 12, day: 30 };
      // No min date restriction for regular process - leave as empty object
      this.minGreg = {};
      this.minHijri = {};
    }

    // Force update to ensure date picker recognizes the change
    console.log('Date restrictions set - minGreg:', this.minGreg, 'maxGreg:', this.maxGreg, 'minHijri:', this.minHijri, 'maxHijri:', this.maxHijri);
  }

  regGoBack() {
    if (this.stepNo == 1) {
      this.api.goBack();
    }
    // else if(this.stepNo == 2){alert('s-2')
    //   this.secondFormGroup.patchValue({
    //   subEducationAdminId: '',
    //   officeId: '',
    //   schoolId: '',
    //   schoolTypeId: ''
    // });
    // this.secondFormGroup.get("schoolTypeId")?.removeValidators(Validators.required);
    //   this.secondFormGroup.get("schoolId")?.setValidators([]);
    //   this.stepNo = this.stepNo - 1;
    //   this.myStepper.previous();
    // } 
    else {
      this.stepNo = this.stepNo - 1;
      this.myStepper.previous();
    }
  }

  getRegInfoFromStorage() {
    this.reg_steps = this.storageService.getItem('reg_steps');
    this.reg_steps = this.reg_steps ? JSON.parse(this.reg_steps) : '';
    if (this.reg_steps.role) {
      //  this.setPersonalInfoFormFields()
    }
  }

  continueBtn() {
    this.storageService.setItem('reg_steps', JSON.stringify(this.reg_steps));
    //let club = this.api.getContract(this.reg_steps.role); 
    let contract = this.roleStatusMap[this.reg_steps.role]
    this.contractImg = contract ? contract.contractImg : this.api.contractImg;
    this.api.hideModal();
    this.getRegInfoFromStorage();
    this.secondFormGroup.patchValue({
      educationAdminId: '',
      subEducationAdminId: '',
      officeId: '',
      schoolId: '',
      schoolTypeId: '',
      dob: '',
      phone: ''
    });
    this.secondFormGroup.markAsUntouched();
    this.secondFormGroup.markAsPristine();
    this.secondFormGroup.get("schoolTypeId")?.removeValidators(Validators.required);
    this.secondFormGroup.get("schoolId")?.setValidators([]);

    // Reset date picker related variables
    this.selectedDate = { day: 0, month: 0, year: 0 };
    this.convertedDOB = null;
    this.hijeriDOB = false;
    this.gorginaDOB = false;
    this.getDate(null);

    this.thirdFormGroup.patchValue({
      bankName: '',
      ibanNo: '',
      accountOwnerName: '',
      ibanCopy: '',
      freelanceNo: '',
      freelanceCopy: { thumbnail: '', original: '' }
    });
    this.thirdFormGroup.markAsUntouched();
    this.thirdFormGroup.markAsPristine();
    this.thumbnailIdImgUrl = '';
    this.originalIdImgUrl = '';
    this.idFileType = 'image';
    this.isIdImage = true;
    this.thumbnailIBANUrl = '';
    this.originalIBANUrl = '';
    this.ibanFileType = 'image';
    this.isIbanImage = true;
    this.thumbnailLicUrl = '';
    this.originalLicUrl = '';
    this.licFileType = 'image';
    this.isLicImage = true;

    this.fieldInformation.patchValue({
      fieldName: '',
      location: null
    });
    this.fieldInformation.markAsUntouched();
    this.fieldInformation.markAsPristine();

    this.fourthFormGroup.patchValue({
      phone: '',
      termsApproved: '',
      password: '',
      confirmPassword: ''
    });
    this.fourthFormGroup.markAsUntouched();
    this.fourthFormGroup.markAsPristine();

    this.form.patchValue({
      phoneOtp: ''
    });
    this.form.markAsUntouched();
    this.form.markAsPristine();

    this.editPhoneNo.patchValue({
      phone: ''
    });
    this.editPhoneNo.markAsUntouched();
    this.editPhoneNo.markAsPristine();

    this.contractFormGroup.patchValue({
      validInfoAgreement: '',
      toolsAssetsAgreement: '',
      signImgUrl: ''
    });
    this.contractFormGroup.markAsUntouched();
    this.contractFormGroup.markAsPristine();

    this.phoneForm.patchValue({
      phone: undefined
    });
    this.phoneForm.markAsUntouched();
    this.phoneForm.markAsPristine();
    this.regObjData.role = this.reg_steps.role;
    this.regObjData.sportType = [this.reg_steps.sports_type];
    this.regObjData.isPhoneVerified = false;
    this.regObjData.gender = this.reg_steps.userType;
    this.regObjData.deviceType = 'web';
    this.stepNo = this.stepNo + 1;
    this.filteredType = this.disableUserRoleArr.filter(item => item.role.includes(this.reg_steps.role));
    if (this.filteredType) {
      this.isPermissionsKeys(this.filteredType);
    }

    // educationAdmin is first requested in ngOnInit before the user picks a role; for scouter the API must include role=scouter.
    if (this.reg_steps?.role === 'scouter') {
      this.getEducationAdmin();
    }

    // If verifyId provided data, patch Step 2 form now
    if (this.verifiedResData) {
      const data: any = this.verifiedResData;

      // education admin ids
      if (data.eduAdminId) {
        this.secondFormGroup.patchValue({ educationAdminId: data.eduAdminId });

        // Always load sub-education admin options when education admin is selected
        // Even if subEduAdminId is not in verifiedResData (field should be enabled if visible)
        setTimeout(() => {
          const eduAdminValue = this.secondFormGroup.get('educationAdminId')?.value;
          if (eduAdminValue) {
            this.getSubEducationAdmin({ value: eduAdminValue });

            // Check if "All" option should be shown
            const shouldShowAllOption = data.isAllSubEducationAdminSelected === true &&
              this.reg_steps.role === 'sela_reg_co' &&
              this.reg_steps.sports_type === 'football';

            // If subEduAdminId exists in verifiedResData and "All" option is not needed, patch it after options are loaded
            if (data.subEduAdminId && !shouldShowAllOption) {
              setTimeout(() => {
                this.secondFormGroup.patchValue({ subEducationAdminId: data.subEduAdminId });
                this.updateSubEducationAdminState();
              }, 300);
            } else if (!shouldShowAllOption) {
              // If no subEduAdminId in verifiedResData but field is visible, ensure it's enabled
              setTimeout(() => {
                const subEduAdminControl = this.secondFormGroup.get('subEducationAdminId');
                if (subEduAdminControl && this.shouldShowSubEducationAdmin()) {
                  // Only enable if field is visible and not disabled by verifiedResData
                  if (!this.isSubEducationAdminDisabled()) {
                    subEduAdminControl.enable();
                  }
                }
              }, 400);
            }
            // If shouldShowAllOption is true, ensure "All" is patched after options are loaded
            if (shouldShowAllOption) {
              // getSubEducationAdmin is already called above, but ensure "All" is patched after it loads
              // Use longer delay to ensure options are fully loaded
              setTimeout(() => {
                // Check again if conditions are still met
                const stillShouldShow = this.verifiedResData &&
                  this.verifiedResData.isAllSubEducationAdminSelected === true &&
                  this.reg_steps.role === 'sela_reg_co' &&
                  this.reg_steps.sports_type === 'football';

                if (stillShouldShow) {
                  const currentValue = this.secondFormGroup.get('subEducationAdminId')?.value;
                  if (currentValue !== 'ALL') {
                    this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });
                    this.updateSubEducationAdminState();
                  }
                  // Disable the field after patching "All"
                  const subEduAdminControl = this.secondFormGroup.get('subEducationAdminId');
                  if (subEduAdminControl && currentValue === 'ALL') {
                    subEduAdminControl.disable();
                    this.updateSubEducationAdminState();
                  }

                  // Additional verification with multiple checks
                  setTimeout(() => {
                    const currentValue2 = this.secondFormGroup.get('subEducationAdminId')?.value;
                    if (currentValue2 !== 'ALL') {
                      this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });
                      this.updateSubEducationAdminState();
                    }
                    // Disable the field after patching "All"
                    const subEduAdminControl2 = this.secondFormGroup.get('subEducationAdminId');
                    if (subEduAdminControl2 && currentValue2 === 'ALL') {
                      subEduAdminControl2.disable();
                      this.updateSubEducationAdminState();
                    }

                    // Final check
                    setTimeout(() => {
                      const currentValue3 = this.secondFormGroup.get('subEducationAdminId')?.value;
                      if (currentValue3 !== 'ALL') {
                        this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });
                        this.updateSubEducationAdminState();
                      }
                      // Disable the field after patching "All"
                      const subEduAdminControl3 = this.secondFormGroup.get('subEducationAdminId');
                      if (subEduAdminControl3 && currentValue3 === 'ALL') {
                        subEduAdminControl3.disable();
                        this.updateSubEducationAdminState();
                      }
                    }, 200);
                  }, 300);
                }
              }, 800);
            }
          }
        }, 200);
      } else {
        // sub edu admin handling: load list then patch (when edu admin is already selected)
        // Check if "All" option should be shown
        const shouldShowAllOption = data.isAllSubEducationAdminSelected === true &&
          this.reg_steps.role === 'sela_reg_co' &&
          this.reg_steps.sports_type === 'football';

        if (data.subEduAdminId && !shouldShowAllOption) {
          // ensure we have subEduArray loaded based on selected edu admin
          if (this.secondFormGroup.get('educationAdminId')?.value) {
            this.getSubEducationAdmin({ value: this.secondFormGroup.get('educationAdminId')?.value });
          }
          // Use setTimeout to ensure subEduArray is loaded before patching
          setTimeout(() => {
            this.secondFormGroup.patchValue({ subEducationAdminId: data.subEduAdminId });
            this.updateSubEducationAdminState();
          }, 300);
        } else if (shouldShowAllOption) {
          // Load sub education admin options so "All" can be added
          const eduAdminValue = this.secondFormGroup.get('educationAdminId')?.value || data.eduAdminId;
          if (eduAdminValue) {
            this.getSubEducationAdmin({ value: eduAdminValue });

            // Ensure "All" is patched after options are loaded
            setTimeout(() => {
              // Check again if conditions are still met
              const stillShouldShow = this.verifiedResData &&
                this.verifiedResData.isAllSubEducationAdminSelected === true &&
                this.reg_steps.role === 'sela_reg_co' &&
                this.reg_steps.sports_type === 'football';

              if (stillShouldShow) {
                const currentValue = this.secondFormGroup.get('subEducationAdminId')?.value;
                if (currentValue !== 'ALL') {
                  this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });
                  this.updateSubEducationAdminState();
                }
                // Disable the field after patching "All"
                const subEduAdminControl = this.secondFormGroup.get('subEducationAdminId');
                if (subEduAdminControl && currentValue === 'ALL') {
                  subEduAdminControl.disable();
                  this.updateSubEducationAdminState();
                }

                // Additional verification with multiple checks
                setTimeout(() => {
                  const currentValue2 = this.secondFormGroup.get('subEducationAdminId')?.value;
                  if (currentValue2 !== 'ALL') {
                    this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });
                    this.updateSubEducationAdminState();
                  }
                  // Disable the field after patching "All"
                  const subEduAdminControl2 = this.secondFormGroup.get('subEducationAdminId');
                  if (subEduAdminControl2 && currentValue2 === 'ALL') {
                    subEduAdminControl2.disable();
                    this.updateSubEducationAdminState();
                  }

                  // Final check
                  setTimeout(() => {
                    const currentValue3 = this.secondFormGroup.get('subEducationAdminId')?.value;
                    if (currentValue3 !== 'ALL') {
                      this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });
                      this.updateSubEducationAdminState();
                    }
                    // Disable the field after patching "All"
                    const subEduAdminControl3 = this.secondFormGroup.get('subEducationAdminId');
                    if (subEduAdminControl3 && currentValue3 === 'ALL') {
                      subEduAdminControl3.disable();
                      this.updateSubEducationAdminState();
                    }
                  }, 200);
                }, 300);
              }
            }, 800);
          }
        }
      }

      // basic names and contact if provided
      this.secondFormGroup.patchValue({
        firstName: data.firstName || '',
        middleName: data.middleName || '',
        lastName: data.lastName || '',
        firstNameArabic: data.firstNameArabic || '',
        middleNameArabic: data.middleNameArabic || '',
        lastNameArabic: data.lastNameArabic || '',
        phone: data.phone || this.secondFormGroup.get('phone')?.value,
        email: data.email || this.secondFormGroup.get('email')?.value
      });

      // Patch educationLevel if available from API. FC/RTC/RC use verifyId educationLevel length; FTC uses lists API educationLevel length only (not verifyId).
      const isFtcTaekwondoAthletic = (this.reg_steps.role === 'technical_co' || this.reg_steps.role === 'sela_co') &&
        (this.reg_steps.sports_type === 'taekwondo' || this.reg_steps.sports_type === 'athletic');
      if (data.educationLevel && !isFtcTaekwondoAthletic) {
        // Taekwondo/athletic FC, RTC, RC only: when verifyid returns educationLevel array length > 0, show "All age group" and patch that value
        const useAllAgeGroup = this.shouldShowAllAgeGroupOption();
        let educationLevelValue: any;
        if (useAllAgeGroup && Array.isArray(data.educationLevel) && data.educationLevel.length > 0) {
          educationLevelValue = this.ALL_AGE_GROUP;
          // Ensure "All age group" is the only option
          this.ageGroupArray = [this.getAllAgeGroupOption()];
        } else {
          // Handle both array and single value formats (regular process)
          educationLevelValue = data.educationLevel;
          if (Array.isArray(educationLevelValue) && educationLevelValue.length > 0) {
            educationLevelValue = educationLevelValue[0];
          }
        }
        // Ensure ageGroupArray is loaded before patching
        if (this.ageGroupArray && this.ageGroupArray.length > 0) {
          this.secondFormGroup.patchValue({ educationLevel: educationLevelValue });
          // Disable the field after patching
          setTimeout(() => {
            this.secondFormGroup.get('educationLevel')?.disable();
          }, 100);
        } else {
          // If ageGroupArray is not loaded yet, wait for it
          setTimeout(() => {
            if (this.ageGroupArray && this.ageGroupArray.length > 0) {
              this.secondFormGroup.patchValue({ educationLevel: educationLevelValue });
              this.secondFormGroup.get('educationLevel')?.disable();
            }
          }, 500);
        }
      }
      // ID type handling: Saudi vs Iqama
      if (data.idType === 'Saudi' || this.selectedIdType == 'id') {
        this.selectedChoiceValue = 'id';
        this.secondFormGroup.get('saudiId')?.enable();
        this.secondFormGroup.get('iqamaId')?.disable();
        this.secondFormGroup.get('iqamaNationality')?.disable();
        this.secondFormGroup.get('iqamaNationality')?.removeValidators(Validators.required);
        this.secondFormGroup.get('iqamaNationality')?.updateValueAndValidity();
        this.secondFormGroup.patchValue({ saudiId: data.id || this.idNumber, iqamaId: '' });
      } else {
        this.selectedChoiceValue = 'iqamaId';
        this.secondFormGroup.get('saudiId')?.disable();
        this.secondFormGroup.get('iqamaId')?.enable();
        this.secondFormGroup.get('iqamaNationality')?.enable();
        this.secondFormGroup.get('iqamaNationality')?.setValidators([Validators.required]);
        this.secondFormGroup.get('iqamaNationality')?.updateValueAndValidity();
        this.secondFormGroup.patchValue({ iqamaId: data.id || this.idNumber });
        // Disable radio and number input by maintaining validators state but disabling controls
        this.secondFormGroup.get('iqamaId')?.disable();
      }

      // Check if school type and school name fields are visible
      const isSchoolFieldsVisible = !(this.reg_steps.role == 'referee' ||
        this.reg_steps.role == 'sela_media_co' ||
        this.reg_steps.role == 'sela_reg_tech_co' ||
        this.reg_steps.role == 'sela_reg_co' ||
        this.reg_steps.role == 'scouter');

      if (isSchoolFieldsVisible) {
        // Patch schoolType if available (always patch immediately and ensure it persists)
        if (data.schoolType) {
          // Mark that school type was patched from verifiedResData (for field_co role)
          // Only set flag if field is currently empty (not manually selected)
          if (this.reg_steps.role == 'play_ground_co') {
            const currentSchoolTypeValue = this.secondFormGroup.get('schoolTypeId')?.value;
            if (!currentSchoolTypeValue || currentSchoolTypeValue === '') {
              this.schoolTypePatchedFromVerifiedData = true;
            }
          }

          this.secondFormGroup.patchValue({ schoolTypeId: data.schoolType });
          // Update field state after patching (to disable if play_ground_co role)
          if (this.reg_steps.role == 'play_ground_co') {
            this.updateSchoolTypeFieldState();
          }
          // Also patch again after a small delay to ensure it persists
          setTimeout(() => {
            if (!this.secondFormGroup.get('schoolTypeId')?.value) {
              this.secondFormGroup.patchValue({ schoolTypeId: data.schoolType });
            }
            // Update field state again after delayed patch
            if (this.reg_steps.role == 'play_ground_co') {
              this.updateSchoolTypeFieldState();
            }
          }, 100);
        }

        // Load schools and patch schoolId - do this after a delay to ensure edu admin is set
        let schoolIdValue = data.schoolId || data.school_id;
        // Handle case where schoolId might be an object with _id property
        if (schoolIdValue && typeof schoolIdValue === 'object' && schoolIdValue._id) {
          schoolIdValue = schoolIdValue._id;
        }

        // Mark that school name was patched from verifiedResData (for field_co role)
        if (schoolIdValue && this.reg_steps.role == 'play_ground_co') {
          this.schoolNamePatchedFromVerifiedData = true;
        }

        if (schoolIdValue || data.schoolType) {
          // Use setTimeout to ensure education admin is patched first
          setTimeout(() => {
            this.loadAndPatchSchoolData(data, schoolIdValue);
          }, 500);
        }
      }
    }
    this.myStepper.next();
  }

  // Helper method to retry schoolId patching
  retrySchoolIdPatching(schoolIdValue: any, maxRetries: number) {
    let retryCount = 0;
    const retryInterval = 400;

    const attemptPatch = () => {
      if (retryCount < maxRetries) {
        // Check if school exists in array
        const schoolExists = this.schoolArray && this.schoolArray.some(s => s._id === schoolIdValue);

        // Always patch the value
        this.secondFormGroup.patchValue({ schoolId: schoolIdValue });

        retryCount++;
        setTimeout(() => {
          const currentValue = this.secondFormGroup.get('schoolId')?.value;
          // Continue retrying if value is not set OR if school is not in array
          if (currentValue !== schoolIdValue || !schoolExists) {
            attemptPatch();
          }
        }, retryInterval);
      } else {
        // After max retries, ensure value is at least patched
        this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
      }
    };

    attemptPatch();
  }

  // Helper method to load and patch school data
  loadAndPatchSchoolData(data: any, schoolIdValue: any, retryCount: number = 0) {
    const maxRetries = 10;
    // Ensure schoolIdValue is a string (extract _id if it's an object)
    if (schoolIdValue) {
      schoolIdValue = schoolIdValue;
    }

    // Build API request object to load schools
    const schoolLoadObj: any = {};

    // Use education admin or sub education admin (from form first, then data)
    const eduAdminId = this.secondFormGroup.get('educationAdminId')?.value || data.eduAdminId;
    const subEduAdminId = this.secondFormGroup.get('subEducationAdminId')?.value || data.subEduAdminId;

    if (!eduAdminId && !subEduAdminId && retryCount < maxRetries) {
      // No education admin available yet, retry after a delay
      setTimeout(() => {
        this.loadAndPatchSchoolData(data, schoolIdValue, retryCount + 1);
      }, 500);
      return;
    }

    // If we still don't have education admin after retries, still try to patch schoolId and schoolType if available
    if (!eduAdminId && !subEduAdminId) {
      if (schoolIdValue) {
        this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
        this.retrySchoolIdPatching(schoolIdValue, 5);
      }
      if (data.schoolType) {
        this.secondFormGroup.patchValue({ schoolTypeId: data.schoolType });
      }
      return;
    }

    if (subEduAdminId) {
      schoolLoadObj.subEduAdminId = subEduAdminId;
    } else if (eduAdminId) {
      schoolLoadObj.eduAdminId = eduAdminId;
    }

    if (data.schoolType) {
      schoolLoadObj.schoolType = data.schoolType;
    }

    schoolLoadObj.isSchool = true;
    this.reg_steps.role == 'play_ground_co' ? '' : schoolLoadObj.gender = this.regObjData.gender == 'boy' ? 'boys' : 'girls';
    schoolLoadObj.sportType = this.reg_steps.sports_type;

    // If we have a schoolId, first try to fetch it directly (bypass pagination)
    if (schoolIdValue && schoolIdValue !== '' && schoolIdValue !== null && schoolIdValue !== undefined) {
      const fetchSchoolObj: any = {
        schoolId: String(schoolIdValue),
        isSchool: true
      };
      const fieldIdFromVerifiedData = this.getFieldIdFromVerifiedData();
      if (this.reg_steps.role == 'play_ground_co' && fieldIdFromVerifiedData) {
        fetchSchoolObj.fieldId = fieldIdFromVerifiedData;
      }
      // console.log('school',1)
      if (subEduAdminId) {
        fetchSchoolObj.subEduAdminId = subEduAdminId;
      } else if (eduAdminId) {
        fetchSchoolObj.eduAdminId = eduAdminId;
      }
      if (data.schoolType) {
        fetchSchoolObj.schoolType = data.schoolType;
      }
      fetchSchoolObj.gender = this.regObjData.gender == 'boy' ? 'boys' : 'girls';
      fetchSchoolObj.sportType = this.reg_steps.sports_type;

      // First, fetch the specific school directly
      this.attachScouterRoleToEduAdminParams(fetchSchoolObj);
      this.api.getData(this.api.apiUrl.getEduAdmin, fetchSchoolObj).subscribe({
        next: (fetchRes: any) => {
          let fetchedSchool: any = null;
          if (fetchRes?.data?.data && Array.isArray(fetchRes.data.data) && fetchRes.data.data.length > 0) {
            fetchedSchool = fetchRes.data.data[0];
          } else if (Array.isArray(fetchRes?.data) && fetchRes.data.length > 0) {
            fetchedSchool = fetchRes.data[0];
          }

          if (fetchedSchool && fetchedSchool._id === schoolIdValue) {
            // Initialize arrays if empty and add the fetched school
            if (!this.schoolArray || this.schoolArray.length === 0) {
              this.schoolArray = [fetchedSchool];
              this.schoolArrayAll = [fetchedSchool];
            } else {
              // Check if school already exists
              const alreadyExists = this.schoolArray.some((s: any) => s._id === fetchedSchool._id);
              if (!alreadyExists) {
                // Add at the beginning for visibility
                this.schoolArray = [fetchedSchool, ...this.schoolArray];
                this.schoolArrayAll = [fetchedSchool, ...this.schoolArrayAll];
              }
            }

            // Patch the schoolId now that it's definitely in the array
            setTimeout(() => {
              this.secondFormGroup.patchValue({ schoolId: schoolIdValue });

              // Update field state after patching (to disable if play_ground_co role)
              if (this.reg_steps.role == 'play_ground_co') {
                this.updateSchoolNameFieldState();
              }

              // Verify and re-patch multiple times
              setTimeout(() => {
                const currentValue = this.secondFormGroup.get('schoolId')?.value;
                if (currentValue !== schoolIdValue) {
                  this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
                }
                // Another check
                setTimeout(() => {
                  const currentValue2 = this.secondFormGroup.get('schoolId')?.value;
                  if (currentValue2 !== schoolIdValue) {
                    this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
                  }
                  // Update field state again after final patching
                  if (this.reg_steps.role == 'play_ground_co') {
                    this.updateSchoolNameFieldState();
                  }
                }, 200);
              }, 200);
            }, 100);
          }
        },
        error: () => {
          // If direct fetch fails, continue with regular loading
        }
      });
    }

    // Also load the first page of schools (for dropdown options) with pageSize 100+
    schoolLoadObj.pageNo = 0;
    schoolLoadObj.pageSize = 100;
    if (this.reg_steps.role == 'play_ground_co') {
      schoolLoadObj.fieldId = this.verifiedResData.fieldId;
    }
    // console.log('school',2)
    setTimeout(() => {
      this.attachScouterRoleToEduAdminParams(schoolLoadObj);
      this.api.getData(this.api.apiUrl.getEduAdmin, schoolLoadObj).subscribe({
        next: (res: any) => {
          // console.log('[school-load] response received', {
          //   hasDataData: Array.isArray(res?.data?.data),
          //   lengthDataData: res?.data?.data?.length,
          //   hasData: Array.isArray(res?.data),
          //   lengthData: res?.data?.length,
          //   schoolIdValue
          // });
          if (res && res.data) {
            // Handle different response structures
            let schoolsData: any[] | null = null;
            if (res.data.data && Array.isArray(res.data.data)) {
              schoolsData = res.data.data;
              this.totalCount = res.data.count || 0;
            } else if (Array.isArray(res.data)) {
              schoolsData = res.data;
            }

            if (schoolsData && Array.isArray(schoolsData) && schoolsData.length > 0) {
              // console.log('[school-load] merging schools', {
              //   incoming: schoolsData.map((s: any) => s?._id),
              //   before: this.schoolArray?.map((s: any) => s?._id)
              // });
              // Merge with existing schools (from direct fetch above)
              schoolsData.forEach((school: any) => {
                const exists = this.schoolArray.some((s: any) => s._id === school._id);
                if (!exists) {
                  this.schoolArray.push(school);
                  this.schoolArrayAll.push(school);
                }
              });

              // If schoolArray was empty, set it directly
              if (!this.schoolArray || this.schoolArray.length === 0) {
                // console.log('[school-load] setting school array directly', {
                //   schoolsData: schoolsData.map((s: any) => s?._id)
                // });
                this.schoolArray = schoolsData;
                this.schoolArrayAll = schoolsData;
              }

              // Ensure schoolType is still set
              if (data.schoolType) {
                this.secondFormGroup.patchValue({ schoolTypeId: data.schoolType });
                // Update field state after patching (to disable if play_ground_co role)
                if (this.reg_steps.role == 'play_ground_co') {
                  this.updateSchoolTypeFieldState();
                }
              }

              // Patch schoolId if available (now that school should be in array)
              if (schoolIdValue) {
                // Always patch the value (mat-select might handle it even if not in visible options)
                this.secondFormGroup.patchValue({ schoolId: schoolIdValue });

                // Update field state after patching (to disable if play_ground_co role)
                if (this.reg_steps.role == 'play_ground_co') {
                  this.updateSchoolNameFieldState();
                }

                // Check if school exists in array
                const foundSchool = this.schoolArray.find(school => school._id === schoolIdValue);
                if (foundSchool) {
                  // console.log('[school-load] found school after list fetch', foundSchool);
                  // School found - verify and re-patch to ensure it persists
                  setTimeout(() => {
                    if (this.secondFormGroup.get('schoolId')?.value !== schoolIdValue) {
                      this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
                    }
                    setTimeout(() => {
                      if (this.secondFormGroup.get('schoolId')?.value !== schoolIdValue) {
                        this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
                      }
                      // Update field state again after final patching
                      if (this.reg_steps.role == 'play_ground_co') {
                        this.updateSchoolNameFieldState();
                      }
                    }, 200);
                  }, 300);
                } else {
                  // School not found in paginated results - it should have been fetched directly above
                  // Use retry logic to keep trying
                  this.retrySchoolIdPatching(schoolIdValue, 8);
                }
                // Additional retry to ensure patch sticks for playground coordinators
                if (this.reg_steps.role == 'play_ground_co') {
                  setTimeout(() => {
                    this.retrySchoolIdPatching(schoolIdValue, 3);
                  }, 600);
                }
              }
            } else if (schoolIdValue) {
              // If schools couldn't be loaded but we have a schoolId, still patch it with retries
              this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
              this.retrySchoolIdPatching(schoolIdValue, 5);
              // Ensure schoolType is still set
              if (data.schoolType) {
                this.secondFormGroup.patchValue({ schoolTypeId: data.schoolType });
              }
            }
          } else if (schoolIdValue || data.schoolType) {
            // No response but we have schoolId or schoolType, patch them anyway
            if (schoolIdValue) {
              this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
              this.retrySchoolIdPatching(schoolIdValue, 5);
            }
            if (data.schoolType) {
              this.secondFormGroup.patchValue({ schoolTypeId: data.schoolType });
            }
          }
        },
        error: () => {
          // On error, still try to patch schoolId and schoolType if available
          if (schoolIdValue) {
            this.secondFormGroup.patchValue({ schoolId: schoolIdValue });
            this.retrySchoolIdPatching(schoolIdValue, 5);
          }
          if (data.schoolType) {
            this.secondFormGroup.patchValue({ schoolTypeId: data.schoolType });
          }
        }
      });
    }, 250);
  }
  // isPermissionsKeys(permissionKeysType) {
  //   this.permissionKeyList = permissionKeysType[0].isRegEligibleKeys;

  //   // Map of permission key → form control name
  //   const fieldMap = {
  //     isSubEduAdmin: ['subEducationAdminId'],
  //     isOffice: ['officeId', 'schoolTypeId', 'schoolId']
  //     // Add more if needed: isSchool: ['schoolId', 'anotherControl']
  //   };

  //   Object.entries(fieldMap).forEach(([permissionKey, controlNames]) => {
  //     const isAllowed = !!this.permissionKeyList[permissionKey];

  //     controlNames.forEach(name => {
  //       const control = this.secondFormGroup.get(name);
  //       if (!control) {
  //         return;
  //       }
  //       control[isAllowed ? 'enable' : 'disable']();
  //       control.setValidators(isAllowed ? [Validators.required] : []);
  //       control.updateValueAndValidity();
  //     });
  //   });


  // }

  isPermissionsKeys(permissionKeysType) {
    this.permissionKeyList = permissionKeysType[0].isRegEligibleKeys;
    const fieldMap = {
      isSubEduAdmin: ['subEducationAdminId'],
      isOffice: ['officeId']
    };
    const role = permissionKeysType[0].role;
    const sport = this.reg_steps?.sports_type || this.sportType;
    const isAthleticOrTaekwondo = sport === 'athletic' || sport === 'taekwondo';
    const excludedRoles = this.api.excludedRoles;
    // Roles for which subEducationAdminId should be optional
    const optionalSubEduAdminRoles = ['team_manager', 'play_ground_co', 'sela_co', 'sela_reg_co'];
    Object.entries(fieldMap).forEach(([permissionKey, controlNames]) => {
      const isAllowed = !!this.permissionKeyList[permissionKey];
      controlNames.forEach(name => {
        const control = this.secondFormGroup.get(name);
        if (!control) return;
        // Always disable if permission key is false
        if (!isAllowed) {
          control.disable();
          control.clearValidators();
          control.updateValueAndValidity();
          return;
        }
        // If permission is true, enable the control
        control.enable();
        // Special case: skip required validator for excluded roles
        if (excludedRoles.includes(role) && (name === 'schoolTypeId' || name === 'schoolId')) {
          control.clearValidators();
        }
        // Validation rules for sub education admin
        else if (name === 'subEducationAdminId') {
          // For athletic / taekwondo registrations, sub-education admin is
          // optional for all roles (FTC, referee, etc.)
          if (isAthleticOrTaekwondo) {
            control.clearValidators();
          }
          // For other sports, keep existing behaviour: optional only for
          // specific roles, required for the rest when permission is allowed.
          else if (optionalSubEduAdminRoles.includes(role)) {
            control.clearValidators();
          } else {
            control.setValidators([Validators.required]);
          }
        } else {
          control.setValidators([Validators.required]);
        }
        control.updateValueAndValidity();
      });
    });
  }

  changeRole() {
    this.myStepper.selectedIndex = 0;
    this.stepNo = 1;
  }

  selectedChoice(event: any) {
    this.saudiIdAlreadyExist = false;
    this.iqamaIdAlreadyExist = false;
    this.saudiIdNotRecognized = false;
    this.iqamaIdNotRecognized = false;
    if (event.target.value != 'id') {
      this.secondFormGroup.get('saudiId')?.removeValidators(Validators.required);
      this.secondFormGroup.get('iqamaId')?.setValidators([
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_TWO),
        Validators.maxLength(10),
        Validators.minLength(10),
      ]);
      this.secondFormGroup.get('iqamaNationality')?.setValidators([Validators.required]);
      this.secondFormGroup.get('saudiId')?.updateValueAndValidity();
      this.secondFormGroup.get('iqamaId')?.updateValueAndValidity();
      this.secondFormGroup.get('iqamaId')?.reset();
      this.secondFormGroup.get('iqamaNationality')?.reset();
      this.secondFormGroup.get('iqamaNationality')?.updateValueAndValidity();
    }
    if (event.target.value != 'iqamaId') {
      this.secondFormGroup.get('saudiId')?.setValidators([
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_ONE),
        Validators.maxLength(10),
        Validators.minLength(10),
      ]);
      this.secondFormGroup.get('saudiId')?.reset();
      this.secondFormGroup.get('saudiId')?.updateValueAndValidity();
      this.secondFormGroup.get('iqamaId')?.removeValidators(Validators.required);
      this.secondFormGroup.get('iqamaNationality')?.removeValidators(Validators.required);
      this.secondFormGroup.get('iqamaId')?.updateValueAndValidity();
      this.secondFormGroup.get('iqamaNationality')?.updateValueAndValidity();
    }

    this.selectedChoiceValue = event.target.value;
  }

  onClickDatepickerField() {
    jQuery('.customDatePkr .btn.btn-secondary').css('display', 'none');
    jQuery('.customDatePkr .btn.btn-primary').css('display', 'none');
  }

  getDate(event: any) {
    this.hijeriDOB = false;
    this.gorginaDOB = false;
    const dobControl = this.secondFormGroup.controls['dob'];
    if (event != null) {
      dobControl.patchValue(event);
    }
    setTimeout(() => {
      let btnType = '';
      btnType = jQuery('.btn.active').text();
      btnType = btnType.toString().trim();
      this.gorginaDOB =
        btnType == 'Gregorian' || btnType == 'ميلادي' ? true : false;
      this.hijeriDOB = btnType == 'Hijri' || btnType == 'هجري' ? true : false;
      this.selectedDateType = this.gorginaDOB ? DateType.Gregorian : DateType.Hijri;

      if (this.gorginaDOB) {
        // Keep maxGreg at 2008 for registration (already set in getMinDate)
        // Don't override with current year
      }

      if (event != null) {
        if (this.hijeriDOB == true) {
          this.convertedDOB = this.dateFormatterService.ToGregorian(event);
        }
        if (this.gorginaDOB == true) {
          this.convertedDOB = event;
        }
      } else if (dobControl.value) {
        dobControl.patchValue(dobControl.value);
      }
    }, 1000);
  }

  nationalities() {
    let tempArr: any = [];
    this.api
      .getDataFromFile('../../../assets/json-files/CountriesName.json')
      .subscribe((data: any): void => {
        Object.keys(data).forEach((key) => {
          tempArr.push(data[key]);
        });
        this.nationalitiesArray = tempArr;
        this.nationalitiesArrayAll = tempArr
      });
  }


  // this is for digit number length id -----
  digitNumber() {
    this.idInput$
      .pipe(
        debounceTime(400),
        distinctUntilChanged((prev, curr) => prev.value === curr.value)
      )
      .subscribe(data => {
        this.checkIdAlreadyExistence(data.value, data.type);
      });
  }

  onIdInput(type: string) {
    const idValue: any = this.secondFormGroup.get(type === 'saudi' ? 'saudiId' : 'iqamaId')?.value;
    if (idValue.length <= 10) {
      this.idInput$.next({ type, value: idValue });
    }
  }

  onIbanPaste(event: ClipboardEvent | any) {
    try {
      if (event && event.clipboardData) {
        event.preventDefault();
        const pasted = event.clipboardData.getData('text') || '';
        // Remove spaces, optional leading 'SA' (case-insensitive), then keep digits only and limit to 22 chars
        let cleaned = pasted.replace(/\s+/g, '');
        if (/^SA/i.test(cleaned)) cleaned = cleaned.slice(2);
        cleaned = cleaned.replace(/\D+/g, '').slice(0, 22);
        this.thirdFormGroup.get('ibanNo')?.setValue(cleaned);
        const inputEl = event.target as HTMLInputElement;
        if (inputEl) {
          inputEl.value = cleaned;
        }
        if (typeof this.verifyBankIDNumber === 'function') {
          setTimeout(() => this.verifyBankIDNumber(), 0);
        }
      }
    } catch (e) {
      // silent fail — do not change other flows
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
        this.thirdFormGroup.get('ibanNo')?.setValue(cleaned);
      } else {
        // keep the form control in sync even if value unchanged
        this.thirdFormGroup.get('ibanNo')?.setValue(cleaned);
      }
      if (typeof this.verifyBankIDNumber === 'function') {
        this.verifyBankIDNumber();
      }
    } catch (e) {
      // keep silent to avoid breaking UI
    }
  }

  checkIdAlreadyExistence(idValue: string, type: string) {
    this.saudiIdAlreadyExist = false;
    this.iqamaIdAlreadyExist = false;
    this.saudiIdNotRecognized = false;
    this.iqamaIdNotRecognized = false;

    if (idValue.length !== 10) return;

    if (type == 'saudi' && this.secondFormGroup.controls['saudiId'].hasError('pattern')) return;
    if (type == 'iqama' && this.secondFormGroup.controls['iqamaId'].hasError('pattern')) return;

    let obj: any = {
      idNumber: idValue,
      role: this.reg_steps.role,
      gender: this.reg_steps.userType
    };

    const subEducationAdminIdValue = this.secondFormGroup.get('subEducationAdminId')?.value;
    if (subEducationAdminIdValue && subEducationAdminIdValue !== 'ALL') {
      obj.subEduAdminId = subEducationAdminIdValue;
    }
    obj.sportType = this.reg_steps.sports_type;

    this.api.getData(this.api.apiUrl.verifyID, obj).subscribe({
      next: () => {
        if (type === 'saudi') {
          this.saudiIdAlreadyExist = false;
        } else {
          this.iqamaIdAlreadyExist = false;
        }
      },
      error: (err) => {
        if (err.error.message.en == 'The ID is already registered' || err.error.message.en == 'The Iqama ID is already registered') {
          if (type === 'saudi') {
            this.saudiIdAlreadyExist = true;
          } else {
            this.iqamaIdAlreadyExist = true;
          }
        } else {
          if (type === 'saudi') {
            this.saudiIdNotRecognized = true;
          } else {
            this.iqamaIdNotRecognized = true;
          }
        }
      }
    });
  }

  // checkIdAlreadyExistence(event, type) {
  //   this.saudiIdAlreadyExist = false;
  //   this.iqamaIdAlreadyExist = false;
  //   let idValue = event?.target.value;
  //   if (type == 'saudi' && this.secondFormGroup.controls['saudiId'].hasError('pattern')) {
  //     return
  //   }
  //   if (type == 'iqama' && this.secondFormGroup.controls['iqamaId'].hasError('pattern')) {
  //     return
  //   }

  //   if (idValue.length == 10) {
  //     let obj: any = {};
  //     obj.idNumber = idValue;
  //     obj.role = this.reg_steps.role;
  //     obj.gender = this.reg_steps.userType;
  //     this.secondFormGroup.get('subEducationAdminId')?.value ? obj.sudEduAdminId = this.secondFormGroup.get('subEducationAdminId')?.value : ''
  //     this.api
  //       .getData(this.api.apiUrl.verifyID, obj)
  //       .subscribe({
  //         next: (resp) => {
  //           if (type == 'saudi') {
  //             this.saudiIdAlreadyExist = false;
  //           } else {
  //             this.iqamaIdAlreadyExist = false;
  //           }
  //         },
  //         error: (error) => {
  //           if (type == 'saudi') {
  //             this.saudiIdAlreadyExist = true;
  //           } else {
  //             this.iqamaIdAlreadyExist = true;
  //           }
  //         },
  //       });
  //   }
  // }

  submitStep2() {
    //this.myStepper.next();
    if (this.api.isFormValid(this.secondFormGroup)) {
      if (this.saudiIdAlreadyExist || this.iqamaIdAlreadyExist || this.saudiIdNotRecognized || this.iqamaIdNotRecognized) {
        return;
      }

      let personalInformation: any = {};
      this.api.constants.footballOnlyMode && this.reg_steps.role == 'scouter' ? this.selectedChoiceValue = 'iqamaId' : '';
      personalInformation = this.secondFormGroup.value;

      // Conditionally exclude or set educationLevel for signup
      const educationLevelValue = this.secondFormGroup.get('educationLevel')?.value;
      const isEducationLevelVisible = this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co';
      const isTaekwondoAthleticAllAgeGroup = this.shouldShowAllAgeGroupOption();

      // Taekwondo/athletic only (shouldShowAllAgeGroupOption): FC, RTC, RC -> send educationLevel from verifyid so it displays on profile. Regular process (other sports) skips this branch.
      if ((this.reg_steps.role === 'play_ground_co' || this.reg_steps.role === 'sela_reg_tech_co' || this.reg_steps.role === 'sela_reg_co') && isTaekwondoAthleticAllAgeGroup) {
        personalInformation.educationLevel = this.verifiedResData?.educationLevel ?? [];
      } else if ((this.reg_steps.role === 'technical_co' || this.reg_steps.role === 'sela_co') &&
          educationLevelValue === this.ALL_AGE_GROUP && this.ftcAllGenderEducationLevelIds?.length) {
        // FTC (technical_co) / sela_co: taekwondo/athletic "All age group" -> send all gender education level IDs
        personalInformation.educationLevel = [...this.ftcAllGenderEducationLevelIds];
      } else if (!isEducationLevelVisible || !educationLevelValue || educationLevelValue === '') {
        delete personalInformation.educationLevel;
      } else {
        // Send educationLevel as an array containing the _id (regular process)
        personalInformation.educationLevel = [educationLevelValue];
      }

      // Manually include disabled ID values in personalInformation
      if (this.selectedChoiceValue == 'id') {
        // Include saudiId even if disabled
        personalInformation.saudiId = this.secondFormGroup.get('saudiId')?.value;
        // Remove iqamaId and iqamaNationality
        delete personalInformation.iqamaId;
        delete personalInformation.iqamaNationality;
      } else if (this.selectedChoiceValue == 'iqamaId') {
        // Include iqamaId even if disabled
        personalInformation.iqamaId = this.secondFormGroup.get('iqamaId')?.value;
        // Remove saudiId
        delete personalInformation.saudiId;

        // Handle iqamaNationality - only include if a nationality was selected
        const selectedNationalityCode = this.secondFormGroup.get('iqamaNationality')?.value;
        if (selectedNationalityCode) {
          let nationalityObj: any = this.nationalitiesArray.find((obj) => obj.code == selectedNationalityCode);
          if (nationalityObj) {
            personalInformation.iqamaNationality = [{
              code: nationalityObj.code,
              name: nationalityObj.name,
              name_ar: nationalityObj.name_ar
            }];
          }
        }
      }

      // Manually include disabled education admin values in personalInformation
      if (this.isEducationAdminDisabled()) {
        // Include educationAdminId even if disabled
        personalInformation.educationAdminId = this.secondFormGroup.get('educationAdminId')?.value;
      }
      // Only include subEducationAdminId when field is shown (hidden for taekwondo/athletic for listed roles)
      if (this.shouldShowSubEducationAdmin()) {
        if (this.isSubEducationAdminDisabled()) {
          // Include subEducationAdminId only if it has a value and it's not "ALL"
          const subEducationAdminIdValue = this.secondFormGroup.get('subEducationAdminId')?.value;
          if (subEducationAdminIdValue && subEducationAdminIdValue !== '' && subEducationAdminIdValue !== 'ALL') {
            personalInformation.subEducationAdminId = subEducationAdminIdValue;
          }
        } else {
          // Also check if not disabled but value is "ALL", don't send it
          const subEducationAdminIdValue = this.secondFormGroup.get('subEducationAdminId')?.value;
          if (subEducationAdminIdValue && subEducationAdminIdValue !== '' && subEducationAdminIdValue !== 'ALL') {
            personalInformation.subEducationAdminId = subEducationAdminIdValue;
          }
        }
      }

      // For field_co role, manually include schoolId even if disabled
      if (this.reg_steps.role == 'play_ground_co') {
        const schoolIdValue = this.secondFormGroup.get('schoolId')?.value;
        if (schoolIdValue) {
          personalInformation.schoolId = schoolIdValue;
        }
      }

      if (this.convertedDOB) {
        personalInformation.convertedDOB = this.convertedDOB;
      }
      this.api.constants.footballOnlyMode && this.reg_steps.role == 'scouter' ? personalInformation.idType = 'Iqama' : personalInformation.idType =
        this.selectedChoiceValue == 'id' ? 'Saudi' : 'Iqama';
      personalInformation.hijeriDOB = this.hijeriDOB;
      personalInformation.gorginaDOB = this.gorginaDOB;
      if (this.originalUrl != '') {
        personalInformation.profileImage = {
          original: this.originalUrl,
          thumbnail: this.thumbnailUrl,
        };
      }
      if (this.originalIdImgUrl != '') {
        personalInformation.idProofCopy = {
          original: this.originalIdImgUrl,
          thumbnail: this.thumbnailIdImgUrl,
        };
      }

      personalInformation.phone = this.secondFormGroup.controls['phone'].value;

      // Only include refereeOccupation when role is referee
      if (this.reg_steps.role === 'referee') {
        // map UI values to API codes: certified_referee -> 'A', coach_education -> 'B'
        const occ = personalInformation.refereeOccupation;
        if (occ === 'certified_referee') {
          personalInformation.refereeOccupation = true;
        } else if (occ === 'coach_education') {
          personalInformation.refereeOccupation = false;
        }
      } else {
        delete personalInformation.refereeOccupation;
      }

      // refereeOccupation remains inside personalInformation for referees

      // Verify Mobile no if exists or not, if not then move to next form
      let obj: any = {};
      let number = personalInformation.phone;
      let countryCode = number.dialCode;
      let phone = !this.isPhoneVerified
        ? ((number.e164Number.startsWith(countryCode)) ? number.e164Number.split(countryCode) : number.e164Number)
        : number.e164Number.split(countryCode);
      let phoneNo = phone[1].replace(/\s/g, '');
      obj.countryCode = countryCode;
      obj.phone = phoneNo;
      obj.flag = 'user';
      number.number = phoneNo;
      number.internationalNumber = phoneNo;
      number.nationalNumber = phoneNo;

      personalInformation.phoneObj = number;
      personalInformation.phone = phoneNo;
      personalInformation.countryCode = countryCode;
      this.regObjData.personalInformation = personalInformation;
      this.reg_steps.role != 'scouter' ? personalInformation.schoolType = this.secondFormGroup.get('schoolTypeId')?.value : ''
      this.reg_steps.role != 'scouter' ? delete this.secondFormGroup.value.schoolTypeId : '';

      // let obj: any = {};
      // let enteredPhoneNo = this.regObjData.personalInformation.phone;
      // let number = enteredPhoneNo;
      // let countryCode = number.dialCode;
      // let phone = number.internationalNumber.split(countryCode);
      // let phoneNo = phone[1].replace(/\s/g, "");
      // obj.countryCode = countryCode;
      // obj.phone = phoneNo;
      this.mobNo = countryCode + ' ' + phoneNo;
      obj.role = this.reg_steps.role;
      obj.gender = this.reg_steps.userType;
      const subEducationAdminIdValue = this.secondFormGroup.get('subEducationAdminId')?.value;
      if (subEducationAdminIdValue && subEducationAdminIdValue !== 'ALL') {
        obj.subEduAdminId = subEducationAdminIdValue;
      }
      this.api.postData(this.api.apiUrl.verifyPhone, obj).subscribe(
        (res: any) => {
          if (res.status === 200) {
            // this.stepNo = this.stepNo + 1;
            // if (this.reg_steps.role == 'scouter') {
            //   this.fourthFormGroup.controls['phone'].patchValue(
            //     this.regObjData.personalInformation.phoneObj
            //   );
            //   this.fourthFormGroup.controls['phone'].disable();
            // }
            let verifyObj: any = {};
            verifyObj.role = this.reg_steps.role;
            verifyObj.gender = this.reg_steps.userType;
            verifyObj.idNumber = this.secondFormGroup.get('saudiId')?.value ? this.secondFormGroup.get('saudiId')?.value : this.secondFormGroup.get('iqamaId')?.value;
            verifyObj.phone = obj.phone;
            this.secondFormGroup.get('subEducationAdminId')?.value ? verifyObj.subEduAdminId = this.secondFormGroup.get('subEducationAdminId')?.value : ''

            this.verifyPhoneAndId(verifyObj);
            // this.myStepper.next();

          }
        },
        (error) => { }
      );
    } else {
      this.api.toastr.error(
        this.translate.instant('REGISTER.ENTER_REQ_FIELDS')
      );
    }
  }

  verifyPhoneAndId(obj: any) {
    this.api.getData(this.api.apiUrl.verifyPhoneAndId, obj).subscribe(
      (res: any) => {
        if (res.status === 200) {
          this.stepNo = this.stepNo + 1;
          if (this.reg_steps.role == 'scouter') {
            this.fourthFormGroup.controls['phone'].patchValue(
              this.regObjData.personalInformation.phoneObj
            );
            this.fourthFormGroup.controls['phone'].disable();
          }
          (this.reg_steps.role == 'play_ground_co' || this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co') ? this.getAllFields() : '';
          this.myStepper.next();
        }
      },
      (error) => { }
    );
  }

  submitStep3() {
    if (this.api.isFormValid(this.thirdFormGroup)) {
      if (!this.isBankCodeValid) {
        return;
      }
      let bankDetails: any = {};
      bankDetails = this.thirdFormGroup.value;
      bankDetails.bankName = this.allBankList.find(
        (obj) => obj._id == this.thirdFormGroup.get('bankName')?.value
      );
      if (this.originalIBANUrl != '') {
        bankDetails.ibanCopy = {
          original: this.originalIBANUrl,
          thumbnail: this.thumbnailIBANUrl,
        };
      }
      if (this.originalLicUrl != '') {
        bankDetails.freelanceCopy = {
          original: this.originalLicUrl,
          thumbnail: this.thumbnailLicUrl,
        };
      }
      this.regObjData.bankDetails = bankDetails;
      this.fourthFormGroup.controls['phone'].patchValue(
        this.regObjData.personalInformation.phoneObj
      );
      this.fourthFormGroup.controls['phone'].disable();
      this.stepNo = this.stepNo + 1;
      this.myStepper.next();
    } else {
      this.api.toastr.error(
        this.translate.instant('REGISTER.ENTER_REQ_FIELDS')
      );
    }
  }

  submitFieldInformation() {
    // For field_co role, allow submission if fieldName has value even if form validation fails (due to disabled field)
    const isFieldCoWithFieldValue = this.reg_steps.role == 'play_ground_co' &&
      this.fieldInformation.get('fieldName')?.value;

    if (this.api.isFormValid(this.fieldInformation) || isFieldCoWithFieldValue) {
      if (
        this.reg_steps.role == 'play_ground_co' ||
        this.reg_steps.role == 'technical_co' ||
        this.reg_steps.role == 'sela_co'
      ) {
        let filedDetails: any = {};
        filedDetails = this.fieldInformation.value;

        // For field_co role, manually include fieldName even if disabled
        if (this.reg_steps.role == 'play_ground_co') {
          const fieldNameValue = this.fieldInformation.get('fieldName')?.value;
          if (fieldNameValue) {
            filedDetails.fieldName = fieldNameValue;
          }
        }

        this.regObjData.filedDetails = filedDetails;
        this.stepNo = this.stepNo + 1;
        this.myStepper.next();
      }
    }
  }

  submitStep4(template: any) {
    this.btnDisabled = true;
    !this.fourthFormGroup.controls['termsApproved'].value
      ? this.fourthFormGroup.controls['termsApproved'].setValue(null)
      : '';
    if (this.api.isFormValid(this.fourthFormGroup)) {
      this.regObjData.termsApproved =
        this.fourthFormGroup.controls['termsApproved'].value;
      this.regObjData.password =
        this.fourthFormGroup.controls['password'].value;
      this.sendMobileNoOtp(template);
    }
  }

  sendMobileNoOtp(template: any) {
    this.showOtpField = false;
    this.isPhoneVerified = false;
    let obj: any = {};
    let number =
      this.editPhone_no == false
        ? this.fourthFormGroup.controls['phone'].value
        : this.editPhoneNo.controls['phone'].value;
    let countryCode = number.dialCode;
    let phone = !this.isPhoneVerified
      ? ((number.internationalNumber.startsWith(countryCode)) ? number.internationalNumber.split(countryCode) : number.internationalNumber)
      : number.e164Number.split(countryCode);
    let phoneNo = (number.internationalNumber.startsWith(countryCode)) ? phone[1].replace(/\s/g, '') : number.internationalNumber;
    obj.countryCode = countryCode;
    obj.phone = phoneNo;
    obj.flag = 'signUp';
    this.api.loaderOn(true);
    this.api.putData(this.api.apiUrl.sendOTP, obj).subscribe(
      (res: any) => {
        template != '' ? this.api.showModal(template, 'dialog-centered', true) : '';
        template != '' ? jQuery('.fade').addClass('open-contractZoom') : '';
        this.form.controls['phoneOtp'].patchValue('');
        this.timeLeft = 0;
        this.isPhoneVerified = true;
        this.showOtpField = true;
        this.editPhone_no = false;
        this.startTimer();
        this.form.controls['phoneOtp'].setValidators([
          Validators.required,
          Validators.minLength(4),
          Validators.maxLength(4),
        ]);
        this.api.toastr.success(
          this.api.currentLanguage == 'en' ? res.message.en : res.message.ar
        );
      },
      (error) => {
        //this.api.toastr.error(this.api.currentLanguage == 'en' ? error.error.message.en : error.error.message.ar);
      }
    );
    this.form.controls['phoneOtp'].updateValueAndValidity();
  }

  startTimer() {
    this.timeLeft = 240;
    this.resendBtn = false;
    this.countDown = '';
    clearInterval(this.interval); // Clear any existing interval
    this.interval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.showOtpField = false;
        this.resendBtn = true;
        clearInterval(this.interval); // Stop the timer when time is up
        //this.timeLeft = 30;
      }
      let totalSeconds = this.timeLeft;
      let hours: any = Math.floor(totalSeconds / 3600);
      totalSeconds %= 3600;
      let minutes: any = Math.floor(totalSeconds / 60);
      let seconds: any = totalSeconds % 60;

      // If you want strings with leading zeroes:
      minutes = String(minutes).padStart(2, '0');
      hours = String(hours).padStart(2, '0');
      seconds = String(seconds).padStart(2, '0');
      this.countDown = minutes + ':' + seconds;
    }, 1000);
  }

  verifyMobileNoOtp(template: any, event?: Event) {
    // Prevent duplicate submissions
    if (this.isVerifyingOtp) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }

    // Prevent form submission if already verifying
    if (event) {
      event.preventDefault();
    }

    if (this.api.isFormValid(this.form)) {
      this.isVerifyingOtp = true;
      this.isPhoneVerified = false;

      // Clear any existing toasts before showing new one
      this.api.toastr.clear();

      let obj: any = {};
      let number = this.fourthFormGroup.controls['phone'].value;
      let countryCode = number.dialCode;
      let phone = !this.isPhoneVerified
        ? ((number.internationalNumber.startsWith(countryCode)) ? number.internationalNumber.split(countryCode) : number.internationalNumber)
        : number.e164Number.split(countryCode);
      let phoneNo = (number.internationalNumber.startsWith(countryCode)) ? phone[1].replace(/\s/g, '') : number.internationalNumber;
      obj.countryCode = countryCode;
      obj.phone = phoneNo;
      obj.flag = 'signUp';
      obj.otp = this.form.controls['phoneOtp'].value;
      // this.regObjData.personalInformation.phone = phoneNo;
      // this.regObjData.personalInformation.countryCode = countryCode;
      this.api.putData(this.api.apiUrl.verifyOTP, obj).subscribe(
        (res: any) => {
          this.isPhoneVerified = true;
          this.regObjData.isPhoneVerified = this.isPhoneVerified;
          this.api.hideModal();

          // After successful OTP verification, decide whether to show contract step or complete registration.
          if (this.reg_steps.role === 'scouter') {
            // Scouter never had a contract step – complete registration without extra popup.
            this.confirmSignature();
          } else if (this.showContractStep()) {
            this.myStepper.next();
          } else {
            this.confirmSignature();
          }
          // Clear toasts before showing success message
          this.api.toastr.clear();
          this.api.toastr.success(
            this.api.currentLanguage == 'en' ? res.message.en : res.message.ar
          );
          this.timeLeft = 0;
          this.isVerifyingOtp = false;
        },
        (error) => {
          this.isVerifyingOtp = false;
          // Clear previous toasts and show only one error message
          this.api.toastr.clear();
          const errorMsg = error?.error?.message;
          if (errorMsg) {
            const message = typeof errorMsg === 'object'
              ? (this.api.currentLanguage == 'en' ? errorMsg.en : errorMsg.ar)
              : errorMsg;
            // Use setTimeout to ensure clear completes before showing new toast
            setTimeout(() => {
              this.api.toastr.error(message || (this.api.currentLanguage == 'en' ? 'The verification code is invalid' : 'رمز التحقق غير صحيح'));
            }, 100);
          } else {
            setTimeout(() => {
              this.api.toastr.error(this.api.currentLanguage == 'en' ? 'The verification code is invalid' : 'رمز التحقق غير صحيح');
            }, 100);
          }
        }
      );
    } else {
      // Form is invalid, but ensure flag is reset
      this.isVerifyingOtp = false;
    }
  }

  editPhoneNoInOTP() {
    this.editPhone_no = true;
    this.showOtpField = false;
    this.editPhoneNo.controls['phone'].patchValue(
      this.secondFormGroup.controls['phone'].value
    );
  }

  editAndVerifyPhoneNo() {
    if (this.api.isFormValid(this.editPhoneNo)) {
      this.editPhone_no == true
        ? this.fourthFormGroup.controls['phone'].patchValue(
          this.editPhoneNo.controls['phone'].value
        )
        : '';
      this.editPhone_no == true
        ? this.secondFormGroup.controls['phone'].patchValue(
          this.editPhoneNo.controls['phone'].value
        )
        : '';
      let number = this.fourthFormGroup.controls['phone'].value;
      let countryCode = number.dialCode;
      let phone = !this.isPhoneVerified
        ? ((number.internationalNumber.startsWith(countryCode)) ? number.internationalNumber.split(countryCode) : number.internationalNumber)
        : number.e164Number.split(countryCode);
      let phoneNo = phone[1].replace(/\s/g, '');
      this.regObjData.personalInformation.phone = phoneNo;
      this.regObjData.personalInformation.countryCode = countryCode;
      this.mobNo = countryCode + ' ' + phoneNo;
      this.sendMobileNoOtp('');
    }
  }

  openModal(template: any) {
    this.api.showModal(template, 'dialog-centered', true);
    jQuery('.gray').removeClass('modal-xl');
    jQuery('.fade').addClass('open-contractZoom w-100');
  }
  openSignModal(template: any) {
    this.api.showModal(template, 'dialog-centered', true);
    jQuery('.fade').addClass('open-contractZoom ');

  }

  downloadContractPDF() {
    window.open(this.roleStatusMap[this.reg_steps.role].contractPdf, '_blank');
  }
  getResponse(event: any) {
    this.signBase64Img = event.base64Img;
    this.contractFormGroup.controls['signImgUrl'].patchValue(
      this.signBase64Img
    );
  }

  // contractFormSubmit(template: any) {
  //   this.api.showModal(template, 'dialog-centered', true);
  //       jQuery('.fade').addClass('open-contractZoom');
  //   !this.contractFormGroup.controls['validInfoAgreement'].value
  //     ? this.contractFormGroup.controls['validInfoAgreement'].setValue(null)
  //     : '';
  //   !this.contractFormGroup.controls['toolsAssetsAgreement'].value
  //     ? this.contractFormGroup.controls['toolsAssetsAgreement'].setValue(null)
  //     : '';
  //   if (this.api.isFormValid(this.contractFormGroup)) {
  //     let contractInformation: any = {};
  //     contractInformation.validInfoAgreement =
  //       this.contractFormGroup.controls['validInfoAgreement'].value;
  //     contractInformation.toolsAssetsAgreement =
  //       this.contractFormGroup.controls['toolsAssetsAgreement'].value;
  //     contractInformation.signImgUrl = this.signBase64Img;
  //     this.regObjData.contractInformation = contractInformation;
  //     this.api.hideModal();
  //     this.isConfirmBtnClicked = false;
  //     setTimeout(() => {
  //       this.api.showModal(template, 'dialog-centered', true);
  //       jQuery('.fade').addClass('open-contractZoom');
  //     }, 500);
  //   }
  // }
  contractFormSubmit(template: any) {
    // Reset checkbox values to `null` if unchecked
    if (!this.contractFormGroup.controls['validInfoAgreement'].value) {
      this.contractFormGroup.controls['validInfoAgreement'].setValue(null);
    }

    if (!this.contractFormGroup.controls['toolsAssetsAgreement'].value) {
      this.contractFormGroup.controls['toolsAssetsAgreement'].setValue(null);
    }

    // Check if form is valid
    if (this.api.isFormValid(this.contractFormGroup)) {
      // Save contract information
      let contractInformation: any = {
        validInfoAgreement: this.contractFormGroup.controls['validInfoAgreement'].value,
        toolsAssetsAgreement: this.contractFormGroup.controls['toolsAssetsAgreement'].value,
        signImgUrl: this.signBase64Img
      };

      this.regObjData.contractInformation = contractInformation;
      this.api.hideModal();
      this.isConfirmBtnClicked = false;

      // ✅ Show modal only when form is valid
      setTimeout(() => {
        this.api.showModal(template, 'dialog-centered', true);
        jQuery('.fade').addClass('open-contractZoom');
      }, 500);
    }
  }


  editSignature(template: any) {
    this.api.hideModal();
    setTimeout(() => {
      this.api.showModal(template, 'dialog-centered modal-xl', true);
      jQuery('.fade').addClass('open-contractZoom ');
    }, 500);
  }

  /**
   * signUp: do not send optional string fields when the user left them blank.
   */
  private omitEmptyPersonalInfoStringFields(personalInformation: any, keys: string[]): void {
    if (!personalInformation) {
      return;
    }
    for (const key of keys) {
      const raw = personalInformation[key];
      const s = raw == null ? '' : String(raw).trim();
      if (!s) {
        delete personalInformation[key];
      }
    }
  }

  confirmSignature(template?: any) {
    this.regObjData.isContractSigned = true;
    if (this.regObjData.personalInformation.schoolType == '') {
      delete this.regObjData.personalInformation.schoolType
    }
    // Don't delete schoolId for field_co role even if it's empty
    if (this.regObjData.personalInformation.schoolId == '' && this.reg_steps.role != 'play_ground_co') {
      delete this.regObjData.personalInformation.schoolId
    }
    // Don't send subEducationAdminId if field is hidden (taekwondo/athletic for listed roles) or "ALL" or empty
    if (!this.shouldShowSubEducationAdmin() ||
      this.regObjData.personalInformation.subEducationAdminId == '' ||
      this.regObjData.personalInformation.subEducationAdminId == null ||
      this.regObjData.personalInformation.subEducationAdminId == undefined ||
      this.regObjData.personalInformation.subEducationAdminId == 'ALL') {
      delete this.regObjData.personalInformation.subEducationAdminId
    }
    // Taekwondo/athletic only: FC, RTC, RC with "All age group" -> send educationLevel from verifyid. Regular process (other sports / normal dropdown selection) uses existing regObjData or falls through.
    if ((this.reg_steps.role === 'play_ground_co' || this.reg_steps.role === 'sela_reg_tech_co' || this.reg_steps.role === 'sela_reg_co') && this.shouldShowAllAgeGroupOption() && this.verifiedResData?.educationLevel?.length) {
      this.regObjData.personalInformation.educationLevel = this.verifiedResData.educationLevel;
    } else if ((this.reg_steps.role === 'technical_co' || this.reg_steps.role === 'sela_co') &&
        this.ftcAllGenderEducationLevelIds?.length &&
        (this.regObjData.personalInformation.educationLevel === this.ALL_AGE_GROUP ||
          this.secondFormGroup.get('educationLevel')?.value === this.ALL_AGE_GROUP)) {
      // FTC (technical_co) / sela_co: taekwondo/athletic "All age group" -> send all gender education level IDs (field may be disabled)
      this.regObjData.personalInformation.educationLevel = [...this.ftcAllGenderEducationLevelIds];
    } else if (!this.regObjData.personalInformation.educationLevel ||
      this.regObjData.personalInformation.educationLevel.length === 0 ||
      this.regObjData.personalInformation.educationLevel === '') {
      delete this.regObjData.personalInformation.educationLevel;
    }

    // For field_co role, ensure schoolId and filedDetails are included in POST API
    if (this.reg_steps.role == 'play_ground_co') {
      // Ensure schoolId is included even if it was missing
      const schoolIdValue = this.regObjData.personalInformation?.schoolId ||
        this.secondFormGroup.get('schoolId')?.value;
      if (schoolIdValue) {
        this.regObjData.personalInformation.schoolId = schoolIdValue;
      }

      // Ensure filedDetails is included even if field was disabled
      if (!this.regObjData.filedDetails) {
        this.regObjData.filedDetails = {};
      }
      const fieldNameValue = this.regObjData.filedDetails?.fieldName ||
        this.fieldInformation.get('fieldName')?.value;
      if (fieldNameValue) {
        this.regObjData.filedDetails.fieldName = fieldNameValue;
      }
    }

    // For sela_reg_co role, include isAllSubEducationAdminSelected if true
    if (this.reg_steps.role === 'sela_reg_co' &&
      this.verifiedResData &&
      this.verifiedResData.isAllSubEducationAdminSelected === true) {
      this.regObjData.isAllSubEducationAdminSelected = true;
    }

    // if (this.regObjData.personalInformation.officeId == '') {
    //   delete this.regObjData.personalInformation.officeId
    // }
    this.omitEmptyPersonalInfoStringFields(this.regObjData.personalInformation, ['email', 'club']);
    this.isConfirmBtnClicked = true;
    this.api.postData(this.api.apiUrl.signUp, this.regObjData).subscribe(
      (res: any) => {
        if (res.status === 200) {
          this.api.hideModal();
          this.api.toastr.success(
            this.api.currentLanguage == 'en' ? res.message.en : res.message.ar
          );
          this.isConfirmBtnClicked = false;
          this.goToLogin();

          // Only show the "Thank you / contract" popup when a template is explicitly provided
          if (template) {
            setTimeout(() => {
              this.api.showModal(template, 'dialog-centered', true);
              jQuery('.fade').addClass('open-contractZoom');
            }, 500);
          }
        }
      },
      (error) => { }
    );
  }

  goToLogin() {
    this.api.hideModal();
    this.api.navigate('/login');
  }

  openAttachment(type: 'id' | 'iban' | 'lic') {
    let url: string | undefined = '';
    if (type === 'id') {
      url = this.originalIdImgUrl || this.thumbnailIdImgUrl;
    } else if (type === 'iban') {
      url = this.originalIBANUrl || this.thumbnailIBANUrl;
    } else if (type === 'lic') {
      url = this.originalLicUrl || this.thumbnailLicUrl;
    }
    if (url) {
      window.open(url, '_blank');
    }
  }

  private detectFileType(
    mimeType?: string,
    fileName?: string,
    url?: string
  ): 'image' | 'pdf' | 'document' {
    const lowerMime = mimeType?.toLowerCase() || '';
    const lowerName = fileName?.toLowerCase() || '';
    const lowerUrl = url?.toLowerCase() || '';

    if (lowerMime.startsWith('image/')) {
      return 'image';
    }

    if (lowerMime === 'application/pdf' || lowerMime === 'application/x-pdf') {
      return 'pdf';
    }

    const isPdfMatch = [lowerName, lowerUrl].some((value) =>
      value.endsWith('.pdf') || value.includes('/pdf/')
    );
    if (isPdfMatch) {
      return 'pdf';
    }

    const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp', '.svg'];
    const isImageMatch = imageExtensions.some(
      (ext) => lowerName.endsWith(ext) || lowerUrl.endsWith(ext)
    );
    if (isImageMatch) {
      return 'image';
    }

    return 'document';
  }

  uploadImg(file: any, imgType: any) {
    // if (imgType == 'profileImg') {
    //   this.thumbnailUrl = '';
    // }
    // if (imgType == 'idNoImg'  ) {
    //   this.thumbnailIdImgUrl = '';
    // }
    // if (imgType == 'ibanCopy') {
    //   this.thumbnailIBANUrl = '';
    // }
    // if (imgType == 'licCopy') {
    //   this.thumbnailLicUrl = '';
    // }
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0) return;

    const mimeType = files[0].type;
    const fileName = files[0].name;
    // if (mimeType.match(/image\/*/) == null) {
    //   this.imgError = true;
    //   return;
    // }
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe(
      (res: any) => {
        if (res.status == 200) {
          const thumbnailUrl = res.data.thumbnailUrl;
          const originalUrl = res.data.originalUrl;

          if (imgType == 'profileImg') {
            this.thumbnailUrl = thumbnailUrl;
            this.originalUrl = originalUrl;

          }
          if (imgType == 'idNoImg') {
            this.thumbnailIdImgUrl = thumbnailUrl;
            this.originalIdImgUrl = originalUrl;
            const fileType = this.detectFileType(mimeType, fileName, originalUrl || thumbnailUrl);
            this.idFileType = fileType;
            this.isIdImage = fileType === 'image';
          }
          if (imgType == 'ibanCopy') {
            this.thumbnailIBANUrl = thumbnailUrl;
            this.originalIBANUrl = originalUrl;
            this.thirdFormGroup.controls['ibanCopy'].patchValue(
              this.originalIBANUrl
            );
            this.thirdFormGroup.value.ibanCopy = this.originalIBANUrl;
            const fileType = this.detectFileType(mimeType, fileName, originalUrl || thumbnailUrl);
            this.ibanFileType = fileType;
            this.isIbanImage = fileType === 'image';
          }
          if (imgType == 'licCopy') {
            this.thumbnailLicUrl = thumbnailUrl;
            this.originalLicUrl = originalUrl;
            const fileType = this.detectFileType(mimeType, fileName, originalUrl || thumbnailUrl);
            this.licFileType = fileType;
            this.isLicImage = fileType === 'image';
          }
        }
      },
      (error) => {
        //this.api.toastr.error(this.api.currentLanguage == 'en' ? error.error.message.en : error.error.message.ar);
      }
    );
  }

  checkPasswords(group: FormGroup) {
    const passCtrl = group.get('password');
    const confirmCtrl = group.get('confirmPassword');

    if (!passCtrl || passCtrl.invalid) {
      this.btnDisabled = true;
      return null; // ❗ Do NOT run matching while password is invalid
    }

    const pass = passCtrl.value;
    const confirmPass = confirmCtrl?.value;

    if (pass === confirmPass) {
      this.btnDisabled = false;
      return null;
    } else {
      this.btnDisabled = true;
      return { notSame: true };
    }
  }

  viewIconClick(field: any) {
    if (field == 'password') {
      this.passwordType = this.passwordType == 'password' ? 'text' : 'password';
    }
    if (field == 'confPassword') {
      this.confPasswordType =
        this.confPasswordType == 'password' ? 'text' : 'password';
    }
  }

  eduAdminOfficeSchool(flag: any, id: any) {
    let returnedData: any = [];
    if (flag == 1 || flag == 2) {
      this.officArray = this.schoolArray = [];
    }
    if (flag == 3) {
      this.schoolArray = this.fieldsArray = [];
    }
    this.api.getEduAdminOfficeSchool(flag, id).subscribe({
      next: (resp) => {
        if (resp.status == 200) {
          returnedData = resp.data.data;
          if (returnedData) {
            if (flag == 1) {
              this.eduArray = returnedData;
              this.eduArrayAll = returnedData;
            }
            if (flag == 2) {
              this.secondFormGroup.controls['officeId'].patchValue('');

              this.officArray = returnedData;
              this.officArrayAll = returnedData;
            }
            if (flag == 3) {
              this.secondFormGroup.controls['schoolId'].patchValue('');
              this.schoolArray = returnedData;
              this.schoolArrayAll = returnedData;
            }
            if (flag == 4) {
              this.fieldsArray = returnedData;
              this.fieldsArrayAll = returnedData;
              if (returnedData.length == 1) {
                this.fieldInformation
                  .get('fieldName')
                  ?.patchValue(this.fieldsArray[0]._id);
              }
            }
            !this.eduArray.length ? this.secondFormGroup.controls['educationAdminId'].disable() : this.secondFormGroup.controls['educationAdminId'].enable();
            !this.officArray.length ? this.secondFormGroup.controls['officeId'].disable() : this.secondFormGroup.controls['officeId'].enable();
            !this.schoolArray.length ? this.secondFormGroup.controls['schoolId'].disable() : this.secondFormGroup.controls['schoolId'].enable();
          }
        }
      },
      error: (error) => {
        return error;
      },
    });
  }

  getAllBanks() {
    this.api.getData(this.api.apiUrl.bankList, {}).subscribe((resp: any) => {
      this.allBankList = resp.data.data;
      this.allOldBankLIst = resp.data.data;
    });
  }

  disableUserRole() {
    this.api.loaderOn(true);
    let obj: any = {};
    this.reg_steps = this.storageService.getItem('reg_steps');
    this.reg_steps = this.reg_steps ? JSON.parse(this.reg_steps) : '';
    obj.sportType = this.reg_steps.sports_type;
    obj.gender = this.reg_steps.userType == 'boy' ? 'boy' : 'girl';
    this.api.getData(this.api.apiUrl.disableUserRole, obj).subscribe((resp: any) => {
      this.disableUserRoleArr = resp.data.roles;
      // this.roleStatusMap = this.disableUserRoleArr.reduce((acc, item) => {
      //   acc[item.role] = item.isRegEnabled;
      //   return acc;
      // }, {} as { [role: string]: boolean });
      this.disableRoleStatus = this.disableUserRoleArr.reduce((acc, item) => {
        acc[item.role] = item.isRegEnabled;
        return acc;
      }, {} as { [role: string]: boolean });
      this.hideShowRoleStatus = this.disableUserRoleArr.reduce((acc, item) => {
        acc[item.role] = item.isRegHide;
        return acc;
      }, {} as { [role: string]: boolean });
      this.roleStatusMap = this.disableUserRoleArr.reduce((acc, item) => {
        acc[item.role] = {
          isRegEnabled: item.isRegEnabled,
          isRegHide: item.isRegHide,
          contractImg: item.contractImg,
          contractPdf: item.contractPdf
        };
        return acc;
      }, {} as { [role: string]: { isRegEnabled: boolean; contractImg: string; contractPdf: string } });

      // If athletic sport type, also fetch and store athletic role data
      if (this.reg_steps.sports_type === 'athletic' || this.sportType === 'athletic') {
        this.getAthleticRoleData();
      }
    });
  }

  /**
   * Decide whether to show the final contract step in the registration flow.
   * All sports and roles use the contract step except scouter (OTP flow calls confirmSignature directly).
   */
  showContractStep(): boolean {
    const role = this.reg_steps?.role || '';
    if (role === 'scouter') {
      return false;
    }
    return true;
  }

  getAthleticRoleData() {
    let obj: any = {};
    this.reg_steps = this.storageService.getItem('reg_steps');
    this.reg_steps = this.reg_steps ? JSON.parse(this.reg_steps) : '';
    obj.sportType = 'athletic';
    obj.gender = this.reg_steps.userType == 'boy' ? 'boy' : 'girl';
    this.api.getData(this.api.apiUrl.disableUserRole, obj).subscribe((resp: any) => {
      if (resp.status === 200 && resp.data && resp.data.roles && resp.data.roles.length > 0) {
        this.athleticRoleData = resp.data;
        console.log('Athletic Role Data:', this.athleticRoleData);
      }
    }, (error) => {
      console.error('Error fetching athletic role data:', error);
    });
  }

  checkRoleStatus(role: any) {
    const isEnabled = this.disableUserRoleArr.find(r => r.role === role)?.isRegEnabled ?? false;
    return isEnabled;
  }

  // verifyIbanNo(control: FormControl) {
  //   let obj = {
  //     id: control.parent?.get('bankName')?.value,
  //     ibanNumber: 'SA' + control.value
  //   }
  //   if (obj.ibanNumber.length == 24) {
  //     return this.api.getData(this.api.apiUrl.verifyIbanNo, obj).pipe(
  //       map(response => {
  //         return of(null);
  //       }),
  //       catchError((error) => { return of({ 'inValidBankCode': true }) })
  //     ).subscribe({
  //       next: (resp) => {
  //         return resp
  //       }, error: (error) => {
  //         return error
  //       }
  //     });
  //   } else {
  //     return null
  //   }

  // }
  onBankNameChange(event) {
    this.thirdFormGroup.get('ibanNo')?.enable();
    this.thirdFormGroup.get('ibanNo')?.reset('');
  }

  // verifyBankIDNumber() {
  //   let bankId = this.thirdFormGroup?.get('ibanNo')?.value;
  //   if (bankId?.length == 22) {
  //     let obj = {
  //       id: this.thirdFormGroup?.get('bankName')?.value,
  //       ibanNumber: 'SA' + this.thirdFormGroup?.get('ibanNo')?.value,
  //     };
  //     this.api.getData(this.api.apiUrl.verifyIbanNo, obj).subscribe({
  //       next: (resp) => {
  //         this.isBankCodeValid = true;
  //       },
  //       error: () => {
  //         this.isBankCodeValid = false;
  //       },
  //     });
  //   }
  // }

  verifyBankIDNumber() {
    let bankId = this.thirdFormGroup?.get('ibanNo')?.value;
    // Stop further typing beyond 22 digits
    if (bankId?.length && bankId?.length > 22) {
      this.thirdFormGroup.get('ibanNo')?.setValue(bankId.slice(0, 22), { emitEvent: false });
      return;
    }
    if (bankId?.length == 22) {
      if (this.lastVerifiedIban === bankId) return;
      this.lastVerifiedIban = bankId;
      let obj = {
        id: this.thirdFormGroup?.get('bankName')?.value,
        ibanNumber: 'SA' + bankId
      }
      this.api.getData(this.api.apiUrl.verifyIbanNo, obj).subscribe({
        next: (resp) => {
          this.isBankCodeValid = true;
        }, error: () => {
          this.isBankCodeValid = false;
        }
      })
    }
  }



  ngOnDestroy() {
    // Remove jQuery class
    jQuery('body').removeClass('registerUser');

    // Clear interval if running
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    // Unsubscribe from all subscriptions
    this.subscriptions.forEach(sub => {
      if (sub && !sub.closed) {
        sub.unsubscribe(); 
      }
    });
    this.subscriptions = [];

    // Clear all timeouts
    this.timeouts.forEach(timeout => {
      if (timeout) {
        clearTimeout(timeout); 
      }
    });
    this.timeouts = [];

    // Complete and cleanup Subject
    if (this.idInput$ && !this.idInput$.closed) {
      this.idInput$.complete();
    }
  }

  /**
   * educationAdmin API: for scouter registration only — send `role=scouter` when the request has no `eduAdminId`
   * (e.g. `?sportType=football`). When `eduAdminId` is present (sub-education / schools under an admin), omit `role`.
   */
  private attachScouterRoleToEduAdminParams(obj: any): void {
    if (!obj || typeof obj !== 'object') {
      return;
    }
    const hasEduAdminId = obj.eduAdminId != null && String(obj.eduAdminId).trim() !== '';
    if (this.reg_steps?.role === 'scouter') {
      if (!hasEduAdminId) {
        obj.role = 'scouter';
      } else {
        delete obj.role;
      }
      return;
    }
    if (obj.role === 'scouter') {
      delete obj.role;
    }
  }

  getEducationAdmin() {
    let obj: any = {};
    obj.sportType = this.reg_steps.sports_type;
    this.attachScouterRoleToEduAdminParams(obj);
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.eduArray = res.data;
      this.eduArrayAll = res.data;
    })
  }

  getEducationLevels() {
    let obj: any = {};
    obj.sportType = this.reg_steps.sports_type;
    obj.role = this.reg_steps.role;
    obj.gender = this.reg_steps.userType == 'boy' ? 'boys' : this.reg_steps.userType == 'girl' ? 'girls' : '';
    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((res) => {
      if (res && res.data.data.educationLevels) {
        this.processEducationLevels(res.data.data.educationLevels);
        // FTC (technical_co) / sela_co taekwondo/athletic: when dropdown shows only "All age group", patch and disable
        if ((this.reg_steps.role === 'technical_co' || this.reg_steps.role === 'sela_co') &&
            this.isTaekwondoAthletic() && this.ageGroupArray?.length === 1 &&
            this.ageGroupArray[0]?._id === this.ALL_AGE_GROUP) {
          this.secondFormGroup.patchValue({ educationLevel: this.ALL_AGE_GROUP });
          this.secondFormGroup.get('educationLevel')?.disable();
        }
      }
    });
  }

  processEducationLevels(educationLevels: any) {
    this.ageGroupArray = [];
    // Taekwondo/athletic FC, RTC, RC: when verifyid returned educationLevel array length > 0, show only "All age group" (regular process, uses verifyId)
    if (this.shouldShowAllAgeGroupOption()) {
      this.ageGroupArray = [this.getAllAgeGroupOption()];
      return;
    }
    // FTC (technical_co) / sela_co in taekwondo/athletic: use lists API educationLevel length (not verifyId); when lists has educationLevels for current gender, show "All age group" like FC
    if ((this.reg_steps.role === 'technical_co' || this.reg_steps.role === 'sela_co') &&
        this.isTaekwondoAthletic() && this.hasGenderEducationLevelsForFtc(educationLevels)) {
      const gender = this.reg_steps.userType == 'boy' ? 'boys' : 'girls';
      const g = educationLevels[gender];
      const ids: string[] = [];
      if (Array.isArray(g)) {
        g.forEach((level: any) => { if (level?._id) ids.push(level._id); });
      } else if (g && typeof g === 'object') {
        Object.keys(g).forEach((category: string) => {
          const arr = g[category];
          if (Array.isArray(arr)) arr.forEach((level: any) => { if (level?._id) ids.push(level._id); });
        });
      }
      this.ftcAllGenderEducationLevelIds = ids;
      this.ageGroupArray = [this.getAllAgeGroupOption()];
      return;
    }
    // FTC/sela_co when no gender educationLevels: leave dropdown empty
    if ((this.reg_steps.role === 'technical_co' || this.reg_steps.role === 'sela_co') &&
        this.isTaekwondoAthletic() && !this.hasGenderEducationLevelsForFtc(educationLevels)) {
      this.ftcAllGenderEducationLevelIds = [];
      return;
    }
    this.ftcAllGenderEducationLevelIds = [];
    const gender = this.reg_steps.userType == 'boy' ? 'boys' : 'girls'; // 'boy' or 'girl'
    if (educationLevels[gender]) {

      // Check if educationLevels[gender] is an array or object
      if (Array.isArray(educationLevels[gender])) {
        // If it's an array, process it directly
        educationLevels[gender].forEach((level: any) => {
          // Add custom text fields for the dropdown
          const levelWithText = {
            ...level,
            itemName: level.admin_en || level.en || 'No English Name',
            itemName_ar: level.admin_ar || level.ar || 'لا يوجد اسم عربي'
          };
          this.ageGroupArray.push(levelWithText);
        });
      } else {
        // If it's an object with categories, iterate through each category
        Object.keys(educationLevels[gender]).forEach(category => {
          const categoryLevels = educationLevels[gender][category];
          if (Array.isArray(categoryLevels)) {
            categoryLevels.forEach((level: any) => {
              // Add custom text fields for the dropdown
              const levelWithText = {
                ...level,
                itemName: level.admin_en || level.en || 'No English Name',
                itemName_ar: level.admin_ar || level.ar || 'لا يوجد اسم عربي',
                category: category
              };
              this.ageGroupArray.push(levelWithText);
            });
          }
        });
      }

      // Sort the age groups by gender and category order
      this.sortAgeGroups();
    }
  }

  sortAgeGroups() {
    // Define the order for categories
    const categoryOrder = ['primary', 'secondary', 'highSchool'];

    this.ageGroupArray.sort((a, b) => {
      // If we have category information, sort by category first
      if (a.category && b.category) {
        const aCategoryIndex = categoryOrder.indexOf(a.category);
        const bCategoryIndex = categoryOrder.indexOf(b.category);

        if (aCategoryIndex !== bCategoryIndex) {
          return aCategoryIndex - bCategoryIndex;
        }
      }

      // Sort by age range (younger ages first)
      const aMinAge = a.minGregorianYear || 0;
      const bMinAge = b.minGregorianYear || 0;

      return aMinAge - bMinAge;
    });

  }

  setEducationLevelValidators() {
    const educationLevelControl = this.secondFormGroup.get('educationLevel');
    if (this.reg_steps.role === 'technical_co' || this.reg_steps.role === 'sela_co') {
      educationLevelControl?.setValidators([Validators.required]);
    } else {
      educationLevelControl?.removeValidators([Validators.required]);
    }
    educationLevelControl?.updateValueAndValidity();
  }
  getSubEducationAdmin(event: any) {

    let id = event.value
    this.secondFormGroup.get('subEducationAdminId')?.patchValue('')
    this.secondFormGroup.get('schoolTypeId')?.patchValue('')
    this.secondFormGroup.get('officeId')?.patchValue('')
    this.secondFormGroup.get('schoolId')?.patchValue('')
    this.subEduArray = []
    this.subEduArrayAll = []
    this.schoolTypeArray = []
    this.officArray = []
    this.officArrayAll = []
    this.schoolArray = []
    this.schoolArrayAll = []

    // Clear school search and reset pagination
    this.schoolIdSearch.setValue('');
    this.pageNo = 0;
    this.isLastPage = false;

    let obj: any = {};
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.reg_steps.sports_type;
    }
    else {
      obj.eduAdminId = id;
      obj.sportType = this.reg_steps.sports_type;
    }

    this.attachScouterRoleToEduAdminParams(obj);
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.subEduArray = res.data || [];
      this.subEduArrayAll = res.data || [];

      // Disable field if API response has no data
      if (!res.data || (Array.isArray(res.data) && res.data.length === 0)) {
        const subEduAdminControl = this.secondFormGroup.get('subEducationAdminId');
        if (subEduAdminControl) {
          subEduAdminControl.disable();
          subEduAdminControl.clearValidators();
          subEduAdminControl.updateValueAndValidity();
        }
        return; // Exit early if no data
      }

      // Check if conditions are met for "All" option
      const shouldShowAllOption = this.verifiedResData &&
        this.verifiedResData.isAllSubEducationAdminSelected === true &&
        this.reg_steps.role === 'sela_reg_co' &&
        this.reg_steps.sports_type === 'football';

      if (shouldShowAllOption) {
        // Add "All" option at the beginning of the array
        const allOption = {
          _id: 'ALL',
          en: 'All Sub Education Administration',
          ar: 'جميع إدارات التعليم الفرعية'
        };
        this.subEduArray = [allOption, ...this.subEduArray];
        this.subEduArrayAll = [allOption, ...this.subEduArrayAll];

        // Set "All" as default value - use multiple timeouts to ensure it sticks
        setTimeout(() => {
          this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });

          // Disable the field after patching "All"
          const subEduAdminControl = this.secondFormGroup.get('subEducationAdminId');
          if (subEduAdminControl) {
            subEduAdminControl.disable();
          }

          // Verify and re-patch if needed
          setTimeout(() => {
            const currentValue = this.secondFormGroup.get('subEducationAdminId')?.value;
            if (currentValue !== 'ALL') {
              this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });
              this.updateSubEducationAdminState();
              const subEduAdminControl2 = this.secondFormGroup.get('subEducationAdminId');
              if (subEduAdminControl2) {
                subEduAdminControl2.disable();
                this.updateSubEducationAdminState();
              }
            }

            // One more check to ensure it's set
            setTimeout(() => {
              const currentValue2 = this.secondFormGroup.get('subEducationAdminId')?.value;
              if (currentValue2 !== 'ALL') {
                this.secondFormGroup.patchValue({ subEducationAdminId: 'ALL' });
                this.updateSubEducationAdminState();
                const subEduAdminControl3 = this.secondFormGroup.get('subEducationAdminId');
                if (subEduAdminControl3) {
                  subEduAdminControl3.disable();
                  this.updateSubEducationAdminState();
                }
              }
            }, 200);
          }, 200);
        }, 200);
      }

      // Enable sub-education admin field if it's visible and should be enabled
      // But don't enable if "All" is patched
      const subEduAdminControl = this.secondFormGroup.get('subEducationAdminId');
      if (subEduAdminControl && this.shouldShowSubEducationAdmin()) {
        const currentValue = subEduAdminControl.value;
        const isAllPatched = currentValue === 'ALL' &&
          this.verifiedResData &&
          this.verifiedResData.isAllSubEducationAdminSelected === true &&
          this.reg_steps.role === 'sela_reg_co' &&
          this.reg_steps.sports_type === 'football';

        // Enable if field is visible and not disabled by verifiedResData, and "All" is not patched
        if (!this.isSubEducationAdminDisabled() && !isAllPatched) {
          subEduAdminControl.enable();
          // Ensure required validator is set if needed, but make optional for athletic/taekwondo
          if (!this.api.excludedRoles.includes(this.reg_steps.role)) {
            const isAthleticOrTaekwondo = this.reg_steps.sports_type === 'athletic' || this.reg_steps.sports_type === 'taekwondo';
            if (isAthleticOrTaekwondo) {
              subEduAdminControl.clearValidators();
            } else {
              subEduAdminControl.setValidators([Validators.required]);
            }
            subEduAdminControl.updateValueAndValidity();
          }
        } else if (isAllPatched) {
          // Ensure it's disabled if "All" is patched
          subEduAdminControl.disable();
          this.updateSubEducationAdminState();
        }
      }

      // Update school type field state
      this.updateSchoolTypeFieldState();

      // Update school name field state
      this.updateSchoolNameFieldState();

      // Enable/disable school type field based on selection
      if (id) {
        this.setSchoolType();
      }
    }, (error) => {
      // Handle API error - disable field if API fails
      this.subEduArray = [];
      this.subEduArrayAll = [];
      const subEduAdminControl = this.secondFormGroup.get('subEducationAdminId');
      if (subEduAdminControl) {
        subEduAdminControl.disable();
        subEduAdminControl.clearValidators();
        subEduAdminControl.updateValueAndValidity();
      }
    })
  }
  setSchoolType() {
    this.secondFormGroup.get('schoolTypeId')?.patchValue('')
    //this.secondFormGroup.get('officeId')?.patchValue('')
    this.secondFormGroup.get('schoolId')?.patchValue('')
    this.schoolTypeArray = []
    this.officArray = []
    this.officArrayAll = []
    this.schoolArray = []
    this.schoolArrayAll = []
    this.schoolTypeArray = [{
      name: 'Private',
      en: 'Private school',
      ar: 'مدرسة خاصة'
    },
    {
      name: 'Public',
      en: 'Public school',
      ar: 'مدرسة حكومية'
    }
      ,
    {
      name: 'International',
      en: 'International',
      ar: 'مدرسة عالمية'
    }
    ]

    // Update school type field state
    this.updateSchoolTypeFieldState();

    this.getOfficeId({ value: '' })
  }
  getOfficeId(event) {
    let type = event.value
    this.secondFormGroup.get('officeId')?.patchValue('')
    this.secondFormGroup.get('schoolId')?.patchValue('')

    this.officArray = []
    this.officArrayAll = []
    this.schoolArray = []
    this.schoolArrayAll = []

    // Clear school search and reset pagination
    this.schoolIdSearch.setValue('');
    this.pageNo = 0;
    this.isLastPage = false;

    let obj: any = {}
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.reg_steps.sports_type;

      if ((this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co') && this.api.constants.version == 'v2') {
        obj.isField = true; // this boolean is used to get all the fields of selected office
      }
    }
    const subEducationAdminIdValue = this.secondFormGroup.get('subEducationAdminId')?.value;
    if (subEducationAdminIdValue && subEducationAdminIdValue !== 'ALL') {
      obj.subEduAdminId = subEducationAdminIdValue;
    } else {
      obj.eduAdminId = this.secondFormGroup.get('educationAdminId')?.value;
    }
    obj.sportType = this.reg_steps.sports_type;
    obj.isSchool = true;
    const fieldIdFromVerifiedData = this.getFieldIdFromVerifiedData();
    if (this.reg_steps.role == 'play_ground_co' && fieldIdFromVerifiedData) {
      obj.fieldId = fieldIdFromVerifiedData;
    }

    this.reg_steps.role == 'play_ground_co' ? '' : obj.gender = this.regObjData.gender == 'boy' ? 'boys' : 'girls';
    obj.pageNo = 0;
    if (this.search) {
      obj.search = this.search;
    }
    if (this.secondFormGroup.controls['schoolTypeId'].value) {
      obj.schoolType = this.secondFormGroup.controls['schoolTypeId'].value;
    }
    //obj.gender = this.regObjData.gender == 'boy' ? 'boys' : 'girls'
    if (type != '') {
      //obj.schoolType = type
    }
    this.attachScouterRoleToEduAdminParams(obj);
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      if ((this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co') && this.api.constants.version == 'v2') {
        this.fieldsArray = res.data;
        this.setFields(this.fieldsArray);
      }
      else {
        this.officArray = res.data;
        this.officArrayAll = res.data;
        this.schoolArray = res.data.data;
        this.schoolArrayAll = res.data.data;
      }

      // Update school name field state after loading school data
      this.updateSchoolNameFieldState();
    })
  }


  getSchoolId(event) {
    let id = event.value
    this.secondFormGroup.get('schoolId')?.patchValue('')

    this.schoolArray = []
    this.schoolArrayAll = []
    this.pageNo = 0;
    this.isLastPage = false;
    this.schoolIdSearch.setValue(''); // Clear search when office changes

    let schoolType = this.secondFormGroup.get('schoolTypeId')?.value
    let obj: any = {}
    obj.officeId = id;
    // this.sportType == 'football' ? obj.sportType = 'football' : obj.sportType = 'Other sports';
    this.sportType == 'football' ? obj.sportType = 'football' : obj.sportType = this.reg_steps.sports_type;
    if (this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co') {
      obj.isField = true; // this boolean is used to get all the fields of selected office
    }
    this.reg_steps.role == 'play_ground_co' ? '' : obj.gender = this.regObjData.gender == 'boy' ? 'boys' : 'girls';
    if (this.secondFormGroup.get('schoolTypeId')?.value != '') {
      obj.schoolType = this.secondFormGroup.get('schoolTypeId')?.value
    }

    this.attachScouterRoleToEduAdminParams(obj);
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      if (this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co') {
        this.fieldsArray = res.data;
        this.fieldsArrayAll = this.fieldsArray;
        this.setFields(this.fieldsArray); // this boolean is used to get all the fields of selected office
      } else {
        this.schoolArray = res.data;
        this.schoolArrayAll = res.data;
        this.loadSchoolList();
      }

    })
  }

  // Search schools with API call
  searchSchools(searchTerm: string) {
    this.isLoading = true;
    this.schoolArray = []; // Clear existing results
    this.pageNo = 0;
    this.isLastPage = false;

    const obj: any = {};
    const subEducationAdminIdValue = this.secondFormGroup.get('subEducationAdminId')?.value;
    if (subEducationAdminIdValue && subEducationAdminIdValue !== 'ALL') {
      obj.subEduAdminId = subEducationAdminIdValue;
    } else {
      obj.eduAdminId = this.secondFormGroup.get('educationAdminId')?.value;
    }

    obj.search = searchTerm;
    obj.pageNo = this.pageNo;
    this.reg_steps.role == 'play_ground_co' ? '' : obj.gender = this.regObjData.gender == 'boy' ? 'boys' : 'girls';
    obj.isSchool = true;
    obj.schoolType = this.secondFormGroup.get('schoolTypeId')?.value;
    obj.sportType = this.reg_steps.sports_type;

    this.attachScouterRoleToEduAdminParams(obj);
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data?.data || [];
        this.totalCount = res?.data?.count || 0;

        // Update schoolArrayAll with new schools from search results to ensure selected school is available
        newData.forEach(school => {
          const existsInAll = this.schoolArrayAll.some(existing => existing._id === school._id);
          if (!existsInAll) {
            this.schoolArrayAll.push(school);
          }
        });

        this.schoolArray = newData; // Replace with search results

        // Always include the selected school if it exists and is not already in the array
        const selectedSchoolId = this.secondFormGroup.get('schoolId')?.value;
        if (selectedSchoolId) {
          const selectedSchoolExists = this.schoolArray.some(school => school._id === selectedSchoolId);
          if (!selectedSchoolExists) {
            // Find the selected school from schoolArrayAll and add it to schoolArray
            const selectedSchool = this.schoolArrayAll.find(school => school._id === selectedSchoolId);
            if (selectedSchool) {
              this.schoolArray = [selectedSchool, ...this.schoolArray];
            }
          }
        }

        this.isLoading = false;

        // Stop loading when all data fetched
        if (this.schoolArray.length >= this.totalCount) {
          this.isLastPage = true;
        }
      },
      error: () => (this.isLoading = false)
    });
  }

  // Scrolling on school dropdown
  loadSchoolList() {
    if (this.isLoading || this.isLastPage) return;
    this.isLoading = true;

    const obj: any = {};
    const subEducationAdminIdValue = this.secondFormGroup.get('subEducationAdminId')?.value;
    if (subEducationAdminIdValue && subEducationAdminIdValue !== 'ALL') {
      obj.subEduAdminId = subEducationAdminIdValue;
    } else {
      obj.eduAdminId = this.secondFormGroup.get('educationAdminId')?.value;
    }

    // Include search term if available
    if (this.schoolIdSearch.value && this.schoolIdSearch.value.trim()) {
      obj.search = this.schoolIdSearch.value;
    }

    obj.pageNo = this.pageNo;
    this.reg_steps.role == 'play_ground_co' ? '' : obj.gender = this.regObjData.gender == 'boy' ? 'boys' : 'girls';
    obj.isSchool = true;
    obj.schoolType = this.secondFormGroup.get('schoolTypeId')?.value;
    obj.sportType = this.reg_steps.sports_type;

    this.attachScouterRoleToEduAdminParams(obj);
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data?.data || [];
        this.totalCount = res?.data?.count || 0;

        this.schoolArray = [...this.schoolArray, ...newData];
        this.isLoading = false;

        // Stop loading when all data fetched
        if (this.schoolArray.length >= this.totalCount) {
          this.isLastPage = true;
        }
      },
      error: () => (this.isLoading = false)
    });
  }

  // 🧠 When dropdown opens
  onSelectOpened(opened: boolean) {
    if (opened) {
      const panel = this.schoolSelect.panel?.nativeElement;
      if (panel) {
        panel.addEventListener('scroll', this.onScrollHandler.bind(this));
      }
    }
  }

  // 🧠 Scroll detection
  onScrollHandler(event: any) {
    const scrollTop = event.target.scrollTop;
    const scrollHeight = event.target.scrollHeight;
    const clientHeight = event.target.clientHeight;

    if (scrollTop + clientHeight >= scrollHeight - 10 && !this.isLoading && !this.isLastPage) {
      this.pageNo++;
      this.loadSchoolList();
    }
  }




  // old function
  getFieldList(event) {
    let id = event.value;
    let obj: any = {};
    obj.schoolId = id;
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.reg_steps.sports_type;
    } else {

      this.sportType == 'football' ? obj.sportType = 'football' : obj.sportType = this.reg_steps.sports_type;
    }
    this.attachScouterRoleToEduAdminParams(obj);
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.fieldsArray = res.data;
      this.setFields(this.fieldsArray);
    })
  }

  // new function
  getAllFields() {
    let obj: any = {};
    this.secondFormGroup.value.educationAdminId ? obj.eduAdminId = this.secondFormGroup.value.educationAdminId : '';
    const subEducationAdminIdValue = this.secondFormGroup.value.subEducationAdminId;
    if (subEducationAdminIdValue && subEducationAdminIdValue !== 'ALL') {
      obj.subEduAdminId = subEducationAdminIdValue;
    }
    this.secondFormGroup.value.officeId ? obj.eduAdminId = this.secondFormGroup.value.officeId : '';
    this.secondFormGroup.value.schoolId ? obj.schoolId = this.secondFormGroup.value.schoolId : '';
    this.selectedChoiceValue == 'id' ? obj.idNo = this.secondFormGroup.value.saudiId : obj.idNo = this.secondFormGroup.value.iqamaId;

    // Add educationLevel as IDs (API expects IDs, not ALL_AGE_GROUP)
    const educationLevelValue = this.secondFormGroup.get('educationLevel')?.value;
    if (educationLevelValue && educationLevelValue !== '') {
      if (educationLevelValue === this.ALL_AGE_GROUP && this.verifiedResData?.educationLevel?.length) {
        // Send comma-separated education level IDs instead of ALL_AGE_GROUP
        const ids = this.verifiedResData.educationLevel.map((el: any) =>
          typeof el === 'object' && el != null && el._id != null ? el._id : el
        ).filter(Boolean);
        if (ids.length) obj.educationLevel = ids.join(',');
      } else if (educationLevelValue !== this.ALL_AGE_GROUP) {
        obj.educationLevel = educationLevelValue;
      }
    }

    obj.isField = true;
    obj.gender = this.reg_steps.userType == 'boy' ? 'boys' : 'girls';
    obj.role = this.reg_steps.role;
    this.sportType == 'football' ? obj.sportType = 'football' : obj.sportType = this.reg_steps.sports_type;

    // Check if field_co role has fieldId in verifiedResData - if so, add it to API params
    let fieldIdFromVerifiedData: any = null;
    if (this.reg_steps.role == 'play_ground_co' && this.verifiedResData && this.verifiedResData.fieldId) {
      fieldIdFromVerifiedData = this.verifiedResData.fieldId;
      // Handle case where fieldId might be an object with _id property
      if (fieldIdFromVerifiedData && typeof fieldIdFromVerifiedData === 'object' && fieldIdFromVerifiedData._id) {
        fieldIdFromVerifiedData = fieldIdFromVerifiedData._id;
      }
      // if (fieldIdFromVerifiedData) {
      //   obj.fieldId = fieldIdFromVerifiedData;
      // }
    }

    this.attachScouterRoleToEduAdminParams(obj);
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.fieldsArray = res.data;
      this.setFields(this.fieldsArray, fieldIdFromVerifiedData);
    })
  }

  setFields(fieldsArray: any, fieldIdFromVerifiedData?: any) {
    this.fieldsArrayAll = fieldsArray;

    // If field_co role has fieldId from verifiedResData, patch and disable it
    if (this.reg_steps.role == 'play_ground_co' && fieldIdFromVerifiedData) {
      if (fieldsArray && fieldsArray.length > 0) {
        const foundField = fieldsArray.find((field: any) => field._id === fieldIdFromVerifiedData);
        if (foundField) {
          // Patch the field
          this.fieldInformation.get('fieldName')?.patchValue(foundField._id);
          // Set latitude and longitude
          if (foundField.latitude && foundField.longitude) {
            this.focusOnField(foundField);
          }
          // Disable the field
          this.fieldInformation.get('fieldName')?.disable();
          return; // Exit early as field is already patched and disabled
        } else {
          // Field not found in array but we should still patch and disable it
          this.fieldInformation.get('fieldName')?.patchValue(fieldIdFromVerifiedData);
          this.fieldInformation.get('fieldName')?.disable();
        }
      } else {
        // No fields returned, but still patch and disable with the fieldId
        this.fieldInformation.get('fieldName')?.patchValue(fieldIdFromVerifiedData);
        this.fieldInformation.get('fieldName')?.disable();
      }
    }
    if (fieldsArray && fieldsArray.length > 0) {
      this.focusOnField(fieldsArray[0]);
      if (this.reg_steps.role != 'play_ground_co' && fieldsArray.length === 1) {
        this.fieldInformation
          .get('fieldName')
          ?.patchValue(this.fieldsArray[0]._id);
      }
    }
  }

  onOptionClick(field) {
    if (field) {
      this.focusOnField(field);
      return;
    }
    this.fieldLatitude = 0;
    this.fieldLongitude = 0;
    this.zoom = 8;
    this.zone.run(() => {
      this.latitude = this.fieldLatitude;
      this.longitude = this.fieldLongitude;
    });

  }

  private focusOnField(field: any) {
    if (!field) {
      return;
    }
    const latitude = Number(field.latitude);
    const longitude = Number(field.longitude);
    if (isNaN(latitude) || isNaN(longitude)) {
      return;
    }
    this.fieldLatitude = latitude;
    this.fieldLongitude = longitude;
    this.zoom = field.zoomLevel ? Number(field.zoomLevel) : 12;
    this.zone.run(() => {
      this.latitude = latitude;
      this.longitude = longitude;
    });
  }
  deleteImage(imgType) {
    if (imgType == 'idNoImg') {
      this.originalIdImgUrl = '';
      this.thumbnailIdImgUrl = '';
      this.idFileType = 'image';
      this.isIdImage = true;
    } else if (imgType == 'ibanCopy') {
      this.thumbnailIBANUrl = '';
      this.originalIBANUrl = '';
      this.thirdFormGroup.controls['ibanCopy'].patchValue('');
      this.ibanFileType = 'image';
      this.isIbanImage = true;
    } else if (imgType == 'licCopy') {
      this.originalLicUrl = '';
      this.thumbnailLicUrl = '';
      this.licFileType = 'image';
      this.isLicImage = true;
    }
  }



  // 🔹 Whenever user types in input
  onIdInputChange() {
    this.validMessage = false;   // disable Register when user changes input
    this.isVerifying = false;    // reset verify state if needed
  }

  // 🔹 When user clicks Verify
  verifyId() {
    if (!this.idNumber || this.idNumber.length !== 10) return;

    this.isVerifying = true;
    this.validMessage = false;

    const obj = {
      idNumber: this.idNumber,
      role: this.reg_steps.role,
      gender: this.reg_steps.userType,
      sportType: this.reg_steps.sports_type
    };

    this.api.getData(this.api.apiUrl.verifyID, obj).subscribe({
      next: (res: any) => {
        if (res.status === 200) {
          if (res?.data?.goToLogin === true) { // id exists
            this.router.navigate(['/login']);
            this.api.hideModal();
          }
          this.api.toastr.success(
            this.api.currentLanguage == 'en' ? res.message.en : res.message.ar
          );
          this.validMessage = true;
          // store data for later patching when user clicks Register
          this.verifiedResData = res?.data || null;

          // FTC (technical_co) / sela_co taekwondo/athletic: dropdown driven by lists API educationLevel length (not verifyId); refresh so "All age group" shows when lists has data
          if ((this.reg_steps.role === 'technical_co' || this.reg_steps.role === 'sela_co') &&
              (this.reg_steps.sports_type === 'taekwondo' || this.reg_steps.sports_type === 'athletic')) {
            this.getEducationLevels();
          }

          // Ensure validators are maintained for education admin fields
          this.setEducationAdminValidators();
          this.setSubEducationAdminValidators();

          // conditional to set id type based on first digit
          const firstDigit = this.idNumber.toString().charAt(0);
          if (firstDigit === '2') {
            this.selectedIdType = 'iqamaId';
            this.selectedChoice({ target: { value: 'iqamaId' } } as any);
            this.secondFormGroup.patchValue({ iqamaId: this.idNumber });
          } else {
            this.selectedIdType = 'id';
            this.selectedChoice({ target: { value: 'id' } } as any);
            this.secondFormGroup.patchValue({ saudiId: this.idNumber });
          }


        } else {
          this.validMessage = false;
          this.verifiedResData = null;
        }

        this.isVerifying = false;
      },
      error: (err) => {
        // if (err?.error?.data?.goToLogin === true) {
        //   this.router.navigate(['/login']);
        //   this.api.hideModal();
        // }
        this.validMessage = false;
        this.isVerifying = false;

      }
    });
  }

  // Check if school type field should be enabled
  isSchoolTypeEnabled(): boolean {
    // Disable only if play_ground_co role and value was patched from verifiedResData
    if (this.reg_steps.role == 'play_ground_co') {
      if (this.schoolTypePatchedFromVerifiedData) {
        return false; // Disable only if patched from verifiedResData
      }
      // If manually selected, allow it to be enabled
    }

    // Enable school type if either education admin or sub education admin is selected
    const educationAdminSelected = this.secondFormGroup.get('educationAdminId')?.value;
    const subEducationAdminSelected = this.secondFormGroup.get('subEducationAdminId')?.value;

    return !!(educationAdminSelected || subEducationAdminSelected);
  }

  // Check if school name field should be enabled
  isSchoolNameEnabled(): boolean {
    // Disable only if play_ground_co role and value was patched from verifiedResData
    if (this.reg_steps.role == 'play_ground_co') {
      if (this.schoolNamePatchedFromVerifiedData) {
        return false; // Disable only if patched from verifiedResData
      }
      // If manually selected, allow it to be enabled
    }

    const schoolTypeSelected = this.secondFormGroup.get('schoolTypeId')?.value;
    return !!(schoolTypeSelected);
  }

  // Check if education admin field should be disabled (when verifyID returns data)
  isEducationAdminDisabled(): boolean {
    return !!(this.verifiedResData && Object.keys(this.verifiedResData).length > 0);
  }

  // Roles for which Sub Education Admin is hidden in taekwondo/athletic only (not regular process)
  private readonly subEducationHiddenRolesAthleticTaekwondo = [
    'referee', 'sela_media_co', 'sela_reg_tech_co', 'sela_reg_co', 'sela_co',
    'technical_co', 'play_ground_co', 'keeper', 'worker'
  ];

  /** Taekwondo/athletic roles that use "All age group" when verifyid returns educationLevel array: FC, RTC, RC */
  private isTaekwondoAthleticRestrictedRole(): boolean {
    const role = this.reg_steps?.role;
    return role === 'play_ground_co' || role === 'sela_reg_tech_co' || role === 'sela_reg_co';
  }

  /** True when sport is taekwondo or athletic */
  private isTaekwondoAthletic(): boolean {
    const sport = this.reg_steps?.sports_type || this.sportType;
    return sport === 'taekwondo' || sport === 'athletic';
  }

  /** True when taekwondo/athletic + FC/RTC/RC + verifyid returned educationLevel array with length > 0. FTC uses lists API educationLevel length (hasGenderEducationLevelsForFtc), not this. */
  shouldShowAllAgeGroupOption(): boolean {
    return this.isTaekwondoAthletic() &&
      this.isTaekwondoAthleticRestrictedRole() &&
      !!this.verifiedResData?.educationLevel?.length;
  }

  /**
   * For FTC (technical_co) / sela_co in taekwondo/athletic: true when lists API (e.g. /school/v1/lists?sportType=taekwondo&role=technical_co&gender=boys)
   * returns educationLevels with length > 0 for current gender (educationLevels.boys or educationLevels.girls).
   * FTC uses this (lists API educationLevel length) to show "All age group", not verifyId. Does not affect FC/RTC/RC or regular process.
   */
  hasGenderEducationLevelsForFtc(educationLevels: any): boolean {
    if ((this.reg_steps?.role !== 'technical_co' && this.reg_steps?.role !== 'sela_co') ||
        !this.isTaekwondoAthletic()) {
      return false;
    }
    if (!educationLevels) return false;
    const gender = this.reg_steps.userType === 'boy' ? 'boys' : 'girls';
    const g = educationLevels[gender];
    if (!g) return false;
    if (Array.isArray(g)) return g.length > 0;
    return Object.keys(g).some((cat: string) => Array.isArray(g[cat]) && g[cat].length > 0);
  }

  /** Returns the single "All age group" option for dropdown (taekwondo/athletic FC/RTC/RC) */
  getAllAgeGroupOption(): { _id: string; itemName: string; itemName_ar: string } {
    const curLang = this.translate.currentLang || (this.api as any)?.currentLanguage || 'en';
    this.translate.use('en');
    const itemName = this.translate.instant('REGISTER.ALL_AGE_GROUP');
    this.translate.use('ar');
    const itemName_ar = this.translate.instant('REGISTER.ALL_AGE_GROUP');
    this.translate.use(curLang);
    return { _id: this.ALL_AGE_GROUP, itemName, itemName_ar };
  }

  // Check if sub education admin dropdown should be shown
  shouldShowSubEducationAdmin(): boolean {
    const sport = this.reg_steps?.sports_type || this.sportType;
    const role = this.reg_steps?.role;
    const isAthleticOrTaekwondo = sport === 'athletic' || sport === 'taekwondo';
    // Forcefully hide Sub Education Admin for taekwondo/athletic for ALL roles during registration
    // so that subEducationAdminId is never visible or sent for these sport types.
    if (isAthleticOrTaekwondo) {
      return false;
    }

    // Show if permission key allows it
    if (this.permissionKeyList?.isSubEduAdmin) {
      return true;
    }

    // Also show if isAllSubEducationAdminSelected is true for sela_reg_co role with football
    if (this.verifiedResData &&
      this.verifiedResData.isAllSubEducationAdminSelected === true &&
      this.reg_steps.role === 'sela_reg_co' &&
      this.reg_steps.sports_type === 'football') {
      return true;
    }

    return false;
  }

  // Check if sub education admin field is required
  isSubEducationAdminRequired(): boolean {
    const role = this.reg_steps?.role;
    const sport = this.reg_steps?.sports_type;

    const isAthleticOrTaekwondo = sport === 'athletic' || sport === 'taekwondo';

    // For athletic / taekwondo, sub education admin is optional for all roles.
    if (isAthleticOrTaekwondo) {
      return false;
    }

    // Roles for which subEducationAdminId should be optional (all sports)
    const optionalSubEduAdminRoles = ['team_manager', 'play_ground_co', 'sela_co', 'sela_reg_co'];

    // 1) Global optional roles (unchanged behaviour)
    if (role && optionalSubEduAdminRoles.includes(role)) {
      return false;
    }

    // 2) Otherwise, use permission key
    return !!this.permissionKeyList?.isSubEduAdmin;
  }

  // Check if sub education admin field should be disabled (when verifyID returns data)
  isSubEducationAdminDisabled(): boolean {
    // Disable for specific roles and sport types
    const currentRole = this.reg_steps?.role;
    const currentSportType = this.reg_steps?.sports_type || this.sportType;
    const isRestrictedRole = currentRole === 'play_ground_co' ||
      currentRole === 'sela_reg_tech_co' ||
      currentRole === 'sela_reg_co';
    const isRestrictedSportType = currentSportType === 'athletic' ||
      currentSportType === 'taekwondo';

    if (isRestrictedRole && isRestrictedSportType) {
      return true;
    }

    if (this.subEducationAdminDisabled) {
      return true;
    }

    // Disable if API response has no data (empty array or no data)
    if (!this.subEduArray || (Array.isArray(this.subEduArray) && this.subEduArray.length === 0)) {
      return true;
    }

    // Disable only if "All" option is patched
    const currentValue = this.secondFormGroup.get('subEducationAdminId')?.value;
    if (currentValue === 'ALL') {
      // Check if conditions are met for "All" option
      const shouldShowAllOption = this.verifiedResData &&
        this.verifiedResData.isAllSubEducationAdminSelected === true &&
        this.reg_steps.role === 'sela_reg_co' &&
        this.reg_steps.sports_type === 'football';
      if (shouldShowAllOption) {
        return true; // Disable if "All" is patched
      }
    }

    // Otherwise, check original logic for other cases
    if (this.verifiedResData && Object.keys(this.verifiedResData).length > 0) {
      // Check if sub education admin field is visible (based on permissions or All option)
      const isSubEduAdminVisible = this.shouldShowSubEducationAdmin();

      // If field is visible and subEduAdminId is not in verifiedResData, don't disable
      if (isSubEduAdminVisible && !this.verifiedResData.subEduAdminId) {
        return false;
      }

      // Otherwise, disable if verifiedResData has subEduAdminId
      return !!this.verifiedResData.subEduAdminId;
    }
    return false;
  }

  // Handle school type dropdown click to prevent opening when disabled
  onSchoolTypeClick(event: Event): void {
    if (!this.isSchoolTypeEnabled()) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  // Handle education admin dropdown click to prevent opening when disabled
  onEducationAdminClick(event: Event): void {
    if (this.isEducationAdminDisabled()) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  // Handle sub education admin dropdown click to prevent opening when disabled
  onSubEducationAdminClick(event: Event): void {
    if (this.isSubEducationAdminDisabled()) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }
  }

  onSubEducationAdminOpenedChange(opened: boolean): void {
    if (opened && this.isSubEducationAdminDisabled()) {
      // Close the panel immediately if it's disabled
      setTimeout(() => {
        if (this.subEducationAdminSelect) {
          this.subEducationAdminSelect.close();
        }
      }, 0);
    }
  }

  // Update school type field enabled/disabled state
  updateSchoolTypeFieldState(): void {
    const schoolTypeControl = this.secondFormGroup.get('schoolTypeId');
    if (schoolTypeControl) {
      // Ensure validators are set based on role before any state changes
      this.setSchoolTypeValidators();

      if (this.isSchoolTypeEnabled()) {
        schoolTypeControl.enable();
      } else {
        schoolTypeControl.disable();
        // Don't clear the value if play_ground_co role has patched value
        const isPlayGroundCoWithValue = this.reg_steps.role == 'play_ground_co' &&
          schoolTypeControl.value &&
          schoolTypeControl.value !== '';
        if (!isPlayGroundCoWithValue) {
          schoolTypeControl.setValue('');
        }
      }
    }
  }

  // Update school name field enabled/disabled state
  updateSchoolNameFieldState(): void {
    const schoolNameControl = this.secondFormGroup.get('schoolId');
    if (schoolNameControl) {
      // Ensure validators are set based on role before any state changes
      this.setSchoolNameValidators();

      if (this.isSchoolNameEnabled()) {
        schoolNameControl.enable();
      } else {
        schoolNameControl.disable();
        // Don't clear the value if play_ground_co role has patched value
        const isPlayGroundCoWithValue = this.reg_steps.role == 'play_ground_co' &&
          schoolNameControl.value &&
          schoolNameControl.value !== '';
        if (!isPlayGroundCoWithValue) {
          schoolNameControl.setValue('');
        }
      }
    }
  }

  // Set school type validators based on role
  setSchoolTypeValidators(): void {
    const schoolTypeControl = this.secondFormGroup.get('schoolTypeId');
    if (schoolTypeControl) {
      if (!(this.reg_steps.role == 'referee' ||
        this.reg_steps.role == 'sela_media_co' ||
        this.reg_steps.role == 'sela_reg_tech_co' ||
        this.reg_steps.role == 'technical_co' ||
        this.reg_steps.role == 'sela_co' ||
        this.reg_steps.role == 'sela_reg_co')) {
        schoolTypeControl.setValidators([Validators.required]);
      } else {
        schoolTypeControl.setValidators([]);
      }
      schoolTypeControl.updateValueAndValidity();
    }
  }

  // Set school name validators based on role
  setSchoolNameValidators(): void {
    const schoolNameControl = this.secondFormGroup.get('schoolId');
    if (schoolNameControl) {
      if (!(this.reg_steps.role == 'referee' || this.reg_steps.role == 'sela_media_co' || this.reg_steps.role == 'sela_reg_tech_co' || this.reg_steps.role == 'technical_co' || this.reg_steps.role == 'sela_co' || this.reg_steps.role == 'sela_reg_co')) {
        schoolNameControl.setValidators([Validators.required]);
      } else {
        schoolNameControl.setValidators([]);
      }
      schoolNameControl.updateValueAndValidity();
    }
  }

  // Set education admin validators - maintain required validation even when disabled
  setEducationAdminValidators(): void {
    const educationAdminControl = this.secondFormGroup.get('educationAdminId');
    if (educationAdminControl) {
      // Always maintain required validation for education admin
      educationAdminControl.setValidators([Validators.required]);
      educationAdminControl.updateValueAndValidity();
    }
  }

  // Set sub education admin validators - make optional for athletic/taekwondo
  setSubEducationAdminValidators(): void {
    const subEducationAdminControl = this.secondFormGroup.get('subEducationAdminId');
    if (subEducationAdminControl) {
      // Make subEducationAdminId optional for athletic and taekwondo sport types
      const isAthleticOrTaekwondo = this.reg_steps.sports_type === 'athletic' || this.reg_steps.sports_type === 'taekwondo';
      if (isAthleticOrTaekwondo) {
        subEducationAdminControl.clearValidators();
        subEducationAdminControl.updateValueAndValidity();
      } else {
        // Maintain required validation for other sport types
        subEducationAdminControl.setValidators([Validators.required]);
        subEducationAdminControl.updateValueAndValidity();
      }
    }
  }


  // Handle education admin selection change
  onEducationAdminChange(event: any) {
    // Clear dependent fields when education admin changes
    this.secondFormGroup.get('subEducationAdminId')?.patchValue('');
    this.secondFormGroup.get('schoolTypeId')?.patchValue('');
    this.secondFormGroup.get('officeId')?.patchValue('');
    this.secondFormGroup.get('schoolId')?.patchValue('');

    // Reset flags that track if fields were patched from verifiedResData (for field_co role)
    // When education admin changes, these fields are cleared, so reset the flags
    this.schoolTypePatchedFromVerifiedData = false;
    this.schoolNamePatchedFromVerifiedData = false;

    // Clear arrays
    this.subEduArray = [];
    this.subEduArrayAll = [];
    this.schoolTypeArray = [];
    this.officArray = [];
    this.officArrayAll = [];
    this.schoolArray = [];
    this.schoolArrayAll = [];

    // Clear school search
    this.schoolIdSearch.setValue('');
    this.pageNo = 0;
    this.isLastPage = false;

    // Update school type field state
    this.updateSchoolTypeFieldState();

    // Update school name field state
    this.updateSchoolNameFieldState();

    // If education admin is selected, enable school type and get sub education admins
    if (event.value) {
      this.getSubEducationAdmin(event);
      // Also enable school type directly when education admin is selected
      this.setSchoolType();

      // Ensure sub-education admin field is enabled if it should be visible
      // This will be handled in getSubEducationAdmin as well, but adding here for immediate update
      setTimeout(() => {
        const subEduAdminControl = this.secondFormGroup.get('subEducationAdminId');
        if (subEduAdminControl && this.permissionKeyList?.isSubEduAdmin) {
          if (!this.isSubEducationAdminDisabled()) {
            subEduAdminControl.enable();
          }
        }
      }, 500);
    } else {
      // If education admin is cleared, disable sub-education admin
      this.secondFormGroup.get('subEducationAdminId')?.disable();
    }
  }




  private getFieldIdFromVerifiedData(): string | null {
    return this.verifiedResData && this.verifiedResData.fieldId ? String(this.verifiedResData.fieldId) : null;
  }

  private updateSubEducationAdminState(): void {
    const control = this.secondFormGroup.get('subEducationAdminId');
    if (!control) {
      return;
    }

    // When field is hidden (taekwondo/athletic for listed roles), clear value so it is not sent
    if (!this.shouldShowSubEducationAdmin() && control.value) {
      control.patchValue('', { emitEvent: false });
    }

    // Check for restricted role and sport type combination
    const currentRole = this.reg_steps?.role;
    const currentSportType = this.reg_steps?.sports_type || this.sportType;
    const isRestrictedRole = currentRole === 'play_ground_co' ||
      currentRole === 'sela_reg_tech_co' ||
      currentRole === 'sela_reg_co';
    const isRestrictedSportType = currentSportType === 'athletic' ||
      currentSportType === 'taekwondo';
    const shouldDisableForRestriction = isRestrictedRole && isRestrictedSportType;

    // Original logic: lock for play_ground_co when value exists
    const shouldLock = this.reg_steps.role == 'play_ground_co' && !!control.value;

    if (shouldDisableForRestriction || shouldLock) {
      if (control.enabled) {
        control.disable({ emitEvent: false });
      }
      this.subEducationAdminDisabled = true;
      setTimeout(() => this.subEducationAdminSelect?.close());
    } else if (this.subEducationAdminDisabled) {
      this.subEducationAdminDisabled = false;
      if (control.disabled) {
        control.enable({ emitEvent: false });
      }
    } else {
      this.subEducationAdminDisabled = false;
    }
  }
}
