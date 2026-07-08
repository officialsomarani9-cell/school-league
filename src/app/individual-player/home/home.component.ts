import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { Subscription } from 'rxjs';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGrigPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatSelect } from '@angular/material/select';

declare var jQuery: any;

@Component({
  selector: 'app-individual-player-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class IndividualPlayerHomeComponent implements OnInit, OnDestroy {
  runningSportType: any;
  user: any;
  sportNameArray: any[] = [];
  sportType: string = 'athletic';
  leagueData: any;
  participatedTeams: any;
  leagueTypeData: any = null;
  leagueId: any = null;
  resultTableArray: any[] = [];
  teamMatchesOfLeague: any = { onGoing: [], upcoming: [] };
  ongoingMatches: any[] = [];
  upcomingMatches: any[] = [];
  apiMatches: any[] = []; // Matches from new API
  apiOngoingMatches: any[] = [];
  apiUpcomingMatches: any[] = [];
  apiCompletedMatches: any[] = [];
  // Round-based matches (getMatchesByRounds) for taekwondo section below rounds.
  roundApiMatches: any[] = [];
  roundApiOngoingMatches: any[] = [];
  roundApiUpcomingMatches: any[] = [];
  roundApiCompletedMatches: any[] = [];
  homeMatchPageSize: number = 3;
  roundOngoingPage: number = 1;
  roundUpcomingPage: number = 1;
  roundCompletedPage: number = 1;
  // Fallback (non-API) pagination for right sidebar match lists.
  fallbackOngoingPage: number = 1;
  fallbackUpcomingPage: number = 1;
  participantsDetail: any[] = []; // Participant players from getLeagueDetail API
  athleticHomeSelectedStage: 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE' | 'FINAL_QUALIFIERS_GROUPING_STAGE' =
    'FINAL_QUALIFIERS_GROUPING_STAGE';
  allGroups: any[] = [];
  selectedGroupIndex: number = 0;
  leaguesList: any[] = [];
  currentPage: number = 1;
  totalPages: number = 1;
  isLoading: boolean = false;
  calendarOptions: CalendarOptions = {
    displayEventTime: false,
    initialView: 'dayGridMonth',
    selectable: true,
    plugins: [dayGridPlugin, timeGrigPlugin, interactionPlugin],
    dayMaxEventRows: true,
    events: [],
    dateClick: (event) => {
      this.dateClick1(event);
    }
  };
  private subscriptions: Subscription[] = [];
  private lastHomeNavigationHandledAtMs: number = 0;
  private homeRefreshInProgress: boolean = false;
  private leagueDetailRetryTimer: any = null;
  private leagueDetailRetryCount: number = 0;
  authType: any;
  role_type: any;
  userRole: any;
  allDateOriinal: any;
  popupLeft = 0;
  popupTop = 0;
  popupVisible = false;
  calendarPopup: any;
  groupArrangementData: any;
  loggedInUser: any;
  showUpdatePersonalInfoPopup: boolean = false;
  showContractPopup: boolean = false;
  showPlayGroundDetailsPopup: boolean = false;
  showSportsContractsPopup: boolean = false;
  /** When contract is signed from popup, force a fresh leagueDetail refresh (athletic/taekwondo). */
  private pendingLeagueDetailRefreshAfterContract: boolean = false;
  eliteCount: number = 0; // Store elite count from API
  // Taekwondo home: rounds tabs from individualGetLeagueDetail.roundsDetail
  homeTaekwondoRounds: any[] = [];
  homeActiveRoundId: string | null = null;

  // Filter properties
  form: FormGroup;
  isFilterOpen: boolean = false;
  sporttypeArr: { _id: string; ar: string; en: string; }[] = [];
  sportList: any;
  authUser: any;
  fallbackFilterIconPath: string = 'assets/images/athletic/filter_blue.svg';
  @ViewChild('sportTypeSelect', { static: false }) sportTypeSelect!: MatSelect;

  // Gender and Education Level properties
  genderArray: any = [];
  genderListForDropdown: any = []; // For ng-multiselect dropdown
  genderNgModel: any[] = []; // For ng-multiselect model binding
  educationlevel: any = [];
  educationLevelListForDropdown: any = []; // For ng-multiselect dropdown
  educationLevelNgModel: any[] = []; // For ng-multiselect model binding
  bothGenderOrNot: any = false;
  genderDropdownSetting: any = {};
  educationlevelSetting: any = {};

  // Education Admin, Sub Education Admin, and Office properties
  educationAdmins: any = [];
  subEduArray: any = [];
  offices: any = [];
  eduAdminDropdownSettings: any = {};
  subEduAdmindropdownSettings: any = {};
  sportNameDropdownSettings: any = {};
  trackCategoryArray: any[] = [];
  trackCategoryDropdownSettings: any = {};
  runningSportEnable: any;
  // Track Category column should react only on "Apply Filter", not on live selection.
  appliedRunningSportEnable: boolean = false;
  private appliedRunningInitialized: boolean = false;
  // Taekwondo-only: weight and belt category filter (homepage)
  weightClassList: { id: string; en: string; ar: string }[] = [
    { id: '45', en: 'Under 45 kg', ar: 'أقل من 45 كجم' },
    { id: '45_48', en: '45-48 kg', ar: '45-48 كجم' },
    { id: '48_52', en: '48-52 kg', ar: '48-52 كجم' },
    { id: '52_57', en: '52-57 kg', ar: '52-57 كجم' },
    { id: '57_63', en: '57-63 kg', ar: '57-63 كجم' },
    { id: '63_70', en: '63-70 kg', ar: '63-70 كجم' },
    { id: '70_80', en: '70-80 kg', ar: '70-80 كجم' },
    { id: 'under_80', en: 'Under 80 kg', ar: 'أقل من 80 كجم' },
    { id: '80_90', en: '80-90 kg', ar: '80-90 كجم' },
    { id: 'under_90', en: 'Under 90 kg', ar: 'أقل من 90 كجم' },
    { id: 'over_90', en: 'Over 90 kg', ar: 'أكثر من 90 كجم' },
    { id: 'over_70', en: 'Over 70 kg', ar: 'أكثر من 70 كجم' }
  ];
  beltList: any[] = [];
  weightClassDropdownSettings: any = {};
  beltLevelDropdownSettings: any = {};
  /** Weight categories from individual/v1/filters (Taekwondo, when education level selected). */
  weightCategoryListFromApi: any[] = [];
  /** Belt colors from individual/v1/filters (Taekwondo, when education level selected). */
  beltColorsListFromApi: any[] = [];
  /** Prevent repeated leagueDetail refresh loops for taekwondo default weight. */
  private lastTaekwondoWeightAutoApplyKey: string | null = null;
  coachFilterData: {
    sportName?: string[];
    trackCategory?: string[];
    weightCategory?: string[];
    educationLevel?: { _id: string; name?: string; adminName?: string }[];
  } | null = null;
  officeDropdownSettings: any = {};
  showEduAdminFilter: boolean = true;
  showSubEduAdminFilter: boolean = true;
  showOfficeFilter: boolean = true;
  private savedFilters: any;
  // Performance optimization: Track form control readiness
  private formControlsReady = {
    gender: false,
    subEduAdmin: false,
    office: false,
    educationLevel: false
  };
  private checkFormControlsReady(): void {
    if (!Object.values(this.formControlsReady).every(ready => ready)) return;

    // Taekwondo: avoid calling getLeagueDetail before weight is auto-applied
    // (this is what causes multiple hits with different weightClass).
    if (String(this.sportType || '').toLowerCase() === 'taekwondo' && this.shouldShowWeightAndBeltFilter()) {
      const weightVal = this.form?.get('weightClass')?.value;
      const weightOk = Array.isArray(weightVal) ? weightVal.length > 0 : !!weightVal;
      if (!weightOk) return;
    }

    // Athletic: avoid calling getLeagueDetail before sportName (and trackCategory when running) is selected.
    if (String(this.sportType || '').toLowerCase() === 'athletic') {
      const sportVal = this.form?.get('sportName')?.value;
      const sportOk = Array.isArray(sportVal) ? sportVal.length > 0 : !!sportVal;
      if (!sportOk) return;

      if (this.isRunningSelected()) {
        const trackVal = this.form?.get('trackCategory')?.value;
        const trackOk = Array.isArray(trackVal) ? trackVal.length > 0 : !!trackVal;
        if (!trackOk) return;
      }
    }

    // All required controls are ready, trigger leagueDetail once.
    this.leagueDetail();
  }

  private leagueDetailRequestInFlight: boolean = false;
  private lastLeagueDetailRequestSignature: string | null = null;
  /** Small cooldown to ignore duplicate init-triggered requests. */
  private leagueDetailCooldownUntilMs: number = 0;

  // Debug helpers (enable by setting localStorage.debugHomeTaekwondo = "1")
  private debugHomeTaekwondoEnabled(): boolean {
    try {
      return String(localStorage.getItem('debugHomeTaekwondo') || '') === '1';
    } catch {
      return false;
    }
  }
  private debugOnceKeys = new Set<string>();
  private debugOnce(key: string, ...args: any[]): void {
    if (!this.debugHomeTaekwondoEnabled()) return;
    if (this.debugOnceKeys.has(key)) return;
    this.debugOnceKeys.add(key);
    // eslint-disable-next-line no-console
    console.log('[HOME][TKD-DEBUG]', key, ...args);
  }
  private debugLog(...args: any[]): void {
    if (!this.debugHomeTaekwondoEnabled()) return;
    // eslint-disable-next-line no-console
    console.log('[HOME][TKD-DEBUG]', ...args);
  }

  private getLeagueDetailRequestSignature(payload: any): string {
    if (!payload || typeof payload !== 'object') return '';
    const keys = Object.keys(payload).sort();
    return keys
      .filter((k) => payload[k] !== undefined)
      .map((k) => `${k}=${Array.isArray(payload[k]) ? JSON.stringify(payload[k]) : String(payload[k])}`)
      .join('|');
  }

  /**
   * Ensure taekwondo/athletic getLeagueDetail payload is "stable" and complete.
   * This prevents an extra call where `weightClass` (taekwondo) or `sportName`/`sportCategoryName` (athletic) is missing.
   */
  private isLeagueDetailPayloadReady(payload: any): boolean {
    const sportLc = String(this.sportType || '').toLowerCase();
    const roleLc = String(this.user?.role || this.userRole || '').toLowerCase();

    if (sportLc === 'taekwondo') {
      const eduOk =
        !!payload?.educationLevel || (roleLc === 'individual_player' && !!this.getTaekwondoIndividualPlayerCoachFilterEducationLevelId());
      const genderOk = !!payload?.gender;
      const weightOk = !!payload?.weightClass;
      if (!eduOk || !genderOk || !weightOk) return false;

      // If eduAdmin filter is required/visible, do not call without it.
      if (this.shouldShowEduAdminFilter && this.shouldShowEduAdminFilter() && !payload?.eduAdminId) return false;

      return true;
    }

    if (sportLc === 'athletic') {
      const eduOk = !!payload?.educationLevel;
      const sportNameOk = !!payload?.sportName;
      if (!eduOk || !sportNameOk) return false;
      const sportNameLc = String(payload?.sportName ?? '').toLowerCase().trim();
      if (sportNameLc === 'running') {
        return !!payload?.sportCategoryName;
      }
      // long jump / shot put: sportCategoryName must not be required.
      return true;
    }

    return true;
  }

  constructor(
    private storageService: StorageService,
    public api: AuthService,
    private datePipe: DatePipe,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.applySessionSportTypeFromUser(this.storageService.getUser());

    this.form = this.fb.group({
      eduAdminId: [""],
      subEduAdminId: [""],
      officeId: [""],
      genders: [[]], // Initialize as empty array for ng-multiselect multiple selection
      educationLevel: [""], // Use null for mat-select compatibility
      sportName: [""], // Sport Name filter for athletic
      trackCategory: [[]], // Track Category filter when running is selected; sent as sportCategoryName in API
      weightClass: [""], // Weight class filter for taekwondo only
      beltLevel: [""] // Belt level filter for taekwondo only
    });

    this.authType = JSON.parse(this.storageService.getItem("auth-user"));
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;

    // Initialize bothGenderOrNot from API
    const obj: any = {};
    this.api
      .getData(this.api.apiUrl.disableUserRole, obj)
      .subscribe((resp: any) => {
        const bothGender = resp.data.roles.filter((res: any) => {
          return res.role == this.authType.role;
        });
        // if (bothGender.length > 0) {
        //   this.bothGenderOrNot = bothGender[0].isRegEligibleKeys.isAllowedBothGender;
        // }
      });
  }

  ngOnInit(): void {
    localStorage.removeItem('sportName');
    this.user = this.storageService.getUser();
    this.applySessionSportTypeFromUser(this.user);
    this.loggedInUser = this.storageService.getUser();
    this.authUser = JSON.parse(this.storageService.getItem('auth-user') || '{}');
    this.sportList = this.api.sportsTypeList;

    // Set fallback icon path from localStorage type
    const typeFromStorage = this.storageService.getItem('type');
    if (typeFromStorage) {
      this.fallbackFilterIconPath = `assets/images/${typeFromStorage}/filter_blue.svg`;
    }

    // Update authUser with playerSportType from stored user if available
    if (this.user?.playerSportType && Array.isArray(this.user.playerSportType) && this.user.playerSportType.length > 0) {
      this.authUser = { ...this.authUser, sportType: this.user.playerSportType };
      this.storageService.setItem('auth-user', JSON.stringify(this.authUser));
    }

    // Initialize sport type filter array
    this.initializeSportTypeFilter();

    // Redirect team_manager users with specific sport types to regular team/player components
    if (this.user?.role === 'team_manager') {
      const regularSportTypes = ['football', 'handball', 'basketball', 'volleyball'];
      if (regularSportTypes.includes(this.sportType?.toLowerCase())) {
        // Redirect to internal home page
        this.router.navigate(['/home']);
        return;
      }
    }

    // Initialize dropdown settings
    this.initializeDropdownSettings();

    this.loadProfile();

    // Also trigger refresh immediately on init (NavigationEnd may have already fired
    // before this component subscribed, especially on browser back/forward).
    this.handleEnteredHome('init');

    // Non athletic/taekwondo can load league immediately; athletic/taekwondo wait for profile/filters.
    if (!this.isAthleticOrTaekwondo()) {
      this.leagueDetail();
    }

    // When navigating away and coming back (browser back / router reuse),
    // ensure Home refreshes league + matches + schedule APIs again.
    const navSub = this.router.events.subscribe((evt: any) => {
      if (!(evt instanceof NavigationEnd)) return;
      const url = String(evt.urlAfterRedirects || evt.url || '');
      if (!url.includes('/individual-player/home')) return;

      // Avoid double-trigger during the same navigation tick.
      const now = Date.now();
      if (now - this.lastHomeNavigationHandledAtMs < 500) return;
      this.lastHomeNavigationHandledAtMs = now;

      this.handleEnteredHome('nav');
    });
    this.subscriptions.push(navSub);
    this.sportNameDropdownSettings = {
      singleSelection: true,
      idField: "_id",
      textField: this.api.currentLanguage == "en" ? "en" : "ar",
      selectAllText:
        this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText:
        this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      searchPlaceholderText:
        this.api.currentLanguage == "en" ? "Search" : "البحث",
      itemsShowLimit: 3,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText:
        this.api.currentLanguage == "en"
          ? "No data available"
          : "لا توجد بيانات متاحة",
    };
    this.trackCategoryDropdownSettings = {
      singleSelection: true,
      idField: "_id",
      textField: this.api.currentLanguage == "en" ? "en" : "ar",
      enableCheckAll: false,
      itemsShowLimit: 1,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText:
        this.api.currentLanguage == "en" ? "No data available" : "لا توجد بيانات متاحة",
    };
    this.weightClassDropdownSettings = {
      singleSelection: true,
      idField: "id",
      textField: this.api.currentLanguage == "en" ? "en" : "ar",
      selectAllText: this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText: this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      itemsShowLimit: 2,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText:
        this.api.currentLanguage == "en" ? "No data available" : "لا توجد بيانات متاحة",
    };
    this.beltLevelDropdownSettings = {
      singleSelection: true,
      idField: "id",
      textField: this.api.currentLanguage == "en" ? "en" : "ar",
      selectAllText: this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText: this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      itemsShowLimit: 2,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText:
        this.api.currentLanguage == "en" ? "No data available" : "لا توجد بيانات متاحة",
    };

    this.loadCoachFilter();

    // Taekwondo: when education level or gender changes, load weight/belt from individual/v1/filters
    if (this.sportType === 'taekwondo') {
      const tryLoadWeightBelt = () => {
        const eduVal = this.form?.get('educationLevel')?.value;
        const eduId = Array.isArray(eduVal) && eduVal.length > 0
          ? (eduVal[0]?._id ?? eduVal[0])
          : (eduVal?._id ?? eduVal);
        const genderVal = this.form?.get('genders')?.value;
        const gender = Array.isArray(genderVal) && genderVal.length > 0
          ? (genderVal[0]?._id ?? genderVal[0])
          : (genderVal?._id ?? genderVal ?? this.user?.gender ?? 'boy');
        if (eduId && gender) {
          this.getIndividualFilters(eduId, gender);
        } else {
          this.weightCategoryListFromApi = [];
          this.beltColorsListFromApi = [];
        }
      };
      this.form?.get('educationLevel')?.valueChanges?.subscribe(() => tryLoadWeightBelt());
      this.form?.get('genders')?.valueChanges?.subscribe(() => tryLoadWeightBelt());
    }
  }

  /**
   * Initialize dropdown settings for gender and education level
   */
  initializeDropdownSettings(): void {
    this.genderDropdownSetting = {
      singleSelection: false,
      idField: "_id",
      textField: this.api.currentLanguage == "en" ? "en" : "ar",
      selectAllText:
        this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText:
        this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      itemsShowLimit: 2,
      allowSearchFilter: true,
    };

    this.educationlevelSetting = {
      singleSelection: true, // Allow multiple selections (U15 and U18)
      idField: "_id",
      // Use generic en/ar keys so athletic/taekwondo educationLevels
      // (which expose `en` / `ar` or `en_year` / `ar_year`) display correctly
      textField: this.api.currentLanguage == "en" ? "admin_en" : "admin_ar",
      selectAllText:
        this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText:
        this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      searchPlaceholderText:
        this.api.currentLanguage == "en" ? "Search" : "البحث",
      itemsShowLimit: 3,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText:
        this.api.currentLanguage == "en"
          ? "No data available"
          : "لا توجد بيانات متاحة",
    };

    // Education Admin dropdown settings
    this.eduAdminDropdownSettings = {
      singleSelection: true,
      idField: "_id",
      textField: "en",
      selectAllText:
        this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText:
        this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      itemsShowLimit: 2,
      allowSearchFilter: true,
    };

    // Sub Education Admin dropdown settings
    this.subEduAdmindropdownSettings = {
      singleSelection: true,
      idField: "_id",
      textField: "en",
      selectAllText:
        this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText:
        this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      itemsShowLimit: 2,
      allowSearchFilter: true,
    };

    // Office dropdown settings
    this.officeDropdownSettings = {
      singleSelection: true,
      idField: "_id",
      textField: this.api.currentLanguage == "en" ? "en" : "ar",
      selectAllText:
        this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText:
        this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      searchPlaceholderText:
        this.api.currentLanguage == "en" ? "Search" : "البحث",
      itemsShowLimit: 3,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText:
        this.api.currentLanguage == "en"
          ? "no data avaliable"
          : "لا توجد بيانات متاحة",
    };

    // Sport Name dropdown settings (for athletic only)

  }

  /**
   * Education level dropdown settings for homepage filter.
   * For taekwondo/athletic: remove "Select all" and only keep U15/U18 options (list is already filtered in getEducationLevel).
   */
  getEducationLevelSetting(): any {
    const st = String(this.sportType || '').toLowerCase();
    const isAthleticOrTaekwondo = st === 'athletic' || st === 'taekwondo';
    return {
      ...this.educationlevelSetting,
      enableCheckAll: !isAthleticOrTaekwondo, // false for taekwondo/athletic — no "Select all"
    };
  }

  /**
   * Update sport name dropdown settings based on current language
   */
  updateSportNameDropdownSettings(): void {

  }

  /** Load coach filter API and populate sportName, trackCategory, and filter educationLevel list by allowed ids */
  loadCoachFilter(): void {
    // Always send current sportType to getcoachfilter, e.g. /individual/v1/getcoachfilter?sportType=athletic|taekwondo
    const currentSportType = this.storageService.getItem('type') || this.sportType || 'athletic';
    const params: any = { sportType: currentSportType };

    this.api.getData(this.api.apiUrl.individualGetCoachFilter, params).subscribe({
      next: (res: any) => {
        if (res?.status === 200 && res?.data?.[0]) {
          const d = res.data[0];
          const eduLevelRaw = Array.isArray(d.educationLevel) ? d.educationLevel : [];
          this.coachFilterData = {
            sportName: Array.isArray(d.sportName) ? d.sportName : [],
            trackCategory: Array.isArray(d.trackCategory) ? d.trackCategory : [],
            weightCategory: Array.isArray(d.weightCategory) ? d.weightCategory : [],
            educationLevel: eduLevelRaw.map((e: any) => ({
              _id: e?._id || e?.id || String(e),
              name: e?.name,
              adminName: e?.adminName,
            })),
          };
          // Taekwondo + individual_player: educationLevel/weight from getcoachfilter (not lists API).
          if (this.isTaekwondoIndividualPlayer()) {
            this.syncTaekwondoIndividualPlayerAfterCoachFilter();
          }
          this.getSportNameArray();
          // Athletic default: select first sportName and (if Running) first trackCategory.
          this.applyDefaultAthleticSportAndTrackSelections();
          const runningFromForm = this.isRunningSelected();
          const runningFromProfile = Array.isArray(this.user?.sportName) && this.user.sportName.some((s: any) => String(s).toLowerCase() === 'running');
          if (runningFromForm || runningFromProfile) {
            this.updateTrackCategoryForSportName();
          }
          if (this.sportType === 'athletic' && this.rolesAthleticStaticSportAndTrack().includes(this.getCurrentRole())) {
            this.updateTrackCategoryForSportName();
          }
          // If education level list was already loaded, filter it to match getcoachfilter ids
          this.applyCoachFilterEducationLevelFilter();
          // Pre-select athletics filters from profile for individual_player (does not change API process)
          this.applyProfileToAthleticsFilterForm();
          // Re-apply defaults after profile mapping (only fills if still empty).
          this.applyDefaultAthleticSportAndTrackSelections();
        } else {
          // API returned data: [] or null — for team_manager/individual_player in Athletics/Taekwondo clear education level
          const dataEmpty = res?.data == null || (Array.isArray(res?.data) && res.data.length === 0);
          if (dataEmpty && this.shouldUseCoachFilterForEducationLevel() && !this.isTaekwondoIndividualPlayer()) {
            this.coachFilterData = {
              sportName: [],
              trackCategory: [],
              educationLevel: []
            };
            this.educationlevel = [];
            this.educationLevelListForDropdown = [];
            this.form?.get('educationLevel')?.patchValue(null, { emitEvent: false });
          }
          this.getSportNameArray();
          this.applyDefaultAthleticSportAndTrackSelections();
        }
      },
      error: () => {
        this.getSportNameArray();
        this.applyDefaultAthleticSportAndTrackSelections();
      }
    });
  }

  /** Athletic only: pick first sportName, and if Running pick first trackCategory (UI default selection). */
  private applyDefaultAthleticSportAndTrackSelections(): void {
    if (this.sportType !== 'athletic') return;

    // Default sportName.
    const sportCtrl = this.form?.get('sportName');
    const currentSport = sportCtrl?.value;
    const hasSportSelected = Array.isArray(currentSport) ? currentSport.length > 0 : !!currentSport;
    if (!hasSportSelected && Array.isArray(this.sportNameArray) && this.sportNameArray.length > 0) {
      sportCtrl?.patchValue([this.sportNameArray[0]], { emitEvent: false });
    }

    // Update running state + track categories list.
    const selectedSport = this.form?.get('sportName')?.value;
    const selectedArr = Array.isArray(selectedSport) ? selectedSport : [selectedSport].filter(Boolean);
    const selectedId = selectedArr.length > 0 ? String(selectedArr[0]?._id ?? selectedArr[0]?.id ?? selectedArr[0] ?? '').toLowerCase() : '';
    const isRunning = selectedId === 'running';
    this.runningSportEnable = isRunning;
    // Initialize applied state once so default (Running) shows Track Category on first load.
    if (!this.appliedRunningInitialized) {
      this.appliedRunningSportEnable = isRunning;
      this.appliedRunningInitialized = true;
    }

    if (isRunning) {
      this.updateTrackCategoryForSportName();
      const trackCtrl = this.form?.get('trackCategory');
      const currentTrack = trackCtrl?.value;
      const hasTrackSelected = Array.isArray(currentTrack) ? currentTrack.length > 0 : !!currentTrack;
      if (!hasTrackSelected && Array.isArray(this.trackCategoryArray) && this.trackCategoryArray.length > 0) {
        trackCtrl?.patchValue([this.trackCategoryArray[0]], { emitEvent: false });
      }
    } else {
      this.trackCategoryArray = [];
      this.form?.get('trackCategory')?.patchValue([], { emitEvent: false });
    }
  }

  /** Filter educationlevel and educationLevelListForDropdown to only ids present in getcoachfilter educationLevel */
  private applyCoachFilterEducationLevelFilter(): void {
    // individual_player + taekwondo uses getcoachfilter educationLevel directly.
    if (this.isTaekwondoIndividualPlayer()) {
      return;
    }
    // Only restrict education levels for team_manager in athletic/taekwondo, as per requirements.
    if (!this.shouldUseCoachFilterForEducationLevel()) {
      return;
    }
    if (!this.coachFilterData?.educationLevel?.length || !this.educationlevel?.length) {
      return;
    }
    const allowedIds = new Set(this.coachFilterData.educationLevel.map((e: any) => String(e._id || e.id || '')));
    this.educationlevel = this.educationlevel.filter((l: any) => l && allowedIds.has(String(l._id || l.id || '')));
    this.educationLevelListForDropdown = [...this.educationlevel];
    // If current form value is no longer in the filtered list, clear or pick first
    const ctrl = this.form?.get('educationLevel');
    if (ctrl?.value) {
      const arr = Array.isArray(ctrl.value) ? ctrl.value : [ctrl.value].filter(Boolean);
      const valid = arr.filter((v: any) => {
        const id = v && (v._id ?? v.id ?? v);
        return id && allowedIds.has(String(id));
      });
      if (valid.length === 0 && this.educationlevel.length > 0) {
        ctrl.patchValue([this.educationlevel[0]], { emitEvent: false });
      } else if (valid.length === 0) {
        ctrl.patchValue(null, { emitEvent: false });
      }
    }
  }

  /** Map API string to dropdown item { _id, en, ar } */
  private toSportNameItem(id: string): { _id: string; en: string; ar: string } {
    const labels: Record<string, { en: string; ar: string }> = {
      'running': { en: 'Running', ar: 'الجري' },
      'long jump': { en: 'Long Jump', ar: 'الوثب الطويل' },
      'shot put': { en: 'Shot Put', ar: 'دفع الجلة' },
      'taekwondo': { en: 'Taekwondo', ar: 'التايكوندو' }
    };
    const L = labels[id?.toLowerCase()];
    const fallback = (id || '').replace(/\b\w/g, c => c.toUpperCase());
    return { _id: id, en: L?.en ?? fallback, ar: L?.ar ?? fallback };
  }

  /** Map track category string to dropdown item { _id, en, ar } */
  private toTrackCategoryItem(id: string): { _id: string; en: string; ar: string } {
    const s = String(id || '').trim();
    return { _id: s, en: s + ' meter', ar: s + ' متر' };
  }

  /** Static athletics sport names for referee/coordinator roles (per images). */
  private getStaticAthleticSportNameList(): { _id: string; en: string; ar: string }[] {
    const ids = ['running', 'long jump', 'shot put'];
    return ids.map(s => this.toSportNameItem(s));
  }

  /** Static athletics track categories for referee/coordinator roles (per images). */
  private getStaticAthleticTrackCategoryList(): { _id: string; en: string; ar: string }[] {
    return ['60', '120', '600'].map(s => this.toTrackCategoryItem(s));
  }

  getSportNameArray(): void {
    if (this.sportType === 'athletic' && this.rolesAthleticStaticSportAndTrack().includes(this.getCurrentRole())) {
      this.sportNameArray = this.getStaticAthleticSportNameList();
      return;
    }
    if (this.coachFilterData?.sportName?.length) {
      this.sportNameArray = this.coachFilterData.sportName.map(s => this.toSportNameItem(s));
    } else if (
      (this.userRole === 'individual_player' || this.user?.role === 'individual_player') &&
      this.sportType === 'athletic' &&
      this.user?.sportName &&
      Array.isArray(this.user.sportName) &&
      this.user.sportName.length > 0
    ) {
      this.sportNameArray = this.user.sportName.map((s: string) => this.toSportNameItem(s));
    } else {
      this.sportNameArray = [];
    }
    // Athletics homepage: hide Taekwondo from Sport Name filter (API may return it; it belongs to Taekwondo context only)
    if (this.sportType === 'athletic' && this.sportNameArray?.length > 0) {
      this.sportNameArray = this.sportNameArray.filter(
        (item: any) => String(item?._id ?? item?.id ?? '').toLowerCase() !== 'taekwondo'
      );
      const currentSportName = this.form?.get('sportName')?.value;
      const isTaekwondoSelected = Array.isArray(currentSportName)
        ? currentSportName.some((s: any) => String(s?._id ?? s?.id ?? '').toLowerCase() === 'taekwondo')
        : String(currentSportName?._id ?? currentSportName?.id ?? '').toLowerCase() === 'taekwondo';
      if (isTaekwondoSelected) {
        this.form?.get('sportName')?.patchValue([], { emitEvent: false });
      }
    }
  }

  onSportNameChange(event: any): void {
    const currentSportName = this.form?.get('sportName')?.value;
    console.log('currentSportName>>>>>>>', currentSportName);
    this.runningSportType = currentSportName[0]._id;
    console.log('runningSportType', this.runningSportType)
    //  Store data in local storage
    if (currentSportName && currentSportName.length > 0) {
      localStorage.setItem('sportName', JSON.stringify(currentSportName));
    }
    else {
      localStorage.removeItem('sportName');
    }
    console.log('sportName from local storage>>>>>>>', localStorage.getItem('sportName'));
    const selectedSportId = Array.isArray(currentSportName) && currentSportName.length > 0
      ? String(currentSportName[0]?._id ?? '').toLowerCase()
      : '';
    const isRunning = selectedSportId === 'running';
    this.runningSportEnable = isRunning;
    if (isRunning) {
      this.updateTrackCategoryForSportName();
    } else {
      this.trackCategoryArray = [];
      this.form.controls['trackCategory'].patchValue([]);
    }
  }

  /**
   * Pre-select Sport Name and Track Category from profile for individual_player + athletic.
   * Does not change API params or existing process; only sets initial dropdown values when options exist.
   */
  private applyProfileToAthleticsFilterForm(): void {
    if (!this.user || this.sportType !== 'athletic') return;
    const isIndividual = this.userRole === 'individual_player' || this.user?.role === 'individual_player';
    if (!isIndividual) return;

    const profileSportNames = Array.isArray(this.user.sportName) ? this.user.sportName : [];
    const profileTrackCats = Array.isArray(this.user.trackCategory) ? this.user.trackCategory : [];

    if (profileSportNames.length > 0 && this.sportNameArray.length > 0) {
      const toId = (s: any) => String((s && (s._id ?? s.id ?? s)) ?? '').toLowerCase();
      const ids = new Set(profileSportNames.map((s: any) => toId(s)));
      const matched = this.sportNameArray.filter((item: any) => ids.has(toId(item)));
      if (matched.length > 0) {
        this.form.controls['sportName'].patchValue(matched, { emitEvent: false });
      }
    }

    if (profileTrackCats.length > 0 && this.trackCategoryArray.length > 0) {
      const toId = (s: any) => String((s && (s._id ?? s.id ?? s)) ?? '').toLowerCase();
      const ids = new Set(profileTrackCats.map((s: any) => toId(s)));
      const matched = this.trackCategoryArray.filter((item: any) => ids.has(toId(item)));
      if (matched.length > 0) {
        this.form.controls['trackCategory'].patchValue(matched, { emitEvent: false });
      }
    }
  }

  /** True for taekwondo sport + individual_player role. */
  private isTaekwondoIndividualPlayer(): boolean {
    return (
      String(this.sportType || '').toLowerCase() === 'taekwondo' &&
      this.api.isIndividualPlayerRole(this.user)
    );
  }

  /** Taekwondo individual_player: educationLevel _id from getcoachfilter response. */
  private getTaekwondoIndividualPlayerCoachFilterEducationLevelId(): string | undefined {
    if (!this.isTaekwondoIndividualPlayer()) return undefined;
    const first = this.coachFilterData?.educationLevel?.[0];
    if (!first) return undefined;
    const id = String(first._id ?? (first as any).id ?? '').trim();
    return id || undefined;
  }

  private coachFilterEducationLevelToFormItem(e: { _id: string; name?: string; adminName?: string }): any {
    const name = String(e?.name || '').trim();
    const adminName = String(e?.adminName || name).trim();
    return {
      _id: e._id,
      id: e._id,
      en: name,
      ar: adminName || name,
      admin_en: name,
      admin_ar: adminName || name,
    };
  }

  /** Taekwondo individual_player: patch educationLevel form from getcoachfilter. */
  private applyTaekwondoIndividualPlayerEducationLevelFromCoachFilter(): boolean {
    if (!this.isTaekwondoIndividualPlayer()) return false;
    const levels = this.coachFilterData?.educationLevel;
    if (!levels?.length) return false;
    const formItems = levels.map((e) => this.coachFilterEducationLevelToFormItem(e));
    this.educationlevel = formItems;
    this.educationLevelListForDropdown = [...formItems];
    this.form?.get('educationLevel')?.patchValue([formItems[0]], { emitEvent: false });
    return true;
  }

  /** Taekwondo individual_player: default weight from getcoachfilter weightCategory. */
  private applyTaekwondoIndividualPlayerWeightFromCoachFilter(): void {
    if (!this.isTaekwondoIndividualPlayer()) return;
    const weights = this.coachFilterData?.weightCategory;
    if (!weights?.length) return;
    const preferred = String(weights[0] ?? '').trim();
    if (!preferred) return;
    const ctrl = this.form?.get('weightClass');
    const current = ctrl?.value;
    if (Array.isArray(current) ? current.length > 0 : !!current) return;
    const list = Array.isArray(this.weightCategoryListFromApi) ? this.weightCategoryListFromApi : [];
    let match =
      list.find((w: any) => String(w?.id ?? '').trim() === preferred) ||
      list.find((w: any) => String(w?.en ?? '').trim() === preferred);
    if (!match) {
      match = { id: preferred, en: preferred, ar: preferred };
      this.weightCategoryListFromApi = [match, ...list];
    }
    ctrl?.patchValue([match], { emitEvent: false });
  }

  /**
   * Taekwondo individual_player: after getcoachfilter, load filters + league APIs using coach-filter educationLevel.
   */
  private syncTaekwondoIndividualPlayerAfterCoachFilter(): void {
    if (!this.isTaekwondoIndividualPlayer()) return;
    if (!this.applyTaekwondoIndividualPlayerEducationLevelFromCoachFilter()) return;

    this.applyTaekwondoIndividualPlayerWeightFromCoachFilter();

    const eduId = this.getTaekwondoIndividualPlayerCoachFilterEducationLevelId();
    const genderVal = this.form?.get('genders')?.value;
    const gender = Array.isArray(genderVal) && genderVal.length > 0
      ? (genderVal[0]?._id ?? genderVal[0])
      : (genderVal?._id ?? genderVal ?? this.user?.gender ?? 'boy');

    if (eduId && gender) {
      this.getIndividualFilters(eduId, gender);
      return;
    }
    this.leagueDetail();
  }

  /** Taekwondo (individual_player): preferred weight id from individual/v1/profile. */
  private getProfileTaekwondoWeightId(): string {
    try {
      const role = String(this.userRole || this.user?.role || '').toLowerCase();
      if (role !== 'individual_player') return '';
      const raw =
        (this.user as any)?.weightCategory ??
        (this.user as any)?.weightClass ??
        (this.user as any)?.weightCategroy ??
        (this.user as any)?.weight ??
        '';
      const v = Array.isArray(raw) ? raw[0] : raw;
      return String(v || '').trim();
    } catch {
      return '';
    }
  }

  /**
   * Check if dropdown settings are ready
   */
  isDropdownSettingsReady(settings: any): boolean {
    return settings && settings.idField;
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
    if (this.leagueDetailRetryTimer) {
      clearTimeout(this.leagueDetailRetryTimer);
      this.leagueDetailRetryTimer = null;
    }
  }

  private resetLeagueDetailGuardsForRefresh(): void {
    this.leagueDetailRequestInFlight = false;
    this.lastLeagueDetailRequestSignature = null;
    this.leagueDetailCooldownUntilMs = 0;
    this.leagueDetailRetryCount = 0;
    if (this.leagueDetailRetryTimer) {
      clearTimeout(this.leagueDetailRetryTimer);
      this.leagueDetailRetryTimer = null;
    }
  }

  /** Align component + storage sport with logged-in user (tab restore / same-URL reopen). */
  private applySessionSportTypeFromUser(user?: any): void {
    const sessionUser = user || this.storageService.getUser();
    if (!sessionUser?.accessToken) {
      this.sportType = (this.storageService.getItem('type') || 'football').toLowerCase();
    } else {
      this.api.syncSportTypeFromUser(sessionUser);
      this.sportType = this.api.getActiveSportType(sessionUser);
    }
    this.sportType = (this.sportType || 'football').toLowerCase();
    jQuery('body').attr('sport', this.sportType);
    this.fallbackFilterIconPath = `assets/images/${this.sportType}/filter_blue.svg`;
  }

  private handleEnteredHome(source: 'init' | 'nav'): void {
    if (this.homeRefreshInProgress) return;
    this.homeRefreshInProgress = true;
    try {
      this.resetLeagueDetailGuardsForRefresh();
      this.applySessionSportTypeFromUser(this.user || this.storageService.getUser());

      // If we already have a user, we can directly trigger leagueDetail();
      // otherwise loadProfile() will fetch user then call leagueDetail().
      if (this.user) {
        if (!this.isAthleticOrTaekwondo()) {
          this.leagueDetail();
        }
      } else {
        this.loadProfile();
      }
    } finally {
      // allow future refreshes (e.g. another back navigation)
      this.homeRefreshInProgress = false;
    }
  }

  private scheduleLeagueDetailRetry(): void {
    // Retry a few times while dropdowns/profile/filter state settle.
    if (this.leagueDetailRetryTimer) return;
    if (this.leagueDetailRetryCount >= 15) return; // ~6-7s worst case
    const delay = Math.min(400 + this.leagueDetailRetryCount * 250, 1200);
    this.leagueDetailRetryCount += 1;
    this.leagueDetailRetryTimer = setTimeout(() => {
      this.leagueDetailRetryTimer = null;
      this.leagueDetail();
    }, delay);
  }

  // Education Admin API calls (similar to internal home component)
  getEducationAdmin = (): void => {
    // Safety check: ensure user data is loaded
    if (!this.user) {
      return;
    }

    // For athletic and taekwondo, send profile _id as idNo (API expects idNo = profile _id in this case)
    const params: any = {};
    if (this.sportType === 'taekwondo' || this.sportType === 'athletic') {
      params.sportType = this.sportType;
      if (this.user._id) {
        params.idNo = this.user._id;
      }
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, params).subscribe((res: any) => {
      this.educationAdmins = res.data;
      if (this.user.educationAdminId?._id) {
        const matchedEduAdmin = this.educationAdmins.find(
          (item: any) => item._id === this.user.educationAdminId._id
        );
        const eduAdminToUse = matchedEduAdmin || (Array.isArray(this.educationAdmins) ? this.educationAdmins[0] : null);
        if (eduAdminToUse) {
          this.form.controls["eduAdminId"].patchValue([eduAdminToUse]);
          this.onEducationAdmin(eduAdminToUse, "");
        }
        // Only patch gender if it's not already set (to avoid overriding initGender)
        if (!this.form.controls["genders"]?.value?.length) {
          // Prefer saved gender if available; otherwise fall back to user's gender
          if (this.savedFilters?.gender) {
            const savedGenderVal = this.savedFilters.gender === 'boy' ? 'boy' : 'girl';
            const matchedSavedGender = this.genderArray.find(
              (item: any) => item._id === savedGenderVal
            );
            if (matchedSavedGender) {
              this.form.controls["genders"].patchValue([matchedSavedGender], { emitEvent: false });
              this.getEducationLevel(savedGenderVal);
            }
          } else if (this.user?.gender) {
            const matchedGender = this.genderArray.find(
              (item: any) =>
                item._id === (this.user.gender == "boy" ? "boy" : "girl")
            );
            if (matchedGender) {
              this.form.controls["genders"].patchValue([matchedGender], { emitEvent: false });
              this.getEducationLevel(this.user.gender);
            }
          }
        }

        // Mark gender as ready if not already marked
        if (!this.formControlsReady.gender) {
          this.formControlsReady.gender = true;
          this.checkFormControlsReady();
        }
      } else if ((this.sportType === 'taekwondo' || this.sportType === 'athletic') && this.shouldShowEducationLevelFilter()) {
        // Taekwondo/Athletics FTC and other roles with education level filter but no educationAdminId: load education level list (U15/U18)
        const genderForEdu = this.user?.gender || 'boy';
        this.getEducationLevel(genderForEdu);
      }
    });
  };

  onEducationAdmin = (event: any, type): void => {
    if (!this.user) {
      return;
    }

    const eduAdminId = event?._id || event;
    if (!eduAdminId) {
      return;
    }
    const getData: any = {};
    getData["eduAdminId"] = eduAdminId;
    getData["sportType"] = this.sportType;
    this.api
      .getData(this.api.apiUrl.getEduAdmin, getData)
      .subscribe((res: any) => {
        if (res.status === 200 && res.data) {
          this.subEduArray = res.data;
          if (this.user.subEducationAdminId?._id) {
            const subEduAdminId = typeof this.user.subEducationAdminId === 'string'
              ? this.user.subEducationAdminId
              : this.user.subEducationAdminId._id;
            const matchedSubEduAdmin = this.subEduArray.find(
              (item: any) => item._id === subEduAdminId
            );
            if (matchedSubEduAdmin) {
              this.form.controls["subEduAdminId"].patchValue([matchedSubEduAdmin]);
              if (this.sportType === 'athletic' || this.sportType === 'taekwondo') {
                this.onSubEducationAdmin(matchedSubEduAdmin, "");
              }
            }
          } else if (this.subEduArray.length > 0) {
            this.form.controls["subEduAdminId"].patchValue([this.subEduArray[0]]);
            if (this.sportType === 'athletic' || this.sportType === 'taekwondo') {
              this.onSubEducationAdmin(this.subEduArray[0], "");
            }
          }
        }
      });
  };

  onSubEducationAdmin = (event: any, type): void => {
    if (!this.user) {
      return;
    }

    const subEduAdmin = event._id || event;
    const getData: any = {};
    getData["subEduAdminId"] = subEduAdmin;
    this.api
      .getData(this.api.apiUrl.getEduAdmin, getData)
      .subscribe((res: any) => {
        this.offices = res.data || [];
        if (this.user.officeId?._id) {
          const matchedOffice = this.offices.find(
            (item: any) => item._id === this.user.officeId._id
          );
          if (matchedOffice) {
            this.form.controls["officeId"].patchValue([matchedOffice]);
          }
        } else if (this.offices.length > 0) {
          this.form.controls["officeId"].patchValue([this.offices[0]]);
        }
      });
  };

  // Get dropdown lists (school/v1/lists)
  getDropDownListData = (): void => {
    if (!this.user) {
      return;
    }

    // Call school/v1/lists?isHomeFilter=true&role=...&gender=...&sportType=...
    // Ensure sportType is from storage
    const storageSportType = this.storageService.getItem('type') || this.sportType || 'football';
    this.sportType = storageSportType;
    let obj: any = {};
    //obj.isHomeFilter = true;
    obj.role = this.user.role || this.userRole;
    obj.gender = this.user.gender == 'boy' ? 'boys' : this.user.gender == 'girl' ? 'girls' : '';
    obj.sportType = this.sportType;

    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((res: any) => {
      if (res.status === 200) {
        // Dropdown lists loaded (playerPositions, medicalConditions, clubPlayers, educationLevels)
        // Can be used if needed for individual player context
      }
    });
  };

  /**
   * Determine which profile API to use based on role and sport type
   * - individual_player role: always use individual/v1/profile
   * - Other roles with athletic/taekwondo: use school/v1/profile
   * - Regular sports (football/volleyball/handball/basketball): use school/v1/profile
   */
  private normalizeSportForContractMatch(value: any): string {
    return String(value ?? '').trim().toLowerCase();
  }

  /** True when profile contract row still needs signing (API may send false/null/undefined). */
  private contractNeedsSigning(contract: any): boolean {
    return !!contract && contract.isAssignedContract !== true;
  }

  private findContractRowForSport(contractStatus: any[], sportLc: string): any | undefined {
    if (!Array.isArray(contractStatus) || contractStatus.length === 0 || !sportLc) {
      return undefined;
    }
    return contractStatus.find(
      (c: any) => c && this.normalizeSportForContractMatch(c.sportType) === sportLc
    );
  }

  /**
   * Prefer a pending row for the current sport (case-insensitive match).
   * If the current sport is already signed but another row is pending (e.g. taekwondo signed, athletic not), return that row so we can prompt for the outstanding contract.
   */
  private pickPendingContractSportForPopup(contractStatus: any[], currentSportLc: string): string | null {
    if (!Array.isArray(contractStatus) || contractStatus.length === 0) {
      return null;
    }
    const cur = currentSportLc || '';
    const forCur = cur ? this.findContractRowForSport(contractStatus, cur) : undefined;
    if (forCur && this.contractNeedsSigning(forCur)) {
      return String(forCur.sportType);
    }
    const anyPending = contractStatus.find((c: any) => this.contractNeedsSigning(c));
    return anyPending?.sportType != null ? String(anyPending.sportType) : null;
  }

  loadProfile(): void {
    const obj: any = {};

    const apiUrl = this.api.getProfileApiUrl(this.user);

    const sub = this.api.getData(apiUrl, obj).subscribe((res: any) => {
      if (res.status === 200) {
        // Preserve authentication token and other critical auth fields when updating user data
        // This is critical for individual players (athletic/taekwondo) to ensure token is not lost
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

        // Get playerSportType from profile API (for individual_player role)
        // Use playerSportType if available, otherwise fallback to sportType
        const userSportTypes = this.user?.playerSportType || this.user?.sportType;

        // Update authUser with user's sportType (use playerSportType for individual_player)
        if (this.user && userSportTypes && Array.isArray(userSportTypes)) {
          this.authUser = { ...this.authUser, sportType: userSportTypes };
          // Also update user object to have sportType for consistency
          if (!this.user.sportType) {
            this.user.sportType = userSportTypes;
          }
          this.storageService.setItem('auth-user', JSON.stringify(this.authUser));
        }

        // Re-initialize sport type filter array after profile is loaded
        this.initializeSportTypeFilter();

        if (this.api.isIndividualPlayerRole(this.user)) {
          this.api.syncSportTypeFromUser(this.user);
          this.sportType = this.api.getActiveSportType(this.user);
        } else {
          const storageSportType = this.storageService.getItem('type');
          if (this.user && userSportTypes && Array.isArray(userSportTypes)) {
            if (storageSportType) {
              this.sportType = storageSportType;
            } else if (userSportTypes.includes('athletic')) {
              this.sportType = 'athletic';
              this.storageService.setItem('type', 'athletic');
            } else if (userSportTypes.includes('taekwondo')) {
              this.sportType = 'taekwondo';
              this.storageService.setItem('type', 'taekwondo');
            } else if (userSportTypes.length > 0) {
              this.sportType = userSportTypes[0];
              this.storageService.setItem('type', userSportTypes[0]);
            }
          } else if (storageSportType) {
            this.sportType = storageSportType;
          }
        }

        this.applySessionSportTypeFromUser(this.user);

        // Athletic: pick default stage from leagueScopeSettings (so UI doesn't show disabled stage as selected)
        this.initializeAthleticHomeStageFromScope();

        // Personal-info / contract / play-ground popups — do NOT require operationRquirement (API may omit it).
        // Contract: compare sportType case-insensitively; handle multi-sport (e.g. taekwondo signed, athletic pending).
        this.showUpdatePersonalInfoPopup = false;
        this.showContractPopup = false;
        this.showPlayGroundDetailsPopup = false;

        const opReq = res?.data?.operationRquirement;
        const operationRequirementRow =
          Array.isArray(opReq) && opReq.length > 0 ? opReq[0] : null;
        const allowToUpdateProfileAtHome = operationRequirementRow?.allowToUpdateProfileAtHome === true;

        const currentSportTypeLc =
          this.normalizeSportForContractMatch(
            this.sportType || this.storageService.getItem('type') || ''
          );

        const contractStatuses: any[] =
          Array.isArray(res?.data?.contractStatus) ? res.data.contractStatus : [];

        // Contract popup: evaluate ONLY the currently selected sportType (do not auto-switch sport).
        if (contractStatuses.length > 0) {
          const contractForCurrentSport = this.findContractRowForSport(contractStatuses, currentSportTypeLc);
          const needsSigning = this.contractNeedsSigning(contractForCurrentSport);

          if (needsSigning) {
            this.showContractPopup = true;
            this.showUpdatePersonalInfoPopup = false;
            this.showPlayGroundDetailsPopup = false;
          } else if (allowToUpdateProfileAtHome) {
            this.showUpdatePersonalInfoPopup = true;
            this.showContractPopup = false;
            this.showPlayGroundDetailsPopup = false;
          } else {
            const isCurrentAssigned = contractForCurrentSport && contractForCurrentSport.isAssignedContract === true;
            if (isCurrentAssigned) {
              const allowedRoles = ['play_ground_co', 'technical_co', 'sela_co'];
              const isAllowedRole = allowedRoles.includes(res?.data?.role);

              if (isAllowedRole && Array.isArray(res?.data?.sportTypeField) && res.data.sportTypeField.length > 0) {
                const sportTypeFieldEntry = res.data.sportTypeField.find((field: any) =>
                  field &&
                  this.normalizeSportForContractMatch(field.type) === currentSportTypeLc
                );

                if (sportTypeFieldEntry && sportTypeFieldEntry.isFieldUpdated === false) {
                  this.showPlayGroundDetailsPopup = true;
                  this.showContractPopup = false;
                  this.showUpdatePersonalInfoPopup = false;
                } else {
                  this.showPlayGroundDetailsPopup = false;
                }
              } else {
                this.showPlayGroundDetailsPopup = false;
              }
            } else {
              this.showPlayGroundDetailsPopup = false;
            }
          }
        } else if (allowToUpdateProfileAtHome) {
          // No contract info returned: fall back to operation requirement.
          this.showUpdatePersonalInfoPopup = true;
          this.showContractPopup = false;
          this.showPlayGroundDetailsPopup = false;
        }

        // After profile is loaded, initialize gender and education level
        this.initGender();

        // After profile is loaded, call education admin and dropdown list APIs
        this.getEducationAdmin();
        this.getDropDownListData();

        // For individual_player + athletics: use profile sportName/trackCategory for filter dropdowns and pre-select
        if ((this.userRole === 'individual_player' || this.user?.role === 'individual_player') && this.sportType === 'athletic') {
          this.getSportNameArray();
          const hasRunning = Array.isArray(this.user.sportName) && this.user.sportName.some((s: any) => String(s).toLowerCase() === 'running');
          if (hasRunning) {
            this.updateTrackCategoryForSportName();
          }
          this.applyProfileToAthleticsFilterForm();
        }

        // Initial load:
        // - Athletic/Taekwondo already trigger leagueDetail from getEducationLevel() after filters are prepared.
        // - Other sports keep direct load here.
        if (!this.isAthleticOrTaekwondo()) {
          this.leagueDetail();
        } else if (this.pendingLeagueDetailRefreshAfterContract) {
          // Contract just got signed; ensure leagueDetail is hit once immediately for current sport.
          this.pendingLeagueDetailRefreshAfterContract = false;
          this.resetLeagueDetailGuardsForRefresh();
          // leagueDetail() will auto-retry if payload isn't ready yet.
          setTimeout(() => this.leagueDetail(), 0);
        }
      }
    });

    this.subscriptions.push(sub);
  }

  /** Expose leagueScopeSettings stage flag to template. */
  isStageEnabledForHomeUI(leagueName: 'GENERAL' | 'ELITE' | 'REGIONAL', stageKey: string): boolean {
    return this.isStageEnabledInLeagueScope(leagueName, stageKey);
  }

  /** Athletic home: choose a sensible default stage based on leagueScopeSettings. */
  private initializeAthleticHomeStageFromScope(): void {
    if (!this.isAthleticSport()) return;

    // Prefer the first enabled stage for GENERAL (home shows this strip when not in ELITE tab).
    const preliminaryEnabled = this.isStageEnabledInLeagueScope('GENERAL', 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE');
    const finalEnabled = this.isStageEnabledInLeagueScope('GENERAL', 'FINAL_QUALIFIERS_GROUPING_STAGE');

    if (preliminaryEnabled) {
      this.athleticHomeSelectedStage = 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
    } else if (finalEnabled) {
      this.athleticHomeSelectedStage = 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }
  }


  loadLeagueData(): void {
    // This method is kept for backward compatibility
    // leagueDetail() is now called from loadProfile() after user data is loaded
  }


  hasValidDates(): boolean {
    if (!this.leagueData) return false;
    return !!(this.getStartDate() || this.getEndDate());
  }

  getStartDate(): Date | null {
    if (!this.leagueData) return null;

    try {
      // Try to get from converted Date object
      if (this.leagueData.startDate instanceof Date && !isNaN(this.leagueData.startDate.getTime())) {
        return this.leagueData.startDate;
      }

      // Try to convert from timestamp
      if (this.leagueData.startDateTimeMilli) {
        const date = new Date(this.leagueData.startDateTimeMilli);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }

      // Try to convert from string
      if (this.leagueData.startDate && typeof this.leagueData.startDate === 'string') {
        const date = new Date(this.leagueData.startDate);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    } catch (error) {
      console.warn('Error getting start date:', error);
    }

    return null;
  }

  getEndDate(): Date | null {
    if (!this.leagueData) return null;

    try {
      // Try to get from converted Date object
      if (this.leagueData.endDate instanceof Date && !isNaN(this.leagueData.endDate.getTime())) {
        return this.leagueData.endDate;
      }

      // Try to convert from timestamp
      if (this.leagueData.endDateTimeMilli) {
        const date = new Date(this.leagueData.endDateTimeMilli);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }

      // Try to convert from string
      if (this.leagueData.endDate && typeof this.leagueData.endDate === 'string') {
        const date = new Date(this.leagueData.endDate);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    } catch (error) {
      console.warn('Error getting end date:', error);
    }

    return null;
  }

  leagueDetail(): void {
    if (!this.user) {
      return;
    }

    // Prevent multiple getLeagueDetail hits triggered by async filter initialization.
    if (Date.now() < this.leagueDetailCooldownUntilMs) {
      return;
    }
    if (this.leagueDetailRequestInFlight) {
      return;
    }

    // Clear previous league UI while loading, so sportType switches don't show stale data.
    this.resetHomeLeagueStateForNewRequest();

    this.isLoading = true;
    let loggedInUser = this.storageService.getUser();
    let obj: any = {};
    this.api.loaderOn(true);
    // Ensure sportType is from storage and send it in API call
    const storageSportType = this.storageService.getItem('type') || this.sportType || 'athletic';
    this.sportType = storageSportType; // Update component property
    obj.sportType = this.sportType;

    // Add educationLevel if available — only send when we have a valid string id
    if (this.useNgMultiForEducation()) {
      // For ng-multiselect: form control contains array of objects
      if (this.form.value.educationLevel && Array.isArray(this.form.value.educationLevel) && this.form.value.educationLevel.length > 0) {
        // Use the first selected education level ID
        const eduLevel = this.form.value.educationLevel[0];
        if (eduLevel && eduLevel._id) {
          obj.educationLevel = eduLevel._id;
        }
      }
    } else {
      // For mat-select: form control may contain ID (string) or full object — only send string id
      const raw = this.form.value.educationLevel;
      if (typeof raw === 'string' && raw) {
        obj.educationLevel = raw;
      } else if (raw && typeof raw === 'object' && raw._id) {
        obj.educationLevel = raw._id;
      }
    }

    // Fallback to user's education level if form doesn't have value (not athletic/taekwondo — profile id may be for another sport)
    if (
      !obj.educationLevel &&
      !this.isAthleticOrTaekwondo() &&
      this.api.allowedRolesForEduLevels.includes(this.user?.role) &&
      this.user?.educationLevel &&
      this.user.educationLevel.length > 0
    ) {
      const userEduLevel = this.user.educationLevel[0];
      if (typeof userEduLevel === 'string') {
        obj.educationLevel = userEduLevel;
      } else if (userEduLevel && userEduLevel._id) {
        obj.educationLevel = userEduLevel._id;
      }
    }

    // Do not send educationLevel when we don't have a valid id (avoid [object Object])
    if (obj.educationLevel != null && (typeof obj.educationLevel !== 'string' || !obj.educationLevel.trim())) {
      delete obj.educationLevel;
    }

    // Add sportName if available (for athletic only)
    if (this.sportType === 'athletic' && this.form.value.sportName) {
      // For ng-multiselect: form control contains array of objects (even with singleSelection)
      if (Array.isArray(this.form.value.sportName) && this.form.value.sportName.length > 0) {
        const sportName = this.form.value.sportName[0];
        if (sportName && sportName._id) {
          obj.sportName = sportName._id;
        }
      } else if (typeof this.form.value.sportName === 'string' && this.form.value.sportName) {
        // Handle string format (fallback)
        obj.sportName = this.form.value.sportName;
      }
    }

    // Add sportCategoryName (Track Category) — ATHLETIC ONLY
    // Requirement: if sportName is long jump / shot put, do not send sportCategoryName.
    if (String(this.sportType || '').toLowerCase() === 'athletic') {
      const selectedSportLc = String(obj.sportName || '').toLowerCase().trim();
      const shouldSendSportCategoryName =
        selectedSportLc !== 'long jump' && selectedSportLc !== 'shot put';
      const trackCat = this.form.value.trackCategory;
      if (shouldSendSportCategoryName && trackCat && Array.isArray(trackCat) && trackCat.length > 0) {
        const first = trackCat[0];
        const id = first && (first.id ?? first._id ?? first);
        if (id) {
          obj.sportCategoryName = id;
        }
      }
    }

    // Athletics + (coach/individual player): when filters not selected,
    // default sportName and sportCategoryName from getcoachfilter response (index 0)
    if (this.sportType === 'athletic') {
      const role = this.getCurrentRole();
      const isCoachOrIndividual =
        role === 'team_manager' || role === 'coach' || role === 'individual_player';

      const coachData = this.coachFilterData;
      if (isCoachOrIndividual && coachData) {
        const coachSportNames = coachData && Array.isArray(coachData.sportName)
          ? coachData.sportName
          : [];
        const hasCoachSportNames = coachSportNames.length > 0;
        const coachFirstSport = hasCoachSportNames
          ? String(coachSportNames[0] || '').toLowerCase()
          : '';

        // sportName: use first value from getcoachfilter when form filter is empty
        if (!obj.sportName && hasCoachSportNames) {
          obj.sportName = coachSportNames[0];
        }

        // sportCategoryName: ONLY send when zero-index sportName is 'running'
        // and filter has not explicitly selected a track category.
        if (
          !obj.sportCategoryName &&
          coachFirstSport === 'running' &&
          Array.isArray(coachData.trackCategory) &&
          coachData.trackCategory.length > 0
        ) {
          obj.sportCategoryName = coachData.trackCategory[0];
        }

        // educationLevel: also send when available from getcoachfilter and not already set
        if (
          !obj.educationLevel &&
          Array.isArray(coachData.educationLevel) &&
          coachData.educationLevel.length > 0
        ) {
          const firstEdu: any = coachData.educationLevel[0];
          const eduId = firstEdu && (firstEdu._id ?? firstEdu);
          if (eduId) {
            obj.educationLevel = String(eduId);
          }
        }
      }
    }

    // Athletic safeguard: never send sportCategoryName for field events.
    if (String(this.sportType || '').toLowerCase() === 'athletic') {
      const selectedSportLc = String(obj.sportName || '').toLowerCase().trim();
      if (selectedSportLc === 'long jump' || selectedSportLc === 'shot put') {
        delete obj.sportCategoryName;
      }
    }

    // getLeagueDetail payload should not include leagueType/subLeagueType.

    // Taekwondo individual_player: educationLevel must be from getcoachfilter (not lists/profile).
    if (this.isTaekwondoIndividualPlayer()) {
      const coachEduId = this.getTaekwondoIndividualPlayerCoachFilterEducationLevelId();
      if (coachEduId) {
        obj.educationLevel = coachEduId;
      } else {
        delete obj.educationLevel;
      }
    }

    this.applyAthleticTaekwondoEducationLevelClamp(obj);

    // Add weight class and belt level only for taekwondo when filter is shown (does not affect regular process)
    if (this.sportType === 'taekwondo' && this.shouldShowWeightAndBeltFilter()) {
      const weightVal = this.form.value.weightClass;
      if (weightVal && (Array.isArray(weightVal) ? weightVal.length > 0 : true)) {
        const w = Array.isArray(weightVal) ? weightVal[0] : weightVal;
        const weightId = w && (w.id ?? w._id ?? w);
        if (weightId) {
          obj.weightClass = weightId;
        }
      }
      // individual_player: prefer weight from individual/v1/profile if filter is empty.
      if (!obj.weightClass) {
        const profileWeight = this.getProfileTaekwondoWeightId();
        if (profileWeight) {
          obj.weightClass = profileWeight;
        }
      }
      // Taekwondo default: if not selected yet, send first available weight category.
      if (!obj.weightClass && Array.isArray(this.weightCategoryListFromApi) && this.weightCategoryListFromApi.length > 0) {
        const first = this.weightCategoryListFromApi[0];
        const firstId = first && (first.id ?? first._id ?? first);
        if (firstId) {
          obj.weightClass = firstId;
        }
      }
      // Taekwondo individual_player: fallback weight from getcoachfilter weightCategory.
      if (!obj.weightClass && this.isTaekwondoIndividualPlayer() && this.coachFilterData?.weightCategory?.length) {
        const coachWeight = String(this.coachFilterData.weightCategory[0] ?? '').trim();
        if (coachWeight) {
          obj.weightClass = coachWeight;
        }
      }
      const beltVal = this.form.value.beltLevel;
      if (beltVal && (Array.isArray(beltVal) ? beltVal.length > 0 : true)) {
        const b = Array.isArray(beltVal) ? beltVal[0] : beltVal;
        const beltId = b && (b.id ?? b._id ?? b);
        if (beltId) {
          obj.beltLevel = beltId;
        }
      }
    }

    // Add gender from form if available, otherwise from user
    if (this.useNgMultiForGender()) {
      // For ng-multiselect: form control contains array of objects
      if (this.form.value.genders && Array.isArray(this.form.value.genders) && this.form.value.genders.length > 0) {
        // If both genders are selected, send both or handle accordingly
        // For now, use the first selected gender (API might need adjustment to handle both)
        obj.gender = this.form.value.genders[0]._id == "boy" ? "boy" : "girl";
        // If both are selected, you might want to send both or handle it differently based on API requirements
        if (this.form.value.genders.length === 2) {
          // Both selected - API might need special handling or we send both
          // For now, keeping single gender logic, but you can modify based on API requirements
        }
      } else {
        obj.gender = this.user?.gender || "boy";
      }
    } else {
      // For mat-select: form control contains ID (string) or array of IDs
      if (this.form.value.genders) {
        if (Array.isArray(this.form.value.genders) && this.form.value.genders.length > 0) {
          obj.gender = this.form.value.genders[0] == "boy" ? "boy" : "girl";
        } else {
          obj.gender = this.form.value.genders == "boy" ? "boy" : "girl";
        }
      } else {
        obj.gender = this.user?.gender || "boy";
      }
    }

    // Conditionally add eduAdminId when filter is shown
    if (this.showEduAdminFilter) {
      const eduVal = this.form.value.eduAdminId?.[0]?._id ?? this.user?.educationAdminId;
      const eduId = typeof eduVal === 'string' ? eduVal : (eduVal?._id ?? eduVal);
      if (eduId != null) obj.eduAdminId = eduId;
    }

    // Hard guard: taekwondo home must include weightClass (from profile or dropdown).
    // Without this, the API call will be made once with no `weightClass`,
    // which is exactly what you reported in the network payload.
    if (!this.isLeagueDetailPayloadReady(obj)) {
      this.isLoading = false;
      this.api.loaderOn(false);
      // When navigating back to Home, form values might already be set and no valueChanges will fire.
      // Auto-retry briefly until required payload fields are ready.
      this.scheduleLeagueDetailRetry();
      return;
    }

    const signature = this.getLeagueDetailRequestSignature(obj);
    // If we already executed the same request payload, ignore duplicates.
    if (this.lastLeagueDetailRequestSignature === signature) {
      this.isLoading = false;
      this.api.loaderOn(false);
      return;
    }

    this.leagueDetailRequestInFlight = true;
    this.lastLeagueDetailRequestSignature = signature;
    // Start cooldown window to ignore init-triggered duplicate requests.
    // This page triggers leagueDetail from multiple async dropdown init paths.
    // A slightly longer window ensures we keep the first request only.
    this.leagueDetailCooldownUntilMs = Date.now() + 12000;

    const apiUrl = this.api.apiUrl.individualGetLeagueDetail;

    const sub = this.api
      .getData(apiUrl, obj)
      .subscribe((res: any) => {
        if (res.status === 200) {
          let allData: any = null;

          // Handle array response - extract first item or use array directly
          if (Array.isArray(res.data) && res.data.length > 0) {
            allData = res.data[0];
          } else if (res.data && !Array.isArray(res.data)) {
            allData = res.data;
          }

          if (allData) {
            this.leagueId = allData._id;

            if (this.leagueId) {
              // Load additional data
              if (this.sportType !== 'taekwondo') {
                this.loadMatchesByLeagueDetail();
              }
              this.getScheduleDate();
              this.getTeamMatchesOfLeague();
              this.leagueType(this.leagueId, allData);
              this.checkElitePresent(this.leagueId);
            }

            // Extract participantsDetail array
            if (allData.participantsDetail && Array.isArray(allData.participantsDetail)) {
              this.participantsDetail = allData.participantsDetail;
            }

            // Update participantsCount in leagueData if available
            if (allData.participantsCount !== undefined) {
              if (!this.leagueData) {
                this.leagueData = {};
              }
              this.leagueData.participantsCount = allData.participantsCount;
            }

            // Store league data
            this.leagueData = allData;
            this.participatedTeams = allData;
            console.log(this.leagueData.leagueType, "find league type");
            // Taekwondo only: cache last leagueType so Activities can default-select the same tab for all roles.
            try {
              const sportLc = String(this.sportType || '').toLowerCase();
              if (sportLc === 'taekwondo') {
                const lt = String(allData?.leagueType || '').toUpperCase();
                if (lt === 'GENERAL' || lt === 'ELITE' || lt === 'REGIONAL') {
                  localStorage.setItem(`homeLeagueType_${sportLc}`, lt);
                }
              }
              // Athletic: cache leagueType so Activities can default-select General/Elite tab.
              if (sportLc === 'athletic') {
                const lt = String(allData?.leagueType || '').toUpperCase();
                if (lt === 'GENERAL' || lt === 'ELITE') {
                  localStorage.setItem('leaguge_type_for_activities', lt);
                }
              }
            } catch (_e) {
              // ignore
            }
            // Keep athletic stage strip aligned with leagueDetail API response.
            if (this.isAthleticSport()) {
              const normalizedSubType = this.normalizeAthleticGeneralSubLeagueType(allData?.subLeagueType);
              this.athleticHomeSelectedStage =
                allData?.leagueType === 'ELITE'
                  ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
                  : (normalizedSubType === 'FINAL_QUALIFIERS_GROUPING_STAGE'
                    ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
                    : 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE');
            }

            // Taekwondo home rounds come from getLeagueDetail API roundsDetail.
            if (this.sportType === 'taekwondo') {
              this.prepareHomeTaekwondoRounds(allData?.roundsDetail);
            } else {
              this.homeTaekwondoRounds = [];
              this.homeActiveRoundId = null;
            }
          } else {
            // API returned empty array / no record: keep UI empty instead of showing previous sport's league.
            try {
              const sportLc = String(this.sportType || '').toLowerCase();
              if (sportLc === 'taekwondo') {
                localStorage.removeItem(`homeLeagueType_${sportLc}`);
              }
              if (sportLc === 'athletic') {
                localStorage.removeItem('leaguge_type_for_activities');
              }
            } catch (_e) {
              // ignore
            }
            this.resetHomeLeagueStateForEmptyResponse();
          }

          this.isLoading = false;
          this.api.loaderOn(false);
          this.leagueDetailRequestInFlight = false;
          this.leagueDetailRetryCount = 0;
          if (this.leagueDetailRetryTimer) {
            clearTimeout(this.leagueDetailRetryTimer);
            this.leagueDetailRetryTimer = null;
          }
        } else {
          this.resetHomeLeagueStateForEmptyResponse();
          this.isLoading = false;
          this.api.loaderOn(false);
          this.leagueDetailRequestInFlight = false;
        }
      }, (error) => {
        console.error('Error loading league detail:', error);
        this.resetHomeLeagueStateForEmptyResponse();
        this.isLoading = false;
        this.api.loaderOn(false);
        this.leagueDetailRequestInFlight = false;
      });

    this.subscriptions.push(sub);
  }

  private resetHomeLeagueStateForNewRequest(): void {
    // Clear previous card/list state to avoid stale data during sportType changes.
    this.leagueId = '';
    this.leagueData = null;
    this.participatedTeams = null;
    this.participantsDetail = [];
    this.apiMatches = [];
    this.apiOngoingMatches = [];
    this.apiUpcomingMatches = [];
    this.homeTaekwondoRounds = [];
    this.homeActiveRoundId = null;
    this.roundApiMatches = [];
    this.allDateOriinal = [];
    this.calendarOptions.events = [];
    this.popupVisible = false;
    this.calendarPopup = null;
    // Do not clear filters/form values here; only clear derived data.
  }

  private resetHomeLeagueStateForEmptyResponse(): void {
    // Ensure any dependent data is also cleared when no league exists.
    this.resetHomeLeagueStateForNewRequest();
    this.leagueTypeData = [];
    this.eliteCount = 0;
  }

  loadLeagueDetail(): void {
    // This method is kept for backward compatibility but now calls leagueDetail
    this.leagueDetail();
  }

  private prepareHomeTaekwondoRounds(roundsDetail: any[]): void {
    const rounds = Array.isArray(roundsDetail) ? roundsDetail : [];
    this.homeTaekwondoRounds = rounds
      .map((r: any, idx: number) => ({
        _id: r?._id || `round_${idx + 1}`,
        roundNumber: Number(r?.roundNumber ?? idx + 1),
        roundName: r?.roundName || `${this.api.translate.instant('LEAGUE.ROUND')} ${idx + 1}`,
        name: r?.roundName || `${this.api.translate.instant('LEAGUE.ROUND')} ${idx + 1}`,
      }))
      .sort((a: any, b: any) => a.roundNumber - b.roundNumber);

    this.homeActiveRoundId = this.homeTaekwondoRounds.length > 0 ? this.homeTaekwondoRounds[0]._id : null;
    this.loadHomeTaekwondoMatchesByRound();
  }

  onHomeTaekwondoRoundChanged(event: { roundId: string; index: number }): void {
    this.homeActiveRoundId = event?.roundId || null;
    this.loadHomeTaekwondoMatchesByRound();
  }

  private loadHomeTaekwondoMatchesByRound(): void {
    if (this.sportType !== 'taekwondo' || !this.leagueId || !this.homeActiveRoundId) {
      return;
    }

    const obj: any = {
      leagueId: this.leagueId,
      roundId: this.homeActiveRoundId
    };

    const sub = this.api.getData(this.api.apiUrl.individualGetMatchesByRounds, obj).subscribe((res: any) => {
      if (res.status !== 200) {
        this.roundApiMatches = [];
        this.processRoundApiMatches();
        return;
      }

      this.roundApiMatches = this.extractHomeTaekwondoRoundMatches(res.data);
      this.processRoundApiMatches();
    }, (error) => {
      console.error('Error loading taekwondo home matches by round:', error);
      this.roundApiMatches = [];
      this.processRoundApiMatches();
    });

    this.subscriptions.push(sub);
  }

  private extractHomeTaekwondoRoundMatches(data: any): any[] {
    if (!data) return [];

    // Sometimes API wraps payload in an array: [{ matches: [...] }]
    if (Array.isArray(data)) {
      const wrapped = data.find((x: any) => Array.isArray(x?.matches));
      if (wrapped) {
        return this.extractHomeTaekwondoRoundMatches(wrapped);
      }
    }

    // Helper: true when object is status bucket like { _id: "Ongoing", data: [...] }.
    const isStatusBucket = (obj: any): boolean => {
      if (!obj || typeof obj !== 'object') return false;
      const id = `${obj._id || obj.status || ''}`.toLowerCase();
      return Array.isArray(obj?.data) && (id === 'ongoing' || id === 'upcoming' || id === 'completed');
    };

    // Helper: flatten status buckets to normalized match list.
    const flattenBuckets = (buckets: any[]): any[] => {
      const out: any[] = [];
      buckets.forEach((bucket: any) => {
        if (!isStatusBucket(bucket)) return;
        const bucketStatus = bucket?._id || bucket?.status || null;
        const list = Array.isArray(bucket?.data) ? bucket.data : [];
        list.forEach((m: any) => out.push(this.normalizeHomeTaekwondoMatch(m, bucket, bucketStatus)));
      });
      return out;
    };

    // Newer API shape: { matches: [{ _id: "Ongoing"|"Upcoming"|"Completed", data: [...] }, ...] }
    if (Array.isArray(data?.matches)) {
      return flattenBuckets(data.matches);
    }

    const entries = Array.isArray(data) ? data : [data];
    const matches: any[] = [];

    entries.forEach((entry: any) => {
      // Nested shape: [{ _id: <roundId>, data: [{_id: "Ongoing", data:[...]}, ...] }]
      if (entry && Array.isArray(entry?.data) && entry.data.length > 0 && isStatusBucket(entry.data[0])) {
        matches.push(...flattenBuckets(entry.data));
        return;
      }

      // Bucket shape at top-level: { _id: "Ongoing"|"Upcoming"|"Completed", data: [...] }
      if (isStatusBucket(entry)) {
        const bucketStatus = entry._id || entry?.status || null;
        entry.data.forEach((m: any) => matches.push(this.normalizeHomeTaekwondoMatch(m, entry, bucketStatus)));
        return;
      }
      if (Array.isArray(entry?.data)) {
        entry.data.forEach((m: any) => matches.push(this.normalizeHomeTaekwondoMatch(m, entry)));
        return;
      }
      if (Array.isArray(entry?.matches)) {
        entry.matches.forEach((m: any) => matches.push(this.normalizeHomeTaekwondoMatch(m, entry)));
        return;
      }
      if (entry && (entry?.playerADetail || entry?.playerBDetail || entry?.matchDetail || entry?.sportType)) {
        matches.push(this.normalizeHomeTaekwondoMatch(entry));
      }
    });

    return matches;
  }

  private normalizeHomeTaekwondoMatch(match: any, roundEntry?: any, bucketStatus?: string | null): any {
    if (!match) return {};
    const normalizedStatus = match.status || match.matchstatus || bucketStatus || 'Upcoming';
    const resolvedStartTime =
      match.matchDetail?.startTime ||
      match.matchDetail?.startDateTimeMilli ||
      match.startTime ||
      match.startDateTimeMilli ||
      null;
    return {
      ...match,
      sportType: match.sportType || 'taekwondo',
      status: normalizedStatus,
      matchstatus: normalizedStatus,
      startTime: resolvedStartTime,
      startDateTimeMilli: resolvedStartTime,
      playerADetail: match.playerADetail || {
        fullName: match.playerAfullName || '--',
        arabicFullName: match.playerAarabicFullName || '--'
      },
      playerBDetail: match.playerBDetail || {
        fullName: match.playerBfullName || '--',
        arabicFullName: match.playerBarabicFullName || '--'
      },
      playerASchool: match.playerASchool || '',
      playerBSchool: match.playerBSchool || '',
      roundName: match.roundName || roundEntry?.roundName || '',
      roundNumber: match.round || roundEntry?.roundNumber || null
    };
  }

  formatMatches(): void {
    this.ongoingMatches = (this.teamMatchesOfLeague.onGoing || []).map((item: any) => ({
      ...item,
      formattedStartTime: this.formatMatchTime(item.startTime, item.startDate)
    }));

    this.upcomingMatches = (this.teamMatchesOfLeague.upcoming || []).map((item: any) => ({
      ...item,
      formattedStartTime: this.formatMatchTime(item.startTime, item.startDate)
    }));

    // Reset pagination when we refresh the fallback lists.
    this.fallbackOngoingPage = 1;
    this.fallbackUpcomingPage = 1;
  }

  formatMatchTime(time: string, date: string): string {
    if (!time || !date) return '';
    const dateObj = new Date(`${date}T${time}`);
    return this.datePipe.transform(dateObj, 'EEEE, MMM d, y | h:mm a') || '';
  }

  dateClick1(event: any): void {
    // Set popup position from the click event
    if (event && event.jsEvent) {
      // FullCalendar provides jsEvent with pageX and pageY
      const clickX = event.jsEvent.pageX || event.jsEvent.clientX || 0;
      const clickY = event.jsEvent.pageY || event.jsEvent.clientY || 0;

      // Position popup relative to click position
      // Adjust for RTL/LTR and popup width
      if (this.api.currentLanguage === 'ar') {
        this.popupLeft = clickX - 70; // RTL: position to the left
      } else {
        this.popupLeft = clickX - 300; // LTR: position to the left with offset for popup width
      }
      this.popupTop = clickY + 20; // Position below the click
    }

    // Handle both string and event object from full-calendar
    let dateStr: string = '';
    if (typeof event === 'string') {
      dateStr = event;
    } else if (event && event.dateStr) {
      dateStr = event.dateStr;
    } else if (event && event.date) {
      dateStr = event.date;
    }

    if (dateStr) {
      const date = new Date(dateStr);

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');

      const formattedDate = `${year}-${month}-${day}`;

      const foundItem = this.allDateOriinal?.find(
        (item: any) => item.startDate === formattedDate
      );

      if (foundItem) {
        this.getgamesList(formattedDate);
      } else {
        this.popupVisible = false;
      }
    }
  }

  eventClick(info: any, type?: any) {
    const ev = info?.jsEvent || info;
    if (ev?.pageX != null) {
      this.popupLeft =
        this.api.currentLanguage == "en" ? ev.pageX - 300 : ev.pageX - 70;
      this.popupTop = ev.pageY + 20;
    }

    // Athletic only: load popup from `teamMatchesOfGroup` when clicking the calendar event chip (date cell still uses dateClick1 → getgamesList).
    if (!this.isAthleticSport()) {
      return;
    }

    const rawStart = info?.event?.start ?? info?.event?.startStr;
    if (!rawStart) {
      return;
    }

    const d = rawStart instanceof Date ? rawStart : new Date(rawStart);
    if (Number.isNaN(d.getTime())) {
      return;
    }

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;

    const foundItem = this.allDateOriinal?.find(
      (item: any) => item.startDate === formattedDate
    );
    if (foundItem) {
      this.getgamesList(formattedDate);
    } else {
      this.popupVisible = false;
    }
  }

  getgamesList(date: string) {
    this.api.loaderOn(true);

    // Athletic: same calendar popup data as group schedule — league-wide matches for the day (no groupId).
    if (this.isAthleticSport()) {
      const athleticParams: any = {
        matchTime: date,
        leagueId: this.leagueId,
        sportType: 'athletic',
      };
      this.api.getData(this.api.apiUrl.teamMatchesOfGroup, athleticParams).subscribe({
        next: (res: any) => {
          this.popupVisible = true;
          this.calendarPopup = res.data;
          this.api.loaderOn(false);
        },
        error: () => {
          this.api.loaderOn(false);
        },
      });
      return;
    }

    let obj: any = {};
    obj["matchTime"] = date;
    obj["leagueId"] = this.leagueId;

    // Always use getPlayerMatches for the calendar popup.
    // Previously, `individual_player` was using getMatchesByLeagueDetail which causes a different payload/response.
    const apiUrl = this.api.apiUrl.individualgetTeamMatches;

    this.api
      .getData(apiUrl, obj)
      .subscribe((res: any) => {
        this.popupVisible = true;
        this.calendarPopup = res.data;
        this.api.loaderOn(false);
      }, (error) => {
        this.api.loaderOn(false);
      });
  }

  onCloseDateInfo(event: any) {
    this.popupVisible = false;
  }

  openViewMapLocation(template: any, data: any) {
    this.groupArrangementData = data || '';
    this.api.showModal(template, 'xl playerteam_pop  dialog-centered', true);
  }

  getScheduleDate() {
    if (!this.leagueId) return;

    // Use the same API for both, as individual player may use the same endpoint
    this.api
      .getData(this.api.apiUrl.individualscheduleMatchesDates, { leagueId: this.leagueId })
      .subscribe((resp: any) => {
        if (resp.status === 200) {
          const list = Array.isArray(resp.data) ? resp.data : [];
          this.allDateOriinal = list;
          this.calendarOptions.events = list.map((item: any) => {
            const eventDate =
              this.parseMatchStartDate(item) ||
              (item?.startDate ? new Date(item.startDate) : null);
            return {
              title: item.count,
              start: eventDate || null,
              className: item.status,
              color:
                item.status == "past"
                  ? "gray"
                  : item.status == "upcomming"
                    ? "green"
                    : "blue",
            };
          });
        }
      });
  }

  getTeamMatchesOfLeague() {
    if (!this.leagueId) return;

    const apiUrl =
      this.userRole === 'individual_player'
        ? this.api.apiUrl.individualGetMatchesByLeagueDetail
        : this.api.apiUrl.individualGetMatchesByLeagueDetail;

    this.api
      .getData(apiUrl, { leagueId: this.leagueId })
      .subscribe((resp: any) => {
        if (resp.status === 200) {
          // Check if sportType is athletic - check both this.sportType and user.sportType array
          const userSportType = this.user?.sportType;
          const isAthletic = (Array.isArray(userSportType) && userSportType.includes('athletic')) ||
            (Array.isArray(this.sportType) && this.sportType.includes('athletic')) ||
            this.sportType === 'athletic';

          // Check if response data is in the athletic format (array with _id and data properties)
          const isAthleticResponseFormat = resp.data && Array.isArray(resp.data) &&
            resp.data.length > 0 &&
            resp.data[0]._id &&
            resp.data[0].data;

          if (isAthletic && isAthleticResponseFormat) {
            // Process athletic API response structure
            this.processAthleticMatches(resp.data);
          } else {
            // Non-athletic: backend can return different keys across roles.
            // Normalize to ensure individual_player renders correctly.
            const rawData: any = resp.data;
            this.teamMatchesOfLeague = rawData || {};

            const mapWithTime = (list: any[]): any[] =>
              (list || []).map((ele: any) => {
                const matchDate = this.parseMatchStartDate(ele);
                return {
                  ...ele,
                  formattedStartTime: matchDate
                    ? this.datePipe.transform(matchDate, 'EEEE, MMM d, y | h:mm a') || ''
                    : this.formatDate(ele.startTime),
                  matchDate: matchDate,
                };
              });

            // Case A: API returns grouped array like [{ _id: "Ongoing", data: [...] }, ...]
            // This is common for taekwondo individual_player.
            if (
              Array.isArray(rawData) &&
              rawData.length > 0 &&
              rawData.some((g: any) => g && g._id && Array.isArray(g.data))
            ) {
              const ongoingGroup = rawData.find((g: any) => String(g?._id || '').toLowerCase() === 'ongoing');
              const upcomingGroup = rawData.find((g: any) => String(g?._id || '').toLowerCase() === 'upcoming');
              const liveGroup = rawData.find((g: any) => String(g?._id || '').toLowerCase() === 'live');
              const ongoingList = (ongoingGroup?.data || liveGroup?.data || []) as any[];
              const upcomingList = (upcomingGroup?.data || []) as any[];

              this.ongoingMatches = mapWithTime(ongoingList);
              this.upcomingMatches = mapWithTime(upcomingList);
              this.debugOnce(
                `teamMatches_grouped_${this.leagueId}`,
                {
                  role: this.userRole || this.user?.role,
                  sportType: this.sportType,
                  groupedKeys: rawData.map((g: any) => g?._id),
                  ongoingCount: this.ongoingMatches.length,
                  upcomingCount: this.upcomingMatches.length,
                  ongoingSample: this.ongoingMatches[0]
                    ? {
                      hasPlayerADetail: !!this.ongoingMatches[0]?.playerADetail,
                      hasPlayerBDetail: !!this.ongoingMatches[0]?.playerBDetail,
                      hasMD: !!this.ongoingMatches[0]?.matchDetail,
                      mdHasPlayerA: !!this.ongoingMatches[0]?.matchDetail?.playerADetail,
                      mdHasPlayerB: !!this.ongoingMatches[0]?.matchDetail?.playerBDetail,
                      aName: this.ongoingMatches[0]?.playerADetail?.fullName || this.ongoingMatches[0]?.playerADetail?.arabicFullName,
                      bName: this.ongoingMatches[0]?.playerBDetail?.fullName || this.ongoingMatches[0]?.playerBDetail?.arabicFullName,
                    }
                    : null,
                }
              );
              return;
            }

            // Case B: API returns object with arrays under varying keys.
            const d: any = rawData || {};
            const pickList = (...keys: string[]): any[] => {
              for (const k of keys) {
                const v = (d as any)?.[k];
                if (Array.isArray(v)) return v;
              }
              return [];
            };

            const ongoingList = pickList('onGoing', 'ongoing', 'onGoingMatches', 'ongoingMatches', 'live', 'liveMatches');
            const upcomingList = pickList('upcoming', 'upComing', 'upComingMatches', 'upcomingMatches', 'future', 'futureMatches');

            this.ongoingMatches = mapWithTime(ongoingList);
            this.upcomingMatches = mapWithTime(upcomingList);
          }
        }
      });
  }

  processAthleticMatches(data: any[]): void {
    // Process the athletic API response structure
    // data is an array where each item has _id (status) and data (matches array)
    this.ongoingMatches = [];
    this.upcomingMatches = [];
    this.apiMatches = [];
    this.apiOngoingMatches = [];
    this.apiUpcomingMatches = [];

    data.forEach((statusGroup: any) => {
      const status = statusGroup._id; // "upcoming", "ongoing", "completed", etc.
      const matches = statusGroup.data || [];

      matches.forEach((match: any) => {
        const matchDate = this.parseMatchStartDate(match);
        // Format the match data for display
        const processedMatch = {
          ...match,
          sportType: match.sportType || 'athletic',
          formattedStartTime: matchDate
            ? this.datePipe.transform(matchDate, 'EEEE, MMM d, y | h:mm a') || ''
            : '',
          matchDate: matchDate,
          matchStatus: status,
          // For athletic, we have singlePlayerDetail instead of teamId_a/teamId_b
          playerADetail: this.sportType === 'athletic' ? match.singlePlayerDetail : match.playerADetail,
          playerBDetail: this.sportType === 'athletic' ? null : match.playerBDetail,
        };

        this.apiMatches.push(processedMatch);

        if (status === 'ongoing' || status === 'Ongoing' || status === 'live') {
          this.apiOngoingMatches.push(processedMatch);
        } else if (status === 'upcoming' || status === 'Upcoming') {
          this.apiUpcomingMatches.push(processedMatch);
        }
      });
    });

    // Sort upcoming matches by date
    this.apiUpcomingMatches.sort((a, b) => {
      if (a.matchDate && b.matchDate) {
        return a.matchDate.getTime() - b.matchDate.getTime();
      }
      return 0;
    });
  }

  /**
   * `individual/v1/getMatchesByLeagueDetail` often puts the canonical epoch in `matchDetail.startTime`.
   * Root-level `startTime` can be missing, a string time, or inconsistent — prefer matchDetail first.
   */
  private coerceMatchTimeToDate(raw: any): Date | null {
    if (raw === null || raw === undefined || raw === '') return null;
    if (typeof raw === 'number' && !isNaN(raw)) {
      const d = new Date(raw);
      return isNaN(d.getTime()) ? null : d;
    }
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (/^\d+$/.test(trimmed)) {
        const n = Number(trimmed);
        if (!isNaN(n)) {
          const d = new Date(n);
          return isNaN(d.getTime()) ? null : d;
        }
      }
      const d = new Date(trimmed);
      return isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  private parseMatchStartDate(match: any): Date | null {
    if (!match) return null;

    const md = match.matchDetail;
    const fromDetail =
      this.coerceMatchTimeToDate(md?.startTime) ||
      this.coerceMatchTimeToDate(md?.startDateTimeMilli);
    if (fromDetail) return fromDetail;

    const fromRoot =
      this.coerceMatchTimeToDate(match.startTime) ||
      this.coerceMatchTimeToDate(match.startDateTimeMilli);
    if (fromRoot) return fromRoot;

    if (match.startDate && match.startTime) {
      const d = new Date(`${match.startDate}T${match.startTime}`);
      if (!isNaN(d.getTime())) return d;
    }
    if (match.startDate) {
      const d = new Date(match.startDate);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  }

  getCardDateTime(match: any): string {
    const matchDate = this.parseMatchStartDate(match);
    if (matchDate && !isNaN(matchDate.getTime())) {
      return this.datePipe.transform(matchDate, 'EEEE, MMM d, y | h:mm a') || '--';
    }
    if (match?.formattedStartTime) {
      return match.formattedStartTime;
    }
    return '--';
  }

  formatDate(timestamp: number): any {
    const date = new Date(timestamp);
    return this.datePipe.transform(date, "EEEE, MMM dd, yyyy | h:mm a");
  }

  /**
   * Avoid extra getLeagueDetail calls.
   * Previously this method re-hit `getLeagueDetail` with empty payload to populate `leagueTypeData`,
   * which caused your "hit twice" issue.
   *
   * Now we derive `leagueTypeData` from the already-fetched `allData`.
   */
  leagueType(leagueId: any, leagueDataOverride?: any) {
    const effective = leagueDataOverride || this.leagueData;
    const leagueTypeValue = String(effective?.leagueType || '').toUpperCase();
    if (!leagueId) {
      this.leagueTypeData = [];
      return;
    }

    // Minimal structure required by isLeagueTypeActive()/getHomeLeagueTypeFromApi().
    this.leagueTypeData = [
      {
        _id: leagueId,
        leagueType: leagueTypeValue
      }
    ];
  }

  /**
   * Check if elite league is present and get count
   */
  checkElitePresent(leagueId: any): void {
    if (!leagueId) return;

    const obj: any = {
      leagueId: leagueId
    };

    this.api
      .getData(this.api.apiUrl.isElitePresent, obj)
      .subscribe((resp: any) => {
        if (resp.status === 200 && resp.data) {
          // API response: { status: 200, data: { count: 0 } }
          this.eliteCount = resp.data.count || 0;
        } else {
          // If API fails, default to 0 to disable button
          this.eliteCount = 0;
        }
      }, (error) => {
        console.error('Error checking elite present:', error);
        // On error, default to 0 to disable button
        this.eliteCount = 0;
      });
  }

  /** Stage button selection must follow leagueType() API output first. */
  isLeagueTypeActive(type: 'GENERAL' | 'REGIONAL' | 'ELITE'): boolean {
    let fromLeagueTypeApi: string = '';

    if (Array.isArray(this.leagueTypeData)) {
      const currentLeagueId = String(this.leagueId || this.leagueData?._id || '');
      const matchedLeague = this.leagueTypeData.find((l: any) => {
        const itemId = String(l?._id || l?.leagueId || '');
        return !!currentLeagueId && itemId === currentLeagueId;
      });
      fromLeagueTypeApi = String(
        matchedLeague?.leagueType ||
        ''
      );
    } else {
      fromLeagueTypeApi = String(this.leagueTypeData?.leagueType || '');
    }

    const current = String(fromLeagueTypeApi || this.leagueData?.leagueType || '').toUpperCase();

    return current === type;
  }

  private getHomeLeagueTypeFromApi(): 'GENERAL' | 'REGIONAL' | 'ELITE' | '' {
    let fromLeagueTypeApi: string = '';
    if (Array.isArray(this.leagueTypeData)) {
      const currentLeagueId = String(this.leagueId || this.leagueData?._id || '');
      const matchedLeague = this.leagueTypeData.find((l: any) => {
        const itemId = String(l?._id || l?.leagueId || '');
        return !!currentLeagueId && itemId === currentLeagueId;
      });
      fromLeagueTypeApi = String(matchedLeague?.leagueType || '');
    } else {
      fromLeagueTypeApi = String(this.leagueTypeData?.leagueType || '');
    }
    const current = String(fromLeagueTypeApi || this.leagueData?.leagueType || '').toUpperCase();
    if (current === 'GENERAL' || current === 'REGIONAL' || current === 'ELITE') return current;
    return '';
  }

  /**
   * Athletic requirement:
   * - Elite button must stay enabled for all roles.
   * Other sports keep existing enable/disable behavior.
   */
  isEliteLeagueButtonDisabled(): boolean {
    const sport = String(this.sportType || '').toLowerCase();
    if (sport === 'athletic' || sport === 'taekwondo') {
      // Requirement: disable Elite unless API leagueType is ELITE.
      // (GENERAL => only General enabled, ELITE => both enabled)
      if (!this.leagueData?.startDate) return true;
      const lt = this.getHomeLeagueTypeFromApi();
      return lt !== 'ELITE';
    }

    return (
      this.leagueTypeData?.leagueType == 'GENERAL' ||
      this.leagueTypeData?.leagueType == 'REGIONAL' ||
      this.eliteCount === 0
    );
  }

  /**
   * Athletic requirement:
   * - Allow Elite navigation without eliteCount gating.
   * Other sports keep existing click behavior.
   */
  canOpenEliteLeague(): boolean {
    const sport = String(this.sportType || '').toLowerCase();
    if (sport === 'athletic' || sport === 'taekwondo') {
      return !!this.leagueData?.startDate && this.getHomeLeagueTypeFromApi() === 'ELITE';
    }
    return !!this.leagueData?.startDate && this.eliteCount > 0;
  }

  /**
   * Helper: sport type checks
   */
  private isAthleticSport(): boolean {
    return (this.sportType || '').toLowerCase() === 'athletic';
  }

  private isTaekwondoSport(): boolean {
    return (this.sportType || '').toLowerCase() === 'taekwondo';
  }

  /**
   * League scope helpers – reuse leagueScopeSettings (like regular process)
   */
  private getLeagueScopeConfigForLeague(leagueName: string): any | null {
    if (!this.user || !this.sportType) {
      return null;
    }

    const settings = this.user.leagueScopeSettings;
    if (!Array.isArray(settings) || settings.length === 0) {
      return null;
    }

    const sportSettings = settings.find((ls: any) => ls?.sportType === this.sportType);
    if (!sportSettings || !Array.isArray(sportSettings.leagueType)) {
      return null;
    }

    // Find league config even when isLeagueType=false (that means whole league type is disabled for this sport).
    const leagueCfg = sportSettings.leagueType.find((lt: any) => lt?.league === leagueName);

    return leagueCfg || null;
  }

  private isStageEnabledInLeagueScope(leagueName: string, subLeagueType: string | null | undefined): boolean {
    if (!subLeagueType) {
      return false;
    }

    const leagueCfg = this.getLeagueScopeConfigForLeague(leagueName);

    // If no config is found, don't block UI – behave like old logic
    if (!leagueCfg) {
      return true;
    }

    // If league itself is disabled for this sport, disable all its stages.
    if (leagueCfg?.isLeagueType === false) {
      return false;
    }

    // Example keys for athletic: PRELIMINARY_QUALIFIERS_GROUPPING_STAGE / FINAL_QUALIFIERS_GROUPPING_STAGE
    // Example keys for taekwondo & ball sports: GROUPING_STAGE / KNOCKOUT / FINAL_KNOCKOUT
    return leagueCfg[subLeagueType] === true;
  }

  /**
   * General league stage helpers (used by yellow status badges)
   *
   * Requirements:
   * - For sportType "athletic":
   *   - GENERAL + PRELIMINARY_QUALIFIERS_GROUPING_STAGE  → treat as grouping stage
   *   - GENERAL + FINAL_QUALIFIERS_GROUPING_STAGE        → treat as final stage
   * - For sportType "taekwondo":
   *   - GENERAL + GROUPING_STAGE / KNOCKOUT              → supported as-is
   * - Other sports keep existing behaviour.
   */
  isGeneralGroupingStage(): boolean {
    if (!this.leagueData || this.leagueData.leagueType !== 'GENERAL') {
      return false;
    }
    const subType = this.leagueData.subLeagueType;

    // Respect leagueScopeSettings configuration for this sport/league/stage
    if (!this.isStageEnabledInLeagueScope('GENERAL', subType)) {
      return false;
    }

    if (this.isAthleticSport()) {
      // Athletic preliminary qualifiers are considered "grouping" phase
      return subType === 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
    }

    // Taekwondo and all ball sports: regular grouping stage
    return subType === 'GROUPING_STAGE';
  }

  isGeneralKnockoutStage(): boolean {
    if (!this.leagueData || this.leagueData.leagueType !== 'GENERAL') {
      return false;
    }
    const subType = this.leagueData.subLeagueType;

    if (!this.isStageEnabledInLeagueScope('GENERAL', subType)) {
      return false;
    }

    if (this.isAthleticSport()) {
      // Currently no dedicated knockout badge for athletic qualifiers
      return false;
    }

    // Taekwondo and all ball sports: regular knockout
    return subType === 'FINAL_KNOCKOUT';
  }

  isGeneralFinalStage(): boolean {
    if (!this.leagueData || this.leagueData.leagueType !== 'GENERAL') {
      return false;
    }
    const subType = this.leagueData.subLeagueType;

    if (!this.isStageEnabledInLeagueScope('GENERAL', subType)) {
      return false;
    }

    if (this.isAthleticSport()) {
      // Athletic final qualifiers are treated as final stage
      return subType === 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }

    return subType === 'FINAL_KNOCKOUT';
  }

  private normalizeAthleticGeneralSubLeagueType(subType: any): string {
    const raw = String(subType || '').toUpperCase();
    if (raw === 'FINAL_QUALIFIERS_GROUPPING_STAGE') {
      return 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }
    if (raw === 'PRELIMINARY_QUALIFIERS_GROUPPING_STAGE') {
      return 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
    }
    return raw;
  }

  isAthleticGeneralPreliminaryStage(): boolean {
    if (!this.isAthleticSport()) return false;
    const subType = this.normalizeAthleticGeneralSubLeagueType(this.athleticHomeSelectedStage);
    // Keep first stage visually active by default unless final-qualifier stage is explicit.
    return subType !== 'FINAL_QUALIFIERS_GROUPING_STAGE';
  }

  isAthleticGeneralFinalQualifierStage(): boolean {
    if (!this.isAthleticSport()) return false;
    const subType = this.normalizeAthleticGeneralSubLeagueType(this.athleticHomeSelectedStage);
    return subType === 'FINAL_QUALIFIERS_GROUPING_STAGE';
  }

  onAthleticHomeStageSelect(stage: 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE' | 'FINAL_QUALIFIERS_GROUPING_STAGE'): void {
    if (!this.isAthleticSport()) return;
    this.athleticHomeSelectedStage = stage;
    this.leagueDetail();
  }

  /**
   * Elite league badge helper
   *
   * Requirements:
   * - sportType "athletic":
   *   - ELITE + PRELIMINARY_QUALIFIERS_GROUPING_STAGE / FINAL_QUALIFIERS_GROUPING_STAGE
   * - sportType "taekwondo":
   *   - ELITE + GROUPING_STAGE / KNOCKOUT
   * - Other sports: original behaviour (ELITE + GROUPING_STAGE)
   */
  isEliteStageBadge(): boolean {
    return this.isEliteGroupingStage() || this.isEliteKnockoutStage();
  }

  /** Elite + grouping stage (show grouping badge). */
  isEliteGroupingStage(): boolean {
    if (!this.leagueData || this.leagueData.leagueType !== 'ELITE') {
      return false;
    }
    const subType = this.leagueData.subLeagueType;

    if (!this.isStageEnabledInLeagueScope('ELITE', subType)) {
      return false;
    }

    if (this.isAthleticSport()) {
      return subType === 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE' ||
        subType === 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }

    return subType === 'GROUPING_STAGE';
  }

  /** Elite + knockout stage (show knockout badge). */
  isEliteKnockoutStage(): boolean {
    if (!this.leagueData || this.leagueData.leagueType !== 'ELITE') {
      return false;
    }
    const subType = this.leagueData.subLeagueType;

    if (!this.isStageEnabledInLeagueScope('ELITE', subType)) {
      return false;
    }

    if (this.isAthleticSport()) {
      return false;
    }

    return subType === 'FINAL_KNOCKOUT';
  }

  // Update personal info popup methods
  onCloseUpdatePersonalInfoPopup(): void {
    this.showUpdatePersonalInfoPopup = false;
    this.showContractPopup = false;
    this.showPlayGroundDetailsPopup = false;
  }

  onUpdatePersonalInfo(): void {
    this.showUpdatePersonalInfoPopup = false;
    this.showContractPopup = false;
  }

  // Contract popup methods
  onContractSubmit(event: any): void {
    this.showContractPopup = false;
    this.showUpdatePersonalInfoPopup = false;
    // After signing a contract, we must refresh league detail for athletic/taekwondo.
    // Otherwise the initial "controls ready" trigger may not fire again until full reload.
    this.pendingLeagueDetailRefreshAfterContract = true;
    this.resetHomeLeagueStateForNewRequest();
    this.resetLeagueDetailGuardsForRefresh();
    // Reset readiness flags so checkFormControlsReady can trigger leagueDetail again.
    this.formControlsReady = { gender: false, subEduAdmin: false, office: false, educationLevel: false };
    this.loadProfile();
  }

  // Sports contracts popup methods
  onCloseSportsContractsPopup(): void {
    this.showSportsContractsPopup = false;
  }

  onSportsContractsAction(action: string): void {
    if (action === 'accept') {
      // Handle contract acceptance
    } else if (action === 'decline') {
      // Handle contract decline
    }
    this.showSportsContractsPopup = false;
  }

  selectGroup(index: number): void {
    this.selectedGroupIndex = index;
  }

  goToGeneralLeague(): void {
    if (this.leagueData?._id) {
      const targetLeagueId = this.getLeagueIdForHomeNav('GENERAL');
      this.getPlayerDataByLeagueType('GENERAL', targetLeagueId, () => {
        const qp: any = { leagueType: 'GENERAL' };
        if (this.isAthleticSport()) {
          // Requirement: Athletic should always navigate with FINAL_QUALIFIERS_GROUPING_STAGE.
          qp.subLeagueType = 'FINAL_QUALIFIERS_GROUPING_STAGE';
          const sportSel = this.form?.value?.sportName;
          const sportNameId = Array.isArray(sportSel) && sportSel.length > 0
            ? String(sportSel[0]?._id ?? sportSel[0]?.id ?? '').trim()
            : String(sportSel || '').trim();
          if (sportNameId) qp.sportName = sportNameId;

          const trackSel = this.form?.value?.trackCategory;
          const trackId = Array.isArray(trackSel) && trackSel.length > 0
            ? String(trackSel[0]?.id ?? trackSel[0]?._id ?? trackSel[0] ?? '').trim()
            : String(trackSel || '').trim();
          if (trackId && sportNameId.toLowerCase() === 'running') qp.sportCategoryName = trackId;
        } else if (String(this.sportType || '').toLowerCase() === 'taekwondo') {
          qp.subLeagueType = 'KNOCKOUT';
        }
        this.router.navigate(['/individual-player/generalLeague', targetLeagueId], { queryParams: qp });
        localStorage.setItem('generalTrophy', 'assets/images/' + this.sportType + '/img_1.png');
      });
    }
  }

  goToRegionalLeague(): void {
    if (this.leagueData?._id) {
      this.api.navigate('regionalLeague', this.leagueData._id);
    }
  }

  goToEliteLeague(): void {
    if (this.leagueData?._id) {
      const targetLeagueId = this.getLeagueIdForHomeNav('ELITE');
      this.getPlayerDataByLeagueType('ELITE', targetLeagueId, () => {
        const qp: any = { leagueType: 'ELITE' };
        if (this.isAthleticSport()) {
          qp.subLeagueType = 'FINAL_QUALIFIERS_GROUPING_STAGE';
          const sportSel = this.form?.value?.sportName;
          const sportNameId = Array.isArray(sportSel) && sportSel.length > 0
            ? String(sportSel[0]?._id ?? sportSel[0]?.id ?? '').trim()
            : String(sportSel || '').trim();
          if (sportNameId) qp.sportName = sportNameId;

          const trackSel = this.form?.value?.trackCategory;
          const trackId = Array.isArray(trackSel) && trackSel.length > 0
            ? String(trackSel[0]?.id ?? trackSel[0]?._id ?? trackSel[0] ?? '').trim()
            : String(trackSel || '').trim();
          if (trackId && sportNameId.toLowerCase() === 'running') qp.sportCategoryName = trackId;
        } else if (String(this.sportType || '').toLowerCase() === 'taekwondo') {
          qp.subLeagueType = 'KNOCKOUT';
        }
        this.router.navigate(['/individual-player/generalLeague', targetLeagueId], { queryParams: qp });
        localStorage.setItem('eliteTrophy', 'assets/images/' + this.sportType + '/img_3.png');
      });
    }
    // if (this.leagueData?._id) {
    //   this.getPlayerDataByLeagueType('ELITE', () => {
    //     this.api.navigate('eliteLeague', this.leagueData._id);
    //     localStorage.setItem('eliteTrophy', 'assets/images/' + this.sportType + '/img_3.png');
    //   });
    // }
  }

  /**
   * Get player data by league type before navigation
   */
  private getLeagueIdForHomeNav(type: 'GENERAL' | 'ELITE'): string {
    const fallback = String(this.leagueData?._id || this.leagueId || '');
    const list = Array.isArray(this.leagueTypeData) ? this.leagueTypeData : [];
    const match = list.find((l: any) => String(l?.leagueType || '').toUpperCase() === type);
    const id = String(match?._id || match?.leagueId || '');
    return id || fallback;
  }

  getPlayerDataByLeagueType(leagueType: 'GENERAL' | 'ELITE', leagueId?: string, callback?: () => void): void {
    const lid = leagueId || String(this.leagueData?._id || '');
    if (!lid) return;

    const obj: any = {
      leagueId: lid,
      leagueType: leagueType
    };
    if (this.isAthleticSport()) {
      obj.subLeagueType =
        leagueType === 'ELITE'
          ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
          : 'FINAL_QUALIFIERS_GROUPING_STAGE';
    } else if (String(this.sportType || '').toLowerCase() === 'taekwondo') {
      obj.subLeagueType = 'KNOCKOUT';
    }

    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.individualgetPlayerDataByLeagueType, obj)
      .subscribe((resp: any) => {
        this.api.loaderOn(false);
        if (resp.status === 200) {
          // API call successful, proceed with navigation
          if (callback) {
            callback();
          }
        } else {
          // Handle error - maybe show a message
          this.api.toastr.error(
            this.api.currentLanguage === 'en'
              ? resp.message?.en || 'Failed to load league data'
              : resp.message?.ar || 'فشل تحميل بيانات الدوري'
          );
        }
      }, (error) => {
        this.api.loaderOn(false);
        this.api.toastr.error(
          this.api.currentLanguage === 'en'
            ? error?.error?.message?.en || 'Failed to load league data'
            : error?.error?.message?.ar || 'فشل تحميل بيانات الدوري'
        );
      });
  }

  loadMatchesByLeagueDetail(): void {
    if (!this.leagueId) return;
    if (this.sportType === 'taekwondo') return;

    // let obj: any = {
    //   leagueId: this.leagueId,
    //   lang: this.api.currentLanguage || 'en',
    //   pageNo: this.currentPage
    // };

    if (!this.user) {
      return;
    }

    this.isLoading = true;
    let loggedInUser = this.storageService.getUser();
    let obj: any = {};
    this.api.loaderOn(true);
    // Ensure sportType is from storage and send it in API call
    const storageSportType = this.storageService.getItem('type') || this.sportType || 'athletic';
    this.sportType = storageSportType; // Update component property
    obj.sportType = this.sportType;
    obj["lang"] = this.api.currentLanguage || 'en';
    obj["pageNo"] = this.currentPage;
    obj["leagueId"] = this.leagueId;
    // Add educationLevel if available — only send when we have a valid string id
    if (this.useNgMultiForEducation()) {
      // For ng-multiselect: form control contains array of objects
      if (this.form.value.educationLevel && Array.isArray(this.form.value.educationLevel) && this.form.value.educationLevel.length > 0) {
        // Use the first selected education level ID
        const eduLevel = this.form.value.educationLevel[0];
        if (eduLevel && eduLevel._id) {
          obj.educationLevel = eduLevel._id;
        }
      }
    } else {
      // For mat-select: form control may contain ID (string) or full object — only send string id
      const raw = this.form.value.educationLevel;
      if (typeof raw === 'string' && raw) {
        obj.educationLevel = raw;
      } else if (raw && typeof raw === 'object' && raw._id) {
        obj.educationLevel = raw._id;
      }
    }

    // Fallback to user's education level if form doesn't have value (not athletic/taekwondo — profile id may be for another sport)
    if (
      !obj.educationLevel &&
      !this.isAthleticOrTaekwondo() &&
      this.api.allowedRolesForEduLevels.includes(this.user?.role) &&
      this.user?.educationLevel &&
      this.user.educationLevel.length > 0
    ) {
      const userEduLevel = this.user.educationLevel[0];
      if (typeof userEduLevel === 'string') {
        obj.educationLevel = userEduLevel;
      } else if (userEduLevel && userEduLevel._id) {
        obj.educationLevel = userEduLevel._id;
      }
    }

    // Do not send educationLevel when we don't have a valid id (avoid [object Object])
    if (obj.educationLevel != null && (typeof obj.educationLevel !== 'string' || !obj.educationLevel.trim())) {
      delete obj.educationLevel;
    }

    // Add sportName if available (for athletic only)
    if (this.sportType === 'athletic' && this.form.value.sportName) {
      // For ng-multiselect: form control contains array of objects (even with singleSelection)
      if (Array.isArray(this.form.value.sportName) && this.form.value.sportName.length > 0) {
        const sportName = this.form.value.sportName[0];
        if (sportName && sportName._id) {
          obj.sportName = sportName._id;
        }
      } else if (typeof this.form.value.sportName === 'string' && this.form.value.sportName) {
        // Handle string format (fallback)
        obj.sportName = this.form.value.sportName;
      }
    }

    // Add sportCategoryName (Track Category) — send only one category so it appears once in the payload
    const trackCat = this.form.value.trackCategory;
    if (trackCat && Array.isArray(trackCat) && trackCat.length > 0) {
      const first = trackCat[0];
      const id = first && (first.id ?? first._id ?? first);
      if (id) {
        obj.sportCategoryName = id;
      }
    }

    if (this.isTaekwondoIndividualPlayer()) {
      const coachEduId = this.getTaekwondoIndividualPlayerCoachFilterEducationLevelId();
      if (coachEduId) {
        obj.educationLevel = coachEduId;
      } else {
        delete obj.educationLevel;
      }
    }

    this.applyAthleticTaekwondoEducationLevelClamp(obj);

    // Add weight class and belt level only for taekwondo when filter is shown (does not affect regular process)
    // if (this.sportType === 'taekwondo' && this.shouldShowWeightAndBeltFilter()) {
    //   const weightVal = this.form.value.weightClass;
    //   if (weightVal && (Array.isArray(weightVal) ? weightVal.length > 0 : true)) {
    //     const w = Array.isArray(weightVal) ? weightVal[0] : weightVal;
    //     const weightId = w && (w.id ?? w._id ?? w);
    //     if (weightId) {
    //       obj.weightClass = weightId;
    //     }
    //   }
    //   const beltVal = this.form.value.beltLevel;
    //   if (beltVal && (Array.isArray(beltVal) ? beltVal.length > 0 : true)) {
    //     const b = Array.isArray(beltVal) ? beltVal[0] : beltVal;
    //     const beltId = b && (b.id ?? b._id ?? b);
    //     if (beltId) {
    //       obj.beltLevel = beltId;
    //     }
    //   }
    // }

    // Add gender from form if available, otherwise from user
    if (this.useNgMultiForGender()) {
      // For ng-multiselect: form control contains array of objects
      if (this.form.value.genders && Array.isArray(this.form.value.genders) && this.form.value.genders.length > 0) {
        // If both genders are selected, send both or handle accordingly
        // For now, use the first selected gender (API might need adjustment to handle both)
        obj.gender = this.form.value.genders[0]._id == "boy" ? "boy" : "girl";
        // If both are selected, you might want to send both or handle it differently based on API requirements
        if (this.form.value.genders.length === 2) {
          // Both selected - API might need special handling or we send both
          // For now, keeping single gender logic, but you can modify based on API requirements
        }
      } else {
        obj.gender = this.user?.gender || "boy";
      }
    } else {
      // For mat-select: form control contains ID (string) or array of IDs
      if (this.form.value.genders) {
        if (Array.isArray(this.form.value.genders) && this.form.value.genders.length > 0) {
          obj.gender = this.form.value.genders[0] == "boy" ? "boy" : "girl";
        } else {
          obj.gender = this.form.value.genders == "boy" ? "boy" : "girl";
        }
      } else {
        obj.gender = this.user?.gender || "boy";
      }
    }

    // Conditionally add eduAdminId when filter is shown
    if (this.showEduAdminFilter) {
      const eduVal = this.form.value.eduAdminId?.[0]?._id ?? this.user?.educationAdminId;
      const eduId = typeof eduVal === 'string' ? eduVal : (eduVal?._id ?? eduVal);
      if (eduId != null) obj.eduAdminId = eduId;
    }

    //Conditionally add subEducationAdminId when filter is shown
    // if (this.showSubEduAdminFilter) {
    //   const subVal = this.form.value.subEduAdminId?.[0]?._id ?? this.user?.subEducationAdminId;
    //   const subId = typeof subVal === 'string' ? subVal : (subVal?._id ?? subVal);
    //   if (subId != null) obj.subEducationAdminId = subId;
    // }

    const sub = this.api.getData(this.api.apiUrl.individualGetMatchesByLeagueDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        let matches: any[] = [];

        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          // Extract matches from each sport type group
          res.data.forEach((sportGroup: any) => {
            if (sportGroup.data && Array.isArray(sportGroup.data)) {
              // Preserve all properties including playerADetail and playerBDetail
              sportGroup.data.forEach((match: any) => {
                matches.push({
                  ...match,
                  // Explicitly preserve player details
                  playerADetail: match.playerADetail || null,
                  playerBDetail: match.playerBDetail || null
                });
              });
            }
          });
        } else if (res.data?.matches) {
          matches = res.data.matches;
        } else if (Array.isArray(res.data)) {
          matches = res.data;
        }

        // Debug: Log first match to verify player details are preserved
        if (matches.length > 0 && matches[0].sportType === 'taekwondo') {
          // console.log('First match after extraction:', {
          //   hasPlayerADetail: !!matches[0].playerADetail,
          //   hasPlayerBDetail: !!matches[0].playerBDetail,
          //   playerADetailKeys: matches[0].playerADetail ? Object.keys(matches[0].playerADetail).slice(0, 5) : [],
          //   matchKeys: Object.keys(matches[0]).filter(k => k.includes('player'))
          // });
        }

        this.apiMatches = matches;
        this.processApiMatches();
        this.isLoading = false;
      }
    }, (error) => {
      console.error('Error loading matches by league detail:', error);
      this.isLoading = false;
    });
    this.subscriptions.push(sub);
  }

  processApiMatches(): void {
    this.apiOngoingMatches = [];
    this.apiUpcomingMatches = [];
    this.apiCompletedMatches = [];

    this.apiMatches.forEach((match: any) => {
      const matchStatus = match.matchDetail?.matchstatus || match.status || 'upcoming';
      const sportType = match.sportType || match.matchDetail?.sportType || 'football';

      const matchDate = this.parseMatchStartDate(match);
      let formattedTime = '';

      if (matchDate && !isNaN(matchDate.getTime())) {
        formattedTime = this.datePipe.transform(matchDate, 'EEEE, MMM d, y | h:mm a') || '';
      }

      // Ensure playerADetail and playerBDetail are preserved
      // Check multiple possible locations for player details in the API response
      const playerADetail = match.playerADetail || match.matchDetail?.playerADetail || null;
      const playerBDetail = match.playerBDetail || match.matchDetail?.playerBDetail || null;

      // Debug log for taekwondo matches
      if (sportType === 'taekwondo') {
        // console.log('Processing taekwondo match:', {
        //   matchId: match._id || match.matchDetail?._id,
        //   hasPlayerADetail: !!playerADetail,
        //   hasPlayerBDetail: !!playerBDetail,
        //   playerAName: playerADetail?.fullName || playerADetail?.arabicFullName || 'N/A',
        //   playerBName: playerBDetail?.fullName || playerBDetail?.arabicFullName || 'N/A'
        // });
      }

      const processedMatch = {
        ...match,
        sportType: sportType,
        formattedStartTime: formattedTime,
        matchDate: matchDate,
        matchStatus: matchStatus,
        playerADetail: playerADetail,
        playerBDetail: playerBDetail
      };

      if (matchStatus === 'ongoing' || matchStatus === 'Ongoing' || matchStatus === 'live') {
        this.apiOngoingMatches.push(processedMatch);
      } else if (matchStatus === 'upcoming' || matchStatus === 'Upcoming' || !matchStatus) {
        this.apiUpcomingMatches.push(processedMatch);
      } else if (matchStatus === 'completed' || matchStatus === 'Completed') {
        this.apiCompletedMatches.push(processedMatch);
      }
    });

    this.apiUpcomingMatches.sort((a, b) => {
      if (a.matchDate && b.matchDate) {
        return a.matchDate.getTime() - b.matchDate.getTime();
      }
      return 0;
    });

  }

  processRoundApiMatches(): void {
    this.roundApiOngoingMatches = [];
    this.roundApiUpcomingMatches = [];
    this.roundApiCompletedMatches = [];

    this.roundApiMatches.forEach((match: any) => {
      const matchStatus = match.matchDetail?.matchstatus || match.status || 'upcoming';
      const sportType = match.sportType || match.matchDetail?.sportType || 'football';

      const matchDate = this.parseMatchStartDate(match);
      let formattedTime = '';

      if (matchDate && !isNaN(matchDate.getTime())) {
        formattedTime = this.datePipe.transform(matchDate, 'EEEE, MMM d, y | h:mm a') || '';
      }

      const playerADetail = match.playerADetail || match.matchDetail?.playerADetail || null;
      const playerBDetail = match.playerBDetail || match.matchDetail?.playerBDetail || null;

      const processedMatch = {
        ...match,
        sportType: sportType,
        formattedStartTime: formattedTime,
        matchDate: matchDate,
        matchStatus: matchStatus,
        playerADetail: playerADetail,
        playerBDetail: playerBDetail
      };

      if (matchStatus === 'ongoing' || matchStatus === 'Ongoing' || matchStatus === 'live') {
        this.roundApiOngoingMatches.push(processedMatch);
      } else if (matchStatus === 'upcoming' || matchStatus === 'Upcoming' || !matchStatus) {
        this.roundApiUpcomingMatches.push(processedMatch);
      } else if (matchStatus === 'completed' || matchStatus === 'Completed') {
        this.roundApiCompletedMatches.push(processedMatch);
      }
    });

    this.roundApiUpcomingMatches.sort((a, b) => {
      if (a.matchDate && b.matchDate) {
        return a.matchDate.getTime() - b.matchDate.getTime();
      }
      return 0;
    });

    this.roundOngoingPage = 1;
    this.roundUpcomingPage = 1;
    this.roundCompletedPage = 1;
  }

  getPaginatedHomeOngoingMatches(): any[] {
    const list = this.roundApiOngoingMatches || [];
    const start = (this.roundOngoingPage - 1) * this.homeMatchPageSize;
    return list.slice(start, start + this.homeMatchPageSize);
  }

  getPaginatedHomeUpcomingMatches(): any[] {
    const list = this.roundApiUpcomingMatches || [];
    const start = (this.roundUpcomingPage - 1) * this.homeMatchPageSize;
    return list.slice(start, start + this.homeMatchPageSize);
  }

  getPaginatedHomeCompletedMatches(): any[] {
    const list = this.roundApiCompletedMatches || [];
    const start = (this.roundCompletedPage - 1) * this.homeMatchPageSize;
    return list.slice(start, start + this.homeMatchPageSize);
  }

  onHomeOngoingPageChange(event: { page: number }): void {
    this.roundOngoingPage = event.page;
  }

  onHomeUpcomingPageChange(event: { page: number }): void {
    this.roundUpcomingPage = event.page;
  }

  onHomeCompletedPageChange(event: { page: number }): void {
    this.roundCompletedPage = event.page;
  }

  getPaginatedFallbackOngoingMatches(): any[] {
    const list = this.ongoingMatches || [];
    const start = (this.fallbackOngoingPage - 1) * this.homeMatchPageSize;
    return list.slice(start, start + this.homeMatchPageSize);
  }

  getPaginatedFallbackUpcomingMatches(): any[] {
    const list = this.upcomingMatches || [];
    const start = (this.fallbackUpcomingPage - 1) * this.homeMatchPageSize;
    return list.slice(start, start + this.homeMatchPageSize);
  }

  getSidebarOngoingMatches(): any[] {
    if (this.sportType === 'taekwondo') {
      const roundList = this.roundApiOngoingMatches || [];
      const leagueList = this.ongoingMatches || [];
      const hasPlayers = (m: any): boolean => {
        if (!m) return false;
        return !!(
          m.playerADetail ||
          m.playerBDetail ||
          m.matchDetail?.playerADetail ||
          m.matchDetail?.playerBDetail ||
          m.playerAfullName ||
          m.playerBfullName ||
          m.playerAarabicFullName ||
          m.playerBarabicFullName ||
          m.matchDetail?.playerId_a ||
          m.matchDetail?.playerId_b
        );
      };
      // Right sidebar for taekwondo should reflect league-detail grouped API (can include multiple matches),
      // while round API is primarily for the left-side cards. Prefer whichever has more items.
      const roundHasPlayers = roundList.length > 0 && roundList.some(hasPlayers);
      const useRound = roundHasPlayers && leagueList.length === 0;
      this.debugOnce(
        `sidebar_ongoing_choose_${this.leagueId}`,
        {
          role: this.userRole || this.user?.role,
          roundCount: roundList.length,
          roundHasPlayers,
          leagueCount: leagueList.length,
          chosen: useRound ? 'roundApiOngoingMatches' : 'ongoingMatches',
          roundSample: roundList[0]
            ? {
              hasPlayerADetail: !!roundList[0]?.playerADetail,
              hasPlayerBDetail: !!roundList[0]?.playerBDetail,
              hasMD: !!roundList[0]?.matchDetail,
            }
            : null,
          leagueSample: leagueList[0]
            ? {
              hasPlayerADetail: !!leagueList[0]?.playerADetail,
              hasPlayerBDetail: !!leagueList[0]?.playerBDetail,
              hasMD: !!leagueList[0]?.matchDetail,
            }
            : null,
        }
      );
      if (useRound) return roundList;
      // Otherwise fall back to league-detail grouped list (works for individual_player).
      return leagueList;
    }
    return this.apiOngoingMatches || [];
  }

  getSidebarUpcomingMatches(): any[] {
    if (this.sportType === 'taekwondo') {
      const roundList = this.roundApiUpcomingMatches || [];
      const leagueList = this.upcomingMatches || [];
      const hasPlayers = (m: any): boolean => {
        if (!m) return false;
        return !!(
          m.playerADetail ||
          m.playerBDetail ||
          m.matchDetail?.playerADetail ||
          m.matchDetail?.playerBDetail ||
          m.playerAfullName ||
          m.playerBfullName ||
          m.playerAarabicFullName ||
          m.playerBarabicFullName ||
          m.matchDetail?.playerId_a ||
          m.matchDetail?.playerId_b
        );
      };
      const roundHasPlayers = roundList.length > 0 && roundList.some(hasPlayers);
      const useRound = roundHasPlayers && leagueList.length === 0;
      this.debugOnce(
        `sidebar_upcoming_choose_${this.leagueId}`,
        {
          role: this.userRole || this.user?.role,
          roundCount: roundList.length,
          roundHasPlayers,
          leagueCount: leagueList.length,
          chosen: useRound ? 'roundApiUpcomingMatches' : 'upcomingMatches',
        }
      );
      if (useRound) return roundList;
      return leagueList;
    }
    return this.apiUpcomingMatches || [];
  }

  onFallbackOngoingPageChange(event: { page: number }): void {
    this.fallbackOngoingPage = event.page;
  }

  onFallbackUpcomingPageChange(event: { page: number }): void {
    this.fallbackUpcomingPage = event.page;
  }

  /** Athletic getMatchesByLeagueDetail: line-up entries on the match. */
  getAthleticMatchPlayers(match: any): any[] {
    if (!match || !Array.isArray(match.players) || match.players.length === 0) {
      return [];
    }
    return match.players;
  }

  /** Display name from one players[] row (uses nested playerDetail when present). */
  getAthleticPlayerDisplayNameFromEntry(playerEntry: any): string {
    if (!playerEntry) {
      return '';
    }
    const detail = playerEntry.playerDetail || playerEntry;
    const lang = this.api.currentLanguage || 'en';
    if (lang === 'ar') {
      return String(detail.arabicFullName || detail.fullName || '').trim();
    }
    return String(detail.fullName || detail.arabicFullName || '').trim();
  }

  /** School label from one players[] row (schoolDetail.en / .ar). */
  getAthleticPlayerSchoolLabelFromEntry(playerEntry: any): string {
    const sd = playerEntry?.schoolDetail;
    if (!sd) {
      return '';
    }
    const lang = this.api.currentLanguage || 'en';
    return lang === 'en'
      ? String(sd.en || sd.ar || '').trim()
      : String(sd.ar || sd.en || '').trim();
  }

  getPlayerName(match: any, side: 'A' | 'B'): string {
    if (!match) return '';

    const sportType = match.sportType || match.matchDetail?.sportType || 'football';

    if (sportType === 'taekwondo' || sportType === 'athletic') {
      if (sportType === 'taekwondo') {
        const lang = this.api.currentLanguage || 'en';
        const md = match?.matchDetail || {};
        const winType = `${match?.winType || md?.winType || ''}`.toLowerCase();
        const isBlankName = (v: any): boolean => {
          const t = String(v ?? '').trim().toLowerCase();
          return !t || t === '--' || t === 'tbd';
        };

        // Prefer player detail names for taekwondo (all roles).
        // If firstName is only initials (e.g. "O"), fall back to fullName/arabicFullName so UI is meaningful.
        const pickFromDetail = (detail: any): string => {
          if (!detail) return '';
          const trim = (v: any) => String(v ?? '').trim();
          const isInitial = (v: any): boolean => {
            const t = trim(v);
            // treat 1-2 char tokens as initials (e.g. "O", "AM")
            return !!t && t.length <= 2;
          };

          if (lang === 'ar') {
            const first = trim(detail.arabicFullName);
            const fullAr = trim(detail.arabicFullName || detail.fullNameArabic);
            const fullEn = trim(detail.fullName);
            if (first && !isInitial(first)) return first;
            return fullAr || fullEn || first || '';
          }

          const firstEn = trim(detail.fullName);
          const fullEn = trim(detail.fullName);
          const fullAr = trim(detail.arabicFullName || detail.fullNameArabic);
          if (firstEn && !isInitial(firstEn)) return firstEn;
          return fullEn || fullAr || firstEn || '';
        };

        const aDetail = match?.playerADetail || md?.playerADetail || null;
        const bDetail = match?.playerBDetail || md?.playerBDetail || null;
        const aFromDetail = pickFromDetail(aDetail);
        const bFromDetail = pickFromDetail(bDetail);

        const sideHasNoName =
          side === 'A'
            ? isBlankName(match?.playerAfullName) &&
            isBlankName(match?.playerAarabicFullName) &&
            isBlankName(md?.playerAfullName) &&
            isBlankName(md?.playerAarabicFullName) &&
            isBlankName(match?.playerADetail?.fullName) &&
            isBlankName(match?.playerADetail?.arabicFullName) &&
            isBlankName(md?.playerADetail?.fullName) &&
            isBlankName(md?.playerADetail?.arabicFullName)
            : isBlankName(match?.playerBfullName) &&
            isBlankName(match?.playerBarabicFullName) &&
            isBlankName(md?.playerBfullName) &&
            isBlankName(md?.playerBarabicFullName) &&
            isBlankName(match?.playerBDetail?.fullName) &&
            isBlankName(match?.playerBDetail?.arabicFullName) &&
            isBlankName(md?.playerBDetail?.fullName) &&
            isBlankName(md?.playerBDetail?.arabicFullName);

        if (winType === 'bye' && sideHasNoName) {
          return 'BYE';
        }

        if (side === 'A') {
          if (aFromDetail) return aFromDetail;
          return lang === 'ar'
            ? (match.playerAarabicFullName || md?.playerAarabicFullName || match.playerADetail?.arabicFullName || md?.playerADetail?.arabicFullName || match.playerAfullName || md?.playerAfullName || match.playerADetail?.fullName || md?.playerADetail?.fullName || 'TBD')
            : (match.playerAfullName || md?.playerAfullName || match.playerADetail?.fullName || md?.playerADetail?.fullName || match.playerAarabicFullName || md?.playerAarabicFullName || match.playerADetail?.arabicFullName || md?.playerADetail?.arabicFullName || 'TBD');
        }
        if (bFromDetail) return bFromDetail;
        return lang === 'ar'
          ? (match.playerBarabicFullName || md?.playerBarabicFullName || match.playerBDetail?.arabicFullName || md?.playerBDetail?.arabicFullName || match.playerBfullName || md?.playerBfullName || match.playerBDetail?.fullName || md?.playerBDetail?.fullName || 'TBD')
          : (match.playerBfullName || md?.playerBfullName || match.playerBDetail?.fullName || md?.playerBDetail?.fullName || match.playerBarabicFullName || md?.playerBarabicFullName || match.playerBDetail?.arabicFullName || md?.playerBDetail?.arabicFullName || 'TBD');
      }

      // Athletic: legacy playerADetail, or getMatchesByLeagueDetail players[].playerDetail
      const playerDetail = side === 'A' ? (match.playerADetail || match.matchDetail?.playerADetail) : (match.playerBDetail || match.matchDetail?.playerBDetail);
      const lang = this.api.currentLanguage || 'en';
      if (playerDetail) {
        const fromDetail =
          lang === 'ar'
            ? String(playerDetail.arabicFullName || playerDetail.fullName || '').trim()
            : String(playerDetail.fullName || playerDetail.arabicFullName || '').trim();
        if (fromDetail) {
          return fromDetail;
        }
      }
      const players = Array.isArray(match.players) ? match.players : [];
      if (players.length > 0) {
        const names = players
          .map((p: any) => this.getAthleticPlayerDisplayNameFromEntry(p))
          .filter((n: string) => !!n);
        if (names.length > 0) {
          return names.join(', ');
        }
      }
      return '';
    } else {
      // For team sports, use team names
      const team = side === 'A' ? match.teamId_a : match.teamId_b;
      return team?.name ? this.api.fixTeamName(team.name) : '';
    }
  }

  private isTaekwondoWinnerResultApproved(match: any): boolean {
    const status = String(match?.resultStatus ?? match?.matchDetail?.resultStatus ?? '').trim().toLowerCase();
    return status === 'approved';
  }

  /** Template helper: true when this side is the approved winner (lead matches player id). */
  isTaekwondoWinnerSide(match: any, side: 'A' | 'B'): boolean {
    if (!match) return false;
    if (!this.isTaekwondoWinnerResultApproved(match)) return false;
    const lead = String(match?.lead ?? match?.matchDetail?.lead ?? '').trim();
    if (!lead) return false;
    const aId = String(match?.playerAId ?? match?.matchDetail?.playerId_a ?? '').trim();
    const bId = String(match?.playerBId ?? match?.matchDetail?.playerId_b ?? '').trim();
    if (side === 'A') return !!aId && lead === aId;
    return !!bId && lead === bId;
  }

  getWinnerName(match: any): string {
    if (!match) return '--';
    if (!this.isTaekwondoWinnerResultApproved(match)) return '--';
    const winnerId = match.lead;
    if (!winnerId) return '--';

    const playerAId = match.playerAId;
    const playerBId = match.playerBId;
    const isArabic = (this.api.currentLanguage || 'en') === 'ar';

    if (playerAId && winnerId === playerAId) {
      return isArabic ? (match.playerAarabicFullName || match.playerAfullName || '--') : (match.playerAfullName || match.playerAarabicFullName || '--');
    }

    if (playerBId && winnerId === playerBId) {
      return isArabic ? (match.playerBarabicFullName || match.playerBfullName || '--') : (match.playerBfullName || match.playerBarabicFullName || '--');
    }

    return '--';
  }

  getWinnerSchool(match: any): string {
    if (!match) return '--';
    if (!this.isTaekwondoWinnerResultApproved(match)) return '--';
    const winnerId = match.lead;
    if (!winnerId) return '--';

    if (match.playerAId && winnerId === match.playerAId) {
      return (match.playerASchool || '--');
    }

    if (match.playerBId && winnerId === match.playerBId) {
      return (match.playerBSchool || '--');
    }

    return '--';
  }

  getPlayerSchool(match: any, side: 'A' | 'B'): string {
    if (!match) return '';

    const sportType = match.sportType || match.matchDetail?.sportType || 'football';

    if (sportType === 'taekwondo' || sportType === 'athletic') {
      // For taekwondo rounds API, school can come directly as playerASchool/playerBSchool.
      if (sportType === 'taekwondo') {
        const directSchool = side === 'A' ? match.playerASchool : match.playerBSchool;
        if (typeof directSchool === 'string' && directSchool.trim().length > 0) {
          return directSchool.trim();
        }
      }

      // Athletic getMatchesByLeagueDetail: each competitor has schoolDetail (prefer over edu admin region label)
      if (sportType === 'athletic') {
        const players = Array.isArray(match.players) ? match.players : [];
        if (players.length > 0) {
          const lang = this.api.currentLanguage || 'en';
          const schoolLabels = players
            .map((p: any) => {
              const sd = p.schoolDetail;
              if (!sd) {
                return '';
              }
              return lang === 'en'
                ? String(sd.en || sd.ar || '').trim()
                : String(sd.ar || sd.en || '').trim();
            })
            .filter((s: string) => !!s);
          const unique = Array.from(new Set(schoolLabels)) as string[];
          if (unique.length === 1) {
            return unique[0];
          }
          if (unique.length > 1) {
            return unique.join(', ');
          }
        }
      }

      // For individual sports, get school from match's education admin details
      // For athletic API response, these are directly on the match object
      const lang = this.api.currentLanguage || 'en';
      if (match.subEducationAdminDetail) {
        return lang === 'en' ? match.subEducationAdminDetail.en : match.subEducationAdminDetail.ar;
      }
      if (match.educationAdminDetail) {
        return lang === 'en' ? match.educationAdminDetail.en : match.educationAdminDetail.ar;
      }

      // Fallback: try to get from player detail
      const playerDetail = match.singlePlayerDetail || (side === 'A' ? match.playerADetail : match.playerBDetail);
      if (playerDetail) {
        // Try to get school from subEducationAdminDetail
        if (match.subEducationAdminDetail) {
          return lang === 'en' ? match.subEducationAdminDetail.en : match.subEducationAdminDetail.ar;
        }
        if (match.educationAdminDetail) {
          return lang === 'en' ? match.educationAdminDetail.en : match.educationAdminDetail.ar;
        }
      }
      return '';
    } else {
      // For team sports, use team's school
      const team = side === 'A' ? match.teamId_a : match.teamId_b;
      const lang = this.api.currentLanguage || 'en';
      return lang === 'en' ? (team?.userId?.schoolId?.en || '') : (team?.userId?.schoolId?.ar || '');
    }
  }

  /**
   * Get sport info / athletic category for a match (e.g. "Running - 100m")
   * Used for individual sports like athletic in upcoming/ongoing game cards.
   */
  getSportInfo(match: any): string {
    if (!match) {
      return '--';
    }

    const detail = match.matchDetail || match;
    if (!detail) {
      return '--';
    }

    const sportName = detail.sportName || '';
    const trackCategory = detail.trackCategory || '';

    if (sportName && trackCategory) {
      return `${sportName} - ${trackCategory} M`;
    }

    if (sportName) {
      return sportName;
    }

    return '--';
  }

  getMatchLocation(match: any): string {
    if (!match) {
      return '';
    }
    const lang = this.api.currentLanguage || 'en';
    if (match.subEducationAdminDetail) {
      return lang === 'en' ? (match.subEducationAdminDetail.en || '') : (match.subEducationAdminDetail.ar || '');
    }
    if (match.educationAdminDetail) {
      return lang === 'en' ? (match.educationAdminDetail.en || '') : (match.educationAdminDetail.ar || '');
    }
    return lang === 'en' ? 'Riyadh' : 'الرياض';
  }

  getMatchCityDisplay(match: any): string {
    if (!match) return this.api.currentLanguage === 'en' ? 'Riyadh' : 'الرياض';
    const lang = this.api.currentLanguage || 'en';
    const city = match?.cityInfo || match?.matchDetail?.cityInfo;
    if (city) {
      return lang === 'en' ? (city.en || city.ar || 'Riyadh') : (city.ar || city.en || 'الرياض');
    }
    return this.getMatchLocation(match) || (lang === 'en' ? 'Riyadh' : 'الرياض');
  }

  getMatchFieldDisplay(match: any): string {
    if (!match) return '';
    const lang = this.api.currentLanguage || 'en';
    const field = match?.fieldInfo || match?.field_Info || match?.matchDetail?.fieldInfo || match?.matchDetail?.field_Info;
    if (!field) return '';
    return lang === 'en' ? (field.en || field.ar || '') : (field.ar || field.en || '');
  }

  getHomeTaekwondoDurationDisplay(match: any): string {
    const raw = Number(match?.duration || match?.matchDetail?.duration || 0);
    if (!Number.isFinite(raw) || raw <= 0) return '';

    // API may send duration as milliseconds OR as minutes (sometimes float like 6.5).
    // Heuristic: small numbers (and/or non-integers) are minutes; large integers are milliseconds.
    const isMinutesValue = raw < 10000; // 6.5 / 12 / 120 etc.
    const totalMinutes = isMinutesValue ? raw : raw / 60000;

    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '';

    const hours = Math.floor(totalMinutes / 60);
    const minsFloat = totalMinutes % 60;
    const minsInt = Math.floor(minsFloat);
    const hasFraction = Math.abs(minsFloat - minsInt) > 0.0001;
    const minsDisplay = hasFraction ? minsFloat.toFixed(1).replace(/\.0$/, '') : String(minsInt);

    return `${hours}:${minsDisplay}`;
  }

  /** Sidebar cards may miss item.sportType; fall back to current page sportType. */
  isSidebarTaekwondoMatch(item: any): boolean {
    const resolvedSportType = (item?.sportType || this.sportType || '').toString().toLowerCase();
    return resolvedSportType === 'taekwondo';
  }

  /** Sidebar cards may miss item.sportType; fall back to current page sportType. */
  isSidebarAthleticMatch(item: any): boolean {
    const resolvedSportType = (item?.sportType || this.sportType || '').toString().toLowerCase();
    return resolvedSportType === 'athletic';
  }

  getAllRefereeNames(refereeArray: any[] | null | undefined): string {
    if (!Array.isArray(refereeArray) || refereeArray.length === 0) return '';
    return refereeArray
      .map((ref) => (this.api.currentLanguage === 'en' ? ref?.fullName : ref?.fullNameArabic))
      .filter((name) => !!name)
      .join(', ');
  }

  getAllSelaMediaCoNames(selaMediaCoArray: any[] | null | undefined): string {
    if (!Array.isArray(selaMediaCoArray) || selaMediaCoArray.length === 0) return '';
    return selaMediaCoArray
      .map((ref) => (this.api.currentLanguage === 'en' ? ref?.fullName : ref?.fullNameArabic))
      .filter((name) => !!name)
      .join(', ');
  }

  getAllSelaCoNames(selaCoArray: any[] | null | undefined): string {
    if (!Array.isArray(selaCoArray) || selaCoArray.length === 0) return '';
    return selaCoArray
      .map((ref) => (this.api.currentLanguage === 'en' ? ref?.fullName : ref?.fullNameArabic))
      .filter((name) => !!name)
      .join(', ');
  }

  getAllTechnicalCoNames(technicalCoArray: any[] | null | undefined): string {
    if (!Array.isArray(technicalCoArray) || technicalCoArray.length === 0) return '';
    return technicalCoArray
      .map((ref) => (this.api.currentLanguage === 'en' ? ref?.fullName : ref?.fullNameArabic))
      .filter((name) => !!name)
      .join(', ');
  }

  getAllPlayGroundCoNames(playGroundCoArray: any[] | null | undefined): string {
    if (!Array.isArray(playGroundCoArray) || playGroundCoArray.length === 0) return '';
    return playGroundCoArray
      .map((ref) => (this.api.currentLanguage === 'en' ? ref?.fullName : ref?.fullNameArabic))
      .filter((name) => !!name)
      .join(', ');
  }

  getAllScouterNames(scouterArray: any[] | null | undefined): string {
    if (!Array.isArray(scouterArray) || scouterArray.length === 0) return '';
    return scouterArray
      .map((ref) => (this.api.currentLanguage === 'en' ? ref?.fullName : ref?.fullNameArabic))
      .filter((name) => !!name)
      .join(', ');
  }

  getTeamNameLines(teamName: string): string[] {
    if (!teamName) return [];

    // Split team name by common separators and create lines
    const name = this.api.fixTeamName(teamName);

    // Try to split by underscores, parentheses, and spaces for better formatting
    let processedName = name;

    // Split by underscores first
    const underscoreParts = processedName.split('_').filter(p => p.trim());

    // If we have multiple parts from underscores, use them
    if (underscoreParts.length > 1) {
      const lines: string[] = [];
      underscoreParts.forEach((part, index) => {
        const trimmed = part.trim();
        if (trimmed) {
          // Further split by spaces if part is long
          const spaceParts = trimmed.split(/\s+/);
          if (spaceParts.length > 2) {
            // Split long parts into multiple lines
            let currentLine = '';
            spaceParts.forEach((sp, spIndex) => {
              if (currentLine) {
                currentLine += ' ' + sp;
              } else {
                currentLine = sp;
              }

              if (currentLine.length > 25 || spIndex === spaceParts.length - 1) {
                lines.push(currentLine);
                currentLine = '';
              }
            });
          } else {
            lines.push(trimmed);
          }
        }
      });

      if (lines.length > 0) {
        return lines;
      }
    }

    // Fallback: split by spaces
    const parts = name.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    parts.forEach((part, index) => {
      if (currentLine) {
        currentLine += ' ' + part;
      } else {
        currentLine = part;
      }

      // Break line if it's long enough, contains U15, or is the last part
      if (currentLine.length > 25 || part.includes('U15') || index === parts.length - 1) {
        lines.push(currentLine);
        currentLine = '';
      }
    });

    // If no lines created, return the full name
    if (lines.length === 0) {
      return [name];
    }

    return lines;
  }

  /**
   * Initialize sport type filter array
   */
  initializeSportTypeFilter(): void {
    // For individual players, use playerSportType from profile API
    // Use sportsTypeList (includes athletic/taekwondo) but filter out "all"
    // and only show sports that the user has access to

    // Get playerSportType from user object (from profile API)
    const userSportTypes = this.user?.playerSportType || this.user?.sportType;

    if (this.authUser?.sportType && Array.isArray(this.authUser.sportType) && this.authUser.sportType.length > 0) {
      // Use sportType from authUser (which should be set from playerSportType)
      this.sporttypeArr = this.api.sportsTypeList
        .filter(s => s._id !== 'all' && this.authUser.sportType.includes(s._id));
    } else if (userSportTypes && Array.isArray(userSportTypes) && userSportTypes.length > 0) {
      // Use playerSportType from user object (from profile API)
      this.sporttypeArr = this.api.sportsTypeList
        .filter(s => s._id !== 'all' && userSportTypes.includes(s._id));
      // Update authUser with user's sportType for consistency
      if (!this.authUser.sportType) {
        this.authUser = { ...this.authUser, sportType: userSportTypes };
        this.storageService.setItem('auth-user', JSON.stringify(this.authUser));
      }
    } else {
      // If no sportType found, initialize with empty array
      this.sporttypeArr = [];
    }
  }

  /** Current user role (user.role or userRole). */
  getCurrentRole(): string {
    return (this.user?.role || this.userRole || '').toString();
  }

  /** True when sport is athletic or taekwondo (individual home page filter spec applies). */
  isAthleticOrTaekwondo(): boolean {
    return this.sportType === 'athletic' || this.sportType === 'taekwondo';
  }

  private educationLevelIdsAllowedByListsApi(): Set<string> {
    return new Set(
      (this.educationlevel || [])
        .map((l: any) => String(l?._id ?? l?.id ?? '').trim())
        .filter(Boolean)
    );
  }

  /**
   * getLeagueDetail must use an educationLevel _id returned by school/v1/lists for this sportType/gender.
   * Profile or other APIs may still hold an old id (e.g. football) — never send that for athletic/taekwondo.
   */
  private resolveAthleticTaekwondoEducationLevelForApi(candidate: string | null | undefined): string | undefined {
    // Taekwondo individual_player: always use getcoachfilter educationLevel (not school/v1/lists).
    if (this.isTaekwondoIndividualPlayer()) {
      return this.getTaekwondoIndividualPlayerCoachFilterEducationLevelId();
    }

    const id = candidate != null ? String(candidate).trim() : '';
    const allowed = this.educationLevelIdsAllowedByListsApi();
    if (allowed.size === 0) {
      return undefined;
    }
    if (id && allowed.has(id)) {
      return id;
    }
    const first = this.educationlevel?.[0];
    const fallback = first && String(first._id ?? first.id ?? '').trim();
    return fallback || undefined;
  }

  private applyAthleticTaekwondoEducationLevelClamp(obj: any): void {
    if (!this.isAthleticOrTaekwondo()) {
      return;
    }
    const resolved = this.resolveAthleticTaekwondoEducationLevelForApi(obj?.educationLevel);
    if (resolved) {
      obj.educationLevel = resolved;
    } else {
      delete obj.educationLevel;
    }
  }

  /** True when current user has team_manager role. */
  isTeamManager(): boolean {
    return this.userRole === 'team_manager' || this.user?.role === 'team_manager';
  }

  /** True when team_manager and sport type is athletic (athletic coach). */
  isTeamManagerAthletic(): boolean {
    return this.isTeamManager() && this.sportType === 'athletic';
  }

  /** True when team_manager and sport type is taekwondo (taekwondo coach). */
  isTeamManagerTaekwondo(): boolean {
    return this.isTeamManager() && this.sportType === 'taekwondo';
  }

  /**
   * Whether to restrict education level options using individual/v1/getcoachfilter.
   * Applies only for team_manager and individual_player in Taekwondo/Athletics so other roles remain unaffected.
   * When getcoachfilter returns data: [], education level list is cleared for these roles.
   */
  private shouldUseCoachFilterForEducationLevel(): boolean {
    const role = this.getCurrentRole();
    const isTeamManagerOrIndividualPlayer =
      role === 'team_manager' || role === 'coach' || role === 'individual_player';
    return isTeamManagerOrIndividualPlayer && this.isAthleticOrTaekwondo();
  }

  /** Roles that hide EduLevel, EduAdmin, SubEduAdmin, and gender (Taekwondo & Athletics spec). */
  private rolesHideEduAndGender(): string[] {
    return ['team_manager', 'individual_player', 'play_ground_co', 'worker', 'keeper'];
  }

  /**
   * Roles that hide Education Level only in Taekwondo/Athletics.
   * FC (play_ground_co), FTC (technical_co), Worker, Keeper, Reporting coordinator (sela_co) show Education level filter with U15/U18;
   * hidden for individual_player, sela_media_co.
   */
  private rolesHideEduLevelOnly(): string[] {
    return ['individual_player', 'sela_media_co'];
  }

  /** Roles that REMOVE sport type filter in Taekwondo/Athletics (per images). */
  private rolesRemoveSportType(): string[] {
    return ['play_ground_co', 'technical_co', 'worker', 'keeper', 'sela_co', 'sela_media_co'];
  }

  /** Roles that KEEP sport type and education level but REMOVE gender (referee, sela_reg_tech_co, sela_reg_co). */
  private rolesKeepSportTypeAndEduLevelHideGender(): string[] {
    return ['referee', 'sela_reg_tech_co', 'sela_reg_co'];
  }

  /** Athletics: roles that get sports category + track category filters with static list (per images). */
  private rolesAthleticStaticSportAndTrack(): string[] {
    return ['referee', 'play_ground_co', 'technical_co', 'worker', 'keeper', 'sela_co', 'sela_media_co', 'sela_reg_tech_co', 'sela_reg_co'];
  }

  /**
   * Check if filter button should be shown (individual home page filter spec).
   * Taekwondo: hide filter button only when role has no visible filters (e.g. FC now has education level with U15/U18).
   */
  shouldShowFilterButton(): boolean {
    // Taekwondo: hide filter button when role has no visible filters (sport type, edu level, gender all removed)
    if (this.sportType === 'taekwondo') {
      const role = this.getCurrentRole();
      if (this.rolesRemoveSportType().includes(role) && !this.shouldShowEducationLevelFilter()) {
        return false;
      }
    }

    const isPlayerAccount = this.userRole === 'individual_player' || this.user?.role === 'individual_player';
    // Individual_player + taekwondo: hide filter button (no filter for player on taekwondo homepage)
    if (isPlayerAccount && this.sportType === 'taekwondo') {
      return false;
    }
    // Individual_player + athletic: sport type + sports category + track category → show filter icon
    // Other roles and sports: show if any filter is visible
    return !this.areAllFiltersHidden();
  }

  /**
   * Check if sport type dropdown should be shown.
   * Per images: REMOVE sport type for play_ground_co, technical_co, worker, keeper, sela_co, sela_media_co in Taekwondo/Athletics.
   */
  shouldShowSportTypeDropdown(): boolean {
    if (this.isAthleticOrTaekwondo()) {
      const role = this.getCurrentRole();
      if (this.rolesRemoveSportType().includes(role)) {
        return false;
      }
    }
    // Get playerSportType from user object (from profile API)
    const userSportTypes = this.user?.playerSportType || this.user?.sportType;

    // Show sport type dropdown for individual_player role
    if (this.userRole === 'individual_player' || this.user?.role === 'individual_player') {
      if (this.authUser?.sportType && Array.isArray(this.authUser.sportType) && this.authUser.sportType.length > 0) {
        return true;
      }
      if (userSportTypes && Array.isArray(userSportTypes) && userSportTypes.length > 0) {
        return true;
      }
    }
    // Show for team_manager when athletic/taekwondo (they keep sport type per spec)
    if (this.isTeamManager() && this.isAthleticOrTaekwondo()) {
      return true;
    }
    // Show sport type dropdown if user has multiple sport types
    if (this.authUser?.sportType && Array.isArray(this.authUser.sportType) && this.authUser.sportType.length > 1) {
      return true;
    }
    if (userSportTypes && Array.isArray(userSportTypes) && userSportTypes.length > 1) {
      return true;
    }
    // Referee, sela_reg_tech_co, sela_reg_co KEEP sport type per images
    if (this.isAthleticOrTaekwondo() && this.rolesKeepSportTypeAndEduLevelHideGender().includes(this.getCurrentRole())) {
      return true;
    }
    return false;
  }

  /**
   * Check if gender filter should be shown (individual home page filter spec).
   * Taekwondo/Athletics per images: REMOVE/HIDE gender for all roles (referee, play_ground_co, technical_co, worker, keeper, sela_co, sela_media_co, sela_reg_tech_co, sela_reg_co, team_manager, individual_player).
   */
  shouldShowGenderFilter(): boolean {
    if (this.isAthleticOrTaekwondo()) {
      return false;
    }
    if (this.userRole === 'individual_player' || this.user?.role === 'individual_player') {
      return true;
    }
    return this.bothGenderOrNot;
  }

  /**
   * Check if education admin filter should be shown (individual home page filter spec).
   * Taekwondo/Athletics: hide for team_manager, individual_player, play_ground_co, worker, keeper;
   * keep for referee, technical_co, sela_co, sela_media_co, sela_reg_tech_co, sela_reg_co.
   */
  shouldShowEduAdminFilter(): boolean {
    if (this.isAthleticOrTaekwondo()) {
      const role = this.getCurrentRole();
      if (this.rolesHideEduAndGender().includes(role)) {
        return false;
      }
      return !!this.user && this.showEduAdminFilter && !this.form?.controls['eduAdminId']?.disabled;
    }
    if (!this.user) {
      return false;
    }
    return this.showEduAdminFilter && !this.form?.controls['eduAdminId']?.disabled;
  }

  /**
   * Check if sub education admin filter should be shown (individual home page filter spec).
   * Taekwondo/Athletics: hide for team_manager, individual_player, play_ground_co, worker, keeper;
   * keep for referee, technical_co, sela_co, sela_media_co, sela_reg_tech_co, sela_reg_co.
   */
  shouldShowSubEduAdminFilter(): boolean {
    if (this.isAthleticOrTaekwondo()) {
      const role = this.getCurrentRole();
      if (this.rolesHideEduAndGender().includes(role)) {
        return false;
      }
      return !!this.user && this.showSubEduAdminFilter && !this.form?.controls['subEduAdminId']?.disabled;
    }
    if (!this.user) {
      return false;
    }
    return this.showSubEduAdminFilter && !this.form?.controls['subEduAdminId']?.disabled;
  }

  /**
   * Check if office filter should be shown (individual home page filter spec).
   * Taekwondo/Athletics: same visibility as EduAdmin/SubEduAdmin (hide for team_manager, individual_player, play_ground_co, worker, keeper).
   */
  shouldShowOfficeFilter(): boolean {
    if (this.isAthleticOrTaekwondo()) {
      const role = this.getCurrentRole();
      if (this.rolesHideEduAndGender().includes(role)) {
        return false;
      }
      return !!this.user && this.showOfficeFilter && !this.form?.controls['officeId']?.disabled;
    }
    if (!this.user) {
      return false;
    }
    return (this.sportType === 'athletic' || this.sportType === 'taekwondo') && this.showOfficeFilter && !this.form?.controls['officeId']?.disabled;
  }

  /**
   * Check if sport name filter should be shown.
   * Athletics per images: show for team_manager, individual_player, and for referee/coordinator roles (referee, play_ground_co, technical_co, worker, keeper, sela_co, sela_media_co, sela_reg_tech_co, sela_reg_co) with static list.
   */
  shouldShowSportNameFilter(): boolean {
    if (this.sportType !== 'athletic') {
      return false;
    }
    const role = this.getCurrentRole();
    const isTeamManagerOrPlayer = role === 'team_manager' || role === 'individual_player';
    const isAthleticStaticRole = this.rolesAthleticStaticSportAndTrack().includes(role);
    return isTeamManagerOrPlayer || isAthleticStaticRole;
  }

  /** True when current role uses static list for sports category / track category (Athletics spec). */
  isAthleticRoleWithStaticFilters(): boolean {
    return this.sportType === 'athletic' && this.rolesAthleticStaticSportAndTrack().includes(this.getCurrentRole());
  }
  shouldShowFilter(): boolean {
    if (this.userRole != 'individual_player' || this.user?.role != 'individual_player') {
      return false;
    }
    const isAthleticOrTaekwondo = this.sportType === 'athletic' || this.sportType === 'taekwondo';
    return isAthleticOrTaekwondo;
  }
  /**
   * Check if weight and belt category filters should be shown (taekwondo only, for all user roles).
   * Does not affect regular process (athletic or other sports).
   */
  shouldShowWeightAndBeltFilter(): boolean {
    return this.sportType === 'taekwondo';
  }

  /** True when the selected sport name is "running" (used to show Track Category filter). */
  isRunningSelected(): boolean {
    const raw = this.form.get('sportName')?.value;
    if (!raw) return false;
    const arr = Array.isArray(raw) ? raw : [raw];
    return arr.some((s: any) => {
      const id = (s && (s._id || s.id || s)) ?? '';
      return String(id).toLowerCase() === 'running';
    });
  }

  /** Show Track Category: for team_manager/individual_player when running selected; for Athletics static-list roles always when sport name filter shown (per images). */
  shouldShowTrackCategoryFilter(): boolean {
    if (!this.shouldShowSportNameFilter()) {
      return false;
    }
    return this.isRunningSelected() || this.isAthleticRoleWithStaticFilters();
  }

  /** Update track category list and form when sport name changes (show 60/120/600 when running selected or static list for Athletics roles). */
  updateTrackCategoryForSportName(): void {
    if (this.sportType === 'athletic' && this.rolesAthleticStaticSportAndTrack().includes(this.getCurrentRole())) {
      this.trackCategoryArray = this.getStaticAthleticTrackCategoryList();
      return;
    }
    if (this.coachFilterData?.trackCategory?.length) {
      this.trackCategoryArray = this.coachFilterData.trackCategory.map(s => this.toTrackCategoryItem(s));
    } else if (
      (this.userRole === 'individual_player' || this.user?.role === 'individual_player') &&
      this.sportType === 'athletic' &&
      this.user?.trackCategory &&
      Array.isArray(this.user.trackCategory) &&
      this.user.trackCategory.length > 0
    ) {
      this.trackCategoryArray = this.user.trackCategory.map((s: string) => this.toTrackCategoryItem(s));
    } else {
      this.trackCategoryArray = [];
    }
  }

  /**
   * Check if all filters are hidden
   */
  areAllFiltersHidden(): boolean {
    const eduAdminVisible = this.shouldShowEduAdminFilter();
    const subEduAdminVisible = this.shouldShowSubEduAdminFilter();
    const officeVisible = this.shouldShowOfficeFilter();
    const genderVisible = this.shouldShowGenderFilter();
    const educationLevelVisible = this.shouldShowEducationLevelFilter();
    const sportTypeVisible = this.shouldShowSportTypeDropdown();
    const sportNameVisible = this.shouldShowSportNameFilter();
    const trackCategoryVisible = this.shouldShowTrackCategoryFilter();
    const weightBeltVisible = this.shouldShowWeightAndBeltFilter();

    return !eduAdminVisible && !subEduAdminVisible && !officeVisible && !sportTypeVisible && !sportNameVisible && !trackCategoryVisible && !weightBeltVisible && !genderVisible && !educationLevelVisible;
  }

  isSpecialRoleForFilters(): boolean {
    if (!this.user) {
      return false;
    }
    const specialRoles = ['play_ground_co', 'technical_co', 'sela_co', 'worker', 'keeper'];
    return specialRoles.includes(this.user.role);
  }

  /**
   * Check if education level filter should be shown (individual home page filter spec).
   * Taekwondo/Athletics per images: keep for team_manager, referee, sela_reg_tech_co, sela_reg_co;
   * remove for individual_player, play_ground_co, technical_co, worker, keeper, sela_co, sela_media_co.
   */
  shouldShowEducationLevelFilter(): boolean {
    if (this.isAthleticOrTaekwondo()) {
      if (!this.form || !this.user) {
        return false;
      }
      const role = this.getCurrentRole();
      if (this.rolesHideEduLevelOnly().includes(role)) {
        return false;
      }
      return !this.form.controls['educationLevel']?.disabled;
    }
    if (!this.form || !this.user) {
      return false;
    }
    if (this.isSpecialRoleForFilters() && this.sportType !== 'football') {
      return !this.form.controls['educationLevel']?.disabled;
    }
    return !this.form.controls['educationLevel']?.disabled && this.user?.role !== 'play_ground_co';
  }
  /**
   * Toggle filter box open/close
   */
  filterBtnClicked(): void {
    this.isFilterOpen = this.isFilterOpen == true ? false : true;
  }

  /**
   * Apply filters
   */
  applyFilters(): void {
    // Freeze Track Category column visibility based on applied filter state.
    this.appliedRunningSportEnable = !!this.runningSportEnable;
    // Reload league data with current filters
    // Gender and education level will be used in leagueDetail if needed
    // Force-refresh: bypass cooldown/signature guards so explicit Apply always hits APIs immediately.
    try {
      // Persist Home selections so Activities can default to the same filters.
      const trackVal = this.form?.get('trackCategory')?.value;
      if (trackVal && (Array.isArray(trackVal) ? trackVal.length > 0 : true)) {
        localStorage.setItem('trackCategory', JSON.stringify(trackVal));
      } else {
        localStorage.removeItem('trackCategory');
      }

      const weightVal = this.form?.get('weightClass')?.value;
      if (weightVal && (Array.isArray(weightVal) ? weightVal.length > 0 : true)) {
        // Activities uses weightCategory key.
        localStorage.setItem('weightCategory', JSON.stringify(weightVal));
      } else {
        localStorage.removeItem('weightCategory');
      }
    } catch {
      // ignore storage errors
    }
    this.resetLeagueDetailGuardsForRefresh();
    this.leagueDetail();
    // Keep filter open; do not auto-close.
  }

  /**
   * Reset all filter fields to initial state and reload league data without filters
   */
  resetFilters(): void {
    const wasEducationLevelDisabled = this.form.controls['educationLevel']?.disabled ?? false;
    this.form.patchValue({
      eduAdminId: '',
      subEduAdminId: '',
      officeId: '',
      genders: [],
      educationLevel: [],
      sportName: [],
      trackCategory: [],
      weightClass: '',
      beltLevel: ''
    }, { emitEvent: false });
    if (wasEducationLevelDisabled) {
      this.form.controls['educationLevel'].disable({ emitEvent: false });
    }
    // Taekwondo: filter API requires education level id (mandatory). Send user's id or first from list.
    if (this.sportType === 'taekwondo') {
      let eduId: string | null = null;
      if (this.user?.educationLevel?.length > 0) {
        const userEduLevel = this.user.educationLevel[0];
        eduId = typeof userEduLevel === 'string' ? userEduLevel : (userEduLevel?._id ?? userEduLevel?.id) ?? null;
      }
      if (!eduId && this.educationlevel?.length > 0) {
        const first = this.educationlevel[0];
        eduId = first?._id ?? first?.id ?? null;
      }
      const gender = this.user?.gender === 'girl' || this.user?.gender === 'female' ? 'girl' : 'boy';
      if (eduId) {
        this.getIndividualFilters(eduId, gender);
      }
    }
    // Reset Track Category column visibility to current selection (usually empty -> hidden).
    this.appliedRunningSportEnable = !!this.runningSportEnable;
    this.leagueDetail();
    //this.filterBtnClicked(); // Close filter box after reset
  }

  /**
   * Handle sport type change
   * When user is in Athletics/Taekwondo account and selects a regular sport (football, handball, basketball, volleyball),
   * redirect to regular home page. Does not affect regular users or when athletic/taekwondo is selected.
   */
  onChangeSport(event: any): void {
    const regularSportTypes = ['football', 'handball', 'basketball', 'volleyball'];
    const selectedSport = (event && typeof event === 'string') ? event.toLowerCase() : '';

    const isAthleticsOrTaekwondoAccount = (): boolean => {
      const auth = JSON.parse(this.storageService.getItem('auth-user') || '{}');
      const user = this.storageService.getUser();
      const sportTypes = auth?.sportType || user?.playerSportType || user?.sportType;
      if (!sportTypes) return false;
      const arr = Array.isArray(sportTypes) ? sportTypes : [sportTypes];
      return arr.some((s: string) => (s && String(s).toLowerCase()) === 'athletic' || (s && String(s).toLowerCase()) === 'taekwondo');
    };

    if (regularSportTypes.includes(selectedSport) && isAthleticsOrTaekwondoAccount()) {
      this.storageService.setItem('type', selectedSport);
      this.sportType = selectedSport;
      jQuery("body").attr("sport", selectedSport);
      this.fallbackFilterIconPath = `assets/images/${selectedSport}/filter_blue.svg`;
      this.router.navigate(['/home']);
      return;
    }

    const sportNormalized = (event && typeof event === 'string') ? event.toLowerCase() : event;

    // Immediately clear previous sport UI (prevents athletic cards lingering when switching to taekwondo with no data).
    // Also reset leagueDetail guards so the next call is not blocked by cooldown/signature.
    this.resetHomeLeagueStateForNewRequest();
    this.resetLeagueDetailGuardsForRefresh();

    this.storageService.setItem('type', sportNormalized);
    this.storageService.setItem('sportType', sportNormalized);
    this.sportType = sportNormalized;

    // Set body sport attribute so theme updates (e.g. Taekwondo → Athletic changes colours)
    jQuery("body").attr("sport", sportNormalized);

    // Update fallback icon path
    this.fallbackFilterIconPath = `assets/images/${sportNormalized}/filter_blue.svg`;

    // Persist active sport server-side so profile reload does not revert to array[0].
    this.api.putData(this.api.apiUrl.update, { currentSportType: sportNormalized }).subscribe();

    // Refresh coach filter data on sport change (getcoachfilter must hit whenever switching athletic <-> taekwondo).
    // Also clear previous dropdown data to avoid showing old sport options while the API loads.
    this.coachFilterData = null;
    this.sportNameArray = [];
    this.trackCategoryArray = [];
    this.runningSportEnable = false;
    this.appliedRunningSportEnable = false;
    this.appliedRunningInitialized = false;
    this.loadCoachFilter();

    // Hit profile API on sport type change so user data and popups (contract, etc.) are refreshed for the new sport
    this.loadProfile();

    // Reload league panel for the new sport (loadProfile alone may not re-trigger leagueDetail).
    setTimeout(() => this.leagueDetail(), 0);
  }

  /**
   * Get filter icon path based on current sport type
   */
  getFilterIconPath(): string {
    const validSportTypes = ['athletic', 'taekwondo'];
    const currentSportType = this.sportType || 'athletic';

    if (validSportTypes.includes(currentSportType)) {
      return `assets/images/${currentSportType}/filter_blue.svg`;
    }
    // Fallback to athletic if sport type is not recognized
    return 'assets/images/athletic/filter_blue.svg';
  }

  /**
   * Open sport type dropdown programmatically
   */
  openSportTypeDropdown(): void {
    // Check if sporttypeArr has items
    if (!this.sporttypeArr || this.sporttypeArr.length === 0) {
      console.warn('sporttypeArr is empty, cannot open dropdown');
      return;
    }

    // Use setTimeout to ensure ViewChild is available and DOM is ready
    setTimeout(() => {
      if (this.sportTypeSelect) {
        try {
          this.sportTypeSelect.open();
        } catch (error) {
          console.error('Error opening sportTypeSelect:', error);
          // Fallback: click the trigger element directly
          this.clickMatSelectTrigger();
        }
      } else {
        // Fallback: click the trigger element directly
        this.clickMatSelectTrigger();
      }
    }, 100);
  }

  /**
   * Fallback method to click mat-select trigger element
   */
  private clickMatSelectTrigger(): void {
    // Try multiple selectors to find the mat-select
    let matSelectElement = document.querySelector('#sportTypeSelect') as HTMLElement;
    if (!matSelectElement) {
      // Try finding by template reference
      matSelectElement = document.querySelector('mat-select[ng-reflect-name="sportTypeSelect"]') as HTMLElement;
    }
    if (!matSelectElement) {
      // Try finding any mat-select in the filter area
      const filterArea = document.querySelector('.filter_selection.position-relative');
      if (filterArea) {
        matSelectElement = filterArea.querySelector('mat-select') as HTMLElement;
      }
    }

    if (matSelectElement) {
      // Try to find and click the trigger
      const trigger = matSelectElement.querySelector('.mat-select-trigger') ||
        matSelectElement.querySelector('.mat-select-value') ||
        matSelectElement;
      if (trigger) {
        (trigger as HTMLElement).click();
      } else {
        // Direct click on mat-select element
        matSelectElement.click();
      }
    } else {
      console.warn('Could not find mat-select element to open');
    }
  }

  /**
   * Initialize gender dropdown
   * Show gender options according to logged-in user's gender
   */
  initGender(): void {
    if (!this.user) {
      return;
    }

    // Get gender from logged-in user
    const profileGender = this.user?.gender;

    // Show only the gender that matches the logged-in user
    if (profileGender == "boy") {
      this.genderArray = [{ _id: "boy", en: "Male", ar: "بنين" }];
    } else if (profileGender == "girl") {
      this.genderArray = [{ _id: "girl", en: "Female", ar: "بنات" }];
    } else {
      // Fallback: if gender is not specified, default to boy
      this.genderArray = [{ _id: "boy", en: "Male", ar: "بنين" }];
    }

    // Sync genderListForDropdown with genderArray (for compatibility)
    this.genderListForDropdown = [...this.genderArray];

    // Select the user's gender by default
    if (this.genderArray.length > 0) {
      const selectedGender = this.genderArray[0];
      if (this.useNgMultiForGender()) {
        // For ng-multiselect: patch with array of objects
        this.form.controls["genders"].patchValue([selectedGender], { emitEvent: false });
      } else {
        // For mat-select: patch with array of IDs
        this.form.controls["genders"].patchValue([selectedGender._id], { emitEvent: false });
      }
      // Mark gender as ready
      this.formControlsReady.gender = true;
      this.checkFormControlsReady();
      // Get education level for the selected gender
      this.getEducationLevel(selectedGender._id);
    }
  }

  /**
   * Get education level based on gender
   * Same logic as internal home component, adapted for mat-select
   */
  getEducationLevel = (genderType): void => {
    // Safety check: ensure user data is loaded
    if (!this.user) {
      return;
    }

    // Taekwondo individual_player: educationLevel from getcoachfilter only (not lists API).
    if (this.isTaekwondoIndividualPlayer()) {
      this.syncTaekwondoIndividualPlayerAfterCoachFilter();
      return;
    }

    let obj: any = {};
    // this.user.role == 'team_manager' ? obj.isHomeFilter = true : '';
    obj.role = this.user.role;
    obj.gender = this.user.gender == 'boy' ? 'boys' : this.user.gender == 'girl' ? 'girls' : '';
    obj.sportType = this.sportType;

    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((res: any) => {
      let allEducationLevels: any[] = [];

      if (genderType == "boy" || genderType == "boys") {
        allEducationLevels = [
          ...(res?.data?.data?.educationLevels?.boys?.primary || []),
          ...(res?.data?.data?.educationLevels?.boys?.secondary || []),
          ...(res?.data?.data?.educationLevels?.boys?.highSchool || []),
        ];
      } else {
        allEducationLevels = res?.data?.data?.educationLevels?.girls || [];
      }

      // Filter education levels by current sportType (same as internal home)
      this.educationlevel = allEducationLevels.filter((level: any) => {
        if (!level || !level.sportType) return false;
        const sportTypes = Array.isArray(level.sportType) ? level.sportType : [level.sportType];
        const matchesSportType = sportTypes.includes(this.sportType);

        if (!matchesSportType) {
          return false;
        }

        // For athletic / taekwondo in roles that are allowed all ages,
        // explicitly surface both U15 and U18 education levels (when they exist).
        const currentSportTypeLower = String(this.sportType || '').toLowerCase();
        const isAthleticOrTaekwondo =
          currentSportTypeLower === 'athletic' || currentSportTypeLower === 'taekwondo';

        if (isAthleticOrTaekwondo) {
          const levelName = (level.admin_en || level.admin_ar || level.en || level.ar || '').toUpperCase();
          const isU15 = levelName.includes('U15') || levelName.includes('15');
          const isU18 = levelName.includes('U18') || levelName.includes('18');
          // Only keep education levels that look like U15 or U18
          return isU15 || isU18;
        }

        // Regular behaviour for all other cases
        return matchesSportType;
      });

      // Ensure data has proper structure (format admin_en/admin_ar fields)
      this.educationlevel = this.educationlevel.map((level: any) => {
        const formattedLevel = { ...level };
        if (!formattedLevel.admin_en) {
          formattedLevel.admin_en = formattedLevel.en || formattedLevel.en_year || formattedLevel.name || '';
        }
        if (!formattedLevel.admin_ar) {
          formattedLevel.admin_ar = formattedLevel.ar || formattedLevel.ar_year || formattedLevel.name_ar || formattedLevel.admin_en || '';
        }
        if (!formattedLevel._id && formattedLevel.id) {
          formattedLevel._id = formattedLevel.id;
        }
        return formattedLevel;
      });

      // For team_manager/coach (Taekwondo/Athletics): when getcoachfilter returned data: [], show no education levels.
      if (this.shouldUseCoachFilterForEducationLevel() && !this.isTaekwondoIndividualPlayer()) {
        if (!this.coachFilterData?.educationLevel?.length) {
          this.educationlevel = [];
          this.educationLevelListForDropdown = [];
          this.form?.get('educationLevel')?.patchValue(null, { emitEvent: false });
          if (this.isAthleticOrTaekwondo()) {
            this.leagueDetail();
          }
          return;
        }
        const allowedIds = new Set(this.coachFilterData.educationLevel.map((e: any) => String(e._id || e.id || '')));
        this.educationlevel = this.educationlevel.filter((l: any) => l && allowedIds.has(String(l._id || l.id || '')));
      }
      // Sync educationLevelListForDropdown (for compatibility)
      this.educationLevelListForDropdown = [...this.educationlevel];

      // Priority 1: Override with saved education level if available
      // Note: savedFilters logic would go here if needed

      // Priority 2: Patch from user's educationLevel if available and role is allowed
      // But only if the user's education level matches the current sport type
      // Use array of full objects so ng-multiselect-dropdown displays the selected education level by default
      if (this.user?.educationLevel?.length > 0 && this.api?.allowedRolesForEduLevels.includes(this.user.role)) {
        // Handle both string and object formats
        const userEduLevelId = typeof this.user.educationLevel[0] === 'string'
          ? this.user.educationLevel[0]
          : (this.user.educationLevel[0]?._id || this.user.educationLevel[0]);

        const matchedEduLevel = this.educationlevel.find(
          (item: any) => String(item._id ?? item.id ?? '') === String(userEduLevelId ?? '')
        );
        if (matchedEduLevel) {
          const valueToSet = [matchedEduLevel];
          if (this.form.controls["educationLevel"].disabled) {
            this.form.controls["educationLevel"].setValue(valueToSet, { emitEvent: false });
          } else {
            this.form.controls["educationLevel"].patchValue(valueToSet, { emitEvent: false });
          }
        } else if (this.educationlevel.length > 0) {
          // If user's education level not found (might be for different sport), use first available
          const valueToSet = [this.educationlevel[0]];
          if (this.form.controls["educationLevel"].disabled) {
            this.form.controls["educationLevel"].setValue(valueToSet, { emitEvent: false });
          } else {
            this.form.controls["educationLevel"].patchValue(valueToSet, { emitEvent: false });
          }
        }
      } else if (this.educationlevel.length > 0) {
        // Priority 3: Default to first education level so it displays selected by default
        const valueToSet = [this.educationlevel[0]];
        if (this.form.controls["educationLevel"].disabled) {
          this.form.controls["educationLevel"].setValue(valueToSet, { emitEvent: false });
        } else {
          this.form.controls["educationLevel"].patchValue(valueToSet, { emitEvent: false });
        }
      }

      // Taekwondo: when education level is set, load weight and belt from individual/v1/filters
      if (this.sportType === 'taekwondo' && this.educationlevel?.length > 0) {
        const eduVal = this.form?.get('educationLevel')?.value;
        const eduId = Array.isArray(eduVal) && eduVal.length > 0
          ? (eduVal[0]?._id ?? eduVal[0])
          : (eduVal?._id ?? eduVal);
        const genderVal = this.form?.get('genders')?.value;
        const gender = Array.isArray(genderVal) && genderVal.length > 0
          ? (genderVal[0]?._id ?? genderVal[0])
          : (genderVal?._id ?? genderVal ?? this.user?.gender ?? 'boy');
        if (eduId && gender) {
          this.getIndividualFilters(eduId, gender);
        } else {
          this.weightCategoryListFromApi = [];
          this.beltColorsListFromApi = [];
        }
      }

      if (this.isAthleticOrTaekwondo()) {
        this.leagueDetail();
      }
    }, () => {
      if (this.isAthleticOrTaekwondo()) {
        this.leagueDetail();
      }
    });
  };

  /**
   * Fetch weight categories and belt colors from individual/v1/filters for Taekwondo.
   * Education level id is mandatory in the API params — never send null/empty.
   */
  getIndividualFilters(educationLevelId: string, gender: string): void {
    const eduId = (educationLevelId && String(educationLevelId).trim()) || null;
    if (!eduId || this.sportType !== 'taekwondo') {
      this.weightCategoryListFromApi = [];
      this.beltColorsListFromApi = [];
      return;
    }
    const genderParam = (gender === 'girl' || gender === 'female') ? 'girl' : 'boy';
    const obj: any = { gender: genderParam };
    obj.educationLevel = eduId; // Mandatory: always send non-null education level id

    // Also send logged-in user context so filters can be constrained
    // per coach/team-manager requirements.
    const loggedInUser = this.storageService.getUser();
    if (loggedInUser && loggedInUser._id) {
      obj.userId = loggedInUser._id;
    }
    // Prefer explicit stored userRole, fallback to user.role
    const role = this.userRole || loggedInUser?.role || this.user?.role;
    if (role) {
      obj.role = role;
    }
    this.api.getData(this.api.apiUrl.individualFilters, obj).subscribe((res: any) => {
      let weightList: any[] = [];
      if (res?.status === 200 && res?.data) {
        if (Array.isArray(res.data.Weight)) {
          weightList = res.data.Weight;
        } else if (Array.isArray(res.data.weightCategories)) {
          weightList = res.data.weightCategories;
        } else if (res.data.weightCategory && Array.isArray(res.data.weightCategory)) {
          weightList = res.data.weightCategory;
        } else if (Array.isArray(res.data)) {
          weightList = res.data;
        }
      }
      // Normalize for dropdown: { id, en, ar } (filter out null category)
      // Use the same short label that is shown on the league card (weightCategroy),
      // so the web filter matches the mobile "U 29KG" style instead of the long
      // "more than ... kg" description from weightEnglish/weightArabic.
      this.weightCategoryListFromApi = weightList
        .filter((item: any) => item && (item.weightCategroy || item.weightCategory))
        .map((item: any) => ({
          id: item.weightCategroy || item.weightCategory,
          en: item.weightCategroy || item.weightCategory || '',
          ar: item.weightCategroy || item.weightCategory || ''
        }));
      const beltColors = (res?.status === 200 && res?.data?.beltColors && Array.isArray(res.data.beltColors))
        ? res.data.beltColors
        : [];
      this.beltColorsListFromApi = beltColors;
      // Taekwondo default:
      // - individual_player: auto-select weight from profile when possible
      // - else: auto-select first weight category
      const prevWeightVal = this.form?.get('weightClass')?.value;
      const hadWeightSelected = Array.isArray(prevWeightVal) ? prevWeightVal.length > 0 : !!prevWeightVal;
      this.applyTaekwondoIndividualPlayerWeightFromCoachFilter();
      const profileWeight = this.getProfileTaekwondoWeightId();
      const matched = profileWeight
        ? (this.weightCategoryListFromApi || []).find((w: any) => String(w?.id || '').trim() === String(profileWeight).trim())
        : null;
      const weightToApply =
        matched ||
        (this.isTaekwondoIndividualPlayer() && this.coachFilterData?.weightCategory?.length
          ? { id: String(this.coachFilterData.weightCategory[0]), en: String(this.coachFilterData.weightCategory[0]), ar: String(this.coachFilterData.weightCategory[0]) }
          : null) ||
        (this.weightCategoryListFromApi?.[0] ?? null);
      if (weightToApply && !this.form?.get('weightClass')?.value) {
        this.form?.get('weightClass')?.patchValue([weightToApply], { emitEvent: false });
      } else if (!weightToApply) {
        this.form?.get('weightClass')?.patchValue(null, { emitEvent: false });
      }
      this.form?.get('beltLevel')?.patchValue(null, { emitEvent: false });

      // Ensure getLeagueDetail includes weightClass by refreshing once after we auto-apply it.
      const appliedWeight = this.form?.get('weightClass')?.value;
      const hasAppliedWeight = Array.isArray(appliedWeight) ? appliedWeight.length > 0 : !!appliedWeight;
      if ((!hadWeightSelected || this.isTaekwondoIndividualPlayer()) && hasAppliedWeight && this.shouldShowWeightAndBeltFilter()) {
        const wItem = Array.isArray(appliedWeight) ? appliedWeight[0] : appliedWeight;
        const appliedId = String(wItem?.id ?? wItem?._id ?? wItem ?? '');
        const key = `${eduId}|${gender}|${appliedId}`;
        if (appliedId && this.lastTaekwondoWeightAutoApplyKey !== key) {
          this.lastTaekwondoWeightAutoApplyKey = key;
          this.leagueDetail();
        }
      }
    }, () => {
      this.weightCategoryListFromApi = [];
      this.beltColorsListFromApi = [];
      this.form?.get('weightClass')?.patchValue(null, { emitEvent: false });
      this.form?.get('beltLevel')?.patchValue(null, { emitEvent: false });
    });
  }

  /**
   * Handle gender selection
   * Handle ng-multiselect events for gender dropdown
   */
  onGenderSelect = (event: any, type): void => {
    // For ng-multiselect, event is the selected/deselected item object
    // The form control value is automatically updated by ng-multiselect

    // Clear education level selection when gender changes
    this.form.controls["educationLevel"].patchValue(null, { emitEvent: false });

    // Get current selected genders from form control
    const selectedGenders = this.form.controls["genders"].value;

    // If we have selected genders, use the first one to get education levels
    // (or handle multiple genders based on API requirements)
    if (selectedGenders && Array.isArray(selectedGenders) && selectedGenders.length > 0) {
      const firstGender = selectedGenders[0];
      const genderId = firstGender?._id || firstGender;
      this.getEducationLevel(genderId);
    } else if (selectedGenders && typeof selectedGenders === 'object' && selectedGenders._id) {
      // Handle single object format
      this.getEducationLevel(selectedGenders._id);
    } else if (selectedGenders) {
      // Handle string format
      this.getEducationLevel(selectedGenders);
    }
    // Note: publishSharedFilters() would go here if shared filters service is used
  };

  /**
   * Handle education level selection/deselection
   */
  onEducationLevelSelect = (event: any, type: string): void => {
    // For mat-select, the form control is already updated via formControlName binding
    // Filter is applied when user clicks "Apply Filter" button
    // No additional action needed here
  };



  /**
   * Determine if educationLevel should use ng-multiselect
   * Similar to personal-information-popup component
   */
  useNgMultiForEducation(): boolean {
    const roles = ['referee', 'sela_media_co', 'sela_reg_tech_co', 'technical_co', 'sela_co', 'sela_reg_co', 'scouter', 'worker', 'keeper', 'team_manager', 'coach', 'individual_player'];
    return roles.includes(this.user?.role);
  }

  /**
   * Determine if gender should use ng-multiselect
   * Similar to education level pattern
   */
  useNgMultiForGender(): boolean {
    const roles = ['referee', 'sela_media_co', 'sela_reg_tech_co', 'technical_co', 'sela_co', 'sela_reg_co', 'scouter', 'worker', 'keeper', 'team_manager', 'coach', 'individual_player'];
    return roles.includes(this.user?.role);
  }

  /**
   * Sync ng-multiselect selected items from current form control value
   * Similar to personal-information-popup component
   */
  private initEducationNgModelFromForm(): void {
    if (!this.useNgMultiForEducation()) {
      return; // Only needed for ng-multiselect
    }
    const ctrl = this.form.get('educationLevel');
    if (!ctrl) { return; }
    const val = ctrl.value;

    // Handle different value formats
    let items: any[] = [];
    if (Array.isArray(val)) {
      // If form control has array of objects, use them directly
      items = val.filter((item: any) => item && (item._id || typeof item === 'object'));
    } else if (val) {
      // If form control has single value (ID or object), find matching item
      if (typeof val === 'string') {
        // It's an ID, find the matching object
        const found = this.educationLevelListForDropdown.find((x: any) => x?._id === val);
        if (found) items = [found];
      } else if (val._id) {
        // It's an object, use it directly
        items = [val];
      }
    }

    this.educationLevelNgModel = items;
  }

  /**
   * Sync gender ng-multiselect selected items from current form control value
   */
  private initGenderNgModelFromForm(): void {
    if (!this.useNgMultiForGender()) {
      return; // Only needed for ng-multiselect
    }
    const ctrl = this.form.get('genders');
    if (!ctrl) { return; }
    const val = ctrl.value;

    // Handle different value formats
    let items: any[] = [];
    if (Array.isArray(val)) {
      // If form control has array of objects, use them directly
      items = val.filter((item: any) => item && (item._id || typeof item === 'object'));
    } else if (val) {
      // If form control has single value (ID or object), find matching item
      if (typeof val === 'string') {
        // It's an ID, find the matching object
        const found = this.genderListForDropdown.find((x: any) => x?._id === val);
        if (found) items = [found];
      } else if (val._id) {
        // It's an object, use it directly
        items = [val];
      }
    }

    this.genderNgModel = items;
  }

  /**
   * Get formatted sport name for display
   */
  getSportNameText(sportName: string): string {
    if (!sportName) return '--';

    const sportNameMap: any = {
      'running': this.api.currentLanguage === 'en' ? 'Running' : 'الجري',
      'long jump': this.api.currentLanguage === 'en' ? 'Long jump' : 'الوثب الطويل',
      'shot put': this.api.currentLanguage === 'en' ? 'Shot put' : 'دفع الجلة',
      // 'high jump': this.api.currentLanguage === 'en' ? 'High jump' : 'الوثب العالي',
      // 'discus throw': this.api.currentLanguage === 'en' ? 'Discus throw' : 'رمي القرص',
      // 'javelin throw': this.api.currentLanguage === 'en' ? 'Javelin throw' : 'رمي الرمح'
    };

    // Convert to lowercase for matching
    const lowerSportName = sportName.toLowerCase();
    return sportNameMap[lowerSportName] || sportName;
  }

  /**
   * Get formatted track category for display
   */
  getTrackCategoryText(trackCategory: string | null): string {
    if (!trackCategory || trackCategory === null || trackCategory === '') {
      return '--';
    }
    return `${trackCategory} M`;
  }

  /**
   * Get participant name based on current language
   */
  getParticipantName(participant: any): string {
    if (!participant) return '--';
    return this.api.currentLanguage === 'en'
      ? (participant.fullName || '--')
      : (participant.arabicFullName || participant.fullName || '--');
  }

  /**
   * Get participant image source based on profile gender
   * Uses profile gender from API (boy/girl) to determine placeholder icon
   */
  getParticipantImageSrc(participant: any): string {
    if (participant?.profileImage?.thumbnail) {
      return participant.profileImage.thumbnail;
    }

    // Use gender from profile API (this.user.gender) instead of participant gender
    const profileGender = this.user?.gender || 'boy';
    return profileGender === 'boy' ? this.api.malePlaceholder : this.api.femalePlaceholder;
  }

}
