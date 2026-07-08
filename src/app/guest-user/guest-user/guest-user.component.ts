import { Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone, AfterViewInit, ChangeDetectorRef, Inject, LOCALE_ID } from '@angular/core';
import { MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { TableCommonModel } from '../../shared/models/table.common.model';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { Options } from '@angular-slider/ngx-slider';
import { checkStatus, parseMatchStartToMillis } from '../../app.helpers';
import { DatepickerOptions } from 'ng2-datepicker';
import { forkJoin } from 'rxjs';
import { CalendarOptions } from '@fullcalendar/core';
import { DatePipe, formatNumber } from '@angular/common';
import timeGrigPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import dayGridPlugin from '@fullcalendar/daygrid';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Subscription } from 'rxjs';
declare var jQuery: any;

@Component({
  selector: 'app-guest-user',
  templateUrl: './guest-user.component.html',
  styleUrls: ['./guest-user.component.css']
})
export class GuestUserComponent implements AfterViewInit, OnInit, OnDestroy {
  private readonly defaultAthleticCategoryArray: any[] = [
    { _id: 'running', en: 'Running', ar: 'ركض' },
    { _id: 'shot put', en: 'Shotput', ar: 'دفع الجلة' },
    { _id: 'long jump', en: 'Long Jump', ar: 'الوثب الطويل' },
  ];
  private readonly defaultRunningCategoryArray: any[] = [
    { _id: '60', en: '60 M', ar: '60 م' },
    { _id: '120', en: '120M', ar: '120 م' },
    { _id: '600', en: '600M', ar: '600 م' },
  ];
  allDateOriinal: any;
  popupLeft = 0;
  popupTop = 0;
  calendarPopup: any;
  popupVisible = false;
  athleticRightOngoingMatches: any[] = [];
  athleticRightUpcomingMatches: any[] = [];
  athleticRightCompletedMatches: any[] = [];
  guestTaekwondoRightOngoingMatches: any[] = [];
  guestTaekwondoRightUpcomingMatches: any[] = [];
  guestTaekwondoRightCompletedMatches: any[] = [];
  calendarOptions: CalendarOptions = {
    displayEventTime: false,
    initialView: 'dayGridMonth',
    selectable: true,
    plugins: [dayGridPlugin, timeGrigPlugin, interactionPlugin],
    dayMaxEventRows: true, // for all non-TimeGrid views
    views: {
      timeGrid: {
        dayMaxEventRows: 0, // adjust to 6 only for timeGridWeek/timeGridDay
      },
    },
    events: [
      {
        title: 'abc',
        start: '02-06-2024',
        color: 'red',
      },
    ],
    dateClick: (event) => {
      this.dateClick1(event.dateStr);
    },
  };
  selectedTab: any = 'GENERAL';
  leagueStageStatus: any;
  gameStatus: any;
  educationLevelGirllist: any[];
  educationLevelBoyslist: any[];
  userData: any;
  form: FormGroup;
  viewType = 'gallery';
  setStatus: boolean = false;
  myModel;
  data: any;
  isFilterOpen: boolean = false;
  forceGeneralGroupingFirstClick: boolean = false;
  timerData: any = [];
  /** Single league for guest banner/cards; use null when none (not [] — [] is truthy and breaks *ngIf). */
  leagueData: any = null;
  /** Bumps when league banner data changes so the banner component can be recreated. */
  leagueBannerRefreshKey = 0;
  dropdownSettings = {};
  dropdownSettings2 = {};
  athleticCategoryArray: any[] = [...this.defaultAthleticCategoryArray];
  runningCategoryArray: any[] = [...this.defaultRunningCategoryArray];
  guestAthleticCoachFilterData: { sportName?: string[]; trackCategory?: string[] } | null = null;
  //athleticCategoryDropdownSettings: any = {};
  runningCategoryDropdownSettings: any = {};
  athleticRunningCategoryEnabled = false;
  weightCategoryListFromApi: any[] = [];
  weightCategoryDropdownSettings: any = {};
  genderDropdownSetting: { singleSelection: boolean; idField: string; textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean; noDataAvailablePlaceholderText: string; };
  edulevelDropdownSetting = {};
  leagueStatusSettings: {
    singleSelection: boolean; idField: string;
    textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean;
  };
  /** Guest field filter: single-select + search (same widget family as education admin / game status). */
  fieldDropdownSettings: any = {};
  athleticCategoryDropdownSettings: {
    singleSelection: boolean; idField: string;
    textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean;
  };
  // Backward-compatible alias used by template for athletic running track column visibility.
  get appliedRunningSportEnable(): boolean {
    return this.athleticRunningCategoryEnabled;
  }
  sportType: string = 'football';

  options: DatepickerOptions = {
    format: 'MM/dd/yyyy', // date format to display in input
    placeholder: this.api.currentLanguage == "en" ? 'Select Start Date' : 'اختر تاريخ البدء',
  };
  @ViewChild('search', { static: false }) searchElementRef: ElementRef;
  @ViewChild('schoolSelect', { static: false }) schoolSelect: MatSelect;
  @ViewChild('calendarContainer', { static: false }) calendarContainer: ElementRef;
  public ongoingDataList: any;
  genderArray: any = [];
  public upcomingDataList: any;
  public completedDataList: any;
  public sportsTypeByStorage: any;
  public myTeam: any;
  groupArrangementData: any;
  sportsTypeList: { _id: string; ar: string; en: string; }[];
  eduArray: any;
  eduArrayAll: any;
  subEduArray: any;
  offices: any;
  leagueStage: { _id: string; en: string; ar: string; }[];
  publicTeamMatches: any;
  leagueId: any;
  fieldsArray: any[] = [];
  fieldsArrayAll: any[] = [];
  resultTableArray: any;
  allGroups: any[] = [];
  athleticParticipants: any[] = [];
  athleticQualifierGroups: any[] = [];
  /** Flat rows from `individualGetMatchesByLeagueId` — guest athletic avoids school `teamMatchesOfGroup`. */
  guestAthleticQualifierMatchRows: any[] = [];
  athleticQualifierActiveGroupIndex: number = 0;
  athleticQualifierActiveGroupId: string = '';
  groupId: any;
  activeGroupIndex: number = 0;

  // School dropdown properties (similar to register component)
  schoolArray: any[] = [];
  schoolArrayAll: any[] = [];
  public schoolIdSearch: FormControl = new FormControl();
  public athleticPlayerSearch: FormControl = new FormControl();
  athleticPlayerOptions: Array<{ _id: string; fullName: string; arabicFullName: string }> = [];
  athleticPlayerOptionsAll: Array<{ _id: string; fullName: string; arabicFullName: string }> = [];
  public taekwondoPlayerSearch: FormControl = new FormControl();
  taekwondoPlayerOptions: Array<{ _id: string; fullName: string; arabicFullName: string }> = [];
  taekwondoPlayerOptionsAll: Array<{ _id: string; fullName: string; arabicFullName: string }> = [];
  private guestAthleticPlayerListRequestSeq = 0;
  private guestTaekwondoPlayerListRequestSeq = 0;
  schoolPageNo = 0;
  schoolIsLoading = false;
  schoolIsLastPage = false;
  schoolTotalCount = 0;
  private subscriptions: Subscription[] = [];

  /**
   * Current stage selection on guest home:
   * - GROUPING_STAGE → standings table (groups)
   * - FINAL_KNOCKOUT → city league general final knockout rounds
   */
  selectedStage: 'GROUPING_STAGE' | 'FINAL_KNOCKOUT' | 'KNOCKOUT' = 'GROUPING_STAGE';

  /**
   * FINAL_KNOCKOUT inline view (round tabs + games cards)
   * shown under "City league general final knockout" on guest home.
   */
  knockoutRounds: any[] = [];
  /** After `leagueGroupsKnockout` responds (avoids flashing empty state while rounds load). */
  knockoutRoundsFetchCompleted = false;
  firstClickRegionalLeague: boolean = false;
  /** After `teamMatchesOfGroupKnockout` responds for the current round (avoids flashing while matches load). */
  knockoutMatchesFetchCompleted = false;
  knockoutRoundId: string | null = null;
  knockoutMatchTime: string | null = null;
  knockoutOngoingMatches: any[] = [];
  knockoutUpcomingMatches: any[] = [];
  knockoutCompletedMatches: any[] = [];
  knockoutCurrentTab: 'games' = 'games';
  /** Pagination for guest final knockout match lists (same UI as regular process).
   * Show 3 cards per page to match UI requirement.
   */
  knockoutPageSize = 3;
  knockoutOngoingPage = 1;
  knockoutUpcomingPage = 1;
  knockoutCompletedPage = 1;
  athleticGroupCardPageSize = 3;
  athleticGroupCardPage = 1;
  /** Same as internal: leagueType API response when FINAL_KNOCKOUT is selected */
  leagueTypeData: any;
  /** Same as internal: teamMatchOfLeagues API response (onGoing/upcoming) when FINAL_KNOCKOUT */
  teamMatchesOfLeague: any;
  // Track expanded team names
  expandedTeamNames: Set<string> = new Set();

  // Track expanded school names
  expandedSchoolNames: Set<string> = new Set();
  // Track expanded education admin names
  expandedEducationAdminNames: Set<string> = new Set();

  options1: DatepickerOptions = {
    format: 'MM/dd/yyyy', // date format to display in input
    placeholder: this.api.currentLanguage == 'en' ? 'League start date' : 'اختر تاريخ بدء الدوري',
  };
  selectedLeagueType: any;
  /** Football city-stage (GENERAL/ELITE) should not be overridden by async leagueType response after user clicks stage tab. */
  private guestFootballStageLockedByUser = false;
  private guestFootballStageLockLeagueId: string | null = null;
  /** UI pin for football city-stage buttons (GENERAL/ELITE) to avoid visual stage flipping after user click. */
  private guestFootballUiPinnedStage: 'GROUPING_STAGE' | 'FINAL_KNOCKOUT' | null = null;
  /** Tracks which league id last synced `selectedLeagueType` from the server (avoids clobbering tab on leagueDetail refresh). */
  private lastGuestLeagueIdForSelectedType: string | null = null;
  /** First load should follow singlePublicLeague response until user changes league/stage buttons. */
  private guestLeagueSelectionTouchedByUser = false;
  private guestLeagueTypesLoaded = false;
  private guestAvailableLeagueTypes: Set<string> = new Set();
  /** Football guest: `enableRegionalButton` from singlePublicLeague (true = City/Regional tab enabled). */
  guestFootballEnableRegionalButton = false;
  /** Football guest: `enableKnockoutButton` from singlePublicLeague (true = Elite tab enabled). */
  guestFootballEnableEliteButton = false;
  /** Deduplicate identical in-flight guest leagueDetail requests (same payload). */
  private guestLeagueDetailInFlightCallbacks: Map<string, Array<(res: any) => void>> = new Map();

  // options2: DatepickerOptions = {
  //   format: 'MM/dd/yyyy', // date format to display in input
  //   placeholder: this.api.currentLanguage == 'en' ? 'League end date' : 'تاريخ انتهاء الدوري',
  // };

