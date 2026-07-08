import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { TranslateService } from '@ngx-translate/core';
import { DateFormatterService, DateType } from 'ngx-hijri-gregorian-datepicker';
import {
  CountryISO,
  PhoneNumberFormat,
  SearchCountryField,
} from 'ngx-intl-tel-input';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Observable, catchError, firstValueFrom, map, of, Subject } from 'rxjs';
import { MatSelect } from '@angular/material/select';
declare var jQuery: any;
@Component({
  selector: 'app-personal-information-popup',
  templateUrl: './personal-information-popup.component.html',
  styleUrls: ['./personal-information-popup.component.css'],
})
export class PersonalInformationPopupComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('schoolSelect') schoolSelect!: MatSelect;
  public idInput$ = new Subject<{ type: string, value: string }>();
  sportType: string = 'football';
  /** When true (e.g. from app-personal-information-individual-popup), force taekwondo/athletic behavior. Regular process leaves this false. */
  @Input() isTaekwondoAthleticMode: boolean = false;
  @Output() afterSubmit = new EventEmitter<any>()
  subEduArray: any = []
  subEduArrayAll: any = [];
  public subEducationAdminIdSearch: FormControl = new FormControl();
  isImage = true
  fileDisable: boolean;
  choiceDisabled: boolean;
  datePickerDisable: boolean;
  gender: string;
  dropDown = true;
  minGreg: any = {};
  minHijri: any = {};
  maxHijri: any = {};
  maxGreg: any = {};
  convertedDOB: any;
  hijeriDOB: boolean = false;
  gorginaDOB: boolean = false;
  customDatePkr: any = 'customDatePkr';
  selectedDateType = DateType.Gregorian;
  selectedDate: NgbDateStruct;
  preferredCountries: CountryISO[] = [
    CountryISO.UnitedStates,
    CountryISO.UnitedKingdom,
  ];
  SearchCountryField = SearchCountryField;
  personalInformation: FormGroup;
  reg_steps: any;
  thumbnailUrl: string;
  thumbnailIdImgUrl: string;
  imgError: boolean;
  originalUrl: any;
  public educationAdminIdSearch: FormControl = new FormControl();
  public officeIdSearch: FormControl = new FormControl();
  public bankNameSearch: FormControl = new FormControl();
  public schoolIdSearch: FormControl = new FormControl();
  public schoolTypeSearch: FormControl = new FormControl()
  public fieldIdSearch: FormControl = new FormControl();
  eduArray: any = [];
  officArray: any = [];
  schoolArray: any = [];
  fieldsArray: any = [];
  fieldIdArray: any = []; // Field list for field coordinator
  fieldIdArrayAll: any = []; // Store original field list for search
  educationLevelId: any; // Store selected education level ID
  selectedChoiceValue: any = 'id';
  dropdownSettings: any;
  selectedLang: string;
  nationalitiesArray: any = [];
  CountryISO = CountryISO;
  separateDialCode: boolean = true;
  PhoneNumberFormat = PhoneNumberFormat;
  showUpdateButton: boolean = false;
  saudiIdAlreadyExist: boolean;
  iqamaIdAlreadyExist: boolean;
  public nationalitySearch: FormControl = new FormControl();
  // ng-multiselect for educationLevel (conditional)
  educationLevelDropdownSettings: any;
  educationLevelNgModel: any[] = [];
  educationLevelListForDropdown: any = [];
  profileEducationLevelList: string[] = [];
  nationalitiesArrayAll: any = [];
  eduArrayAll: any = [];
  officArrayAll: any = [];
  schoolArrayAll: any = [];
  schoolTypeArray: any = []
  fieldsArrayAll: any;
  currentUser: any;
  // Cache school object from profile (used to insert into options without extra API calls)
  private profileSchoolObj: any;
  disableUserRoleArr: any = [];
  permissionKeyList: any = [];
  permissionTrue: boolean = false;
  educationLevelList: any;
  isAllSubEducationAdminSelected: boolean = false;
  isAllEducationLevelSelected: boolean = false;
  operationRquirement: any = null; // Store operationRquirement from profile
  originalPhoneNumber: any = null; // Store original phone number to detect changes
  profileEducationLevel: any = null; // Store educationLevel from profile to patch after list loads
  /** Full education level object from profile API – used to display when not in lists API (e.g. individual_player). */
  profileEducationLevelObj: any = null;
  /** Custom education levels for FC/FTC/RC/RTC/worker/keeper taekwondo/athletic – display both U18 and U15, no API. Regular process: any role NOT in list uses API. */
  private static readonly TAEKWONDO_ATHLETIC_EDUCATION_LEVELS: any[] = [
    { _id: '696dff212d761b15374419b3', admin_ar: 'المرحلة الثانوية U18', admin_en: 'High School U18' },
    { _id: '695f819ad34941327a78d045', admin_ar: 'المرحلة المتوسطة U15', admin_en: 'Secondary U15' }
  ];
  /** Roles that get U15/U18 education level options (same as FC). Worker, keeper, and reporting coordinator (sela_co) included so they see U15 and U18. */
  private static readonly ROLES_WITH_U15_U18_EDUCATION_LEVELS = ['play_ground_co', 'sela_reg_tech_co', 'sela_reg_co', 'technical_co', 'sela_co', 'worker', 'keeper'];
  /** Roles that use custom education levels and have read-only education level in edit (FC/FTC/RC/RTC + reporting coordinator, worker, keeper). */
  private static readonly RC_RTC_FC_FTC_TAEKWONDO_ATHLETIC_ROLES = ['play_ground_co', 'sela_reg_tech_co', 'sela_reg_co', 'technical_co', 'sela_co', 'worker', 'keeper'];

  /** Internal roles that keep education level editable (dropdown/multiselect) even in Athletics/Taekwondo. */
  private static readonly INTERNAL_ROLES_EDITABLE_EDUCATION_LEVEL_TAEKWONDO = ['play_ground_co', 'sela_co', 'technical_co'];
  // OTP related properties
  showOtpField = false;
  resendBtn = false;
  timeLeft: number = 240;
  countDown: any = '';
  interval: any;
  editPhone_no: boolean = false;
  isPhoneVerified = false;
  mobNo: any;
  // Debounce education level API refreshes
  private educationLevelChange$ = new Subject<void>();
  form = this.fb.group({
    phoneOtp: ['', Validators.required],
  });
  editPhoneNo = this.fb.group({
    phone: ['', Validators.required],
  });
  btnDisabled: boolean;
  enableDisableControls: any;
  constructor(
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    public translate: TranslateService,
    private dateFormatterService: DateFormatterService,
    private cdr: ChangeDetectorRef
  ) {

    this.personalInformation = this.fb.group({
      profileImage: [{ original: '', thumbnail: '' }],
      educationAdminId: ['', Validators.required],
      subEducationAdminId: [''],
      schoolTypeId: [''],
      officeId: [''],
      schoolId: [''],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      middleName: ['', Validators.required],
      firstNameArabic: ['', Validators.required],
      middleNameArabic: ['', Validators.required],
      lastNameArabic: ['', Validators.required],
      educationLevel: [''],
      saudiId: [
        '',
        [
          Validators.required,
          Validators.pattern(this.api.constants.START_WITH_ONE), Validators.maxLength(10), Validators.minLength(10)
        ],
      ],
      idProofCopy: [{ original: '', thumbnail: '' }],
      iqamaId: ['', [Validators.pattern(this.api.constants.START_WITH_TWO), Validators.maxLength(10), Validators.minLength(10)]],
      iqamaNationality: [''],
      dob: ['', Validators.required],
      phone: [''],
      club: [''],
      email: ['', Validators.compose([Validators.pattern(this.api.constants.EMAIL_REGEX)])],
      education: [''],
      phoneObj: ['', Validators.required],
      fieldId: [''], // Field ID for field coordinator
    });
    this.nationalities();
  }
  ngOnInit(): void {

    this.currentUser = this.storageService.getUser();
    this.sportType = this.storageService.getItem('type');
    if (this.currentUser?.role === 'scouter') {
      this.applyScouterProfileFieldRules();
    }
    // So getDropDownList can add the ALL option before getProfile returns (avoids patching every level id).
    if (this.currentUser?.role === 'sela_reg_tech_co' || this.currentUser?.role === 'sela_reg_co') {
      this.isAllEducationLevelSelected = true;
    }
    this.disableFormControls();
    this.digitNumber();
    // For individual players, always use individual profile flow and avoid school/v1/profile-based operationRequirement.
    if (this.currentUser?.role === 'individual_player') {
      this.getEducationAdmin();
      this.getProfile();
    } else {
      this.api.constants.version == 'v2' ? this.getSubEducationAdmin() : this.getEducationAdmin();
      this.api.constants.version == 'v2' ? this.getProfile() : this.fetchOperationRequirement();
    }
    this.getCanUpdateUser();
    this.getDropDownList(this.currentUser.gender);
    // After sportType is available, try to sync ng-multiselect model (if applicable)
    setTimeout(() => this.initEducationNgModelFromForm(), 0);
    // Fallback: try to read education levels from current user if profile hasn't loaded yet (so getDropDownList can patch when it completes first).
    // Prefer `educationLevel`; if empty, flatten `educationLevels` by login gender (same as profile/dropDownList tree).
    const idsFromCurrentUser = this.extractEducationIdsFromStoredUser();
    if (idsFromCurrentUser.length > 0) {
      this.profileEducationLevelList = idsFromCurrentUser;
      this.profileEducationLevel = idsFromCurrentUser || null;
    }

    // Set required validators for school fields based on user role
    this.setSchoolFieldValidators();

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
    this.selectedLang = this.api.currentLanguage;
    this.getRegInfoFromStorage();
    this.getMinDate();
    this.dropdownSettings = {
      singleSelection: true,
      idField: 'code',
      textField: this.selectedLang === 'en' ? 'name' : 'name_ar',
      selectAllText: 'Select All',
      unSelectAllText: 'UnSelect All',
      itemsShowLimit: 3,
      allowSearchFilter: true,
    };
    // Settings for education level ng-multiselect (used conditionally)
    this.educationLevelDropdownSettings = {
      singleSelection: false,
      idField: '_id',
      textField: this.api.currentLanguage === 'en' ? 'admin_en' : 'admin_ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
      itemsShowLimit: 3,
      allowSearchFilter: true,
    };

    // Debounce field list reloads after education selection changes
    this.educationLevelChange$
      .pipe(debounceTime(300))
      .subscribe(() => {
        this.getFieldIdList();
      });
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
      });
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
      });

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
      });

    this.schoolIdSearch.valueChanges
      .subscribe(() => {
        let search = this.schoolIdSearch.value.toLowerCase();
        let dataall = this.schoolArray;
        if (search) {
          let filteredData: any = [];
          this.schoolArray = [];
          dataall.forEach(element => {
            if (element.en.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element)
            }
          });
          this.schoolArray = filteredData
          this.searchSchools(search);

        }
        else {
          this.schoolArray = this.schoolArrayAll;
        }
      });
    // Re-evaluate school name required when value changes
    this.personalInformation.get('schoolId')?.valueChanges.subscribe(() => {
      this.updateSchoolNameRequired();
    });

    // Reload field list when education level changes (for field coordinator, sela_co, technical_co)
    this.personalInformation.get('educationLevel')?.valueChanges.subscribe((value) => {
      // If using ng-multiselect, do not override its model from the form control
      if (this.useNgMultiForEducation()) {
        return;
      }
      const firstVal = Array.isArray(value) ? (value[0] || null) : value;
      if (firstVal) {
        this.educationLevelId = firstVal;
        // Update DOB calendar restrictions when education level changes (e.g. individual_player profile)
        this.updateCalendarRestrictions(firstVal);
      }
      if (['play_ground_co', 'sela_co', 'technical_co', 'worker', 'keeper'].includes(this.currentUser?.role) && value) {
        setTimeout(() => {
          this.getFieldIdList();
        }, 300);
      }
    });

    // Reload field list when education admin changes (for field coordinator, sela_co, technical_co)
    this.personalInformation.get('educationAdminId')?.valueChanges.subscribe(() => {
      if (['play_ground_co', 'sela_co', 'technical_co'].includes(this.currentUser?.role)) {
        setTimeout(() => {
          this.getFieldIdList();
        }, 500);
      }
    });

    // Reload field list when sub education admin changes (for field coordinator, sela_co, technical_co)
    this.personalInformation.get('subEducationAdminId')?.valueChanges.subscribe(() => {
      if (['play_ground_co', 'sela_co', 'technical_co'].includes(this.currentUser?.role)) {
        setTimeout(() => {
          this.getFieldIdList();
        }, 500);
      }
    });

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
      });

    this.fieldIdSearch.valueChanges
      .subscribe(() => {
        let search = this.fieldIdSearch.value.toLowerCase();
        let dataall = this.fieldIdArrayAll;
        if (search) {
          let filteredData: any = [];
          dataall.forEach(element => {
            const en = element.en || element.nameEn || element.name?.en || '';
            const ar = element.ar || element.nameAr || element.name?.ar || '';
            if (en.toLowerCase().indexOf(search) > -1 || ar.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element)
            }
          });
          this.fieldIdArray = filteredData
        }
        else {
          this.fieldIdArray = [...this.fieldIdArrayAll];
        }
      });

    // check if all required roles exist
    const requiredRoles = ['play_ground_co', 'technical_co', 'sela_co', 'sela_reg_co', 'sela_reg_tech_co'];
    const hasAllRoles = requiredRoles.every(r => this.api.allowedRolesForEduLevels.includes(r));

  }

  // Centralized debug logger for education selection state
  private debugEducationLog(tag: string): void {
    try {
      const ctrl = this.personalInformation?.get('educationLevel');
      const ctrlVal = ctrl ? ctrl.value : undefined;
      // Avoid logging huge arrays fully; just ids for readability
      const dropdownIds = (this.educationLevelListForDropdown || []).map((x: any) => x?._id);
      const modelIds = (this.educationLevelNgModel || []).map((x: any) => x?._id);
      console.log('EDU_DEBUG =>', tag, {
        profileEducationLevelList: this.profileEducationLevelList,
        formControlValue: ctrlVal,
        dropdownIds,
        modelIds
      });
    } catch {
      // no-op
    }
  }
  ngAfterViewInit(): void {
    // Final synchronization after view init to ensure multiple selections appear
    setTimeout(() => {
      this.syncEducationSelectionFromProfile();
      this.initEducationNgModelFromForm();
      this.debugEducationLog('afterViewInit:300ms');
    }, 300);
    setTimeout(() => {
      this.syncEducationSelectionFromProfile();
      this.initEducationNgModelFromForm();
      this.debugEducationLog('afterViewInit:1000ms');
    }, 1000);
  }
  getCanUpdateUser() {
    this.api.loaderOn(true);
    let obj = {};
    obj['role'] = this.currentUser.role;
    this.api.getData(this.api.apiUrl.canUpdateUser, obj).subscribe((res: any) => {
      console.log('canUpdateUser>>>>>', res);
      this.enableDisableControls = res.data.isCanUpdate;

    })
  }


  getRegInfoFromStorage() {
    this.reg_steps = this.storageService.getItem('reg_steps');
    this.reg_steps = this.reg_steps ? JSON.parse(this.reg_steps) : '';
  }
  uploadImg(file: any, imgType: any) {
    this.thumbnailUrl = '';
    this.thumbnailIdImgUrl = '';
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0) return;

    const mimeType = files[0].type;
    const fileName = files[0].name;
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe(
      (res: any) => {
        if (res.status == 200) {
          this.thumbnailUrl = res.data.thumbnailUrl;
          this.thumbnailIdImgUrl = res.data.thumbnailUrl;
          this.originalUrl = res.data.originalUrl;
          if (imgType == 'idProofCopy') {
            this.personalInformation.get('idProofCopy')?.patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            // Check if file is PDF - handle both mimeType check and file extension
            const isPdf = mimeType === 'application/pdf' ||
              mimeType === 'application/x-pdf' ||
              (fileName && fileName.toLowerCase().endsWith('.pdf'));
            if (isPdf) {
              this.isImage = false;
            } else {
              this.isImage = true;
            }
          }
          if (imgType == 'profileImg') {
            this.personalInformation.get('profileImage')?.patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
          }
        }
      },
      (error) => {
      }
    );
  }
  selectedChoice(event: any) {
    this.saudiIdAlreadyExist = false
    this.iqamaIdAlreadyExist = false
    if (event.target.value != 'Saudi') {
      this.personalInformation
        .get('saudiId')
        ?.removeValidators(Validators.required);
      this.personalInformation.get('saudiId')?.reset('');
      this.personalInformation
        .get('idProofCopy')
        ?.reset({ original: '', thumbnail: '' });
      this.personalInformation
        .get('iqamaId')
        ?.setValidators([
          Validators.required,
          Validators.pattern(this.api.constants.START_WITH_TWO), Validators.maxLength(10), Validators.minLength(10)
        ]);

      this.personalInformation.get('saudiId')?.updateValueAndValidity();
      this.personalInformation.get('iqamaId')?.updateValueAndValidity();

      this.personalInformation.get('iqamaNationality')?.reset('');
      this.personalInformation
        .get('iqamaNationality')
        ?.updateValueAndValidity();
    }
    if (event.target.value != 'Iqama') {
      this.personalInformation
        .get('saudiId')
        ?.setValidators([
          Validators.required,
          Validators.pattern(this.api.constants.START_WITH_ONE), Validators.maxLength(10), Validators.minLength(10)
        ]);

      this.personalInformation.get('saudiId')?.reset('');
      this.personalInformation
        .get('idProofCopy')
        ?.reset({ original: '', thumbnail: '' });
      this.personalInformation.get('saudiId')?.updateValueAndValidity();
      this.personalInformation
        .get('iqamaId')
        ?.removeValidators(Validators.required);
      this.personalInformation
        .get('iqamaNationality')
        ?.removeValidators(Validators.required);
      this.personalInformation.get('iqamaId')?.updateValueAndValidity();
      this.personalInformation.get('iqamaId')?.reset('');
      this.personalInformation.get('iqamaNationality')?.reset([]);
      this.personalInformation
        .get('iqamaNationality')
        ?.updateValueAndValidity();
      this.personalInformation.get('idProofCopy')?.updateValueAndValidity();
    }

    this.selectedChoiceValue = event.target.value;
    if (this.currentUser?.role === 'scouter') {
      this.applyScouterProfileFieldRules();
    }
  }

  /** Scouter: no DOB on form; nationality + Iqama only when Iqama is selected (handled in template). */
  private applyScouterProfileFieldRules(): void {
    if (this.currentUser?.role !== 'scouter') {
      return;
    }
    const dob = this.personalInformation.get('dob');
    dob?.clearValidators();
    dob?.updateValueAndValidity({ emitEvent: false });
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
      this.gorginaDOB =
        btnType == 'Gregorian' || btnType == 'ميلادي' ? true : false;
      this.hijeriDOB = btnType == 'Hijri' || btnType == 'هجري' ? true : false;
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
  onClickDatepickerField() {
    jQuery('.customDatePkr .btn.btn-secondary').css('display', 'none');
    jQuery('.customDatePkr .btn.btn-primary').css('display', 'none');
  }

  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {};
    // Use individualProfile API when current user is individual_player; otherwise use school profile with flag
    const isIndividualPlayer = this.currentUser?.role === 'individual_player';
    const apiUrl = isIndividualPlayer ? this.api.apiUrl.individualProfile : this.api.apiUrl.profile;
    if (!isIndividualPlayer) {
      obj.flag = 'personalInformation';
    }
    this.api.getData(apiUrl, obj).subscribe((res: any) => {
      if (res.status === 200) {
        // Store operationRquirement for later use
        if (res?.data?.operationRquirement && Array.isArray(res.data.operationRquirement) && res.data.operationRquirement.length > 0) {
          this.operationRquirement = res.data.operationRquirement[0];
        } else {
          this.operationRquirement = null;
        }

        this.gender = res.data.gender;
        this.syncSportTypeFromProfileData(res.data);
        this.personalInformation.patchValue(res.data);

        // FC/FTC/RC/RTC/worker/keeper taekwondo/athletic: patch from custom U15/U18 array. Regular process: else branch uses API res.data.educationLevel.
        const isU15U18RolesTaekwondoAthletic = this.isTaekwondoAthletic() &&
          PersonalInformationPopupComponent.ROLES_WITH_U15_U18_EDUCATION_LEVELS.includes(res.data?.role);
        if (isU15U18RolesTaekwondoAthletic) {
          const customLevels = PersonalInformationPopupComponent.TAEKWONDO_ATHLETIC_EDUCATION_LEVELS;
          this.profileEducationLevelList = customLevels.map((l: any) => l._id);
          this.profileEducationLevel = customLevels[0]?._id ?? null;
          this.profileEducationLevelObj = null;
          this.educationLevelList = [...PersonalInformationPopupComponent.TAEKWONDO_ATHLETIC_EDUCATION_LEVELS];
          this.buildEducationLevelDropdownList();
        } else {
          // Prefer selected level(s) in `educationLevel`; if missing, parse `educationLevels` (same tree as dropDownList).
          // extractEducationIds caps huge trees so a full catalog is not treated as "every level selected".
          const eduPayload = res.data?.educationLevel != null && res.data?.educationLevel !== ''
            ? res.data.educationLevel
            : res.data?.educationLevels;
          const idsFromProfile = this.extractEducationIds(eduPayload);
          if (idsFromProfile.length > 0) {
            this.profileEducationLevelList = idsFromProfile;
            if (!this.profileEducationLevel) {
              this.profileEducationLevel = idsFromProfile[0];
            }
          }

          // Store educationLevel from profile to patch after educationLevelList is loaded.
          // IMPORTANT: When API does NOT send educationLevel (empty/undefined), we keep any existing
          // profileEducationLevel values that were already derived from currentUser/storage so that
          // the view-mode display does not briefly show a value and then clear it.
          if (res.data.educationLevel) {
            // Handle both array format and object format
            if (Array.isArray(res.data.educationLevel) && res.data.educationLevel.length > 0) {
              // If it's an array of objects, get the _id, otherwise use the value directly
              const first = res.data.educationLevel[0];
              this.profileEducationLevel = typeof first === 'object' ? (first._id || first) : first;
              this.profileEducationLevelObj = typeof first === 'object' ? first : null;
              // Capture full list for ng-multiselect
              this.profileEducationLevelList = res.data.educationLevel.map((lvl: any) =>
                typeof lvl === 'object' ? (lvl._id || lvl) : lvl
              );
            } else if (typeof res.data.educationLevel === 'string') {
              this.profileEducationLevel = res.data.educationLevel;
              this.profileEducationLevelList = [res.data.educationLevel];
              this.profileEducationLevelObj = null;
            } else if (res.data.educationLevel && res.data.educationLevel._id) {
              this.profileEducationLevel = res.data.educationLevel._id;
              this.profileEducationLevelList = [res.data.educationLevel._id];
              this.profileEducationLevelObj = res.data.educationLevel;
            }
            // If educationLevel is present but in an unsupported shape, fall back to previous
            // profileEducationLevel* values instead of clearing them.
          } else if (!res.data.educationLevel && res.data.educationLevels && idsFromProfile.length > 0) {
            this.profileEducationLevel = this.profileEducationLevel || idsFromProfile[0];
          }
        }
        // So currentUser has profile data (e.g. for display and getDropDownList)
        this.currentUser = res.data;
        this.debugEducationLog('profileLoaded');

        // Patch educationLevel immediately if educationLevelList is already loaded; otherwise re-patch after delay
        if (this.profileEducationLevel && this.educationLevelList && this.educationLevelList.length > 0) {
          this.forceProfileEducationLevelDisplay(res.data.role);
        } else if (this.profileEducationLevel) {
          // educationLevelList not loaded yet (getDropDownList may still be in progress) – re-patch after delay so level displays (e.g. individual_player)
          setTimeout(() => {
            this.forceProfileEducationLevelDisplay(res.data.role);
          }, 50);
        }

        // Store original phone number for comparison
        if (res.data.phoneObj) {
          this.originalPhoneNumber = JSON.parse(JSON.stringify(res.data.phoneObj));
        } else {
          this.originalPhoneNumber = null;
        }

        // Check if idProofCopy is PDF when patching values in edit mode
        if (res.data.idProofCopy && res.data.idProofCopy.original) {
          const originalUrl = res.data.idProofCopy.original;
          const thumbnailUrl = res.data.idProofCopy.thumbnail || '';
          // Check if URL ends with .pdf or contains PDF indicator
          const isPdf = originalUrl.toLowerCase().endsWith('.pdf') ||
            originalUrl.toLowerCase().includes('/pdf/') ||
            thumbnailUrl.toLowerCase().endsWith('.pdf') ||
            thumbnailUrl.toLowerCase().includes('/pdf/');
          if (isPdf) {
            this.isImage = false;
          } else {
            this.isImage = true;
          }
        }

        if (res.data.educationAdminId) {
          this.getSubEducationAdmin({ value: res.data.educationAdminId._id })
        }
        this.api.constants.version == 'v2' ? this.getSubEducationAdmin() : '';
        this.personalInformation.get('educationAdminId')?.patchValue(res.data.educationAdminId._id)

        // Don't patch subEducationAdminId if conditions are met for "ALL" option
        // (it will be patched in getSubEducationAdmin)
        if (!(res.data.role === 'sela_reg_co' &&
          res.data.isAllSubEducationAdminSelected === true &&
          this.sportType === 'football')) {
          this.personalInformation.get('subEducationAdminId')?.patchValue(res.data?.subEducationAdminId?._id)
        }
        if (res.data.schoolType) {
          this.personalInformation.get('schoolTypeId')?.patchValue(res.data?.schoolType)
          this.api.constants.version != 'v2' ? this.getOfficeId({ value: res.data.schoolType }) : ''
        } else {
          this.personalInformation.get('schoolTypeId')?.patchValue('')
          this.api.constants.version != 'v2' ? this.getOfficeId({ value: "" }) : '';
        }
        if (res.data.officeId) {
          this.personalInformation.get('officeId')?.patchValue(res.data?.officeId?._id)
        } else {
          this.personalInformation.get('officeId')?.patchValue('')
        }
        // Load schools first, then patch the school name
        // Always store profile school object when present (so we can show name for any role, e.g. individual_player)
        if (res.data.schoolId) {
          this.profileSchoolObj = res.data.schoolId;
        }
        // Special handling for team_manager, technical_co, and sela_co - they can see all schools
        const isSpecialRole = res.data.role === 'team_manager' || res.data.role === 'technical_co' || res.data.role === 'sela_co';

        if (isSpecialRole && res.data.schoolId) {
          // For these roles, load schools directly without requiring subEducationAdminId/officeId
          // Store profile school object FIRST before loading schools
          this.profileSchoolObj = res.data.schoolId;
          const targetSchoolId = res.data?.schoolId?._id;

          // Load schools directly - these roles don't need fieldId filter
          // The loadSchoolsDirectly callback will ensure the school is added to the array
          this.loadSchoolsDirectly(() => {
            if (res.data.schoolId && targetSchoolId) {
              // Ensure school is in array (loadSchoolsDirectly should have added it, but double-check)
              this.addSchoolOptionIfMissing(this.profileSchoolObj);

              // Verify school is in array before patching
              if (this.schoolArray.some(s => s._id === targetSchoolId)) {
                this.personalInformation.get('schoolId')?.patchValue(targetSchoolId, { emitEvent: false });
                this.cdr.detectChanges();
              } else {
                // If still not in array, add it and patch
                this.addSchoolOptionIfMissing(this.profileSchoolObj);
                setTimeout(() => {
                  this.personalInformation.get('schoolId')?.patchValue(targetSchoolId, { emitEvent: false });
                  this.cdr.detectChanges();
                }, 50);
              }

              // Re-patch after delay to ensure it sticks
              setTimeout(() => {
                // Final check - ensure school is still in array
                if (!this.schoolArray.some(s => s._id === targetSchoolId)) {
                  this.addSchoolOptionIfMissing(this.profileSchoolObj);
                }
                this.personalInformation.get('schoolId')?.patchValue(targetSchoolId, { emitEvent: false });
                this.cdr.detectChanges();
              }, 200);

              this.setSchoolFieldValidators();
            } else {
              this.personalInformation.get('schoolId')?.patchValue('');
              this.setSchoolFieldValidators();
            }
          });
        } else if (this.api.constants.version == 'v2') {
          // Store profile school object before calling getSchoolId
          if (res.data.schoolId) {
            this.profileSchoolObj = res.data.schoolId;
          }
          // Pass school to patch directly to getSchoolId - it will patch after schools are loaded
          if (res.data.subEducationAdminId) {
            this.getSchoolId(res.data.subEducationAdminId._id, res.data.schoolId);
          } else if (res.data.educationAdminId) {
            // Load schools directly based on education admin with callback
            this.loadSchoolsDirectly(() => {
              if (res.data.schoolId) {
                this.profileSchoolObj = res.data.schoolId;
                this.addSchoolOptionIfMissing(this.profileSchoolObj);
                const targetId = res.data?.schoolId?._id;
                this.personalInformation.get('schoolId')?.patchValue(targetId);
                this.setSchoolFieldValidators();
              } else {
                this.personalInformation.get('schoolId')?.patchValue('');
                this.setSchoolFieldValidators();
              }
            });
          } else {
            // No education admin, clear school name
            this.personalInformation.get('schoolId')?.patchValue('');
            this.setSchoolFieldValidators();
          }
        } else if (res.data.schoolType && res.data.officeId) {
          // Store profile school object before calling getSchoolId
          if (res.data.schoolId) {
            this.profileSchoolObj = res.data.schoolId;
          }
          // Pass school to patch directly to getSchoolId - it will patch after schools are loaded
          this.getSchoolId({ value: res.data.officeId._id }, res.data.schoolId);
        } else if (res.data.educationAdminId) {
          // Load schools directly based on education admin with callback
          this.loadSchoolsDirectly(() => {
            if (res.data.schoolId) {
              this.profileSchoolObj = res.data.schoolId;
              this.addSchoolOptionIfMissing(this.profileSchoolObj);
              const targetId = res.data?.schoolId?._id;
              this.personalInformation.get('schoolId')?.patchValue(targetId);
              this.setSchoolFieldValidators();
            } else {
              this.personalInformation.get('schoolId')?.patchValue('');
              this.setSchoolFieldValidators();
            }
          });
        } else if (res.data.schoolId) {
          // individual_player, worker, keeper, etc.: profile has schoolId but no load path ran – add school to list and patch so name displays (not ID)
          this.addSchoolOptionIfMissing(this.profileSchoolObj || res.data.schoolId);
          const targetId = res.data.schoolId._id || res.data.schoolId;
          this.personalInformation.get('schoolId')?.patchValue(targetId, { emitEvent: false });
          this.setSchoolFieldValidators();
          this.cdr.detectChanges();
        } else {
          // No education admin, clear school name
          this.personalInformation.get('schoolId')?.patchValue('');
          this.setSchoolFieldValidators();
        }
        res.data.iqamaNationality?.length ? this.personalInformation.get('iqamaNationality')?.patchValue(res.data.iqamaNationality[0].code) : '';
        if (res.data.educationAdminId) {
          this.personalInformation.get('educationAdminId')?.patchValue(res.data.educationAdminId._id);
        }
        if (this.currentUser.role == 'scouter') {
          this.personalInformation.get('club')?.patchValue(res.data.club);
          this.personalInformation.get('email')?.patchValue(res.data.email);
          this.personalInformation.get('education')?.patchValue(res.data.education);
          (this.personalInformation as FormGroup<any>).removeControl('schoolTypeId');
          (this.personalInformation as FormGroup<any>).removeControl('schoolId');
          this.applyScouterProfileFieldRules();
        }
        this.selectedDate = this.personalInformation.get('dob')?.value;
        if (res.data.hijeriDOB) {
          this.selectedDateType = DateType.Hijri;
        } else {
          this.selectedDateType = DateType.Gregorian;
        }
        // Normalize idType from API to match template expectations.
        // Some flows (e.g. individual-player athletic/taekwondo) may store 'id' as idType,
        // but the template checks for 'Saudi' to show the ID number field.
        const apiIdType = res.data.idType;
        if (apiIdType === 'id' || apiIdType === 'ID' || apiIdType === 'Id') {
          this.selectedChoiceValue = 'Saudi';
        } else {
          this.selectedChoiceValue = apiIdType || 'Saudi';
        }

        // Check if conditions are met for sela_reg_co role with isAllSubEducationAdminSelected
        if (res.data.role === 'sela_reg_co' &&
          res.data.isAllSubEducationAdminSelected === true &&
          this.sportType === 'football') {
          this.isAllSubEducationAdminSelected = true;
        }

        // Check if conditions are met for sela_reg_co role with isAllEducationLevelSelected
        if (res.data.role === 'sela_reg_co' &&
          res.data.isAllEducationLevelSelected === true) {
          this.isAllEducationLevelSelected = true;
        }

        if (res.data.role === 'sela_reg_tech_co') {
          this.isAllEducationLevelSelected = true;
        }


        // Load field list for field coordinator, sela_co, and technical_co
        if (['play_ground_co', 'sela_co', 'technical_co', 'worker', 'keeper'].includes(res.data.role)) {
          // Patch field ID if exists - check multiple possible locations in user data
          let fieldId = null;

          // Priority 1: Check sportTypeField structure
          if (res.data.sportTypeField && res.data.sportType) {
            const sportTypes = Array.isArray(res.data.sportType)
              ? res.data.sportType
              : [res.data.sportType];

            if (sportTypes.length > 0) {
              const firstSportType = sportTypes[0];
              const sportTypeKey = typeof firstSportType === 'string'
                ? firstSportType
                : (firstSportType._id || firstSportType);

              const fieldFromSportType = res.data.sportTypeField[sportTypeKey];
              if (fieldFromSportType && fieldFromSportType._id) {
                fieldId = fieldFromSportType._id;
              }
            }
          }

          // Priority 2: Check filedDetails.fieldName._id (note: "filedDetails" not "fieldDetails" - typo in API)
          if (!fieldId && res.data.filedDetails?.fieldName?._id) {
            fieldId = res.data.filedDetails.fieldName._id;
          }

          // Priority 3: Check sportTypeField.football._id (fallback for direct access)
          if (!fieldId && res.data.sportTypeField?.football?._id) {
            fieldId = res.data.sportTypeField.football._id;
          }

          // Priority 4: Check fieldNameInfo array
          if (!fieldId && res.data.fieldNameInfo && Array.isArray(res.data.fieldNameInfo) && res.data.fieldNameInfo.length > 0) {
            fieldId = res.data.fieldNameInfo[0]._id;
          }

          // Priority 5: Check direct fieldId property
          if (!fieldId && res.data.fieldId) {
            fieldId = res.data.fieldId._id || res.data.fieldId;
          }

          if (fieldId) {
            this.personalInformation.get('fieldId')?.patchValue(fieldId);
          }

          // Load field list after a delay to ensure all form values are set
          setTimeout(() => {
            this.getFieldIdList();
          }, 1000);
        }

        // Force sync: ensure School name and Education Level display correctly (e.g. individual_player)
        const schoolIdVal = this.personalInformation.get('schoolId')?.value;
        const schoolIdStr = schoolIdVal && (typeof schoolIdVal === 'string' ? schoolIdVal : schoolIdVal._id);
        if (res.data.schoolId && schoolIdStr) {
          const schoolObj = this.profileSchoolObj || res.data.schoolId;
          if (typeof schoolObj === 'object' && (schoolObj.en || schoolObj.ar || schoolObj.name || schoolObj.name_en || schoolObj.name_ar)) {
            this.addSchoolOptionIfMissing(schoolObj);
            setTimeout(() => {
              this.personalInformation.get('schoolId')?.patchValue(schoolIdStr, { emitEvent: false });
              this.cdr.detectChanges();
            }, 50);
          } else if (typeof schoolObj === 'string' || (schoolObj && !(schoolObj.en || schoolObj.ar || schoolObj.name))) {
            // Profile returned only ID – fetch school details so name can display
            const idToFetch = typeof schoolObj === 'string' ? schoolObj : (schoolObj._id || schoolIdStr);
            const fetchObj: any = { schoolId: idToFetch, isSchool: true, gender: res.data.gender === 'girl' ? 'girls' : 'boys', sportType: this.sportType || res.data.currentSportType || 'taekwondo', pageNo: 1 };
            this.api.getData(this.api.apiUrl.getEduAdmin, fetchObj).subscribe((fetchRes: any) => {
              const data = fetchRes?.data?.data || fetchRes?.data;
              const school = (Array.isArray(data) && data.length > 0) ? data[0] : (data && !Array.isArray(data) ? data : null);
              if (school && (school._id === idToFetch || school._id === schoolIdStr)) {
                this.addSchoolOptionIfMissing(school);
                this.profileSchoolObj = school;
                setTimeout(() => {
                  this.personalInformation.get('schoolId')?.patchValue(school._id, { emitEvent: false });
                  this.cdr.detectChanges();
                }, 50);
              }
            });
          }
        }
        if (this.educationLevelList.length > 0) {
          const eduControl = this.personalInformation.get('educationLevel');
          if (eduControl) {
            const currentVal = eduControl.value;
            const idToSet = this.profileEducationLevel;
            if (currentVal !== idToSet && this.educationLevelList.some((l: any) => l._id == idToSet)) {
              if (eduControl.disabled) eduControl.setValue(idToSet, { emitEvent: false }); else eduControl.patchValue(idToSet);
              if (this.useNgMultiForEducation()) this.initEducationNgModelFromForm();
              this.updateCalendarRestrictions(idToSet);
            }
          }
        }

        this.disableUserRole(res.data.role);
      }
    });
  }

  disableUserRole(role) {
    this.api.loaderOn(true);
    let obj: any = {};
    obj.sportType = this.sportType
    obj.gender = this.currentUser.gender == 'boy' ? 'boy' : 'girl';
    this.api.getData(this.api.apiUrl.disableUserRole, obj).subscribe((resp: any) => {
      this.disableUserRoleArr = resp.data.roles.filter((res: any) => {
        return res.role === role
      });
      if (this.disableUserRoleArr && this.disableUserRoleArr.length > 0) {
        this.isPermissionsKeys(this.disableUserRoleArr);
      }
    });
  }

  isPermissionsKeys(permissionKeysType) {
    this.permissionKeyList = permissionKeysType[0].isRegEligibleKeys;
    const fieldMap = {
      isSubEduAdmin: ['subEducationAdminId'],
      isOffice: ['officeId', 'schoolTypeId', 'schoolId']
    };

    const role = permissionKeysType[0].role;
    const excludedRoles = [
      'referee',
      'sela_media_co',
      'sela_reg_tech_co',
      'technical_co',
      'sela_co',
      'sela_reg_co',
      'scouter',
      'worker',
      'keeper'
    ];

    // Fetch operationRquirement if not already available
    if (!this.operationRquirement) {
      this.fetchOperationRequirementSync();
    }

    // Check if operationRquirement > allowToUpdateProfileAtHome > true and role is play_ground_co
    const canUpdateProfileAtHome = this.operationRquirement?.allowToUpdateProfileAtHome === true;
    const isPlayGroundCo = this.currentUser.role === 'play_ground_co';
    const shouldEnableFieldsForPlayGroundCo = canUpdateProfileAtHome && isPlayGroundCo;

    // Check for isAllowedAllEducationLevel for sela_reg_co role
    const forceAllEducationLevel = role === 'sela_reg_tech_co';
    const allowAllEducationLevel = role === 'sela_reg_co' &&
      this.permissionKeyList && this.permissionKeyList.isAllowedAllEducationLevel === true;

    if (forceAllEducationLevel || allowAllEducationLevel) {
      this.isAllEducationLevelSelected = true;

      // Update education level list if it's already populated - same pattern as sub education admin
      if (this.educationLevelList && this.educationLevelList.length > 0) {
        const shouldShowAllOption = this.isAllEducationLevelSelected === true &&
          (this.currentUser.role === 'sela_reg_co' || this.currentUser.role === 'sela_reg_tech_co' || this.currentUser.role === 'worker' || this.currentUser.role === 'keeper');

        if (shouldShowAllOption) {
          const allOptionExists = this.educationLevelList.some((level: any) => level._id === 'ALL');

          if (!allOptionExists) {
            // Add "All" option at the beginning of the array - use same property names as template expects
            const allOption = {
              _id: 'ALL',
              en: 'All Age Groups',
              ar: 'جميع الفئات العمرية',
              admin_en: 'All Age Groups',
              admin_ar: 'جميع الفئات العمرية'
            };
            this.educationLevelList = [allOption, ...this.educationLevelList];

            // Set "All" as default value - use immediate sync approach
            const educationLevelControl = this.personalInformation.get('educationLevel');
            if (educationLevelControl) {
              // Special case: Don't disable if play_ground_co and allowToUpdateProfileAtHome is true
              if (!shouldEnableFieldsForPlayGroundCo) {
                // Ensure control is enabled first
                if (educationLevelControl.disabled) {
                  educationLevelControl.enable();
                }

                // Set value immediately - don't wait
                educationLevelControl.setValue('ALL', { emitEvent: false });

                // Use setTimeout with 0 to ensure Angular change detection runs
                setTimeout(() => {
                  // Now disable after value is set
                  setTimeout(() => {
                    educationLevelControl.disable({ emitEvent: false });
                  }, 100);
                }, 0);
              }
            }
          }
        }
      }
    } else {
      // Only reset flag if role is neither sela_reg_co nor sela_reg_tech_co
      if (role !== 'sela_reg_co' && role !== 'sela_reg_tech_co') {
        this.isAllEducationLevelSelected = false;
      }
    }

    Object.entries(fieldMap).forEach(([permissionKey, controlNames]) => {
      const isAllowed = !!this.permissionKeyList[permissionKey];

      controlNames.forEach(name => {
        const control = this.personalInformation.get(name);
        if (!control) return;

        // Special case: If play_ground_co and allowToUpdateProfileAtHome is true, 
        // don't disable school fields (schoolTypeId, schoolId) even if isOffice permission is false
        const isSchoolField = name === 'schoolTypeId' || name === 'schoolId';
        if (isSchoolField && shouldEnableFieldsForPlayGroundCo) {
          // Don't disable school fields for play_ground_co when allowToUpdateProfileAtHome is true
          // Ensure they are enabled
          control.enable();
          // Validators will be set below
        } else if (!isAllowed) {
          // Always disable if permission key is false (for other cases)
          control.disable();
          control.clearValidators();
          control.updateValueAndValidity();
          return;
        }

        // Special case: skip required validator for excluded roles
        if (excludedRoles.includes(role) && (name === 'schoolTypeId' || name === 'schoolId')) {
          control.clearValidators();
        } else if (name === 'subEducationAdminId') {
          // Make subEducationAdminId optional for athletic and taekwondo
          if (this.isTaekwondoAthletic()) {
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

    // After all permission checks, ensure fields are enabled for play_ground_co if conditions are met
    if (shouldEnableFieldsForPlayGroundCo) {
      const fieldsToEnable = ['educationAdminId', 'subEducationAdminId', 'educationLevel', 'schoolTypeId', 'schoolId'];
      fieldsToEnable.forEach(fieldName => {
        const control = this.personalInformation.get(fieldName);
        if (control) {
          control.enable();
        }
      });
    }
  }

  /**
   * Synchronously fetch operationRquirement (for use in isPermissionsKeys)
   * Note: This is a simplified version that tries to get it from storage or makes a quick API call
   */
  private fetchOperationRequirementSync(): void {
    // Do not fetch school/v1/profile-based operationRquirement for individual players
    if (this.currentUser?.role === 'individual_player') {
      return;
    }
    // Try to get from profile if already loaded
    let obj: any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res?.status === 200 && res?.data) {
        if (res?.data?.operationRquirement && Array.isArray(res.data.operationRquirement) && res.data.operationRquirement.length > 0) {
          this.operationRquirement = res.data.operationRquirement[0];
        } else {
          this.operationRquirement = null;
        }
      }
    });
  }



  updatePersonalInfConfirm(template: any, otpTemplate?: any) {
    if (this.sportType !== 'football') {
      const control = this.personalInformation.get('subEducationAdminId');

      control?.setValue('');            // clear input
      control?.setValidators([]);       // empty validator
      control?.updateValueAndValidity();
    }

    // Check if role is team_manager, technical_co, or sela_co and schoolId is empty or ""
    if (this.currentUser.role === 'team_manager' || this.currentUser.role === 'technical_co' || this.currentUser.role === 'sela_co') {
      const schoolIdControl = this.personalInformation.get('schoolId');
      const schoolIdValue = schoolIdControl?.value;

      if (!schoolIdValue || schoolIdValue === '' || schoolIdValue === null || schoolIdValue === undefined) {
        // Set required validator using custom validator that explicitly checks for empty strings
        schoolIdControl?.setValidators([this.schoolIdRequiredValidator.bind(this)]);
        schoolIdControl?.updateValueAndValidity();
        schoolIdControl?.markAsTouched();
        schoolIdControl?.markAsDirty();
        // Trigger change detection to ensure error message displays
        this.cdr.detectChanges();
        // Don't open modal, return early
        this.api.toastr.error(this.api.currentLanguage == 'en' ? 'School name is required' : 'يجب أن يكون لديك اسم مدرسة محدد');
        return;
      }
    }

    // Ensure schoolId validators are set before validation check
    this.updateSchoolNameRequired();

    if (this.api.isFormValid(this.personalInformation)) {
      console.log('this.personalInformation', this.personalInformation.value);
      // Check if phone number has changed
      const currentPhoneObj = this.personalInformation.get('phoneObj')?.value;
      const phoneChanged = this.hasPhoneNumberChanged(currentPhoneObj);
      if (phoneChanged && otpTemplate) {
        // Phone number has changed - show OTP modal and send OTP
        this.sendMobileNoOtp(otpTemplate, template);
      } else {
        // Phone number unchanged - proceed with normal confirmation flow (no OTP)
        this.api.showModal(template, 'dialog-centered');
        jQuery('.fade').addClass('open-contractZoom');
      }
    }
  }

  /**
   * Check if phone number has changed from original
   * Returns true only if phone number has actually changed
   */
  private hasPhoneNumberChanged(currentPhoneObj: any): boolean {
    // If original phone number is not set, consider it as no change (first time load)
    if (!this.originalPhoneNumber) {
      return false;
    }

    // If current phone is not set but original was, consider it changed
    if (!currentPhoneObj) {
      return true;
    }

    // Helper function to extract phone number digits from various formats
    const getPhoneDigits = (phoneObj: any): string => {
      if (!phoneObj) return '';

      // Try multiple fields to get the phone number (in order of preference)
      let phoneStr = '';

      // Check e164Number first (most reliable format)
      if (phoneObj.e164Number) {
        phoneStr = phoneObj.e164Number;
      } else if (phoneObj.internationalNumber) {
        phoneStr = phoneObj.internationalNumber;
      } else if (phoneObj.number) {
        phoneStr = phoneObj.number;
      } else if (phoneObj.nationalNumber) {
        phoneStr = phoneObj.nationalNumber;
      }

      // Remove all non-digit characters for comparison
      return phoneStr.replace(/\D/g, '');
    };

    // Get phone number digits from both objects
    const originalDigits = getPhoneDigits(this.originalPhoneNumber);
    const currentDigits = getPhoneDigits(currentPhoneObj);
    // If both are empty, no change
    if (!originalDigits && !currentDigits) {
      return false;
    }

    // If one is empty and the other has value, it's a change
    if ((!originalDigits && currentDigits) || (originalDigits && !currentDigits)) {
      return true;
    }

    // Compare phone number digits - they must be exactly the same
    const numberChanged = originalDigits !== currentDigits;

    // If phone digits are different, it's definitely changed
    if (numberChanged) {
      return true;
    }

    // Phone digits are the same, now check country code and dial code
    // Get country codes and dial codes for comparison
    const originalCountryCode = (this.originalPhoneNumber.countryCode || '').toLowerCase().trim();
    const currentCountryCode = (currentPhoneObj.countryCode || '').toLowerCase().trim();

    const originalDialCode = (this.originalPhoneNumber.dialCode || '').replace(/\+/g, '').trim();
    const currentDialCode = (currentPhoneObj.dialCode || '').replace(/\+/g, '').trim();

    // Compare country codes - only if both have values
    const countryChanged = originalCountryCode &&
      currentCountryCode &&
      originalCountryCode !== currentCountryCode;

    // Compare dial codes - only if both have values
    const dialCodeChanged = originalDialCode &&
      currentDialCode &&
      originalDialCode !== currentDialCode;

    // If phone digits are the same but country or dial code changed, it's still a change
    // Otherwise, if phone digits are same AND country/dial are same (or both empty), no change
    return countryChanged || dialCodeChanged;
  }

  /**
   * Show alert for phone number change (fallback method)
   */
  private showPhoneChangeAlert(confirmationTemplate: any): void {
    const message = this.api.currentLanguage === 'en'
      ? 'You are changing your phone number. Do you want to continue?'
      : 'أنت تقوم بتغيير رقم هاتفك. هل تريد المتابعة؟';

    if (confirm(message)) {
      // User confirmed, proceed with update
      this.api.showModal(confirmationTemplate, 'dialog-centered');
      jQuery('.fade').addClass('open-contractZoom');
    }
    // If user cancels, do nothing (stay on form)
  }

  /**
   * Send OTP to phone number
   * Only called when phone number has actually changed
   */
  sendMobileNoOtp(otpTemplate: any, confirmationTemplate: any): void {
    // Double-check that phone number has changed before sending OTP
    const currentPhoneObj = this.personalInformation.get('phoneObj')?.value;
    const phoneChanged = this.hasPhoneNumberChanged(currentPhoneObj);

    // If phone hasn't changed, don't send OTP - proceed with normal flow
    if (!phoneChanged) {
      this.api.showModal(confirmationTemplate, 'dialog-centered');
      jQuery('.fade').addClass('open-contractZoom');
      return;
    }

    this.showOtpField = false;
    this.isPhoneVerified = false;
    let obj: any = {};
    let number = this.personalInformation.get('phoneObj')?.value;

    if (!number) {
      // No phone number, can't send OTP
      return;
    }

    let countryCode = number.dialCode;
    let phone = !this.isPhoneVerified
      ? ((number.internationalNumber.startsWith(countryCode)) ? number.internationalNumber.split(countryCode) : number.internationalNumber)
      : number.e164Number.split(countryCode);
    let phoneNo = (number.internationalNumber.startsWith(countryCode)) ? phone[1].replace(/\s/g, '') : number.internationalNumber;
    obj.countryCode = countryCode;
    obj.phone = phoneNo;
    obj.flag = 'signUp'; // Different flag for profile update
    this.mobNo = countryCode + ' ' + phoneNo;
    this.api.loaderOn(true);
    this.api.putData(this.api.apiUrl.sendOTP, obj).subscribe(
      (res: any) => {
        this.api.loaderOn(false);
        if (otpTemplate) {
          this.api.showModal(otpTemplate, 'dialog-centered', true);
          jQuery('.fade').addClass('open-contractZoom');
        }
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
        this.api.loaderOn(false);
        // Error handling
      }
    );
    this.form.controls['phoneOtp'].updateValueAndValidity();
  }

  /**
   * Verify OTP and proceed with update
   */
  verifyMobileNoOtp(confirmationTemplate: any): void {
    if (this.api.isFormValid(this.form)) {
      this.isPhoneVerified = false;
      let obj: any = {};
      let number = this.personalInformation.get('phoneObj')?.value;
      let countryCode = number.dialCode;
      let phone = !this.isPhoneVerified
        ? ((number.internationalNumber.startsWith(countryCode)) ? number.internationalNumber.split(countryCode) : number.internationalNumber)
        : number.e164Number.split(countryCode);
      let phoneNo = (number.internationalNumber.startsWith(countryCode)) ? phone[1].replace(/\s/g, '') : number.internationalNumber;
      obj.countryCode = countryCode;
      obj.phone = phoneNo;
      obj.flag = 'signUp';
      obj.otp = this.form.controls['phoneOtp'].value;
      this.api.putData(this.api.apiUrl.verifyOTP, obj).subscribe(
        (res: any) => {
          this.isPhoneVerified = true;
          this.api.hideModal();
          // Proceed with normal confirmation after OTP verification
          this.api.showModal(confirmationTemplate, 'dialog-centered');
          jQuery('.fade').addClass('open-contractZoom');
          this.api.toastr.success(
            this.api.currentLanguage == 'en' ? res.message.en : res.message.ar
          );
          this.timeLeft = 0;
        },
        (error) => {
          // Error handling
        }
      );
    }
  }

  /**
   * Start OTP countdown timer
   */
  startTimer(): void {
    this.timeLeft = 240;
    this.resendBtn = false;
    this.countDown = '';
    clearInterval(this.interval);
    this.interval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.showOtpField = false;
        this.resendBtn = true;
        clearInterval(this.interval);
      }
      let totalSeconds = this.timeLeft;
      let hours: any = Math.floor(totalSeconds / 3600);
      totalSeconds %= 3600;
      let minutes: any = Math.floor(totalSeconds / 60);
      let seconds: any = totalSeconds % 60;

      minutes = String(minutes).padStart(2, '0');
      hours = String(hours).padStart(2, '0');
      seconds = String(seconds).padStart(2, '0');
      this.countDown = minutes + ':' + seconds;
    }, 1000);
  }

  /**
   * Edit phone number in OTP modal
   */
  editPhoneNoInOTP(): void {
    this.editPhone_no = true;
    this.showOtpField = false;
    this.editPhoneNo.controls['phone'].patchValue(
      this.personalInformation.get('phoneObj')?.value
    );
  }

  /**
   * Edit and verify new phone number
   */
  editAndVerifyPhoneNo(otpTemplate: any, confirmationTemplate: any): void {
    if (this.api.isFormValid(this.editPhoneNo)) {
      // Update phone in main form
      this.personalInformation.get('phoneObj')?.patchValue(
        this.editPhoneNo.controls['phone'].value
      );
      // Send OTP to new number
      this.sendMobileNoOtp(otpTemplate, confirmationTemplate);
    }
  }

  afterConfirm(event: any) {
    this.updatePersonalInfo();
  }

  ngOnDestroy(): void {
    // Clear interval if running
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  updatePersonalInfo() {
    // Use getRawValue() to include disabled fields in the PUT request
    let obj = {
      ...this.personalInformation.getRawValue(),
      idType: this.selectedChoiceValue,
      gorginaDOB: this.gorginaDOB,
      hijeriDOB: this.hijeriDOB,
      convertedDOB: this.convertedDOB,
      phone: this.personalInformation.get('phone')?.value,
    };
    obj.schoolType = this.personalInformation.get('schoolTypeId')?.value
    delete obj.schoolTypeId
    if (this.currentUser.role !== 'scouter') {
      delete obj.email;
    }

    // Remove empty strings, null, and undefined values
    if (!obj.schoolType || obj.schoolType === '') {
      delete obj.schoolType
    }
    if (!obj.schoolId || obj.schoolId === '') {
      delete obj.schoolId
    }
    if (!obj.officeId || obj.officeId === '') {
      delete obj.officeId
    }
    let nationalityObj: any = {}
    if (this.personalInformation.get('iqamaNationality')?.value) {
      nationalityObj = this.nationalitiesArray.find((obj) => obj.code == this.personalInformation.get('iqamaNationality')?.value)
      obj.iqamaNationality = [{
        code: nationalityObj?.code,
        name: nationalityObj?.name,
        name_ar: nationalityObj?.name_ar
      }]
    }
    // Explicit check for school name selection when required/visible
    if (this.shouldRequireSchoolName() && !this.personalInformation.get('schoolId')?.value) {
      this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Please select school name' : 'يرجى اختيار اسم المدرسة');
      return;
    }

    if (this.api.isFormValid(this.personalInformation)) {
      if (this.saudiIdAlreadyExist || this.iqamaIdAlreadyExist) {
        return
      }

      // Remove empty strings, null, and undefined values
      if (!obj.club || obj.club === '') {
        delete obj.club;
      }
      if (!obj.education || obj.education === '') {
        delete obj.education;
      }

      // Don't send subEducationAdminId when field is hidden (taekwondo/athletic for listed roles) or "ALL" for sela_reg_co
      // getRawValue() already includes disabled fields, so educationAdminId, subEducationAdminId, and educationLevel are included
      const subEducationAdminId = this.personalInformation.get('subEducationAdminId')?.value;
      if (!this.shouldShowSubEducationAdminField() ||
        (subEducationAdminId === 'ALL' &&
          this.isAllSubEducationAdminSelected === true &&
          this.currentUser.role === 'sela_reg_co' &&
          this.sportType === 'football')) {
        delete obj.subEducationAdminId;
      }

      const isEducationLevelVisible = this.api.allowedRolesForEduLevels.includes(this.currentUser.role);
      const educationLevelValue = this.personalInformation.get('educationLevel')?.value;

      // Don't send educationLevel if the field is hidden
      if (!isEducationLevelVisible) {
        delete obj.educationLevel;
      } else if (educationLevelValue === 'ALL' &&
        this.isAllEducationLevelSelected === true &&
        this.currentUser.role === 'sela_reg_co') {
        // Don't send "ALL" for sela_reg_co when flag is enabled
        delete obj.educationLevel;
      } else if (educationLevelValue) {
        // If using ng-multiselect, prefer its selected IDs
        const educationLevels = this.useNgMultiForEducation()
          ? (Array.isArray(this.educationLevelNgModel) ? this.educationLevelNgModel.map((x: any) => x?._id).filter(Boolean) : [])
          : (Array.isArray(educationLevelValue) ? educationLevelValue : [educationLevelValue]);

        const containsOnlyAll = educationLevels.length === 1 && educationLevels[0] === 'ALL';
        const containsAllValue = educationLevels.includes('ALL');

        if (containsAllValue) {
          delete obj.educationLevel;
        } else {
          obj.educationLevel = educationLevels;
        }
      } else {
        delete obj.educationLevel;
      }

      // Handle fieldId for field coordinator, sela_co, and technical_co - send as sportTypeField object
      let sportTypeFieldObj: any = null;
      if (['play_ground_co', 'sela_co', 'technical_co'].includes(this.currentUser?.role)) {
        const fieldIdValue = this.personalInformation.get('fieldId')?.value;
        if (fieldIdValue) {
          const fieldId = typeof fieldIdValue === 'string' ? fieldIdValue : (fieldIdValue._id || fieldIdValue);
          // Get sport type - use current sportType or default to 'football'
          const sportType = this.sportType || this.currentUser?.currentSportType || 'football';
          // Create sportTypeField object with sportType, _id, and isFieldUpdated properties
          sportTypeFieldObj = {
            sportType: sportType,
            _id: fieldId,
            isFieldUpdated: true
          };
        }
        // Remove fieldId from personalInformation object
        delete obj.fieldId;
      } else {
        delete obj.fieldId;
      }

      // Remove all null, undefined, and empty string values from the object
      Object.keys(obj).forEach(key => {
        const value = obj[key];

        // Remove null, undefined, or empty string
        if (value === null || value === undefined || value === '') {
          delete obj[key];
          return;
        }

        // Remove empty arrays
        if (Array.isArray(value) && value.length === 0) {
          delete obj[key];
          return;
        }

        // Handle empty objects, but preserve objects with specific structure (like profileImage, idProofCopy)
        // These objects have { original: '', thumbnail: '' } structure which should be preserved if they exist
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          const keys = Object.keys(value);
          // Only delete if it's a completely empty object
          // Don't delete objects that have keys but empty values (like {original: '', thumbnail: ''})
          if (keys.length === 0) {
            delete obj[key];
          } else {
            // Clean nested objects - remove null/undefined/empty values from nested objects
            keys.forEach(nestedKey => {
              if (value[nestedKey] === null || value[nestedKey] === undefined || value[nestedKey] === '') {
                delete value[nestedKey];
              }
            });
            // If after cleaning, the object is empty, delete it
            if (Object.keys(value).length === 0) {
              delete obj[key];
            }
          }
        }
      });

      this.btnDisabled = true;

      // Prepare request payload
      const requestPayload: any = { personalInformation: obj };

      // Add sportTypeField as separate object if fieldId exists
      if (sportTypeFieldObj) {
        requestPayload.sportTypeField = sportTypeFieldObj;
      }

      this.api
        .putData(this.api.apiUrl.update, requestPayload)
        .subscribe((resp) => {
          if (resp.status == 200) {
            this.api.toastr.success(this.api.currentLanguage == 'en' ? resp.message.en : resp.message.ar);
            this.btnDisabled = false;
            // Fetch updated profile and save to storage
            this.refreshProfileAndSave();
            this.afterSubmit.emit("change")
            jQuery('.fade').remove();
          }
        });
    }

  }

  refreshProfileAndSave(): void {
    // Fetch updated profile from API and save to storage
    let obj: any = {};
    // For individual_player use individualProfile; others use school profile
    const apiUrl = this.currentUser?.role === 'individual_player'
      ? this.api.apiUrl.individualProfile
      : this.api.apiUrl.profile;
    this.api.getData(apiUrl, obj).subscribe((res: any) => {
      if (res.status === 200) {
        // Save updated user data to storage
        this.storageService.saveUser(res.data);
        // Update currentUser reference
        this.currentUser = res.data;

        // Re-patch the school value if it exists in the updated profile
        // This ensures the dropdown shows the updated value when the popup is reopened
        if (res.data.schoolId) {
          // Store the school object for patching
          this.profileSchoolObj = res.data.schoolId;
          const targetSchoolId = res.data.schoolId._id || res.data.schoolId;

          // Check if form controls are already set (popup might be open)
          const educationAdminId = this.personalInformation.get('educationAdminId')?.value;
          const subEducationAdminId = this.personalInformation.get('subEducationAdminId')?.value;
          const schoolTypeId = this.personalInformation.get('schoolTypeId')?.value;

          // If schools array is already populated, patch immediately
          if (this.schoolArray && this.schoolArray.length > 0) {
            // Add school to array if missing
            this.addSchoolOptionIfMissing(this.profileSchoolObj);
            // Patch the value
            setTimeout(() => {
              this.personalInformation.get('schoolId')?.patchValue(targetSchoolId);
              this.cdr.detectChanges();
            }, 50);
          } else if (educationAdminId || subEducationAdminId || schoolTypeId) {
            // Form is partially loaded, ensure schools are loaded and then patch
            if (this.api.constants.version == 'v2' && subEducationAdminId) {
              this.getSchoolId(subEducationAdminId, res.data.schoolId);
            } else if (schoolTypeId && res.data.officeId) {
              this.getSchoolId({ value: res.data.officeId._id }, res.data.schoolId);
            } else if (educationAdminId) {
              this.loadSchoolsDirectly(() => {
                this.addSchoolOptionIfMissing(this.profileSchoolObj);
                this.personalInformation.get('schoolId')?.patchValue(targetSchoolId);
                this.cdr.detectChanges();
              });
            }
          }
          // If form is not loaded yet, the value will be patched when getProfile() is called next time
        }

        // Dispatch event to notify other components (like top-nav) about profile update
        window.dispatchEvent(new Event('profileUpdated'));
      }
    });
  }

  disableFormControls() {
    this.fileDisable = true;
    this.choiceDisabled = true;
    this.datePickerDisable = true;
    this.personalInformation.disable();
  }
  enableFormControls(permissionType) {
    this.fileDisable = false;
    this.choiceDisabled = true;
    this.datePickerDisable = false;
    if (this.enableDisableControls == false) {
      this.personalInformation.controls['firstName'].enable();
      this.personalInformation.controls['lastName'].enable();
      this.personalInformation.controls['middleName'].enable();
      this.personalInformation.controls['firstNameArabic'].enable();
      this.personalInformation.controls['middleNameArabic'].enable();
      this.personalInformation.controls['lastNameArabic'].enable();
      this.fileDisable = true;
    } else {
      this.personalInformation.enable();
    }

    this.personalInformation.controls['email'].disable();
    this.personalInformation.controls['saudiId'].disable();
    this.personalInformation.controls['iqamaNationality'].disable();
    this.personalInformation.controls['iqamaId'].disable();
    this.showUpdateButton = true;

    // Ensure schoolId validators are set when form is enabled (especially for team_manager)
    setTimeout(() => {
      this.updateSchoolNameRequired();
      // If role is team_manager, technical_co, or sela_co and schoolId is empty, ensure validator is set
      if (this.currentUser.role === 'team_manager' || this.currentUser.role === 'technical_co' || this.currentUser.role === 'sela_co') {
        const schoolIdControl = this.personalInformation.get('schoolId');
        const schoolIdValue = schoolIdControl?.value;
        if (!schoolIdValue || schoolIdValue === '' || schoolIdValue === null || schoolIdValue === undefined) {
          schoolIdControl?.setValidators([this.schoolIdRequiredValidator.bind(this)]);
          schoolIdControl?.updateValueAndValidity({ emitEvent: false });
        }
      }
    }, 200);
    if (this.currentUser.role == 'worker' || this.currentUser.role == 'keeper') {
      this.personalInformation.controls['educationAdminId'].disable();
      this.personalInformation.controls['subEducationAdminId'].disable();
      // Athletics/taekwondo: education level U15/U18 same as FC – keep editable, do not disable
      if (!this.isTaekwondoAthletic()) {
        this.personalInformation.controls['educationLevel'].disable();
      }
      this.personalInformation.controls['schoolTypeId'].disable();
      this.personalInformation.controls['schoolId'].disable();

    }

    // Profile: Taekwondo/athletic FC, FTC, RC, RTC — education level read-only except internal FC / reporting / technical coordinators
    const taekwondoAthleticEduLevelRoles = PersonalInformationPopupComponent.RC_RTC_FC_FTC_TAEKWONDO_ATHLETIC_ROLES;
    const internalEditableEduTaekwondo =
      PersonalInformationPopupComponent.INTERNAL_ROLES_EDITABLE_EDUCATION_LEVEL_TAEKWONDO.includes(this.currentUser?.role);
    if (this.isTaekwondoAthletic() && taekwondoAthleticEduLevelRoles.includes(this.currentUser?.role) && !internalEditableEduTaekwondo) {
      this.personalInformation.controls['educationLevel'].disable();
    }

    if (this.currentUser.role == 'play_ground_co') {
      this.personalInformation.controls['schoolId'].disable();
      // Disable fieldId for play_ground_co
      this.personalInformation.controls['fieldId'].disable();
    }

    // Enable fieldId for sela_co and technical_co roles
    if (this.currentUser.role == 'sela_co' || this.currentUser.role == 'technical_co') {
      this.personalInformation.controls['fieldId'].enable();
    }

    // Always disable school fields - they cannot be edited
    // this.personalInformation.controls['schoolTypeId'].disable();
    // this.personalInformation.controls['schoolId'].disable();

    // Fetch operationRquirement if not already available, then enable fields
    if (!this.operationRquirement) {
      this.fetchOperationRequirement(() => {
        // Callback after operationRquirement is fetched - enable fields
        this.enableFieldsForPlayGroundCo();
        // Make sure education dropdown stays populated and selection preserved
        setTimeout(() => {
          if ((!this.educationLevelListForDropdown || this.educationLevelListForDropdown.length === 0) && this.educationLevelList) {
            this.buildEducationLevelDropdownList();
          }
          this.initEducationNgModelFromForm();
        }, 0);
      });
    } else {
      // operationRquirement already available, enable fields immediately
      this.enableFieldsForPlayGroundCo();
      setTimeout(() => {
        if ((!this.educationLevelListForDropdown || this.educationLevelListForDropdown.length === 0) && this.educationLevelList) {
          this.buildEducationLevelDropdownList();
        }
        this.initEducationNgModelFromForm();
      }, 0);
    }
  }

  /**
   * Enable fields for play_ground_co when allowToUpdateProfileAtHome is true
   */
  private enableFieldsForPlayGroundCo(): void {
    const lockedEducationRoles = ['sela_reg_co', 'play_ground_co', 'sela_reg_tech_co'];

    // Check if operationRquirement > allowToUpdateProfileAtHome > true and role is play_ground_co
    const canUpdateProfileAtHome = this.operationRquirement?.allowToUpdateProfileAtHome === true;
    const isPlayGroundCo = this.currentUser.role === 'play_ground_co';
    const shouldEnableFieldsForPlayGroundCo = canUpdateProfileAtHome && isPlayGroundCo;

    // Disable education admin only for play_ground_co with athletic/taekwondo (technical_co may edit main education)
    const shouldDisableEduAdminForFieldCo = this.currentUser.role === 'play_ground_co' && this.isTaekwondoAthletic();

    // If role is among lockedEducationRoles, disable education admin, sub edu admin, and education level
    if (lockedEducationRoles.includes(this.currentUser.role)) {
      // Special case: If play_ground_co and allowToUpdateProfileAtHome is true, enable these fields
      if (shouldEnableFieldsForPlayGroundCo) {
        // Enable education admin only if not play_ground_co with athletic/taekwondo
        if (shouldDisableEduAdminForFieldCo) {
          this.personalInformation.controls['educationAdminId'].disable();
        } else {
          this.personalInformation.controls['educationAdminId'].enable();
        }

        // Enable sub education admin
        this.personalInformation.controls['subEducationAdminId'].enable();

        // Enable education level (Taekwondo/athletic: keep read-only for regional/worker/keeper; internal FC / sela_co / technical_co edit)
        const isTaekwondoAthleticEduRolesProfile = this.isTaekwondoAthletic() &&
          PersonalInformationPopupComponent.RC_RTC_FC_FTC_TAEKWONDO_ATHLETIC_ROLES.includes(this.currentUser.role);
        const internalEditableEduTaekwondo =
          PersonalInformationPopupComponent.INTERNAL_ROLES_EDITABLE_EDUCATION_LEVEL_TAEKWONDO.includes(this.currentUser.role);
        if (!isTaekwondoAthleticEduRolesProfile || internalEditableEduTaekwondo) {
          this.personalInformation.controls['educationLevel'].enable();
        }
      } else {
        // Disable education admin
        this.personalInformation.controls['educationAdminId'].disable();

        // Always disable education level for locked roles
        const educationLevel = this.personalInformation.get('educationLevel')?.value;
        const shouldPatchAllEducationLevel = (this.currentUser.role === 'sela_reg_co' && this.isAllEducationLevelSelected === true) ||
          this.currentUser.role === 'sela_reg_tech_co';
        if (shouldPatchAllEducationLevel) {
          if (educationLevel !== 'ALL') {
            this.personalInformation.controls['educationLevel'].patchValue('ALL');
          }
        }
        this.personalInformation.controls['educationLevel'].disable();

        // Always disable subEducationAdminId for locked roles
        const subEducationAdminId = this.personalInformation.get('subEducationAdminId')?.value;
        const shouldPatchAllSubEdu = this.currentUser.role === 'sela_reg_co' &&
          this.isAllSubEducationAdminSelected === true &&
          this.sportType === 'football';
        if (shouldPatchAllSubEdu) {
          if (subEducationAdminId !== 'ALL') {
            this.personalInformation.controls['subEducationAdminId'].patchValue('ALL');
          }
        }
        this.personalInformation.controls['subEducationAdminId'].disable();
      }
    } else {
      // Disable education admin only for play_ground_co with athletic/taekwondo (technical_co may edit)
      if (shouldDisableEduAdminForFieldCo) {
        const eduAdminControl = this.personalInformation.get('educationAdminId');
        if (eduAdminControl) {
          eduAdminControl.disable();
        }
      }

      if (!this.permissionKeyList.isSubEduAdmin || !this.shouldShowSubEducationAdminField()) {
        this.personalInformation.controls['subEducationAdminId'].disable();
      } else {
        // Check if "ALL" is patched for sela_reg_co role, keep it disabled
        const subEducationAdminId = this.personalInformation.get('subEducationAdminId')?.value;
        if (subEducationAdminId === 'ALL' &&
          this.isAllSubEducationAdminSelected === true &&
          this.currentUser.role === 'sela_reg_co' &&
          this.sportType === 'football') {
          this.personalInformation.controls['subEducationAdminId'].disable();
        }
      }
    }

    if (this.currentUser.role === 'play_ground_co') {
      this.enforceRequiredFieldsForPlaygroundRole();
    }

    if (!this.permissionKeyList.isOffice) {
      this.personalInformation.controls['officeId'].disable();
    }

    // Enable Education administration and Sub city education administration for play_ground_co
    // when allowToUpdateProfileAtHome is true (similar to School type and School name)
    // This MUST be done after all other disable logic to ensure they stay enabled
    if (shouldEnableFieldsForPlayGroundCo) {
      // Enable education admin - ensure it's enabled even if it was disabled by permission logic
      // But disable for play_ground_co with athletic/taekwondo (technical_co may edit)
      const eduAdminControl = this.personalInformation.get('educationAdminId');
      if (eduAdminControl) {
        if (shouldDisableEduAdminForFieldCo) {
          eduAdminControl.disable();
        } else {
          eduAdminControl.enable();
        }
      }

      // Enable sub education admin only when field is shown (not hidden for athletic/taekwondo roles)
      const subEduAdminControl = this.personalInformation.get('subEducationAdminId');
      if (subEduAdminControl && this.shouldShowSubEducationAdminField()) {
        subEduAdminControl.enable();
      }
    }

    const schoolLockRoles = ['play_ground_co', 'sela_reg_tech_co', 'sela_reg_co'];
    if (schoolLockRoles.includes(this.currentUser.role)) {
      // Special case: If play_ground_co and allowToUpdateProfileAtHome is true, enable school fields
      if (shouldEnableFieldsForPlayGroundCo) {
        // Enable school type - ensure it's enabled even if it was disabled by permission logic
        const schoolTypeControl = this.personalInformation.get('schoolTypeId');
        if (schoolTypeControl) {
          schoolTypeControl.enable();
        }

        // Enable school name - ensure it's enabled even if it was disabled by permission logic
        const schoolNameControl = this.personalInformation.get('schoolId');
        if (schoolNameControl) {
          schoolNameControl.enable();
        }
      } else {
        this.lockSchoolFieldsWhenPatched();
      }
    }

    // Final step: Re-enable fields for play_ground_co if conditions are met (after all other logic)
    // This ensures fields stay enabled even if other logic tried to disable them
    if (shouldEnableFieldsForPlayGroundCo) {
      setTimeout(() => {
        // Enable education admin, but disable for play_ground_co with athletic/taekwondo (technical_co may edit)
        const eduAdminControl = this.personalInformation.get('educationAdminId');
        if (eduAdminControl) {
          if (shouldDisableEduAdminForFieldCo) {
            eduAdminControl.disable();
          } else {
            eduAdminControl.enable();
          }
        }

        // Enable sub education admin
        const subEduAdminControl = this.personalInformation.get('subEducationAdminId');
        if (subEduAdminControl) {
          subEduAdminControl.enable();
        }

        // Enable education level (Taekwondo/athletic: internal FC / sela_co / technical_co stay editable)
        const eduLevelControl = this.personalInformation.get('educationLevel');
        const keepEduLevelDisabled = this.isTaekwondoAthletic() &&
          PersonalInformationPopupComponent.RC_RTC_FC_FTC_TAEKWONDO_ATHLETIC_ROLES.includes(this.currentUser?.role) &&
          !PersonalInformationPopupComponent.INTERNAL_ROLES_EDITABLE_EDUCATION_LEVEL_TAEKWONDO.includes(this.currentUser?.role);
        if (eduLevelControl && !keepEduLevelDisabled) {
          eduLevelControl.enable();
        }

        // Enable school type
        const schoolTypeControl = this.personalInformation.get('schoolTypeId');
        if (schoolTypeControl) {
          schoolTypeControl.enable();
        }

        // Enable school name
        const schoolNameControl = this.personalInformation.get('schoolId');
        if (schoolNameControl) {
          schoolNameControl.enable();
        }
      }, 100);
    }
    // After toggling enable/disable states, refresh ng-multiselect mapping/selection
    setTimeout(() => {
      if ((!this.educationLevelListForDropdown || this.educationLevelListForDropdown.length === 0) && this.educationLevelList) {
        this.buildEducationLevelDropdownList();
      }
      this.initEducationNgModelFromForm();
    }, 120);

    // Locked FC + internal (non–taekwondo/athletic) FTC: education level must stay read-only (runs after enforceRequiredFieldsForPlaygroundRole)
    this.applyReadOnlyEducationLevelForInternalFcFtc();

    if (this.currentUser?.role === 'scouter') {
      this.applyScouterRestrictedEditMode();
    }
  }

  /**
   * Scouter: only Arabic + English names, club, and email are editable; all other fields (phone, IDs, edu admin, photo, etc.) stay disabled.
   */
  private applyScouterRestrictedEditMode(): void {
    this.fileDisable = true;
    this.choiceDisabled = true;
    this.datePickerDisable = true;
    this.personalInformation.disable();
    const allowed = [
      'firstName', 'middleName', 'lastName',
      'firstNameArabic', 'middleNameArabic', 'lastNameArabic',
      'club', 'email',
    ];
    for (const key of allowed) {
      const c = this.personalInformation.get(key);
      if (c) {
        c.enable({ emitEvent: false });
      }
    }
  }

  /**
   * Field Coordinator (play_ground_co): education level locked on profile unless allowToUpdateProfileAtHome.
   * Field Technical Coordinator (technical_co): same for internal sports (not taekwondo/athletic); taekwondo/athletic keeps editable U15/U18.
   */
  private applyReadOnlyEducationLevelForInternalFcFtc(): void {
    const edu = this.personalInformation.get('educationLevel');
    if (!edu) {
      return;
    }
    const home = this.operationRquirement?.allowToUpdateProfileAtHome === true;
    const lockedFc = this.currentUser?.role === 'play_ground_co' && !home;
    const internalFtc = this.currentUser?.role === 'technical_co' && !this.isTaekwondoAthletic();
    if (lockedFc || internalFtc) {
      edu.disable({ emitEvent: false });
    }
  }

  /**
   * Fetch operationRquirement from profile API
   */
  private fetchOperationRequirement(callback?: () => void): void {
    // Do not call school/v1/profile-based operationRquirement for individual players
    if (this.currentUser?.role === 'individual_player') {
      if (callback) {
        callback();
      }
      return;
    }
    let obj: any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res?.status === 200 && res?.data) {
        if (res?.data?.operationRquirement && Array.isArray(res.data.operationRquirement) && res.data.operationRquirement.length > 0) {
          this.operationRquirement = res.data.operationRquirement[0];
        } else {
          this.operationRquirement = null;
        }
        // Call callback if provided (to enable fields after fetch completes)
        if (callback) {
          callback();
        }
      } else {
        this.operationRquirement = null;
        if (callback) {
          callback();
        }
      }
    });
  }

  private lockSchoolFieldsWhenPatched(): void {
    const schoolTypeControl = this.personalInformation.get('schoolTypeId');
    const schoolNameControl = this.personalInformation.get('schoolId');

    if (schoolTypeControl && schoolTypeControl.value) {
      schoolTypeControl.disable({ emitEvent: false });
    }

    if (schoolNameControl && schoolNameControl.value) {
      schoolNameControl.disable({ emitEvent: false });
    }
  }

  private enforceRequiredFieldsForPlaygroundRole(): void {
    const fieldNames = [
      'educationAdminId',
      'subEducationAdminId',
      'schoolTypeId',
      'schoolId',
      'educationLevel'
    ];

    // Make subEducationAdminId optional for athletic/taekwondo
    fieldNames.forEach((name) => {
      const control = this.personalInformation.get(name);
      if (!control) {
        return;
      }

      // FC: education level is locked on profile unless allowToUpdateProfileAtHome — never force-enable it here
      // (otherwise locked FC briefly shows an editable dropdown when value is empty or still loading).
      if (name === 'educationLevel' && this.currentUser?.role === 'play_ground_co') {
        const canUpdateProfileAtHome = this.operationRquirement?.allowToUpdateProfileAtHome === true;
        if (!canUpdateProfileAtHome) {
          return;
        }
      }

      // Skip required validator for subEducationAdminId if sportType is athletic or taekwondo
      if (name === 'subEducationAdminId' && this.isTaekwondoAthletic()) {
        return;
      }

      const value = control.value;
      const isValueMissing =
        value === null ||
        value === undefined ||
        value === '' ||
        (Array.isArray(value) && value.length === 0);

      if (isValueMissing) {
        control.enable({ emitEvent: false });
        control.addValidators(Validators.required);
        control.updateValueAndValidity({ emitEvent: false });
      }
    });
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
        this.nationalitiesArrayAll = tempArr;
      });
  }
  getMinDate() {
    // Get current sport type and role from registration steps
    const sport = this.reg_steps?.sports_type || this.sportType;
    const role = this.reg_steps?.role || '';
    const isAthleticOrTaekwondo = this.isTaekwondoAthleticMode || sport === 'athletic' || sport === 'taekwondo';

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

  /**
   * Force DOB calendar years by U15/U18: U15 = 2010–2014, U18 = 2007–2012.
   * Returns true if level name/id indicates U15 or U18 and ranges were applied.
   */
  private applyU15U18CalendarForce(level: any): boolean {
    if (!level) return false;
    const name = String(
      level.admin_en || level.admin_ar || level.en || level.ar || level._id || ''
    ).toUpperCase();
    const isU18 = name.includes('U18');
    const isU15 = name.includes('U15');
    if (isU18) {
      this.minGreg = { year: 2007, month: 1, day: 1 };
      this.maxGreg = { year: 2012, month: 12, day: 31 };
      this.minHijri = { year: 1428, month: 1, day: 1 };
      this.maxHijri = { year: 1433, month: 12, day: 30 };
      return true;
    }
    if (isU15) {
      this.minGreg = { year: 2010, month: 1, day: 1 };
      this.maxGreg = { year: 2014, month: 12, day: 31 };
      this.minHijri = { year: 1431, month: 1, day: 1 };
      this.maxHijri = { year: 1436, month: 12, day: 30 };
      return true;
    }
    return false;
  }

  /**
   * Update DOB calendar year restrictions based on selected education level's age group.
   * U15: 2010–2014, U18: 2007–2012 (forced when level name contains U15/U18).
   */
  updateCalendarRestrictions(educationLevelId: string): void {
    if (!educationLevelId || educationLevelId === 'ALL') {
      return;
    }

    const applyAgeGroupRestrictions = (level: any): boolean => {
      if (!level?.ageGroup || !Array.isArray(level.ageGroup) || level.ageGroup.length === 0) {
        return false;
      }
      const ageGroup = level.ageGroup[0];
      if (ageGroup.minGregorianYear != null && ageGroup.maxGregorianYear != null) {
        this.minGreg = {
          year: ageGroup.minGregorianYear,
          month: 1,
          day: 1
        };
        this.maxGreg = {
          year: ageGroup.maxGregorianYear,
          month: 12,
          day: 31
        };
      }
      if (ageGroup.minYear != null && ageGroup.maxYear != null) {
        this.minHijri = {
          year: ageGroup.minYear,
          month: 1,
          day: 1
        };
        this.maxHijri = {
          year: ageGroup.maxYear,
          month: 12,
          day: 30
        };
      }
      return true;
    };

    // Try from current educationLevelList first (from dropDownList)
    if (this.educationLevelList && this.educationLevelList.length > 0) {
      const selectedEducationLevel = this.educationLevelList.find((edu: any) => edu._id === educationLevelId);
      if (selectedEducationLevel) {
        if (applyAgeGroupRestrictions(selectedEducationLevel)) return;
        if (this.applyU15U18CalendarForce(selectedEducationLevel)) return;
      }
    }

    // Fallback: fetch education levels from getEducationLevel API
    const genderParam = (this.currentUser?.gender === 'girl' ? 'girls' : 'boys') as string;
    const sportType = this.sportType || this.currentUser?.currentSportType || 'taekwondo';
    const obj: any = { sportType, gender: genderParam };
    this.api.getData(this.api.apiUrl.getEducationLevel, obj).subscribe((res: any) => {
      if (res?.status !== 200 || !res.data) {
        this.getMinDate();
        return;
      }
      let levels: any[] = [];
      if (Array.isArray(res.data.educationLevel)) {
        levels = res.data.educationLevel;
      } else if (res.data.educationLevels?.[genderParam]) {
        const g = res.data.educationLevels[genderParam];
        levels = Array.isArray(g) ? g : [...(g.primary || []), ...(g.secondary || []), ...(g.highSchool || [])];
      } else if (Array.isArray(res.data)) {
        levels = res.data;
      }
      const levelWithAgeGroup = levels.find((l: any) => l?._id === educationLevelId);
      if (levelWithAgeGroup) {
        if (applyAgeGroupRestrictions(levelWithAgeGroup)) {
          if (this.educationLevelList?.length && levelWithAgeGroup.ageGroup) {
            const idx = this.educationLevelList.findIndex((e: any) => e._id === educationLevelId);
            if (idx !== -1) {
              this.educationLevelList[idx] = { ...this.educationLevelList[idx], ageGroup: levelWithAgeGroup.ageGroup };
            }
          }
          return;
        }
        if (this.applyU15U18CalendarForce(levelWithAgeGroup)) return;
      }
      this.getMinDate();
    }, () => {
      this.getMinDate();
    });
  }

  // getMinDate() {
  //   // For all non-player users editing DOB, restrict to 1970–2008 inclusive.
  //   // (Players have their own DOB limits in their respective components.)
  //   this.minGreg = { year: 1970, month: 1, day: 1 };
  //   this.maxGreg = { year: 2008, month: 12, day: 31 };

  //   // Approximate corresponding Hijri range that fully covers 1970–2008 Gregorian.
  //   // 1970 Gregorian ≈ 1390 Hijri, 2008 Gregorian ≈ 1430 Hijri.
  //   this.minHijri = { year: 1389, month: 1, day: 1 };
  //   this.maxHijri = { year: 1430, month: 12, day: 30 };
  // }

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
    const idValue: any = this.personalInformation.get(type === 'saudi' ? 'saudiId' : 'iqamaId')?.value;
    if (idValue.length <= 10) {
      this.idInput$.next({ type, value: idValue });
    }
  }

  checkIdAlreadyExistence(idValue, type) {
    this.saudiIdAlreadyExist = false
    this.iqamaIdAlreadyExist = false
    if (idValue.length !== 10) return;
    let obj: any = {};
    if (type == 'saudi' && this.personalInformation.controls['saudiId'].hasError('pattern')) {
      return
    }
    if (type == 'iqama' && this.personalInformation.controls['iqamaId'].hasError('pattern')) {
      return
    }
    idValue ? obj.idNumber = idValue : '';
    obj.gender = this.currentUser.gender == 'boy' ? 'boy' : 'girl'
    obj.role = this.currentUser.role;
    if (idValue.length == 10) {
      this.api.getData(this.api.apiUrl.verifyID, obj).subscribe({
        next: (resp) => {
          if (type == 'saudi') {
            this.saudiIdAlreadyExist = false
          } else {
            this.iqamaIdAlreadyExist = false
          }

        }, error: (error) => {
          if (type == 'saudi') {
            this.saudiIdAlreadyExist = true
          } else {
            this.iqamaIdAlreadyExist = true
          }

        }
      })
    }

  }

  eduAdminOfficeSchool(flag: any, id: any) {
    if (typeof id == 'object') {
      id = id._id
    }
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
              this.eduArrayAll = returnedData
            }
            if (flag == 2) {
              this.officArray = returnedData;
              this.officArrayAll = returnedData
            }
            if (flag == 3) {
              this.schoolArray = returnedData;
              this.schoolArrayAll = returnedData
            }
            if (flag == 4) {
              this.fieldsArray = returnedData;
            }
            // !this.eduArray.length ? this.personalInformation.controls['educationAdminId'].disable() : this.personalInformation.controls['educationAdminId'].enable() ;
            // !this.officArray.length ? this.personalInformation.controls['officeId'].disable() : this.personalInformation.controls['officeId'].enable();
            // !this.schoolArray.length ? this.personalInformation.controls['schoolId'].disable() : this.personalInformation.controls['schoolId'].enable();
          }
        }
      }, error: (error) => {
        return error
      }
    })

  }
  deleteImage(imgType) {
    if (imgType == 'idProofCopy') {
      this.personalInformation.get('idProofCopy')?.patchValue({ original: '', thumbnail: '' })
      // Reset isImage to default when file is deleted
      this.isImage = true;
    }

  }

  openPdfInNewTab() {
    // Only open PDF in edit mode (when file is not disabled)
    if (!this.fileDisable) {
      const idProofCopy = this.personalInformation.get('idProofCopy')?.value;
      if (idProofCopy && idProofCopy.original) {
        window.open(idProofCopy.original, '_blank');
      }
    }
  }

  setSchoolType() {
    this.personalInformation.get('schoolTypeId')?.patchValue('')
    this.personalInformation.get('officeId')?.patchValue('')
    this.personalInformation.get('schoolId')?.patchValue('')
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
    this.getOfficeId({ value: '' })
  }
  getSubEducationAdmin(event?: any) {


    this.personalInformation.get('subEducationAdminId')?.patchValue('')
    this.personalInformation.get('schoolTypeId')?.patchValue('')
    // this.personalInformation.get('officeId')?.patchValue('')
    this.personalInformation.get('schoolId')?.patchValue('')

    this.subEduArray = []
    this.subEduArrayAll = []
    this.schoolTypeArray = []
    this.officArray = []
    this.officArrayAll = []
    this.schoolArray = []
    this.schoolArrayAll = []
    let obj: any = {};
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = 'football';
    } else {
      obj.eduAdminId = event.value
    }
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.subEduArray = res.data;
      this.subEduArrayAll = res.data;

      // Check if conditions are met for "All" option
      const shouldShowAllOption = this.isAllSubEducationAdminSelected === true &&
        this.currentUser.role === 'sela_reg_co' &&
        this.sportType === 'football';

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
          this.personalInformation.patchValue({ subEducationAdminId: 'ALL' });

          // Disable the field after patching "All"
          const subEduAdminControl = this.personalInformation.get('subEducationAdminId');
          if (subEduAdminControl) {
            subEduAdminControl.disable();
          }

          // Verify and re-patch if needed
          setTimeout(() => {
            const currentValue = this.personalInformation.get('subEducationAdminId')?.value;
            if (currentValue !== 'ALL') {
              this.personalInformation.patchValue({ subEducationAdminId: 'ALL' });
              const subEduAdminControl2 = this.personalInformation.get('subEducationAdminId');
              if (subEduAdminControl2) {
                subEduAdminControl2.disable();
              }
            }

            // One more check to ensure it's set
            setTimeout(() => {
              const currentValue2 = this.personalInformation.get('subEducationAdminId')?.value;
              if (currentValue2 !== 'ALL') {
                this.personalInformation.patchValue({ subEducationAdminId: 'ALL' });
                const subEduAdminControl3 = this.personalInformation.get('subEducationAdminId');
                if (subEduAdminControl3) {
                  subEduAdminControl3.disable();
                }
              }
            }, 200);
          }, 200);
        }, 200);
      }

      // Load schools directly based on education admin or sub education admin
      this.loadSchoolsDirectly();
      this.updateSchoolNameRequired();

      // Reload field list for field coordinator, sela_co, and technical_co when sub education admin changes
      if (['play_ground_co', 'sela_co', 'technical_co'].includes(this.currentUser?.role)) {
        setTimeout(() => {
          this.getFieldIdList();
        }, 300);
      }
    })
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
  }
  getEducationAdmin() {
    // For taekwondo/athletic: same as registration – pass sportType and, for these sports only,
    // send profile _id as idNo so API can filter education admins by player profile.
    const effectiveSportType = this.sportType || this.storageService.getItem('type') || '';
    const isTaekwondoOrAthletic = effectiveSportType === 'taekwondo' || effectiveSportType === 'athletic';
    const obj: any = isTaekwondoOrAthletic ? { sportType: effectiveSportType } : {};
    if (isTaekwondoOrAthletic) {
      const authUser = this.storageService.getUser();
      const profileId = authUser?._id || authUser?.id;
      if (profileId) {
        obj.idNo = profileId;
      }
    }
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.eduArray = res.data;
      this.eduArrayAll = res.data;
      this.getProfile()

    })
  }
  getOfficeId(event) {
    // For individual_player, do not hit school/v1/educationAdmin with isSchool=true (no office/school lookup needed)
    if (this.currentUser?.role === 'individual_player') {
      return;
    }
    let type = event.value
    this.personalInformation.get('officeId')?.patchValue('')
    this.personalInformation.get('schoolId')?.patchValue('')
    this.officArray = []
    this.officArrayAll = []
    this.schoolArray = []
    this.schoolArrayAll = []
    // Reset pagination variables for school fetching
    this.pageNo = 1;
    this.isLastPage = false;
    this.totalCount = 0;
    let obj: any = {}
    if (this.api.constants.version == 'v2') {
      obj.sportType = 'football';
      obj.system = this.api.constants.system;
    }
    obj.gender = this.currentUser.gender == 'boy' ? 'boys' : 'girls'
    if (type) {
      obj.schoolType = type
    }
    // For non-football sports, always use education admin only
    // For football, check if sub city education dropdown is hidden or optional
    const educationAdminId = this.personalInformation.get('educationAdminId')?.value;

    if (this.sportType !== 'football') {
      // For non-football sports, always use education admin only
      if (educationAdminId) {
        obj.eduAdminId = educationAdminId;
      }
    } else {
      // For football, check if subeducation is selected and visible (hidden for athletic/taekwondo for listed roles)
      const subEducationAdminId = this.personalInformation.get('subEducationAdminId')?.value;
      const isSubEduAdminVisible = this.shouldShowSubEducationAdminField();

      if (isSubEduAdminVisible && subEducationAdminId) {
        // Field is visible and subeducation is selected, use subeducation admin
        obj.subEduAdminId = subEducationAdminId;
      } else {
        // Field is hidden or optional and not selected, use education admin
        if (educationAdminId) {
          obj.eduAdminId = educationAdminId;
        }
      }
    }
    obj.isSchool = true;
    obj.pageNo = 1;
    // Add fieldId if available (but NOT for technical_co or sela_co - they should see all schools like team_manager)
    if (this.currentUser.role !== 'technical_co' && this.currentUser.role !== 'sela_co') {
      const fieldId = this.personalInformation.get('fieldId')?.value;
      if (fieldId) {
        obj.fieldId = typeof fieldId === 'string' ? fieldId : (fieldId._id || fieldId);
      }
    }
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res: any) => {
      // When isSchool is true, response structure is { data: { data: [...], count: ... } }
      if (obj.isSchool && res?.data?.data) {
        const schoolData = res.data.data || [];
        this.schoolArray = schoolData;
        this.schoolArrayAll = schoolData;
        this.totalCount = res.data.count || 0;
        this.pageNo = 1;
        this.isLastPage = schoolData.length >= this.totalCount;
      } else {
        // For office data, use the original structure
        this.officArray = res.data;
        this.officArrayAll = res.data;
        this.schoolArray = res.data;
        this.schoolArrayAll = res.data;
      }
      // Re-evaluate requirement when options update
      this.updateSchoolNameRequired();

      // If schools are loaded but no value is patched, ensure validator is set
      setTimeout(() => {
        const schoolIdControl = this.personalInformation.get('schoolId');
        const schoolIdValue = schoolIdControl?.value;
        if ((!schoolIdValue || schoolIdValue === '' || schoolIdValue === null || schoolIdValue === undefined) &&
          (this.currentUser.role === 'team_manager' || this.currentUser.role === 'technical_co' || this.currentUser.role === 'sela_co' || !(this.currentUser.role == 'referee' ||
            this.currentUser.role == 'sela_media_co' ||
            this.currentUser.role == 'sela_reg_tech_co' ||
            this.currentUser.role == 'sela_reg_co' ||
            this.currentUser.role == 'scouter'))) {
          schoolIdControl?.setValidators([this.schoolIdRequiredValidator.bind(this)]);
          schoolIdControl?.updateValueAndValidity({ emitEvent: false });
        }
      }, 100);
    })
  }
  getSchoolId(event, schoolToPatch?: any) {
    // For individual_player, do not hit school/v1/educationAdmin with isSchool=true (no school lookup needed)
    if (this.currentUser?.role === 'individual_player') {
      return;
    }
    // Store the current school value to restore it after loading
    const currentSchoolValue = this.personalInformation.get('schoolId')?.value;
    // If schoolToPatch is provided, store it for later use
    if (schoolToPatch) {
      this.profileSchoolObj = schoolToPatch;
    }

    this.schoolArray = []
    this.schoolArrayAll = []
    let schoolType = this.personalInformation.get('schoolTypeId')?.value
    let obj: any = {}

    schoolType ? obj.schoolType = schoolType : '';
    obj.gender = this.currentUser.gender == 'boy' ? 'boys' : 'girls'

    if (event.value != '' && this.api.constants.version != 'v2') {
      let id = event.value
      obj.officeId = id
    } else if (this.api.constants.version == 'v2') {
      // For non-football sports, always use education admin only
      if (this.sportType !== 'football') {
        const educationAdminId = this.personalInformation.get('educationAdminId')?.value;
        if (educationAdminId) {
          obj.eduAdminId = educationAdminId;
        }
      } else {
        // For football, use subeducation admin
        obj.subEduAdminId = event;
        obj.sportType = 'football';
        obj.system = this.api.constants.system;
      }
    }
    obj.isSchool = true;
    obj.pageNo = 1;
    // Add fieldId if available (but NOT for technical_co or sela_co - they should see all schools like team_manager)
    if (this.currentUser.role !== 'technical_co' && this.currentUser.role !== 'sela_co') {
      const fieldId = this.personalInformation.get('fieldId')?.value;
      if (fieldId) {
        obj.fieldId = typeof fieldId === 'string' ? fieldId : (fieldId._id || fieldId);
      }
    }
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res: any) => {
      // When isSchool is true, response structure is { data: { data: [...], count: ... } }
      if (obj.isSchool && res?.data?.data) {
        const schoolData = res.data.data || [];
        this.schoolArray = schoolData;
        this.schoolArrayAll = schoolData;
        this.totalCount = res.data.count || 0;
        this.pageNo = 1;
        this.isLastPage = schoolData.length >= this.totalCount;
      } else {
        this.schoolArray = res.data;
        this.schoolArrayAll = res.data;
      }
      // Restore the school value if it exists and is valid
      // Priority: schoolToPatch (passed parameter) > currentSchoolValue > profileSchoolObj
      const schoolToRestore = schoolToPatch || (currentSchoolValue ? { _id: currentSchoolValue } : null) || this.profileSchoolObj;
      const targetSchoolId = schoolToRestore?._id || currentSchoolValue;

      // CRITICAL: Add the school to the array FIRST before doing anything else
      // This ensures Angular Material Select can find the option when we patch the value
      if (schoolToRestore && targetSchoolId) {
        this.addSchoolOptionIfMissing(schoolToRestore);
      } else if (this.profileSchoolObj && this.profileSchoolObj._id) {
        this.addSchoolOptionIfMissing(this.profileSchoolObj);
      }

      // Store the target school ID to preserve it during loadSchoolList
      const preservedSchoolId = targetSchoolId;

      // Load more schools (async) - but don't let it clear our patched value
      this.loadSchoolList();

      // Patch the school value AFTER ensuring it's in the array
      // Use setTimeout to ensure the array is populated and Angular has processed it
      if (preservedSchoolId) {
        setTimeout(() => {
          // Double-check the school is in the array, add if missing
          if (!this.schoolArray.some(school => school._id === preservedSchoolId)) {
            const schoolToAdd = schoolToRestore || this.profileSchoolObj;
            if (schoolToAdd && schoolToAdd._id === preservedSchoolId) {
              this.addSchoolOptionIfMissing(schoolToAdd);
            }
          }
          // Now patch the value - the school MUST be in the array at this point
          if (this.schoolArray.some(school => school._id === preservedSchoolId)) {
            this.personalInformation.get('schoolId')?.patchValue(preservedSchoolId, { emitEvent: false });
            this.cdr.detectChanges();
          }
        }, 100);

        // Also patch again after a longer delay to ensure it sticks even if loadSchoolList interferes
        setTimeout(() => {
          // Final check and patch
          if (!this.schoolArray.some(school => school._id === preservedSchoolId)) {
            const schoolToAdd = schoolToRestore || this.profileSchoolObj;
            if (schoolToAdd && schoolToAdd._id === preservedSchoolId) {
              this.addSchoolOptionIfMissing(schoolToAdd);
            }
          }
          // Re-patch to ensure it sticks
          this.personalInformation.get('schoolId')?.patchValue(preservedSchoolId, { emitEvent: false });
          this.cdr.detectChanges();
        }, 500);
      }
      // Re-evaluate validators after loading school options
      this.setSchoolFieldValidators();

      // If schools are loaded but no value is patched, ensure validator is set
      setTimeout(() => {
        const schoolIdControl = this.personalInformation.get('schoolId');
        const schoolIdValue = schoolIdControl?.value;
        if ((!schoolIdValue || schoolIdValue === '' || schoolIdValue === null || schoolIdValue === undefined) &&
          (this.currentUser.role === 'team_manager' || this.currentUser.role === 'technical_co' || this.currentUser.role === 'sela_co' || !(this.currentUser.role == 'referee' ||
            this.currentUser.role == 'sela_media_co' ||
            this.currentUser.role == 'sela_reg_tech_co' ||
            this.currentUser.role == 'sela_reg_co' ||
            this.currentUser.role == 'scouter'))) {
          schoolIdControl?.setValidators([this.schoolIdRequiredValidator.bind(this)]);
          schoolIdControl?.updateValueAndValidity({ emitEvent: false });
        }
      }, 100);
    })
  }

  // Insert a school option into arrays if missing (no network call)
  private addSchoolOptionIfMissing(school: any): void {
    if (school == null || school === '') { return; }
    const id = typeof school === 'string' ? school : (school._id || school.id);
    if (!id) { return; }
    const normalized = {
      _id: id,
      en: typeof school === 'object' ? (school.en || school.name || school.name_en || school.admin_en || '') : '',
      ar: typeof school === 'object' ? (school.ar || school.name_ar || school.admin_ar || '') : ''
    };
    if (!this.schoolArrayAll.some((x: any) => x?._id === normalized._id)) {
      this.schoolArrayAll = [normalized, ...this.schoolArrayAll];
    }
    if (!this.schoolArray.some((x: any) => x?._id === normalized._id)) {
      this.schoolArray = [normalized, ...this.schoolArray];
    }
  }

  // Search schools with API call
  schoolPageNo = 0;


  pageNo = 1;
  limit = 10;
  totalData = 0;
  isLoading = false;
  isLastPage = false;
  totalCount = 0;

  searchSchools(searchTerm: string) {
    this.isLoading = true;
    this.schoolArray = []; // Clear existing results
    this.pageNo = 0;
    this.isLastPage = false;

    const obj: any = {};
    // For non-football sports, always use education admin only
    if (this.sportType !== 'football') {
      obj.eduAdminId = this.personalInformation.get('educationAdminId')?.value;
    } else {
      // For football, use subeducation admin if available, otherwise education admin
      if (this.personalInformation.get('subEducationAdminId')?.value) {
        obj.subEduAdminId = this.personalInformation.get('subEducationAdminId')?.value;
      } else {
        obj.eduAdminId = this.personalInformation.get('educationAdminId')?.value;
      }
    }

    obj.search = searchTerm;
    obj.pageNo = this.pageNo;
    obj.gender = this.currentUser.gender == 'boy' ? 'boys' : 'girls';
    obj.isSchool = true;
    obj.schoolType = this.personalInformation.get('schoolTypeId')?.value;
    obj.sportType = this.currentUser.currentSportType;
    // Add fieldId if available
    const fieldId = this.personalInformation.get('fieldId')?.value;
    if (fieldId) {
      obj.fieldId = typeof fieldId === 'string' ? fieldId : (fieldId._id || fieldId);
    }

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
        const selectedSchoolId = this.personalInformation.get('schoolId')?.value;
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

    // CRITICAL: Preserve the currently selected school ID before loading
    const selectedSchoolId = this.personalInformation.get('schoolId')?.value;
    const selectedSchool = selectedSchoolId ? this.schoolArray.find(s => s._id === selectedSchoolId) : null;

    const obj: any = {};
    // For non-football sports, always use education admin only
    if (this.sportType !== 'football') {
      obj.eduAdminId = this.personalInformation.get('educationAdminId')?.value;
    } else {
      // For football, use subeducation admin if available, otherwise education admin
      if (this.personalInformation.get('subEducationAdminId')?.value) {
        obj.subEduAdminId = this.personalInformation.get('subEducationAdminId')?.value;
      } else {
        obj.eduAdminId = this.personalInformation.get('educationAdminId')?.value;
      }
    }

    // Include search term if available
    if (this.schoolIdSearch.value && this.schoolIdSearch.value.trim()) {
      obj.search = this.schoolIdSearch.value;
    }

    obj.pageNo = this.pageNo;
    obj.gender = this.currentUser.gender == 'boy' ? 'boys' : 'girls';
    obj.isSchool = true;
    obj.schoolType = this.personalInformation.get('schoolTypeId')?.value;
    obj.sportType = this.currentUser.currentSportType;
    // Add fieldId if available (but NOT for technical_co or sela_co - they should see all schools like team_manager)
    if (this.currentUser.role !== 'technical_co' && this.currentUser.role !== 'sela_co') {
      const fieldId = this.personalInformation.get('fieldId')?.value;
      if (fieldId) {
        obj.fieldId = typeof fieldId === 'string' ? fieldId : (fieldId._id || fieldId);
      }
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data?.data || [];
        this.totalCount = res?.data?.count || 0;

        // CRITICAL: Add all new schools to schoolArrayAll to maintain complete list
        // This ensures selected schools from any page are always available
        newData.forEach((school: any) => {
          if (!this.schoolArrayAll.some((s: any) => s._id === school._id)) {
            this.schoolArrayAll.push(school);
          }
        });

        // Append new data to existing array (avoid duplicates)
        const existingIds = this.schoolArray.map((s: any) => s._id);
        const uniqueNewData = newData.filter((school: any) => !existingIds.includes(school._id));
        this.schoolArray = [...this.schoolArray, ...uniqueNewData];

        // CRITICAL: Ensure the selected school is still in the array after loading
        // If it was removed or not included, add it back
        if (selectedSchoolId && !this.schoolArray.some(s => s._id === selectedSchoolId)) {
          // Try to find it in schoolArrayAll first (should be there now)
          const schoolFromAll = this.schoolArrayAll.find(s => s._id === selectedSchoolId);
          if (schoolFromAll) {
            this.schoolArray = [schoolFromAll, ...this.schoolArray];
          } else if (selectedSchool) {
            // Use the previously found school
            this.schoolArray = [selectedSchool, ...this.schoolArray];
            // Also add to schoolArrayAll if not already there
            if (!this.schoolArrayAll.some((s: any) => s._id === selectedSchoolId)) {
              this.schoolArrayAll = [selectedSchool, ...this.schoolArrayAll];
            }
          } else if (this.profileSchoolObj && this.profileSchoolObj._id === selectedSchoolId) {
            // Use profile school object
            this.addSchoolOptionIfMissing(this.profileSchoolObj);
          }

          // Re-patch the value to ensure it's set
          setTimeout(() => {
            this.personalInformation.get('schoolId')?.patchValue(selectedSchoolId, { emitEvent: false });
            this.cdr.detectChanges();
          }, 50);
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

  // 🧠 When dropdown opens
  onSelectOpened(opened: boolean) {
    if (opened) {
      const panel = this.schoolSelect.panel?.nativeElement;
      if (panel) {
        panel.addEventListener('scroll', this.onScrollHandler.bind(this));
      } else {
        if (this.schoolArray.length === 0) {
          this.loadSchoolsDirectly();
        }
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

  // When a school is selected, make sure it remains present in options (avoid disappearing)
  onSchoolSelected(selectedId: string) {
    if (!selectedId) { return; }

    // Find the selected school from current schoolArray (it should be there since user just selected it)
    let selectedSchool = this.schoolArray.find((s: any) => s?._id === selectedId);

    // If not found in schoolArray, try to find it in schoolArrayAll
    if (!selectedSchool) {
      selectedSchool = this.schoolArrayAll.find((s: any) => s?._id === selectedId);
    }

    // If still not found, try profileSchoolObj
    if (!selectedSchool && this.profileSchoolObj && this.profileSchoolObj._id === selectedId) {
      selectedSchool = this.profileSchoolObj;
    }

    // If we found the school, ensure it's in both arrays
    if (selectedSchool) {
      // Add to schoolArrayAll if not already there
      if (!this.schoolArrayAll.some((s: any) => s?._id === selectedId)) {
        this.schoolArrayAll = [selectedSchool, ...this.schoolArrayAll];
      }

      // Move selected to the top of schoolArray for stable display
      this.schoolArray = [selectedSchool, ...this.schoolArray.filter((s: any) => s?._id !== selectedId)];

      // Also ensure it's at the top of schoolArrayAll
      this.schoolArrayAll = [selectedSchool, ...this.schoolArrayAll.filter((s: any) => s?._id !== selectedId)];
    } else {
      // School not found - this shouldn't happen, but log for debugging
      console.warn('Selected school not found in arrays:', selectedId);
    }

    // Trigger change detection to ensure UI updates
    this.cdr.detectChanges();
  }


  getFieldList(event) {
    let id = event.value
    this.api.getData(this.api.apiUrl.getEduAdmin, { schoolId: id }).subscribe((res) => {
      this.fieldsArray = res.data;
      this.fieldsArrayAll = res.data;
      // if (res.data.length == 1) {
      //   this.fieldInformation
      //     .get('fieldName')
      //     ?.patchValue(this.fieldsArray[0]._id);
      // }
    })
  }

  // GET EDUCATION LEVEL ------
  getEducationLevel = (event: any): void => {
    this.educationLevelId = event.value;
    // Update DOB calendar restrictions based on education level (e.g. individual_player profile)
    if (event.value) {
      this.updateCalendarRestrictions(event.value);
    }
    // If field coordinator, sela_co, or technical_co role, reload field list when education level changes
    if (['play_ground_co', 'sela_co', 'technical_co'].includes(this.currentUser?.role)) {
      this.getFieldIdList();
    }
  }

  // GET FIELD ID LIST for field coordinator, sela_co, and technical_co
  getFieldIdList = (): void => {
    // Only call API when Field Coordinator, Sela Co, or Technical Co role is selected
    if (!['play_ground_co', 'sela_co', 'technical_co'].includes(this.currentUser?.role)) {
      return;
    }

    const obj: any = {};

    // Common fields
    if (this.personalInformation.controls['educationAdminId'].value) {
      obj.eduAdminId = this.personalInformation.controls['educationAdminId'].value;
    }

    // Exclude subEduAdminId when field is hidden (taekwondo/athletic for listed roles) or value is "all" or "ALL"
    if (this.shouldShowSubEducationAdminField()) {
      const subEduAdminIdValue = this.personalInformation.controls['subEducationAdminId'].value;
      if (subEduAdminIdValue && subEduAdminIdValue !== 'all' && subEduAdminIdValue !== 'ALL') {
        obj.subEduAdminId = subEduAdminIdValue;
      }
    }

    const gender = this.personalInformation.controls['gender']?.value || this.currentUser?.gender;
    if (gender) {
      obj.gender = gender === 'boy' ? 'boys' : (gender === 'girl' ? 'girls' : gender);
    }

    obj.isField = true;

    // Compose educationLevel(s) - send as comma-separated string if multiple
    let educationLevelIds: string[] = [];
    if (this.useNgMultiForEducation()) {
      // Read selected items from ng-multiselect
      educationLevelIds = (this.educationLevelNgModel || [])
        .map((x: any) => x?._id)
        .filter((x: any) => typeof x === 'string' && x.length > 0);
      // Fallback to profile list when model is empty
      if (educationLevelIds.length === 0 && Array.isArray(this.profileEducationLevelList)) {
        educationLevelIds = [...this.profileEducationLevelList];
      }
    } else {
      // Read from control (can be string or array)
      const ctlVal = this.personalInformation.controls['educationLevel']?.value;
      if (Array.isArray(ctlVal)) {
        educationLevelIds = ctlVal.filter((x: any) => typeof x === 'string' && x.length > 0);
      } else if (typeof ctlVal === 'string' && ctlVal.length > 0) {
        educationLevelIds = [ctlVal];
      } else if (this.educationLevelId) {
        educationLevelIds = [this.educationLevelId];
      }
      // Fallback: currentUser `educationLevel` or gender-scoped `educationLevels` tree
      if (educationLevelIds.length === 0) {
        const fromUser = this.extractEducationIdsFromStoredUser();
        if (fromUser.length > 0) {
          educationLevelIds = [...fromUser];
        }
      }
    }
    if (educationLevelIds.length > 0) {
      obj.educationLevel = educationLevelIds.join(',');
    }

    obj.role = this.currentUser?.role || 'play_ground_co';

    // Handle sportType - send sport type names in lowercase
    const sportType = this.personalInformation.get('sportType')?.value || this.currentUser?.sportType;
    if (sportType && Array.isArray(sportType) && sportType.length > 0) {
      const currentLanguage = this.api.currentLanguage;
      obj.sportType = sportType.map((sport: any) => {
        if (typeof sport === 'string') {
          return sport.toLowerCase();
        } else if (sport.en || sport.ar) {
          return (currentLanguage === 'en' ? sport.en : sport.ar).toLowerCase();
        } else if (sport._id) {
          const sportObj = this.api.sportsTypeList?.find((s: any) => s._id === sport._id);
          return sportObj ? (currentLanguage === 'en' ? sportObj.en : sportObj.ar).toLowerCase() : sport._id;
        }
        return sport;
      });
    } else if (sportType && typeof sportType === 'string') {
      obj.sportType = sportType.toLowerCase();
    }

    // API Call
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res: any) => {
      const fieldList = Array.isArray(res?.data) ? res.data : [];
      this.fieldIdArray = fieldList.map((field: any) => {
        if (!field) {
          return field;
        }
        const ensureEn = field.en || field.nameEn || field.name?.en || field.locationName || field.name || '';
        const ensureAr = field.ar || field.nameAr || field.name?.ar || ensureEn;
        return {
          ...field,
          en: ensureEn,
          ar: ensureAr
        };
      });
      this.fieldIdArrayAll = [...this.fieldIdArray]; // Store original for search
      this.patchFieldSelectionForEdit();
    });
  };

  // Handle field selection - update school type and school name if needed
  onFieldIdSelect(event: any): void {
    const fieldId = event.value;
    if (!fieldId || !['play_ground_co', 'sela_co', 'technical_co'].includes(this.currentUser?.role)) {
      return;
    }

    // Find the selected field
    const selectedField = this.fieldIdArray.find((field: any) => field._id === fieldId);
    if (!selectedField) {
      return;
    }

    // Get school information from field if available
    const schoolId = selectedField.schoolId?._id || selectedField.schoolId;
    const schoolType = selectedField.schoolType;

    // Update school type if available in field
    if (schoolType) {
      this.personalInformation.get('schoolTypeId')?.patchValue(schoolType);
      // Trigger office loading if needed
      if (this.api.constants.version != 'v2') {
        this.getOfficeId({ value: schoolType });
      }
    }

    // Update school ID if available
    if (schoolId) {
      // Load schools first, then patch
      if (this.api.constants.version == 'v2') {
        const subEduAdminId = this.personalInformation.get('subEducationAdminId')?.value;
        if (subEduAdminId) {
          this.getSchoolId(subEduAdminId);
          setTimeout(() => {
            const school = this.schoolArray.find((s: any) => s._id === schoolId);
            if (school) {
              this.personalInformation.get('schoolId')?.patchValue(school._id);
            }
          }, 500);
        }
      } else {
        const officeId = this.personalInformation.get('officeId')?.value;
        if (officeId) {
          this.getSchoolId({ value: officeId });
          setTimeout(() => {
            const school = this.schoolArray.find((s: any) => s._id === schoolId);
            if (school) {
              this.personalInformation.get('schoolId')?.patchValue(school._id);
            }
          }, 500);
        }
      }
    }
  }

  // Patch field selection for edit mode
  patchFieldSelectionForEdit(): void {
    if (!this.currentUser || !['play_ground_co', 'sela_co', 'technical_co'].includes(this.currentUser.role)) {
      return;
    }

    const fieldControl = this.personalInformation.get('fieldId');
    if (!fieldControl) {
      return;
    }

    // Check multiple possible locations for field ID in user data
    let currentFieldId = fieldControl.value;

    if (!currentFieldId) {
      // Priority 1: Check sportTypeField structure
      if (this.currentUser.sportTypeField && this.currentUser.sportType) {
        const sportTypes = Array.isArray(this.currentUser.sportType)
          ? this.currentUser.sportType
          : [this.currentUser.sportType];

        if (sportTypes.length > 0) {
          const firstSportType = sportTypes[0];
          const sportTypeKey = typeof firstSportType === 'string'
            ? firstSportType
            : (firstSportType._id || firstSportType);

          const fieldFromSportType = this.currentUser.sportTypeField[sportTypeKey];
          if (fieldFromSportType && fieldFromSportType._id) {
            currentFieldId = fieldFromSportType._id;
          }
        }
      }

      // Priority 2: Check filedDetails.fieldName._id (note: "filedDetails" not "fieldDetails" - typo in API)
      if (!currentFieldId && this.currentUser.filedDetails?.fieldName?._id) {
        currentFieldId = this.currentUser.filedDetails.fieldName._id;
      }

      // Priority 3: Check sportTypeField.football._id (fallback for direct access)
      if (!currentFieldId && this.currentUser.sportTypeField?.football?._id) {
        currentFieldId = this.currentUser.sportTypeField.football._id;
      }

      // Priority 4: Check fieldNameInfo array
      if (!currentFieldId && this.currentUser.fieldNameInfo && Array.isArray(this.currentUser.fieldNameInfo) && this.currentUser.fieldNameInfo.length > 0) {
        currentFieldId = this.currentUser.fieldNameInfo[0]._id;
      }

      // Priority 5: Check direct fieldId property
      if (!currentFieldId && this.currentUser.fieldId) {
        currentFieldId = this.currentUser.fieldId._id || this.currentUser.fieldId;
      }
    }

    if (!currentFieldId || !Array.isArray(this.fieldIdArray) || this.fieldIdArray.length === 0) {
      return;
    }

    const matchedField = this.fieldIdArray.find((field: any) => field?._id === currentFieldId);
    if (!matchedField) {
      return;
    }

    // Patch control with the matched field _id
    fieldControl.patchValue(matchedField._id, { emitEvent: false });
  }

  getDropDownList(gender: any) {
    // FC/FTC/RC/RTC/worker/keeper taekwondo/athletic: use custom U15/U18 array, no API.
    // Per latest requirement: for WORKER/KEEPER roles, force U15/U18 education levels
    // even when sport type is not explicitly taekwondo/athletic (same behaviour as FC).
    const isWorkerOrKeeper = this.currentUser &&
      (this.currentUser.role === 'worker' || this.currentUser.role === 'keeper');

    const isU15U18RolesTaekwondoAthletic =
      (this.isTaekwondoAthletic() &&
        this.currentUser &&
        PersonalInformationPopupComponent.ROLES_WITH_U15_U18_EDUCATION_LEVELS.includes(this.currentUser?.role))
      || isWorkerOrKeeper;
    if (isU15U18RolesTaekwondoAthletic) {
      this.educationLevelList = [...PersonalInformationPopupComponent.TAEKWONDO_ATHLETIC_EDUCATION_LEVELS];
      if (!this.profileEducationLevelList || this.profileEducationLevelList.length === 0) {
        this.profileEducationLevelList = this.educationLevelList.map((l: any) => l._id);
        this.profileEducationLevel = this.educationLevelList[0]?._id ?? null;
      }
      this.buildEducationLevelDropdownList();
      const educationLevelControl = this.personalInformation.get('educationLevel');
      // FC/FTC/RC/RTC: read-only for regional/worker/keeper; internal play_ground_co / sela_co / technical_co keep dropdown enabled.
      const isReadOnlyEduLevel =
        PersonalInformationPopupComponent.RC_RTC_FC_FTC_TAEKWONDO_ATHLETIC_ROLES.includes(this.currentUser?.role) &&
        !PersonalInformationPopupComponent.INTERNAL_ROLES_EDITABLE_EDUCATION_LEVEL_TAEKWONDO.includes(this.currentUser?.role);
      if (educationLevelControl && this.profileEducationLevelList && this.profileEducationLevelList.length > 0) {
        educationLevelControl.setValue(this.profileEducationLevelList, { emitEvent: false });
        if (isReadOnlyEduLevel) {
          educationLevelControl.disable({ emitEvent: false });
        } else {
          educationLevelControl.enable({ emitEvent: false });
        }
      }
      this.initEducationNgModelFromForm();
      const firstId = this.profileEducationLevelList && this.profileEducationLevelList.length > 0 ? this.profileEducationLevelList[0] : null;
      if (firstId && typeof firstId === 'string') {
        this.updateCalendarRestrictions(firstId);
      }
      this.cdr.detectChanges();
      return;
    }

    let obj: any = {};
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = 'football';
    }
    obj.sportType = this.currentUser.currentSportType;
    obj.gender = this.currentUser.gender == 'boy' ? 'boys' : 'girls';
    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((res: any) => {
      const levels = res.data.data.educationLevels || {};
      const flatten = (group: any) => {
        if (Array.isArray(group)) { return group; }
        if (group && typeof group === 'object') {
          return [
            ...(group.primary || []),
            ...(group.secondary || []),
            ...(group.highSchool || [])
          ];
        }
        return [];
      };
      if (gender === 'boy') {
        this.educationLevelList = flatten(levels.boys);
      }
      if (gender === 'girl') {
        this.educationLevelList = flatten(levels.girls);
      }
      // Build mapped list for ng-multiselect display names
      this.buildEducationLevelDropdownList();
      // Immediately sync from profile to ensure all matching IDs are checked
      this.syncEducationSelectionFromProfile();

      // Check if conditions are met for "All" option - based on boolean from disableUserRole API
      // Profile: Taekwondo/athletic FC, RTC, RC, FTC show U18 & U15 from lists API, value from profile, not editable (no "All" option)
      const isTaekwondoAthleticEduRoles = this.isTaekwondoAthletic() &&
        PersonalInformationPopupComponent.RC_RTC_FC_FTC_TAEKWONDO_ATHLETIC_ROLES.includes(this.currentUser?.role);
      const shouldShowAllOption = !isTaekwondoAthleticEduRoles &&
        this.isAllEducationLevelSelected === true &&
        (this.currentUser.role === 'sela_reg_co' || this.currentUser.role === 'sela_reg_tech_co');

      if (shouldShowAllOption) {
        // Add "All" option at the beginning of the array - use same property names as template expects
        const allOption = {
          _id: 'ALL',
          en: 'All Age Groups',
          ar: 'جميع الفئات العمرية',
          admin_en: 'All Age Groups',
          admin_ar: 'جميع الفئات العمرية'
        };
        this.educationLevelList = [allOption, ...this.educationLevelList];
        this.buildEducationLevelDropdownList();

        // Set "All" as default value - use immediate sync approach
        const educationLevelControl = this.personalInformation.get('educationLevel');
        if (educationLevelControl) {
          // Ensure control is enabled first
          if (educationLevelControl.disabled) {
            educationLevelControl.enable();
          }

          // Set value immediately - don't wait
          educationLevelControl.setValue('ALL', { emitEvent: false });

          // Use setTimeout with 0 to ensure Angular change detection runs
          setTimeout(() => {
            // Now disable after value is set
            setTimeout(() => {
              educationLevelControl.disable({ emitEvent: false });
            }, 100);
          }, 0);
        }
      } else {
        // If using ng-multiselect and profile has multiple levels, patch all at once
        let didPatchMulti = false;
        if (this.useNgMultiForEducation() && this.profileEducationLevelList && this.profileEducationLevelList.length > 0) {
          const educationLevelControl = this.personalInformation.get('educationLevel');
          if (educationLevelControl) {
            educationLevelControl.setValue(this.profileEducationLevelList, { emitEvent: false });
            didPatchMulti = true;
          }
          this.initEducationNgModelFromForm();
        }
        // Normal flow: patch existing education level if available (only if not already patched multi)
        // Priority: Use profileEducationLevel (from getProfile) if available, otherwise fall back to currentUser
        if (!didPatchMulti) {
          let educationLevelToPatch: any = null;

          if (this.profileEducationLevel) {
            // Use educationLevel from profile API response
            educationLevelToPatch = this.profileEducationLevel;
          } else {
            const idsFromStored = this.extractEducationIdsFromStoredUser();
            if (idsFromStored.length > 0) {
              educationLevelToPatch = idsFromStored[0];
            }
          }

          // For worker and keeper roles: Check if educationLevel ID from profile matches educationLevels structure based on gender
          if ((this.currentUser?.role === 'worker' || this.currentUser?.role === 'keeper') && this.profileEducationLevel) {
            // Check if the ID exists in the educationLevelList (which is already filtered by gender)
            const filterEducationLevel = this.educationLevelList.find((level: any) => {
              return level._id == this.profileEducationLevel;
            });
            if (filterEducationLevel) {
              const educationLevelControl = this.personalInformation.controls['educationLevel'];
              if (educationLevelControl) {
                // Use setValue with emitEvent: false for disabled controls
                educationLevelControl.setValue(this.profileEducationLevel, { emitEvent: false });
              }
            }
          } else if (educationLevelToPatch && this.educationLevelList && this.educationLevelList.length > 0) {
            // For other roles, use the existing logic
            const filterEducationLevel = this.educationLevelList.find((level: any) => {
              return level._id == educationLevelToPatch;
            });
            if (filterEducationLevel) {
              // Use setValue with emitEvent: false for disabled controls
              const educationLevelControl = this.personalInformation.controls['educationLevel'];
              if (educationLevelControl.disabled) {
                educationLevelControl.setValue(filterEducationLevel._id, { emitEvent: false });
              } else {
                educationLevelControl.patchValue(filterEducationLevel._id);
              }
            }
          }

          // If profileEducationLevel is not available yet (getProfile hasn't completed),
          // check again after a delay to ensure binding for worker/keeper roles
          if (!this.profileEducationLevel && (this.currentUser?.role === 'worker' || this.currentUser?.role === 'keeper')) {
            setTimeout(() => {
              if (this.profileEducationLevel && this.educationLevelList && this.educationLevelList.length > 0) {
                // Check if the ID exists in the educationLevelList (which is already filtered by gender)
                const filterEducationLevel = this.educationLevelList.find((level: any) => {
                  return level._id == this.profileEducationLevel;
                });
                if (filterEducationLevel) {
                  const educationLevelControl = this.personalInformation.controls['educationLevel'];
                  if (educationLevelControl) {
                    // Use setValue with emitEvent: false for disabled controls
                    educationLevelControl.setValue(this.profileEducationLevel, { emitEvent: false });
                  }
                }
              }
            }, 1000);
          }
        }
        // Initialize ng-multiselect model from control when using it
        if (this.useNgMultiForEducation()) {
          this.initEducationNgModelFromForm();
        }
        // Taekwondo/athletic: lock education level for regional roles; internal FC / sela_co / technical_co remain editable
        if (
          isTaekwondoAthleticEduRoles &&
          !PersonalInformationPopupComponent.INTERNAL_ROLES_EDITABLE_EDUCATION_LEVEL_TAEKWONDO.includes(this.currentUser?.role)
        ) {
          const educationLevelControl = this.personalInformation.get('educationLevel');
          if (educationLevelControl) {
            educationLevelControl.disable({ emitEvent: false });
          }
        }
      }
      // Update DOB calendar restrictions from current education level (e.g. individual_player profile load)
      const idForCalendar = this.profileEducationLevel || this.educationLevelId
        || (this.educationLevelNgModel && this.educationLevelNgModel.length > 0 ? (this.educationLevelNgModel[0]?._id || this.educationLevelNgModel[0]) : null)
        || (this.profileEducationLevelList && this.profileEducationLevelList.length > 0 ? this.profileEducationLevelList[0] : null)
        || this.personalInformation.get('educationLevel')?.value;
      const singleId = Array.isArray(idForCalendar) ? (idForCalendar[0] || null) : idForCalendar;
      if (singleId && typeof singleId === 'string') {
        this.updateCalendarRestrictions(singleId);
      }
      // Final guard: ensure multi selection from profile sticks after all patches
      setTimeout(() => {
        this.syncEducationSelectionFromProfile();
        this.initEducationNgModelFromForm();
        this.applyReadOnlyEducationLevelForInternalFcFtc();
      }, 0);
      // individual_player: ensure profile education level displays (inject into list if lists API didn't return it)
      if (this.currentUser?.role === 'individual_player' && this.profileEducationLevel) {
        this.forceProfileEducationLevelDisplay(this.currentUser.role);
      }
      this.applyReadOnlyEducationLevelForInternalFcFtc();
    });
  }

  // Check if school name field should be enabled
  isSchoolNameEnabled(): boolean {
    return !!(this.permissionKeyList.isOffice && this.schoolArray.length > 0);
  }

  // Handle school select opened event
  // onSelectOpened(opened: boolean) {
  //   if (opened && this.schoolArray.length === 0) {
  //     this.loadSchoolsDirectly();
  //   }
  // }

  /** True when in taekwondo/athletic mode (either from sportType or from isTaekwondoAthleticMode input). Regular process: false. */
  private isTaekwondoAthletic(): boolean {
    const st = (this.sportType || '').toString().toLowerCase();
    return this.isTaekwondoAthleticMode || st === 'athletic' || st === 'taekwondo';
  }

  /** Sync component sportType from profile (array e.g. ["volleyball"] or currentSportType) so Taekwondo/Athletic logic does not use stale storage. */
  private syncSportTypeFromProfileData(data: any): void {
    if (!data) {
      return;
    }
    const fromCurrent = data.currentSportType;
    if (typeof fromCurrent === 'string' && fromCurrent.length > 0) {
      this.sportType = fromCurrent;
      return;
    }
    const st = data.sportType;
    if (Array.isArray(st) && st.length > 0) {
      const first = st[0];
      this.sportType = typeof first === 'string' ? first : (first?._id || first?.sportType || this.sportType);
      return;
    }
    if (typeof st === 'string' && st.length > 0) {
      this.sportType = st;
    }
  }

  /** Expose for template: show ID/Iqama and DOB section for Athletics/Taekwondo (referee, sela_media_co, technical_co, play_ground_co, keeper, worker, individual_player, etc.). */
  get isTaekwondoAthleticForView(): boolean {
    return this.isTaekwondoAthletic();
  }

  /** ID/Iqama radios, ID copy, DOB: internal users + athletics/taekwondo; all scouters (internal & external). */
  shouldShowIdIqamaAndDobSection(): boolean {
    if (this.currentUser?.role === 'scouter') {
      return true;
    }
    return this.currentUser?.isExternal === false || this.isTaekwondoAthletic();
  }

  /** In edit mode, taekwondo/athletic always uses read-only text ("All Age Groups" via getEducationLevelDisplay), not mat-select / ng-multiselect. */
  shouldShowEducationLevelReadOnlyInEdit(): boolean {
    return this.isTaekwondoAthletic();
  }

  /** Roles for which Sub Education Admin is hidden in taekwondo/athletic only (account/registration); does not affect regular process. */
  private readonly subEducationHiddenRolesAthleticTaekwondo = [
    'referee', 'sela_media_co', 'sela_reg_tech_co', 'sela_reg_co', 'sela_co',
    'technical_co', 'play_ground_co', 'keeper', 'worker', 'individual_player', 'team_manager'
  ];

  /** Whether to show Sub Education Admin field (hidden for taekwondo/athletic for listed roles only). */
  shouldShowSubEducationAdminField(): boolean {
    if (this.isTaekwondoAthletic() && this.currentUser?.role && this.subEducationHiddenRolesAthleticTaekwondo.includes(this.currentUser.role)) {
      return false;
    }
    return !!this.permissionKeyList?.isSubEduAdmin;
  }

  // Load schools directly based on education admin or sub education admin
  loadSchoolsDirectly(callback?: () => void) {
    const educationAdminId = this.personalInformation.get('educationAdminId')?.value;
    const subEducationAdminId = this.personalInformation.get('subEducationAdminId')?.value;

    // Special roles (team_manager, technical_co, sela_co) can load schools without educationAdminId
    const isSpecialRole = this.currentUser.role === 'team_manager' ||
      this.currentUser.role === 'technical_co' ||
      this.currentUser.role === 'sela_co';

    if (!educationAdminId && !isSpecialRole) {
      return;
    }

    let obj: any = {};
    if (educationAdminId) {
      obj.eduAdminId = educationAdminId;
    }

    // For non-football sports, always use education admin only
    // For football, use sub education admin if available
    if (this.sportType === 'football' && subEducationAdminId) {
      obj.subEduAdminId = subEducationAdminId;
    }

    obj.gender = this.currentUser.gender == 'boy' ? 'boys' : 'girls';
    obj.role = this.currentUser.role;
    this.sportType == 'football' ? obj.sportType = 'football' : obj.sportType = this.currentUser.sports_type;
    obj.isSchool = true;
    obj.pageNo = 1;
    // Add fieldId if available (but NOT for technical_co or sela_co - they should see all schools like team_manager)
    if (this.currentUser.role !== 'technical_co' && this.currentUser.role !== 'sela_co') {
      const fieldId = this.personalInformation.get('fieldId')?.value;
      if (fieldId) {
        obj.fieldId = typeof fieldId === 'string' ? fieldId : (fieldId._id || fieldId);
      }
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      if (res && res.data) {
        // Handle paginated response (isSchool = true) or regular response
        const schoolData = res.data.data || res.data;
        if (schoolData && (Array.isArray(schoolData) ? schoolData.length > 0 : true)) {
          if (Array.isArray(schoolData)) {
            this.schoolArray = schoolData;
            this.schoolArrayAll = schoolData;
            this.totalCount = res.data.count || schoolData.length;
            this.pageNo = 1;
            this.isLastPage = schoolData.length >= (this.totalCount || schoolData.length);
          } else {
            this.schoolArray = [schoolData];
            this.schoolArrayAll = [schoolData];
          }
        }

        // CRITICAL: For special roles, ensure the profile school is in the array even if it's not on page 1
        // This ensures the school can be patched immediately without waiting for pagination
        if (isSpecialRole && this.profileSchoolObj && this.profileSchoolObj._id) {
          this.addSchoolOptionIfMissing(this.profileSchoolObj);
          // Move the school to the top of the array for better visibility
          const schoolIndex = this.schoolArray.findIndex(s => s._id === this.profileSchoolObj._id);
          if (schoolIndex > 0) {
            const school = this.schoolArray.splice(schoolIndex, 1)[0];
            this.schoolArray = [school, ...this.schoolArray];
          }
        }

        // Execute callback if provided
        if (callback) {
          callback();
        }

        // If schools are loaded but no value is patched, ensure validator is set
        setTimeout(() => {
          const schoolIdControl = this.personalInformation.get('schoolId');
          const schoolIdValue = schoolIdControl?.value;
          if ((!schoolIdValue || schoolIdValue === '' || schoolIdValue === null || schoolIdValue === undefined) &&
            (this.currentUser.role === 'team_manager' || this.currentUser.role === 'technical_co' || this.currentUser.role === 'sela_co' || !(this.currentUser.role == 'referee' ||
              this.currentUser.role == 'sela_media_co' ||
              this.currentUser.role == 'sela_reg_tech_co' ||
              this.currentUser.role == 'sela_reg_co' ||
              this.currentUser.role == 'scouter'))) {
            schoolIdControl?.setValidators([this.schoolIdRequiredValidator.bind(this)]);
            schoolIdControl?.updateValueAndValidity({ emitEvent: false });
          }
        }, 100);
      }
    });
  }

  // Set required validators for school fields based on user role
  setSchoolFieldValidators() {
    const schoolTypeControl = this.personalInformation.get('schoolTypeId');
    const schoolIdControl = this.personalInformation.get('schoolId');

    // Check if school fields should be visible for current user role
    // technical_co and sela_co should see schools like team_manager, so exclude them from the hidden list
    const shouldShowSchoolFields = !(this.currentUser.role == 'referee' ||
      this.currentUser.role == 'sela_media_co' ||
      this.currentUser.role == 'sela_reg_tech_co' ||
      this.currentUser.role == 'sela_reg_co' ||
      this.currentUser.role == 'scouter');

    if (shouldShowSchoolFields) {
      // School type is always required when visible
      schoolTypeControl?.setValidators([Validators.required]);

      // Delegate schoolId required logic to helper
      this.updateSchoolNameRequired();
    } else {
      // Remove required validators when fields are hidden
      schoolTypeControl?.clearValidators();
      schoolIdControl?.clearValidators();
    }

    // Update validation status
    schoolTypeControl?.updateValueAndValidity();
    schoolIdControl?.updateValueAndValidity();
  }

  // Custom validator to check for empty strings, null, and undefined
  private schoolIdRequiredValidator(control: AbstractControl): ValidationErrors | null {
    const value = control?.value;
    if (value === null || value === undefined || value === '') {
      return { required: true };
    }
    return null;
  }

  /** Display name for current schoolId (school name, not ID) – used so view mode never shows raw ID. */
  getSchoolNameDisplay(): string {
    const id = this.personalInformation.get('schoolId')?.value;
    if (!id) return '';
    const sid = typeof id === 'string' ? id : (id._id || id);
    const fromArray = (this.schoolArray || []).find((s: any) => s._id === sid) || (this.schoolArrayAll || []).find((s: any) => s._id === sid);
    if (fromArray) return this.api.currentLanguage === 'en' ? (fromArray.en || fromArray.name || fromArray.name_en || '') : (fromArray.ar || fromArray.name_ar || fromArray.admin_ar || '');
    if (this.profileSchoolObj && (this.profileSchoolObj._id === sid || this.profileSchoolObj === sid)) {
      const o = this.profileSchoolObj;
      return this.api.currentLanguage === 'en' ? (o.en || o.name || o.name_en || '') : (o.ar || o.name_ar || o.admin_ar || '');
    }
    return '';
  }

  /**
   * Only string ids or {_id} from the form control — never a grouped { girls, boys } catalog object,
   * otherwise ids become invalid and labels resolve to empty (shows "--").
   */
  private idsFromEducationFormControl(val: any): string[] {
    if (val == null || val === '' || val === 'ALL') {
      return [];
    }
    if (Array.isArray(val)) {
      const out: string[] = [];
      for (const v of val) {
        if (typeof v === 'string' && v.length > 0) {
          out.push(v);
        } else if (v && typeof v === 'object' && v._id) {
          out.push(String(v._id));
        }
      }
      return out;
    }
    if (typeof val === 'string') {
      return [val];
    }
    if (typeof val === 'object' && val._id) {
      return [String(val._id)];
    }
    if (typeof val === 'object' && (val.girls !== undefined || val.boys !== undefined)) {
      return [];
    }
    return [];
  }

  /** Display text for current education level – used so view mode never shows -- when value exists. */
  getEducationLevelDisplay(): string {
    const ctrl = this.personalInformation.get('educationLevel');
    const val = ctrl?.value;

    // Taekwondo/athletic: always show aggregated label in profile (view + read-only edit text field).
    if (this.isTaekwondoAthletic()) {
      return this.api.currentLanguage === 'en' ? 'All Age Groups' : 'جميع الفئات العمرية';
    }

    const ctrlIsAllSelected = val === 'ALL' || (Array.isArray(val) && val.includes('ALL'));
    // RC / RTC (non–taekwondo/athletic): business rule is "all age groups" for display.
    const regCoordShowsAllAgeGroups =
      this.currentUser?.role === 'sela_reg_tech_co' || this.currentUser?.role === 'sela_reg_co';

    if (ctrlIsAllSelected || regCoordShowsAllAgeGroups) {
      return this.api.currentLanguage === 'en' ? 'All Age Groups' : 'جميع الفئات العمرية';
    }
    // Support multiple selected: use profileEducationLevelList or control value array to show both (e.g. U15 & U18)
    let ids: string[] = this.idsFromEducationFormControl(val);
    if (ids.length === 0 && this.profileEducationLevelList && this.profileEducationLevelList.length > 0) {
      this.profileEducationLevelList.forEach((id: any) => ids.push(typeof id === 'string' ? id : (id?._id || id)));
    }
    if (ids.length === 0 && this.profileEducationLevel) {
      ids.push(typeof this.profileEducationLevel === 'string' ? this.profileEducationLevel : (this.profileEducationLevel?._id || this.profileEducationLevel));
    }

    if (ids.length === 0) return '';
    const list = this.educationLevelList || [];
    const resolveList = list as any[];
    const names = ids.map((sid) => {
      const found = resolveList.find((l: any) => String(l?._id) === String(sid));
      if (found) {
        return this.api.currentLanguage === 'en' ? (found.admin_en || found.en || '') : (found.admin_ar || found.ar || '');
      }
      // individual_player / profile: use profile API object when list doesn't have it
      if (this.profileEducationLevelObj && String(sid) === String(typeof this.profileEducationLevel === 'string' ? this.profileEducationLevel : (this.profileEducationLevel?._id || this.profileEducationLevel))) {
        const o = this.profileEducationLevelObj;
        return this.api.currentLanguage === 'en' ? (o.admin_en || o.en || '') : (o.admin_ar || o.ar || '');
      }
      const userLevelObjs = this.flattenStoredUserEducationLevelObjects();
      if (userLevelObjs.length > 0) {
        const obj = userLevelObjs.find((e: any) => String(e?._id || e) === String(sid));
        if (obj && typeof obj === 'object') {
          return this.api.currentLanguage === 'en' ? (obj.admin_en || obj.en || '') : (obj.admin_ar || obj.ar || '');
        }
      }
      return '';
    }).filter(Boolean);
    return names.join(', ') || '';
  }

  /**
   * Ensures profile education level is in the list (for individual_player when lists API doesn't return it) and patches the control.
   */
  forceProfileEducationLevelDisplay(role?: string): void {
    const shouldShowAllOption = this.isAllEducationLevelSelected === true &&
      (role === 'sela_reg_co' || role === 'sela_reg_tech_co' || role === 'worker' || role === 'keeper');
    if (shouldShowAllOption) return;
    // FC/FTC/RC/RTC taekwondo/athletic only: patch both IDs. Regular process: single-ID patch below.
    const isRcRtcFcFtcTaekwondoAthletic = this.isTaekwondoAthletic() &&
      PersonalInformationPopupComponent.RC_RTC_FC_FTC_TAEKWONDO_ATHLETIC_ROLES.includes(this.currentUser?.role);
    if (isRcRtcFcFtcTaekwondoAthletic && this.profileEducationLevelList && this.profileEducationLevelList.length > 0) {
      if (!this.educationLevelList || this.educationLevelList.length === 0) {
        this.educationLevelList = [...PersonalInformationPopupComponent.TAEKWONDO_ATHLETIC_EDUCATION_LEVELS];
        this.buildEducationLevelDropdownList();
      }
      const educationLevelControl = this.personalInformation.get('educationLevel');
      if (educationLevelControl) {
        educationLevelControl.setValue(this.profileEducationLevelList, { emitEvent: false });
        const internalEditable = PersonalInformationPopupComponent.INTERNAL_ROLES_EDITABLE_EDUCATION_LEVEL_TAEKWONDO.includes(
          this.currentUser?.role
        );
        if (internalEditable) {
          educationLevelControl.enable({ emitEvent: false });
        } else {
          educationLevelControl.disable({ emitEvent: false });
        }
        this.initEducationNgModelFromForm();
        const firstId = this.profileEducationLevelList[0];
        if (firstId && typeof firstId === 'string') this.updateCalendarRestrictions(firstId);
        this.cdr.detectChanges();
      }
      return;
    }
    if (!this.profileEducationLevel) return;
    if (!this.educationLevelList || this.educationLevelList.length === 0) {
      if (role === 'individual_player' && this.profileEducationLevelObj) {
        this.educationLevelList = [this.profileEducationLevelObj];
        this.buildEducationLevelDropdownList();
      } else {
        return;
      }
    }

    const idStr = typeof this.profileEducationLevel === 'string' ? this.profileEducationLevel : (this.profileEducationLevel?._id || this.profileEducationLevel);
    let found = this.educationLevelList.find((l: any) => String(l?._id) === String(idStr));
    // individual_player: if profile level not in list, inject profile object so it displays
    if (!found && this.profileEducationLevelObj && role === 'individual_player') {
      this.educationLevelList = [...(this.educationLevelList || []), this.profileEducationLevelObj];
      this.buildEducationLevelDropdownList();
      found = this.profileEducationLevelObj;
    }
    if (found) {
      const educationLevelControl = this.personalInformation.get('educationLevel');
      if (educationLevelControl) {
        const idToSet = found._id || idStr;
        if (educationLevelControl.disabled) {
          educationLevelControl.setValue(idToSet, { emitEvent: false });
        } else {
          educationLevelControl.patchValue(idToSet);
        }
        if (this.useNgMultiForEducation()) this.initEducationNgModelFromForm();
        this.updateCalendarRestrictions(idToSet);
        this.cdr.detectChanges();
      }
    }
  }

  // Dynamically enforce school name required when visible and not selected
  private updateSchoolNameRequired(): void {
    const schoolIdControl = this.personalInformation.get('schoolId');
    // technical_co and sela_co should see schools like team_manager, so exclude them from the hidden list
    const isVisibleForRole = !(this.currentUser.role == 'referee' ||
      this.currentUser.role == 'sela_media_co' ||
      this.currentUser.role == 'sela_reg_tech_co' ||
      this.currentUser.role == 'sela_reg_co' ||
      this.currentUser.role == 'scouter');

    // If school name dropdown is visible (based on role) OR role is team_manager, technical_co, or sela_co, make it required
    if (isVisibleForRole || this.currentUser.role == 'team_manager' || this.currentUser.role == 'technical_co' || this.currentUser.role == 'sela_co') {
      const schoolIdValue = schoolIdControl?.value;
      // Check if schools are loaded but no value is patched - always set validator if empty
      const hasSchoolsLoaded = this.schoolArray && this.schoolArray.length > 0;

      if (!schoolIdValue || schoolIdValue === '' || schoolIdValue === null || schoolIdValue === undefined) {
        // Use custom validator that explicitly checks for empty strings
        schoolIdControl?.setValidators([this.schoolIdRequiredValidator.bind(this)]);
      } else {
        schoolIdControl?.clearValidators();
      }
    } else {
      // Field is hidden, clear validators
      schoolIdControl?.clearValidators();
    }
    schoolIdControl?.updateValueAndValidity({ emitEvent: false });
  }

  // Returns true if school name should be selected (visible + applicable)
  private shouldRequireSchoolName(): boolean {
    // technical_co and sela_co should see schools like team_manager, so exclude them from the hidden list
    const isVisibleForRole = !(this.currentUser.role == 'referee' ||
      this.currentUser.role == 'sela_media_co' ||
      this.currentUser.role == 'sela_reg_tech_co' ||
      this.currentUser.role == 'sela_reg_co' ||
      this.currentUser.role == 'scouter');
    // For team_manager, technical_co, and sela_co, allow school selection regardless of isOffice permission
    const enabledByPermission = !!this.permissionKeyList?.isOffice ||
      this.currentUser.role == 'team_manager' ||
      this.currentUser.role == 'technical_co' ||
      this.currentUser.role == 'sela_co';
    const hasOptions = this.schoolArray && this.schoolArray.length > 0;
    return isVisibleForRole && enabledByPermission && hasOptions;
  }

  // Determine if educationLevel should use ng-multiselect (so multiple levels e.g. U15 & U18 can be shown)
  useNgMultiForEducation(): boolean {
    const roles = ['play_ground_co', 'technical_co', 'sela_co', 'worker', 'keeper'];
    const excludedSports = ['football', 'athletic', 'taekwondo'];
    // Taekwondo/athletic FC, RTC, RC, FTC: use multiselect so profile can show both education levels (e.g. U15 & U18)
    const isTaekwondoAthleticEduRoles = this.isTaekwondoAthletic() &&
      PersonalInformationPopupComponent.RC_RTC_FC_FTC_TAEKWONDO_ATHLETIC_ROLES.includes(this.currentUser?.role);
    if (isTaekwondoAthleticEduRoles) return true;
    return (
      roles.includes(this.currentUser?.role) &&
      !excludedSports.includes(this.sportType)
    );
  }


  // Sync ng-multiselect selected item from current control value
  private initEducationNgModelFromForm(): void {
    const ctrl = this.personalInformation.get('educationLevel');
    if (!ctrl) { return; }
    const val = ctrl.value;
    const ids: string[] = Array.isArray(val) ? val : (val ? [val] : []);
    if (ids.length === 0 || !Array.isArray(this.educationLevelListForDropdown)) {
      this.educationLevelNgModel = [];
      return;
    }
    this.educationLevelNgModel = this.educationLevelListForDropdown.filter((x: any) => ids.includes(x?._id));
    this.debugEducationLog('initFromForm');
  }

  // Handle ng-multiselect select (single selection)
  onEducationLevelSelect(item: any): void {
    const ctrl = this.personalInformation.get('educationLevel');
    if (ctrl) {
      const currentVal = ctrl.value;
      const ids: string[] = Array.isArray(currentVal) ? [...currentVal] : (currentVal ? [currentVal] : []);
      const newId = item?._id || item;
      if (!ids.includes(newId)) {
        ids.push(newId);
      }
      ctrl.patchValue(ids, { emitEvent: true });
      ctrl.markAsTouched();
    }
    // Keep ngModel array in sync
    const exists = this.educationLevelNgModel.find(x => x._id === item._id);
    if (!exists) {
      this.educationLevelNgModel = [...this.educationLevelNgModel, item];
    }
  }

  // Handle deselect of one item
  onEducationLevelDeSelect(item: any): void {
    const ctrl = this.personalInformation.get('educationLevel');
    if (ctrl) {
      const currentVal = ctrl.value;
      const ids: string[] = Array.isArray(currentVal) ? [...currentVal] : (currentVal ? [currentVal] : []);
      const removeId = item?._id || item;
      const updated = ids.filter(id => id !== removeId);
      ctrl.patchValue(updated, { emitEvent: true });
      ctrl.markAsTouched();
    }
    this.educationLevelNgModel = this.educationLevelNgModel.filter(x => x._id !== (item?._id || item));
  }

  // Clear education level selection
  onEducationLevelClear(): void {
    const ctrl = this.personalInformation.get('educationLevel');
    if (ctrl) {
      ctrl.patchValue([], { emitEvent: true });
      ctrl.markAsTouched();
    }
    this.educationLevelNgModel = [];
  }

  // Trigger field list reload whenever ng-multiselect selection changes
  onEducationSelectionChange(evt?: any): void {
    try {
      const beforeIds = (this.educationLevelNgModel || []).map((x: any) => x?._id);
      const ctrlVal = this.personalInformation.get('educationLevel')?.value;
      const dropdownIds = (this.educationLevelListForDropdown || []).map((x: any) => x?._id);
      console.log('EDU_DEBUG => selectionChange:before', { evt, beforeIds, ctrlVal, dropdownIds });
    } catch { /* no-op */ }
    // Update DOB calendar restrictions from first selected education level (e.g. individual_player profile)
    const firstId = (this.educationLevelNgModel && this.educationLevelNgModel.length > 0)
      ? (this.educationLevelNgModel[0]?._id || this.educationLevelNgModel[0])
      : null;
    if (firstId) {
      this.updateCalendarRestrictions(firstId);
    }
    // Let the library manage ngModel
    try {
      const afterIds = (this.educationLevelNgModel || []).map((x: any) => x?._id);
      console.log('EDU_DEBUG => selectionChange:after', { afterIds });
    } catch { /* no-op */ }
    // Debounce API refresh
    this.educationLevelChange$.next();
  }
  // ngModelChange bridge to ensure selection change always fires
  onEducationModelChange(newModel: any): void {
    try {
      console.log('EDU_DEBUG => ngModelChange', {
        newIds: (Array.isArray(newModel) ? newModel : [newModel]).map((x: any) => x?._id || x)
      });
    } catch { /* no-op */ }
    // Ensure our reference updates so Angular detects changes
    this.educationLevelNgModel = Array.isArray(newModel) ? [...newModel] : (newModel ? [newModel] : []);
    this.onEducationSelectionChange({ source: 'ngModelChange' });
  }
  private buildEducationLevelDropdownList(): void {
    const langIsEn = this.api.currentLanguage === 'en';
    this.educationLevelListForDropdown = (this.educationLevelList || []).map((level: any) => {
      return {
        ...level,
        name: langIsEn ? (level.admin_en || level.en || '') : (level.admin_ar || level.ar || level.admin_en || '')
      };
    });
    this.debugEducationLog('buildDropdown');
  }

  /** Used when flattening profile `educationLevels` / dropDownList payloads (boys vs girls). */
  private normalizeGenderForEducationDropdown(g: any): 'boy' | 'girl' | null {
    if (g == null || g === '') {
      return null;
    }
    const s = String(g).toLowerCase().trim();
    if (s === 'boy' || s === 'boys' || s === 'male' || s === 'm') {
      return 'boy';
    }
    if (s === 'girl' || s === 'girls' || s === 'female' || s === 'f') {
      return 'girl';
    }
    return null;
  }

  private flattenGroupedEducationLevels(group: any): any[] {
    if (Array.isArray(group)) {
      return group;
    }
    if (group && typeof group === 'object') {
      return [
        ...(group.primary || []),
        ...(group.secondary || []),
        ...(group.highSchool || [])
      ];
    }
    return [];
  }

  /**
   * Prefer `educationLevel` on the stored user; if empty, flatten `educationLevels` using login gender
   * (same tree as profile / dropDownList).
   */
  private extractEducationIdsFromStoredUser(user?: any): string[] {
    const u = user ?? this.currentUser;
    if (!u) {
      return [];
    }
    const fromLevel = this.extractEducationIds(u.educationLevel);
    if (fromLevel.length > 0) {
      return fromLevel;
    }
    return this.extractEducationIds(u.educationLevels);
  }

  /** Level objects from stored user for label fallback (includes gender-scoped `educationLevels` tree). */
  private flattenStoredUserEducationLevelObjects(user?: any): any[] {
    const u = user ?? this.currentUser;
    if (!u) {
      return [];
    }
    const edu = u.educationLevel;
    if (Array.isArray(edu)) {
      return edu.filter((e: any) => e && typeof e === 'object' && e._id);
    }
    if (edu && typeof edu === 'object' && edu._id) {
      return [edu];
    }
    const tree = u.educationLevels;
    if (!tree || typeof tree !== 'object') {
      return [];
    }
    const g = this.normalizeGenderForEducationDropdown(this.gender ?? this.currentUser?.gender);
    if (g === 'boy' && tree.boys !== undefined) {
      return this.flattenGroupedEducationLevels(tree.boys);
    }
    if (g === 'girl' && tree.girls !== undefined) {
      const gx = tree.girls;
      return Array.isArray(gx) ? gx : this.flattenGroupedEducationLevels(gx);
    }
    return [
      ...this.flattenGroupedEducationLevels(tree.boys),
      ...(Array.isArray(tree.girls) ? tree.girls : this.flattenGroupedEducationLevels(tree.girls)),
    ];
  }

  // Normalize various shapes (array of ids, array of objects, single id/object, { girls, boys } tree)
  private extractEducationIds(source: any): string[] {
    if (!source) {
      return [];
    }
    const genderForTree = this.normalizeGenderForEducationDropdown(this.gender ?? this.currentUser?.gender);

    const collect = (val: any, depth: number): string[] => {
      if (val == null || depth > 10) {
        return [];
      }
      if (typeof val === 'string') {
        const t = val.trim();
        return t.length > 0 ? [t] : [];
      }
      if (Array.isArray(val)) {
        const ids: string[] = [];
        for (const item of val) {
          ids.push(...collect(item, depth + 1));
        }
        return ids;
      }
      if (typeof val === 'object') {
        if (val._id) {
          const id = String(val._id).trim();
          return id.length > 0 ? [id] : [];
        }
        if (val.girls !== undefined || val.boys !== undefined) {
          const flatBoys = this.flattenGroupedEducationLevels(val.boys);
          const flatGirls = Array.isArray(val.girls) ? val.girls : this.flattenGroupedEducationLevels(val.girls);
          if (genderForTree === 'boy') {
            return collect(flatBoys, depth + 1);
          }
          if (genderForTree === 'girl') {
            return collect(flatGirls, depth + 1);
          }
          return [...collect(flatBoys, depth + 1), ...collect(flatGirls, depth + 1)];
        }
        const ids: string[] = [];
        for (const k of Object.keys(val)) {
          ids.push(...collect(val[k], depth + 1));
        }
        return ids;
      }
      return [];
    };

    try {
      const raw = collect(source, 0);
      const seen = new Set<string>();
      const out: string[] = [];
      for (const id of raw) {
        const n = String(id).trim();
        if (n.length > 0 && !seen.has(n)) {
          seen.add(n);
          out.push(n);
        }
      }
      // Full gender catalog can contain dozens of levels — do not treat as multi-select profile state.
      if (out.length > 40) {
        return [];
      }
      return out;
    } catch {
      return [];
    }
  }
  // Force-sync selection from profile array when using ng-multiselect
  private syncEducationSelectionFromProfile(): void {
    if (!this.useNgMultiForEducation()) { return; }
    const ids = (this.profileEducationLevelList && this.profileEducationLevelList.length > 0)
      ? this.profileEducationLevelList
      : (this.profileEducationLevel ? [this.profileEducationLevel] : []);
    if (!ids || ids.length === 0) { return; }
    // Update form control as array without emitting events
    const ctrl = this.personalInformation.get('educationLevel');
    if (ctrl) {
      ctrl.setValue(ids, { emitEvent: false });
    }
    // Update ngModel selected items
    if (Array.isArray(this.educationLevelListForDropdown) && this.educationLevelListForDropdown.length > 0) {
      const selectedItems = this.educationLevelListForDropdown.filter((x: any) => ids.includes(x?._id));
      // Force change detection by cloning
      this.educationLevelNgModel = [...selectedItems];
      setTimeout(() => {
        this.educationLevelNgModel = [...selectedItems];
      }, 50);
    }
    this.debugEducationLog('syncFromProfile');
  }
}
