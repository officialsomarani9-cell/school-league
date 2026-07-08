import { Component, OnInit, TemplateRef, ViewChild, ChangeDetectionStrategy, ChangeDetectorRef, ElementRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { AuthService } from '../../_services/auth.service';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../_services/storage.service';
import { getYrsOld } from '../../app.helpers';
import { CountryISO, PhoneNumberFormat, SearchCountryField } from 'ngx-intl-tel-input';
import { DateFormatterService, DateType } from 'ngx-hijri-gregorian-datepicker';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { TableCommonModel } from 'src/app/shared/models/table.common.model';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AddPlayerReportPopupComponent } from '../../internal/popup/add-player-report-popup/add-player-report-popup.component';
declare var jQuery: any
@Component({
  selector: 'app-individual-player-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class IndividualPlayerProfileComponent implements OnInit {
  myModel;
  sportType: string = 'football';
  @ViewChild('teamAndPlayer', { static: true }) teamAndPlayer: TemplateRef<any>;
  @ViewChild('bankDetails', { static: true }) bankDetails: TemplateRef<any>;
  @ViewChild('coodinatorTeam', { static: true }) coodinatorTeam: TemplateRef<any>;
  @ViewChild('signContract', { static: true }) signContract: TemplateRef<any>;
  @ViewChild('accountInformation', { static: true }) accountInformation!: TemplateRef<any>;
  @ViewChild('assetMgmt', { static: true }) assetMgmt!: TemplateRef<any>;
  @ViewChild('personalInfo', { static: true }) personalInfo!: TemplateRef<any>;
  @ViewChild('playGroundDetail', { static: true }) playGroundDetail!: TemplateRef<any>;
  @ViewChild('myContract', { static: true }) myContract!: TemplateRef<any>;
  @ViewChild('sportsPopup', { static: true }) sportsPopup!: TemplateRef<any>;
  @ViewChild('deletePopup', { static: true }) deletePopup!: TemplateRef<any>;
  @ViewChild('teamPlayers', { static: true }) teamPlayers!: TemplateRef<any>;
  @ViewChild('confirmation', { static: true }) confirmation!: TemplateRef<any>;
  isBodyClickEnable = false
  showingTeamtable = true
  role = 'add'
  teamId = null;
  memberId = null;
  dataForDelete: any;
  itemToDelete: any;
  reg_steps: any;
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
  preferredCountries: CountryISO[] = [CountryISO.UnitedStates, CountryISO.UnitedKingdom];
  SearchCountryField = SearchCountryField;
  selectedTab: string = 'personalInfo';
  public educationAdminIdSearch: FormControl = new FormControl();
  public officeIdSearch: FormControl = new FormControl();
  public bankNameSearch: FormControl = new FormControl();
  public schoolIdSearch: FormControl = new FormControl();
  public playerReportData: any;
  eduArray: any = [
    { '_id': 1, 'en': 'option 1', 'ar': 'option 1' },
    { '_id': 2, 'en': 'option 2', 'ar': 'option 2' }
  ];
  thumbnailUrl: any = '';
  thumbnailIdImgUrl: any = '';
  public nationalitySearch: FormControl = new FormControl();
  selectedLang: any = '';
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  separateDialCode = true;
  originalUrl: any = '';
  nationalitiesArray: any[] = [];
  user: any = [];
  dataModel: any;
  text: any = '';
  title: any = '';
  imgError = false;
  isThumbnailUrl: boolean = false;
  /** For ID copy: true when attachment is image, false when PDF */
  isImageIdProof = true;
  @ViewChild('img', { static: true }) img!: TemplateRef<any>;
  @ViewChild('idCopyFile', { static: false }) idCopyFileInput!: ElementRef<HTMLInputElement>;
  form: FormGroup;
  profileForm!: FormGroup;
  editDescField = false;
  /** When true, individual_player personal details form is in edit mode (editable fields enabled). */
  individualPlayerPersonalEditMode = false;
  lang: any = '';
  selectedChoiceValue: any = 'id';
  personalInformation = this.fb.group({
    educationAdminId: ['', Validators.required],
    officeId: ['', Validators.required],
    schoolId: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    middleName: ['', Validators.required],
    saudiId: ['', [Validators.required,
    Validators.pattern(this.api.constants.START_WITH_ONE)]],
    iqamaId: ['', [
      Validators.pattern(this.api.constants.START_WITH_TWO)]],
    iqamaNationality: ['',],
    dob: ['', Validators.required],
    phone: ['', Validators.required],
  })
  dropdownSettings: { singleSelection: boolean; idField: string; textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean; };
  teamsList: any;
  totalTeam: any;
  membersList: any;
  totalMembers: any;
  playerList: any;
  totalPlayer: any;
  playerId: any = null
  playerTeamId: any;
  finanaceDetails: any;
  total: any;
  totalItems: any;
  selectedSportsType: any = {};
  assetToUpdate: any;
  matchId: any;
  teamIdData: any;
  // Track expanded team names
  expandedTeamNames: Set<string> = new Set();
  perCalculatedMethod: string = "";
  fixedAmount: number = 0;
  excludedRoles = [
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
  authType: any;
  role_type: any;
  userRole: any;
  /** Cached education levels from lists API for resolving IDs to names when profile returns IDs only */
  educationLevelListForDisplay: any[] = [];

  /** dropDownList API expects a string sportType; profile may send `sportType` as an array. */
  private normalizeSportTypeForDropdownRequest(v: any): string {
    if (v == null || v === '') {
      return '';
    }
    if (typeof v === 'string') {
      return v;
    }
    if (Array.isArray(v) && v.length > 0) {
      const first = v[0];
      if (typeof first === 'string') {
        return first;
      }
      return String(first?._id || first?.sportType || first?.id || '');
    }
    if (typeof v === 'object') {
      return String(v._id || v.sportType || v.id || '');
    }
    return String(v);
  }
  profileData: any;
  constructor(
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    public translate: TranslateService,
    private dateFormatterService: DateFormatterService,
    private changeDetection: ChangeDetectorRef,
    private router: Router,
    private dialog: MatDialog
  ) {
    this.lang = this.api.currentLanguage;
    this.form = this.fb.group({
      medicalSituationDesc: [''],
    });
    this.myModel = new TableCommonModel();
    this.authType = JSON.parse(this.storageService.getItem("auth-user"));
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');

    // Get user from storage to check role before redirecting
    const currentUser = this.storageService.getUser();

    // Redirect team_manager users with specific sport types to regular team/player components
    if (currentUser?.role === 'team_manager') {
      const regularSportTypes = ['football', 'handball', 'basketball', 'volleyball'];
      if (regularSportTypes.includes(this.sportType?.toLowerCase())) {
        // Redirect to internal profile page
        this.router.navigate(['/profile']);
        return;
      }
    }

    let filteredSportsTypeList = this.api.sportsTypeList
    const preselectedItem = filteredSportsTypeList.filter(item => item._id === this.sportType
    );

    if (preselectedItem) {
      this.selectedSportsType = preselectedItem[0];
    }
    this.initProfileForm();
    this.nationalities();
    this.getMinDate(); // Initialize date restrictions
    this.api.loaderOn(true);
    this.getProfile();

  }

  /**
   * Decide if the Contract details item should be visible.
   * - For athletic/taekwondo: hide for reporting / media / regional coordinators,
   *   keeper, worker, field technical coordinator, field coordinator and referee.
   *   (Effectively, only team_manager / coach / individual_player still see it.)
   * - For all other sports: keep existing behaviour (visible for all except scouter & external users).
   */
  /**
   * User snapshot for visibility helpers only — never assign to `this.user` here.
   * Template *ngIf evaluates `shouldShowContractDetails()` on every CD; mutating `this.user`
   * would replace the full profile (e.g. after getProfile) with `role_type` from storage
   * and strip fields like `educationLevel` (individual_player first-open showed "--").
   */
  private getUserSnapshotForVisibility(): any {
    if (this.user && typeof this.user === 'object' && !Array.isArray(this.user) && this.user.role != null) {
      return this.user;
    }
    return this.role_type;
  }

  shouldShowContractDetails(): boolean {
    const u = this.getUserSnapshotForVisibility();
    if (!u) {
      return false;
    }

    const role = u.role;
    const isExternal = u.isExternal === true;

    // Collect sport types from storage and user object to reliably detect athletic/taekwondo
    const sportTypes: string[] = [];
    if (this.sportType) {
      sportTypes.push(String(this.sportType).toLowerCase());
    }
    if (u.currentSportType) {
      sportTypes.push(String(u.currentSportType).toLowerCase());
    }
    if (u.sportType) {
      if (Array.isArray(u.sportType)) {
        sportTypes.push(...u.sportType.map((s: any) => String(s).toLowerCase()));
      } else {
        sportTypes.push(String(u.sportType).toLowerCase());
      }
    }

    const isAthleticOrTaekwondo = sportTypes.some(
      (s) => s === 'athletic' || s === 'taekwondo'
    );

    // Regular process (football, volleyball, etc.) → keep old logic
    if (!isAthleticOrTaekwondo) {
      return role !== 'scouter' && !isExternal;
    }

    // Athletic / Taekwondo:
    // hide for: reporting coordinator (sela_co), media coordinator (sela_media_co),
    // regional coordinator (sela_reg_co), regional technical coordinator (sela_reg_tech_co),
    // field technical coordinator (technical_co), field coordinator (play_ground_co),
    // keeper, worker and referee.
    const rolesToHideForContract: string[] = [
      // 'referee',
      // 'sela_media_co',
      // 'sela_reg_tech_co',
      // 'sela_reg_co',
      // 'sela_co',
      // 'technical_co',
      // 'play_ground_co',
      // 'keeper',
      // 'worker',
    ];

    if (rolesToHideForContract.includes(role)) {
      return false;
    }

    // For any other roles under athletic/taekwondo, keep visible (e.g. team_manager, coach, individual_player)
    return !isExternal;
  }

  getMinDate(): void {
    // When editing individual-player profile, allow DOB from 1971 to 2008
    // regardless of sport type.
    this.minGreg = { year: 1970, month: 1, day: 1 };
    this.maxGreg = { year: 2008, month: 12, day: 31 };

    // Approximate Hijri range covering 1970–2008
    // 1971 Gregorian ≈ 1391 Hijri (approx.)
    this.minHijri = { year: 1389, month: 1, day: 1 };
    this.maxHijri = { year: 1430, month: 12, day: 30 };

    // Set default selectedDate to a year within the allowed range if not already set.
    const minYear = this.minGreg?.year || 1970;
    const maxYear = this.maxGreg?.year || 2008;
    if (
      !this.selectedDate ||
      !this.selectedDate.year ||
      this.selectedDate.year < minYear ||
      this.selectedDate.year > maxYear
    ) {
      this.selectedDate = { year: maxYear, month: 1, day: 1 };
    }
  }

  initProfileForm(): void {
    this.profileForm = this.fb.group({
      firstName: [''],
      middleName: [''],
      lastName: [''],
      firstNameArabic: [''],
      middleNameArabic: [''],
      lastNameArabic: [''],
      nationality: [''],
      phone: [''],
      phoneObj: [''],
      parentPhoneObj: [''],
      dob: [''],
      nationalId: [''],
      saudiId: ['', [Validators.pattern(this.api.constants.START_WITH_ONE), Validators.maxLength(10), Validators.minLength(10)]],
      iqamaId: ['', [Validators.pattern(this.api.constants.START_WITH_TWO), Validators.maxLength(10), Validators.minLength(10)]],
      iqamaNationality: [''],
      muqeemId: [''],
      idProofCopy: [{ original: '', thumbnail: '' }]
    });
  }

  tabClickEvent(event: any) {
    this.showingTeamtable = true
    this.playerId = null
    this.selectedTab = event;
    if (event == 'membersDetails') {
      this.getMembers();
    }
    if (event == 'teamsPlayers') {
      this.getTeams();
    }
    if (event == 'financialDetails') {
      this.getfinacialDetails();
    }
    if (event == 'assetManagement') {
      this.getLeagueAssets();
    }
    if (event == 'participatedGame') {
      // Participated games data is already loaded via getUserRoleGamesData in getProfile
      this.selectedTab = 'participatedGame';
    }
  }

  getfinacialDetails() {
    let obj = {};
    obj['sportType'] = this.sportType;
    obj['pageNo'] = this.myModel.currentPage;
    obj['lang'] = 'en';
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getFinancialsDetails, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.loaderOn(false);
        this.myModel.allData = res.data[0].data;
        this.myModel.totalItems = res.data[0].count;
      }
    });
  }

  getLeagueAssets() {
    let obj = {};
    obj['sportType'] = this.sportType;
    obj['pageNo'] = this.myModel.currentPage;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getLeagueAssets, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.loaderOn(false);
        this.myModel.allData = res.data.data;
        this.myModel.totalItems = res.data.totalRecords;
      }
    });
  }

  downloadAsset(id: any) {
    let obj = {};
    obj['sportType'] = this.sportType;
    obj['id'] = id;
    obj['isPdf'] = true;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getLeagueAssets, obj).subscribe((res: any) => {
      if (res.status === 200) {
        window.open(res.data, '_blank');
      }
    });
  }

  pageChanged(event: any, type): void {
    this.myModel.currentPage = event.page;
    // this.getfinacialDetails();

    if (type == 'financialDetails') {
      this.getfinacialDetails();
    }
    if (type == 'assetManagement') {
      this.getLeagueAssets();
    }
  }

  getYrsOldValue(dob: any) {
    return getYrsOld(dob);
  }

  /**
   * Determine which profile API to use based on role and sport type
   * - individual_player role: always use individual/v1/profile
   * - Other roles with athletic/taekwondo: use school/v1/profile
   * - Regular sports (football/volleyball/handball/basketball): use school/v1/profile
   */
  getProfileApiUrl(): any {
    // Always use individual profile API for individual_player role
    if (this.userRole != 'individual_player' && this.userRole != 'player') {
      return this.api.apiUrl.profile;
    } else if (this.userRole == 'individual_player') {
      return this.api.apiUrl.individualProfile;
    }
  }

  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {};
    const apiUrl = this.getProfileApiUrl();
    this.api.getData(apiUrl, obj).subscribe((res: any) => {
      console.log("res>>>>>>>", res);
      if (res.status === 200) {
        this.profileData = res.data;
        // Preserve authentication token and other critical auth fields when updating user data
        const currentUser = this.storageService.getUser();
        const updatedUserData = {
          ...res.data,
          // Preserve accessToken and other auth-related fields from current user
          accessToken: res.data.accessToken || currentUser?.accessToken,
          refreshToken: res.data.refreshToken || currentUser?.refreshToken,
          scope: res.data.scope || currentUser?.scope
        };
        this.storageService.saveUser(updatedUserData);
        this.user = updatedUserData;
        // Ensure personal-details bindings (e.g. education level) refresh immediately after profile merge
        try {
          this.changeDetection.detectChanges();
        } catch {
          // no-op
        }
        this.isBodyClickEnable = this.user.oneTimePopup
        this.thumbnailUrl = this.user.profileImage?.original ? this.user.profileImage.original : this.api.academyLogo;
        // Contract popup logic for worker/keeper roles:
        // - For athletic/taekwondo: Do NOT open (as per lines 189-190 requirement)
        // - For regular sports (football/volleyball/handball/basketball): Open if contract not signed (existing behavior)
        if ((this.user.role == 'worker' || this.user.role == 'keeper') && this.user.isContractSigned == false) {
          // Check if sport type is athletic or taekwondo
          const sportTypes: string[] = [];
          if (this.sportType) {
            sportTypes.push(String(this.sportType).toLowerCase());
          }
          if (this.user.currentSportType) {
            sportTypes.push(String(this.user.currentSportType).toLowerCase());
          }
          if (this.user.sportType) {
            if (Array.isArray(this.user.sportType)) {
              sportTypes.push(...this.user.sportType.map((s: any) => String(s).toLowerCase()));
            } else {
              sportTypes.push(String(this.user.sportType).toLowerCase());
            }
          }
          const isAthleticOrTaekwondo = sportTypes.some(
            (s) => s === 'athletic' || s === 'taekwondo'
          );

          // Open contract popup for regular sports (football/volleyball/handball/basketball)
          // Do NOT open for athletic/taekwondo
          if (!isAthleticOrTaekwondo) {
            // Regular process: open contract popup for worker/keeper in regular sports
            this.api.showModal(this.signContract, 'lg dialog-centered ', true);
            jQuery('.fade').addClass('open-contractZoom modalblock');
            jQuery('body').addClass('disable');
          }
          // If isAthleticOrTaekwondo is true, popup is NOT opened (as required)
        }
        this.getUserRoleGamesData();
        this.onRowCalcMethodChange();
        this.populateForm();
        this.loadEducationLevelListForDisplay();
      }
    });
  }

  /** Returns true when profile educationLevel needs ID resolution (string or array of strings). When false, regular process uses objects with en/ar. */
  private needsEducationLevelIdResolution(): boolean {
    const el = this.user?.educationLevel;
    if (!el) return false;
    if (typeof el === 'string') return true;
    if (Array.isArray(el) && el.length > 0) return el.some((item: any) => typeof item === 'string');
    // Profile may return only `{ _id }` without labels — fetch list to resolve name on first open.
    if (typeof el === 'object' && el._id) {
      const hasLabel = !!(el.admin_en || el.en || el.admin_ar || el.ar || el.en_year || el.ar_year);
      return !hasLabel;
    }
    return false;
  }

  /** Load education levels from lists API only when profile returns IDs (taekwondo/athletic RTC/RC/FC/FTC). Do not call for regular process where profile already has full objects. */
  loadEducationLevelListForDisplay(): void {
    if (!this.user?.educationLevel || !this.api.apiUrl?.dropDownList || !this.needsEducationLevelIdResolution()) return;
    const gender = (this.user.gender === 'boy' || this.user.gender === 'boys') ? 'boys' : (this.user.gender === 'girl' || this.user.gender === 'girls') ? 'girls' : '';
    const sportTypeStr = this.normalizeSportTypeForDropdownRequest(
      this.sportType || this.user.currentSportType || this.user.sportType || ''
    );
    const obj: any = {
      role: this.user.role || this.userRole,
      sportType: sportTypeStr,
      gender
    };
    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((res: any) => {
      const data = res?.data?.data?.educationLevels || {};
      let list: any[] = [];
      if (gender === 'boys' && data.boys) {
        if (Array.isArray(data.boys)) list = data.boys;
        else Object.keys(data.boys).forEach((cat: string) => { const arr = data.boys[cat]; if (Array.isArray(arr)) list.push(...arr); });
      } else if ((gender === 'girls' || !gender) && data.girls) {
        list = Array.isArray(data.girls) ? data.girls : (data.girls.primary || []).concat(data.girls.secondary || []).concat(data.girls.highSchool || []);
      }
      this.educationLevelListForDisplay = (list || []).map((l: any) => ({ ...l, _id: l._id || l.id }));
      this.changeDetection.detectChanges();
    });
  }

  populateForm(): void {
    if (!this.profileForm || !this.user) {
      return;
    }

    // Extract nationality name from array or object
    let nationalityName = '';
    if (this.user.nationality) {
      if (Array.isArray(this.user.nationality) && this.user.nationality.length > 0) {
        // Extract name based on current language
        nationalityName = this.api.currentLanguage === 'en'
          ? (this.user.nationality[0].name || '')
          : (this.user.nationality[0].name_ar || this.user.nationality[0].nameAr || '');
      } else if (typeof this.user.nationality === 'object' && this.user.nationality.name) {
        // Handle single object (not in array)
        nationalityName = this.api.currentLanguage === 'en'
          ? (this.user.nationality.name || '')
          : (this.user.nationality.name_ar || this.user.nationality.nameAr || '');
      }
    }

    // Fallback to iqamaNationality if nationality is not available
    if (!nationalityName && this.user.iqamaNationality && this.user.iqamaNationality.length > 0) {
      nationalityName = this.api.currentLanguage === 'en'
        ? (this.user.iqamaNationality[0].name || '')
        : (this.user.iqamaNationality[0].nameAr || '');
    }

    // Compute primary ID number to display in Personal details
    const primaryId = this.getPlayerId(this.user);

    // ID type: same as personal-information-popup – normalize from API; when idType missing, derive from which ID has value
    const apiIdType = this.user.idType;
    if (apiIdType === 'id' || apiIdType === 'ID' || apiIdType === 'Id') {
      this.selectedChoiceValue = 'Saudi';
    } else if (apiIdType) {
      this.selectedChoiceValue = apiIdType;
    } else {
      // API does not send idType (e.g. individual_player profile): select Iqama when iqama/muqeem has value, else Saudi
      const hasSaudi = this.user.saudiId && String(this.user.saudiId).trim() !== '';
      const hasIqamaOrMuqeem = (this.user.iqamaId && String(this.user.iqamaId).trim() !== '') ||
        (this.user.muqeemId && String(this.user.muqeemId).trim() !== '');
      if (hasSaudi) {
        this.selectedChoiceValue = 'Saudi';
      } else if (hasIqamaOrMuqeem) {
        this.selectedChoiceValue = 'Iqama';
      } else if (this.user.nationalityType === 'saudi') {
        this.selectedChoiceValue = 'Saudi';
      } else {
        this.selectedChoiceValue = 'Iqama';
      }
    }

    // ID copy: use nationalIdCopy or iqamaIdCopy based on idType
    const idCopy = this.selectedChoiceValue === 'Iqama'
      ? (this.user.iqamaIdCopy || { original: '', thumbnail: '' })
      : (this.user.nationalIdCopy || this.user.idProofCopy || { original: '', thumbnail: '' });
    const idCopyVal = idCopy.original
      ? { original: idCopy.original || '', thumbnail: idCopy.thumbnail || '' }
      : { original: '', thumbnail: '' };
    if (idCopyVal.original && (String(idCopyVal.original).toLowerCase().endsWith('.pdf') || String(idCopyVal.thumbnail || '').toLowerCase().includes('pdf'))) {
      this.isImageIdProof = false;
    } else {
      this.isImageIdProof = true;
    }

    // Populate form with user data
    this.profileForm.patchValue({
      firstName: this.user.firstName || '',
      middleName: this.user.middleName || '',
      lastName: this.user.lastName || '',
      firstNameArabic: this.user.firstNameArabic || '',
      middleNameArabic: this.user.middleNameArabic || '',
      lastNameArabic: this.user.lastNameArabic || '',
      nationalId: primaryId,
      nationality: nationalityName,
      saudiId: this.user.saudiId || '',
      iqamaId: this.user.iqamaId || this.user.muqeemId || '',
      iqamaNationality: this.getNationalityCodeForForm(this.user),
      muqeemId: this.user.muqeemId || '',
      idProofCopy: idCopyVal
    });

    // Set ID/Iqama validators based on selected type
    if (this.selectedChoiceValue === 'Iqama') {
      this.profileForm.get('saudiId')?.clearValidators();
      this.profileForm.get('iqamaId')?.setValidators([
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_TWO),
        Validators.maxLength(10),
        Validators.minLength(10)
      ]);
    } else {
      this.profileForm.get('iqamaId')?.clearValidators();
      this.profileForm.get('saudiId')?.setValidators([
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_ONE),
        Validators.maxLength(10),
        Validators.minLength(10)
      ]);
    }
    this.profileForm.get('saudiId')?.updateValueAndValidity();
    this.profileForm.get('iqamaId')?.updateValueAndValidity();

    // Handle phone object
    if (this.user.phoneObj) {
      this.profileForm.patchValue({
        phoneObj: this.user.phoneObj
      });
    } else if (this.user.phone) {
      // If phone is a string, try to construct phoneObj
      this.profileForm.patchValue({
        phoneObj: {
          number: this.user.phone,
          countryCode: this.user.countryCode || '+966',
          dialCode: this.user.countryCode || '+966'
        }
      });
    }

    // Handle parent phone (for individual_player)
    if (this.user.parentPhoneObj) {
      this.profileForm.patchValue({
        parentPhoneObj: this.user.parentPhoneObj
      });
    } else if (this.user.parentPhone) {
      this.profileForm.patchValue({
        parentPhoneObj: {
          number: this.user.parentPhone,
          countryCode: this.user.parentPhoneCountryCode || '+966',
          dialCode: this.user.parentPhoneCountryCode || '+966'
        }
      });
    }

    // Handle date of birth
    if (this.user.dob) {
      if (typeof this.user.dob === 'object' && this.user.dob.year) {
        this.selectedDate = {
          year: this.user.dob.year,
          month: this.user.dob.month || 1,
          day: this.user.dob.day || 1
        };
      } else if (this.user.convertedDOB && typeof this.user.convertedDOB === 'object' && this.user.convertedDOB.year) {
        this.selectedDate = {
          year: this.user.convertedDOB.year,
          month: this.user.convertedDOB.month || 1,
          day: this.user.convertedDOB.day || 1
        };
      }
    }

    // Disable all form controls for view-only mode (individual_player edit mode toggled separately)
    Object.keys(this.profileForm.controls).forEach(key => {
      this.profileForm.get(key)?.disable();
    });
  }

  /** Extract ID from static user field (object with _id or string). */
  private getStaticId(value: any): string {
    if (value == null || value === '') return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && value._id) return value._id;
    if (typeof value === 'object' && value.id) return value.id;
    return '';
  }

  /** Convert value to string[] for API (object array -> _id/id, else string). */
  private toStringArray(value: any): string[] {
    if (value == null || value === '') return [];
    if (Array.isArray(value)) {
      return value.map((v: any) => typeof v === 'object' && v != null ? (v._id || v.id || '') : String(v)).filter(Boolean);
    }
    if (typeof value === 'object') return [value._id || value.id || ''].filter(Boolean);
    return [String(value)];
  }

  /** Extract education level ID (array or single object). */
  private getEducationLevelId(value: any): string {
    if (value == null || value === '') return '';
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && value.length > 0) {
      const first = value[0];
      return typeof first === 'object' && first ? (first._id || first.id || '') : '';
    }
    if (typeof value === 'object' && value._id) return value._id;
    if (typeof value === 'object' && value.id) return value.id;
    return '';
  }

  /** School name for display (individual_player). Uses API response school object (en/ar) or schoolId. */
  getSchoolNameDisplay(): string {
    if (!this.profileData) return '--';
    const lang = this.api.currentLanguage === 'en';
    // Prefer API response school object (has ar/en)
    const schoolObj = this.profileData.school;
    if (!schoolObj) return '--';
    if (typeof schoolObj === 'object') {
      return lang ? (schoolObj.en || schoolObj.name || '--') : (schoolObj.ar || schoolObj.name_ar || schoolObj.nameAr || '--');
    }
    return String(schoolObj);
  }

  /** School type for display (individual_player). */
  getSchoolTypeDisplay(): string {
    if (!this.user || !this.user.schoolType) return '--';
    const st = this.user.schoolType;
    if (typeof st === 'object') {
      return this.api.currentLanguage === 'en' ? (st.en || st.name || '--') : (st.ar || st.name_ar || st.nameAr || '--');
    }
    return String(st);
  }

  /** Names of profile form controls that individual_player can edit. (ID number, Iqama ID are read-only; ID copy is editable in edit mode.) */
  private getIndividualPlayerEditableControlNames(): string[] {
    return [
      'firstName', 'middleName', 'lastName',
      'firstNameArabic', 'middleNameArabic', 'lastNameArabic',
      'idProofCopy',
      'phoneObj', 'parentPhoneObj', 'dob'
    ];
  }

  /** Enable editable fields for individual_player personal details. */
  enableIndividualPlayerEditableFields(): void {
    this.getIndividualPlayerEditableControlNames().forEach(name => {
      this.profileForm.get(name)?.enable();
    });
  }

  /** Disable editable fields for individual_player personal details. */
  disableIndividualPlayerEditableFields(): void {
    this.getIndividualPlayerEditableControlNames().forEach(name => {
      this.profileForm.get(name)?.disable();
    });
    // ID number, Iqama ID are always read-only
    ['saudiId', 'iqamaId', 'iqamaNationality'].forEach(name => {
      this.profileForm.get(name)?.disable();
    });
  }

  /** ID type radio change: Saudi vs Iqama (same as personal-information-popup). */
  selectedChoice(event: any): void {
    const value = event?.target?.value;
    if (value === 'Iqama') {
      this.profileForm.get('saudiId')?.clearValidators();
      this.profileForm.get('saudiId')?.reset('');
      this.profileForm.get('idProofCopy')?.reset({ original: '', thumbnail: '' });
      this.profileForm.get('iqamaId')?.setValidators([
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_TWO),
        Validators.maxLength(10),
        Validators.minLength(10)
      ]);
      this.isImageIdProof = true;
    } else {
      this.profileForm.get('iqamaId')?.clearValidators();
      this.profileForm.get('iqamaId')?.reset('');
      this.profileForm.get('iqamaNationality')?.reset('');
      this.profileForm.get('idProofCopy')?.reset({ original: '', thumbnail: '' });
      this.profileForm.get('saudiId')?.setValidators([
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_ONE),
        Validators.maxLength(10),
        Validators.minLength(10)
      ]);
      this.isImageIdProof = true;
    }
    this.profileForm.get('saudiId')?.updateValueAndValidity();
    this.profileForm.get('iqamaId')?.updateValueAndValidity();
    this.profileForm.get('iqamaNationality')?.updateValueAndValidity();
    this.selectedChoiceValue = value || 'Saudi';
  }

  /** Upload ID copy (PNG, JPG, PDF). No-op when ID copy is disabled. */
  uploadImgIdCopy(file: any): void {
    if (this.idCopyFileDisable) return;
    this.imgError = false;
    const files = file?.target?.files;
    if (!files?.length) return;
    const mimeType = files[0].type;
    const fileName = files[0].name;
    const formData = new FormData();
    formData.append('file', files[0]);
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe({
      next: (res: any) => {
        this.api.loaderOn(false);
        if (res.status === 200) {
          this.profileForm.get('idProofCopy')?.patchValue({
            thumbnail: res.data.thumbnailUrl || '',
            original: res.data.originalUrl || ''
          });
          this.isImageIdProof = !(mimeType === 'application/pdf' || mimeType === 'application/x-pdf' || (fileName && fileName.toLowerCase().endsWith('.pdf')));
        }
      },
      error: () => this.api.loaderOn(false)
    });
  }

  /** Trigger file input for ID copy upload only when not disabled; prevents file selection popup when disabled. */
  triggerIdCopyFileClick(): void {
    if (this.idCopyFileDisable) return;
    this.idCopyFileInput?.nativeElement?.click();
  }

  /** Remove ID copy attachment. */
  deleteIdCopy(): void {
    this.profileForm.get('idProofCopy')?.patchValue({ original: '', thumbnail: '' });
    this.isImageIdProof = true;
  }

  /** Open ID copy PDF in new tab (only when not disabled, same as personal-information-popup). */
  openPdfIdCopyInNewTab(): void {
    if (!this.idCopyFileDisable) {
      const idProofCopy = this.profileForm.get('idProofCopy')?.value;
      if (idProofCopy?.original) {
        window.open(idProofCopy.original, '_blank');
      }
    }
  }

  /** True when ID copy upload/edit/delete should be disabled (e.g. not in edit mode). */
  get idCopyFileDisable(): boolean {
    return !(this.user?.role === 'individual_player' && this.individualPlayerPersonalEditMode);
  }

  /** True when ID type (Saudi / Iqama) radio choice should be disabled (read-only in profile, same as personal-information-popup choiceDisabled). */
  get idTypeChoiceDisabled(): boolean {
    return true;
  }

  /** Load nationalities for Iqama dropdown (from JSON file). */
  nationalities(): void {
    this.api.getDataFromFile('../../../assets/json-files/CountriesName.json').subscribe((data: any) => {
      const tempArr: any[] = [];
      Object.keys(data || {}).forEach((key) => tempArr.push(data[key]));
      this.nationalitiesArray = tempArr;
    });
  }

  /** Toggle individual_player personal details edit mode; on cancel re-populate from user. */
  toggleIndividualPlayerPersonalEdit(enable: boolean): void {
    this.individualPlayerPersonalEditMode = enable;
    if (enable) {
      this.enableIndividualPlayerEditableFields();
    } else {
      this.disableIndividualPlayerEditableFields();
      this.populateForm();
    }
    this.changeDetection.detectChanges();
  }

  /**
   * Save individual_player personal details via POST individual/v1/player/${id}.
   * Sends full payload per API schema; only used for individual_player role.
   */
  saveIndividualPlayerPersonalInfo(): void {
    if (this.userRole !== 'individual_player' || !this.user?._id) return;
    const raw = this.profileForm.getRawValue();
    const u = this.user;
    const phoneObj = raw.phoneObj;
    const parentPhoneObj = raw.parentPhoneObj;

    let phone = '';
    let countryCode = '';
    if (phoneObj && phoneObj.internationalNumber) {
      countryCode = phoneObj.dialCode || phoneObj.countryCode || '+966';
      const parts = phoneObj.internationalNumber.split(countryCode);
      phone = (parts[1] || '').replace(/\s/g, '') || '';
    }

    let parentPhone = '';
    let parentPhoneCountryCode = '';
    if (parentPhoneObj && parentPhoneObj.internationalNumber) {
      parentPhoneCountryCode = parentPhoneObj.dialCode || parentPhoneObj.countryCode || '+966';
      const parts = parentPhoneObj.internationalNumber.split(parentPhoneCountryCode);
      parentPhone = (parts[1] || '').replace(/\s/g, '') || '';
    }

    let dob: any = { year: 0, month: 0, day: 0 };
    if (this.selectedDate && this.selectedDate.year && this.selectedDate.month && this.selectedDate.day) {
      dob = { year: this.selectedDate.year, month: this.selectedDate.month, day: this.selectedDate.day };
    }

    const convertedDOB = u.convertedDOB && typeof u.convertedDOB === 'object' && u.convertedDOB.year
      ? { year: u.convertedDOB.year, month: u.convertedDOB.month || 0, day: u.convertedDOB.day || 0 }
      : { year: 0, month: 0, day: 0 };

    const nationality = Array.isArray(u.nationality) ? u.nationality : (u.nationality ? [u.nationality] : []);

    // Match player edit payload structure:
    // - position & clubName must be null or a single ObjectId string
    // - currentSportType must be an array of strings (ObjectIds)
    const positionId = this.getStaticId(u.position) || null;
    const clubNameId = this.getStaticId(u.clubName) || null;
    const currentSportTypeArray = this.toStringArray(u.currentSportType);

    const payload = {
      profileImage: u.profileImage ? { original: u.profileImage.original || '', thumbnail: u.profileImage.thumbnail || '' } : { original: '', thumbnail: '' },
      educationLevel: this.getEducationLevelId(u.educationLevel) || '',
      firstName: raw.firstName || u.firstName || '',
      middleName: raw.middleName || u.middleName || '',
      lastName: raw.lastName || u.lastName || '',
      deviceType: 'web',
      dob,
      convertedDOB,
      nationality: nationality
        .map((n: any) => ({
          code: n.code || '',
          name: n.name || '',
          name_ar: n.name_ar || n.nameAr || ''
        }))
        .filter((n: any) => n.code !== ''),
      nationalityType: u.nationalityType || '',
      saudiId: raw.saudiId !== undefined && raw.saudiId !== null ? String(raw.saudiId).trim() : (u.saudiId || ''),
      iqamaId: raw.iqamaId !== undefined && raw.iqamaId !== null ? String(raw.iqamaId).trim() : (u.iqamaId || ''),
      muqeemId: raw.muqeemId !== undefined && raw.muqeemId !== null ? String(raw.muqeemId).trim() : (u.muqeemId || ''),
      withIqama: !!u.withIqama,
      medicalDisclaimer: !!u.medicalDisclaimer,
      nationalIdCopy: this.selectedChoiceValue === 'Saudi' && raw.idProofCopy?.original
        ? { original: raw.idProofCopy.original || '', thumbnail: raw.idProofCopy.thumbnail || '' }
        : (u.nationalIdCopy ? { original: u.nationalIdCopy.original || '', thumbnail: u.nationalIdCopy.thumbnail || '' } : { original: '', thumbnail: '' }),
      iqamaIdCopy: this.selectedChoiceValue === 'Iqama' && raw.idProofCopy?.original
        ? { original: raw.idProofCopy.original || '', thumbnail: raw.idProofCopy.thumbnail || '' }
        : (u.iqamaIdCopy ? { original: u.iqamaIdCopy.original || '', thumbnail: u.iqamaIdCopy.thumbnail || '' } : { original: '', thumbnail: '' }),
      idProofCopy: raw.idProofCopy && (raw.idProofCopy.original || raw.idProofCopy.thumbnail)
        ? { original: raw.idProofCopy.original || '', thumbnail: raw.idProofCopy.thumbnail || '' }
        : (u.nationalIdCopy?.original || u.iqamaIdCopy?.original ? { original: (u.nationalIdCopy || u.iqamaIdCopy).original || '', thumbnail: (u.nationalIdCopy || u.iqamaIdCopy).thumbnail || '' } : { original: '', thumbnail: '' }),
      muqeemIdCopy: u.muqeemIdCopy ? { original: u.muqeemIdCopy.original || '', thumbnail: u.muqeemIdCopy.thumbnail || '' } : { original: '', thumbnail: '' },
      playerPhoneObj: phoneObj || u.phoneObj || {},
      parentPhoneObj: parentPhoneObj || u.parentPhoneObj || {},
      phone,
      countryCode,
      isPhoneVerified: !!u.isPhoneVerified,
      isPlayedFor: u.isPlayedFor != null && u.isPlayedFor !== '' ? String(u.isPlayedFor) : '',
      parentPhone,
      parentPhoneCountryCode,
      playedFor: u.playedFor || '',
      isMedicalllyFit: u.isMedicalllyFit != null ? String(u.isMedicalllyFit) : '',
      medicalDescription: u.medicalDescription || '',
      medicalSituationReport: u.medicalSituationReport ? { original: u.medicalSituationReport.original || '', thumbnail: u.medicalSituationReport.thumbnail || '' } : { original: '', thumbnail: '' },
      // clubName: clubNameId,
      // clubNameText: u.clubNameText || '',
      allowToShoot: !!u.allowToShoot,
      sportsAcademy: u.sportsAcademy || '',
      //governmentId: u.governmentId || '',
      firstNameArabic: raw.firstNameArabic || u.firstNameArabic || '',
      middleNameArabic: raw.middleNameArabic || u.middleNameArabic || '',
      gender: u.gender || 'boy',
      lastNameArabic: raw.lastNameArabic || u.lastNameArabic || '',
      playerExpDescription: u.playerExpDescription || '',
      playerSportType: this.toStringArray(u.playerSportType),
      // currentSportType: currentSportTypeArray,
      sportName: this.toStringArray(u.sportName),
      trackCategory: this.toStringArray(u.trackCategory),
      // Weight: send for taekwondo or athletic; belt: only for taekwondo (not for athletic)
      ...(this.hasTaekwondoInPlayerSports(u) || this.hasAthleticInPlayerSports(u)
        ? {
          weight: u.weight != null && u.weight !== '' ? (typeof u.weight === 'number' ? u.weight : String(u.weight)) : ''
        }
        : {}),
      ...(this.hasTaekwondoInPlayerSports(u) && !this.hasAthleticInPlayerSports(u)
        ? { belt: u.belt || '' }
        : {}),
      role: u.role || 'individual_player'
    };

    delete (payload as any).idProofCopy;


    const apiUrl = `${this.api.apiUrl.individualPlayer}/${this.user._id}`;
    this.api.loaderOn(true);
    this.api.postData(apiUrl, payload).subscribe({
      next: (resp: any) => {
        this.api.loaderOn(false);
        if (resp.status === 200) {
          this.individualPlayerPersonalEditMode = false;
          this.disableIndividualPlayerEditableFields();
          this.getProfile();
          this.api.hideModal();
        }
      },
      error: () => {
        this.api.loaderOn(false);
      }
    });
  }

  getEducationAdminDisplay(): string {
    if (!this.user || !this.user.educationAdminId) {
      return '--';
    }
    if (typeof this.user.educationAdminId === 'object') {
      return this.api.currentLanguage === 'en'
        ? (this.user.educationAdminId.en || '--')
        : (this.user.educationAdminId.ar || '--');
    }
    return '--';
  }

  getSubEducationAdminDisplay(): string {
    if (!this.user || !this.user.subEducationAdminId) {
      return '--';
    }
    if (typeof this.user.subEducationAdminId === 'object') {
      return this.api.currentLanguage === 'en'
        ? (this.user.subEducationAdminId.en || '--')
        : (this.user.subEducationAdminId.ar || '--');
    }
    return '--';
  }

  getEducationLevelDisplay(): string {
    if (!this.user || !this.user.educationLevel) {
      return '--';
    }

    let educationLevels: any[] = [];

    // Handle array format
    if (Array.isArray(this.user.educationLevel)) {
      educationLevels = this.user.educationLevel;
    }
    // Handle single object
    else if (typeof this.user.educationLevel === 'object') {
      educationLevels = [this.user.educationLevel];
    }
    // Handle string (ID only - resolve from cached list if available)
    else if (typeof this.user.educationLevel === 'string') {
      educationLevels = [this.user.educationLevel];
    } else {
      return '--';
    }

    if (educationLevels.length === 0) {
      return '--';
    }

    const langEn = this.api.currentLanguage === 'en';
    // Extract names from education level objects or resolve IDs from cached list
    const names = educationLevels.map((level: any) => {
      if (typeof level === 'object' && level !== null) {
        const fromObj = langEn
          ? (level.admin_en || level.en || level.en_year || '')
          : (level.admin_ar || level.ar || level.ar_year || '');
        if (fromObj) {
          return fromObj;
        }
        const id = level._id || level.id;
        if (id && this.educationLevelListForDisplay?.length) {
          const found = this.educationLevelListForDisplay.find((l: any) => String(l._id || l.id) === String(id));
          if (found) {
            return langEn
              ? (found.admin_en || found.en || found.en_year || '--')
              : (found.admin_ar || found.ar || found.ar_year || '--');
          }
        }
        return '--';
      }
      if (typeof level === 'string' && this.educationLevelListForDisplay?.length) {
        const found = this.educationLevelListForDisplay.find((l: any) => String(l._id || l.id) === String(level));
        return found
          ? (langEn ? (found.admin_en || found.en || found.en_year || '--') : (found.admin_ar || found.ar || found.ar_year || '--'))
          : '--';
      }
      return '--';
    }).filter(name => name !== '--');

    return names.length > 0 ? names.join(', ') : '--';
  }

  /** True when user has taekwondo in playerSportType or sportName (used to decide whether to send weight/belt in payload). */
  hasTaekwondoInPlayerSports(user: any): boolean {
    const normalize = (v: any) => (typeof v === 'string' ? v : (v?._id || v?.id || v))?.toString().toLowerCase();
    const arr = (user?.playerSportType || user?.sportName || []);
    if (!Array.isArray(arr) || arr.length === 0) return false;
    return arr.some((s: any) => normalize(s) === 'taekwondo');
  }

  /** True when user has athletic in playerSportType or sportName (belt is not sent for athletic). */
  hasAthleticInPlayerSports(user: any): boolean {
    const normalize = (v: any) => (typeof v === 'string' ? v : (v?._id || v?.id || v))?.toString().toLowerCase();
    const arr = (user?.playerSportType || user?.sportName || []);
    if (!Array.isArray(arr) || arr.length === 0) return false;
    return arr.some((s: any) => normalize(s) === 'athletic');
  }

  // Check if user has both athletic and taekwondo
  hasBothAthleticAndTaekwondo(): boolean {
    if (!this.user || !this.user.playerSportType || !Array.isArray(this.user.playerSportType)) {
      return false;
    }
    const sportTypes = this.user.playerSportType.map((sport: any) => {
      const id = typeof sport === 'string' ? sport.toLowerCase() : (sport?._id?.toLowerCase() || sport?.id?.toLowerCase() || String(sport).toLowerCase());
      return id;
    });
    return sportTypes.includes('athletic') && sportTypes.includes('taekwondo');
  }

  // Get player sport type display
  getPlayerSportTypeDisplay(): string {
    if (!this.user || !this.user.playerSportType || !Array.isArray(this.user.playerSportType)) {
      return '--';
    }
    const sportTypeNames = this.user.playerSportType.map((sport: any) => {
      if (typeof sport === 'object' && sport.en && sport.ar) {
        return this.api.currentLanguage === 'en' ? sport.en : sport.ar;
      }
      const sportId = typeof sport === 'string' ? sport.toLowerCase() : (sport?._id?.toLowerCase() || sport?.id?.toLowerCase() || String(sport).toLowerCase());
      const sportTypeMap: any = {
        'athletic': this.api.currentLanguage === 'en' ? 'Athletic' : 'ألعاب القوى',
        'taekwondo': this.api.currentLanguage === 'en' ? 'Taekwondo' : 'التايكوندو'
      };
      return sportTypeMap[sportId] || sportId;
    });
    return sportTypeNames.join(', ') || '--';
  }

  // Get sport name display
  getSportNameDisplay(): string {
    if (!this.user || !this.user.sportName || !Array.isArray(this.user.sportName)) {
      return '--';
    }
    const sportNames = this.user.sportName.map((sport: any) => {
      if (typeof sport === 'object' && sport.en && sport.ar) {
        return this.api.currentLanguage === 'en' ? sport.en : sport.ar;
      }
      const sportId = typeof sport === 'string' ? sport.toLowerCase() : (sport?._id?.toLowerCase() || sport?.id?.toLowerCase() || String(sport).toLowerCase());
      const sportNameMap: any = {
        'running': this.api.currentLanguage === 'en' ? 'Running' : 'الجري',
        'long jump': this.api.currentLanguage === 'en' ? 'Long jump' : 'الوثب الطويل',
        'shot put': this.api.currentLanguage === 'en' ? 'Shot put' : 'دفع الجلة',
        'taekwondo': this.api.currentLanguage === 'en' ? 'Taekwondo' : 'التايكوندو'
      };
      return sportNameMap[sportId] || sportId;
    });
    return sportNames.join(', ') || '--';
  }

  // Get track category display
  getTrackCategoryDisplay(): string {
    if (!this.user || !this.user.trackCategory || !Array.isArray(this.user.trackCategory)) {
      return '--';
    }
    return this.user.trackCategory.join(', ') || '--';
  }

  // Get weight display
  getWeightDisplay(): string {
    if (!this.user || !this.user.weight) {
      return '--';
    }
    const weight = String(this.user.weight).trim();
    if (!weight || weight === '') {
      return '--';
    }
    // Add 'kg' if not already present
    return weight.includes('kg') ? weight : weight + ' kg';
  }

  onRowCalcMethodChange() {
    // Teach manager (coach)
    if (this.user?.role == 'technical_co') {
      this.perCalculatedMethod = "Game";
      this.fixedAmount = 75;
    }
    //Referee
    if (this.user?.role == 'referee') {
      this.perCalculatedMethod = "Game";
      this.fixedAmount = 100;
    }
    // Field Coordinator
    if (this.user?.role == 'field_co') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 200;
    }
    // field technical coordinator
    if (this.user?.role == 'field_tech_co') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 130;
    }
    // Worker
    if (this.user?.role == 'worker') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 75;
    }
    // Keeper
    if (this.user?.role == 'keeper') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 75;
    }
    // Reporting coordinator
    if (this.user?.role == 'sela_co') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 130;
    }
    // Media coordinator
    if (this.user?.role == 'sela_reg_tech_co') {
      this.perCalculatedMethod = "Game";
      this.fixedAmount = 350;
    }
    // Regional technical coordinate
    if (this.user?.role == 'sela_reg_co') {
      this.perCalculatedMethod = "Month";
      this.fixedAmount = 2500;
    }
    // regional coordinate
    if (this.user?.role == 'sela_reg_co') {
      this.perCalculatedMethod = "Month";
      this.fixedAmount = 2500;
    }
    //Regional technical coordinate
    if (this.user?.role == 'scouter') {
      this.perCalculatedMethod = "Month";
      this.fixedAmount = 2500;
    }
  }

  addDesc(template: any) { // open add desc. popup when there was not added any desc. before
    this.editDescField = true;
    this.api.showModal(template, '');
  }

  viewInfo(template: any, info: any) {
    this.text = info;
    this.api.showModal(template, '');
  }

  editProfile(playerId: any) {
    this.api.navigate('editProfile', playerId);
  }

  editDesc() {
    this.editDescField = true;
    this.form.controls['medicalSituationDesc'].patchValue(this.text);
  }

  saveDesc() {
    let obj: any = {};
    obj.medicalSituationDesc = this.form.controls['medicalSituationDesc'].value ? this.form.controls['medicalSituationDesc'].value : '';
    obj.isMedicalllyFit = this.form.controls['medicalSituationDesc'].value != '' ? true : false;
    // Use individualProfile update API for individual players
    const apiUrl = this.userRole === 'individual_player'
      ? this.api.apiUrl.individualProfile
      : this.api.apiUrl.update;
    this.api.putData(apiUrl, obj).subscribe((res: any) => {
      if (res.status === 200) {
        //this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);         
        this.getProfile();
        this.closeDesc();
      }
    },
      (error) => {

      });
  }

  cancelDesc() {
    this.editDescField = false;
  }

  closeDesc() {
    this.editDescField = false;
    this.api.hideModal();
  }

  viewInfo1(template: any, title: any, info: any) {
    this.title = title;
    this.text = info;
    this.api.showModal(template, '');
  }

  openModelcenter(template?: any, role?: any, id?: any, playerId?: any) {

    this.role = role
    if (id && role == 'editTeam') {
      this.role = 'edit';
      this.teamId = id
    }
    if (id && playerId && role == 'editPlayer') {
      this.role = 'editPlayer';
      this.playerId = playerId;
      this.teamId = id
    }
    if (id && role == 'editMember') {
      this.memberId = id
    }
    if (role == 'addMemeber') {
      this.memberId = null;

    }
    if (role == 'addNewPlayer') {
      this.teamId = id
      this.playerId = null
    }
    this.api.showModal(template, 'lg dialog-centered ', this.isBodyClickEnable);
    // jQuery('.fade').addClass('modalblock');
    jQuery('.fade').addClass('open-contractZoom modalblock');
    this.role == 'editPlayer' || this.role == 'addNewPlayer' ? jQuery('.modalblock').addClass('playerReg') : '';
    this.role == 'addMemeber' || this.role == 'editMember' ? jQuery('.modalblock').addClass('memberReg') : '';

  }
  openModelSide(template?: any) {
    if (template === this.personalInfo && this.userRole === 'individual_player') {
      this.individualPlayerPersonalEditMode = false;
      this.populateForm();
    }
    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class').addClass('open-contractZoom');
  }

  /**
   * Enable "Participation details" tab. Disabled for coach (team_manager) on taekwondo and athletics.
   */
  shouldEnableParticipationDetails(): boolean {
    const isCoach = this.userRole === 'team_manager';
    const isAthleticOrTaekwondo = this.sportType === 'athletic' || this.sportType === 'taekwondo';
    if (isCoach && isAthleticOrTaekwondo) return false;
    return false;
  }

  /** Athletics/Taekwondo only: show personal-information-individual-popup (not used for regular sports: football, handball, basketball, volleyball). Also requires role individual_player. */
  shouldShowPersonalInformationPopup(): boolean {
    const isAthleticOrTaekwondo = this.sportType === 'athletic' || this.sportType === 'taekwondo';
    const isIndividualPlayer = this.userRole !== 'individual_player';
    return isAthleticOrTaekwondo && isIndividualPlayer;
  }

  shouldShowAccountInformationPopup(): boolean {
    // Show app-individual-player-account-information-popup if sportType is "athletic" or "taekwondo" (for any role)
    return this.sportType === 'athletic' || this.sportType === 'taekwondo';
  }

  afterPersonalInfoSubmit(event: any): void {
    if (event) {
      this.getProfile();
      this.api.hideModal();
    }
  }

  afterAccountInfoSubmit(event: any): void {
    if (event) {
      this.getProfile();
      this.api.hideModal();
    }
  }

  openModelSideForAsset(template: any, data: any) {
    this.assetToUpdate = data;
    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class').addClass('open-contractZoom');
  }

  getTeams() {
    this.api.loaderOn(true);
    let obj: any = {};
    this.api.getData(this.api.apiUrl.teams, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.teamsList = res.data.data;
        this.totalTeam = res.data.total;
      }
    });
  }

  getMembers() {
    this.api.loaderOn(true);
    let obj: any = {};
    this.api.getData(this.api.apiUrl.users, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.membersList = res.data.data;
        this.totalMembers = res.data.total;

      }
    });
  }

  confirmToDelete(data: any, type: any, template: any) {
    this.dataForDelete = data;
    this.itemToDelete = type;
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  confirmYes() {
    if (this.itemToDelete == 'team') {
      this.deleteTeam(this.dataForDelete);
    }
    if (this.itemToDelete == 'player') {
      this.deletePlayer(this.dataForDelete);
    }
    if (this.itemToDelete == 'member') {
      this.deleteMember(this.dataForDelete);
    }
  }

  deleteTeam(teamId: any) {
    this.api.loaderOn(true);
    this.api.deleteData(this.api.apiUrl.team + `/${teamId}`,).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getTeams();
        this.api.hideModal();
      }
    });
  }

  deletePlayer(player) {
    this.api.deleteData(this.api.apiUrl.deleteTeamPlayer + `/${player._id}`).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getTeamPlayerList(player.teamId)
        this.api.hideModal();
      }
    });
  }

  deleteMember(memberId: any) {
    this.api.loaderOn(true);
    this.api.putData(this.api.apiUrl.user + `/${memberId}`, { 'isDeleted': true }).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getMembers();
        this.api.hideModal();
      }
    });
  }

  getResponse(event: any) {
    //this.api.hideModal(this.signContract);
    this.api.toastr.success(this.api.currentLanguage == 'en' ? 'Your account has been activated successfully' : 'تم تفعيل الحساب بنجاح ');
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  }

  afterAssetUpdate(event) {
    if (event) {
      this.getLeagueAssets()
    }
  }

  afterProfileUpdate(event) {
    if (event) {
      this.getProfile()
    }
  }
  getTeamPlayerList(teamId) {
    let obj: any = {};
    obj.teamId = teamId
    this.playerTeamId = teamId
    this.api.getData(this.api.apiUrl.teamsPlayers, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.playerList = res.data.data;
        this.totalPlayer = res.data.total;
        this.showingTeamtable = false
      }
    });
  }

  refreshPlayerListing(teamid) {
    this.getTeamPlayerList(teamid)
  }

  getPlayerId(user: any): string {
    // Return whichever ID has data, using all possible fields returned by individual/v1/profile
    // Priority order: saudiId, iqamaId, muqeemId, governmentId, nationalId, id
    if (user?.saudiId && user.saudiId.trim() !== '') {
      return user.saudiId;
    }
    if (user?.iqamaId && user.iqamaId.trim() !== '') {
      return user.iqamaId;
    }
    if (user?.muqeemId && user.muqeemId.trim() !== '') {
      return user.muqeemId;
    }
    if (user?.governmentId && user.governmentId.trim() !== '') {
      return user.governmentId;
    }
    // Fallback to nationalId or id if available
    if (user?.nationalId && user.nationalId.trim() !== '') {
      return user.nationalId;
    }
    if (user?.id && user.id.trim() !== '') {
      return user.id;
    }
    return '-';
  }

  /**
   * Get nationality code for form binding (mat-select value). API may return nationality array or iqamaNationality.
   */
  getNationalityCodeForForm(user: any): string {
    if (!user) return '';
    if (user.nationality && Array.isArray(user.nationality) && user.nationality.length > 0 && user.nationality[0]?.code) {
      return user.nationality[0].code;
    }
    if (typeof user.nationality === 'object' && user.nationality && !Array.isArray(user.nationality) && user.nationality.code) {
      return user.nationality.code;
    }
    if (user.iqamaNationality && Array.isArray(user.iqamaNationality) && user.iqamaNationality.length > 0 && user.iqamaNationality[0]?.code) {
      return user.iqamaNationality[0].code;
    }
    if (typeof user.iqamaNationality === 'object' && user.iqamaNationality && !Array.isArray(user.iqamaNationality) && user.iqamaNationality.code) {
      return user.iqamaNationality.code;
    }
    return '';
  }

  /**
   * Get nationality object for display (checks nationality field first, then iqamaNationality)
   */
  getNationalityObject(user: any): any {
    if (!user) return null;

    // Check nationality field first (for individual players)
    if (user.nationality) {
      if (Array.isArray(user.nationality) && user.nationality.length > 0) {
        return user.nationality[0];
      } else if (typeof user.nationality === 'object' && user.nationality.code) {
        return user.nationality;
      }
    }

    // Fallback to iqamaNationality
    if (user.iqamaNationality && Array.isArray(user.iqamaNationality) && user.iqamaNationality.length > 0) {
      return user.iqamaNationality[0];
    }

    return null;
  }

  /**
   * Get nationality name for display based on current language
   */
  getNationalityName(user: any): string {
    const nationalityObj = this.getNationalityObject(user);
    if (!nationalityObj) {
      return this.api.currentLanguage === 'en' ? 'Saudi Arabia' : 'المملكة العربية السعودية';
    }

    return this.api.currentLanguage === 'en'
      ? (nationalityObj.name || '')
      : (nationalityObj.name_ar || nationalityObj.nameAr || nationalityObj.name || '');
  }

  /**
   * Get nationality code for flag display
   */
  getNationalityCode(user: any): string {
    const nationalityObj = this.getNationalityObject(user);
    return nationalityObj?.code ? nationalityObj.code.toLowerCase() : 'sa';
  }

  /**
   * Check if user has nationality data
   */
  hasNationality(user: any): boolean {
    return this.getNationalityObject(user) !== null;
  }
  openModal() {
    this.isBodyClickEnable = true
    this.openModelcenter(this.teamAndPlayer, 'add');
  }
  openSportsTypeModel(sportsPopup) {
    this.api.showModal(sportsPopup, 'dialog-centered', true)
  }

  openDeleteTypeModel(sportsPopup) {
    this.api.showModal(sportsPopup, 'dialog-centered', true)
  }

  showGames(data) {
    this.router.navigate(['/participantedgames', data.leagueId]);

  }

  gotoLeague(data) {
    this.router.navigate(['/generalLeague', data.leagueId]);
  }

  getUserRoleGamesData = (): void => {
    let obj: any = {};
    this.api.getData(this.api.apiUrl.getUserRoleGames, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.loaderOn(false);
        this.myModel.allData = res.data.data;
        this.myModel.totalItems = res.data.count;
      }
    });
  }

  // Player Add Report Popup
  openCenterModal = (template: any, id?: any, data?: any): void => {
    this.getTeamDetail(template, id, data);
  }

  getTeamDetail(template, teamID, data) {
    const obj: any = {};
    obj['matchId'] = data.matchId;
    obj['teamId'] = teamID;
    this.api.getData(this.api.apiUrl.getPlayerListReport, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.matchId = data.matchId
        this.teamIdData = teamID
        this.playerReportData = res.data;
        this.api.showModal(template, 'dialog-centered modal-xl', true);
        jQuery('.modal.fade').addClass(
          'open-contractZoom locationfield viewDetailprofile'
        );
      }
    });
  }

  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
  }

  /**
   * Extract team name from either a string or an object with a name property
   */
  getTeamNameValue(teamData: any): string | null | undefined {
    if (!teamData) return null;
    if (typeof teamData === 'string') {
      return teamData;
    }
    return teamData?.name || null;
  }

  /**
 * Get team name direction based on whether team name starts with Arabic school name
 * If team name starts with Arabic characters, use RTL
 * Otherwise, use LTR
 */
  getTeamNameDirection(teamData: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamData) return 'auto';

    // teamData may be an object with a `name` property or a plain string
    let name: string | undefined;
    if (typeof teamData === 'string') {
      name = teamData;
    } else if (teamData && typeof teamData.name === 'string') {
      name = teamData.name;
    }

    // If there's no usable name, fall back to school's Arabic name if available
    if (!name || name.trim().length === 0) {
      const schoolAr = teamData?.userId?.schoolId?.ar;
      const hasArabicSchoolName = typeof schoolAr === 'string' && schoolAr.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    const trimmedName = name.trim();

    // Use Unicode property escapes to detect any Arabic script characters (covers all Arabic ranges)
    // Note: requires the `u` flag
    const containsArabic = /\p{Script=Arabic}/u.test(trimmedName);
    if (containsArabic) return 'rtl';

    // Determine the first letter/number (strong directional character)
    const firstStrong = trimmedName.match(/\p{L}|\p{N}/u)?.[0];
    if (firstStrong && /[A-Za-z0-9]/.test(firstStrong)) return 'ltr';

    // Final fallback: check school's Arabic name
    const schoolAr = teamData?.userId?.schoolId?.ar;
    const hasArabicSchoolName = typeof schoolAr === 'string' && schoolAr.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  /**
   * Get unique key for team name expansion (combines match index and team position)
   */
  getTeamExpansionKey(matchIndex: number, teamPosition: 'a' | 'b'): string {
    return `${matchIndex}_team_${teamPosition}`;
  }

  /**
   * Get team name display with truncation and expandable ellipsis
   */
  getTeamNameDisplay(matchIndex: number, teamPosition: 'a' | 'b', teamName: string | null | undefined, maxLength: number = 40): string {
    if (!teamName) return '--';

    const fullName = this.getFullTeamName(teamName);
    const expansionKey = this.getTeamExpansionKey(matchIndex, teamPosition);
    const isExpanded = this.expandedTeamNames.has(expansionKey);

    if (isExpanded || fullName.length <= maxLength) {
      return fullName;
    }

    const truncated = fullName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(0,0,0,0.5); cursor: pointer; text-decoration: underline; display: inline-block;">...</span>';
  }

  /**
   * Toggle team name expansion
   */
  toggleTeamNameExpansion(matchIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getTeamExpansionKey(matchIndex, teamPosition);

    if (this.expandedTeamNames.has(expansionKey)) {
      this.expandedTeamNames.delete(expansionKey);
    } else {
      this.expandedTeamNames.add(expansionKey);
    }
    this.changeDetection.detectChanges();
  }

  /**
   * Check if team name is expanded
   */
  isTeamNameExpanded(matchIndex: number, teamPosition: 'a' | 'b'): boolean {
    const expansionKey = this.getTeamExpansionKey(matchIndex, teamPosition);
    return this.expandedTeamNames.has(expansionKey);
  }

  // Profile image upload and remove methods
  imgAction(template: TemplateRef<any>): void {
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  uploadImg(file: any): void {
    return;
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
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe((res: any) => {
      if (res.status == 200) {
        this.thumbnailUrl = res.data.thumbnailUrl;
        this.originalUrl = res.data.originalUrl;

        let obj: any = {};
        obj.profileImage = { 'thumbnail': this.thumbnailUrl, 'original': this.originalUrl }
        // Use individualProfile update API for individual players only
        const apiUrl = this.userRole === 'individual_player'
          ? this.api.apiUrl.individualProfile
          : this.api.apiUrl.update;
        this.api.putData(apiUrl, { personalInformation: obj }).subscribe((resp) => {
          if (resp.status == 200) {
            this.user.profileImage.original = this.originalUrl;
            this.isThumbnailUrl = true;
            this.getProfile(); // Refresh profile data
          }
        });
      }
    },
      (error) => {
        this.api.loaderOn(false);
      });
  }

  removeImage(): void {
    let obj: any = {}
    this.thumbnailUrl = this.api.academyLogo;
    this.originalUrl = '';
    this.user.profileImage.original = this.originalUrl;
    this.isThumbnailUrl = false;
    obj.profileImage = { 'thumbnail': '', 'original': '' }
    // Use individualProfile update API for individual players only
    const apiUrl = this.userRole === 'individual_player'
      ? this.api.apiUrl.individualProfile
      : this.api.apiUrl.update;
    this.api.putData(apiUrl, { personalInformation: obj }).subscribe((resp) => {
      if (resp.status == 200) {
        this.user.profileImage.original = this.originalUrl;
        this.isThumbnailUrl = true;
        this.getProfile(); // Refresh profile data
      }
    });
    this.api.hideModal();
  }

}