  /** Set on 1st General tab tap; 2nd tap on same league navigates (leagueDetail may change leagueType). */
  private guestGeneralInnerArmLeagueId: string | null = null;
  /** Set on 1st Regional tab tap; 2nd tap on same league navigates to regional page. */
  private guestRegionalInnerArmLeagueId: string | null = null;
  /** Set on 1st Elite tab tap; 2nd tap on same league navigates to elite page. */
  private guestEliteInnerArmLeagueId: string | null = null;
  /** After tab switch + singlePublicLeague, navigate to inner league page when armed. */
  private guestPendingLeagueNav: 'generalLeague' | 'eliteLeague' | null = null;
  /** Latest `singlePublicLeague` rows — used to resolve GENERAL vs ELITE league ids. */
  private guestSinglePublicLeagueRows: any[] = [];
  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private datePipe: DatePipe,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    @Inject(LOCALE_ID) private locale: string) {
    this.ongoingDataList = new TableCommonModel();
    this.upcomingDataList = new TableCommonModel();
    this.completedDataList = new TableCommonModel();
    this.publicTeamMatches = new TableCommonModel();
    this.myModel = new TableCommonModel();
    this.form = this.fb.group({
      fieldId: [[]],
      educationAdmin: [''],
      subEduAdminId: [''],
      // officeId: [''],
      genders: [''],
      educationLevelMale: [''],
      educationLevelFemale: [''],
      // leagueStage: [''].,
      gameStatus: [''],
      schoolId: [''],
      athleticPlayerId: [''],
      taekwondoPlayerId: [],
      athleticCategory: [''],
      runningCategory: [''],
      weightClass: [],
      // leagueDate: [''],

    });
  }

  ngOnInit(): void {
    console.log('latest build')
    this.userData = this.storageService.getUser();
    this.sportsTypeByStorage = this.storageService.getItem('type')
    this.sportsTypeList = this.api.sportsTypeListGuest;
    this.sportType = String(this.storageService.getItem('type') || '').trim().toLowerCase();
    this.ensureGuestAthleticFilterFallback();
    this.loadGuestAthleticCoachFilter();
    if (this.isGuestTaekwondoSport()) {
      this.selectedStage = 'FINAL_KNOCKOUT';
      localStorage.setItem('playType', 'FINAL_KNOCKOUT');
      localStorage.setItem('guestSelectedStage', 'FINAL_KNOCKOUT');
    }
    if (this.isGuestAthleticSport()) {
      // Athletic guest uses FINAL_QUALIFIERS_GROUPING_STAGE in APIs; UI label is LEAGUE.ATHLETICS_* (see guestKnockoutStageLabelKey).
      this.selectedStage = 'FINAL_KNOCKOUT';
      localStorage.setItem('playType', 'FINAL_KNOCKOUT');
      localStorage.setItem('guestSelectedStage', 'FINAL_KNOCKOUT');
    }

    //this.getMyActivities();
    this.dropdownSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == "en" ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == "en" ? 'Select All' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == "en" ? 'UnSelect All' : 'إلغاء تحديد الكل',
      itemsShowLimit: 2,
      allowSearchFilter: true,
      searchPlaceholderText: this.api.currentLanguage == "en" ? 'Search' : 'يبحث',
      noDataAvailablePlaceholderText: this.api.currentLanguage == "en" ? 'No data available' : 'لا توجد بيانات متاحة',
    };
    this.dropdownSettings2 = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == "en" ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == "en" ? 'Select All' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == "en" ? 'UnSelect All' : 'إلغاء تحديد الكل',
      itemsShowLimit: 2,
      allowSearchFilter: true,
      searchPlaceholderText: this.api.currentLanguage == "en" ? 'Search' : 'يبحث',
      noDataAvailablePlaceholderText: this.api.currentLanguage == "en" ? 'No data available' : 'لا توجد بيانات متاحة',
    };

    this.genderDropdownSetting = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 2,
      allowSearchFilter: false,
      noDataAvailablePlaceholderText: this.api.currentLanguage == 'en' ? 'no data avaliable' : 'لا توجد بيانات متاحة'
    }

    this.edulevelDropdownSetting = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'admin_en' : 'admin_ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 2,
      allowSearchFilter: false,
      noDataAvailablePlaceholderText: this.api.currentLanguage == 'en' ? 'no data avaliable' : 'لا توجد بيانات متاحة'
    }

    this.leagueStatusSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 3,
      allowSearchFilter: false,
    };
    this.fieldDropdownSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 2,
      allowSearchFilter: true,
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'يبحث',
      noDataAvailablePlaceholderText:
        this.api.currentLanguage == 'en' ? 'No data available' : 'لا توجد بيانات متاحة',
    };
    this.athleticCategoryDropdownSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 3,
      allowSearchFilter: false,
    }
    this.athleticCategoryArray = [...this.defaultAthleticCategoryArray];
    this.runningCategoryArray = [...this.defaultRunningCategoryArray];

    this.runningCategoryDropdownSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      itemsShowLimit: 1,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText: this.api.currentLanguage == 'en' ? 'No data available' : 'لا توجد بيانات متاحة',
    };
    this.weightCategoryDropdownSettings = {
      singleSelection: true,
      idField: 'id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      itemsShowLimit: 1,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText: this.api.currentLanguage == 'en' ? 'No data available' : 'لا توجد بيانات متاحة',
    };

    this.form.get('athleticCategory')?.valueChanges.subscribe(() => {
      this.onGuestAthleticCategoryChange();
    });
    this.form.get('runningCategory')?.valueChanges.subscribe(() => {
      this.resetGuestPlayerFilterOnOtherFilterChange();
    });
    this.form.get('genders')?.valueChanges.subscribe(() => {
      this.resetGuestPlayerFilterOnOtherFilterChange();
      this.loadGuestTaekwondoWeightCategories();
      this.loadGuestAthleticPlayers();
      this.loadFieldsByDefault();
    });
    this.form.get('educationLevelMale')?.valueChanges.subscribe(() => {
      this.resetGuestPlayerFilterOnOtherFilterChange();
      this.loadGuestTaekwondoWeightCategories();
      this.loadGuestAthleticPlayers();
      this.loadFieldsByDefault();
    });
    this.form.get('educationLevelFemale')?.valueChanges.subscribe(() => {
      this.resetGuestPlayerFilterOnOtherFilterChange();
      this.loadGuestTaekwondoWeightCategories();
      this.loadGuestAthleticPlayers();
      this.loadFieldsByDefault();
    });
    this.form.get('fieldId')?.valueChanges.subscribe(() => {
      this.resetGuestPlayerFilterOnOtherFilterChange();
    });
    this.form.get('gameStatus')?.valueChanges.subscribe(() => {
      this.resetGuestPlayerFilterOnOtherFilterChange();
    });

    // Subscribe to school search
    this.subscriptions.push(
      this.schoolIdSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe((searchTerm) => {
          if (searchTerm && searchTerm.trim()) {
            this.searchSchools(searchTerm);
          } else {
            // Reset to original data when search is cleared
            this.schoolArray = this.schoolArrayAll;
            this.schoolPageNo = 0;
            this.schoolIsLastPage = false;
          }
        })
    );

    // Guest Athletic / Taekwondo player search — backed by singlePublicLeaguePlayerList
    this.subscriptions.push(
      this.athleticPlayerSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe((searchTerm) => this.onGuestPlayerSearchChange('athletic', searchTerm))
    );

    this.subscriptions.push(
      this.taekwondoPlayerSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe((searchTerm) => this.onGuestPlayerSearchChange('taekwondo', searchTerm))
    );

    this.form.get('weightClass')?.valueChanges.subscribe(() => {
      this.resetGuestPlayerFilterOnOtherFilterChange();
      this.loadGuestTaekwondoPlayers();
    });

    // Load schools by default
    this.loadSchoolsByDefault();
    // Load fields by default
    this.loadFieldsByDefault();
    this.loadGuestAthleticPlayers();
    this.loadGuestTaekwondoPlayers();
    this.getpublicleagues();
    // this.legaueAndGameStatus();
    if (this.userData.gender == 'boy' || this.userData.gender == 'girl') {
      this.getDropDownListData();
    }

    this.api.constants.version == 'v2' ? this.onEducationAdminStatusSelect() : this.getEducationAdmin();
  }

  ngAfterViewInit(): void {
    // Scroll handler is attached in onSelectOpened method
  }


  getEducationAdmin() {
    let obj: any = {};
    //  if (this.api.constants.version == 'v2') {
    obj.system = this.api.constants.system;
    obj.sportType = this.sportType || 'football';
    // }
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {

      this.initGender();
      this.leagueStage = this.api.leagueStages;
      this.eduArray = res.data;
      this.eduArrayAll = res.data;


    })
  }


  initGender() {
    this.genderArray = [
      { '_id': 'boy', 'en': 'Male', 'ar': 'بنين' },
      { '_id': 'girl', 'en': 'Female', 'ar': 'بنات' },
    ];

    this.gameStatus = [
      //   {
      //   _id: 'Pending',
      //   en: 'Pending',
      //   ar: 'قيد الانتظار'
      // },
      {
        _id: 'Ongoing',
        en: 'Ongoing',
        ar: 'الحالية'
      }, {
        _id: 'Upcoming',
        en: 'Upcoming',
        ar: 'القادمة'
      },
      {
        _id: 'Completed',
        en: 'Completed',
        ar: 'المكتملة'
      },
      // {
      //   _id:'Cancelled',
      //   en:'Cancelled',
      //   ar:'الملغاة'
      // },
    ]

  }

  onEducationAdminStatusSelect() {
    this.resetGuestPlayerFilterOnOtherFilterChange();
    let obj: any = {};
    this.form.controls['schoolId'].patchValue(null);
    // Clear school dropdown if Education Admin is deselected
    const eduAdminValue = this.form.controls['educationAdmin'].value;
    if (!eduAdminValue || (Array.isArray(eduAdminValue) && eduAdminValue.length === 0)) {
      this.schoolArray = [];
      this.schoolArrayAll = [];
      this.schoolPageNo = 0;
      this.schoolIsLastPage = false;
      this.schoolTotalCount = 0;
      this.schoolIdSearch.setValue('');
      this.form.get('subEduAdminId')?.reset();
      this.form.get('officeId')?.reset();
      this.offices = [];
      this.subEduArray = [];
      return;
    }
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportType || 'football';
    } else {
      obj.eduAdminId = this.form.controls['educationAdmin'].value[0]._id;
    }
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res: any) => {
      this.subEduArray = res.data;
      if (this.api.constants.version == 'v2') {
        this.initGender();
        this.leagueStage = this.api.leagueStages;
      }

    })
    // Load schools when Education Admin is selected
    this.loadSchoolsOnEducationAdminSelect();
    this.form.get('subEduAdminId')?.reset();
    this.form.get('officeId')?.reset();
    this.offices = [];
  }

  onsubEducationAdminStatusSelect() {
    this.resetGuestPlayerFilterOnOtherFilterChange();
    this.form.controls['schoolId'].patchValue(null);
    // Clear school dropdown if Sub Education Admin is deselected
    const subEduAdminValue = this.form.controls['subEduAdminId'].value;
    if (!subEduAdminValue || (Array.isArray(subEduAdminValue) && subEduAdminValue.length === 0)) {
      // Check if Education Admin is also not selected, then clear school dropdown
      const eduAdminValue = this.form.controls['educationAdmin'].value;
      if (!eduAdminValue || (Array.isArray(eduAdminValue) && eduAdminValue.length === 0)) {
        this.schoolArray = [];
        this.schoolArrayAll = [];
        this.schoolPageNo = 0;
        this.schoolIsLastPage = false;
        this.schoolTotalCount = 0;
        this.schoolIdSearch.setValue('');
      }
      return;
    }
    if (this.api.constants.version != 'v2') {
      let subeducationAdminId = this.form.controls['subEduAdminId'].value[0]._id;
      // this.api.getData(this.api.apiUrl.getEduAdmin, {
      //   subEduAdminId: subeducationAdminId
      // }).subscribe((res: any) => {
      //   this.offices = res.data;
      // })
    }

    // Load schools when Sub Education Admin is selected
    this.loadSchoolsOnSubEducationAdminSelect();
  }

  onGenderAdminStatusSelect(event: any, type) {
    this.getDropDownList(event, type);
  }

  getDropDownList(event?: any, type?: any) {
    this.resetGuestPlayerFilterOnOtherFilterChange();
    let obj: any = {};
    obj['sportType'] = this.sportType;
    if (event._id === 'boy' && type == 'select') {
      obj['gender'] = 'boys';
    } else if (event._id === 'girl' && type == 'select') {
      obj['gender'] = 'girls';
    }
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportType || 'football';
    }
    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((res: any) => {
      // this.allPostionsArray = res.data.data.playerPositions;
      const educationLevels = res?.data?.data?.educationLevels || {};
      const boys = educationLevels?.boys || {};
      const boysPrimary = Array.isArray(boys?.primary) ? boys.primary : [];
      const boysSecondary = Array.isArray(boys?.secondary) ? boys.secondary : [];
      const boysHighSchool = Array.isArray(boys?.highSchool) ? boys.highSchool : [];
      const girls = Array.isArray(educationLevels?.girls) ? educationLevels.girls : [];
      if (event._id === 'boy' && type == 'select' && this.sportType == 'football') {
        this.educationLevelBoyslist = [...boysPrimary, ...boysSecondary, ...boysHighSchool];
        this.educationLevelGirllist = [];
        if (this.form.get('educationLevelFemale')?.value) {
          this.form.get('educationLevelFemale')?.reset();
        }
      } else if (event._id === 'boy' && type == 'select' && this.sportType != 'football') {
        this.educationLevelBoyslist = [...boysHighSchool, ...boysSecondary];
        this.educationLevelGirllist = [];
        if (this.form.get('educationLevelFemale')?.value) {
          this.form.get('educationLevelFemale')?.reset();
        }
      }
      if (event._id === 'girl' && type == 'select') {
        this.educationLevelGirllist = girls;
        this.educationLevelBoyslist = [];
        if (this.form.get('educationLevelMale')?.value) {
          this.form.get('educationLevelMale')?.reset();
        }
      }
      else if (event.length >= 2) {
        this.educationLevelBoyslist = [...boysPrimary, ...boysSecondary, ...boysHighSchool];
        this.educationLevelGirllist = girls;
      } else if (event.length == 0) {
        this.educationLevelBoyslist = [];
        this.educationLevelGirllist = [];
      }
      else if (event._id === 'boy' && type == 'deSelect') {
        this.educationLevelBoyslist = [];
        if (this.form.get('educationLevelFemale')?.value) {
          this.form.get('educationLevelFemale')?.reset();
        }
      }
      else if (event._id === 'girl' && type == 'deSelect') {
        this.educationLevelGirllist = [];
        if (this.form.get('educationLevelMale')?.value) {
          this.form.get('educationLevelMale')?.reset();
        }
      }
      this.loadGuestTaekwondoWeightCategories();
    });
  }

  private getSingleSelectedIdFromControl(controlName: string): string {
    const value = this.form.get(controlName)?.value;
    if (!value) return '';
    if (Array.isArray(value)) {
      const first = value[0];
      return first?._id || first?.id || first || '';
    }
    return value?._id || value?.id || value || '';
  }

  onGuestAthleticCategoryChange(): void {
    this.resetGuestPlayerFilterOnOtherFilterChange();
    this.ensureGuestAthleticFilterFallback();
    const selected = String(this.getSingleSelectedIdFromControl('athleticCategory') || '').toLowerCase();
    this.athleticRunningCategoryEnabled = selected === 'running';
    if (!this.athleticRunningCategoryEnabled) {
      this.form.get('runningCategory')?.patchValue([], { emitEvent: false });
    }
    this.loadGuestAthleticPlayers();
  }

  private normalizeGuestPlayerSearchText(value: any): string {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  private filterGuestPlayerListLocally(
    pool: Array<{ _id: string; fullName: string; arabicFullName: string }>,
    searchTerm: string
  ): Array<{ _id: string; fullName: string; arabicFullName: string }> {
    const search = this.normalizeGuestPlayerSearchText(searchTerm);
    if (!search) {
      return [...(pool || [])];
    }
    return (pool || []).filter((p: any) => {
      const en = this.normalizeGuestPlayerSearchText(p?.fullName);
      const ar = this.normalizeGuestPlayerSearchText(p?.arabicFullName);
      return en.includes(search) || ar.includes(search);
    });
  }

  private mergeGuestSelectedPlayerIntoOptions(
    list: Array<{ _id: string; fullName: string; arabicFullName: string }>,
    sport: 'athletic' | 'taekwondo'
  ): Array<{ _id: string; fullName: string; arabicFullName: string }> {
    const controlName = sport === 'athletic' ? 'athleticPlayerId' : 'taekwondoPlayerId';
    const selectedId = this.getSingleSelectedIdFromControl(controlName);
    if (!selectedId) {
      return [...(list || [])];
    }
    const rows = [...(list || [])];
    if (rows.some((p) => p._id === selectedId)) {
      return rows;
    }
    const pool = sport === 'athletic' ? this.athleticPlayerOptionsAll : this.taekwondoPlayerOptionsAll;
    const found = (pool || []).find((p) => p._id === selectedId);
    return found ? [found, ...rows] : rows;
  }

  shouldShowGuestPlayerListEmpty(sport: 'athletic' | 'taekwondo'): boolean {
    const options = sport === 'athletic' ? this.athleticPlayerOptions : this.taekwondoPlayerOptions;
    const controlName = sport === 'athletic' ? 'athleticPlayerId' : 'taekwondoPlayerId';
    const selectedId = this.getSingleSelectedIdFromControl(controlName);
    return (!options || options.length === 0) && !selectedId;
  }

  private onGuestPlayerSearchChange(sport: 'athletic' | 'taekwondo', searchTerm: any): void {
    if (sport === 'athletic' && !this.isGuestAthleticSport()) {
      return;
    }
    if (sport === 'taekwondo' && !this.isGuestTaekwondoSport()) {
      return;
    }
    const search = String(searchTerm || '').trim();
    const pool = sport === 'athletic' ? this.athleticPlayerOptionsAll : this.taekwondoPlayerOptionsAll;
    if (!pool.length) {
      this.loadGuestPublicLeaguePlayerList(sport);
      return;
    }
    const filtered = search ? this.filterGuestPlayerListLocally(pool, search) : [...pool];
    if (sport === 'athletic') {
      this.athleticPlayerOptions = this.mergeGuestSelectedPlayerIntoOptions(filtered, 'athletic');
    } else {
      this.taekwondoPlayerOptions = this.mergeGuestSelectedPlayerIntoOptions(filtered, 'taekwondo');
    }
  }

  /**
   * Guest Taekwondo / Athletic player filter dropdown — `singlePublicLeaguePlayerList`.
   * Other sports do not use this loader.
   */
  private mapGuestPublicLeaguePlayerListResponse(res: any): Array<{
    _id: string;
    fullName: string;
    arabicFullName: string;
  }> {
    if (res?.status !== 200) {
      return [];
    }
    const sourceRows = Array.isArray(res?.data) ? res.data : [];
    const flattenedRows = sourceRows.reduce((acc: any[], row: any) => {
      if (Array.isArray(row?.data)) {
        acc.push(...row.data);
      } else {
        acc.push(row);
      }
      return acc;
    }, []);
    return flattenedRows
      .map((p: any) => ({
        _id: String(p?._id || p?.playerId || '').trim(),
        fullName: p?.fullName || p?.en || p?.name || '--',
        arabicFullName: p?.arabicFullName || p?.ar || p?.name || '--',
      }))
      .filter((p: any) => p._id);
  }

  private applyGuestPlayerOptionsToForm(
    mapped: Array<{ _id: string; fullName: string; arabicFullName: string }>,
    sport: 'athletic' | 'taekwondo'
  ): void {
    if (sport === 'athletic') {
      this.athleticPlayerOptionsAll = mapped;
      this.athleticPlayerOptions = [...mapped];
      const selected = this.getSingleSelectedIdFromControl('athleticPlayerId');
      if (selected && !mapped.some((p: any) => p._id === selected)) {
        this.form.get('athleticPlayerId')?.patchValue([], { emitEvent: false });
      }
      return;
    }
    this.taekwondoPlayerOptionsAll = mapped;
    this.taekwondoPlayerOptions = [...mapped];
    const selected = this.getSingleSelectedIdFromControl('taekwondoPlayerId');
    if (selected && !mapped.some((p: any) => p._id === selected)) {
      this.form.get('taekwondoPlayerId')?.patchValue([], { emitEvent: false });
    }
  }

  /**
   * Guest Athletic / Taekwondo filter payload from the activity form (same fields as getpublicleagues).
   * Omits playerId, playerName, leagueType, and subLeagueType for the player-list API.
   */
  private buildGuestAthleticTaekwondoFilterFromForm(sport: 'athletic' | 'taekwondo'): any {
    const obj: any = { sportType: sport };

    const fieldIdValue = this.form.get('fieldId')?.value;
    if (fieldIdValue) {
      if (typeof fieldIdValue === 'string') {
        obj.fieldId = fieldIdValue;
      } else if (typeof fieldIdValue === 'object' && fieldIdValue._id) {
        obj.fieldId = fieldIdValue._id;
      } else if (Array.isArray(fieldIdValue) && fieldIdValue.length > 0) {
        obj.fieldId = fieldIdValue.map((f: any) => f._id || f).join(',');
      }
    }

    if (this.form.get('educationAdmin')?.value?.length > 0) {
      obj.eduAdminId = this.form.get('educationAdmin')?.value.map((item: any) => item._id).join(',');
    }
    if (this.form.get('subEduAdminId')?.value?.length > 0) {
      obj.subEduAdminId = this.form.get('subEduAdminId')?.value.map((item: any) => item._id).join(',');
    }
    if (this.form.get('educationLevelMale')?.value?.length > 0) {
      obj.educationLevelMale = this.form.get('educationLevelMale')?.value.map((item: any) => item._id).join(',');
    }
    if (this.form.get('educationLevelFemale')?.value?.length > 0) {
      obj.educationLevelFemale = this.form.get('educationLevelFemale')?.value.map((item: any) => item._id).join(',');
    }
    if (this.form.get('genders')?.value?.length > 0) {
      obj.gender = this.form.get('genders')?.value.map((item: any) => item._id).join(',');
    }
    if (this.form.get('gameStatus')?.value?.length > 0) {
      obj.status = this.form.get('gameStatus')?.value.map((item: any) => item._id).join(',');
    }

    if (this.api.constants.version === 'v2') {
      obj.system = this.api.constants.system;
    }

    if (sport === 'athletic') {
      const athleticCategory = this.getSingleSelectedIdFromControl('athleticCategory');
      if (athleticCategory) {
        obj.sportName = athleticCategory;
      }
      const runningCategory = this.getSingleSelectedIdFromControl('runningCategory');
      if (String(athleticCategory || '').toLowerCase() === 'running' && runningCategory) {
        obj.trackCategory = runningCategory;
      }
    } else {
      const weightClass = this.getSingleSelectedIdFromControl('weightClass');
      if (weightClass) {
        obj.weightCategroy = weightClass;
      }
    }

    delete obj.playerId;
    delete obj.playerName;
    delete obj.leagueType;
    delete obj.subLeagueType;

    return obj;
  }

  /** Loads player list — `singlePublicLeaguePlayerList` with current guest activity filters. */
  private loadGuestPublicLeaguePlayerList(sport: 'athletic' | 'taekwondo'): void {
    const requestId =
      sport === 'athletic'
        ? ++this.guestAthleticPlayerListRequestSeq
        : ++this.guestTaekwondoPlayerListRequestSeq;

    const obj = this.buildGuestAthleticTaekwondoFilterFromForm(sport);

    this.api.getData(this.api.apiUrl.singlePublicLeaguePlayerList, obj).subscribe({
      next: (res: any) => {
        if (sport === 'athletic' && requestId !== this.guestAthleticPlayerListRequestSeq) {
          return;
        }
        if (sport === 'taekwondo' && requestId !== this.guestTaekwondoPlayerListRequestSeq) {
          return;
        }
        this.applyGuestPlayerOptionsToForm(this.mapGuestPublicLeaguePlayerListResponse(res), sport);
        this.applyGuestPlayerSearchFilterAfterListLoad(sport);
      },
      error: () => {
        if (sport === 'athletic' && requestId !== this.guestAthleticPlayerListRequestSeq) {
          return;
        }
        if (sport === 'taekwondo' && requestId !== this.guestTaekwondoPlayerListRequestSeq) {
          return;
        }
        this.applyGuestPlayerOptionsToForm([], sport);
      },
    });
  }

  /** Re-apply open search text after a fresh player list load (client-side only). */
  private applyGuestPlayerSearchFilterAfterListLoad(sport: 'athletic' | 'taekwondo'): void {
    const searchControl = sport === 'athletic' ? this.athleticPlayerSearch : this.taekwondoPlayerSearch;
    const search = String(searchControl?.value || '').trim();
    if (!search) {
      return;
    }
    this.onGuestPlayerSearchChange(sport, search);
  }

  private loadGuestAthleticPlayers(): void {
    if (!this.isGuestAthleticSport()) {
      this.athleticPlayerOptions = [];
      this.athleticPlayerOptionsAll = [];
      this.form.get('athleticPlayerId')?.patchValue([], { emitEvent: false });
      return;
    }
    this.loadGuestPublicLeaguePlayerList('athletic');
  }

  private loadGuestTaekwondoPlayers(): void {
    if (!this.isGuestTaekwondoSport()) {
      this.taekwondoPlayerOptions = [];
      this.taekwondoPlayerOptionsAll = [];
      this.form.get('taekwondoPlayerId')?.patchValue([], { emitEvent: false });
      return;
    }
    this.loadGuestPublicLeaguePlayerList('taekwondo');
  }

  getAthleticCategoryOptions(): any[] {
    this.ensureGuestAthleticFilterFallback();
    return this.athleticCategoryArray;
  }

  getRunningCategoryOptions(): any[] {
    this.ensureGuestAthleticFilterFallback();
    return this.runningCategoryArray;
  }

  private ensureGuestAthleticFilterFallback(): void {
    if (!Array.isArray(this.athleticCategoryArray) || this.athleticCategoryArray.length === 0) {
      this.athleticCategoryArray = [...this.defaultAthleticCategoryArray];
    }
    if (!Array.isArray(this.runningCategoryArray) || this.runningCategoryArray.length === 0) {
      this.runningCategoryArray = [...this.defaultRunningCategoryArray];
    }
  }

  private toGuestAthleticFilterItem(id: string): { _id: string; en: string; ar: string } {
    const normalized = String(id || '').trim();
    const key = normalized.toLowerCase();
    const map: Record<string, { en: string; ar: string }> = {
      running: { en: 'Running', ar: 'ركض' },
      shotput: { en: 'Shotput', ar: 'دفع الجلة' },
      running_and: { en: 'Running and', ar: 'ركض و' },
      '60': { en: '60 M', ar: '60 م' },
      '120': { en: '120M', ar: '120 م' },
      '600': { en: '600M', ar: '600 م' },
    };
    const known = map[key];
    if (known) {
      return { _id: normalized, en: known.en, ar: known.ar };
    }
    return { _id: normalized, en: normalized, ar: normalized };
  }

  private loadGuestAthleticCoachFilter(): void {
    if (!this.isGuestAthleticSport()) {
      this.guestAthleticCoachFilterData = null;
      this.ensureGuestAthleticFilterFallback();
      return;
    }
    // Guest athletic: use fixed custom list only (do not call getcoachfilter API).
    this.guestAthleticCoachFilterData = null;
    this.athleticCategoryArray = [...this.defaultAthleticCategoryArray];
    this.runningCategoryArray = [...this.defaultRunningCategoryArray];

    const selectedAthletic = this.getSingleSelectedIdFromControl('athleticCategory');
    if (selectedAthletic) {
      const exists = this.athleticCategoryArray.some((x: any) => String(x?._id || '').toLowerCase() === String(selectedAthletic).toLowerCase());
      if (!exists) {
        this.form.get('athleticCategory')?.patchValue([], { emitEvent: false });
        this.form.get('runningCategory')?.patchValue([], { emitEvent: false });
        this.athleticRunningCategoryEnabled = false;
      }
    }

    const selectedRunning = this.getSingleSelectedIdFromControl('runningCategory');
    if (selectedRunning) {
      const exists = this.runningCategoryArray.some((x: any) => String(x?._id || '').toLowerCase() === String(selectedRunning).toLowerCase());
      if (!exists) {
        this.form.get('runningCategory')?.patchValue([], { emitEvent: false });
      }
    }
    this.onGuestAthleticCategoryChange();
  }

  private getGuestSelectedTaekwondoEducationLevelId(): string {
    const male = this.getSingleSelectedIdFromControl('educationLevelMale');
    if (male) return male;
    const female = this.getSingleSelectedIdFromControl('educationLevelFemale');
    if (female) return female;
    return '';
  }

  private getGuestSelectedGenderId(): string {
    const gender = String(this.getSingleSelectedIdFromControl('genders') || '').toLowerCase();
    if (gender === 'girl' || gender === 'female') return 'girl';
    if (gender === 'boy' || gender === 'male') return 'boy';
    return '';
  }

  /**
   * Guest Taekwondo / Athletic: clear player filter when another filter changes
   * so a new player must be chosen before playerId is sent on apply/APIs.
   */
  private resetGuestPlayerFilterOnOtherFilterChange(): void {
    if (!this.isGuestAthleticSport() && !this.isGuestTaekwondoSport()) {
      return;
    }
    if (this.isGuestAthleticSport()) {
      const hadPlayer = !!this.getSingleSelectedIdFromControl('athleticPlayerId');
      this.form.get('athleticPlayerId')?.patchValue([], { emitEvent: false });
      this.athleticPlayerSearch.setValue('', { emitEvent: false });
      if (hadPlayer) {
        this.athleticPlayerOptions = [...this.athleticPlayerOptionsAll];
      }
    }
    if (this.isGuestTaekwondoSport()) {
      const hadPlayer = !!this.getSingleSelectedIdFromControl('taekwondoPlayerId');
      this.form.get('taekwondoPlayerId')?.patchValue([], { emitEvent: false });
      this.taekwondoPlayerSearch.setValue('', { emitEvent: false });
      if (hadPlayer) {
        this.taekwondoPlayerOptions = [...this.taekwondoPlayerOptionsAll];
      }
    }
  }

  loadGuestTaekwondoWeightCategories(): void {
    if (!this.isGuestTaekwondoSport()) {
      this.weightCategoryListFromApi = [];
      this.form.get('weightClass')?.patchValue([], { emitEvent: false });
      return;
    }
    const educationLevel = this.getGuestSelectedTaekwondoEducationLevelId();
    const gender = this.getGuestSelectedGenderId();
    if (!educationLevel || !gender) {
      this.weightCategoryListFromApi = [];
      this.form.get('weightClass')?.patchValue([], { emitEvent: false });
      return;
    }

    const req: any = { educationLevel, gender };
    this.api.getData(this.api.apiUrl.individualFilters, req).subscribe({
      next: (res: any) => {
        let weightList: any[] = [];
        if (res?.status === 200 && res?.data) {
          if (Array.isArray(res.data.Weight)) {
            weightList = res.data.Weight;
          } else if (Array.isArray(res.data.weightCategories)) {
            weightList = res.data.weightCategories;
          } else if (Array.isArray(res.data.weightCategory)) {
            weightList = res.data.weightCategory;
          } else if (Array.isArray(res.data)) {
            weightList = res.data;
          }
        }
        this.weightCategoryListFromApi = weightList
          .filter((item: any) => item && (item.weightCategroy || item.weightCategory))
          .map((item: any) => ({
            id: item.weightCategroy || item.weightCategory,
            en: item.weightCategroy || item.weightCategory || '',
            ar: item.weightCategroy || item.weightCategory || '',
          }));
        const selectedWeight = this.getSingleSelectedIdFromControl('weightClass');
        if (selectedWeight) {
          const exists = this.weightCategoryListFromApi.some(
            (x: any) => String(x?.id || '').toLowerCase() === String(selectedWeight).toLowerCase()
          );
          if (!exists) {
            this.form.get('weightClass')?.patchValue([], { emitEvent: false });
          }
        }
        this.loadGuestTaekwondoPlayers();
      },
      error: () => {
        this.weightCategoryListFromApi = [];
        this.form.get('weightClass')?.patchValue([], { emitEvent: false });
        this.loadGuestTaekwondoPlayers();
      }
    });
  }

  private applyGuestSportSpecificFiltersToRequest(obj: any): void {
    if (!obj || typeof obj !== 'object') return;

    if (this.isGuestAthleticSport()) {
      const athleticCategory = this.getSingleSelectedIdFromControl('athleticCategory');
      if (athleticCategory) {
        obj.sportName = athleticCategory;
      }
      const athleticPlayerId = this.getSingleSelectedIdFromControl('athleticPlayerId');
      if (athleticPlayerId) {
        obj.playerId = athleticPlayerId;
      } else {
        delete obj.playerId;
      }
      const runningCategory = this.getSingleSelectedIdFromControl('runningCategory');
      if (athleticCategory.toLowerCase() === 'running' && runningCategory) {
        obj.trackCategory = runningCategory;
      } else {
        delete obj.trackCategory;
      }
    }

    if (this.isGuestTaekwondoSport()) {
      const weightClass = this.getSingleSelectedIdFromControl('weightClass');
      if (weightClass) {
        obj.weightCategroy = weightClass;
      } else {
        delete obj.weightCategroy;
      }
      const taekwondoPlayerId = this.getSingleSelectedIdFromControl('taekwondoPlayerId');
      if (taekwondoPlayerId) {
        obj.playerId = taekwondoPlayerId;
      } else {
        delete obj.playerId;
      }
    }
  }

  filterBtnClicked() {
    this.isFilterOpen = this.isFilterOpen == true ? false : true;
  }

  /**
   * Show error message - clears previous error and shows new one on each click
   */
  private showErrorOnce(errorMethod: () => void): void {
    // Clear any existing error messages before showing new one
    this.api.toastr.clear();

    // Small delay to ensure previous toast is cleared before showing new one
    setTimeout(() => {
      errorMethod();
    }, 50);
  }

  applyFilters(el: HTMLElement) {
    if (this.isFilterOpen) {
      const formValues = this.form.value;
      // Helper function to check if a value is selected
      const isValueSelected = (value: any): boolean => {
        if (!value) return false;
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object' && value._id) return true;
        if (typeof value === 'string') return value.length > 0;
        return false;
      };

      // Check if schoolId or fieldId is selected (these are optional and can be used alone)
      const schoolIdSelected = isValueSelected(formValues.schoolId);
      const fieldIdSelected = isValueSelected(formValues.fieldId);
      const hasEducationAdminFilters = isValueSelected(formValues.educationAdmin) || isValueSelected(formValues.subEduAdminId);
      const hasGenderSelected = isValueSelected(formValues.genders);

      // Step 1: Check if no filters are selected
      const isAnyFilterSelected = Object.keys(formValues).some(
        key => isValueSelected(formValues[key])
      );

      if (!isAnyFilterSelected) {
        this.showErrorOnce(() => this.api.filterApplyError());
        return;
      }

      // Step 2: Check if educationAdmin is selected but subEduAdminId is not
      // if (formValues.educationAdmin && !formValues.subEduAdminId && this.api.constants.version != 'v2' && this.sportType == 'football') {
      //   this.showErrorOnce(() => this.api.filterApplySubadminError());
      //   return;
      // }

      if (
        !formValues.subEduAdminId &&
        this.api.constants.version == 'v2' &&
        this.sportType == 'football' &&
        !this.isGuestEliteFootballKnockoutOnlyUx()
      ) {
        this.showErrorOnce(() => this.api.filterApplySubadminError());
        return;
      }

      // Step 3: Check if subEduAdminId is selected but officeId is not
      // if (formValues.subEduAdminId && this.api.constants.version != 'v2') {
      //   this.api.filterApplyOfficeError();
      //   return;
      // }

      // Removed: Previously required gender and education level when educationAdmin was selected.
      // This validation was intentionally removed so educationAdmin selection is not forced to include gender/education level.

      // If all validations pass, proceed with applying the filters
      el.scrollIntoView();

      // Reset pagination for publicTeamMatches when filters are applied
      this.publicTeamMatches.currentPage = 1;
      // When in FINAL_KNOCKOUT stage, also refresh knockout APIs (teamMatchesOfGroupKnockout, etc.)
      const isFinalKnockoutStage = this.shouldUseKnockoutGuestFlow();
      // Athletic: do not call loadAthleticRightPanelMatches here — leagueId updates inside
      // getSinglePublicLeague; schedule + qualifier APIs must run after the new id is set.
      if (this.isGuestTaekwondoSport() && this.leagueId) {
        this.loadGuestTaekwondoRightPanelMatches();
      }
      this.getpublicleagues(isFinalKnockoutStage);
    }
  }




  resetForm() {
    if (!Object.keys(this.form.value).some(k => !!this.form.value[k])) {
      this.showErrorOnce(() => this.api.filterResetError());
    }
    else {
      this.api.loaderOn(true);
      // this.form.controls['leagueStageStatus'].patchValue('');
      // this.form.controls['leagueDate'].patchValue('');
      //this.form.controls['gameStatus'].patchValue('');
      // this.form.controls['leagueName'].patchValue('');
      // this.form.controls['teamName'].patchValue('');
      // this.form.controls['educationLevel'].patchValue('');
      this.ongoingDataList.currentPage = 1;
      this.upcomingDataList.currentPage = 1;
      this.completedDataList.currentPage = 1;
      localStorage.removeItem("savedFilters2");
      this.api.constants.version == 'v2' ? this.onEducationAdminStatusSelect() : this.getEducationAdmin();
      this.form.reset();
      this.athleticRunningCategoryEnabled = false;
      this.athleticPlayerOptions = [];
      this.athleticPlayerOptionsAll = [];
      this.taekwondoPlayerOptions = [];
      this.taekwondoPlayerOptionsAll = [];
      this.taekwondoPlayerSearch.setValue('');
      this.weightCategoryListFromApi = [];
      this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
      this.publicTeamMatches.allData = [];
      this.assignLeagueData(null);
      this.offices = [];
      this.subEduArray = [];
      this.educationLevelBoyslist = [];
      this.educationLevelGirllist = [];
      // Reset school dropdown
      this.schoolArray = [];
      this.schoolArrayAll = [];
      this.schoolPageNo = 0;
      this.schoolIsLastPage = false;
      this.schoolTotalCount = 0;
      this.schoolIdSearch.setValue('');
      // Reload schools by default after reset
      this.loadSchoolsByDefault();

      // Reload fields by default after reset
      this.loadFieldsByDefault();
    }
  }

  // Select Tabs --------
  onSelectTab(tab: any) {
    this.selectedTab = tab;
    this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
  }

  /**
   * Handle click on "City league Grouping stage" / "City league general final knockout".
   * Grouping keeps user on this page, showing standing table.
   * Final knockout opens inline below (app-guest-round-info + matches), not full page.
   */
  onSelectStage(stage: 'GROUPING_STAGE' | 'FINAL_KNOCKOUT' | 'KNOCKOUT'): void {
    this.guestLeagueSelectionTouchedByUser = true;
    if (this.isGuestTaekwondoSport()) {
      stage = 'FINAL_KNOCKOUT';
    }
    this.selectedStage = stage;
    localStorage.setItem('playType', this.selectedStage);
    localStorage.setItem('guestSelectedStage', stage);
    if (this.shouldPinFootballGuestCityStage() && this.leagueId) {
      this.guestFootballStageLockedByUser = true;
      this.guestFootballStageLockLeagueId = String(this.leagueId);
      this.guestFootballUiPinnedStage = stage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT';
    }
    // Require a loaded league to wire routing correctly
    if (!this.leagueId || !this.leagueData) {
      return;
    }

    // Map currently selected league tab to route-friendly type.
    // Use selected tab context (not stale leagueData) so leagueDetail sends exact leagueType on stage toggle.
    const activeLeagueType = String(this.getGuestLeagueTypeApi() || this.leagueData?.leagueType || 'GENERAL').toUpperCase();
    let routeLeagueType = 'generalLeague';
    if (activeLeagueType === 'REGIONAL') {
      routeLeagueType = 'regionalLeague';
    } else if (activeLeagueType === 'ELITE') {
      routeLeagueType = 'eliteLeague';
    }

    // Always call leagueDetail so backend has correct league/subLeague context
    // (kept in sync with internal/general league flows).
    const detailStage: 'GROUPING_STAGE' | 'FINAL_KNOCKOUT' | 'KNOCKOUT' =
      this.isGuestTaekwondoSport() ? 'KNOCKOUT' : (stage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT');
    this.callLeagueDetailForStage(
      detailStage,
      routeLeagueType as 'generalLeague' | 'regionalLeague' | 'eliteLeague'
    );

    if (this.shouldUseAthleticParticipantsTable()) {
      this.storageService.setItem('newleagugeType', routeLeagueType);
      this.allGroups = [];
      this.resultTableArray = [];
      this.publicTeamMatches.allData = [];
      this.knockoutRounds = [];
      this.knockoutOngoingMatches = [];
      this.knockoutUpcomingMatches = [];
      this.knockoutCompletedMatches = [];
      this.loadAthleticQualifierGroupsForGuestHome(this.mapGuestSubLeagueTypeForApi(stage), () => {
        this.getScheduleDate(stage);
      });
      return;
    }

    if (stage === 'GROUPING_STAGE') {
      // Grouping: standings view on this page
      this.storageService.setItem('newleagugeType', routeLeagueType);
      // this.publicTeamMatches.currentPage = 1;
      //this.publicTeamMatches.allData = [];
      // Ensure knockout-only data does not bleed into grouping-stage UI.
      this.knockoutRounds = [];
      this.knockoutRoundId = null;
      this.knockoutOngoingMatches = [];
      this.knockoutUpcomingMatches = [];
      this.knockoutCompletedMatches = [];
      this.getLeagueResultTable();
      this.getpublicTeamMatches();
      // Update calendar to show grouping-stage dates
      this.getScheduleDate('GROUPING_STAGE');
    } else {
      // Final knockout: use existing league data + dedicated knockout APIs only.
      this.storageService.setItem('newleagugeType', routeLeagueType);
      // this.publicTeamMatches.currentPage = 1;
      // this.publicTeamMatches.allData = [];
      // Ensure grouping-only data does not bleed into knockout-stage UI.
      this.allGroups = [];
      this.resultTableArray = [];
      // Load rounds, matches, and supporting data without re-calling singlePublicLeague.
      this.loadFinalKnockoutRoundsAndMatches();
      this.getTeamMatchOfLeaguesForFinalKnockout();
      this.getScheduleDate('FINAL_KNOCKOUT');
    }
  }

  /**
   * Fire leagueDetail API for the selected stage so that league banner / counters
   * stay consistent with internal league pages when toggling between stages.
   */
  private callLeagueDetailForStage(
    stage: 'GROUPING_STAGE' | 'FINAL_KNOCKOUT' | 'KNOCKOUT',
    routeLeagueType: 'generalLeague' | 'regionalLeague' | 'eliteLeague'
  ): void {
    if (!this.leagueId || !this.leagueData) {
      return;
    }

    const obj: any = {};
    const loggedInUser = this.storageService.getUser();

    // Map route league type to API leagueType
    if (routeLeagueType === 'generalLeague') {
      obj.leagueType = 'GENERAL';
    } else if (routeLeagueType === 'regionalLeague') {
      obj.leagueType = 'REGIONAL';
    } else if (routeLeagueType === 'eliteLeague') {
      obj.leagueType = 'ELITE';
    }
    if (this.isGuestAthleticSport()) {
      const athleticLeagueType = String(this.selectedLeagueType || this.leagueData?.leagueType || obj.leagueType || 'GENERAL').toUpperCase();
      obj.leagueType = athleticLeagueType === 'ELITE' ? 'ELITE' : 'GENERAL';
    }

    obj.subLeagueType = this.mapGuestSubLeagueTypeForApi(stage);
    if (String(obj.leagueType || '').toUpperCase() === 'REGIONAL') {
      obj.subLeagueType = 'KNOCKOUT';
    }
    if (
      String(obj.leagueType || '').toUpperCase() === 'ELITE' &&
      String(obj.subLeagueType || '').toUpperCase() === 'FINAL_KNOCKOUT'
    ) {
      obj.subLeagueType = 'KNOCKOUT';
    }
    this.normalizeGuestLeagueDetailLeagueTypeForGroupingStage(obj);
    obj.leagueId = this.leagueId;
    obj.sportType = this.sportType;

    if (this.api.constants.version === 'v2' && loggedInUser?.subEducationAdminId?._id) {
      obj.system = this.api.constants.system;
      obj.subEducationAdminId = loggedInUser.subEducationAdminId._id;
    }

    // Also forward the current activity filters so leagueDetail respects
    // the same education / gender / location filters as singlePublicLeague.
    const filterPayload = this.getActivityFilterPayload();
    this.applyActivityFiltersToLeagueDetailRequest(obj, filterPayload);
    this.stripLeagueTypeParamsForGuestTaekwondoAthleticLeagueDetail(obj);

    this.requestGuestLeagueDetailOnce(obj, (res: any) => {
      if (res?.status === 200 && res?.data && !Array.isArray(res.data)) {
        // Merge latest leagueDetail payload into existing leagueData
        this.assignLeagueData(res.data);
        localStorage.setItem('playType', this.leagueData?.subLeagueType);
        localStorage.setItem('newleagugeTypeGuest', this.leagueData?.subLeagueType);
      }
    });
  }

  /**
   * Load knockout rounds list and then today's matches for the first round.
   * Mirrors GuestKnockoutStageComponent.getroundsList/getgamesList but scoped to guest home.
   */
  private loadFinalKnockoutRoundsAndMatches(): void {
    if (this.isGuestAthleticSport()) {
      this.knockoutRoundsFetchCompleted = true;
      this.knockoutMatchesFetchCompleted = true;
      this.knockoutRounds = [];
      this.knockoutRoundId = null;
      this.knockoutOngoingMatches = [];
      this.knockoutUpcomingMatches = [];
      this.knockoutCompletedMatches = [];
      return;
    }
    this.knockoutRoundsFetchCompleted = false;
    this.knockoutMatchesFetchCompleted = false;
    this.knockoutRounds = [];
    this.knockoutOngoingMatches = [];
    this.knockoutUpcomingMatches = [];
    this.knockoutCompletedMatches = [];
    this.knockoutRoundId = null;

    const obj: any = {
      leagueId: this.leagueId,
      sportType: this.sportType
    };

    obj.leagueType = this.getGuestLeagueTypeApi();
    obj.subLeagueType = this.getGuestKnockoutSubLeagueTypeForApis();

    // Forward current activity filters (education / gender / location)
    // so leagueGroupsKnockout respects the same filters as singlePublicLeague.
    const filterPayload = this.getActivityFilterPayload();
    const filterKeys = [
      'eduAdminId',
      'subEduAdminId',
      'educationLevelMale',
      'educationLevelFemale',
      'gender',
      'fieldId',
      ...(this.isGuestTaekwondoSport() ? [] : ['schoolId']),
    ];
    filterKeys.forEach((key) => {
      const value = (filterPayload as any)[key];
      if (value !== undefined && value !== null && value !== '') {
        (obj as any)[key] = value;
      }
    });
    if (this.isGuestTaekwondoSport()) {
      delete (obj as any).schoolId;
      delete (obj as any).playerId;
      delete (obj as any).weightCategroy;
      delete (obj as any).weightClass;
    }

    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.leagueGroupsKnockout, obj).subscribe({
      next: (res: any) => {
        const rounds = res?.data?.rounds || [];
        this.knockoutRounds = rounds;
        this.knockoutRoundsFetchCompleted = true;

        if (rounds.length === 0) {
          this.knockoutRoundId = null;
          this.knockoutMatchesFetchCompleted = true;
          this.api.loaderOn(false);
          return;
        }

        // Use first round by default (Round 1) and persist for round-tabs component
        const firstRoundId: string = rounds[0]._id;
        this.knockoutRoundId = firstRoundId;
        this.storageService.setItem('rounds', JSON.stringify(rounds));
        this.storageService.setItem('groupId', firstRoundId);
        this.storageService.setItem('round_id', firstRoundId);

        this.loadFinalKnockoutMatchesForRound(firstRoundId);
        this.getScheduleDateForKnockout(firstRoundId);
      },
      error: () => {
        this.knockoutRounds = [];
        this.knockoutRoundsFetchCompleted = true;
        this.knockoutMatchesFetchCompleted = true;
        this.knockoutRoundId = null;
        this.api.loaderOn(false);
      }
    });
  }

  /**
   * When user changes the knockout round tab (via app-guest-round-info).
   */
  onKnockoutRoundChanged(_: any): void {
    const roundIdFromStorage = this.storageService.getItem('groupId');
    const effectiveRoundId = roundIdFromStorage || this.knockoutRoundId;
    if (!effectiveRoundId) {
      return;
    }
    this.knockoutRoundId = effectiveRoundId;
    this.loadFinalKnockoutMatchesForRound(effectiveRoundId);
    this.getScheduleDateForKnockout(effectiveRoundId);
    this.resetGuestKnockoutPagination();
  }

  /**
   * Load matches (ongoing / upcoming / completed) for a specific knockout round.
   */
  private loadFinalKnockoutMatchesForRound(roundId: string): void {
    if (!this.leagueId) {
      return;
    }
    if (this.isGuestAthleticSport()) {
      this.knockoutOngoingMatches = [];
      this.knockoutUpcomingMatches = [];
      this.knockoutCompletedMatches = [];
      this.knockoutMatchesFetchCompleted = true;
      this.api.loaderOn(false);
      return;
    }

    this.knockoutMatchesFetchCompleted = false;

    const obj: any = {
      roundId,
      leagueId: this.leagueId,
      sportType: this.sportType
    };

    obj.leagueType = this.getGuestLeagueTypeApi();
    obj.subLeagueType = this.getGuestKnockoutSubLeagueTypeForApis();
    // Send status filter only for knockout matches API when selected.
    this.form.get('gameStatus')?.value?.length > 0
      ? obj.status = this.form.get('gameStatus')?.value.map((statusObj) => statusObj._id).join(',')
      : '';

    // Add schoolId filters if selected (not used for guest Taekwondo / Athletic filters)
    if (!this.isGuestTaekwondoSport() && !this.isGuestAthleticSport()) {
      const schoolIdValue = this.form.get('schoolId')?.value;
      if (schoolIdValue) {
        if (typeof schoolIdValue === 'string') {
          obj.schoolId = schoolIdValue;
        } else if (typeof schoolIdValue === 'object' && schoolIdValue._id) {
          obj.schoolId = schoolIdValue._id;
        } else if (Array.isArray(schoolIdValue) && schoolIdValue.length > 0) {
          obj.schoolId = schoolIdValue.map((s: any) => s._id || s).join(',');
        }
      }
    }

    // Add fieldId filter if aselected
    const fieldIdValue = this.form.get('fieldId')?.value;
    if (fieldIdValue) {
      if (typeof fieldIdValue === 'string') {
        obj.fieldId = fieldIdValue;
      } else if (typeof fieldIdValue === 'object' && fieldIdValue._id) {
        obj.fieldId = fieldIdValue._id;
      } else if (Array.isArray(fieldIdValue) && fieldIdValue.length > 0) {
        obj.fieldId = fieldIdValue.map((f: any) => f._id || f).join(',');
      }
    }

    this.applyGuestSportSpecificFiltersToRequest(obj);
    this.applyGuestTaekwondoPlayerIdToKnockoutMatchesRequest(obj);

    this.api.getData(this.api.apiUrl.teamMatchesOfGroupKnockout, obj).subscribe({
      next: (res: any) => {
        const data = res?.data;
        if (!data || !Array.isArray(data.matches)) {
          this.knockoutOngoingMatches = [];
          this.knockoutUpcomingMatches = [];
          this.knockoutCompletedMatches = [];
          if (this.isGuestTaekwondoSport()) {
            this.guestTaekwondoRightOngoingMatches = [];
            this.guestTaekwondoRightUpcomingMatches = [];
            this.guestTaekwondoRightCompletedMatches = [];
          }
          this.knockoutMatchesFetchCompleted = true;
          this.api.loaderOn(false);
          return;
        }

        const upcomingMatchId = 'Upcoming';
        const ongoingMatchId = 'Ongoing';
        const completedMatchId = 'Completed';

        const upcomingWrapper = data.matches.find((m: any) => m._id === upcomingMatchId);
        const ongoingWrapper = data.matches.find((m: any) => m._id === ongoingMatchId);
        const completedWrapper = data.matches.find((m: any) => m._id === completedMatchId);

        const mapTeamMatches = (wrapper: any): any[] => {
          const list = wrapper?.teamMatches;
          if (!Array.isArray(list) || list.length === 0) {
            return [];
          }
          return list.map((ele: any) => {
            const base: any = {
              ...ele,
              formattedStartTime: this.formatDate(ele.startTime),
            };
            if (this.isGuestTaekwondoSport()) {
              const durationMs = this.normalizeGuestTaekwondoDurationMs(ele);
              if (durationMs > 0) {
                base.duration = durationMs;
              }
            }
            return base;
          });
        };

        this.knockoutOngoingMatches = mapTeamMatches(ongoingWrapper);
        this.knockoutUpcomingMatches = mapTeamMatches(upcomingWrapper);
        this.knockoutCompletedMatches = mapTeamMatches(completedWrapper);
        if (this.isGuestTaekwondoSport()) {
          this.guestTaekwondoRightOngoingMatches = [...this.knockoutOngoingMatches];
          this.guestTaekwondoRightUpcomingMatches = [...this.knockoutUpcomingMatches];
          this.guestTaekwondoRightCompletedMatches = [...this.knockoutCompletedMatches];
        }

        this.knockoutCompletedMatches.forEach((match: any, idx: number) => {
          this.checkNextStageForGuestKnockout(match._id, idx);
        });
        this.resetGuestKnockoutPagination();
        this.knockoutMatchesFetchCompleted = true;
        this.api.loaderOn(false);
      },
      error: () => {
        this.knockoutOngoingMatches = [];
        this.knockoutUpcomingMatches = [];
        this.knockoutCompletedMatches = [];
        if (this.isGuestTaekwondoSport()) {
          this.guestTaekwondoRightOngoingMatches = [];
          this.guestTaekwondoRightUpcomingMatches = [];
          this.guestTaekwondoRightCompletedMatches = [];
        }
        this.knockoutMatchesFetchCompleted = true;
        this.api.loaderOn(false);
      }
    });
  }

  /**
   * Load schedule dates for guest final knockout using scheduleDatesKnockout (same as regular process).
   * Called after rounds are loaded and when round tab changes.
   */

  getScheduleDateForKnockout(roundId: string): void {
    if (this.isGuestAthleticSport()) {
      this.getScheduleDate(this.selectedStage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT');
      return;
    }
    if (!this.leagueId || !roundId) return;
    const obj: any = {
      roundId,
      leagueId: this.leagueId,
      sportType: this.sportType,
      leagueType: this.getGuestLeagueTypeApi(),
      subLeagueType: this.getGuestKnockoutSubLeagueTypeForApis()
    };
    // Send status filter only for knockout schedule API when selected.
    this.form.get('gameStatus')?.value?.length > 0
      ? obj.status = this.form.get('gameStatus')?.value.map((statusObj) => statusObj._id).join(',')
      : '';
    // Forward filters so scheduleDatesKnockout uses the same scope
    // (education / gender / location) as the main listing APIs.
    const filterPayload = this.getActivityFilterPayload();
    const filterKeys = [
      'eduAdminId',
      'subEduAdminId',
      'educationLevelMale',
      'educationLevelFemale',
      'gender',
      'fieldId',
      ...(this.isGuestTaekwondoSport() ? ['playerId'] : ['schoolId']),
    ];
    filterKeys.forEach((key) => {
      const value = (filterPayload as any)[key];
      if (value !== undefined && value !== null && value !== '') {
        (obj as any)[key] = value;
      }
    });
    if (this.isGuestTaekwondoSport()) {
      delete (obj as any).schoolId;
      // Align with match list APIs: send current player filter even before activityFilterObj is saved (Apply).
      const playerId = this.getSingleSelectedIdFromControl('taekwondoPlayerId');
      if (playerId) {
        obj.playerId = playerId;
      } else {
        delete obj.playerId;
      }
    }
    this.api.getData(this.api.apiUrl.scheduleDatesKnockout, obj).subscribe((res: any) => {
      if (res?.data) {
        this.allDateOriinal = res.data;
        this.calendarOptions.events = res.data.map((item: any) => {
          const yy = new Date().getFullYear();
          const mm = new Date().getMonth();
          const dd = new Date().getDate();
          return {
            title: item.count,
            start: new Date(item.startDate),
            className: item.status,
            color:
              item.status == 'past'
                ? 'gray'
                : item.status == 'upcomming'
                  ? 'green'
                  : 'blue',
          };
        });
      }
    });
  }

  /** Reset pagination when round or match data changes. */
  resetGuestKnockoutPagination(): void {
    this.knockoutOngoingPage = 1;
    this.knockoutUpcomingPage = 1;
    this.knockoutCompletedPage = 1;
  }

  /** Paginated slice of ongoing matches for guest final knockout. */
  get knockoutOngoingMatchesPaged(): any[] {
    const start = (this.knockoutOngoingPage - 1) * this.knockoutPageSize;
    return (this.knockoutOngoingMatches || []).slice(start, start + this.knockoutPageSize);
  }

  /** Paginated slice of upcoming matches for guest final knockout. */
  get knockoutUpcomingMatchesPaged(): any[] {
    const start = (this.knockoutUpcomingPage - 1) * this.knockoutPageSize;
    return (this.knockoutUpcomingMatches || []).slice(start, start + this.knockoutPageSize);
  }

  /** Paginated slice of completed matches for guest final knockout. */
  get knockoutCompletedMatchesPaged(): any[] {
    const start = (this.knockoutCompletedPage - 1) * this.knockoutPageSize;
    return (this.knockoutCompletedMatches || []).slice(start, start + this.knockoutPageSize);
  }

  get knockoutOngoingTotalPages(): number {
    const n = this.knockoutOngoingMatches?.length || 0;
    return Math.max(1, Math.ceil(n / this.knockoutPageSize));
  }
  get knockoutUpcomingTotalPages(): number {
    const n = this.knockoutUpcomingMatches?.length || 0;
    return Math.max(1, Math.ceil(n / this.knockoutPageSize));
  }
  get knockoutCompletedTotalPages(): number {
    const n = this.knockoutCompletedMatches?.length || 0;
    return Math.max(1, Math.ceil(n / this.knockoutPageSize));
  }

  setKnockoutOngoingPage(page: number): void {
    this.knockoutOngoingPage = Math.max(1, Math.min(page, this.knockoutOngoingTotalPages));
  }
  setKnockoutUpcomingPage(page: number): void {
    this.knockoutUpcomingPage = Math.max(1, Math.min(page, this.knockoutUpcomingTotalPages));
  }
  setKnockoutCompletedPage(page: number): void {
    this.knockoutCompletedPage = Math.max(1, Math.min(page, this.knockoutCompletedTotalPages));
  }

  /** Handle ngx-bootstrap pagination change events for guest knockout lists. */
  onKnockoutOngoingPageChanged(event: any): void {
    if (event?.page) {
      this.setKnockoutOngoingPage(event.page);
    }
  }

  onKnockoutUpcomingPageChanged(event: any): void {
    if (event?.page) {
      this.setKnockoutUpcomingPage(event.page);
    }
  }

  onKnockoutCompletedPageChanged(event: any): void {
    if (event?.page) {
      this.setKnockoutCompletedPage(event.page);
    }
  }

  get athleticGroupCardsAll(): any[] {
    return [
      ...(this.athleticRightOngoingMatches || []),
      ...(this.athleticRightUpcomingMatches || []),
      ...(this.athleticRightCompletedMatches || []),
    ];
  }

  get athleticGroupCardsPaged(): any[] {
    const start = (this.athleticGroupCardPage - 1) * this.athleticGroupCardPageSize;
    return this.athleticGroupCardsAll.slice(start, start + this.athleticGroupCardPageSize);
  }

  get athleticGroupCardsTotalPages(): number {
    const n = this.athleticGroupCardsAll.length || 0;
    return Math.max(1, Math.ceil(n / this.athleticGroupCardPageSize));
  }

  onAthleticGroupCardsPageChanged(event: any): void {
    if (!event?.page) return;
    const page = Number(event.page);
    this.athleticGroupCardPage = Math.max(1, Math.min(page, this.athleticGroupCardsTotalPages));
  }

  /**
   * Fetch "Qualified for" (next round) info for a completed knockout match.
   */
  private checkNextStageForGuestKnockout(teamMatchId: string, idx: number): void {
    // Taekwondo guest flow should not call checkNextStage API.
    if (this.isGuestTaekwondoSport()) {
      return;
    }
    this.api.getData(this.api.apiUrl.checkNextStage, { id: teamMatchId }).subscribe({
      next: (res: any) => {
        if (res?.status === 200 && res?.data && this.knockoutCompletedMatches?.[idx]) {
          this.knockoutCompletedMatches[idx].qualifiedFor = res.data;
        }
      },
      error: () => { }
    });
  }

  selectLeagueType(type: any) {
    if (type === 'GENERAL' && this.isGuestGeneralLeagueButtonDisabled()) {
      return;
    }
    if (type === 'REGIONAL' && this.isGuestRegionalLeagueButtonDisabled()) {
      return;
    }
    if (type === 'ELITE' && this.isGuestEliteLeagueButtonDisabled()) {
      return;
    }
    this.guestLeagueSelectionTouchedByUser = true;
    this.selectedLeagueType = type;
    if (this.isGuestAthleticSport() && (type === 'GENERAL' || type === 'ELITE')) {
      this.selectedStage = 'FINAL_KNOCKOUT';
      localStorage.setItem('playType', 'FINAL_KNOCKOUT');
      localStorage.setItem('guestSelectedStage', 'FINAL_KNOCKOUT');
    }
    this.isFilterOpen = false;
    this.guestFootballStageLockedByUser = false;
    this.guestFootballStageLockLeagueId = null;
    this.guestFootballUiPinnedStage = null;
    const sport = String(this.sportType || '').toLowerCase();
    const isFootball = sport === 'football';
    if (isFootball && type === 'ELITE') {
      // Elite guest football: knockout-only (grouping-stage tab hidden).
      this.selectedStage = 'FINAL_KNOCKOUT';
      localStorage.setItem('playType', 'FINAL_KNOCKOUT');
      localStorage.setItem('guestSelectedStage', 'FINAL_KNOCKOUT');
      this.clearGuestSubEducationAdminFilter();
    }
    // Guest Taekwondo / Athletic: refresh home via existing APIs with correct leagueType + subLeagueType.
    if (this.isGuestTaekwondoSport() || this.isGuestAthleticSport()) {
      this.guestRegionalInnerArmLeagueId = null;
      if (type !== 'GENERAL') {
        this.guestGeneralInnerArmLeagueId = null;
      }
      if (type !== 'ELITE') {
        this.guestEliteInnerArmLeagueId = null;
      }
      const idStr = this.leagueId ? String(this.leagueId) : null;
      if (type === 'GENERAL') {
        if (idStr && this.guestGeneralInnerArmLeagueId === idStr) {
          this.guestGeneralInnerArmLeagueId = null;
          this.guestPendingLeagueNav = 'generalLeague';
        } else {
          this.guestGeneralInnerArmLeagueId = idStr;
        }
      }
      if (type === 'ELITE') {
        if (idStr && this.guestEliteInnerArmLeagueId === idStr) {
          this.guestEliteInnerArmLeagueId = null;
          this.guestPendingLeagueNav = 'eliteLeague';
        } else {
          this.guestEliteInnerArmLeagueId = idStr;
        }
      }
      this.getpublicleagues(this.isGuestTaekwondoSport() ? true : this.shouldUseKnockoutGuestFlow());
      return;
    }
    const useGeneralTwoClickFlowForTeamSports =
      sport === 'handball' || sport === 'basketball' || sport === 'volleyball';
    if (!isFootball) {
      // Team sports guest (handball/basketball/volleyball):
      // General tab should behave like football general flow
      // (1st click refreshes page, 2nd click opens inner page).
      if (type === 'GENERAL' && useGeneralTwoClickFlowForTeamSports) {
        this.guestRegionalInnerArmLeagueId = null;
        const idStr = this.leagueId ? String(this.leagueId) : null;
        if (idStr && this.guestGeneralInnerArmLeagueId === idStr) {
          this.guestGeneralInnerArmLeagueId = null;
          const detailStage = this.selectedStage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT';
          localStorage.setItem('guestSelectedStage', detailStage);
          localStorage.setItem('playType', detailStage);
          this.storageService.setItem('newleagugeType', 'generalLeague');
          this.router.navigate(['/guestUser/generalLeague', this.leagueId]).catch(() => { });
          return;
        }
        this.guestGeneralInnerArmLeagueId = idStr;
        this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
        return;
      }
      if (type !== 'GENERAL') {
        this.guestGeneralInnerArmLeagueId = null;
      }
      if (type !== 'ELITE') {
        this.guestEliteInnerArmLeagueId = null;
      }
      if (type === 'GENERAL' && this.leagueData?.leagueType === 'GENERAL' && this.leagueId) {
        this.router.navigate(['/guestUser/generalLeague', this.leagueId]);
        return;
      }
      if (type === 'REGIONAL' && this.leagueData?.leagueType === 'REGIONAL' && this.leagueId) {
        this.router.navigate(['/guestUser/regionalLeague', this.leagueId]);
        return;
      }
      // ELITE: first click refreshes data on this page, second click opens inner page.
      if (type === 'ELITE') {
        this.guestRegionalInnerArmLeagueId = null;
        const idStr = this.leagueId ? String(this.leagueId) : null;
        if (idStr && this.guestEliteInnerArmLeagueId === idStr) {
          this.guestEliteInnerArmLeagueId = null;
          const detailStage = this.selectedStage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT';
          localStorage.setItem('guestSelectedStage', detailStage);
          localStorage.setItem('playType', detailStage);
          this.storageService.setItem('newleagugeType', 'eliteLeague');
          this.router.navigate(['/guestUser/eliteLeague', this.leagueId]).catch(() => { });
          return;
        }
        this.guestEliteInnerArmLeagueId = idStr;
        this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
        return;
      }
      this.form.reset();
      this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
      return;
    }
    // GENERAL: first click refreshes data on this page, second click opens inner page.
    if (type === 'GENERAL' && isFootball) {
      this.guestRegionalInnerArmLeagueId = null;
      const idStr = this.leagueId ? String(this.leagueId) : null;
      if (idStr && this.guestGeneralInnerArmLeagueId === idStr) {
        this.guestGeneralInnerArmLeagueId = null;
        const detailStage = this.selectedStage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT';
        localStorage.setItem('guestSelectedStage', detailStage);
        this.router.navigate(['/guestUser/generalLeague', this.leagueId]).catch(() => { });
        return;
      }
      this.guestGeneralInnerArmLeagueId = idStr;
      // this.form.reset();
      this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
      return;
    }

    // Any non-GENERAL click disarms general second-click navigation.
    this.guestGeneralInnerArmLeagueId = null;
    if (type !== 'ELITE') {
      this.guestEliteInnerArmLeagueId = null;
    }

    // REGIONAL: first click refreshes as knockout; second click opens inner regional page.
    if (type === 'REGIONAL' && isFootball) {
      const idStr = this.leagueId ? String(this.leagueId) : null;
      if (idStr && this.guestRegionalInnerArmLeagueId === idStr) {
        this.guestRegionalInnerArmLeagueId = null;
        localStorage.setItem('guestSelectedStage', 'KNOCKOUT');
        this.router.navigate(['/guestUser/regionalLeague', this.leagueId]).catch(() => { });
        return;
      }
      this.guestRegionalInnerArmLeagueId = idStr;
      this.selectedStage = 'KNOCKOUT';
      localStorage.setItem('playType', 'KNOCKOUT');
      //  this.form.reset();
      this.getpublicleagues(true);
      return;
    }

    this.guestRegionalInnerArmLeagueId = null;

    // ELITE: first click refreshes home; second click opens inner elite page.
    if (type === 'ELITE') {
      const idStr = this.leagueId ? String(this.leagueId) : null;
      if (idStr && this.guestEliteInnerArmLeagueId === idStr) {
        this.guestEliteInnerArmLeagueId = null;
        const detailStage = this.selectedStage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT';
        localStorage.setItem('guestSelectedStage', detailStage);
        localStorage.setItem('playType', detailStage);
        this.storageService.setItem('newleagugeType', 'eliteLeague');
        this.router.navigate(['/guestUser/eliteLeague', this.leagueId]).catch(() => { });
        return;
      }
      this.guestEliteInnerArmLeagueId = idStr;
      this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
      return;
    }

    // this.form.reset();
    this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
  }

  getpublicleagues = (isFinalKnockout: boolean = false): void => {
    if (this.isGuestTaekwondoSport()) {
      isFinalKnockout = true;
      this.selectedStage = 'FINAL_KNOCKOUT';
      localStorage.setItem('playType', 'FINAL_KNOCKOUT');
      localStorage.setItem('guestSelectedStage', 'FINAL_KNOCKOUT');
    }
    if (this.isGuestAthleticSport()) {
      isFinalKnockout = true;
      this.selectedStage = 'FINAL_KNOCKOUT';
      localStorage.setItem('playType', 'FINAL_KNOCKOUT');
      localStorage.setItem('guestSelectedStage', 'FINAL_KNOCKOUT');
    }
    let obj: any = {};
    if (this.form.controls['leagueDate']?.value) {
      let leagueDate = this.form.controls['leagueDate']?.value
      const yy = new Date(leagueDate).getFullYear();
      const mm = new Date(leagueDate).getMonth() + 1;
      const dd = new Date(leagueDate).getDate();
      // obj.leagueDate = yy + '/' + mm + '/' + dd;
    }
    let leagueStage = '';
    // Handle single select for fieldId
    const fieldIdValue = this.form.get('fieldId')?.value;
    if (fieldIdValue) {
      if (typeof fieldIdValue === 'string') {
        obj.fieldId = fieldIdValue;
      } else if (typeof fieldIdValue === 'object' && fieldIdValue._id) {
        obj.fieldId = fieldIdValue._id;
      } else if (Array.isArray(fieldIdValue) && fieldIdValue.length > 0) {
        obj.fieldId = fieldIdValue.map((f: any) => f._id || f).join(',');
      }
    }
    // Handle single select for schoolId (guest Taekwondo / Athletic use player filters instead)
    if (!this.isGuestAthleticSport() && !this.isGuestTaekwondoSport()) {
      const schoolIdValue = this.form.get('schoolId')?.value;
      if (schoolIdValue) {
        if (Array.isArray(schoolIdValue) && schoolIdValue.length > 0) {
          obj.schoolId = schoolIdValue.map((s: any) => s._id || s).join(',');
        } else if (typeof schoolIdValue === 'object' && schoolIdValue._id) {
          obj.schoolId = schoolIdValue._id;
        } else if (typeof schoolIdValue === 'string') {
          obj.schoolId = schoolIdValue;
        }
      }
    }
    this.form.get('educationAdmin')?.value?.length > 0 ? obj.eduAdminId = this.form.get('educationAdmin')?.value.map((obj) => obj._id).join(',') : '';
    // this.form.get('gameStatus')?.value?.length > 0 ? obj.status = this.form.get('gameStatus')?.value.map((obj) => obj._id).join(',') : '';
    this.form.get('subEduAdminId')?.value?.length > 0 ? obj.subEduAdminId = this.form.get('subEduAdminId')?.value.map((obj) => obj._id).join(',') : '';
    // this.form.get('officeId')?.value?.length > 0 ? obj.officeId = this.form.get('officeId')?.value.map((obj) => obj._id).join(',') : '';
    this.form.get('educationLevelMale')?.value?.length > 0 ? obj.educationLevelMale = this.form.get('educationLevelMale')?.value.map((obj) => obj._id).join(',') : '';
    this.form.get('educationLevelFemale')?.value?.length > 0 ? obj.educationLevelFemale = this.form.get('educationLevelFemale')?.value.map((obj) => obj._id).join(',') : '';
    // this.form.get('leagueStage')?.value?.length > 0 ? leagueStage = this.form.get('leagueStage')?.value.map((obj) => obj._id).join(',') : '';
    this.form.get('genders')?.value?.length > 0 ? obj.gender = this.form.get('genders')?.value.map((obj) => obj._id).join(',') : '';

    if (this.form.controls['leagueDate']?.value) {
      let leagueDate = this.form.controls['leagueDate']?.value
      const yy = new Date(leagueDate).getFullYear();
      const mm = new Date(leagueDate).getMonth() + 1;
      const dd = new Date(leagueDate).getDate();
      // obj.leagueDate = yy + '/' + mm + '/' + dd;
    }

    if (this.form.controls['endDate']?.value) {
      let endDate = this.form.controls['endDate']?.value
      const yy = new Date(endDate).getFullYear();
      const mm = new Date(endDate).getMonth() + 1;
      const dd = new Date(endDate).getDate();
      obj.endDate = yy + '/' + mm + '/' + dd;
    }
    if (this.sportType) {
      obj.sportType = this.sportType;
    }
    this.applyGuestSportSpecificFiltersToRequest(obj);
    let leagueType = this.selectedLeagueType ? this.selectedLeagueType : '';
    let subLeagueType = '';
    if (leagueStage == 'generalOfficeTournamentGroupingStageLeague') {
      leagueType = 'GENERAL';
      subLeagueType = 'GROUPING_STAGE';
    } else if (leagueStage == 'officeTournamentGeneralKnockoutLeague') {
      leagueType = 'GENERAL';
      subLeagueType = 'FINAL_KNOCKOUT';
    } else if (leagueStage == 'finalOfficeTournamentGeneralKnockoutLeague') {
      leagueType = 'GENERAL';
      subLeagueType = 'FINAL_KNOCKOUT';
    } else if (leagueStage == 'regionalKnockoutLeague') {
      leagueType = 'REGIONAL';
      subLeagueType = 'KNOCKOUT';
    } else if (leagueStage == 'eliteTournamentGroupingStageLeague') {
      leagueType = 'ELITE';
      subLeagueType = 'GROUPING_STAGE';
    } else if (leagueStage == 'eliteTournamentKnockoutLeague') {
      leagueType = 'ELITE';
      subLeagueType = 'KNOCKOUT';
    }

    // Keep request stage in sync with the selected stage tab.
    if (!subLeagueType && this.selectedStage) {
      subLeagueType = this.mapGuestSubLeagueTypeForApi(this.selectedStage) || this.selectedStage;
    }
    if (this.isGuestTaekwondoSport()) {
      leagueType = String(this.selectedLeagueType || this.leagueData?.leagueType || leagueType || 'GENERAL').toUpperCase();
      subLeagueType = 'KNOCKOUT';
    }
    if (this.isGuestAthleticSport()) {
      leagueType =
        String(this.selectedLeagueType || this.leagueData?.leagueType || 'GENERAL').toUpperCase() === 'ELITE'
          ? 'ELITE'
          : 'GENERAL';
      subLeagueType = this.mapGuestSubLeagueTypeForApi(this.selectedStage) || subLeagueType;
    }
    // Keep league type stable when selectedLeagueType is empty.
    if (!leagueType && this.leagueData?.leagueType) {
      leagueType = this.leagueData.leagueType;
    }
    if (!leagueType) {
      leagueType = 'GENERAL';
    }

    leagueType ? obj.leagueType = leagueType : '';
    subLeagueType ? obj.subLeagueType = subLeagueType : '';
    if (obj.leagueType == '' && obj.subLeagueType == '') {
      delete obj.leagueType;
      delete obj.subLeagueType;
    }
    this.storageService.setItem('activityFilterObj', JSON.stringify(obj));
    const singlePublicLeagueObj = { ...obj };
    delete singlePublicLeagueObj.playerId;
    this.getSinglePublicleague(singlePublicLeagueObj, isFinalKnockout);
  }

  getSinglePublicleague(obj?: any, isFinalKnockout?: boolean) {
    this.api.loaderOn(true);
    let effectiveFinalKnockout = this.isGuestTaekwondoSport() ? true : !!isFinalKnockout;

    // Backend expects singlePublicLeague without leagueType / subLeagueType / playerId;
    // guest Athletic player filter is applied on getMatchesByLeagueId instead.
    const requestObj: any = { ...(obj || {}) };
    if (!requestObj.sportType) {
      requestObj.sportType = this.sportType || 'football';
    }
    delete requestObj.leagueType;
    delete requestObj.subLeagueType;
    delete requestObj.playerId;
    delete requestObj.fieldId;

    this.api.getData(this.api.apiUrl.singlePublicLeague, requestObj).subscribe((res: any) => {
      if (res.status === 200) {
        const allData = res.data;
        this.guestSinglePublicLeagueRows = Array.isArray(allData) ? allData : [];
        this.syncGuestAvailableLeagueTypes(allData);
        let firstLeague = allData && allData[0] ? allData[0] : null;
        const shouldUseRequestedSelection = this.guestLeagueSelectionTouchedByUser;
        const requestedLeagueType = shouldUseRequestedSelection && this.selectedLeagueType
          ? String(this.selectedLeagueType).toUpperCase()
          : '';
        const requestedSubLeagueType = shouldUseRequestedSelection
          ? this.getRequestedSubLeagueTypeForSinglePublicLeague()
          : null;
        if (shouldUseRequestedSelection && requestedLeagueType && Array.isArray(allData) && allData.length > 0) {
          const matchedLeagueByTypeAndStage = allData.find((league: any) =>
            String(league?.leagueType || '').toUpperCase() === requestedLeagueType &&
            (!requestedSubLeagueType || String(league?.subLeagueType || '').toUpperCase() === requestedSubLeagueType)
          );
          const matchedLeagueByTypeOnly = allData.find((league: any) =>
            String(league?.leagueType || '').toUpperCase() === requestedLeagueType
          );
          if (matchedLeagueByTypeAndStage) {
            firstLeague = matchedLeagueByTypeAndStage;
          } else if (matchedLeagueByTypeOnly) {
            firstLeague = matchedLeagueByTypeOnly;
          }
        }

        if (this.isGuestTaekwondoSport() || this.isGuestAthleticSport()) {
          if (!this.guestLeagueSelectionTouchedByUser) {
            this.ensureGuestTaekwondoSelectedLeagueTypeAllowed();
          }
          if (Array.isArray(allData) && allData.length > 0) {
            firstLeague = this.resolveGuestTaekwondoAthleticFirstLeague(allData, firstLeague);
          }
        }
        if (this.isGuestFootballSport()) {
          if (Array.isArray(allData) && allData.length > 0) {
            firstLeague = this.resolveGuestFootballFirstLeague(allData, firstLeague);
          }
          this.syncGuestFootballLeagueButtonsFromSinglePublicLeague(
            firstLeague || this.getGuestFootballLeagueButtonSource(allData)
          );
          this.ensureGuestFootballSelectedLeagueTypeAllowed();
        }

        if (firstLeague?._id) {
          const nextLeagueId = String(firstLeague._id);
          if (this.guestFootballStageLockLeagueId && this.guestFootballStageLockLeagueId !== nextLeagueId) {
            this.guestFootballStageLockedByUser = false;
            this.guestFootballStageLockLeagueId = null;
            this.guestFootballUiPinnedStage = null;
          }
          this.leagueId = firstLeague._id;
          if (this.isGuestTaekwondoSport()) {
            this.loadGuestTaekwondoPlayers();
          }
        }

        // Seed leagueData quickly from singlePublicLeague for immediate UI,
        // then refresh it from leagueDetail so banner uses leagueDetail payload.
        if (firstLeague) {
          this.assignLeagueData(firstLeague);
          this.syncGuestInitialSelectionFromPublicLeague(firstLeague);
          if (this.isGuestFootballSport()) {
            this.ensureGuestFootballSelectedLeagueTypeAllowed();
          }
          localStorage.setItem('playType', this.leagueData?.subLeagueType);
          localStorage.setItem('newleagugeTypeGuest', this.leagueData?.subLeagueType);
          this.refreshLeagueDetailForBanner(firstLeague);
          // Recompute flow after server-first stage sync so first Apply click
          // routes correctly (GROUPING_STAGE => publicTeamMatches).
          effectiveFinalKnockout = this.isGuestTaekwondoSport() ? true : this.shouldUseKnockoutGuestFlow();
          this.processGuestPendingLeagueNav();
        }

        if (this.leagueId && res.data.length > 0) {
          if (this.shouldUseAthleticParticipantsTable()) {
            this.allGroups = [];
            this.resultTableArray = [];
            this.publicTeamMatches.allData = [];
            this.knockoutRounds = [];
            this.knockoutOngoingMatches = [];
            this.knockoutUpcomingMatches = [];
            this.knockoutCompletedMatches = [];
            this.loadAthleticQualifierGroupsForGuestHome(undefined, () => {
              this.getScheduleDate();
              this.api.loaderOn(false);
            });
            return;
          }
          if (effectiveFinalKnockout) {
            this.loadFinalKnockoutRoundsAndMatches();
            this.getTeamMatchOfLeaguesForFinalKnockout();
            this.getLeagueTypeForGuest(this.leagueId);
          } else {
            this.getLeagueResultTable();
            this.getpublicTeamMatches();
            this.getScheduleDate();
            // Also resolve current stage (GROUPING_STAGE vs FINAL_KNOCKOUT)
            // so the "City league ..." buttons reflect backend leagueType.
            this.getLeagueTypeForGuest(this.leagueId);
            this.api.loaderOn(false);
          }
        } else if (res.data.length == 0) {
          this.guestPendingLeagueNav = null;
          if (this.isGuestFootballSport()) {
            this.syncGuestFootballLeagueButtonsFromSinglePublicLeague(null);
          }
          this.leagueId = null;
          this.assignLeagueData(null);
          this.athleticQualifierGroups = [];
          this.guestAthleticQualifierMatchRows = [];
          this.publicTeamMatches.allData = [];
          this.allGroups = [];
          this.resultTableArray = [];
          if (effectiveFinalKnockout) {
            this.knockoutRounds = [];
            this.knockoutOngoingMatches = [];
            this.knockoutUpcomingMatches = [];
            this.knockoutCompletedMatches = [];
          }
          this.api.loaderOn(false);
        }
      } else {
        this.api.loaderOn(false);
      }
    });
  }

  /**
   * Refresh league banner data using leagueDetail API when entering guest sports.
   * Uses leagueId + sportType + leagueType/subLeagueType from initial public league.
   */
  private refreshLeagueDetailForBanner(baseLeague: any): void {
    if (!this.leagueId || !this.sportType) {
      return;
    }

    const effectiveLeagueType = this.isGuestAthleticSport()
      ? (String(this.selectedLeagueType || this.leagueData?.leagueType || baseLeague?.leagueType || 'GENERAL').toUpperCase() === 'ELITE' ? 'ELITE' : 'GENERAL')
      : String(this.getGuestLeagueTypeApi() || baseLeague?.leagueType || 'GENERAL').toUpperCase();

    let effectiveSubLeagueType: string;
    if (this.isGuestTaekwondoSport()) {
      effectiveSubLeagueType = 'KNOCKOUT';
    } else if (this.isGuestFootballSport()) {
      if (effectiveLeagueType === 'REGIONAL') {
        effectiveSubLeagueType = 'KNOCKOUT';
      } else if (effectiveLeagueType === 'GENERAL') {
        effectiveSubLeagueType = this.selectedStage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT';
      } else if (effectiveLeagueType === 'ELITE') {
        effectiveSubLeagueType = this.selectedStage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'KNOCKOUT';
      } else {
        effectiveSubLeagueType = String(baseLeague?.subLeagueType || 'GROUPING_STAGE');
      }
    } else if (this.isGuestAthleticSport()) {
      effectiveSubLeagueType =
        this.mapGuestSubLeagueTypeForApi(
          this.selectedStage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT'
        ) || String(baseLeague?.subLeagueType || 'FINAL_QUALIFIERS_GROUPING_STAGE');
    } else {
      effectiveSubLeagueType = String(baseLeague?.subLeagueType || this.selectedStage || 'GROUPING_STAGE');
    }

    const obj: any = {
      leagueId: this.leagueId,
      sportType: this.sportType,
      leagueType: effectiveLeagueType,
      subLeagueType: effectiveSubLeagueType
    };
    this.normalizeGuestLeagueDetailLeagueTypeForGroupingStage(obj);

    // Forward current activity filters so leagueDetail used for the banner
    // matches the same education / gender / location filters as the main list.
    const filterPayload = this.getActivityFilterPayload();
    this.applyActivityFiltersToLeagueDetailRequest(obj, filterPayload);
    this.stripLeagueTypeParamsForGuestTaekwondoAthleticLeagueDetail(obj);

    this.requestGuestLeagueDetailOnce(obj, (detailRes: any) => {
      if (detailRes?.status === 200 && detailRes.data && !Array.isArray(detailRes.data)) {
        this.assignLeagueData(detailRes.data);
      }
    });
  }

  /**
   * leagueDetail normalization:
   * - `GROUPING_STAGE` must use `leagueType=GENERAL` (never REGIONAL)
   * - Football `FINAL_KNOCKOUT` also belongs to GENERAL flow; do not send REGIONAL.
   */
  private normalizeGuestLeagueDetailLeagueTypeForGroupingStage(obj: any): void {
    if (!obj) {
      return;
    }
    const sub = String(obj.subLeagueType || '').toUpperCase();
    const league = String(obj.leagueType || '').toUpperCase();
    if (sub === 'GROUPING_STAGE' && league === 'REGIONAL') {
      obj.leagueType = 'GENERAL';
      return;
    }
    if (this.isGuestFootballSport() && sub === 'FINAL_KNOCKOUT' && league === 'REGIONAL') {
      obj.leagueType = 'GENERAL';
      return;
    }
    if (league === 'ELITE' && sub === 'FINAL_KNOCKOUT') {
      obj.subLeagueType = 'KNOCKOUT';
    }
  }

  /**
   * Keep leagueDetail payload league context for guest sports.
   * Athletic and Taekwondo should both send leagueType/subLeagueType.
   */
  private stripLeagueTypeParamsForGuestTaekwondoAthleticLeagueDetail(obj: any): void {
    // Intentionally no-op: callers still invoke this helper,
    // but leagueDetail must carry leagueType/subLeagueType.
    void obj;
  }

  /**
   * activityFilterObj stores subEduAdminId; leagueDetail expects subEducationAdminId.
   */
  private applyActivityFiltersToLeagueDetailRequest(obj: any, filterPayload: any): void {
    if (!obj || !filterPayload || typeof filterPayload !== 'object') {
      return;
    }
    const subVal =
      filterPayload.subEduAdminId !== undefined && filterPayload.subEduAdminId !== null && filterPayload.subEduAdminId !== ''
        ? filterPayload.subEduAdminId
        : filterPayload.subEducationAdminId;
    if (subVal !== undefined && subVal !== null && subVal !== '') {
      obj.subEducationAdminId = subVal;
    }
    const keys: Array<{ src: string; dest: string }> = [
      { src: 'eduAdminId', dest: 'eduAdminId' },
      { src: 'educationLevelMale', dest: 'educationLevelMale' },
      { src: 'educationLevelFemale', dest: 'educationLevelFemale' },
      { src: 'gender', dest: 'gender' },
      { src: 'fieldId', dest: 'fieldId' },
      { src: 'schoolId', dest: 'schoolId' },
      { src: 'playerId', dest: 'playerId' },
      { src: 'sportName', dest: 'sportName' },
      { src: 'sportCategoryName', dest: 'sportCategoryName' },
      { src: 'weightClass', dest: 'weightClass' },
      { src: 'weightCategroy', dest: 'weightCategroy' },
    ];
    keys.forEach(({ src, dest }) => {
      const value = filterPayload[src];
      if (value !== undefined && value !== null && value !== '') {
        (obj as any)[dest] = value;
      }
    });
    const fieldFromForm = this.getSingleSelectedIdFromControl('fieldId');
    if (fieldFromForm && (obj.fieldId === undefined || obj.fieldId === null || obj.fieldId === '')) {
      obj.fieldId = fieldFromForm;
    }
    // Athletic guest: do not send sportName/trackCategory(sportCategoryName) in leagueDetail.
    if (this.isGuestAthleticSport()) {
      // leagueDetail: athletic should not receive player filter.
      delete obj.playerId;
      delete obj.sportName;
      delete obj.sportCategoryName;
      delete obj.trackCategory;
    }
    if (this.isGuestTaekwondoSport()) {
      delete obj.schoolId;
      // leagueDetail: backend expects education/gender/location only — not player/weight filters.
      delete obj.playerId;
      delete obj.weightCategroy;
      delete obj.weightClass;
    }
  }

  /** Immutable league object + bump banner key so <app-league-banner> view refreshes reliably. */
  private assignLeagueData(data: any): void {
    if (data) {
      this.leagueData = {
        ...data,
        sponsors: Array.isArray(data.sponsors) ? [...data.sponsors] : data.sponsors,
      };
      if (data._id && data._id !== this.lastGuestLeagueIdForSelectedType) {
        this.lastGuestLeagueIdForSelectedType = data._id;
        if (data.leagueType != null && (this.selectedLeagueType == null || this.selectedLeagueType === '')) {
          this.selectedLeagueType = data.leagueType;
        }
      } else if (data.leagueType != null && (this.selectedLeagueType == null || this.selectedLeagueType === '')) {
        this.selectedLeagueType = data.leagueType;
      }
      // Regional guest UX: only final knockout (no grouping stage tab).
      if (data.leagueType === 'REGIONAL') {
        this.selectedStage = 'FINAL_KNOCKOUT';
        localStorage.setItem('playType', 'FINAL_KNOCKOUT');
      }
    } else {
      this.leagueData = null;
      this.lastGuestLeagueIdForSelectedType = null;
      this.guestGeneralInnerArmLeagueId = null;
      this.guestRegionalInnerArmLeagueId = null;
    }
    this.leagueBannerRefreshKey++;
    this.cdr.detectChanges();
  }

  /** Used with *ngFor so the banner is recreated when leagueBannerRefreshKey changes. */
  trackBannerRefresh(_index: number, key: number): number {
    return key;
  }

  isGuestTaekwondoSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'taekwondo';
  }

  isGuestAthleticSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'athletic';
  }

  private syncGuestAvailableLeagueTypes(leagues: any): void {
    this.guestLeagueTypesLoaded = true;
    this.guestAvailableLeagueTypes.clear();
    if (!Array.isArray(leagues)) {
      return;
    }
    leagues.forEach((league: any) => {
      const type = String(league?.leagueType || '').toUpperCase();
      if (type) {
        this.guestAvailableLeagueTypes.add(type);
      }
    });
  }

  /**
   * Guest Taekwondo / Athletic: General and Elite tabs stay enabled (individual-login parity).
   * `guestAvailableLeagueTypes` is still synced for selection fallback only, not button disable.
   */
  isGuestTaekwondoLeagueTypeTabDisabled(_leagueType: 'GENERAL' | 'ELITE'): boolean {
    return false;
  }

  isGuestGeneralLeagueButtonDisabled(): boolean {
    return this.isGuestTaekwondoLeagueTypeTabDisabled('GENERAL');
  }

  /** Football guest: City/Regional tab — disabled unless singlePublicLeague `enableRegionalButton` is true. */
  isGuestRegionalLeagueButtonDisabled(): boolean {
    if (!this.isGuestFootballSport()) {
      return false;
    }
    return !this.guestFootballEnableRegionalButton;
  }

  isGuestEliteLeagueButtonDisabled(): boolean {
    if (this.isGuestFootballSport()) {
      return !this.guestFootballEnableEliteButton;
    }
    if (!this.isGuestTaekwondoSport() && !this.isGuestAthleticSport()) {
      return false;
    }
    return this.isGuestTaekwondoLeagueTypeTabDisabled('ELITE');
  }

  /**
   * Football guest: `enableRegionalButton` / `enableKnockoutButton` live on each league row in `data[]`.
   * API default is false (tab disabled); only explicit `true` enables the tab.
   */
  private syncGuestFootballLeagueButtonsFromSinglePublicLeague(league: any): void {
    if (!this.isGuestFootballSport()) {
      this.guestFootballEnableRegionalButton = false;
      this.guestFootballEnableEliteButton = false;
      return;
    }
    this.guestFootballEnableRegionalButton = this.readGuestFootballLeagueButtonEnabled(
      league,
      'enableRegionalButton'
    );
    this.guestFootballEnableEliteButton = this.readGuestFootballLeagueButtonEnabled(
      league,
      'enableKnockoutButton'
    );
    this.cdr.detectChanges();
  }

  private getGuestFootballLeagueButtonSource(allData: any): any {
    if (!Array.isArray(allData) || allData.length === 0) {
      return null;
    }
    return (
      allData.find(
        (league: any) =>
          league?.enableRegionalButton !== undefined || league?.enableKnockoutButton !== undefined
      ) || allData[0]
    );
  }

  private readGuestFootballLeagueButtonEnabled(league: any, key: string): boolean {
    return league?.[key] === true;
  }

  private ensureGuestFootballSelectedLeagueTypeAllowed(): void {
    if (!this.isGuestFootballSport()) {
      return;
    }
    const sel = String(this.selectedLeagueType || this.leagueData?.leagueType || '').toUpperCase();
    if (sel === 'REGIONAL' && this.isGuestRegionalLeagueButtonDisabled()) {
      this.selectedLeagueType = 'GENERAL';
    } else if (sel === 'ELITE' && this.isGuestEliteLeagueButtonDisabled()) {
      this.selectedLeagueType = 'GENERAL';
    }
  }

  private isGuestFootballLeagueTypeAllowed(leagueType: string): boolean {
    const t = String(leagueType || '').toUpperCase();
    if (t === 'REGIONAL' && this.isGuestRegionalLeagueButtonDisabled()) {
      return false;
    }
    if (t === 'ELITE' && this.isGuestEliteLeagueButtonDisabled()) {
      return false;
    }
    return true;
  }

  private resolveGuestFootballFirstLeague(allData: any[], fallback: any): any {
    if (!Array.isArray(allData) || allData.length === 0) {
      return fallback;
    }
    const sel = String(this.selectedLeagueType || '').toUpperCase();
    if (sel && this.isGuestFootballLeagueTypeAllowed(sel)) {
      const selectedMatch = allData.find(
        (league: any) => String(league?.leagueType || '').toUpperCase() === sel
      );
      if (selectedMatch) {
        return selectedMatch;
      }
    }
    const generalLeague = allData.find(
      (league: any) => String(league?.leagueType || '').toUpperCase() === 'GENERAL'
    );
    if (generalLeague) {
      return generalLeague;
    }
    const firstAllowed = allData.find((league: any) =>
      this.isGuestFootballLeagueTypeAllowed(league?.leagueType)
    );
    return firstAllowed || fallback;
  }

  /**
   * If the user (or stale state) has a `selectedLeagueType` not returned for this sport,
   * fall back to the first available GENERAL or ELITE from `singlePublicLeague`.
   */
  private ensureGuestTaekwondoSelectedLeagueTypeAllowed(): void {
    if (
      (!this.isGuestTaekwondoSport() && !this.isGuestAthleticSport()) ||
      !this.guestLeagueTypesLoaded ||
      this.guestAvailableLeagueTypes.size === 0
    ) {
      return;
    }
    const sel = String(this.selectedLeagueType || '').toUpperCase();
    if (this.guestLeagueSelectionTouchedByUser && (sel === 'GENERAL' || sel === 'ELITE')) {
      return;
    }
    if (sel && this.guestAvailableLeagueTypes.has(sel)) {
      return;
    }
    const next =
      (this.guestAvailableLeagueTypes.has('GENERAL') ? 'GENERAL' : '') ||
      (this.guestAvailableLeagueTypes.has('ELITE') ? 'ELITE' : '');
    if (next) {
      this.selectedLeagueType = next;
    }
  }

  /** Pick GENERAL vs ELITE row from singlePublicLeague after tab change. */
  private resolveGuestTaekwondoAthleticFirstLeague(allData: any[], fallback: any): any {
    if (!Array.isArray(allData) || allData.length === 0) {
      return fallback;
    }
    const requestedType = String(this.selectedLeagueType || '').toUpperCase();
    if (!requestedType) {
      return fallback;
    }
    const requestedSub = this.getRequestedSubLeagueTypeForSinglePublicLeague();
    const byTypeAndSub = allData.find(
      (league: any) =>
        String(league?.leagueType || '').toUpperCase() === requestedType &&
        (!requestedSub || String(league?.subLeagueType || '').toUpperCase() === requestedSub)
    );
    if (byTypeAndSub) {
      return byTypeAndSub;
    }
    const byType = allData.find(
      (league: any) => String(league?.leagueType || '').toUpperCase() === requestedType
    );
    return byType || fallback;
  }

  private processGuestPendingLeagueNav(): void {
    if (!this.leagueId || !this.guestPendingLeagueNav) {
      return;
    }
    const nav = this.guestPendingLeagueNav;
    this.guestPendingLeagueNav = null;
    if (nav === 'generalLeague') {
      localStorage.setItem('guestSelectedStage', String(this.selectedStage || 'FINAL_KNOCKOUT'));
      this.router.navigate(['/guestUser/generalLeague', this.leagueId]).catch(() => { });
      return;
    }
    if (nav === 'eliteLeague') {
      localStorage.setItem('guestSelectedStage', String(this.selectedStage || 'FINAL_KNOCKOUT'));
      localStorage.setItem('playType', String(this.selectedStage || 'FINAL_KNOCKOUT'));
      this.storageService.setItem('newleagugeType', 'eliteLeague');
      this.router.navigate(['/guestUser/eliteLeague', this.leagueId]).catch(() => { });
    }
  }

  private isGuestFootballSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'football';
  }

  /**
   * Guest football + Elite: grouping-stage tab is hidden (home + inner elite page).
   * Knockout-only UX — use `league?.leagueType` when deriving stage from a payload.
   */
  private isGuestEliteFootballKnockoutOnlyUx(league?: { leagueType?: string } | null): boolean {
    if (!this.isGuestFootballSport()) {
      return false;
    }
    const apiLt = String(
      (league?.leagueType != null ? league.leagueType : this.getGuestLeagueTypeApi()) || ''
    ).toUpperCase();
    return apiLt === 'ELITE';
  }

  /** Sub education admin filter is football-only; hidden for guest Elite football. */
  guestShowFootballSubEducationAdminFilter(): boolean {
    return this.isGuestFootballSport() && !this.isGuestEliteFootballKnockoutOnlyUx();
  }

  private clearGuestSubEducationAdminFilter(): void {
    this.form.get('subEduAdminId')?.reset();
  }

  /** Stage pin/lock is required for football city tabs on GENERAL and ELITE. */
  private shouldPinFootballGuestCityStage(): boolean {
    if (!this.isGuestFootballSport()) {
      return false;
    }
    const t = String(this.getGuestLeagueTypeApi() || '').toUpperCase();
    return t === 'GENERAL' || t === 'ELITE';
  }

  isGuestTeamSportDualGroupingBadge(): boolean {
    const sport = String(this.sportType || '').toLowerCase();
    return sport === 'handball' || sport === 'basketball' || sport === 'volleyball';
  }

  private mapGuestSubLeagueTypeForApi(stage: string | undefined): string | undefined {
    if (!stage) return stage;
    const upper = String(stage).toUpperCase();
    if (this.getGuestLeagueTypeApi() === 'REGIONAL') {
      return 'KNOCKOUT'
    }
    // Elite team sports (not athletic): final knockout tab maps to KNOCKOUT.
    // Guest athletic always uses qualifier grouping API values, even on ELITE + "final knockout" tab.
    if (
      !this.isGuestAthleticSport() &&
      this.getGuestLeagueTypeApi() === 'ELITE' &&
      (upper === 'FINAL_KNOCKOUT' || upper === 'KNOCKOUT')
    ) {
      return 'KNOCKOUT';
    }
    if (this.isGuestTaekwondoSport()) {
      return upper === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'KNOCKOUT';
    }
    if (this.isGuestAthleticSport()) {
      // Athletic guest has qualifiers stages, not regular grouping/knockout labels.
      // Grouping tab -> Preliminary qualifiers
      // Final knockout tab -> Final qualifiers
      return upper === 'GROUPING_STAGE'
        ? 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE'
        : 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }
    if (this.getGuestLeagueTypeApi() !== 'GENERAL') {
      return stage;
    }
    if (upper === 'GROUPING_STAGE') {
      return 'GROUPING_STAGE';
    }
    if (upper === 'FINAL_KNOCKOUT' || upper === 'KNOCKOUT') {
      return 'FINAL_KNOCKOUT';
    }
    return stage;
  }

  shouldUseAthleticParticipantsTable(): boolean {
    if (!this.isGuestAthleticSport()) {
      return false;
    }
    const leagueType = String(this.getGuestLeagueTypeApi() || '').toUpperCase();
    if (leagueType !== 'GENERAL' && leagueType !== 'ELITE') {
      return false;
    }
    const sub = String(this.mapGuestSubLeagueTypeForApi(this.selectedStage) || '').toUpperCase();
    return sub === 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE' || sub === 'FINAL_QUALIFIERS_GROUPING_STAGE';
  }

  private loadAthleticParticipantsForGuestHome(subLeagueTypeOverride?: string): void {
    if (!this.isGuestAthleticSport() || !this.leagueId) return;
    const obj: any = {
      leagueId: this.leagueId,
      sportType: this.sportType,
      leagueType: String(this.selectedLeagueType || this.leagueData?.leagueType || 'GENERAL').toUpperCase() === 'ELITE' ? 'ELITE' : 'GENERAL',
      subLeagueType:
        subLeagueTypeOverride ||
        this.mapGuestSubLeagueTypeForApi(this.selectedStage) ||
        'FINAL_QUALIFIERS_GROUPING_STAGE',
    };
    const filterPayload = this.getActivityFilterPayload();
    this.applyActivityFiltersToLeagueDetailRequest(obj, filterPayload);
    this.stripLeagueTypeParamsForGuestTaekwondoAthleticLeagueDetail(obj);

    this.requestGuestLeagueDetailOnce(
      obj,
      (res: any) => {
        if (res?.status !== 200 || !res?.data) {
          this.athleticParticipants = [];
          return;
        }
        const detail = Array.isArray(res.data) ? (res.data[0] || null) : res.data;
        this.athleticParticipants = Array.isArray(detail?.participantsDetail) ? detail.participantsDetail : [];
        if (detail) {
          this.assignLeagueData(detail);
        }
      },
      () => {
        this.athleticParticipants = [];
      }
    );
  }

  /**
   * Guest Taekwondo only: `teamMatchesOfGroupKnockout` accepts playerId when filtered.
   */
  private applyGuestTaekwondoPlayerIdToKnockoutMatchesRequest(obj: any): void {
    if (!this.isGuestTaekwondoSport() || !obj) {
      return;
    }
    const fromForm = this.getSingleSelectedIdFromControl('taekwondoPlayerId');
    if (fromForm) {
      obj.playerId = fromForm;
      return;
    }
    try {
      const raw = this.storageService.getItem('activityFilterObj');
      if (raw) {
        const parsed = JSON.parse(raw);
        const playerId = parsed?.playerId;
        if (playerId != null && String(playerId).trim() !== '') {
          obj.playerId = String(playerId).trim();
          return;
        }
      }
    } catch {
      /* ignore */
    }
    delete obj.playerId;
  }

  /**
   * Guest Athletic only: `individual/v1/getMatchesByLeagueId` accepts playerId when filtered.
   */
  private applyGuestAthleticPlayerIdToMatchesByLeagueRequest(obj: any): void {
    if (!this.isGuestAthleticSport() || !obj) {
      return;
    }
    const fromForm = this.getSingleSelectedIdFromControl('athleticPlayerId');
    if (fromForm) {
      obj.playerId = fromForm;
      return;
    }
    try {
      const raw = this.storageService.getItem('activityFilterObj');
      if (raw) {
        const parsed = JSON.parse(raw);
        const playerId = parsed?.playerId;
        if (playerId != null && String(playerId).trim() !== '') {
          obj.playerId = String(playerId).trim();
          return;
        }
      }
    } catch {
      /* ignore */
    }
    delete obj.playerId;
  }

  private loadAthleticQualifierGroupsForGuestHome(
    subLeagueTypeOverride?: string,
    onAfterGroupsLoaded?: () => void
  ): void {
    if (!this.isGuestAthleticSport() || !this.leagueId) return;
    const obj: any = {
      leagueId: this.leagueId,
      leagueType: String(this.selectedLeagueType || this.leagueData?.leagueType || 'GENERAL').toUpperCase() === 'ELITE'
        ? 'ELITE'
        : 'GENERAL',
      subLeagueType:
        subLeagueTypeOverride ||
        this.mapGuestSubLeagueTypeForApi(this.selectedStage) ||
        'FINAL_QUALIFIERS_GROUPING_STAGE',
    };
    this.applyGuestAthleticPlayerIdToMatchesByLeagueRequest(obj);
    this.api.getData(this.api.apiUrl.individualGetMatchesByLeagueId, obj).subscribe({
      next: (res: any) => {
        const buckets = Array.isArray(res?.data) ? res.data : [];
        const rows = buckets.reduce((acc: any[], bucket: any) => {
          if (Array.isArray(bucket?.data)) {
            acc.push(...bucket.data);
          }
          return acc;
        }, []);
        this.guestAthleticQualifierMatchRows = rows;
        const groupMap = new Map<string, any>();
        rows.forEach((row: any, idx: number) => {
          const groupId = String(row?.groupId || row?._id || '').trim();
          if (!groupId) return;
          if (!groupMap.has(groupId)) {
            groupMap.set(groupId, {
              _id: groupId,
              groupNumber: Number(row?.groupNumber) || (groupMap.size + 1),
              firstMatchTime: Number(row?.startTime || 0),
              _firstIndex: idx,
            });
          }
        });
        this.athleticQualifierGroups = Array.from(groupMap.values())
          .sort((a: any, b: any) => {
            const an = Number(a?.groupNumber || 0);
            const bn = Number(b?.groupNumber || 0);
            if (an && bn && an !== bn) return an - bn;
            const at = Number(a?.firstMatchTime || 0);
            const bt = Number(b?.firstMatchTime || 0);
            if (at && bt && at !== bt) return at - bt;
            return Number(a?._firstIndex || 0) - Number(b?._firstIndex || 0);
          })
          .map((g: any, i: number) => ({
            _id: g._id,
            groupNumber: Number(g?.groupNumber) || (i + 1),
          }));
        this.athleticQualifierActiveGroupIndex = 0;
        this.athleticQualifierActiveGroupId = String(this.athleticQualifierGroups?.[0]?._id || '').trim();
        this.loadAthleticRightPanelMatches();
        onAfterGroupsLoaded?.();
      },
      error: () => {
        this.athleticQualifierGroups = [];
        this.guestAthleticQualifierMatchRows = [];
        this.athleticQualifierActiveGroupIndex = 0;
        this.athleticQualifierActiveGroupId = '';
        onAfterGroupsLoaded?.();
      }
    });
  }

  openAthleticQualifierGroup(group: any, index: number): void {
    const groupId = String(group?._id || '').trim();
    if (!groupId || !this.leagueId) return;
    this.athleticQualifierActiveGroupIndex = index;
    this.athleticQualifierActiveGroupId = groupId;
    this.storageService.setItem('currentindex', String(index));
    this.storageService.setItem('groupId', groupId);
    this.loadAthleticRightPanelMatches();
  }

  private getGuestLeagueDetailRequestKey(obj: any): string {
    const normalized: any = { ...(obj || {}) };
    const sortedKeys = Object.keys(normalized).sort();
    const keyObj: any = {};
    sortedKeys.forEach((k) => {
      keyObj[k] = normalized[k];
    });
    return JSON.stringify(keyObj);
  }

  private requestGuestLeagueDetailOnce(
    obj: any,
    onSuccess: (res: any) => void,
    onError?: () => void
  ): void {
    const requestKey = this.getGuestLeagueDetailRequestKey(obj);
    const existing = this.guestLeagueDetailInFlightCallbacks.get(requestKey);
    if (existing) {
      existing.push(onSuccess);
      return;
    }

    this.guestLeagueDetailInFlightCallbacks.set(requestKey, [onSuccess]);
    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe({
      next: (res: any) => {
        this.loadFieldsByDefault();
        const callbacks = this.guestLeagueDetailInFlightCallbacks.get(requestKey) || [];
        this.guestLeagueDetailInFlightCallbacks.delete(requestKey);
        callbacks.forEach((cb) => {
          try {
            cb(res);
          } catch {
            // Keep other callbacks running even if one consumer fails.
          }
        });
      },
      error: () => {
        this.guestLeagueDetailInFlightCallbacks.delete(requestKey);
        if (onError) {
          onError();
        }
      }
    });
  }

  getAthleticParticipantImage(row: any): string {
    return row?.image || row?.profileImage?.thumbnail || this.api.malePlaceholder;
  }

  getAthleticParticipantSportName(row: any): string {
    const value = row?.sportName;
    if (Array.isArray(value)) return value.join(', ') || '--';
    return value || '--';
  }

  getAthleticParticipantTrackCategory(row: any): string {
    const value = row?.finalTrackCategory ?? row?.trackCategory;
    if (Array.isArray(value)) return value.join(', ') || '--';
    return value || '--';
  }

  private shouldUseKnockoutGuestFlow(): boolean {
    return this.isGuestTaekwondoSport() || this.selectedStage === 'FINAL_KNOCKOUT' || this.selectedStage === 'KNOCKOUT';
  }

  private deriveGuestUiStageFromLeague(league: any): 'GROUPING_STAGE' | 'FINAL_KNOCKOUT' {
    if (this.isGuestTaekwondoSport() || this.isGuestAthleticSport()) {
      return 'FINAL_KNOCKOUT';
    }
    if (this.isGuestEliteFootballKnockoutOnlyUx(league)) {
      return 'FINAL_KNOCKOUT';
    }
    const leagueType = String(league?.leagueType || '').toUpperCase();
    const subLeagueType = String(league?.subLeagueType || '').toUpperCase();

    if (leagueType === 'REGIONAL') {
      return 'FINAL_KNOCKOUT';
    }
    if (
      subLeagueType === 'GROUPING_STAGE' ||
      subLeagueType === 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE'
    ) {
      return 'GROUPING_STAGE';
    }
    if (
      subLeagueType === 'FINAL_KNOCKOUT' ||
      subLeagueType === 'KNOCKOUT' ||
      subLeagueType === 'FINAL_QUALIFIERS_GROUPING_STAGE'
    ) {
      return 'FINAL_KNOCKOUT';
    }
    return 'GROUPING_STAGE';
  }

  private syncGuestInitialSelectionFromPublicLeague(league: any): void {
    if (!league || this.guestLeagueSelectionTouchedByUser) {
      return;
    }
    const leagueType = String(league?.leagueType || '').toUpperCase();
    if (leagueType) {
      this.selectedLeagueType = leagueType;
    }
    if (this.isGuestEliteFootballKnockoutOnlyUx(league)) {
      this.clearGuestSubEducationAdminFilter();
    }
    const stage = this.deriveGuestUiStageFromLeague(league);
    this.selectedStage = stage;
    localStorage.setItem('playType', stage);
    localStorage.setItem('guestSelectedStage', stage);
  }

  /** leagueType for guest APIs: prefer the tab the user selected, then loaded league data. */
  private getGuestLeagueTypeApi(): string {
    if (this.isGuestAthleticSport()) {
      const athleticLeagueType = String(
        this.selectedLeagueType || this.leagueData?.leagueType || 'GENERAL'
      ).toUpperCase();
      return athleticLeagueType === 'ELITE' ? 'ELITE' : 'GENERAL';
    }
    return this.selectedLeagueType || this.leagueData?.leagueType || 'GENERAL';
  }

  /** Same resolution as APIs — use in template so tabs/stage pills match the selected league pill. */
  guestEffectiveLeagueType(): string {
    return this.getGuestLeagueTypeApi();
  }

  /** subLeagueType from singlePublicLeague / leagueDetail (e.g. GROUPING_STAGE, KNOCKOUT, FINAL_KNOCKOUT). */
  private getGuestSubLeagueTypeApi(): string | undefined {
    const raw = this.leagueData?.subLeagueType;
    if (raw == null || raw === '') {
      return undefined;
    }
    if (this.isGuestTaekwondoSport()) {
      return 'KNOCKOUT';
    }
    if (this.isGuestAthleticSport()) {
      return this.mapGuestSubLeagueTypeForApi(raw);
    }
    const lt = this.getGuestLeagueTypeApi();
    // REGIONAL knockout uses KNOCKOUT; GENERAL final knockout uses FINAL_KNOCKOUT — do not send KNOCKOUT when the General tab is selected.
    if (lt === 'GENERAL' && String(raw).toUpperCase() === 'KNOCKOUT') {
      return 'FINAL_KNOCKOUT';
    }
    if (lt === 'ELITE' && String(raw).toUpperCase() === 'FINAL_KNOCKOUT') {
      return 'KNOCKOUT';
    }
    return raw;
  }

  /**
   * Football guest: `leagueGroups` / `publicTeamMatches` must send leagueType + subLeagueType
   * from the active city-stage tab (not stale leagueDetail.subLeagueType).
   */
  private getGuestSubLeagueTypeForFootballListApis(): string {
    const lt = String(this.getGuestLeagueTypeApi() || 'GENERAL').toUpperCase();
    const effectiveFootballStage =
      this.isGuestFootballSport() && (lt === 'GENERAL' || lt === 'ELITE') && this.guestFootballUiPinnedStage
        ? this.guestFootballUiPinnedStage
        : this.selectedStage;
    const stage = String(effectiveFootballStage || 'GROUPING_STAGE').toUpperCase();

    if (lt === 'REGIONAL') {
      return 'KNOCKOUT';
    }
    if (lt === 'GENERAL') {
      return stage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT';
    }
    const fromLeague = this.getGuestSubLeagueTypeApi();
    if (fromLeague) {
      return fromLeague;
    }
    if (lt === 'ELITE') {
      return stage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'KNOCKOUT';
    }
    return 'GROUPING_STAGE';
  }

  private isGuestKnockoutSubLeagueType(sub: string | undefined): boolean {
    if (!sub) return false;
    const u = String(sub).toUpperCase();
    return u === 'FINAL_KNOCKOUT' || u === 'KNOCKOUT' || u === 'FINAL_QUALIFIERS_GROUPING_STAGE';
  }

  /** Template: league payload is in a knockout stage (FINAL_KNOCKOUT or KNOCKOUT). */
  guestHasKnockoutSubLeagueType(): boolean {
    return this.isGuestKnockoutSubLeagueType(this.leagueData?.subLeagueType);
  }

  /**
   * GENERAL + REGIONAL + ELITE share guest stage tabs on home:
   * Grouping stage vs Final knockout.
   * REGIONAL: only the final knockout tab is shown (no grouping stage).
   */
  guestUsesCityStageTabs(): boolean {
    if (this.isGuestTaekwondoSport()) {
      return true;
    }
    const t = this.getGuestLeagueTypeApi();
    return t === 'GENERAL' || t === 'REGIONAL' || t === 'ELITE';
  }

  /** City league "Grouping stage" tab — hidden for REGIONAL (knockout-only on guest). */
  guestShowCityGroupingStageTab(): boolean {
    if (this.isGuestTaekwondoSport()) {
      return false;
    }
    if (this.isGuestAthleticSport()) {
      return false;
    }
    if (this.isGuestEliteFootballKnockoutOnlyUx()) {
      return false;
    }
    return this.guestUsesCityStageTabs() && this.getGuestLeagueTypeApi() !== 'REGIONAL';
  }

  isGuestGroupingStageButtonActive(): boolean {
    if (this.shouldPinFootballGuestCityStage() && this.guestFootballUiPinnedStage) {
      return this.guestFootballUiPinnedStage === 'GROUPING_STAGE';
    }
    return this.selectedStage === 'GROUPING_STAGE';
  }

  isGuestKnockoutStageButtonActive(): boolean {
    if (this.shouldPinFootballGuestCityStage() && this.guestFootballUiPinnedStage) {
      return this.guestFootballUiPinnedStage === 'FINAL_KNOCKOUT';
    }
    return this.selectedStage === 'FINAL_KNOCKOUT' || this.selectedStage === 'KNOCKOUT';
  }

  isGuestGroupingStageContentActive(): boolean {
    if (this.shouldPinFootballGuestCityStage() && this.guestFootballUiPinnedStage) {
      return this.guestFootballUiPinnedStage === 'GROUPING_STAGE';
    }
    return this.selectedStage === 'GROUPING_STAGE';
  }

  isGuestKnockoutStageContentActive(): boolean {
    if (this.shouldPinFootballGuestCityStage() && this.guestFootballUiPinnedStage) {
      return this.guestFootballUiPinnedStage === 'FINAL_KNOCKOUT';
    }
    return this.selectedStage === 'FINAL_KNOCKOUT' || this.selectedStage === 'KNOCKOUT';
  }

  guestGroupingStageLabelKey(): string {
    if (this.isGuestAthleticSport()) {
      return 'LEAGUE.PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
    }
    return this.guestEffectiveLeagueType() === 'ELITE'
      ? 'LEAGUE.Elite_tournament_grouping_stage'
      : this.sportType == 'football'
        ? 'LEAGUE.Office_tournament_grouping_stage'
        : 'LEAGUE.Office_tournament_grouping_stage_OTHER_SPORT';
  }

  /**
   * Knockout tab disabled state: REGIONAL has only knockout — keep it enabled;
   * GENERAL uses legacy rules (subLeagueType + data present).
   */
  guestKnockoutStageTabDisabled(): boolean {
    if (this.getGuestLeagueTypeApi() === 'REGIONAL') {
      return false;
    }
    return (
      // !this.guestHasKnockoutSubLeagueType() ||
      (
        !(this.knockoutRounds?.length) &&
        !(this.knockoutOngoingMatches?.length) &&
        !(this.knockoutUpcomingMatches?.length) &&
        !(this.knockoutCompletedMatches?.length)
      )
    );
  }

  /** Regional guest uses dedicated knockout stage copy. */
  guestKnockoutStageLabelKey(): string {
    if (this.isGuestTaekwondoSport()) {
      const leagueType = String(this.selectedLeagueType || this.leagueData?.leagueType || '').toUpperCase();
      if (leagueType === 'ELITE') {
        return 'LEAGUE.ELITE_KNOCKOUT_STAGE';
      }
      return 'LEAGUE.KNOCKOUT_STAGE';
    }
    if (this.isGuestAthleticSport()) {
      return this.guestEffectiveLeagueType() === 'ELITE'
        ? 'LEAGUE.ATHLETICS_ELITE_LEAGUE_FINAL_QUALIFIERS'
        : 'LEAGUE.ATHLETICS_GENERAL_LEAGUE_PRELIMINARY_QUALIFIERS';
    }
    const leagueType = String(this.getGuestLeagueTypeApi() || '').toUpperCase();
    if (leagueType === 'ELITE') {
      return 'LEAGUE.Elite_tournament_knockout';
    }
    return leagueType === 'REGIONAL'
      ? 'LEAGUE.City_league_knockout_stage'
      : 'LEAGUE.Final_offices_tournament_knockout';
  }

  /**
   * Requested stage for singlePublicLeague row selection.
   * For REGIONAL knockout flows backend uses KNOCKOUT (not FINAL_KNOCKOUT).
   */
  private getRequestedSubLeagueTypeForSinglePublicLeague(): string | null {
    const selectedLeagueType = String(this.selectedLeagueType || '').toUpperCase();
    const selectedStage = String(this.selectedStage || '').toUpperCase();

    if (this.isGuestTaekwondoSport() && (selectedStage === 'KNOCKOUT' || selectedStage === 'FINAL_KNOCKOUT')) {
      return 'KNOCKOUT';
    }
    if (this.isGuestAthleticSport()) {
      return this.mapGuestSubLeagueTypeForApi(selectedStage) || null;
    }

    if (
      (selectedLeagueType === 'REGIONAL' || selectedLeagueType === 'ELITE') &&
      (selectedStage === 'KNOCKOUT' || selectedStage === 'FINAL_KNOCKOUT')
    ) {
      return 'KNOCKOUT';
    }
    if (selectedStage === 'GROUPING_STAGE' || selectedStage === 'FINAL_KNOCKOUT' || selectedStage === 'KNOCKOUT') {
      return selectedStage;
    }
    return null;
  }

  /** Knockout-specific endpoints should send the backend subLeagueType when known (e.g. KNOCKOUT). */
  private getGuestKnockoutSubLeagueTypeForApis(): string {
    if (this.isGuestTaekwondoSport()) {
      return 'KNOCKOUT';
    }
    if (this.isGuestAthleticSport()) {
      return (
        this.mapGuestSubLeagueTypeForApi(this.selectedStage) ||
        'FINAL_QUALIFIERS_GROUPING_STAGE'
      );
    }
    if (this.getGuestLeagueTypeApi() === 'REGIONAL') {
      return 'KNOCKOUT';
    }
    if (String(this.getGuestLeagueTypeApi() || '').toUpperCase() === 'ELITE') {
      return 'KNOCKOUT';
    }
    const sub = this.getGuestSubLeagueTypeApi();
    if (sub && this.isGuestKnockoutSubLeagueType(sub)) {
      return sub;
    }
    return 'FINAL_KNOCKOUT';
  }

  getLeagueResultTable(): void {
    this.allGroups = [];
    this.resultTableArray = [];
    // Standings groups API applies to GENERAL/ELITE flows only (not REGIONAL).
    if (String(this.getGuestLeagueTypeApi() || '').toUpperCase() === 'REGIONAL') {
      return;
    }
    const obj: any = { leagueId: this.leagueId, sportType: this.sportType };
    if (this.isGuestAthleticSport()) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = this.mapGuestSubLeagueTypeForApi(this.selectedStage) || this.selectedStage;
    } else {
      const leagueType = String(this.getGuestLeagueTypeApi() || '').toUpperCase();
      // leagueGroups (grouping view) should carry active league context.
      // Example required: ELITE + GROUPING_STAGE (volleyball guest flow).
      if (leagueType) {
        obj.leagueType = leagueType;
      }
      const stage = String(this.selectedStage || '').toUpperCase();
      if (leagueType === 'ELITE') {
        obj.subLeagueType = stage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'KNOCKOUT';
      } else if (leagueType === 'GENERAL') {
        obj.subLeagueType = stage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT';
      } else if (leagueType === 'REGIONAL') {
        obj.subLeagueType = 'KNOCKOUT';
      }
    }
    this.api.getData(this.api.apiUrl.leagueGroups, obj).subscribe((resp: any) => {
      if (resp.data && resp.data.length > 0) {
        this.allGroups = resp.data;
        this.storageService.setItem('groups', JSON.stringify(resp.data));
        this.selectGroup(resp.data[0]._id, 0);
      } else {
        this.resultTableArray = [];
      }
    });
  }

  getResultTable(groupId: string): void {
    if (!groupId) return;
    if (this.isGuestAthleticSport()) {
      const obj: any = { groupId: String(groupId) };
      this.api.getData(this.api.apiUrl.individualGetStandingTable, obj).subscribe((resp: any) => {
        const payload = resp?.data ?? resp;
        const rows = Array.isArray(payload?.standingTable) ? payload.standingTable : [];
        this.resultTableArray = rows.map((row: any) => ({
          ...row,
          // Keepp compatibility with existing standing table bindings if this section is shown.
          name:
            this.api.currentLanguage === 'ar'
              ? (row?.arabicFullName || row?.fullName || '--')
              : (row?.fullName || row?.arabicFullName || '--'),
          teamId_a_school: row?.schoolId || row?.schoolInfo || { en: '--', ar: '--' },
          mp: row?.mp ?? '--',
          win: row?.win ?? '--',
          draw: row?.draw ?? '--',
          loose: row?.loose ?? '--',
          gf: row?.gf ?? '--',
          ga: row?.ga ?? '--',
          gd: row?.gd ?? '--',
          points: row?.points ?? row?.score ?? '--',
          isTie: false,
        }));
      }, () => {
        this.resultTableArray = [];
      });
      return;
    }
    const obj: any = {};
    this.api.getData(this.api.apiUrl.groupTeamMatch + '/' + groupId, obj).subscribe((resp: any) => {
      this.resultTableArray = resp.data || [];
    });
  }

  selectGroup(groupId: string, idx: number): void {
    this.groupId = groupId;
    this.activeGroupIndex = idx;
    this.storageService.setItem('groupId', groupId);
    this.storageService.setItem('currentindex', String(idx));
    this.getResultTable(groupId);
  }

  getTeamNameDirection(teamData: any): 'rtl' | 'ltr' | 'auto' {
    if (teamData == null) return 'auto';
    const teamName = typeof teamData === 'string' ? teamData : teamData?.name;
    if (!teamName) {
      const hasArabicSchoolName = teamData?.userId?.schoolId?.ar && teamData?.userId?.schoolId?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }
    const trimmedName = String(teamName).trim();
    if (trimmedName.length === 0) return 'auto';
    if (/[\u0600-\u06FF]/.test(trimmedName)) return 'rtl';
    if (/[A-Za-z0-9]/.test(trimmedName.charAt(0))) return 'ltr';
    const hasArabicSchoolName = teamData?.userId?.schoolId?.ar && teamData?.userId?.schoolId?.ar.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
  }

  private getGuestMatchParticipantInfo(match: any, side: 'a' | 'b'): any {
    if (side === 'a') {
      return this.isGuestTaekwondoSport()
        ? (match?.playerId_a_Info || match?.playerId_a || match?.teamId_a_Info)
        : (match?.teamId_a_Info || match?.teamId_a);
    }
    return this.isGuestTaekwondoSport()
      ? (match?.playerId_b_Info || match?.playerId_b || match?.teamId_b_Info)
      : (match?.teamId_b_Info || match?.teamId_b);
  }

  getGuestMatchParticipantId(match: any, side: 'a' | 'b'): string {
    const info = this.getGuestMatchParticipantInfo(match, side);
    return String(
      info?._id ||
      info?.id ||
      info?.playerId ||
      info?.userId?._id ||
      info?.userId ||
      ''
    ).trim();
  }

  getGuestMatchParticipantName(match: any, side: 'a' | 'b'): string {
    const info = this.getGuestMatchParticipantInfo(match, side);
    const rawName = this.api.currentLanguage === 'ar'
      ? (
        info?.fullNameArabic ||
        info?.arabicFullName ||
        info?.arabicName ||
        info?.ar ||
        info?.fullName ||
        info?.name ||
        info?.en ||
        ''
      )
      : (
        info?.fullName ||
        info?.name ||
        info?.en ||
        info?.fullNameArabic ||
        info?.arabicFullName ||
        info?.ar ||
        info?.arabicName ||
        ''
      );
    return this.api.fixTeamName(rawName) || '--';
  }

  getGuestMatchParticipantDirection(match: any, side: 'a' | 'b'): 'rtl' | 'ltr' | 'auto' {
    const info = this.getGuestMatchParticipantInfo(match, side);
    const schoolInfo = side === 'a' ? match?.teamId_a_SchoolInfo : match?.teamId_b_SchoolInfo;
    return this.getTeamNameDirection({ name: info?.name, userId: { schoolId: schoolInfo } });
  }

  getGuestMatchParticipantSchoolName(match: any, side: 'a' | 'b'): string {
    const defaultSchool = side === 'a' ? match?.teamId_a_SchoolInfo : match?.teamId_b_SchoolInfo;
    const info = this.getGuestMatchParticipantInfo(match, side);
    const playerSchool =
      info?.schoolId ||
      info?.school ||
      info?.schoolInfo ||
      info?.userId?.schoolId ||
      info?.userInfo?.schoolId ||
      null;
    const school = (this.isGuestTaekwondoSport() ? (playerSchool || defaultSchool) : (defaultSchool || playerSchool));
    if (!school) return '--';
    if (typeof school === 'string') return school;
    return this.api.currentLanguage === 'en' ? (school?.en || school?.name || '--') : (school?.ar || school?.name || '--');
  }

  private normalizeGuestSidebarMatchStatus(value: any): 'Ongoing' | 'Upcoming' | 'Completed' | 'Pending' {
    const status = String(value || '').trim().toLowerCase();
    if (status === 'ongoing' || status === 'on_going' || status === 'on going' || status === 'live') return 'Ongoing';
    if (status === 'completed' || status === 'approved') return 'Completed';
    if (status === 'pending') return 'Pending';
    return 'Upcoming';
  }

  getGuestHomeSidebarMatches(status: 'Ongoing' | 'Upcoming' | 'Completed'): any[] {
    if (this.isGuestAthleticSport() || this.isGuestTaekwondoSport()) {
      return [];
    }
    // Knockout stage should show knockout cards in sidebar.
    if (this.guestUsesCityStageTabs() && this.isGuestKnockoutStageContentActive()) {
      if (status === 'Ongoing') return this.knockoutOngoingMatches || [];
      if (status === 'Upcoming') return this.knockoutUpcomingMatches || [];
      return this.knockoutCompletedMatches || [];
    }
    // Grouping stage / list mode: derive sidebar cards from public match list.
    const allMatches = Array.isArray(this.publicTeamMatches?.allData) ? this.publicTeamMatches.allData : [];
    return allMatches.filter((row: any) => this.normalizeGuestSidebarMatchStatus(row?.status) === status);
  }

  getGuestMatchCityName(match: any): string {
    const city =
      match?.fieldInfo?.cityInfo ||
      match?.fieldInfo?.city ||
      match?.cityInfo ||
      match?.city ||
      match?.educationAdminDetail?.cityInfo ||
      null;
    if (!city) return '--';
    if (typeof city === 'string') return city;
    return this.api.currentLanguage === 'en' ? (city?.en || city?.name || '--') : (city?.ar || city?.name || '--');
  }

  getGuestMatchDateDisplay(match: any): string {
    if (!match) return '';
    const formatted = this.formatDate(match?.startTime || match?.startDateTimeMilli);
    return formatted || match?.formattedStartTime || '';
  }

  fixTeamName(name: string | null | undefined): string {
    if (!name) return '--';

    const lang = this.api.currentLanguage;

    // 1. Remove hidden RTL/LTR unicode controls
    let cleaned = name.replace(/[\u202A-\u202E\u200E\u200F]/g, '');

    // 2. Normalize underscore spacing
    cleaned = cleaned.replace(/\s*_\s*/g, '_');

    // 3. Fix multiple underscores
    cleaned = cleaned.replace(/_+/g, '_');

    // Split into sections
    let parts = cleaned.split('_');
    // Example: ["ابتدائية المعرفة الأهلية", "أبطال المعرفة الأهلية", "1", "U9"]

    // Only Arabic fixes needed
    if (lang === 'ar') {
      const last = parts[parts.length - 1];     // U9
      const secondLast = parts[parts.length - 2]; // 1

      // Flip only the last two items
      parts[parts.length - 1] = last;
      parts[parts.length - 2] = secondLast;
    }

    // Apply LTR isolation to English/number items
    parts = parts.map(p => /[A-Za-z0-9]/.test(p) ? `\u2066${p}\u2069` : p);

    return parts.join('_');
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

    const fullName = this.fixTeamName(teamName);
    const expansionKey = this.getTeamExpansionKey(matchIndex, teamPosition);
    const isExpanded = this.expandedTeamNames.has(expansionKey);

    if (isExpanded || fullName.length <= maxLength) {
      return fullName;
    }

    const truncated = fullName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(255,255,255,0.7); cursor: pointer; text-decoration: underline;">...</span>';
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
    this.cdr.detectChanges();
  }

  /**
   * Check if team name is expanded
   */
  isTeamNameExpanded(matchIndex: number, teamPosition: 'a' | 'b'): boolean {
    const expansionKey = this.getTeamExpansionKey(matchIndex, teamPosition);
    return this.expandedTeamNames.has(expansionKey);
  }

  /**
   * Get unique key for school name expansion (combines match index and team position)
   */
  getSchoolExpansionKey(matchIndex: number, teamPosition: 'a' | 'b'): string {
    return `${matchIndex}_school_${teamPosition}`;
  }

  /**
   * Get school name display with truncation and expandable ellipsis
   */
  getSchoolNameDisplay(matchIndex: number, teamPosition: 'a' | 'b', schoolInfo: any, maxLength: number = 30): string {
    if (!schoolInfo) return '--';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return '--';

    const expansionKey = this.getSchoolExpansionKey(matchIndex, teamPosition);
    const isExpanded = this.expandedSchoolNames.has(expansionKey);

    if (isExpanded || schoolName.length <= maxLength) {
      return schoolName;
    }

    const truncated = schoolName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(255,255,255,0.7); cursor: pointer; text-decoration: underline;">...</span>';
  }

  /**
   * Toggle school name expansion
   */
  toggleSchoolNameExpansion(matchIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getSchoolExpansionKey(matchIndex, teamPosition);

    if (this.expandedSchoolNames.has(expansionKey)) {
      this.expandedSchoolNames.delete(expansionKey);
    } else {
      this.expandedSchoolNames.add(expansionKey);
    }
    this.cdr.detectChanges();
  }

  /**
   * Check if school name is expanded
   */
  isSchoolNameExpanded(matchIndex: number, teamPosition: 'a' | 'b'): boolean {
    const expansionKey = this.getSchoolExpansionKey(matchIndex, teamPosition);
    return this.expandedSchoolNames.has(expansionKey);
  }

  /**
   * Get school name direction
   */
  getSchoolNameDirection(schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!schoolInfo) return 'auto';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return 'auto';

    // Check if school name contains Arabic characters
    const hasArabicChars = /[\u0600-\u06FF]/.test(schoolName);
    return hasArabicChars ? 'rtl' : 'ltr';
  }

  /**
   * Get full school name for tooltip
   */
  getFullSchoolName(schoolInfo: any): string {
    if (!schoolInfo) return '--';
    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    return schoolName || '--';
  }

  getEducationAdminExpansionKey(matchIndex: number, teamPosition: 'a' | 'b'): string {
    return `${matchIndex}_edu_admin_${teamPosition}`;
  }

  getEducationAdminNameDisplay(matchIndex: number, teamPosition: 'a' | 'b', name: string | null | undefined, maxLength: number = 30): string {
    if (!name) return '--';
    const expansionKey = this.getEducationAdminExpansionKey(matchIndex, teamPosition);
    const isExpanded = this.expandedEducationAdminNames.has(expansionKey);
    if (isExpanded || name.length <= maxLength) {
      return name;
    }
    const truncated = name.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(255,255,255,0.7); cursor: pointer; text-decoration: underline;">...</span>';
  }

  toggleEducationAdminNameExpansion(matchIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const expansionKey = this.getEducationAdminExpansionKey(matchIndex, teamPosition);
    if (this.expandedEducationAdminNames.has(expansionKey)) {
      this.expandedEducationAdminNames.delete(expansionKey);
    } else {
      this.expandedEducationAdminNames.add(expansionKey);
    }
    this.cdr.detectChanges();
  }

  isEducationAdminNameExpanded(matchIndex: number, teamPosition: 'a' | 'b'): boolean {
    const expansionKey = this.getEducationAdminExpansionKey(matchIndex, teamPosition);
    return this.expandedEducationAdminNames.has(expansionKey);
  }

  private getLocalizedInfoName(value: any): string {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return this.api.currentLanguage === 'en'
      ? (value?.en || value?.name || '')
      : (value?.ar || value?.name || '');
  }

  getGuestMatchEducationAdminName(match: any, side: 'a' | 'b'): string {
    if (!match) return '';
    const sideTeamInfo = side === 'a' ? match?.teamId_a_Info : match?.teamId_b_Info;
    const info = this.getGuestMatchParticipantInfo(match, side);
    const teamInfo = sideTeamInfo || (side === 'a' ? match?.teamId_a : match?.teamId_b);
    const schoolInfo = side === 'a'
      ? (match?.teamId_a_SchoolInfo || match?.school_a_Info || match?.teamId_a?.schoolId)
      : (match?.teamId_b_SchoolInfo || match?.school_b_Info || match?.teamId_b?.schoolId);
    // Prefer teamMatchesOfGroupKnockout teamId_*_Info.eduAdminDetail (ar/en), not league-level edu admin.
    const candidates = [
      sideTeamInfo?.eduAdminDetail,
      sideTeamInfo?.eduAdminInfo,
      sideTeamInfo?.educationAdminDetail,
      sideTeamInfo?.educationAdminId,
      sideTeamInfo?.userId?.educationAdminId,
      info?.eduAdminDetail,
      info?.eduAdminInfo,
      info?.educationAdminDetail,
      info?.educationAdminId,
      info?.userId?.educationAdminId,
      teamInfo?.eduAdminDetail,
      teamInfo?.eduAdminInfo,
      teamInfo?.educationAdminDetail,
      teamInfo?.educationAdminId,
      teamInfo?.userId?.educationAdminId,
      schoolInfo?.educationAdminDetail,
      schoolInfo?.educationAdminId,
      match?.eduAdminDetail,
      match?.educationAdminDetail,
      match?.educationAdminId,
      match?.eduAdminInfo,
      this.leagueData?.eduAdminInfo,
    ];
    for (const candidate of candidates) {
      const localized = this.getLocalizedInfoName(candidate);
      if (localized) return localized;
    }
    return '';
  }

  isGuestEliteLeagueContext(match?: any): boolean {
    const matchLeagueType = String(match?.leagueType || '').trim().toUpperCase();
    if (matchLeagueType) {
      return matchLeagueType === 'ELITE';
    }
    const activeLeagueType = String(
      this.getGuestLeagueTypeApi() ||
      this.selectedLeagueType ||
      this.leagueData?.leagueType ||
      ''
    ).trim().toUpperCase();
    return activeLeagueType === 'ELITE';
  }


  getpublicTeamMatches(obj?: any) {
    this.api.loaderOn(true);
    let obj1: any = {};
    obj1.leagueId = this.leagueId;
    const effectiveLeagueType = String(this.getGuestLeagueTypeApi() || '').toUpperCase();
    // publicTeamMatches should always carry active league context.
    obj1.leagueType = effectiveLeagueType || 'GENERAL';
    if (this.isGuestFootballSport()) {
      // Keep football list API scoped to the selected league/stage so
      // FINAL_KNOCKOUT cards do not leak into GROUPING_STAGE view.
      obj1.subLeagueType = this.getGuestSubLeagueTypeForFootballListApis();
    } else if (this.shouldUseKnockoutGuestFlow()) {
      obj1.subLeagueType = this.getGuestKnockoutSubLeagueTypeForApis();
    } else {
      const selectedStageSub =
        this.mapGuestSubLeagueTypeForApi(this.selectedStage) ||
        this.getGuestSubLeagueTypeApi() ||
        'GROUPING_STAGE';
      obj1.subLeagueType = selectedStageSub;
    }

    obj1.pageNo = this.publicTeamMatches.currentPage;
    this.form.get('gameStatus')?.value?.length > 0 ? obj1.status = this.form.get('gameStatus')?.value.map((obj) => obj._id).join(',') : '';


    // Add schoolId if selected (guest Taekwondo uses player filter instead)
    if (!this.isGuestTaekwondoSport()) {
      const schoolIdValue = this.form.get('schoolId')?.value;
      if (schoolIdValue) {
        if (typeof schoolIdValue === 'string') {
          obj1.schoolId = schoolIdValue;
        } else if (typeof schoolIdValue === 'object' && schoolIdValue._id) {
          obj1.schoolId = schoolIdValue._id;
        } else if (Array.isArray(schoolIdValue) && schoolIdValue.length > 0) {
          obj1.schoolId = schoolIdValue.map((s: any) => s._id || s).join(',');
        }
      }
    }

    // Add fieldId if selected
    const fieldIdValue = this.form.get('fieldId')?.value;
    if (fieldIdValue) {
      if (typeof fieldIdValue === 'string') {
        obj1.fieldId = fieldIdValue;
      } else if (typeof fieldIdValue === 'object' && fieldIdValue._id) {
        obj1.fieldId = fieldIdValue._id;
      } else if (Array.isArray(fieldIdValue) && fieldIdValue.length > 0) {
        obj1.fieldId = fieldIdValue.map((f: any) => f._id || f).join(',');
      }
    }

    // Merge with any passed object
    // if (obj) {
    //   obj1 = { ...obj1, ...obj };
    // }
    if (this.isGuestTaekwondoSport()) {
      this.applyGuestSportSpecificFiltersToRequest(obj1);
    }

    this.api.getData(this.api.apiUrl.publicTeamMatches, obj1).subscribe((res: any) => {
      if (res.status === 200) {
        let matches = Array.isArray(res?.data?.matches) ? res.data.matches : [];
        if (this.isGuestFootballSport() && obj1?.subLeagueType) {
          const expectedSub = String(obj1.subLeagueType).toUpperCase();
          // Defensive client filter in case backend returns mixed-stage rows.
          matches = matches.filter((row: any) => {
            const rowSub = String(row?.subLeagueType || '').toUpperCase();
            return !rowSub || rowSub === expectedSub;
          });
        }
        this.publicTeamMatches.allData = matches;
        // Pagination must follow backend total count (all pages), not current page length.
        this.publicTeamMatches.totalItems = Number(res?.data?.count || 0) || matches.length;
      }
    });
  }

  formatDate(timestamp: number): string | null {
    const ms = parseMatchStartToMillis(timestamp);
    if (ms === null) {
      return null;
    }
    const dateObj = new Date(ms);
    if (this.api.currentLanguage === 'ar') {
      const datePart = new Intl.DateTimeFormat('ar-SA', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: '2-digit',
      }).format(dateObj);
      const timePart = new Intl.DateTimeFormat('ar-SA', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(dateObj);
      return `${datePart} | ${timePart}`;
    }
    return this.datePipe.transform(dateObj, 'EEEE, MMM dd, yyyy | h:mm a');
  }

  private normalizeAthleticStatus(value: any): 'Ongoing' | 'Upcoming' | 'Completed' {
    const status = String(value || '').toLowerCase();
    if (status === 'ongoing' || status === 'live') return 'Ongoing';
    if (status === 'completed' || status === 'approved') return 'Completed';
    return 'Upcoming';
  }

  private normalizeGuestTaekwondoStatus(value: any): 'Ongoing' | 'Upcoming' | 'Completed' {
    const status = String(value || '').toLowerCase();
    if (status === 'ongoing' || status === 'live') return 'Ongoing';
    if (status === 'completed' || status === 'approved') return 'Completed';
    return 'Upcoming';
  }

  /**
   * School `teamMatchesOfGroup` uses `players[]` with `playerDetail` / `schoolDetail`.
   * Individual `getMatchesByLeagueId` uses flat `playerfullName`, `playerSchool`, etc. per row.
   */
  private resolveAthleticMatchPlayersForCard(row: any): any[] {
    const nested = Array.isArray(row?.players) ? row.players : [];
    if (nested.length > 0) {
      return nested;
    }
    const nameEn = row?.playerfullName || row?.fullName;
    const nameAr = row?.playerarabicFullName || row?.arabicFullName;
    const school =
      row?.playerSchool || row?.schoolName || row?.schoolNameEn || row?.schoolNameAr || row?.schoolNameArabic;
    if (!nameEn && !nameAr && !row?.playerId) {
      return [];
    }
    return [
      {
        playerId: row?.playerId,
        playerDetail: {
          fullName: nameEn || '',
          arabicFullName: nameAr || '',
        },
        schoolDetail: {
          en: school || '',
          ar: school || '',
        },
      },
    ];
  }

  private mapAthleticLeagueDetailMatchToCard(row: any): any {
    const match = row?.matchDetail || row || {};
    const players = this.resolveAthleticMatchPlayersForCard(row);
    const cityEn = row?.city || match?.city;
    const cityAr = row?.city_ar || row?.cityAr || match?.city_ar || match?.cityAr;
    const cityFromFlat =
      cityEn || cityAr
        ? { en: String(cityEn || cityAr || ''), ar: String(cityAr || cityEn || '') }
        : null;
    return {
      ...match,
      ...row,
      cityInfo: row?.cityInfo || match?.cityInfo || row?.educationAdminDetail?.cityInfo || cityFromFlat || {},
      formattedStartTime: this.formatDate(match?.startTime || row?.startTime),
      athleticPlayers: players.map((p: any) => ({
        name: this.getLocalizedAthleticPlayerName(p),
        school: this.api.currentLanguage == 'en'
          ? (p?.schoolDetail?.en || p?.schoolDetail?.ar || '--')
          : (p?.schoolDetail?.ar || p?.schoolDetail?.en || '--'),
      })),
    };
  }

  private getLocalizedAthleticPlayerName(player: any): string {
    if (this.api.currentLanguage === 'ar') {
      return player?.playerDetail?.arabicFullName || player?.playerDetail?.fullName || '--';
    }
    return player?.playerDetail?.fullName || player?.playerDetail?.arabicFullName || '--';
  }

  /** Same group key as `loadAthleticQualifierGroupsForGuestHome` (row.groupId, else row._id). */
  private athleticGuestQualifierRowGroupKey(row: any): string {
    return String(row?.groupId || row?._id || '').trim();
  }

  /** Merge per-player individual rows into one row per scheduled race (shared startTime). */
  private mergeAthleticGuestRowsByRaceKey(rows: any[]): any[] {
    const byRace = new Map<string, any[]>();
    for (const row of rows || []) {
      const t = Number(row?.startTime ?? row?.matchDetail?.startTime ?? 0);
      const key = Number.isFinite(t) && t > 0 ? `t:${t}` : `id:${String(row?._id || '')}`;
      if (!byRace.has(key)) {
        byRace.set(key, []);
      }
      byRace.get(key)!.push(row);
    }
    return Array.from(byRace.values())
      .map((bucket) => {
        const first = bucket[0];
        const players = bucket.flatMap((r: any) => this.resolveAthleticMatchPlayersForCard(r));
        const status =
          first?.status ??
          first?.matchDetail?.status ??
          bucket.find((r: any) => r?.status || r?.matchDetail?.status)?.status ??
          bucket.find((r: any) => r?.matchDetail?.status)?.matchDetail?.status;
        return { ...first, players, status };
      })
      .sort(
        (a, b) =>
          Number(a?.startTime ?? a?.matchDetail?.startTime ?? 0) -
          Number(b?.startTime ?? b?.matchDetail?.startTime ?? 0)
      );
  }

  private normalizeGuestAthleticCalendarYmd(ymd: string): string | null {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(ymd || '').trim());
    if (!m) {
      return null;
    }
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }

  private athleticGuestRowCalendarYmd(row: any): string | null {
    const ms = parseMatchStartToMillis(row?.startTime ?? row?.matchDetail?.startTime);
    if (ms === null) {
      return null;
    }
    const dateObj = new Date(ms);
    if (Number.isNaN(dateObj.getTime())) {
      return null;
    }
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private athleticGuestRowMatchesCalendarDate(row: any, ymd: string): boolean {
    const rowDay = this.athleticGuestRowCalendarYmd(row);
    const needle = this.normalizeGuestAthleticCalendarYmd(ymd);
    return rowDay != null && needle != null && rowDay === needle;
  }

  private loadAthleticRightPanelMatches(): void {
    if (!this.isGuestAthleticSport() || !this.leagueId) {
      this.athleticRightOngoingMatches = [];
      this.athleticRightUpcomingMatches = [];
      this.athleticRightCompletedMatches = [];
      return;
    }
    // Athletic home API must always be called with a concrete groupId.
    // If active group isn't set yet, bootstrap it from loaded groups and wait.
    if (!this.athleticQualifierActiveGroupId) {
      const firstGroupId = String(this.athleticQualifierGroups?.[0]?._id || '').trim();
      if (!firstGroupId) {
        return;
      }
      this.athleticQualifierActiveGroupId = firstGroupId;
    }
    const activeId = String(this.athleticQualifierActiveGroupId || '').trim();
    const pool = (this.guestAthleticQualifierMatchRows || []).filter(
      (row: any) => this.athleticGuestQualifierRowGroupKey(row) === activeId
    );
    const merged = this.mergeAthleticGuestRowsByRaceKey(pool);
    const ongoing: any[] = [];
    const upcoming: any[] = [];
    const completed: any[] = [];
    merged.forEach((row: any) => {
      const card = this.mapAthleticLeagueDetailMatchToCard(row);
      const status = this.normalizeAthleticStatus(
        row?.status || row?.matchDetail?.status || row?.matchDetail?.matchstatus || row?.__bucketStatus
      );
      if (status === 'Ongoing') {
        ongoing.push(card);
      } else if (status === 'Completed') {
        completed.push(card);
      } else {
        upcoming.push(card);
      }
    });
    this.athleticRightOngoingMatches = ongoing;
    this.athleticRightUpcomingMatches = upcoming;
    this.athleticRightCompletedMatches = completed;
    this.athleticGroupCardPage = 1;
  }

  /**
   * Planned match length in ms from root or nested detail (guest Taekwondo knockout rows).
   */
  private normalizeGuestTaekwondoDurationMs(m: any): number {
    const raw = m?.duration ?? m?.matchDetail?.duration;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  /**
   * When the sidebar refresh returns a row without duration, reuse ms from the main knockout lists (same match _id).
   */
  private guestTaekwondoDurationFallbackFromKnockout(row: any): number {
    const id = row?._id;
    if (!id) {
      return 0;
    }
    const pools = [this.knockoutOngoingMatches, this.knockoutUpcomingMatches, this.knockoutCompletedMatches];
    for (const list of pools) {
      if (!Array.isArray(list)) {
        continue;
      }
      const found = list.find((x: any) => x?._id === id);
      if (found) {
        const ms = this.normalizeGuestTaekwondoDurationMs(found);
        if (ms > 0) {
          return ms;
        }
      }
    }
    return 0;
  }

  /**
   * Taekwondo H:M formatting aligned with individual home Taekwondo logic.
   */
  getGuestTaekwondoDurationDisplay(match: any): string {
    let raw = Number(match?.duration ?? match?.matchDetail?.duration ?? 0);
    if (!Number.isFinite(raw) || raw <= 0) {
      raw = this.guestTaekwondoDurationFallbackFromKnockout(match);
    }
    if (!Number.isFinite(raw) || raw <= 0) {
      return '';
    }

    // API may send duration as milliseconds OR as minutes (sometimes float like 6.5).
    // Keep same heuristic used on individual-player home Taekwondo.
    const isMinutesValue = raw < 10000;
    const totalMinutes = isMinutesValue ? raw : raw / 60000;
    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
      return '';
    }

    const hours = Math.floor(totalMinutes / 60);
    const minsFloat = totalMinutes % 60;
    const minsInt = Math.floor(minsFloat);
    const hasFraction = Math.abs(minsFloat - minsInt) > 0.0001;
    const minsDisplay = hasFraction ? minsFloat.toFixed(1).replace(/\.0$/, '') : String(minsInt);
    return `${hours}:${minsDisplay}`;
  }

  /**
   * Unified duration display for guest cards:
   * - Taekwondo: floor-based (same as individual taekwondo)
   * - Elite (non-taekwondo): floor-based H:M (1:30 style)
   * - Other leagues (non-taekwondo): keep rounded display
   */
  getGuestMatchDurationDisplay(match: any): string {
    if (String(this.sportType || '').toLowerCase() === 'taekwondo') {
      return this.getGuestTaekwondoDurationDisplay(match) || '--:--';
    }
    if (String(this.sportType || '').toLowerCase() === 'athletic') {
      return this.getGuestTaekwondoDurationDisplay(match) || '--:--';
    }
    const durationMs = Number(match?.duration);

    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      return '--:--';
    }

    // Always use floor to avoid rounding bugs
    const hoursPart = Math.floor(durationMs / 3600000);
    const minsPart = Math.floor((durationMs % 3600000) / 60000);

    // Optional: keep consistent formatting across all cases
    return `${hoursPart}:${String(minsPart).padStart(2, '0')}`;
  }

  isGuestMatchCompletedStatus(match: any): boolean {
    const status = this.normalizeGuestTaekwondoStatus(
      match?.status || match?.matchstatus || match?.resultStatus
    );
    return status === 'Completed';
  }

  isGuestResultApproved(match: any): boolean {
    return String(match?.resultStatus || '').trim().toLowerCase() === 'approved';
  }

  isElitePendingMatch(match: any): boolean {
    const leagueType = String(match?.leagueType || '').trim().toUpperCase();
    const resultStatus = String(match?.resultStatus || '').trim().toUpperCase();
    return leagueType === 'ELITE' && resultStatus === 'PENDING';
  }

  private normalizeGuestMatchId(value: any): string {
    if (!value) return '';
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'object') {
      return String(
        value?._id ||
        value?.id ||
        value?.playerId ||
        value?.teamId ||
        value?.userId?._id ||
        value?.userId ||
        ''
      ).trim();
    }
    return String(value).trim();
  }

  private getGuestSideCandidateIds(match: any, side: 'a' | 'b'): string[] {
    const participantId = this.getGuestMatchParticipantId(match, side);
    const sideRaw = side === 'a' ? match?.teamId_a : match?.teamId_b;
    const sideInfo = side === 'a' ? match?.teamId_a_Info : match?.teamId_b_Info;
    const playerRaw = side === 'a' ? match?.playerId_a : match?.playerId_b;
    const playerInfo = side === 'a' ? match?.playerId_a_Info : match?.playerId_b_Info;

    return [
      this.normalizeGuestMatchId(participantId),
      this.normalizeGuestMatchId(sideRaw),
      this.normalizeGuestMatchId(sideInfo),
      this.normalizeGuestMatchId(playerRaw),
      this.normalizeGuestMatchId(playerInfo)
    ].filter(Boolean);
  }

  isGuestWinnerSide(match: any, side: 'a' | 'b'): boolean {
    if (!this.isGuestResultApproved(match)) return false;
    const leadId = this.normalizeGuestMatchId(match?.lead);
    if (!leadId) return false;
    return this.getGuestSideCandidateIds(match, side).includes(leadId);
  }

  getGuestWinnerSide(match: any): 'a' | 'b' | null {
    if (this.isGuestWinnerSide(match, 'a')) return 'a';
    if (this.isGuestWinnerSide(match, 'b')) return 'b';
    return null;
  }

  getGuestWinnerName(match: any): string {
    const side = this.getGuestWinnerSide(match);
    return side ? this.getGuestMatchParticipantName(match, side) : '--';
  }

  getGuestWinnerSchoolName(match: any): string {
    const side = this.getGuestWinnerSide(match);
    return side ? this.getGuestMatchParticipantSchoolName(match, side) : '--';
  }

  private loadGuestTaekwondoRightPanelMatches(): void {
    if (!this.isGuestTaekwondoSport() || !this.leagueId) {
      this.guestTaekwondoRightOngoingMatches = [];
      this.guestTaekwondoRightUpcomingMatches = [];
      this.guestTaekwondoRightCompletedMatches = [];
      return;
    }

    const roundId =
      this.storageService.getItem('groupId') ||
      this.knockoutRoundId ||
      this.storageService.getItem('round_id');

    if (!roundId) {
      this.guestTaekwondoRightOngoingMatches = [];
      this.guestTaekwondoRightUpcomingMatches = [];
      this.guestTaekwondoRightCompletedMatches = [];
      return;
    }

    const obj: any = {
      roundId,
      leagueId: this.leagueId,
      sportType: this.sportType,
      leagueType: this.getGuestLeagueTypeApi(),
      subLeagueType: this.getGuestKnockoutSubLeagueTypeForApis()
    };
    // Keep same filter behavior as knockout APIs.
    this.form.get('gameStatus')?.value?.length > 0
      ? obj.status = this.form.get('gameStatus')?.value.map((statusObj) => statusObj._id).join(',')
      : '';

    const fieldIdValue = this.form.get('fieldId')?.value;
    if (fieldIdValue) {
      if (typeof fieldIdValue === 'string') {
        obj.fieldId = fieldIdValue;
      } else if (typeof fieldIdValue === 'object' && fieldIdValue._id) {
        obj.fieldId = fieldIdValue._id;
      } else if (Array.isArray(fieldIdValue) && fieldIdValue.length > 0) {
        obj.fieldId = fieldIdValue.map((f: any) => f._id || f).join(',');
      }
    }

    const filterPayload = this.getActivityFilterPayload();
    const filterKeys = [
      'eduAdminId',
      'subEduAdminId',
      'educationLevelMale',
      'educationLevelFemale',
      'gender',
      'fieldId',
      ...(this.isGuestTaekwondoSport() ? ['playerId'] : ['schoolId']),
    ];
    filterKeys.forEach((key) => {
      const value = (filterPayload as any)[key];
      if (value !== undefined && value !== null && value !== '') {
        (obj as any)[key] = value;
      }
    });
    if (this.isGuestTaekwondoSport()) {
      delete (obj as any).schoolId;
    }
    this.applyGuestSportSpecificFiltersToRequest(obj);
    this.applyGuestTaekwondoPlayerIdToKnockoutMatchesRequest(obj);
    // Guest Taekwondo knockout matches API should not receive educationLevelMale/gender.
    if (this.isGuestTaekwondoSport()) {
      delete obj.educationLevelMale;
      delete obj.gender;
    }

    this.api.getData(this.api.apiUrl.teamMatchesOfGroupKnockout, obj).subscribe({
      next: (res: any) => {
        const wrappers = Array.isArray(res?.data?.matches) ? res.data.matches : [];
        const mapTeamMatches = (wrapperId: string): any[] => {
          const wrapper = wrappers.find((w: any) => String(w?._id || '').toLowerCase() === wrapperId.toLowerCase());
          const list = Array.isArray(wrapper?.teamMatches) ? wrapper.teamMatches : [];
          return list.map((row: any) => {
            const start = row?.startTime || row?.matchDetail?.startTime || row?.startDateTimeMilli || row?.matchDetail?.startDateTimeMilli;
            let durationMs = this.normalizeGuestTaekwondoDurationMs(row);
            if (durationMs <= 0) {
              durationMs = this.guestTaekwondoDurationFallbackFromKnockout(row);
            }
            return {
              ...row,
              sportType: 'taekwondo',
              formattedStartTime: this.formatDate(start) || '',
              ...(durationMs > 0 ? { duration: durationMs } : {}),
            };
          });
        };

        this.guestTaekwondoRightOngoingMatches = mapTeamMatches('Ongoing');
        this.guestTaekwondoRightUpcomingMatches = mapTeamMatches('Upcoming');
        this.guestTaekwondoRightCompletedMatches = mapTeamMatches('Completed');
      },
      error: () => {
        this.guestTaekwondoRightOngoingMatches = [];
        this.guestTaekwondoRightUpcomingMatches = [];
        this.guestTaekwondoRightCompletedMatches = [];
      }
    });
  }

  // Pagination --------
  pageChanged(event: any): void {
    this.publicTeamMatches.currentPage = event.page;
    let obj: any = {};
    obj = JSON.parse(this.storageService.getItem('activityFilterObj'));
    this.getpublicTeamMatches(obj);
  }

  openCenterModal(teamId: any, upcomingTemplate: any) {
    // Guest Taekwondo: player/team name click must not open team modal.
    if (this.isGuestTaekwondoSport()) {
      return;
    }
    this.getTeamDetail(teamId, upcomingTemplate)

  }

  getTeamDetail(template, id) {
    let obj: any = {};
    obj.id = id;
    let newleagugeType = this.storageService.getItem('newleagugeType');
    if (newleagugeType === 'generalLeague') {
      obj['leagueStage'] = 'GENERAL'
    } else if (newleagugeType === 'regionalLeague') {
      obj['leagueStage'] = 'REGIONAL'
    } else if (newleagugeType === 'eliteLeague') {
      obj['leagueStage'] = 'ELITE'
    }
    this.api.getData(this.api.apiUrl.teamDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.myTeam = res.data;
        this.api.showModal(template, 'dialog-centered modal-xl', true);
        jQuery('.modal.fade').addClass(
          'open-contractZoom locationfield viewDetailprofile'
        );
      }
    });
  }



  legaueAndGameStatus() {
    let obj: any = {};
    this.api.getData(this.api.apiUrl.legaueAndGameStatus, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.leagueStageStatus = res.data.leagueStageStatus;
        this.gameStatus = res.data.gameStatus;
      }
    });
  }

  getDropDownListData() {
    this.api.getData(this.api.apiUrl.dropDownList, {}).subscribe((resp) => {
      const educationLevels = resp?.data?.data?.educationLevels || {};
      const boys = educationLevels?.boys || {};
      const boysPrimary = Array.isArray(boys?.primary) ? boys.primary : [];
      const boysSecondary = Array.isArray(boys?.secondary) ? boys.secondary : [];
      const boysHighSchool = Array.isArray(boys?.highSchool) ? boys.highSchool : [];
      this.educationLevelBoyslist = [...boysPrimary, ...boysSecondary, ...boysHighSchool];
      this.educationLevelGirllist = Array.isArray(educationLevels?.girls) ? educationLevels.girls : [];
    })
  }

  /**
   * Read the last-applied activity filter object (built in getpublicleagues)
   * so we can forward the same education / gender / location filters to all
   * guest APIs (singlePublicLeague, leagueDetail, leagueGroupsKnockout,
   * teamMatchOfLeagues, scheduleDatesKnockout, etc).
   */
  private getActivityFilterPayload(): any {
    const raw = this.storageService.getItem('activityFilterObj');
    if (!raw) {
      return {};
    }
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  openViewMapLocation(template: any, data?: any) {
    console.log('dataguest user>>>>', data);
    if (data) {
      this.groupArrangementData = data;
    } else if (!data) {
      this.groupArrangementData = '';
    }
    this.api.showModal(template, 'xl playerteam_pop dialog-centered', true);
  }


  onChangeSport(event: any) {
    const normalizedSport = String(event || '').trim().toLowerCase();
    jQuery('body').attr('sport', normalizedSport);
    this.storageService.setItem('type', normalizedSport);
    this.sportType = normalizedSport;
    this.guestLeagueSelectionTouchedByUser = false;
    this.selectedLeagueType = '';
    this.selectedStage = (normalizedSport === 'taekwondo' || normalizedSport === 'athletic')
      ? 'FINAL_KNOCKOUT'
      : 'GROUPING_STAGE';
    localStorage.setItem('playType', this.selectedStage);
    localStorage.setItem('guestSelectedStage', this.selectedStage);
    this.ensureGuestAthleticFilterFallback();
    this.loadGuestAthleticCoachFilter();
    this.loadGuestTaekwondoPlayers();
    this.getpublicleagues(this.shouldUseKnockoutGuestFlow());
  }

  getScheduleDate(subLeagueTypeOverride?: string) {
    if (this.isGuestAthleticSport()) {
      const athleticObj: any = {
        leagueId: this.leagueId,
        leagueType:
          String(this.selectedLeagueType || this.leagueData?.leagueType || 'GENERAL').toUpperCase() === 'ELITE'
            ? 'ELITE'
            : 'GENERAL',
        subLeagueType:
          subLeagueTypeOverride ||
          this.mapGuestSubLeagueTypeForApi(this.selectedStage) ||
          'FINAL_QUALIFIERS_GROUPING_STAGE',
      };
      if (this.sportType) {
        athleticObj.sportType = this.sportType;
      }
      this.applyGuestSportSpecificFiltersToRequest(athleticObj);
      // Calendar API: send `sportName` (filter or league discipline); omit other category keys.
      delete athleticObj.sportCategoryName;
      delete athleticObj.trackCategory;
      if (
        (athleticObj.sportName === undefined || athleticObj.sportName === null || athleticObj.sportName === '') &&
        this.leagueData?.sportName
      ) {
        athleticObj.sportName = this.leagueData.sportName;
      }
      this.api
        .getData(this.api.apiUrl.individualscheduleMatchesDates, athleticObj)
        .subscribe({
          next: (resp: any) => {
            const rows = Array.isArray(resp?.data) ? resp.data : [];
            this.allDateOriinal = rows;
            this.calendarOptions.events = rows.map((item: any) => ({
              title: item.count,
              start: new Date(item.startDate),
              className: item.status,
              color:
                item.status == 'past'
                  ? 'gray'
                  : (item.status == 'upcoming' || item.status == 'upcomming')
                    ? 'green'
                    : 'blue',
            }));
            this.loadAthleticRightPanelMatches();
            this.popupVisible = false;
            this.calendarPopup = { matches: [] };
          },
          error: () => {
            this.allDateOriinal = [];
            this.calendarOptions.events = [];
            this.athleticRightOngoingMatches = [];
            this.athleticRightUpcomingMatches = [];
            this.athleticRightCompletedMatches = [];
            this.popupVisible = false;
            this.calendarPopup = { matches: [] };
          }
        });
      return;
    }
    let obj: any = {};
    obj.leagueId = this.leagueId;
    if (this.sportType) {
      obj.sportType = this.sportType;
    }
    obj.leagueType = this.getGuestLeagueTypeApi();
    if (subLeagueTypeOverride) {
      obj.subLeagueType = this.isGuestTaekwondoSport()
        ? this.getGuestKnockoutSubLeagueTypeForApis()
        : (this.mapGuestSubLeagueTypeForApi(subLeagueTypeOverride) || subLeagueTypeOverride);
    } else {
      const subFromLeague = this.getGuestSubLeagueTypeApi();
      obj.subLeagueType = this.isGuestTaekwondoSport()
        ? this.getGuestKnockoutSubLeagueTypeForApis()
        : (subFromLeague ?? (this.mapGuestSubLeagueTypeForApi(this.selectedStage) || this.selectedStage));
    }

    // Add schoolId if selected (guest Taekwondo uses player filter instead)
    if (!this.isGuestTaekwondoSport()) {
      const schoolIdValue = this.form.get('schoolId')?.value;
      if (schoolIdValue) {
        if (typeof schoolIdValue === 'string') {
          obj.schoolId = schoolIdValue;
        } else if (typeof schoolIdValue === 'object' && schoolIdValue._id) {
          obj.schoolId = schoolIdValue._id;
        } else if (Array.isArray(schoolIdValue) && schoolIdValue.length > 0) {
          obj.schoolId = schoolIdValue.map((s: any) => s._id || s).join(',');
        }
      }
    }

    // Add fieldId if selected
    const fieldIdValue = this.form.get('fieldId')?.value;
    if (fieldIdValue) {
      if (typeof fieldIdValue === 'string') {
        obj.fieldId = fieldIdValue;
      } else if (typeof fieldIdValue === 'object' && fieldIdValue._id) {
        obj.fieldId = fieldIdValue._id;
      } else if (Array.isArray(fieldIdValue) && fieldIdValue.length > 0) {
        obj.fieldId = fieldIdValue.map((f: any) => f._id || f).join(',');
      }
    }
    this.applyGuestSportSpecificFiltersToRequest(obj);
    // Guest Taekwondo: scheduleDates should not send weight category.
    if (this.isGuestTaekwondoSport()) {
      delete obj.weightCategroy;
      delete obj.playerId;
    }

    this.api
      .getData(this.api.apiUrl.scheduleDates, obj)
      .subscribe((resp) => {
        this.allDateOriinal = resp.data;
        this.calendarOptions.events = resp.data.map((item: any) => {
          const yy = new Date().getFullYear();
          const mm = new Date().getMonth();
          const dd = new Date().getDate();
          return {
            title: item.count,
            start: new Date(item.startDate),
            className: item.status,
            color:
              item.status == 'past'
                ? 'gray'
                : item.status == 'upcomming'
                  ? 'green'
                  : 'blue',
          };
        });
        if (this.isGuestTaekwondoSport()) {
          this.loadGuestTaekwondoRightPanelMatches();
        }
      }, () => {
        if (this.isGuestTaekwondoSport()) {
          this.guestTaekwondoRightOngoingMatches = [];
          this.guestTaekwondoRightUpcomingMatches = [];
          this.guestTaekwondoRightCompletedMatches = [];
        }
      });
  }

  /**
   * Call teamMatchOfLeagues for knockout using subLeagueType from league payload when available.
   */
  getTeamMatchOfLeaguesForFinalKnockout(): void {
    if (!this.leagueId) return;
    // Guest Taekwondo: ongoing/upcoming knockout cards use teamMatchesOfGroupKnockout only,
    // not teamMatchOfLeagues (GENERAL or ELITE). Other sports unchanged.
    if (this.isGuestTaekwondoSport()) {
      return;
    }
    const obj: any = {
      leagueId: this.leagueId,
      subLeagueType: this.getGuestKnockoutSubLeagueTypeForApis(),
      leagueType: this.getGuestLeagueTypeApi()
    };
    if (this.isGuestAthleticSport()) {
      delete obj.subLeagueType;
      delete obj.leagueType;
    }

    // Guest football: do not call teamMatchOfLeagues for KNOCKOUT + ELITE or KNOCKOUT + REGIONAL
    // (knockout cards use other APIs; other sports unchanged).
    const knockoutSub = String(obj.subLeagueType || '').toUpperCase();
    const leagueLt = String(obj.leagueType || '').toUpperCase();
    if (
      !this.isGuestAthleticSport() &&
      this.isGuestFootballSport() &&
      knockoutSub === 'KNOCKOUT' &&
      (leagueLt === 'ELITE' || leagueLt === 'REGIONAL')
    ) {
      return;
    }

    // Forward relevant activity filters (education, gender, location)
    // so teamMatchOfLeague respects the same guest filters.
    const filterPayload = this.getActivityFilterPayload();
    const filterKeys = [
      'eduAdminId',
      'subEduAdminId',
      'educationLevelMale',
      'educationLevelFemale',
      'gender',
      'fieldId',
      'schoolId',
    ];
    filterKeys.forEach((key) => {
      const value = (filterPayload as any)[key];
      if (value !== undefined && value !== null && value !== '') {
        (obj as any)[key] = value;
      }
    });
    this.api.getData(this.api.apiUrl.teamMatchOfLeague, obj).subscribe((resp: any) => {
      this.teamMatchesOfLeague = resp.data;
    });
  }

  /**
   * Call leagueType with id=leagueId (same as regular process).
   */
  getLeagueTypeForGuest(leagueId: string): void {
    if (!leagueId) return;
    this.api.getData(this.api.apiUrl.leagueType, { id: leagueId }).subscribe((resp: any) => {
      this.leagueTypeData = resp.data;

      // First load per sport should follow singlePublicLeague response values.
      // Do not override until user explicitly changes league/stage buttons.
      if (!this.guestLeagueSelectionTouchedByUser) {
        return;
      }

      // Auto-select City league stage button based on backend subLeagueType.
      // REGIONAL guest: only final knockout — always select it and load knockout data.
      // GENERAL: knockout vs grouping from API.
      const subType = this.leagueTypeData?.subLeagueType;
      const lt = this.getGuestLeagueTypeApi();
      if (this.isGuestTaekwondoSport()) {
        this.selectedStage = 'FINAL_KNOCKOUT';
        localStorage.setItem('playType', 'FINAL_KNOCKOUT');
        if (!this.knockoutRounds || this.knockoutRounds.length === 0) {
          this.loadFinalKnockoutRoundsAndMatches();
        }
        if (!this.knockoutOngoingMatches || this.knockoutOngoingMatches.length === 0) {
          this.getTeamMatchOfLeaguesForFinalKnockout();
        }
      } else if (lt === 'REGIONAL') {
        this.selectedStage = 'FINAL_KNOCKOUT';
        localStorage.setItem('playType', 'FINAL_KNOCKOUT');
        if (!this.knockoutRounds || this.knockoutRounds.length === 0) {
          this.loadFinalKnockoutRoundsAndMatches();
        }
        if (!this.knockoutOngoingMatches || this.knockoutOngoingMatches.length === 0) {
          this.getTeamMatchOfLeaguesForFinalKnockout();
        }
      } else if (lt === 'GENERAL' || lt === 'ELITE') {
        if (this.isGuestAthleticSport()) {
          this.selectedStage = 'FINAL_KNOCKOUT';
          localStorage.setItem('playType', 'FINAL_KNOCKOUT');
          localStorage.setItem('guestSelectedStage', 'FINAL_KNOCKOUT');
          return;
        }
        const shouldRespectFootballUserStageLock =
          this.shouldPinFootballGuestCityStage() &&
          this.guestFootballStageLockedByUser &&
          !!this.guestFootballStageLockLeagueId &&
          this.guestFootballStageLockLeagueId === String(leagueId);
        if (shouldRespectFootballUserStageLock) {
          if (this.guestFootballUiPinnedStage) {
            this.selectedStage = this.guestFootballUiPinnedStage;
          }
          return;
        }
        const generalSubType = String(subType || '').toUpperCase();
        if (
          generalSubType === 'FINAL_KNOCKOUT' ||
          generalSubType === 'KNOCKOUT' ||
          generalSubType === 'FINAL_QUALIFIERS_GROUPING_STAGE' ||
          (lt === 'ELITE' && this.isGuestFootballSport())
        ) {
          this.selectedStage = 'FINAL_KNOCKOUT';

          if (!this.knockoutRounds || this.knockoutRounds.length === 0) {
            this.loadFinalKnockoutRoundsAndMatches();
          }
          if (!this.knockoutOngoingMatches || this.knockoutOngoingMatches.length === 0) {
            this.getTeamMatchOfLeaguesForFinalKnockout();
          }
        } else {
          this.selectedStage = 'GROUPING_STAGE';
        }
      }
    });
  }

  dateClick1(event: any): void {
    const rawDate = typeof event === 'string' ? event : event?.dateStr || event?.date || null;
    if (!rawDate) return;

    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) return;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    // Trigger popup API for the selected date.
    // Popup will only be shown if API returns matches.
    this.getgamesList(formattedDate);
  }


  /** Position the date popup directly below the calendar widget (same as reference layout). */
  positionPopupBelowCalendar(): void {
    if (!this.calendarContainer?.nativeElement) return;
    const rect = this.calendarContainer.nativeElement.getBoundingClientRect();
    const offset = 10;
    this.popupTop = rect.bottom + offset;
    this.popupLeft = rect.left;
    this.cdr.detectChanges();
  }

  eventClick(event, type?: any) {
    this.popupLeft =
      this.api.currentLanguage == 'en' ? event.pageX - 300 : event.pageX - 70;
    this.popupTop = event.pageY + 20;
  }


  getgamesList(date: string) {
    if (this.isGuestAthleticSport()) {
      if (!this.leagueId) return;
      this.api.loaderOn(true);
      const dayRows = (this.guestAthleticQualifierMatchRows || []).filter((r: any) =>
        this.athleticGuestRowMatchesCalendarDate(r, date)
      );
      const merged = this.mergeAthleticGuestRowsByRaceKey(dayRows);
      const bucket: Record<string, any[]> = {
        Pending: [],
        Upcoming: [],
        Ongoing: [],
        Completed: [],
      };
      merged.forEach((row: any) => {
        const players = this.resolveAthleticMatchPlayersForCard(row);
        const participantA = players[0] || null;
        const participantB = players[1] || null;
        const statusRaw = String(row?.status || row?.matchstatus || 'Upcoming').toLowerCase();
        const status =
          statusRaw === 'pending'
            ? 'Pending'
            : statusRaw === 'completed'
              ? 'Completed'
              : statusRaw === 'ongoing'
                ? 'Ongoing'
                : 'Upcoming';
        const athleticPlayers = players.map((p: any) => ({
          name: this.getLocalizedAthleticPlayerName(p),
          school:
            this.api.currentLanguage == 'en'
              ? (p?.schoolDetail?.en || p?.schoolDetail?.ar || '--')
              : (p?.schoolDetail?.ar || p?.schoolDetail?.en || '--'),
        }));
        bucket[status].push({
          ...row,
          formattedStartTime: this.formatDate(row?.startTime),
          athleticPlayers,
          teamId_a_Info: participantA
            ? { name: participantA?.playerDetail?.fullName || participantA?.playerDetail?.arabicFullName || '--' }
            : null,
          teamId_b_Info: participantB
            ? { name: participantB?.playerDetail?.fullName || participantB?.playerDetail?.arabicFullName || '--' }
            : null,
          teamId_a_SchoolInfo: participantA?.schoolDetail || null,
          teamId_b_SchoolInfo: participantB?.schoolDetail || null,
        });
      });
      this.calendarPopup = {
        matches: Object.keys(bucket)
          .map((k: string) => ({ _id: k, teamMatches: bucket[k] }))
          .filter((entry: any) => entry.teamMatches.length > 0),
      };
      this.popupVisible = this.calendarPopup.matches.length > 0;
      this.api.loaderOn(false);
      return;
    }
    if (!this.leagueId) return;
    this.api.loaderOn(true);
    const obj: any = {
      matchTime: date,
      leagueId: this.leagueId,
      sportType: this.sportType || 'football',
    };
    const leagueType = this.getGuestLeagueTypeApi();
    // Popup date-click API must follow active league context.
    // ELITE must follow the selected stage:
    // - Grouping tab -> GROUPING_STAGE
    // - Elite tournament knockout tab -> KNOCKOUT
    const normalizedLeagueType = String(leagueType || '').toUpperCase();
    const subLeagueType =
      normalizedLeagueType === 'ELITE'
        ? (String(this.selectedStage || '').toUpperCase() === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'KNOCKOUT')
        : (
          this.isGuestFootballSport()
            ? this.getGuestSubLeagueTypeForFootballListApis()
            : this.getGuestKnockoutSubLeagueTypeForApis()
        );
    if (leagueType) {
      obj.leagueType = leagueType;
    }
    if (subLeagueType) {
      obj.subLeagueType = subLeagueType;
    }
    this.api
      .getData(this.api.apiUrl.publicTeamMatchesPopup, obj)
      .subscribe({
        next: (res: any) => {
          this.calendarPopup = res.data;

          const hasMatches =
            !!res?.data &&
            Array.isArray(res.data.matches) &&
            res.data.matches.some((m: any) => Array.isArray(m.teamMatches) && m.teamMatches.length > 0);

          if (hasMatches) {
            this.popupVisible = true;
          } else {
            this.popupVisible = false;
          }

          this.api.loaderOn(false);
        },
        error: () => {
          this.popupVisible = false;
          this.api.loaderOn(false);
        },
      });
  }

  onCloseDateInfo(event: any) {
    this.popupVisible = false;
  }

  /**
   * Load schools by default with isSchool=true
   */
  loadSchoolsByDefault(): void {
    if (this.api.constants.hideFields['office'] == false) {
      this.schoolPageNo = 0;
      this.schoolIsLastPage = false;
      this.schoolIsLoading = false;
      this.loadSchoolList();
    }
  }

  /**
   * Load schools when Education Admin is selected
   */
  loadSchoolsOnEducationAdminSelect(): void {
    this.schoolArray = [];
    this.schoolArrayAll = [];
    this.schoolPageNo = 0;
    this.schoolIsLastPage = false;
    this.schoolTotalCount = 0;
    this.schoolIdSearch.setValue('');
    this.loadSchoolList();
  }

  /**
   * Load schools when Sub Education Admin is selected
   */
  loadSchoolsOnSubEducationAdminSelect(): void {
    this.schoolArray = [];
    this.schoolArrayAll = [];
    this.schoolPageNo = 0;
    this.schoolIsLastPage = false;
    this.schoolTotalCount = 0;
    this.schoolIdSearch.setValue('');
    this.loadSchoolList();
  }

  /**
   * Search schools with API call
   */
  searchSchools(searchTerm: string): void {
    this.schoolIsLoading = true;
    this.schoolArray = []; // Clear existing results
    this.schoolPageNo = 0;
    this.schoolIsLastPage = false;

    const obj: any = {};
    const subEducationAdminIdValue = this.form.get('subEduAdminId')?.value;
    if (subEducationAdminIdValue && Array.isArray(subEducationAdminIdValue) && subEducationAdminIdValue.length > 0) {
      obj.subEduAdminId = subEducationAdminIdValue[0]._id;
    } else {
      const eduAdminValue = this.form.get('educationAdmin')?.value;
      if (eduAdminValue && Array.isArray(eduAdminValue) && eduAdminValue.length > 0) {
        obj.eduAdminId = eduAdminValue[0]._id;
      }
    }

    obj.search = searchTerm;
    obj.pageNo = this.schoolPageNo;
    obj.isSchool = true;
    obj.pageSize = 20;

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportType || 'football';
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data?.data || [];
        this.schoolTotalCount = res?.data?.count || 0;

        // Update schoolArrayAll with new schools from search results
        newData.forEach(school => {
          const existsInAll = this.schoolArrayAll.some(existing => existing._id === school._id);
          if (!existsInAll) {
            this.schoolArrayAll.push(school);
          }
        });

        this.schoolArray = newData; // Replace with search results

        // Always include the selected school if it exists and is not already in the array
        const selectedSchoolId = this.form.get('schoolId')?.value;
        if (selectedSchoolId) {
          const selectedSchoolExists = this.schoolArray.some(school => {
            const schoolId = school._id || school;
            return schoolId === (selectedSchoolId._id || selectedSchoolId);
          });
          if (!selectedSchoolExists) {
            // Find the selected school from schoolArrayAll and add it to schoolArray
            const selectedSchool = this.schoolArrayAll.find(school => {
              const schoolId = school._id || school;
              return schoolId === (selectedSchoolId._id || selectedSchoolId);
            });
            if (selectedSchool) {
              this.schoolArray = [selectedSchool, ...this.schoolArray];
            }
          }
        }

        this.schoolIsLoading = false;

        // Stop loading when all data fetched
        if (this.schoolArray.length >= this.schoolTotalCount) {
          this.schoolIsLastPage = true;
        }
      },
      error: () => (this.schoolIsLoading = false)
    });
  }

  /**
   * Load school list for infinite scroll
   */
  loadSchoolList(): void {
    if (this.schoolIsLoading || this.schoolIsLastPage) return;
    this.schoolIsLoading = true;

    const obj: any = {};
    const subEducationAdminIdValue = this.form.get('subEduAdminId')?.value;
    if (subEducationAdminIdValue && Array.isArray(subEducationAdminIdValue) && subEducationAdminIdValue.length > 0) {
      obj.subEduAdminId = subEducationAdminIdValue[0]._id;
    } else {
      const eduAdminValue = this.form.get('educationAdmin')?.value;
      if (eduAdminValue && Array.isArray(eduAdminValue) && eduAdminValue.length > 0) {
        obj.eduAdminId = eduAdminValue[0]._id;
      }
    }

    // Include search term if available
    if (this.schoolIdSearch.value && this.schoolIdSearch.value.trim()) {
      obj.search = this.schoolIdSearch.value;
    }

    obj.pageNo = this.schoolPageNo;
    obj.isSchool = true;
    obj.pageSize = 20;

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportType || 'football';
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data?.data || [];
        this.schoolTotalCount = res?.data?.count || 0;

        this.schoolArray = [...this.schoolArray, ...newData];
        this.schoolArrayAll = [...this.schoolArrayAll, ...newData];
        this.schoolIsLoading = false;

        // Stop loading when all data fetched
        if (this.schoolArray.length >= this.schoolTotalCount) {
          this.schoolIsLastPage = true;
        }
      },
      error: () => (this.schoolIsLoading = false)
    });
  }

  /**
   * When dropdown opens
   */
  onSelectOpened(opened: boolean): void {
    if (opened) {
      const panel = this.schoolSelect.panel?.nativeElement;
      if (panel) {
        panel.addEventListener('scroll', this.onScrollHandler.bind(this));
      }
    }
  }

  /**
   * Scroll detection
   */
  onScrollHandler(event: any): void {
    const scrollTop = event.target.scrollTop;
    const scrollHeight = event.target.scrollHeight;
    const clientHeight = event.target.clientHeight;

    if (scrollTop + clientHeight >= scrollHeight - 10 && !this.schoolIsLoading && !this.schoolIsLastPage) {
      this.schoolPageNo++;
      this.loadSchoolList();
    }
  }

  /**
   * Load fields by default with isField=true
   */
  loadFieldsByDefault(): void {
    const obj: any = {
      isField: true,
      sportType: this.sportType
    };

    const selectedGender = String(this.getSingleSelectedIdFromControl('genders') || '').toLowerCase();
    if (selectedGender === 'boy' || selectedGender === 'boys') {
      obj.gender = 'boys';
    } else if (selectedGender === 'girl' || selectedGender === 'girls') {
      obj.gender = 'girls';
    }

    const eduAdminId = this.getSingleSelectedIdFromControl('educationAdmin');
    const subEduAdminId = this.getSingleSelectedIdFromControl('subEduAdminId');
    const educationLevelMale = this.getSingleSelectedIdFromControl('educationLevelMale');
    const educationLevelFemale = this.getSingleSelectedIdFromControl('educationLevelFemale');
    const educationLevel = educationLevelMale || educationLevelFemale;
    if (eduAdminId) obj.eduAdminId = eduAdminId;
    if (subEduAdminId) obj.subEduAdminId = subEduAdminId;
    if (educationLevel) obj.educationLevel = educationLevel;

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportType || 'football';
    }
    if (this.isGuestFootballSport() && String(this.getGuestLeagueTypeApi() || '').toUpperCase() === 'ELITE') {
      obj.leagueType = 'ELITE';
      obj.subLeagueType = 'KNOCKOUT';
    }
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res: any) => {
      this.fieldsArray = res?.data || [];
      this.fieldsArrayAll = res?.data || [];
      const selectedField = this.getSingleSelectedIdFromControl('fieldId');
      if (selectedField && !this.fieldsArrayAll.some((item: any) => String(item?._id || '') === String(selectedField))) {
        this.form.get('fieldId')?.patchValue([], { emitEvent: false });
      }
    });
  }

  ngOnDestroy(): void {
    // Remove storage item
    this.storageService.removeItem('activityFilterObj');

    // Unsubscribe from all subscriptions
    this.subscriptions.forEach(sub => {
      if (sub && !sub.closed) {
        sub.unsubscribe();
      }
    });
    this.subscriptions = [];
  }

  /**
  * Get all completed volleyball set scores in order
  * Returns array of scores from all completed sets (result_a, result_b, result_c, result_d, result_e)
  */
  getAllVolleyballScores(data: any): Array<{ teamA: number, teamB: number }> {
    const sportCandidates = [
      this.sportsTypeByStorage,
      this.sportType,
      data?.sportType,
      data?.sportName,
      data?.leagueSportType
    ]
      .filter(Boolean)
      .map((item: any) => String(item).toLowerCase());
    const isVolleyballSport = sportCandidates.some((item: string) => item.includes('volley'));
    const volleyballResults =
      data?.volleyball_results || data?.volleyballResults || data?.volleyBallResults;

    if (!volleyballResults || !isVolleyballSport) {
      return [];
    }

    const setOrder = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    const scores: Array<{ teamA: number, teamB: number }> = [];

    for (const setKey of setOrder) {
      const result = volleyballResults?.[setKey];
      const isAdded =
        result?.isResultAdded === true ||
        result?.isResultAdded === 'true' ||
        result?.isResultAdded === 1 ||
        result?.isResultAdded === '1';

      if (result && isAdded) {
        scores.push({
          teamA: Number(result?.teamId_a_count ?? 0) || 0,
          teamB: Number(result?.teamId_b_count ?? 0) || 0
        });
      }
    }

    return scores;
  }


  /**
* Check if any volleyball result has isResultAdded: true
*/
  hasVolleyballResultAdded(data: any): boolean {
    const sportCandidates = [
      this.sportsTypeByStorage,
      this.sportType,
      data?.sportType,
      data?.sportName,
      data?.leagueSportType
    ]
      .filter(Boolean)
      .map((item: any) => String(item).toLowerCase());
    const isVolleyballSport = sportCandidates.some((item: string) => item.includes('volley'));
    const volleyballResults =
      data?.volleyball_results || data?.volleyballResults || data?.volleyBallResults;

    if (!volleyballResults || !isVolleyballSport) {
      return false;
    }

    const setKeys = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    return setKeys.some(key => {
      const result = volleyballResults?.[key];
      return (
        !!result &&
        (result?.isResultAdded === true ||
          result?.isResultAdded === 'true' ||
          result?.isResultAdded === 1 ||
          result?.isResultAdded === '1')
      );
    });
  }


}