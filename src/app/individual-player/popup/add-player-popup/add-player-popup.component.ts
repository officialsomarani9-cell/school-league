import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  OnChanges,
  SimpleChanges,
  Output,
  ChangeDetectorRef,
} from '@angular/core';
import {
  Validators,
  FormBuilder,
  FormGroup,
  FormControl,
  NonNullableFormBuilder,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import {
  CountryISO,
  PhoneNumberFormat,
  SearchCountryField,
} from 'ngx-intl-tel-input';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { DateFormatterService, DateType } from 'ngx-hijri-gregorian-datepicker';
import {
  START_WITH_ONE,
  START_WITH_TWO,
} from 'src/app/_services/constants';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
import { ActivatedRoute, Router } from '@angular/router';

declare var jQuery: any;

// Local patterns for individual player - strict validation: exactly 10 digits
// Saudi ID must start with 1, Non-Saudi ID must start with 2
const SAUDI_ID_PATTERN = /^1\d{9}$/; // Exactly 10 digits starting with 1
const NON_SAUDI_ID_PATTERN = /^2\d{9}$/; // Exactly 10 digits starting with 2

@Component({
  selector: 'app-individual-player-add-player',
  templateUrl: './add-player-popup.component.html',
  styleUrls: ['./add-player-popup.component.css']
})
export class IndividualPlayerAddPlayerPopupComponent implements OnInit, OnChanges {
  @Input() role: string = 'add';
  @Input() recievedTeamId: any = null;
  @Input() recievedPlayerId: any = null;
  /**
   * When opened from team registration stepper, this carries the selections
   * made in step 1 (sport type, education level, weight / sport name / team name).
   * Used mainly for display in the light-blue bar at the top of the popup.
   */
  @Input() registrationSelections: {
    sportType: string;
    sportTypeId?: string;
    educationLevel: string;
    educationLevelId?: string;
    educationLevelIcon?: string;
    teamName: string;
    weight?: string;
    sportName?: string;
  } | null = null;
  /** When true, hide the internal modal header (used when embedded inside stepper wrapper). */
  @Input() hideHeader: boolean = false;
  @Output() playerAddedOrEdited: EventEmitter<any> = new EventEmitter();
  @Output() finalSubmit: EventEmitter<any> = new EventEmitter();

  sportType: string = 'football';
  isMedicalImage = true;
  isNationalImage = true;
  ismukeenImage = true;
  isIqamaImage = true;
  thumbnaiMedicalImg: string;
  originalMedicalImg: string;
  showCrossButton: boolean = true;
  originalIqamaIdImgUrl: any;
  thumbnailIqamaIdImgUrl: any;
  saudiIdAlreadyExist: boolean;
  iqamaIdAlreadyExist: boolean;
  btnDisabled = false;
  date: NgbDateStruct;
  maxGreg: any = {};
  minGreg: any = {};
  minHijri: any = {};
  maxHijri: any = {};
  convertedDOB: any;
  selectedDate: NgbDateStruct;
  selectedDateType = DateType.Gregorian;
  preferredCountries: CountryISO[] = [
    CountryISO.UnitedStates,
    CountryISO.UnitedKingdom,
  ];
  SearchCountryField = SearchCountryField;
  customDatePkr: any = 'customDatePkr';
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  separateDialCode = true;
  user: any;
  private verifyIdTimer: any;

  selectedType: string = '';
  nationalitiesArray: any;
  allNationalitiesArray: any;
  hijeriDOB: boolean;
  gorginaDOB: boolean;
  public nationalitySearch: FormControl = new FormControl();
  nationalitiesArrayAll: any = [];
  clubPlayerList: any;
  playerPositionsList: any;
  medicalConditionsList: any;
  medicalCondition: any = '';
  imgError: boolean;
  original: any;
  originalIdImgUrl: any;
  IsAllowedToEditIdNo: boolean = true;

  // New fields for individual player
  playerSportTypeList: any[] = [];
  sportNameList: any[] = [];
  trackCategoryList: any[] = [];
  isGenderDisabled: boolean = false;
  educationLevelList: any[] = [];
  beltList: any[] = [
    { id: 'white', en: 'White Belt', ar: 'الحزام الأبيض' },
    { id: 'yellow', en: 'Yellow Belt', ar: 'الحزام الأصفر' },
    { id: 'green', en: 'Green Belt', ar: 'الحزام الأخضر' },
    { id: 'blue', en: 'Blue Belt', ar: 'الحزام الأزرق' },
    { id: 'red', en: 'Red Belt', ar: 'الحزام الأحمر' },
    { id: 'black', en: 'Black Belt', ar: 'الحزام الأسود' }
  ];
  /** Weight categories from individual/v1/filters API (Taekwondo only). */
  weightCategoryListFromApi: any[] = [];
  /** Belt colors from individual/v1/filters API (Taekwondo only). */
  beltColorsListFromApi: any[] = [];
  weightClassList: any[] = [];
  leagueStatusSettings: any = {
    singleSelection: false,
    idField: '_id',
    textField: 'en',
    selectAllText: 'Select all',
    unSelectAllText: 'UnSelect all',
    itemsShowLimit: 3,
    allowSearchFilter: true,
  };
  sportNameDropdownSettings: any = {
    singleSelection: false,
    idField: 'id',
    textField: 'en',
    selectAllText: 'Select All',
    unSelectAllText: 'UnSelect All',
    itemsShowLimit: 3,
    allowSearchFilter: true,
  };
  trackCategoryDropdownSettings: any = {
    singleSelection: false,
    idField: 'id',
    textField: 'en',
    selectAllText: 'Select All',
    unSelectAllText: 'UnSelect All',
    itemsShowLimit: 3,
    allowSearchFilter: true,
  };

  // Getter to ensure settings are always available
  get trackCategorySettings(): any {
    // Always ensure settings are properly initialized
    if (!this.trackCategoryDropdownSettings || !this.trackCategoryDropdownSettings.idField) {
      const currentLang = this.api?.currentLanguage || 'en';
      this.trackCategoryDropdownSettings = {
        singleSelection: false,
        idField: 'id',
        textField: currentLang == 'en' ? 'en' : 'ar',
        selectAllText: currentLang == 'en' ? 'Select All' : 'اختر الكل',
        unSelectAllText: currentLang == 'en' ? 'UnSelect All' : 'إلغاء تحديد الكل',
        itemsShowLimit: 3,
        allowSearchFilter: true,
      };
    }
    return this.trackCategoryDropdownSettings;
  }

  playerFormGroup: FormGroup;
  isLoading: boolean = false;

  constructor(
    private storageService: StorageService,
    public api: AuthService,
    private activeRoute: ActivatedRoute,
    private router: Router,
    private _formBuilder: NonNullableFormBuilder,
    private dateFormatterService: DateFormatterService,
    private changeDetection: ChangeDetectorRef
  ) {
    this.playerFormGroup = this._formBuilder.group({
      profileImage: [{ thumbnail: '', original: '' }],
      firstName: ['', Validators.required],
      middleName: ['', Validators.required],
      firstNameArabic: ['', Validators.required],
      middleNameArabic: ['', Validators.required],
      lastNameArabic: ['', Validators.required],
      lastName: ['', Validators.required],
      educationLevel: ['', Validators.required],
      dob: ['', Validators.required],
      convertedDOB: [''],
      nationalityType: ['saudi', Validators.required],
      nationality: [[]],
      nationalId: [
        '',
        [
          Validators.required,
          Validators.pattern(SAUDI_ID_PATTERN),
          Validators.minLength(10),
          Validators.maxLength(10),
        ],
      ],
      saudiId: [''],
      iqamaId: [''],
      withIqama: [false],
      governmentId: [''],
      nationalIdCopy: [{ thumbnail: '', original: '' }],
      iqamaIdCopy: [{ thumbnail: '', original: '' }],
      muqeemId: [''],
      muqeemIdCopy: [{ thumbnail: '', original: '' }],
      phone: [''],
      countryCode: [''],
      playerPhoneObj: [''],
      parentPhone: [''],
      parentPhoneCountryCode: [''],
      parentPhoneObj: ['', Validators.required],
      isPlayedFor: ['', Validators.required],
      sportsAcademy: [''],
      isMedicalllyFit: ['', Validators.required],
      medicalSituationReport: [{ thumbnail: '', original: '' }],
      medicalDescription: [''],
      playerExpDescription: [''],
      medicalDisclaimer: [false, [this.trueCheckboxValidator]],
      allowToShoot: [false, [this.trueCheckboxValidator]],
      // New fields
      gender: ['boy', Validators.required],
      playerSportType: [[], Validators.required],
      sportName: [[]], // Optional for both add and edit
      trackCategory: [[]],
      weight: [],
      belt: ['']
    });
  }

  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type') || 'football';
    this.user = this.storageService.getUser();
    // Update settings with current language
    this.leagueStatusSettings = {
      ...this.leagueStatusSettings,
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
    };
    this.sportNameDropdownSettings = {
      ...this.sportNameDropdownSettings,
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select All' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect All' : 'إلغاء تحديد الكل',
    };
    // Ensure trackCategoryDropdownSettings is always initialized
    this.trackCategoryDropdownSettings = {
      singleSelection: false,
      idField: 'id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select All' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect All' : 'إلغاء تحديد الكل',
      itemsShowLimit: 3,
      allowSearchFilter: true,
    };
    this.getDropDownListData();
    this.nationalities();
    this.getMinDate();
    this.getEducationLevels();

    // Disable Player Sport Type for team_manager users (they can't change it)
    if (this.user?.role === 'team_manager') {
      const isAddMode = this.role === 'add' || this.role === 'addNewPlayer' || (!this.role && !this.recievedPlayerId);
      if (isAddMode) {
        // Disable the control to prevent dropdown from opening
        setTimeout(() => {
          const playerSportTypeControl = this.playerFormGroup.get('playerSportType');
          if (playerSportTypeControl) {
            playerSportTypeControl.disable();
          }
        }, 200);
      }
    }

    // Load player data if editing (check in ngOnChanges as well for when inputs change)
    if (this.role === 'editPlayer' && this.recievedPlayerId) {
      this.loadPlayerData();
    }

    // Subscribe to sportName changes to populate track category when Running is selected
    this.playerFormGroup.get('sportName')?.valueChanges.subscribe(() => {
      // Use setTimeout to ensure the value is fully updated before checking
      setTimeout(() => {
        this.onSportNameChange(null);
      }, 0);
    });

    // Subscribe to gender changes to reload education levels
    this.playerFormGroup.get('gender')?.valueChanges.subscribe(() => {
      this.getEducationLevels();
      this.weightCategoryListFromApi = [];
      this.beltColorsListFromApi = [];
      //this.playerFormGroup.get('weight')?.patchValue('');
    });

    // Subscribe to education level changes to update calendar year restrictions
    this.playerFormGroup.get('educationLevel')?.valueChanges.subscribe((educationLevelId: string) => {
      if (educationLevelId) {
        this.updateCalendarRestrictions(educationLevelId);
        const gender = this.playerFormGroup.get('gender')?.value || 'boy';
        this.getIndividualFilters(educationLevelId, gender);
      } else {
        this.weightCategoryListFromApi = [];
        this.beltColorsListFromApi = [];
        //this.playerFormGroup.get('weight')?.patchValue('');
      }
    });

    this.nationalitySearch.valueChanges.subscribe(() => {
      let search = this.nationalitySearch.value?.toLowerCase() || '';
      let dataall = this.nationalitiesArray;
      if (search) {
        let filteredData: any = [];
        if (this.api.currentLanguage == 'en') {
          dataall.forEach((element: any) => {
            if (element.name?.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element);
            }
          });
        } else {
          dataall.forEach((element: any) => {
            if (element.name_ar?.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element);
            }
          });
        }
        this.nationalitiesArray = filteredData;
      } else {
        this.nationalitiesArray = this.nationalitiesArrayAll;
      }
    });

    // When opened from team registration stepper with Athletic + Running,
    // forcefully initialize Track Category dropdown so it is visible in step 2
    if (this.registrationSelections) {
      const sportTypeId = (this.registrationSelections.sportTypeId || this.registrationSelections.sportType || '').toLowerCase();
      const rawSportName = this.registrationSelections.sportName;
      const sportNameArr = Array.isArray(rawSportName)
        ? rawSportName
        : rawSportName
          ? [rawSportName]
          : [];
      const hasRunningFromStep1 = sportNameArr.some((name: any) => String(name).toLowerCase() === 'running');

      // if (sportTypeId === 'athletic' && hasRunningFromStep1) {
      // Static track categories for running
      this.trackCategoryList = [
        { id: '60', en: '60 M', ar: '60 متر' },
        { id: '120', en: '120 M', ar: '120 متر' },
        { id: '600', en: '600 M', ar: '600 متر' }
      ];
      // Ensure settings are initialized
      if (!this.trackCategoryDropdownSettings || !this.trackCategoryDropdownSettings.idField) {
        this.trackCategoryDropdownSettings = {
          singleSelection: false,
          idField: 'id',
          textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
          selectAllText: this.api.currentLanguage == 'en' ? 'Select All' : 'اختر الكل',
          unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect All' : 'إلغاء تحديد الكل',
          itemsShowLimit: 3,
          allowSearchFilter: true,
        };
      }
      // Make track category required in this flow
      this.playerFormGroup.get('trackCategory')?.setValidators([Validators.required]);
      this.playerFormGroup.get('trackCategory')?.updateValueAndValidity();
      //}
    }
  }

  getDropDownListData(): void {
    let obj: any = {
      sportType: this.sportType,
      role: this.user?.role || 'individual_player',
      gender: this.user?.gender || 'boy'
    };

    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((resp: any) => {
      if (resp.status === 200) {
        this.clubPlayerList = resp.data.data?.clubPlayers || [];
        resp.data.data?.playerPositions?.forEach((obj: any) => {
          if (obj.positionSportType == this.sportType) {
            this.playerPositionsList = obj.records;
          }
        });
        this.medicalConditionsList = resp.data.data?.medicalConditions || [];

        // Load sport types from profile API instead of hardcoding
        this.loadProfileSportTypes();
      }
      this.api.loaderOn(false);
    });
  }

  loadProfileSportTypes(): void {
    // Always load from profile API for both add and edit modes
    // Fetch profile to get sportType array and gender
    let obj: any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res.status === 200 && res.data) {
        const sportTypeArray = res.data.sportType || [];
        const gender = res.data.gender || 'boy'; // Default to 'boy' if not found

        // Map sport types to dropdown format
        const sportTypeMap: any = {
          'taekwondo': {
            _id: 'taekwondo',
            en: 'Taekwondo',
            ar: 'التايكوندو'
          },
          'athletic': {
            _id: 'athletic',
            en: 'Athletic',
            ar: 'ألعاب القوى'
          }
        };

        // Filter and map only the sport types that exist in the profile
        this.playerSportTypeList = sportTypeArray
          .filter((type: string) => sportTypeMap[type])
          .map((type: string) => sportTypeMap[type]);

        // If no sport types in profile, use default list
        if (this.playerSportTypeList.length === 0) {
          this.playerSportTypeList = [
            {
              _id: 'taekwondo',
              en: 'Taekwondo',
              ar: 'التايكوندو'
            },
            {
              _id: 'athletic',
              en: 'Athletic',
              ar: 'ألعاب القوى'
            }
          ];
        }

        // Pre-select and disable gender from profile
        this.preSelectAndDisableGender(gender);

        // Pre-select sport types from profile (but keep editable)
        setTimeout(() => {
          this.preSelectSportTypes();
          // Set validators based on selected sport types
          this.updateValidatorsBasedOnSportTypes();
        }, 150);
      } else {
        // Fallback to default list if API fails
        this.playerSportTypeList = [
          {
            _id: 'taekwondo',
            en: 'Taekwondo',
            ar: 'التايكوندو'
          },
          {
            _id: 'athletic',
            en: 'Athletic',
            ar: 'ألعاب القوى'
          }
        ];
        setTimeout(() => {
          this.preSelectSportTypeForTeamManager();
        }, 100);
      }
    }, (error) => {
      // Fallback to default list if API fails
      console.error('Error loading profile sport types:', error);
      this.playerSportTypeList = [
        {
          _id: 'taekwondo',
          en: 'Taekwondo',
          ar: 'التايكوندو'
        },
        {
          _id: 'athletic',
          en: 'Athletic',
          ar: 'ألعاب القوى'
        }
      ];
      setTimeout(() => {
        this.preSelectSportTypeForTeamManager();
      }, 100);
    });
  }

  loadProfileDataForEdit(playerData: any): void {
    // Fetch profile API to get gender and sportType for edit mode
    let obj: any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res.status === 200 && res.data) {
        const sportTypeArray = res.data.sportType || [];
        const gender = res.data.gender || playerData.gender || 'boy';

        // Map sport types to dropdown format
        const sportTypeMap: any = {
          'taekwondo': {
            _id: 'taekwondo',
            en: 'Taekwondo',
            ar: 'التايكوندو'
          },
          'athletic': {
            _id: 'athletic',
            en: 'Athletic',
            ar: 'ألعاب القوى'
          }
        };

        // Filter and map only the sport types that exist in the profile
        const profileSportTypes = sportTypeArray
          .filter((type: string) => sportTypeMap[type])
          .map((type: string) => sportTypeMap[type]);

        // Update playerSportTypeList if needed
        if (profileSportTypes.length > 0) {
          this.playerSportTypeList = profileSportTypes;
        }

        // Pre-select and disable gender from profile
        this.preSelectAndDisableGender(gender);

        // Handle playerSportType - use profile sport types, then disable
        if (profileSportTypes.length > 0) {
          // Load sport names based on profile sport types
          this.loadSportNames(profileSportTypes.map((st: any) => st._id));

          // Pre-select profile sport types (but keep editable)
          setTimeout(() => {
            const playerSportTypeControl = this.playerFormGroup.get('playerSportType');
            if (playerSportTypeControl) {
              // Ensure control is enabled
              playerSportTypeControl.enable();
              playerSportTypeControl.patchValue(profileSportTypes);

              // Update validators and trigger change handler to load sport names
              setTimeout(() => {
                this.updateValidatorsBasedOnSportTypes();
                this.onPlayerSportTypeChange(null);
              }, 100);
            }
          }, 200);
        } else {
          // Fallback: use player data sport types but still disable
          if (playerData.playerSportType && Array.isArray(playerData.playerSportType)) {
            this.loadSportNames(playerData.playerSportType);
            const mappedSportTypes = playerData.playerSportType.map((type: string) => {
              return this.playerSportTypeList.find((st: any) => st._id === type) || type;
            });
            setTimeout(() => {
              const playerSportTypeControl = this.playerFormGroup.get('playerSportType');
              if (playerSportTypeControl) {
                // Ensure control is enabled
                playerSportTypeControl.enable();
                playerSportTypeControl.patchValue(mappedSportTypes);
                setTimeout(() => {
                  this.updateValidatorsBasedOnSportTypes();
                  this.onPlayerSportTypeChange(null);
                }, 100);
              }
            }, 200);
          }
        }

        // Now load player's sport names and track categories (after sport types are set)
        setTimeout(() => {
          this.loadPlayerSportData(playerData);
        }, 500);
      } else {
        // If profile API fails, still disable but use player data
        this.loadPlayerSportData(playerData);
        this.preSelectAndDisableGender(playerData.gender || 'boy');
      }
    }, (error) => {
      // If profile API fails, still disable but use player data
      console.error('Error loading profile for edit:', error);
      this.loadPlayerSportData(playerData);
      this.preSelectAndDisableGender(playerData.gender || 'boy');
    });
  }

  loadPlayerSportData(playerData: any): void {
    // Handle playerSportType - map string array to objects if needed
    if (playerData.playerSportType && Array.isArray(playerData.playerSportType)) {
      // Load sport names based on selected sport types first (this populates sportNameList)
      this.loadSportNames(playerData.playerSportType);

      // Map to objects that match the dropdown format
      const mappedSportTypes = playerData.playerSportType.map((type: string) => {
        return this.playerSportTypeList.find((st: any) => st._id === type) || type;
      });

      // Only patch if control is not already disabled (to avoid overriding profile values)
      const playerSportTypeControl = this.playerFormGroup.get('playerSportType');
      if (playerSportTypeControl && !playerSportTypeControl.disabled) {
        playerSportTypeControl.patchValue(mappedSportTypes);
      }
    }

    // Handle sportName - map string array to objects (after sportNameList is populated)
    if (playerData.sportName && Array.isArray(playerData.sportName) && playerData.sportName.length > 0) {
      // Ensure sportNameList is populated (in case loadSportNames wasn't called)
      if (this.sportNameList.length === 0 && playerData.playerSportType) {
        this.loadSportNames(playerData.playerSportType);
      }

      // Check if Athletic is selected - if so, filter out taekwondo from sportName
      const hasAthletic = playerData.playerSportType && Array.isArray(playerData.playerSportType) &&
        playerData.playerSportType.some((type: string) => type === 'athletic');

      // Filter out taekwondo if Athletic is selected (sportName should only contain athletic sports)
      let filteredSportNames = playerData.sportName;
      if (hasAthletic) {
        filteredSportNames = playerData.sportName.filter((name: string) => {
          const nameLower = name.toLowerCase();
          // Remove taekwondo, only keep athletic sports (running, long jump, shot put)
          return nameLower !== 'taekwondo' && (nameLower === 'running' || nameLower === 'long jump' || nameLower === 'shot put');
        });
      }

      // Only map sport names that exist in the current sportNameList
      const mappedSportNames = filteredSportNames.map((name: string) => {
        const found = this.sportNameList.find((sn: any) => sn.id === name || sn.id === name.toLowerCase());
        return found;
      }).filter((item: any) => item); // Remove undefined/null values

      if (mappedSportNames.length > 0) {
        this.playerFormGroup.get('sportName')?.patchValue(mappedSportNames);

        // Check if running is selected to load track categories
        const hasRunning = playerData.sportName.includes('running');
        if (hasRunning) {
          // Load track categories for running (display order: 60 M, 120 M, 600 M)
          this.trackCategoryList = [
            { id: '60', en: '60 M', ar: '60 متر' },
            { id: '120', en: '120 M', ar: '120 متر' },
            { id: '600', en: '600 M', ar: '600 متر' }
          ];

          // Handle trackCategory - map string array to objects
          if (playerData.trackCategory && Array.isArray(playerData.trackCategory) && playerData.trackCategory.length > 0) {
            const mappedTrackCategories = playerData.trackCategory.map((cat: string) => {
              return this.trackCategoryList.find((tc: any) => tc.id === cat) || cat;
            }).filter((item: any) => item);

            if (mappedTrackCategories.length > 0) {
              this.playerFormGroup.get('trackCategory')?.patchValue(mappedTrackCategories);
            }
          }
        }
      }
    }

    // After sport types and sport names are loaded, pre-load Taekwondo weight categories for edit mode
    if (this.hasTaekwondoSelected() && playerData.educationLevel) {
      const gender =
        this.playerFormGroup.get('gender')?.value ||
        this.user?.gender ||
        'boy';
      this.getIndividualFilters(playerData.educationLevel, gender, playerData.weight);
    }
  }

  preSelectAndDisableGender(gender: string): void {
    const genderControl = this.playerFormGroup.get('gender');
    if (genderControl) {
      // Set disabled flag
      this.isGenderDisabled = true;

      // Validate gender value (should be 'boy' or 'girl')
      const validGender = (gender === 'boy' || gender === 'girl') ? gender : 'boy';

      // Pre-select gender from profile
      genderControl.patchValue(validGender);

      // Disable the control to prevent dropdown from opening
      genderControl.disable();

      // Force disable dropdown using DOM manipulation
      setTimeout(() => {
        this.forceDisableGenderDropdown();
      }, 100);
    }
  }

  forceDisableGenderDropdown(): void {
    // Find the mat-select element and prevent it from opening
    const matSelectElement = document.querySelector('mat-select[formcontrolname="gender"]');
    if (matSelectElement) {
      // Prevent click events on all interactive elements
      const preventClick = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      };

      matSelectElement.removeEventListener('click', preventClick, true);
      matSelectElement.removeEventListener('mousedown', preventClick, true);
      matSelectElement.removeEventListener('touchstart', preventClick, true);

      matSelectElement.addEventListener('click', preventClick, true);
      matSelectElement.addEventListener('mousedown', preventClick, true);
      matSelectElement.addEventListener('touchstart', preventClick, true);

      // Add CSS to prevent interaction
      (matSelectElement as HTMLElement).style.pointerEvents = 'none';
      (matSelectElement as HTMLElement).style.cursor = 'not-allowed';
      (matSelectElement as HTMLElement).style.opacity = '0.6';
    }
  }

  updateValidatorsBasedOnSportTypes(): void {
    // Get current sport types from form
    const rawValue = this.playerFormGroup.get('playerSportType')?.value;
    const selectedTypes = Array.isArray(rawValue)
      ? rawValue
      : rawValue
        ? [rawValue]
        : [];

    if (selectedTypes && selectedTypes.length > 0) {
      const hasTaekwondo = selectedTypes.some((type: any) => {
        const typeId = typeof type === 'string' ? type : type._id || type;
        return typeId === 'taekwondo';
      });
      const hasAthletic = selectedTypes.some((type: any) => {
        const typeId = typeof type === 'string' ? type : type._id || type;
        return typeId === 'athletic';
      });

      // Sport name is optional for both add and edit (no required validator)
      this.playerFormGroup.get('sportName')?.clearValidators();
      this.playerFormGroup.get('sportName')?.updateValueAndValidity();
      // Taekwondo belt is mandatory.
      if (hasTaekwondo) {
        this.playerFormGroup.get('belt')?.setValidators([Validators.required]);
      } else {
        this.playerFormGroup.get('belt')?.clearValidators();
      }
      this.playerFormGroup.get('belt')?.updateValueAndValidity();
    } else {
      // No sport types selected - remove sportName validator
      this.playerFormGroup.get('sportName')?.clearValidators();
      this.playerFormGroup.get('sportName')?.updateValueAndValidity();
      this.playerFormGroup.get('belt')?.clearValidators();
      this.playerFormGroup.get('belt')?.updateValueAndValidity();
    }
  }

  preSelectSportTypes(): void {
    const playerSportTypeControl = this.playerFormGroup.get('playerSportType');
    if (playerSportTypeControl && this.playerSportTypeList.length > 0) {
      // Ensure control is enabled (editable)
      playerSportTypeControl.enable();

      // Update settings to keep dropdown enabled
      this.leagueStatusSettings = {
        ...this.leagueStatusSettings,
        disabled: false
      };

      // Pre-select all sport types from profile
      playerSportTypeControl.patchValue(this.playerSportTypeList);

      // Update validators based on selected sport types
      setTimeout(() => {
        this.updateValidatorsBasedOnSportTypes();
        // Trigger onPlayerSportTypeChange to load sport names if athletic is selected
        this.onPlayerSportTypeChange(null);
      }, 200);
    }
  }

  forceDisableDropdown(): void {
    // Find the dropdown element and prevent it from opening
    const dropdownElement = document.querySelector('ng-multiselect-dropdown[formcontrolname="playerSportType"]');
    if (dropdownElement) {
      // Prevent click events on all interactive elements
      const allClickableElements = dropdownElement.querySelectorAll('*');
      allClickableElements.forEach((element: any) => {
        // Remove existing listeners and add new ones
        const preventClick = (e: Event) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return false;
        };

        element.removeEventListener('click', preventClick, true);
        element.removeEventListener('mousedown', preventClick, true);
        element.removeEventListener('touchstart', preventClick, true);

        element.addEventListener('click', preventClick, true);
        element.addEventListener('mousedown', preventClick, true);
        element.addEventListener('touchstart', preventClick, true);

        // Add CSS to prevent interaction
        (element as HTMLElement).style.pointerEvents = 'none';
        (element as HTMLElement).style.cursor = 'not-allowed';
      });

      // Specifically target the dropdown input and button
      const inputElement = dropdownElement.querySelector('.multiselect-dropdown');
      if (inputElement) {
        (inputElement as HTMLElement).style.pointerEvents = 'none';
        (inputElement as HTMLElement).style.cursor = 'not-allowed';
        (inputElement as HTMLElement).style.opacity = '0.6';
      }

      // Prevent clicks on the dropdown arrow/button
      const arrowElement = dropdownElement.querySelector('.dropdown-btn');
      if (arrowElement) {
        (arrowElement as HTMLElement).style.pointerEvents = 'none';
        (arrowElement as HTMLElement).style.cursor = 'not-allowed';
      }

      // Hide any open dropdown list
      const dropdownList = dropdownElement.querySelector('.dropdown-list');
      if (dropdownList) {
        (dropdownList as HTMLElement).style.display = 'none';
      }

      // Prevent the entire dropdown wrapper from being clickable
      (dropdownElement as HTMLElement).style.pointerEvents = 'none';
      (dropdownElement as HTMLElement).style.cursor = 'not-allowed';
    }
  }

  // Pre-select Player Sport Type for team_manager based on login sport type
  preSelectSportTypeForTeamManager(): void {
    // Only pre-select when adding a new player (not editing)
    // Check for both 'add' and 'addNewPlayer' role values, or when role is undefined/null and no playerId
    const isAddMode = this.role === 'add' || this.role === 'addNewPlayer' || (!this.role && !this.recievedPlayerId);

    if (isAddMode && this.user?.role === 'team_manager') {
      const currentSportType = this.storageService.getItem('type');
      const individualSportTypes = ['athletic', 'taekwondo'];

      if (currentSportType && individualSportTypes.includes(currentSportType.toLowerCase())) {
        // Find the sport type object from playerSportTypeList
        const sportTypeObj = this.playerSportTypeList.find((st: any) => st._id === currentSportType.toLowerCase());

        if (sportTypeObj && this.playerFormGroup) {
          // Ensure form control exists before patching
          const playerSportTypeControl = this.playerFormGroup.get('playerSportType');
          if (playerSportTypeControl) {
            // Disable the control first to prevent dropdown from opening
            playerSportTypeControl.disable();

            // Pre-select the sport type
            playerSportTypeControl.patchValue([sportTypeObj]);

            // Trigger the change handler to load sport names and track categories
            // Use setTimeout to ensure the form control is updated and UI is ready
            setTimeout(() => {
              this.onPlayerSportTypeChange(null);
            }, 300);
          }
        }
      }
    }
  }


  nationalities(): void {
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

  getMinDate(): void {
    // Default calendar range: combined youth years 2008–2014
    // Set min date to January 1, 2008
    this.minGreg = { year: 2008, month: 1, day: 1 };
    // Set max date to December 31, 2014
    this.maxGreg = { year: 2014, month: 12, day: 31 };

    // Convert to Hijri dates for Hijri calendar
    // Approximate Hijri years for 2008–2014
    // 2008 Gregorian ≈ 1429–1430 Hijri
    // 2014 Gregorian ≈ 1435–1436 Hijri
    this.minHijri = { year: 1429, month: 1, day: 1 };
    this.maxHijri = { year: 1436, month: 12, day: 30 };

    // Set default selectedDate to a year within the allowed range if not already set
    // This prevents the calendar from defaulting to current year (2026)
    if (!this.selectedDate || !this.selectedDate.year || this.selectedDate.year < 2008 || this.selectedDate.year > 2014) {
      // Center default around U15 range
      this.selectedDate = { year: 2012, month: 1, day: 1 };
    }
  }

  /**
   * Force DOB calendar years by U15/U18: U15 = 2012–2014, U18 = 2008–2010.
   * Returns true if level name/id indicates U15 or U18 and ranges were applied.
   */
  private applyU15U18CalendarForce(level: any): boolean {
    if (!level) return false;
    const name = String(
      level.admin_en ||
      level.admin_ar ||
      level.en ||
      level.ar ||
      level.en_year ||
      level.ar_year ||
      level._id ||
      ''
    ).toUpperCase();
    const id = String(level._id || '');
    // Match by label (contains U15/U18) OR by known education level ids
    const isU18 =
      name.includes('U18') ||
      id === '696dff212d761b15374419b3'; // High School U18
    const isU15 =
      name.includes('U15') ||
      id === '695f819ad34941327a78d045'; // Secondary U15
    if (isU18) {
      // High School U18: allow only 2008, 2009, and 2010
      this.minGreg = { year: 2008, month: 1, day: 1 };
      this.maxGreg = { year: 2010, month: 12, day: 31 };
      // Approximate Hijri range for 2008–2010 Gregorian
      this.minHijri = { year: 1429, month: 1, day: 1 };
      this.maxHijri = { year: 1432, month: 12, day: 30 };
      return true;
    }
    if (isU15) {
      // U15: allow only 2012, 2013, and 2014
      this.minGreg = { year: 2012, month: 1, day: 1 };
      this.maxGreg = { year: 2014, month: 12, day: 31 };
      // Approximate Hijri range for 2012–2014 Gregorian
      this.minHijri = { year: 1433, month: 1, day: 1 };
      this.maxHijri = { year: 1436, month: 12, day: 30 };
      return true;
    }
    return false;
  }

  /**
   * Update calendar year restrictions based on selected education level's age group.
   * U15: 2012–2014, U18: 2008–2010 (forced when level name contains U15/U18).
   */
  updateCalendarRestrictions(educationLevelId: string): void {
    if (!educationLevelId || !this.educationLevelList || this.educationLevelList.length === 0) {
      return;
    }

    // Try to find by _id first
    let selectedEducationLevel = this.educationLevelList.find((edu: any) => edu._id === educationLevelId);

    // Fallback: sometimes we only have the level name or code (e.g. from stepper)
    if (!selectedEducationLevel) {
      const idLower = String(educationLevelId).toLowerCase();
      selectedEducationLevel = this.educationLevelList.find((edu: any) => {
        const candidates = [
          edu.admin_en,
          edu.admin_ar,
          edu.en,
          edu.ar,
          edu._id,
          edu.en_year,
          edu.ar_year,
        ]
          .filter((v: any) => v != null)
          .map((v: any) => String(v).toLowerCase());
        return candidates.includes(idLower);
      });
    }
    if (!selectedEducationLevel) {
      this.getMinDate();
      return;
    }

    const hasAgeGroup =
      selectedEducationLevel.ageGroup &&
      Array.isArray(selectedEducationLevel.ageGroup) &&
      selectedEducationLevel.ageGroup.length > 0;

    // Prefer API ageGroup when present (source of truth)
    if (hasAgeGroup) {
      const ageGroup = selectedEducationLevel.ageGroup[0];
      if (ageGroup?.minGregorianYear && ageGroup?.maxGregorianYear) {
        this.minGreg = { year: ageGroup.minGregorianYear, month: 1, day: 1 };
        this.maxGreg = { year: ageGroup.maxGregorianYear, month: 12, day: 31 };
      }
      if (ageGroup?.minYear && ageGroup?.maxYear) {
        this.minHijri = { year: ageGroup.minYear, month: 1, day: 1 };
        this.maxHijri = { year: ageGroup.maxYear, month: 12, day: 30 };
      }
      this.clampSelectedDateToAllowedRange();
      return;
    }

    // Fallback only when API doesn't provide ageGroup (legacy behaviour)
    if (this.applyU15U18CalendarForce(selectedEducationLevel)) {
      this.clampSelectedDateToAllowedRange();
      return;
    }

    this.getMinDate();
  }

  /** Clamp selectedDate and form DOB to current minGreg–maxGreg so 2007/2011 are removed when U18/U15 is selected. */
  private clampSelectedDateToAllowedRange(): void {
    const minY = this.minGreg?.year;
    const maxY = this.maxGreg?.year;
    if (minY == null || maxY == null) return;
    const d = this.selectedDate || this.playerFormGroup.get('dob')?.value;
    if (!d?.year) return;
    let year = d.year;
    if (year < minY) year = minY;
    else if (year > maxY) year = maxY;
    else return;
    const clamped = { year, month: d.month || 1, day: d.day || 1 };
    this.selectedDate = clamped;
    this.playerFormGroup.get('dob')?.patchValue(clamped, { emitEvent: false });
    this.playerFormGroup.get('convertedDOB')?.patchValue(clamped, { emitEvent: false });
  }

  getDate(event: any): void {
    this.hijeriDOB = false;
    this.gorginaDOB = false;
    this.playerFormGroup.controls['dob'].patchValue('');
    if (event != null) {
      this.playerFormGroup.controls['dob'].patchValue(event);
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
        this.playerFormGroup.get('convertedDOB')?.patchValue(this.convertedDOB);
      }
    }, 1000);
  }

  onClickDatepickerField(): void {
    jQuery('.customDatePkr .btn.btn-secondary').css('display', 'none');
    jQuery('.customDatePkr .btn.btn-primary').css('display', 'none');
  }

  uploadImg(file: any, imgType: any): void {
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0) return;

    const mimeType = files[0].type;
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe(
      (res: any) => {
        if (res.status == 200) {
          if (imgType == 'profileImg') {
            this.original = res.data.originalUrl;
            this.playerFormGroup.controls['profileImage'].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
          }
          if (imgType == 'medicalImg') {
            this.thumbnaiMedicalImg = res.data.thumbnailUrl;
            this.originalMedicalImg = res.data.originalUrl;
            this.playerFormGroup.controls['medicalSituationReport'].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            if (mimeType == 'application/pdf') {
              this.isMedicalImage = false;
            } else {
              this.isMedicalImage = true;
            }
          }
          if (imgType == 'nationalIdNoImg') {
            this.originalIdImgUrl = res.data.originalUrl;
            this.playerFormGroup.controls['nationalIdCopy'].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            if (mimeType == 'application/pdf') {
              this.isNationalImage = false;
            } else {
              this.isNationalImage = true;
            }
          }
          if (imgType == 'IqamaIdNoImg') {
            this.thumbnailIqamaIdImgUrl = res.data.thumbnailUrl;
            this.originalIqamaIdImgUrl = res.data.originalUrl;
            this.playerFormGroup.controls['iqamaIdCopy'].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            if (mimeType == 'application/pdf') {
              this.isIqamaImage = false;
            } else {
              this.isIqamaImage = true;
            }
          }
          if (imgType == 'mukeemIdNoImg') {
            this.playerFormGroup.controls['muqeemIdCopy'].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            if (mimeType == 'application/pdf') {
              this.ismukeenImage = false;
            } else {
              this.ismukeenImage = true;
            }
          }
        }
        this.api.loaderOn(false);
      },
      (error) => {
        this.api.loaderOn(false);
      }
    );
  }

  deleteImage(imgType: string): void {
    if (imgType == 'nationalIdNoImg') {
      this.playerFormGroup.controls['nationalIdCopy'].patchValue({
        thumbnail: '',
        original: '',
      });
    }
    if (imgType == 'mukeemIdNoImg') {
      this.playerFormGroup.controls['muqeemIdCopy'].patchValue({
        thumbnail: '',
        original: '',
      });
    }
    if (imgType == 'medicalImg') {
      this.playerFormGroup.controls['medicalSituationReport'].patchValue({
        thumbnail: '',
        original: '',
      });
    }
    if (imgType == 'IqamaIdNoImg') {
      this.playerFormGroup.controls['iqamaIdCopy'].patchValue({
        thumbnail: '',
        original: '',
      });
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Detect when recievedPlayerId or role changes (e.g., when modal opens with edit data)
    if (changes['recievedPlayerId'] || changes['role']) {
      // If we're in edit mode and have a player ID, load the player data
      if (this.role === 'editPlayer' && this.recievedPlayerId) {
        const playerIdChanged = changes['recievedPlayerId'] &&
          changes['recievedPlayerId'].currentValue !== changes['recievedPlayerId'].previousValue;
        const roleChanged = changes['role'] &&
          changes['role'].currentValue === 'editPlayer' &&
          changes['role'].previousValue !== 'editPlayer';

        // Load data if player ID changed or role changed to editPlayer
        if (playerIdChanged || roleChanged || (!changes['recievedPlayerId']?.previousValue && this.recievedPlayerId)) {
          this.loadPlayerData();
        }
      } else if (this.role !== 'editPlayer' && changes['role']) {
        // If switching away from edit mode, reset the form
        // This ensures clean state when switching between add and edit
        if (changes['role'].previousValue === 'editPlayer') {
          // Form will be reset when ngOnInit runs for add mode
        }
        // If role changed to add mode and playerSportTypeList is already populated, pre-select
        if (this.playerSportTypeList && this.playerSportTypeList.length > 0) {
          setTimeout(() => {
            this.preSelectSportTypeForTeamManager();
          }, 200);
        }
      }
    }

    // When stepper passes new registrationSelections (after "Continue to player registration"),
    // immediately patch the educationLevel form control so its valueChanges subscription
    // (lines 318–328) runs and DOB calendar + filters are applied.
    if (changes['registrationSelections'] && this.registrationSelections) {
      const levelId =
        this.registrationSelections.educationLevelId ||
        this.registrationSelections.educationLevel;
      if (levelId) {
        const eduCtrl = this.playerFormGroup.get('educationLevel');
        if (eduCtrl) {
          // Emit valueChanges so updateCalendarRestrictions + getIndividualFilters run.
          eduCtrl.patchValue(levelId, { emitEvent: true });
        }
      }
    }
  }

  openMedicalInfoFile(): void {
    window.open('assets/images/med_doc.png', '_blank');
  }

  changeClub(event: any): void {
    let value = event.value;
    if (value == 'sports_academies') {
      this.playerFormGroup.get('isPlayedFor')?.patchValue(value);
      this.playerFormGroup.get('sportsAcademy')?.setValidators([Validators.required]);
      this.playerFormGroup.get('sportsAcademy')?.updateValueAndValidity();
    } else {
      this.playerFormGroup.get('isPlayedFor')?.patchValue(value);
      this.playerFormGroup.get('sportsAcademy')?.setValidators([]);
      this.playerFormGroup.get('sportsAcademy')?.reset('');
      this.playerFormGroup.get('sportsAcademy')?.updateValueAndValidity();
    }
    if (value == 'none_of_above') {
      this.playerFormGroup.get('isPlayedFor')?.patchValue(value);
    }
    if (value == 'others') {
      this.playerFormGroup.get('playerExpDescription')?.setValidators([]);
    } else {
      this.playerFormGroup.get('playerExpDescription')?.setValidators([]);
      this.playerFormGroup.get('playerExpDescription')?.reset('');
    }
    this.playerFormGroup.get('playerExpDescription')?.updateValueAndValidity();
  }

  selectedMedicalCondition(id: any): void {
    if (!this.medicalConditionsList || !Array.isArray(this.medicalConditionsList)) {
      return;
    }
    const found = this.medicalConditionsList.find((obj: any) => id == obj._id);
    if (!found) {
      return;
    }
    this.medicalCondition = found.en;
    if (
      this.medicalCondition == 'Previous injuries' ||
      this.medicalCondition == 'Others'
    ) {
      this.playerFormGroup
        .get('medicalDescription')
        ?.setValidators(Validators.required);
    } else {
      this.playerFormGroup.get('medicalDescription')?.setValidators([]);
      this.playerFormGroup.get('medicalDescription')?.reset('');
    }
    this.playerFormGroup.get('medicalDescription')?.updateValueAndValidity();
  }

  trueCheckboxValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (value !== true) {
      return { trueCheckbox: true };
    }
    return null;
  }

  changeNationalityChoice(type: string): void {
    if (type == 'saudi') {
      this.playerFormGroup.get('nationalityType')?.patchValue(type);
      this.playerFormGroup.get('nationalId')?.reset('');
      this.playerFormGroup
        .get('nationalId')
        ?.setValidators([
          Validators.required,
          Validators.pattern(SAUDI_ID_PATTERN),
          Validators.minLength(10),
          Validators.maxLength(10),
        ]);
      this.playerFormGroup.get('nationalId')?.updateValueAndValidity();
      this.playerFormGroup.get('muqeemId')?.reset('');
      this.playerFormGroup.get('muqeemId')?.setValidators([]);
      this.playerFormGroup.get('muqeemId')?.updateValueAndValidity();
      this.playerFormGroup.get('nationality')?.reset([]);
      this.playerFormGroup.get('nationality')?.setValidators([]);
      this.playerFormGroup.get('nationality')?.updateValueAndValidity();
      this.playerFormGroup.get('iqamaId')?.reset('');
      this.playerFormGroup.get('iqamaId')?.setValidators([]);
      this.playerFormGroup.get('iqamaId')?.updateValueAndValidity();
      this.playerFormGroup.get('governmentId')?.reset('');
      this.playerFormGroup.get('governmentId')?.setValidators([]);
      this.playerFormGroup.get('governmentId')?.updateValueAndValidity();
    } else {
      this.playerFormGroup.get('nationalId')?.reset('');
      this.playerFormGroup.get('nationalId')?.setValidators([]);
      this.playerFormGroup.get('nationalId')?.updateValueAndValidity();
      this.playerFormGroup
        .get('nationalIdCopy')
        ?.reset({ thumbnail: '', original: '' });
      this.playerFormGroup.get('iqamaId')?.reset('');
      this.playerFormGroup.get('iqamaId')?.setValidators([]);
      this.playerFormGroup.get('iqamaId')?.updateValueAndValidity();
      this.playerFormGroup
        .get('iqamaIdCopy')
        ?.reset({ thumbnail: '', original: '' });
      this.playerFormGroup.get('muqeemId')?.reset('');
      this.playerFormGroup
        .get('muqeemId')
        ?.setValidators([
          Validators.required,
          Validators.pattern(NON_SAUDI_ID_PATTERN),
          Validators.minLength(10),
          Validators.maxLength(10),
        ]);
      this.playerFormGroup.get('muqeemId')?.updateValueAndValidity();
      this.playerFormGroup.get('nationality')?.reset([]);
      this.playerFormGroup
        .get('nationality')
        ?.setValidators([Validators.required]);
      this.playerFormGroup.get('nationality')?.updateValueAndValidity();
      this.playerFormGroup
        .get('nationalityType')
        ?.setValidators([Validators.required]);
      this.playerFormGroup.get('nationalityType')?.patchValue(null);
      this.playerFormGroup.get('nationalityType')?.updateValueAndValidity();
    }
    this.playerFormGroup.get('nationality')?.updateValueAndValidity();
    this.playerFormGroup.get('muqeemId')?.updateValueAndValidity();
    this.playerFormGroup.get('nationalId')?.updateValueAndValidity();
    this.playerFormGroup.get('nationalityType')?.updateValueAndValidity();
    this.playerFormGroup.get('iqamaId')?.updateValueAndValidity();
    this.playerFormGroup.get('governmentId')?.updateValueAndValidity();
  }

  onNationalityTypeChange(event: any): void {
    this.saudiIdAlreadyExist = false;
    this.iqamaIdAlreadyExist = false;
    let value = event.value;
    this.selectedType = '';
    this.playerFormGroup.controls['nationalityType'].patchValue(value);
    this.selectedType = value != '' ? value : '';

    if (this.selectedType == 'other') {
      this.playerFormGroup.get('withIqama')?.patchValue(false);
      this.playerFormGroup.get('nationality')?.reset([]);
      this.playerFormGroup
        .get('nationality')
        ?.setValidators([Validators.required]);
      this.playerFormGroup.get('governmentId')?.reset('');
      this.playerFormGroup.get('governmentId')?.setValidators([]);
      this.playerFormGroup.get('nationalId')?.reset('');
      this.playerFormGroup.get('nationalId')?.setValidators([]);
      this.playerFormGroup.get('muqeemId')?.reset('');
      this.playerFormGroup.get('muqeemId')?.setValidators([]);
      this.playerFormGroup
        .get('muqeemIdCopy')
        ?.reset({ thumbnail: '', original: '' });
      this.playerFormGroup
        .get('nationalIdCopy')
        ?.reset({ thumbnail: '', original: '' });
      this.playerFormGroup.get('iqamaId')?.reset('');
      this.playerFormGroup.get('iqamaId')?.setValidators([]);
      this.playerFormGroup
        .get('iqamaIdCopy')
        ?.reset({ thumbnail: '', original: '' });
    } else {
      this.playerFormGroup.get('nationalId')?.reset('');
      this.playerFormGroup.get('nationalId')?.setValidators([]);
      this.playerFormGroup
        .get('nationalIdCopy')
        ?.reset({ thumbnail: '', original: '' });
      this.playerFormGroup.get('governmentId')?.reset('');
      this.playerFormGroup.get('governmentId')?.setValidators([]);
      this.playerFormGroup.get('iqamaId')?.reset('');
      this.playerFormGroup.get('iqamaId')?.setValidators([]);
      this.playerFormGroup
        .get('iqamaIdCopy')
        ?.reset({ thumbnail: '', original: '' });
      this.playerFormGroup.get('muqeemId')?.reset('');
      this.playerFormGroup
        .get('muqeemId')
        ?.setValidators([
          Validators.required,
          Validators.pattern(NON_SAUDI_ID_PATTERN),
          Validators.minLength(10),
          Validators.maxLength(10),
        ]);
      this.playerFormGroup.get('nationality')?.reset([]);
      this.playerFormGroup
        .get('nationality')
        ?.setValidators([Validators.required]);
      this.playerFormGroup
        .get('nationalityType')
        ?.setValidators([Validators.required]);
      this.playerFormGroup.get('nationalityType')?.patchValue(value);
    }
    this.playerFormGroup.get('nationalId')?.updateValueAndValidity();
    this.playerFormGroup.get('nationality')?.updateValueAndValidity();
    this.playerFormGroup.get('iqamaId')?.updateValueAndValidity();
    this.playerFormGroup.get('governmentId')?.updateValueAndValidity();
    this.playerFormGroup.get('iqamaIdCopy')?.updateValueAndValidity();
    this.playerFormGroup.get('muqeemId')?.updateValueAndValidity();
  }

  selectedChoice(value: boolean): void {
    this.playerFormGroup.get('withIqama')?.patchValue(value);
    if (value) {
      this.playerFormGroup.get('nationalId')?.reset('');
      this.playerFormGroup.get('nationalId')?.setValidators([]);
      this.playerFormGroup.get('governmentId')?.setValidators([]);
      this.playerFormGroup
        .get('nationalIdCopy')
        ?.reset({ thumbnail: '', original: '' });
      this.playerFormGroup.get('iqamaId')?.reset('');
      this.playerFormGroup
        .get('iqamaId')
        ?.setValidators([
          Validators.required,
          Validators.pattern(NON_SAUDI_ID_PATTERN),
          Validators.minLength(10),
          Validators.maxLength(10),
        ]);
      this.playerFormGroup
        .get('iqamaIdCopy')
        ?.reset({ thumbnail: '', original: '' });
    } else {
      this.playerFormGroup.get('nationalId')?.reset('');
      this.playerFormGroup.get('nationalId')?.setValidators([]);
      this.playerFormGroup.get('iqamaId')?.reset('');
      this.playerFormGroup.get('iqamaId')?.setValidators([]);
      this.playerFormGroup
        .get('iqamaIdCopy')
        ?.reset({ thumbnail: '', original: '' });
      this.playerFormGroup.get('governmentId')?.reset('');
      this.playerFormGroup.get('governmentId')?.setValidators([]);
    }
    this.playerFormGroup.get('governmentId')?.updateValueAndValidity();
    this.playerFormGroup.get('iqamaId')?.updateValueAndValidity();
    this.playerFormGroup.get('nationalId')?.updateValueAndValidity();
  }

  checkIdAlreadyExistence(event: any, type: string): void {
    this.saudiIdAlreadyExist = false;
    this.iqamaIdAlreadyExist = false;
    let idValue = event?.target.value;
    if (
      type == 'saudi' &&
      this.playerFormGroup.controls['nationalId'].hasError('pattern')
    ) {
      return;
    }
    if (
      type == 'iqama' &&
      this.playerFormGroup.controls['iqamaId'].hasError('pattern')
    ) {
      return;
    }
    clearTimeout(this.verifyIdTimer);
    this.verifyIdTimer = setTimeout(() => {
      if (idValue.length === 10) {
        // Build sportType array for verifyID, e.g. ["taekwondo", "running", "long jump", "shot put"]
        const sportTypeArray = this.buildVerifyIdSportTypes();
        // Build trackCategory array for verifyID, e.g. ["60", "120"]
        const trackCategoryArray = this.buildVerifyIdTrackCategories();

        const params: any = {
          idNumber: idValue,
          role: 'individual_player'
        };

        // Only add sportType when we have at least one entry.
        // Send as comma-separated string, e.g. "taekwondo,running,long jump"
        if (sportTypeArray.length > 0) {
          params.sportType = sportTypeArray.join(',');
        }

        // Only add trackCategory when we have at least one entry.
        // Send as comma-separated string, e.g. "60,120"
        if (trackCategoryArray.length > 0) {
          params.trackCategory = trackCategoryArray.join(',');
        }

        this.api
          .getData(this.api.apiUrl.verifyID, params)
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
            },
          });
      }
    }, 400);
  }

  onPlayerSportTypeChange(event: any): void {
    // Get the current value from form control and NORMALIZE to array
    const rawValue = this.playerFormGroup.get('playerSportType')?.value;
    const selectedTypes = Array.isArray(rawValue)
      ? rawValue
      : rawValue
        ? [rawValue]
        : [];

    // Use helper methods so that team‑registration stepper (registrationSelections)
    // is respected when deciding which sports are effectively selected.
    const hasTaekwondo = this.hasTaekwondoSelected();
    const hasAthletic = this.hasAthleticSelected();

    // Handle sport name list and validators based on athletic selection
    if (hasAthletic) {
      // Athletic is selected - load sport names immediately
      const athleticSportNames = [
        { id: 'running', en: 'Running', ar: 'الجري' },
        { id: 'long jump', en: 'Long jump', ar: 'الوثب الطويل' },
        { id: 'shot put', en: 'Shot put', ar: 'دفع الجلة' }
      ];

      // Get current sport names and filter out taekwondo (only keep athletic sports)
      const currentSportNames = this.playerFormGroup.get('sportName')?.value || [];
      const normalizedNames = Array.isArray(currentSportNames) ? currentSportNames : (currentSportNames ? [currentSportNames] : []);

      // Filter out taekwondo and any non-athletic sports, keep only athletic sports
      const validAthleticNames = normalizedNames.filter((name: any) => {
        const nameId = typeof name === 'string' ? name.toLowerCase() : (name?.id?.toLowerCase() || name?._id?.toLowerCase() || String(name).toLowerCase());
        // Only keep running, long jump, shot put - remove taekwondo and any other non-athletic sports
        return nameId === 'running' || nameId === 'long jump' || nameId === 'shot put';
      });

      // Map to proper format if needed
      const mappedValidNames = validAthleticNames.map((name: any) => {
        if (typeof name === 'string') {
          return athleticSportNames.find(sn => sn.id === name) || name;
        }
        return name;
      }).filter((item: any) => item);

      // Force clear first to ensure dropdown resets
      this.sportNameList = [];

      // Use setTimeout to ensure dropdown component resets, then populate
      setTimeout(() => {
        // Create new array reference to trigger change detection
        this.sportNameList = [...athleticSportNames];

        // Update sportName value to remove taekwondo if present
        if (mappedValidNames.length > 0) {
          this.playerFormGroup.get('sportName')?.patchValue(mappedValidNames);
        } else {
          // Clear sportName if it only had taekwondo
          this.playerFormGroup.get('sportName')?.patchValue([]);
        }

        // Force change detection immediately
        this.changeDetection.detectChanges();

        // Additional change detection after a brief delay to ensure dropdown updates
        setTimeout(() => {
          this.changeDetection.detectChanges();
        }, 50);
      }, 0);

      // Sport name is required when Athletic is selected
      this.playerFormGroup.get('sportName')?.setValidators([Validators.required]);
      this.playerFormGroup.get('sportName')?.updateValueAndValidity();

    } else {
      // Athletic is NOT selected - clear sport names
      // Clear the list first
      this.sportNameList = [];

      // Force change detection to update UI immediately
      this.changeDetection.detectChanges();

      // Then clear form values and validators
      this.trackCategoryList = [
        { id: '60', en: '60 M', ar: '60 متر' },
        { id: '120', en: '120 M', ar: '120 متر' },
        { id: '600', en: '600 M', ar: '600 متر' }
      ];
      this.playerFormGroup.get('sportName')?.patchValue([]);
      this.playerFormGroup.get('trackCategory')?.patchValue([]);
      this.playerFormGroup.get('sportName')?.clearValidators();
      this.playerFormGroup.get('sportName')?.updateValueAndValidity();
      this.playerFormGroup.get('trackCategory')?.clearValidators();
      this.playerFormGroup.get('trackCategory')?.updateValueAndValidity();

      // Force change detection again after clearing
      setTimeout(() => {
        this.changeDetection.detectChanges();
      }, 0);
    }

    // Handle weight and belt validators based on taekwondo selection (weight required; belt required)
    if (hasTaekwondo) {
      this.playerFormGroup.get('weight')?.setValidators([Validators.required]);
      this.playerFormGroup.get('belt')?.setValidators([Validators.required]);
    } else {
      this.playerFormGroup.get('weight')?.clearValidators();
      this.playerFormGroup.get('belt')?.clearValidators();
    }
    this.playerFormGroup.get('weight')?.updateValueAndValidity();
    this.playerFormGroup.get('belt')?.updateValueAndValidity();

    // Force change detection to update UI - multiple triggers to ensure dropdown updates
    this.changeDetection.detectChanges();
    setTimeout(() => {
      this.changeDetection.detectChanges();
    }, 0);
    setTimeout(() => {
      this.changeDetection.detectChanges();
    }, 100);
  }

  loadSportNames(sportTypes: any[]): void {
    // This method is kept for backward compatibility but logic is now in onPlayerSportTypeChange
    // Define sport names based on sport types
    const sportNameMap: any = {
      'athletic': [
        { id: 'running', en: 'Running', ar: 'الجري' },
        { id: 'long jump', en: 'Long jump', ar: 'الوثب الطويل' },
        { id: 'shot put', en: 'Shot put', ar: 'دفع الجلة' }
      ]
    };

    // Normalize to array
    const normalizedTypes = Array.isArray(sportTypes) ? sportTypes : (sportTypes ? [sportTypes] : []);

    let allSportNames: any[] = [];
    normalizedTypes.forEach((sportType: any) => {
      const getTypeId = (type: any): string => {
        if (typeof type === 'string') return type;
        if (type?._id) return type._id;
        if (type?.id) return type.id;
        return String(type);
      };

      const typeId = getTypeId(sportType);
      if (sportNameMap[typeId]) {
        allSportNames = [...allSportNames, ...sportNameMap[typeId]];
      }
    });

    // Update sportNameList with new array reference
    this.sportNameList = [...allSportNames];

    // Force change detection
    this.changeDetection.detectChanges();
  }

  onSportNameChange(event: any): void {
    // Get the current value from form control
    const selectedNames = this.playerFormGroup.get('sportName')?.value || [];

    // Normalize to array if not already
    const normalizedNames = Array.isArray(selectedNames) ? selectedNames : (selectedNames ? [selectedNames] : []);

    // Check for 'running' in various formats (case-insensitive) from the form
    const hasRunningFromForm = normalizedNames && normalizedNames.length > 0 && normalizedNames.some((name: any) => {
      if (!name) return false;
      const nameId = typeof name === 'string'
        ? name.toLowerCase()
        : (name?.id?.toLowerCase() || name?._id?.toLowerCase() || String(name).toLowerCase());
      return nameId === 'running';
    });

    // Also consider step‑1 selections when coming from the team-player stepper
    let hasRunningFromStep1 = false;
    if (this.registrationSelections?.sportName) {
      const rawSportName = this.registrationSelections.sportName;
      const sportNameArr = Array.isArray(rawSportName)
        ? rawSportName
        : [rawSportName];
      hasRunningFromStep1 = sportNameArr.some((name: any) => String(name).toLowerCase() === 'running');
    }

    const hasRunning = hasRunningFromForm || hasRunningFromStep1;

    // Update track category + validators if Athletic is selected AND Running is selected
    // This should work regardless of whether Taekwondo is also selected
    const hasAthletic = this.hasAthleticSelected();

    if (hasRunning && hasAthletic) {
      // Load track categories for running - IDs must match payload exactly: "60", "600", "120"
      // Display order must be: 60 M, 120 M, 600 M
      this.trackCategoryList = [
        { id: '60', en: '60 M', ar: '60 متر' },
        { id: '120', en: '120 M', ar: '120 متر' },
        { id: '600', en: '600 M', ar: '600 متر' }
      ];

      // Ensure settings are initialized before populating list
      if (!this.trackCategoryDropdownSettings || !this.trackCategoryDropdownSettings.idField) {
        this.trackCategoryDropdownSettings = {
          singleSelection: false,
          idField: 'id',
          textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
          selectAllText: this.api.currentLanguage == 'en' ? 'Select All' : 'اختر الكل',
          unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect All' : 'إلغاء تحديد الكل',
          itemsShowLimit: 3,
          allowSearchFilter: true,
        };
      }



      // Track category is required when Running is selected under Athletic
      this.playerFormGroup.get('trackCategory')?.setValidators([Validators.required]);
      this.playerFormGroup.get('trackCategory')?.updateValueAndValidity();

      // Force change detection multiple times to ensure UI updates
      this.changeDetection.detectChanges();
      setTimeout(() => {
        this.changeDetection.detectChanges();
      }, 50);
      setTimeout(() => {
        this.changeDetection.detectChanges();
      }, 150);
    } else {
      // Clear trackCategory for non-running sports or when not in athletic mode
      this.trackCategoryList = [
        { id: '60', en: '60 M', ar: '60 متر' },
        { id: '120', en: '120 M', ar: '120 متر' },
        { id: '600', en: '600 M', ar: '600 متر' }
      ];
      this.playerFormGroup.get('trackCategory')?.patchValue([]);
      this.playerFormGroup.get('trackCategory')?.clearValidators();
      this.playerFormGroup.get('trackCategory')?.updateValueAndValidity();
      this.changeDetection.detectChanges();
    }
  }

  hasTaekwondoSelected(): boolean {
    // When opened from team-player stepper, trust the step‑1 selection.
    if (this.registrationSelections) {
      const sportTypeId = (this.registrationSelections.sportTypeId || this.registrationSelections.sportType || '').toLowerCase();
      return sportTypeId === 'taekwondo';
    }

    const rawValue = this.playerFormGroup.get('playerSportType')?.value;
    const selectedTypes = Array.isArray(rawValue)
      ? rawValue
      : rawValue
        ? [rawValue]
        : [];
    if (!selectedTypes || selectedTypes.length === 0) {
      return false;
    }
    return selectedTypes.some((s: any) => {
      const typeId = typeof s === 'string' ? s : s?._id || s;
      return typeId === 'taekwondo';
    });
  }

  hasAthleticSelected(): boolean {
    // When opened from team-player stepper, trust the step‑1 selection.
    if (this.registrationSelections) {
      const sportTypeId = (this.registrationSelections.sportTypeId || this.registrationSelections.sportType || '').toLowerCase();
      return sportTypeId === 'athletic';
    }

    const rawValue = this.playerFormGroup.get('playerSportType')?.value;
    const selectedTypes = Array.isArray(rawValue)
      ? rawValue
      : rawValue
        ? [rawValue]
        : [];
    if (!selectedTypes || selectedTypes.length === 0) {
      return false;
    }
    return selectedTypes.some((s: any) => {
      const typeId = typeof s === 'string' ? s : s?._id || s;
      return typeId === 'athletic';
    });
  }

  /**
   * Build sportType array for verifyID call based on selected playerSportType and sportName.
   * Example result: ["taekwondo", "running", "long jump", "shot put"]
   */
  private buildVerifyIdSportTypes(): string[] {
    const result: string[] = [];

    // 1) Decide which sport types are relevant for THIS registration.
    // If we have registrationSelections (team-player stepper), use that as the single source of truth.
    let hasTaekwondo = false;
    let hasAthletic = false;

    if (this.registrationSelections) {
      const sportTypeId = (this.registrationSelections.sportTypeId || this.registrationSelections.sportType || '').toLowerCase();
      hasTaekwondo = sportTypeId === 'taekwondo';
      hasAthletic = sportTypeId === 'athletic';
    } else {
      // Fallback: use current playerSportType control (standalone popup case)
      const rawSportType = this.playerFormGroup.get('playerSportType')?.value;
      const selectedTypes = Array.isArray(rawSportType)
        ? rawSportType
        : rawSportType
          ? [rawSportType]
          : [];

      const getTypeId = (type: any): string => {
        if (typeof type === 'string') return type;
        if (type?._id) return String(type._id);
        if (type?.id) return String(type.id);
        return String(type);
      };

      hasTaekwondo = selectedTypes.some((t: any) => getTypeId(t) === 'taekwondo');
      hasAthletic = selectedTypes.some((t: any) => getTypeId(t) === 'athletic');
    }

    // Taekwondo: just push "taekwondo"
    if (hasTaekwondo) {
      result.push('taekwondo');
    }

    // 2) Athletic: map selected sportName values (running, long jump, shot put, ...)
    let rawSportName = this.playerFormGroup.get('sportName')?.value;

    // When opened from team-player stepper, fallback to step‑1 selections
    if ((!rawSportName || (Array.isArray(rawSportName) && rawSportName.length === 0)) && this.registrationSelections?.sportName) {
      rawSportName = Array.isArray(this.registrationSelections.sportName)
        ? this.registrationSelections.sportName
        : [this.registrationSelections.sportName];
    }

    const sportNameArr = Array.isArray(rawSportName)
      ? rawSportName
      : rawSportName
        ? [rawSportName]
        : [];

    if (hasAthletic) {
      sportNameArr.forEach((s: any) => {
        let id: string;
        if (typeof s === 'string') {
          id = s;
        } else if (s?.id) {
          id = String(s.id);
        } else if (s?._id) {
          id = String(s._id);
        } else if (s?.en) {
          id = String(s.en);
        } else if (s?.ar) {
          id = String(s.ar);
        } else {
          id = String(s);
        }
        if (id) {
          result.push(id);
        }
      });
    }

    // Remove duplicates
    return Array.from(new Set(result));
  }

  /**
   * Build trackCategory array for verifyID call based on selected track categories.
   * Example result: ["60", "120"]
   */
  private buildVerifyIdTrackCategories(): string[] {
    const rawTrack = this.playerFormGroup.get('trackCategory')?.value;
    const trackArr = Array.isArray(rawTrack)
      ? rawTrack
      : rawTrack
        ? [rawTrack]
        : [];

    if (!trackArr || trackArr.length === 0) {
      return [];
    }

    const ids = trackArr.map((cat: any) => {
      if (typeof cat === 'string') return cat;
      if (cat?.id) return String(cat.id);
      if (cat?._id) return String(cat._id);
      return String(cat);
    });

    return Array.from(new Set(ids)).filter((v) => !!v);
  }

  hasRunningSelected(): boolean {
    // When opened from team-player stepper, trust the sport name from step 1
    if (this.registrationSelections) {
      const rawSportName = this.registrationSelections.sportName;
      const sportNameArr = Array.isArray(rawSportName)
        ? rawSportName
        : rawSportName
          ? [rawSportName]
          : [];
      if (sportNameArr.length === 0) {
        return false;
      }
      return sportNameArr.some((name: any) => String(name).toLowerCase() === 'running');
    }

    const selectedNames = this.playerFormGroup.get('sportName')?.value || [];
    if (!selectedNames) {
      return false;
    }
    // Normalize to array
    const normalizedNames = Array.isArray(selectedNames) ? selectedNames : (selectedNames ? [selectedNames] : []);
    if (normalizedNames.length === 0) {
      return false;
    }
    return normalizedNames.some((name: any) => {
      const nameId = typeof name === 'string' ? name : (name?.id || name?._id || name);
      return nameId === 'running';
    });
  }

  hasTaekwondoInSportName(): boolean {
    const selectedNames = this.playerFormGroup.get('sportName')?.value || [];
    if (!selectedNames || !Array.isArray(selectedNames)) {
      return false;
    }
    return selectedNames.some((name: any) => {
      const nameId = typeof name === 'string' ? name : name.id || name;
      return nameId === 'taekwondo';
    });
  }

  /**
   * Helper to check if a given track category option is currently selected
   * in the reactive form control `trackCategory`.
   */
  isTrackCategorySelected(option: any): boolean {
    const control = this.playerFormGroup.get('trackCategory');
    if (!control) {
      return false;
    }

    const raw = control.value;
    const selected = Array.isArray(raw) ? raw : raw ? [raw] : [];

    const optionId =
      typeof option === 'string'
        ? option
        : option?.id || option?._id || String(option);

    if (!optionId) {
      return false;
    }

    return selected.some((value: any) => {
      const valueId =
        typeof value === 'string'
          ? value
          : value?.id || value?._id || String(value);
      return valueId === optionId;
    });
  }

  /**
   * Toggle handler for track category checkboxes.
   * Keeps the `trackCategory` form control in sync as an array of IDs
   * (e.g. ["60", "120"]). Uses simple string IDs so that
   * verifyId and submit payloads continue to work.
   */
  onTrackCategoryToggle(option: any, checked: boolean): void {
    const control = this.playerFormGroup.get('trackCategory');
    if (!control) {
      return;
    }

    const raw = control.value;
    let selected = Array.isArray(raw) ? [...raw] : raw ? [raw] : [];

    const optionId =
      typeof option === 'string'
        ? option
        : option?.id || option?._id || String(option);

    if (!optionId) {
      return;
    }

    const exists = selected.some((value: any) => {
      const valueId =
        typeof value === 'string'
          ? value
          : value?.id || value?._id || String(value);
      return valueId === optionId;
    });

    // For edit player flow, allow selecting ONLY a single track category.
    // When a checkbox is turned on, replace any existing selection with this one.
    if (this.role === 'editPlayer') {
      if (checked) {
        selected = [optionId];
      } else {
        selected = [];
      }
    } else {
      // Add / new player flow: keep multi-select behaviour.
      if (checked && !exists) {
        selected.push(optionId);
      } else if (!checked && exists) {
        selected = selected.filter((value: any) => {
          const valueId =
            typeof value === 'string'
              ? value
              : value?.id || value?._id || String(value);
          return valueId !== optionId;
        });
      }
    }

    control.patchValue(selected);
    control.markAsTouched();
    control.updateValueAndValidity();
  }

  loadPlayerData(): void {
    if (!this.recievedPlayerId) {
      console.warn('No player ID provided for loading player data');
      return;
    }

    this.api.loaderOn(true);
    // Use GET /individual/v1/getPlayerDetail/{id} to fetch player info
    const apiUrl = `${this.api.apiUrl.individualGetPlayerDetail}/${this.recievedPlayerId}`;
    this.api.getData(apiUrl, {})
      .subscribe({
        next: (resp: any) => {
          if (resp.status === 200) {
            // Handle response structure: data is an array with player object
            const playerData = Array.isArray(resp.data) ? resp.data[0] : (resp.data?.data || resp.data);

            if (!playerData) {
              console.error('No player data found in response');
              this.api.loaderOn(false);
              return;
            }

            // When editing: allow ID (Saudi/non-Saudi) edit only if API says isEnableIdUpdate is true
            this.IsAllowedToEditIdNo = playerData.isEnableIdUpdate === true;

            // Handle nationality - extract code from array
            if (playerData.nationality && Array.isArray(playerData.nationality) && playerData.nationality.length > 0) {
              this.playerFormGroup.get('nationality')?.patchValue(playerData.nationality[0]?.code || '');
            }

            // Load profile API to get gender and sportType, then disable dropdowns
            // This ensures gender and sportType are from profile API and disabled in edit mode too
            this.loadProfileDataForEdit(playerData);

            // Handle belt - use id; will match beltList or beltColorsListFromApi when filters load
            if (playerData.belt) {
              const beltId = typeof playerData.belt === 'object' ? (playerData.belt?.id ?? playerData.belt) : playerData.belt;
              this.playerFormGroup.get('belt')?.patchValue(beltId);
            }

            // Handle phone objects - ensure they're set correctly
            if (playerData.playerPhoneObj) {
              this.playerFormGroup.get('playerPhoneObj')?.patchValue(playerData.playerPhoneObj);
            }
            if (playerData.parentPhoneObj) {
              this.playerFormGroup.get('parentPhoneObj')?.patchValue(playerData.parentPhoneObj);
            }

            // Determine which ID field to use based on nationalityType
            const nationalityType = playerData.nationalityType || 'saudi';
            let idToDisplayInNationalId = '';
            let idToDisplayInMuqeemId = '';
            let idToDisplayInIqamaId = '';

            if (nationalityType === 'saudi') {
              // For Saudi, use nationalId field
              if (playerData.saudiId && playerData.saudiId.trim() !== '') {
                idToDisplayInNationalId = playerData.saudiId;
              }
            } else {
              // For non-Saudi, determine which ID field based on what has data
              if (playerData.muqeemId && playerData.muqeemId.trim() !== '') {
                idToDisplayInMuqeemId = playerData.muqeemId;
              } else if (playerData.iqamaId && playerData.iqamaId.trim() !== '') {
                idToDisplayInIqamaId = playerData.iqamaId;
              }
            }

            // Patch all other form values
            this.playerFormGroup.patchValue({
              firstName: playerData.firstName || '',
              middleName: playerData.middleName || '',
              lastName: playerData.lastName || '',
              firstNameArabic: playerData.firstNameArabic || '',
              middleNameArabic: playerData.middleNameArabic || '',
              lastNameArabic: playerData.lastNameArabic || '',
              // Gender will be set from profile API, don't override here
              // gender: playerData.gender || 'boy',
              educationLevel: playerData.educationLevel || '',
              dob: playerData.dob || { year: 0, month: 0, day: 0 },
              convertedDOB: playerData.convertedDOB || { year: 0, month: 0, day: 0 },
              nationalityType: nationalityType,
              nationalId: idToDisplayInNationalId,
              saudiId: playerData.saudiId || '',
              iqamaId: idToDisplayInIqamaId || playerData.iqamaId || '',
              muqeemId: idToDisplayInMuqeemId || playerData.muqeemId || '',
              withIqama: playerData.withIqama || false,
              medicalDisclaimer: playerData.medicalDisclaimer || false,
              nationalIdCopy: playerData.nationalIdCopy || { original: '', thumbnail: '' },
              iqamaIdCopy: playerData.iqamaIdCopy || { original: '', thumbnail: '' },
              muqeemIdCopy: playerData.muqeemIdCopy || { original: '', thumbnail: '' },
              profileImage: playerData.profileImage || { original: '', thumbnail: '' },
              phone: playerData.phone || '',
              countryCode: playerData.countryCode || '',
              isPhoneVerified: playerData.isPhoneVerified || false,
              isPlayedFor: playerData.isPlayedFor || '',
              parentPhone: playerData.parentPhone || '',
              parentPhoneCountryCode: playerData.parentPhoneCountryCode || '',
              playedFor: playerData.playedFor || '',
              isMedicalllyFit: playerData.isMedicalllyFit || '',
              medicalDescription: playerData.medicalDescription || '',
              medicalSituationReport: playerData.medicalSituationReport || { original: '', thumbnail: '' },
              allowToShoot: playerData.allowToShoot || false,
              sportsAcademy: playerData.sportsAcademy || '',
              governmentId: playerData.governmentId || '',
              playerExpDescription: playerData.playerExpDescription || '',
              weight: playerData.weight || 0,
            });

            this.selectedDate = playerData.dob || { year: 0, month: 0, day: 0 };
            this.selectedType = nationalityType;

            // Set validators based on nationalityType without resetting values
            if (nationalityType === 'saudi') {
              // Set validators for Saudi
              this.playerFormGroup.get('nationalId')?.setValidators([
                Validators.required,
                Validators.pattern(SAUDI_ID_PATTERN),
                Validators.minLength(10),
                Validators.maxLength(10),
              ]);
              this.playerFormGroup.get('nationalId')?.updateValueAndValidity();
              this.playerFormGroup.get('muqeemId')?.setValidators([]);
              this.playerFormGroup.get('muqeemId')?.updateValueAndValidity();
              this.playerFormGroup.get('iqamaId')?.setValidators([]);
              this.playerFormGroup.get('iqamaId')?.updateValueAndValidity();
              this.playerFormGroup.get('nationality')?.setValidators([]);
              this.playerFormGroup.get('nationality')?.updateValueAndValidity();
            } else {
              // Set validators for non-Saudi
              this.playerFormGroup.get('nationalId')?.setValidators([]);
              this.playerFormGroup.get('nationalId')?.updateValueAndValidity();
              this.playerFormGroup.get('muqeemId')?.setValidators([
                Validators.required,
                Validators.pattern(NON_SAUDI_ID_PATTERN),
                Validators.minLength(10),
                Validators.maxLength(10),
              ]);
              this.playerFormGroup.get('muqeemId')?.updateValueAndValidity();
              this.playerFormGroup.get('iqamaId')?.setValidators([]);
              this.playerFormGroup.get('iqamaId')?.updateValueAndValidity();
              this.playerFormGroup.get('nationality')?.setValidators([Validators.required]);
              this.playerFormGroup.get('nationality')?.updateValueAndValidity();
            }

            // Disable ID fields if not allowed to edit (after values are set)
            if (this.IsAllowedToEditIdNo == false) {
              this.playerFormGroup.controls['nationalId'].disable();
              this.playerFormGroup.controls['muqeemId'].disable();
            }

            // Handle medical condition
            if (this.medicalConditionsList && Array.isArray(this.medicalConditionsList) && this.medicalConditionsList.length > 0) {
              this.selectedMedicalCondition(playerData.isMedicalllyFit);
            }

            // Update calendar restrictions based on education level (if set)
            if (playerData.educationLevel) {
              // Use setTimeout to ensure educationLevelList is loaded
              setTimeout(() => {
                this.updateCalendarRestrictions(playerData.educationLevel);
              }, 500);
            }

            // Taekwondo: previously used filters API to pre-select weight.
            // For now we rely on manual weight input, so we just keep the existing weight value patched above.

            setTimeout(() => {
              this.changeDetection.detectChanges();
            }, 0);
          }
          this.api.loaderOn(false);
        },
        error: (error: any) => {
          console.error('Error loading player data:', error);
          this.api.loaderOn(false);
          this.api.toastr.error(
            this.api.currentLanguage === 'en'
              ? error?.error?.message?.en || 'Failed to load player data'
              : error?.error?.message?.ar || 'فشل تحميل بيانات اللاعب'
          );
        }
      });
  }

  onSubmit(): void {
    // Reconcile validators/value-state before validating/submitting
    // (ensure sportName is required only when 'athletic' is selected)
    this.updateValidatorsBasedOnSportTypes();
    this.onPlayerSportTypeChange(null);

    // Safety check: for Taekwondo, belt must be selected before submit.
    if (this.hasTaekwondoSelected()) {
      const beltControl = this.playerFormGroup.get('belt');
      beltControl?.setValidators([Validators.required]);
      beltControl?.markAsTouched();
      beltControl?.updateValueAndValidity();
      if (!beltControl?.value) {
        return;
      }
    }

    // Temporarily enable disabled controls for validation
    const disabledControls: any[] = [];
    Object.keys(this.playerFormGroup.controls).forEach(key => {
      const control = this.playerFormGroup.get(key);
      if (control && control.disabled) {
        disabledControls.push({ key, control });
        control.enable();
      }
    });

    // Validate form
    //if (this.api.isFormValid(this.playerFormGroup)) {
    // Re-disable the controls that were disabled
    disabledControls.forEach(({ control }) => {
      control.disable();
    });

    this.btnDisabled = true;
    this.isLoading = true;

    // Build payload according to API specification
    let data: any = {};

    // Process phone numbers - extract phone and countryCode from phone objects
    let playerPhoneObj = this.playerFormGroup.get('playerPhoneObj')?.value;
    let parentPhoneObj = this.playerFormGroup.get('parentPhoneObj')?.value;

    // Always include phone objects and fields
    if (playerPhoneObj) {
      let countryCode = playerPhoneObj.dialCode;
      let phone = playerPhoneObj.internationalNumber.split(countryCode);
      let phoneNo = phone[1]?.replace(/\s/g, '') || '';
      data.phone = phoneNo;
      data.countryCode = countryCode;
      data.playerPhoneObj = playerPhoneObj;
    } else {
      data.phone = '';
      data.countryCode = '';
      data.playerPhoneObj = {};
    }

    if (parentPhoneObj) {
      let parentCountryCode = parentPhoneObj.dialCode;
      let parentPhone = parentPhoneObj.internationalNumber.split(parentCountryCode);
      let parentPhoneNo = parentPhone[1]?.replace(/\s/g, '') || '';
      data.parentPhone = parentPhoneNo;
      data.parentPhoneCountryCode = parentCountryCode;
      data.parentPhoneObj = parentPhoneObj;
    } else {
      data.parentPhone = '';
      data.parentPhoneCountryCode = '';
      data.parentPhoneObj = {};
    }

    // Profile Image - always include as object
    const profileImage = this.playerFormGroup.get('profileImage')?.value;
    data.profileImage = {
      original: profileImage?.original || '',
      thumbnail: profileImage?.thumbnail || ''
    };

    // Basic Information
    data.firstName = this.playerFormGroup.get('firstName')?.value || '';
    data.middleName = this.playerFormGroup.get('middleName')?.value || '';
    data.lastName = this.playerFormGroup.get('lastName')?.value || '';
    data.firstNameArabic = this.playerFormGroup.get('firstNameArabic')?.value || '';
    data.middleNameArabic = this.playerFormGroup.get('middleNameArabic')?.value || '';
    data.lastNameArabic = this.playerFormGroup.get('lastNameArabic')?.value || '';
    // Gender - use getRawValue() to get value even if control is disabled
    const genderControl = this.playerFormGroup.get('gender');
    const gender = genderControl?.disabled
      ? this.playerFormGroup.getRawValue().gender
      : genderControl?.value;
    data.gender = gender || 'boy';

    // Education Level – always send a plain string ID
    let eduVal: any = this.playerFormGroup.get('educationLevel')?.value;
    // Normalize possible array/control formats
    if (Array.isArray(eduVal) && eduVal.length > 0) {
      eduVal = eduVal[0];
    }
    if (eduVal && typeof eduVal === 'object') {
      eduVal =
        eduVal._id ||
        eduVal.id ||
        eduVal.en_year ||
        eduVal.ar_year ||
        String(eduVal);
    }
    data.educationLevel = eduVal || '';
    // If opened from team-player stepper in add mode and form control is empty,
    // fall back to step‑1 selection
    if ((this.role === 'add' || this.role === 'addNewPlayer' || this.role === 'editPlayer') &&
      this.registrationSelections &&
      !data.educationLevel) {
      const sel = this.registrationSelections;
      if (sel.educationLevelId) {
        data.educationLevel = sel.educationLevelId;
      }
    }

    // Date of Birth - ensure it's in NgbDateStruct format {year, month, day}
    const dob = this.playerFormGroup.get('dob')?.value;
    if (dob && dob.year && dob.month && dob.day) {
      data.dob = {
        year: dob.year,
        month: dob.month,
        day: dob.day
      };
    } else {
      data.dob = { year: 0, month: 0, day: 0 };
    }

    // Converted DOB - ensure it's in NgbDateStruct format
    const convertedDOB = this.playerFormGroup.get('convertedDOB')?.value;
    if (convertedDOB) {
      if (typeof convertedDOB === 'string') {
        // Parse string date if needed
        const dateObj = new Date(convertedDOB);
        data.convertedDOB = {
          year: dateObj.getFullYear(),
          month: dateObj.getMonth() + 1,
          day: dateObj.getDate()
        };
      } else if (convertedDOB.year && convertedDOB.month && convertedDOB.day) {
        data.convertedDOB = {
          year: convertedDOB.year,
          month: convertedDOB.month,
          day: convertedDOB.day
        };
      } else {
        data.convertedDOB = { year: 0, month: 0, day: 0 };
      }
    } else {
      data.convertedDOB = { year: 0, month: 0, day: 0 };
    }

    // Nationality - format as array of objects with _id, code, name, name_ar
    const nationalityValue = this.playerFormGroup.get('nationality')?.value;
    if (nationalityValue && (Array.isArray(nationalityValue) ? nationalityValue.length > 0 : nationalityValue)) {
      let nationalityObj: any = null;
      if (typeof nationalityValue === 'string') {
        nationalityObj = this.nationalitiesArray.find((obj: any) => obj.code == nationalityValue);
      } else if (Array.isArray(nationalityValue) && nationalityValue.length > 0) {
        nationalityObj = this.nationalitiesArray.find((obj: any) => obj.code == nationalityValue[0]);
      }

      if (nationalityObj) {
        // Do NOT send _id in nationality array, only code, name, and name_ar
        data.nationality = [{
          code: nationalityObj.code || '',
          name: nationalityObj.name || '',
          name_ar: nationalityObj.name_ar || nationalityObj.nameAr || ''
        }];
      } else {
        data.nationality = [];
      }
    } else {
      data.nationality = [];
    }

    // Nationality Type
    data.nationalityType = this.playerFormGroup.get('nationalityType')?.value || '';

    // ID Fields - always include with default empty strings
    const nationalityType = data.nationalityType;
    if (nationalityType === 'saudi') {
      const nationalId = this.playerFormGroup.get('nationalId')?.value;
      data.saudiId = nationalId || '';
      data.iqamaId = '';
      data.muqeemId = '';
    } else {
      const iqamaId = this.playerFormGroup.get('iqamaId')?.value;
      const muqeemId = this.playerFormGroup.get('muqeemId')?.value;
      const governmentId = this.playerFormGroup.get('governmentId')?.value;

      data.saudiId = '';
      data.iqamaId = iqamaId || '';
      data.muqeemId = muqeemId || '';
      data.governmentId = governmentId || '';
    }

    // With Iqama flag
    data.withIqama = this.playerFormGroup.get('withIqama')?.value || false;

    // ID Copy Images - always include as objects
    const nationalIdCopy = this.playerFormGroup.get('nationalIdCopy')?.value;
    data.nationalIdCopy = {
      original: nationalIdCopy?.original || '',
      thumbnail: nationalIdCopy?.thumbnail || ''
    };

    const iqamaIdCopy = this.playerFormGroup.get('iqamaIdCopy')?.value;
    data.iqamaIdCopy = {
      original: iqamaIdCopy?.original || '',
      thumbnail: iqamaIdCopy?.thumbnail || ''
    };

    const muqeemIdCopy = this.playerFormGroup.get('muqeemIdCopy')?.value;
    data.muqeemIdCopy = {
      original: muqeemIdCopy?.original || '',
      thumbnail: muqeemIdCopy?.thumbnail || ''
    };

    // Medical Information
    data.isMedicalllyFit = this.playerFormGroup.get('isMedicalllyFit')?.value || '';
    data.medicalDescription = this.playerFormGroup.get('medicalDescription')?.value || '';
    data.medicalDisclaimer = this.playerFormGroup.get('medicalDisclaimer')?.value || false;

    // Medical Situation Report - always include as object
    const medicalSituationReport = this.playerFormGroup.get('medicalSituationReport')?.value;
    data.medicalSituationReport = {
      original: medicalSituationReport?.original || '',
      thumbnail: medicalSituationReport?.thumbnail || ''
    };

    // Played For Information
    const isPlayedFor = this.playerFormGroup.get('isPlayedFor')?.value;
    if (isPlayedFor) {
      data.isPlayedFor = isPlayedFor;
      data.playedFor = isPlayedFor;

      if (isPlayedFor === 'sports_academies') {
        const sportsAcademy = this.playerFormGroup.get('sportsAcademy')?.value;
        if (sportsAcademy) {
          data.sportsAcademy = sportsAcademy;
        } else {
          data.sportsAcademy = '';
        }
      } else {
        data.sportsAcademy = '';
      }
    } else {
      data.isPlayedFor = '';
      data.playedFor = '';
      data.sportsAcademy = '';
    }

    data.playerExpDescription = this.playerFormGroup.get('playerExpDescription')?.value || '';

    // Individual Player Specific Fields
    data.role = 'individual_player';

    // Player Sport Type - convert to array of strings
    // Use getRawValue() to get value even if control is disabled
    const playerSportTypeControl = this.playerFormGroup.get('playerSportType');
    const playerSportType = playerSportTypeControl?.disabled
      ? this.playerFormGroup.getRawValue().playerSportType
      : playerSportTypeControl?.value;
    if (playerSportType && Array.isArray(playerSportType) && playerSportType.length > 0) {
      const normalizedTypes = playerSportType.map((type: any) =>
        typeof type === 'string' ? type : type._id || type.id || type
      );
      // When opened from coach/team stepper, only send the single sport type
      // that matches the current context (athletic or taekwondo).
      const currentSport = (this.sportType || this.registrationSelections?.sportTypeId || this.registrationSelections?.sportType || '').toLowerCase();
      let finalType: string | null = null;
      if (currentSport) {
        const match = normalizedTypes.find(t => String(t).toLowerCase() === currentSport);
        finalType = match || (normalizedTypes.length > 0 ? normalizedTypes[0] : null);
      } else {
        finalType = normalizedTypes.length > 0 ? normalizedTypes[0] : null;
      }
      data.playerSportType = finalType ? [finalType] : [];
    }

    const currentSportLc = (this.sportType || this.registrationSelections?.sportTypeId || this.registrationSelections?.sportType || '').toLowerCase();

    // Sport Name + Track Category should be sent ONLY for athletic.
    // For taekwondo, do not send these fields at all.
    let sportNamesArr: string[] = [];
    if (currentSportLc === 'athletic') {
      // Sport Name - convert to array of strings
      let sportNameControlValue = this.playerFormGroup.get('sportName')?.value;

      // When opened from team-player stepper in ADD flow, if user doesn't touch sportName in this popup,
      // use the step‑1 selection from registrationSelections.
      // For EDIT flow, always use the form value so updated sportName is sent in payload.
      if ((this.role === 'add' || this.role === 'addNewPlayer') &&
        (!sportNameControlValue || (Array.isArray(sportNameControlValue) && sportNameControlValue.length === 0)) &&
        this.registrationSelections?.sportName) {
        sportNameControlValue = this.registrationSelections.sportName;
      }

      if (sportNameControlValue) {
        const arr = Array.isArray(sportNameControlValue)
          ? sportNameControlValue
          : [sportNameControlValue];
        sportNamesArr = arr.map((name: any) =>
          typeof name === 'string' ? name : name.id || name
        );
      } else if (Array.isArray(data.sportName) && data.sportName.length > 0) {
        // Fallback: use any existing sportName on data (e.g. from previous logic)
        sportNamesArr = data.sportName as string[];
      }

      data.sportName = sportNamesArr;
      if (this.role === 'editPlayer' && this.registrationSelections?.sportName) {
        const sel: any = this.registrationSelections.sportName;
        // Ensure sportName is ALWAYS an array of strings in the payload
        data.sportName = Array.isArray(sel)
          ? sel.map((s: any) => (typeof s === 'string' ? s : (s && s.id) ? s.id : String(s)))
          : [typeof sel === 'string' ? sel : (sel && sel.id) ? sel.id : String(sel)];
      }
    } else {
      delete (data as any).sportName;
      delete (data as any).trackCategory;
    }
    // For add/edit player payload, send sportType as a flat string:
    // - Athletic: "running" or "running,shot put"
    // - Taekwondo only: "taekwondo"
    // if (sportNamesArr.length === 1) {
    //   data.sportType = sportNamesArr[0];
    // } else if (sportNamesArr.length > 1) {
    //   data.sportType = sportNamesArr.join(',');
    // } else if (data.playerSportType && Array.isArray(data.playerSportType) && data.playerSportType.length > 0) {
    //   data.sportType = data.playerSportType[0];
    // } else {
    //   data.sportType = '';
    // }

    // Track Category - only for athletic running
    if (currentSportLc === 'athletic') {
      const hasRunning = sportNamesArr.some((name: any) => {
        const nameId = typeof name === 'string' ? name : name.id || name;
        return String(nameId).toLowerCase() === 'running';
      });

      if (hasRunning) {
        const trackCategoryControlValue = this.playerFormGroup.get('trackCategory')?.value;
        const trackArr = trackCategoryControlValue
          ? (Array.isArray(trackCategoryControlValue) ? trackCategoryControlValue : [trackCategoryControlValue])
          : [];

        if (trackArr.length > 0) {
          const ids = trackArr.map((cat: any) =>
            typeof cat === 'string' ? cat : cat.id || cat
          );
          // Keep trackCategory as array of ids (previous behaviour), e.g. ["60","120","600"]
          data.trackCategory = ids;
        } else {
          data.trackCategory = [];
        }
      } else {
        // When not running, do not send any track category
        data.trackCategory = [];
      }
    }

    // Weight and Belt – always send current weight when available.
    // Originally guarded by hasTaekwondoSelected(), but for edit‑player
    // we must update weight whenever user/context provides it.
    const formWeight = this.playerFormGroup.get('weight')?.value;
    const selectionWeight = this.registrationSelections?.weight;

    if (this.hasTaekwondoSelected() || selectionWeight) {
      data.weight = selectionWeight;
      // Prefer form weight; if empty (e.g. hidden in step 2), fall back to step‑1 selection


      const belt = this.playerFormGroup.get('belt')?.value;
      if (belt) {
        // Belt is selected from local beltList; send its id/string value
        data.belt = typeof belt === 'object' ? (belt.id || belt) : belt;
      }
    }

    // When opened from team-player stepper, ensure athletic sportName in payload even if user does not re-select.
    if (this.registrationSelections && currentSportLc === 'athletic') {
      const sel = this.registrationSelections;
      if ((!data.sportName || data.sportName.length === 0) && sel.sportName) {
        const snArr = Array.isArray(sel.sportName) ? sel.sportName : [sel.sportName];
        data.sportName = snArr;
      }
    }

    // Allow to Shoot
    const allowToShoot = this.playerFormGroup.get('allowToShoot')?.value;
    if (allowToShoot) {
      data.allowToShoot = allowToShoot;
    }

    // Phone verification status (if applicable)
    data.isPhoneVerified = false;

    // Device type for add/edit player (web)
    data.deviceType = 'web';

    // API Call
    // For new player: POST /individual/v1/player
    // For update: POST /individual/v1/player/{id}
    const apiUrl = this.role === 'editPlayer' && this.recievedPlayerId
      ? `${this.api.apiUrl.individualPlayer}/${this.recievedPlayerId}`
      : this.api.apiUrl.individualPlayer;

    // Use POST for both create and update as per API specification
    const apiCall = this.api.postData(apiUrl, data);

    apiCall.subscribe({
      next: (resp: any) => {
        if (resp.status == 200) {
          this.api.toastr.success(
            this.api.currentLanguage == 'en'
              ? resp.message?.en || 'Player saved successfully'
              : resp.message?.ar || 'تم حفظ اللاعب بنجاح'
          );
          this.playerAddedOrEdited.emit({
            action: this.role === 'editPlayer' ? 'editPlayer' : 'addNewPlayer',
            data: resp.data
          });
          this.finalSubmit.emit({
            case: 'teamPlayerAdded'
          });
          this.close();
        }
        // Re-disable the controls that were disabled
        disabledControls.forEach(({ control }) => {
          control.disable();
        });
        this.btnDisabled = false;
        this.isLoading = false;
      },
      error: (error: any) => {
        // Re-disable the controls that were disabled
        disabledControls.forEach(({ control }) => {
          control.disable();
        });
        this.btnDisabled = false;
        this.isLoading = false;
        this.api.toastr.error(
          this.api.currentLanguage == 'en'
            ? error?.error?.message || 'Failed to save player'
            : error?.error?.message || 'فشل حفظ اللاعب'
        );
      },
    });

  }

  /**
   * Fetch weight categories for Taekwondo from individual/v1/filters.
   * Call when Education Level (and gender) are selected.
   * @param prefillWeight When loading player, pass playerData.weight (minWeight number) or weightCategroy string to pre-select.
   */
  getIndividualFilters(educationLevelId: string, gender: string, prefillWeight?: number | string): void {
    if (!educationLevelId || !this.hasTaekwondoSelected()) {
      this.weightCategoryListFromApi = [];
      this.beltColorsListFromApi = [];
      return;
    }
    const genderParam = (gender === 'girl' || gender === 'female') ? 'girl' : 'boy';
    const obj: any = {
      educationLevel: educationLevelId,
      gender: genderParam
    };
    this.api.getData(this.api.apiUrl.individualFilters, obj).subscribe((res: any) => {
      let weightList: any[] = [];
      if (res?.status === 200 && res?.data) {
        if (Array.isArray(res.data)) {
          weightList = res.data;
        } else if (Array.isArray(res.data.Weight)) {
          weightList = res.data.Weight;
        } else if (Array.isArray(res.data.weightCategories)) {
          weightList = res.data.weightCategories;
        } else if (res.data.weightCategory && Array.isArray(res.data.weightCategory)) {
          weightList = res.data.weightCategory;
        }
      }
      // Normalize for dropdown: { id, en, ar, minWeight } (filter out null category)
      const normalizedWeights = weightList
        .filter((item: any) => item && (item.weightCategroy || item.weightCategory))
        .map((item: any) => ({
          id: item.weightCategroy || item.weightCategory,
          en: item.weightEnglish || item.weightArabic || '',
          ar: item.weightArabic || item.weightEnglish || '',
          minWeight: item.minWeight
        }));
      this.weightCategoryListFromApi = normalizedWeights;
      // Belt colors from API (res.data.beltColors)
      const beltColors = (res?.status === 200 && res?.data?.beltColors && Array.isArray(res.data.beltColors))
        ? res.data.beltColors
        : [];
      this.beltColorsListFromApi = beltColors;
      const weightControl = this.playerFormGroup.get('weight');
      if (normalizedWeights.length === 0) {
        weightControl?.patchValue('');
      } else {
        const validValues = normalizedWeights.map((item: any) => item.id);
        const currentWeight = weightControl?.value;
        if (currentWeight && !validValues.includes(currentWeight)) {
          weightControl?.patchValue('');
        }
        if (prefillWeight != null && prefillWeight !== '') {
          const asString = String(prefillWeight);
          let selected = normalizedWeights.find((item: any) => item.id === asString);
          if (!selected) {
            const num = Number(prefillWeight);
            if (!isNaN(num)) {
              selected = normalizedWeights.find((item: any) => item.minWeight === num);
            }
          }
          if (selected) {
            weightControl?.patchValue(selected.id);
          }
        }
      }
      this.changeDetection.detectChanges();
    }, () => {
      this.weightCategoryListFromApi = [];
      this.beltColorsListFromApi = [];
      this.playerFormGroup.get('weight')?.patchValue('');
      this.changeDetection.detectChanges();
    });
  }

  /**
   * Get education levels from API
   */
  getEducationLevels(): void {
    // Get gender from user or form, default to 'boy'
    const gender = this.user?.gender || this.playerFormGroup.get('gender')?.value || 'boy';
    const genderParam = gender === 'boy' ? 'boys' : 'girls';

    // Build query parameters
    let obj: any = {
      sportType: this.sportType || 'taekwondo',
      gender: genderParam,
      role: this.user?.role || 'team_manager',
    };

    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getEducationLevel, obj).subscribe((res: any) => {
      this.api.loaderOn(false);
      if (res.status === 200 && res.data) {
        // API response structure: { data: { educationLevel: [...] } }
        let educationLevels: any[] = [];

        // Check for res.data.educationLevel (singular) - this is the correct structure
        if (res.data.educationLevel && Array.isArray(res.data.educationLevel)) {
          educationLevels = res.data.educationLevel;
        }
        // Fallback: check if res.data is directly an array
        else if (Array.isArray(res.data)) {
          educationLevels = res.data;
        }
        // Fallback: check for nested data.data structure
        else if (res.data.data && Array.isArray(res.data.data)) {
          educationLevels = res.data.data;
        }
        // Fallback: check for educationLevels (plural) with boys/girls structure
        else if (res.data.educationLevels) {
          const genderKey = genderParam;
          if (res.data.educationLevels[genderKey]) {
            if (Array.isArray(res.data.educationLevels[genderKey])) {
              educationLevels = res.data.educationLevels[genderKey];
            } else {
              // Handle structure with primary, secondary, highSchool
              const levels = res.data.educationLevels[genderKey];
              educationLevels = [
                ...(levels.primary || []),
                ...(levels.secondary || []),
                ...(levels.highSchool || [])
              ];
            }
          }
        }

        // Filter by current sportType if available (some levels may have sportType array)
        if (this.sportType && educationLevels.length > 0) {
          this.educationLevelList = educationLevels.filter((level: any) => {
            if (!level || !level.sportType) return true; // Include if no sportType filter
            const sportTypes = Array.isArray(level.sportType) ? level.sportType : [level.sportType];
            return sportTypes.includes(this.sportType);
          });
        } else {
          this.educationLevelList = educationLevels;
        }

        console.log('Education levels loaded:', this.educationLevelList);

        // If opened from team-player stepper, immediately apply calendar limits
        // based on the education level selected in step 1 (U15/U18 forcing).
        this.applyStepperEducationLevelCalendar();
      } else {
        console.error('Invalid response structure:', res);
        this.educationLevelList = [];
      }
    }, (error) => {
      this.api.loaderOn(false);
      console.error('Error loading education levels:', error);
      this.educationLevelList = [];
    });
  }

  /**
   * When opened from team registration stepper, force calendar limits
   * as soon as education levels are loaded, using the educationLevelId
   * coming from step 1 (so DOB years match U15/U18 immediately).
   */
  private applyStepperEducationLevelCalendar(): void {
    if (!this.registrationSelections) {
      return;
    }
    const levelId = this.registrationSelections.educationLevelId || this.registrationSelections.educationLevel;
    if (!levelId) {
      return;
    }
    // If we already have the full educationLevelList, try to
    // force U15/U18 year ranges directly using the loaded object.
    if (Array.isArray(this.educationLevelList) && this.educationLevelList.length > 0) {
      const levelObj =
        this.educationLevelList.find((edu: any) => edu._id === levelId) ||
        this.educationLevelList.find((edu: any) => String(edu._id || edu.id || '').toLowerCase() === String(levelId).toLowerCase());

      if (levelObj && this.applyU15U18CalendarForce(levelObj)) {
        // Clamp current selected date into the forced range.
        this.clampSelectedDateToAllowedRange();
        return;
      }
    }

    // Fallback: use generic restrictions logic (ageGroup / default ranges)
    this.updateCalendarRestrictions(levelId);
  }

  /** Show Weight in selections bar when Taekwondo and weight is set. */
  isWeightSelection(s: { sportTypeId?: string; weight?: string } | null): boolean {
    return s != null && (s.sportTypeId || '').toLowerCase() === 'taekwondo' && !!s.weight;
  }

  /** Show Sport name in selections bar when Athletic and sportName is set. */
  isSportNameSelection(s: { sportTypeId?: string; sportName?: string } | null): boolean {
    return s != null && (s.sportTypeId || '').toLowerCase() === 'athletic' && !!s.sportName;
  }

  /**
   * Show Team name:
   * - Taekwondo: hide when Weight is set (Weight replaces it)
   * - Athletic: never show Team name (only Sport name should appear)
   */
  isTeamNameSelection(s: { sportTypeId?: string; weight?: string; sportName?: string } | null): boolean {
    if (!s) return false;
    const id = (s.sportTypeId || '').toLowerCase();
    // Never show team name for Athletic
    if (id === 'athletic') return false;
    // For Taekwondo, hide when weight is present
    if (id === 'taekwondo' && s.weight) return false;
    return true;
  }

  close(): void {
    this.api.hideModal();
  }
}
