import { of } from "rxjs";
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  OnDestroy,
  TemplateRef,
  Input,
  ViewChild,
} from "@angular/core";
import { Subscription } from 'rxjs';
import { StorageService } from "../../_services/storage.service";
import { AuthService } from "../../_services/auth.service";
import { MapsAPILoader } from "@agm/core";
import {
  Validators,
  FormBuilder,
  FormGroup,
  FormControl,
} from "@angular/forms";
import {
  CountryISO,
  PhoneNumberFormat,
  SearchCountryField,
} from "ngx-intl-tel-input";
import { MatStepper } from "@angular/material/stepper";
import { NgbDate, NgbDateStruct } from "@ng-bootstrap/ng-bootstrap";
import { DateType } from "ngx-hijri-gregorian-datepicker";
import { START_WITH_ONE, START_WITH_TWO } from "src/app/_services/constants";
import { DatepickerOptions } from "ng2-datepicker";
import dayGridPlugin from "@fullcalendar/daygrid";
import { CalendarOptions } from "@fullcalendar/core";
import { DatePipe } from "@angular/common";
import timeGrigPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { FiltersService } from 'src/app/_services/filters.service';
import { LeagueScopeService } from 'src/app/_services/league-scope.service';
import { ActivatedRoute, Router } from "@angular/router";
import { SharedFiltersService } from 'src/app/_services/shared-filters.service';
declare var jQuery: any;
@Component({
  selector: "app-home",
  templateUrl: "./home.component.html",
  styleUrls: ["./home.component.css"],
})
export class HomeComponent implements OnInit, OnDestroy {
  private subscriptions: Subscription[] = [];
  /**
   * Home league tab: switching type arms once; after leagueDetail loads that type, the next click navigates.
   * If the page already shows the target type (initial load), the first click navigates immediately.
   */
  private homeInnerNavArm: 'GENERAL' | 'REGIONAL' | 'ELITE' | null = null;
  /** When set, tab highlight follows the button the user clicked (not API `leagueType` in the response). */
  private homeSelectedLeagueTab: 'GENERAL' | 'REGIONAL' | 'ELITE' | null = null;
  /**
   * True while handling leagueDetail after filter change: leagueType/subLeagueType and tab highlight
   * come from the API response only (not stored preference or manual tab).
   */
  private homeSyncLeagueFromApiResponse = false;
  /** Tracks Elite+football hiding sub-edu filter so we can reload options when it shows again. */
  private subEduFilterWasHiddenByElite = false;
  isRegEnabled: any;
  staticMessages: any[] = [];
  private directMoveToEliteToastLeagueId: string | null = null;
  /** League data used to render the General/Regional/Elite buttons even when banner is empty. */
  leagueTabsData: any = null;

  private getHomeLeagueTypeForButtons(): 'GENERAL' | 'REGIONAL' | 'ELITE' | '' {
    const lt = String(this.leagueTabsData?.leagueType || this.leagueData?.leagueType || '').toUpperCase();
    if (lt === 'GENERAL' || lt === 'REGIONAL' || lt === 'ELITE') return lt;
    return '';
  }

  /** leagueDetail `isEliteEnable: true` → General, Regional, and Elite tabs are all clickable. */
  private isHomeEliteEnableFromLeagueDetail(): boolean {
    const src: any = this.leagueTabsData || this.leagueData;
    return src?.isEliteEnable === true;
  }

  isHomeGeneralDisabled(): boolean {
    return !this.leagueTabsData?.startDate;
  }

  isHomeRegionalDisabled(): boolean {
    if (!this.leagueTabsData?.startDate) return true;
    if (this.isHomeEliteEnableFromLeagueDetail()) return false;
    const lt = this.getHomeLeagueTypeForButtons();
    if (lt === 'ELITE') return false;
    if (lt === 'REGIONAL') return false;
    return true;
  }

  isHomeEliteDisabled(): boolean {
    if (!this.leagueTabsData?.startDate) return true;
    if (this.isHomeEliteEnableFromLeagueDetail()) return false;
    const lt = this.getHomeLeagueTypeForButtons();
    return lt !== 'ELITE';
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }
  form: FormGroup;
  isFilterOpen: boolean = false;
  status: any = "";
  selectQualified: boolean = false;
  eduAdminDropdownSettings = {};
  subEduAdmindropdownSettings = {};
  genderDropdownSetting = {};
  educationlevelSetting = {};
  officeDropdownSettings = {};
  public genderArray: any = [];
  educationAdmins: any = [];

  public isTP: any = [];
  schoolTypeArr: any = [];
  subEduArray: any = [];
  educationlevel: any = [];
  offices: any = [];
  allSportsTypeList: any = [];

  public sportTypes: FormControl = new FormControl();
  sportType: string = "";
  calendarOptions: CalendarOptions = {
    displayEventTime: false,
    initialView: "dayGridMonth",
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
        title: "abc",
        start: "02-06-2024",
        color: "red",
      },
    ],
    dateClick: (event) => {
      this.dateClick1(event.dateStr);
    },
  };
  coodinatorTeam: TemplateRef<any>;
  user: any;
  fullName: any;
  email: any;
  leagueData: any;
  leagueTypeData: any;
  /** Prefix for per-user keys: home league tab preference must not leak across accounts. */
  private readonly homeLeagueTypeStorageKeyPrefix = 'homeLeagueType';
  /**
   * Home ↔ My Activities UI sync (separate from legacy `homeLeagueType_*`, `playType`, `subLeagueType_Final_Knockout_Flow`).
   * Keys: `klInternalLeagueTab_<userId>_<sport>`, `klInternalSubLeagueTab_<userId>_<sport>`.
   */
  private readonly internalLeagueTabStoragePrefix = 'klInternalLeagueTab';
  private readonly internalSubLeagueTabStoragePrefix = 'klInternalSubLeagueTab';
  /**
   * After the first successful `leagueDetail` on this Home visit, implicit calls may send stored `leagueType`.
   * Until then, omit `leagueType` on implicit requests so stale storage / defaults cannot force GENERAL on bootstrap.
   */
  private homeLeagueDetailBootstrapComplete = false;
  eduLevels: any;
  eduLevelsAll: any;
  date = new Date();
  selectedEduLevel: string = "";
  selectedDates: Date[] = [new Date("2024-04-15"), new Date("2024-04-20")]; // Pre-selected dates
  timerData: any = [];
  options: any = {
    allowMultiSelect: true,
    closeOnClickOutside: true,
    closeOnSelection: true,
  };
  public eduLevelSearch: FormControl = new FormControl();
  sporttypeArr: { _id: string; ar: string; en: string }[];
  SportType: any;
  filteredSportsTypeList: any;
  resultTableArray: any;
  leagueId: any;
  teamMatchesOfLeague: any;
  ongoingMatches: any;
  upcoming: any;
  allDateOriinal: any;
  popupLeft = 0;
  popupTop = 0;
  popupVisible = false;
  calendarPopup: any;
  groupArrangementData: any;
  LeagueType: any;
  subLeagueType: any;
  loggedInUser: any;
  subEduAdmin: any;
  bothGenderOrNot: any;
  isAllowedAllEducationLevel: any;
  authType: any;
  private savedFilters: any;

  // League scope service properties
  leagueScopeSettings: any = null;
  showEduAdminFilter: boolean = true;
  showSubEduAdminFilter: boolean = true;
  showOfficeFilter: boolean = true;

  // League type visibility properties
  showGeneralLeagueButton: boolean = true;
  showRegionalLeagueButton: boolean = true;
  showEliteLeagueButton: boolean = true;

  // Performance optimization: Track form control readiness
  private formControlsReady = {
    gender: false,
    subEduAdmin: false,
    office: false,
    educationLevel: false
  };

  // Update personal info popup properties
  showUpdatePersonalInfoPopup: boolean = false;
  showContractPopup: boolean = false;
  showPlayGroundDetailsPopup: boolean = false;

  // Sports contracts popup properties
  showSportsContractsPopup: boolean = false; // Show by default when user logs in
  role_type: any;
  userRole: any;
  routeParams: any;
  groupId: any;
  index: any;
  allGroups: any;
  /** Rounds data for City league general final knockout (FINAL_KNOCKOUT); populated by getRoundsList(). */
  allRounds: any[] = [];
  /** Knockout matches for FINAL_KNOCKOUT on home (teamMatchesOfGroupKnockout without matchTime). */
  knockoutUpcomingMatches: any[] = [];
  knockoutOngoingMatches: any[] = [];
  knockoutCompletedMatches: any[] = [];
  /** Pagination for knockout match cards: 2 per page. */
  readonly knockoutMatchPageSize = 2;
  knockoutOngoingPage = 1;
  knockoutUpcomingPage = 1;
  knockoutCompletedPage = 1;

  // Check if all form controls are ready and trigger leagueDetail
  private checkFormControlsReady(): void {
    if (Object.values(this.formControlsReady).every(ready => ready)) {
      // All form controls are ready, trigger leagueDetail
      this.leagueDetail();
    }
  }
  constructor(
    private mapsAPILoader: MapsAPILoader,
    private storageService: StorageService,
    public api: AuthService,
    private changeDetection: ChangeDetectorRef,
    private datePipe: DatePipe,
    private fb: FormBuilder,
    private filterState: FiltersService,
    private leagueScopeService: LeagueScopeService,
    private route: ActivatedRoute,
    private router: Router,
    private sharedFilters: SharedFiltersService
  ) {
    // --
    this.authType = JSON.parse(this.storageService.getItem("auth-user"));
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
    const obj: any = {};
    this.api
      .getData(this.api.apiUrl.disableUserRole, obj)
      .subscribe((resp: any) => {
        const bothGender = resp.data.roles.filter((res: any) => {
          return res.role == this.authType.role;
        });
        this.bothGenderOrNot =
          bothGender[0].isRegEligibleKeys.isAllowedBothGender;
        this.isAllowedAllEducationLevel =
          bothGender[0].isRegEligibleKeys.isAllowedAllEducationLevel;

        this.isRegEnabled =
          bothGender[0].isRegEnabled;
        this.storageService.setItem('isRegEnabled', this.isRegEnabled);
      });
    //------
    this.getProfile(); // Call getProfile first
    this.LeagueType = this.storageService.getItem("newleagugeType");
    this.subLeagueType = this.storageService.getItem("playType");
    this.loggedInUser = this.storageService.getUser();
    this.form = this.fb.group({
      eduAdminId: [""],
      subEduAdminId: [""],
      officeId: [""],
      genders: [],
      educationLevel: [],
    });
  }

  ngOnInit(): void {
    this.routeParams = this.router.url.replace('/', '');
    this.sportType = this.storageService.getItem("type");
    this.fetchStaticMessages();
    // Remove legacy global key (before per-user keys); avoids wrong leagueType after account switch.
    this.storageService.removeItem(this.homeLeagueTypeStorageKeyPrefix);
    this.resetHomeLeagueDetailBootstrapState();
    // Clear persisted shared filters when arriving at Home so selections start fresh.
    try { this.sharedFilters.clear(); } catch (err) { }
    //this.leagueDetail();
    this.eduLevelSearch.valueChanges.subscribe(() => {
      let search = this.eduLevelSearch.value.toLowerCase();
      let dataall = this.eduLevels;
      if (search) {
        let filteredData: any = [];
        this.eduLevels = [];
        dataall.forEach((element) => {
          if (this.api.currentLanguage == "en") {
            if (element.admin_en.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element);
            }
          } else {
            if (element.admin_ar.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element);
            }
          }
        });
        this.eduLevels = filteredData;
      } else {
        this.eduLevels = this.eduLevelsAll;
      }
    });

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

    this.genderDropdownSetting = {
      singleSelection: true,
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
      singleSelection: true,
      idField: "_id",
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
          ? "no data avaliable"
          : "لا توجد بيانات متاحة",
    };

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
    this.isTP = [
      { _id: true, en: "Yes", ar: "نعم" },
      { _id: false, en: "No", ar: "لا " },
    ];

    let self = this;
    jQuery(document).ready(function () {
      jQuery(window).resize(function () {
        if (jQuery(window).width() < 768) {
          jQuery(".ongoingcards-cards").slick({
            slidesToShow: 1,
            slidesToScroll: 1,
            arrows: true,
            dots: false,
            // fade: true,
            speed: 300,
            rtl: self.api.currentLanguage == "ar" ? true : false,
            infinite: true,
            centerMode: true,
            centerPadding: "50px",
            autoplaySpeed: 5000,
            autoplay: true,
            responsive: [
              {
                breakpoint: 768,
                settings: {
                  slidesToShow: 1,
                },
              },
              {
                breakpoint: 480,
                settings: {
                  slidesToShow: 1,
                  centerPadding: "20px",
                },
              },
            ],
          });
        } else {
          // jQuery('.ongoingcards-cards').unslick();
        }
      });
    });
    this.savedFilters = this.filterState.getFilters();
    // Persist to sharedFilters immediately when relevant controls change
    try {
      if (this.form && this.subscriptions) {
        this.subscriptions.push(
          this.form.controls['genders'].valueChanges.subscribe(() => this.publishSharedFilters())
        );
        this.subscriptions.push(
          this.form.controls['educationLevel'].valueChanges.subscribe(() => this.publishSharedFilters())
        );
        this.subscriptions.push(
          this.form.controls['subEduAdminId'].valueChanges.subscribe(() => this.publishSharedFilters())
        );
      }
    } catch (err) {
      // swallow any early-init errors
    }
  }

  private fetchStaticMessages(): void {
    const sub = this.api.getData(this.api.apiUrl.staticMessages, {}).subscribe({
      next: (resp: any) => {
        this.staticMessages = Array.isArray(resp?.data) ? resp.data : [];
      },
      error: () => {
        this.staticMessages = [];
      },
    });
    this.subscriptions.push(sub);
  }

  onSelect(date: Date) {
    // Toggle selection
    const index = this.selectedDates.findIndex(
      (d) => d.getTime() === date.getTime()
    );
    if (index === -1) {
      this.selectedDates.push(date);
    } else {
      this.selectedDates.splice(index, 1);
    }
  }


  initGender() {
    this.savedFilters = [];
    // Get gender from profile API (prefer user over authType)
    const profileGender = this.user?.gender || this.authType?.gender;

    // Remove arbitrary timeout - use proper async handling
    //if (this.bothGenderOrNot) {
    if (profileGender == "girl" && this.sportType == "football") {
      // Put girl first so it's selected by default when both options are available
      this.genderArray = [
        { _id: "girl", en: "Female", ar: "بنات" },
        { _id: "boy", en: "Male", ar: "بنين" },
      ];
    } else if (profileGender == "boy") {
      this.genderArray = [{ _id: "boy", en: "Male", ar: "بنين" }];
    } else {
      this.genderArray = [{ _id: "girl", en: "Female", ar: "بنات" }];
    }

    // Restore saved gender if available; otherwise patch by default gender from profile API
    if (this.savedFilters?.gender ? this.savedFilters?.gender : this.user.gender) {
      const savedGenderVal = this.savedFilters.gender ? this.savedFilters.gender : this.user.gender === 'boy' ? 'boy' : 'girl';
      const matchedGender = this.genderArray.find(
        (item: any) => item._id === savedGenderVal
      );
      if (matchedGender) {
        this.form.controls["genders"].patchValue([matchedGender], { emitEvent: false });
        this.getEducationLevel(matchedGender._id);
      }
    } else if (this.genderArray.length > 0 && profileGender) {
      // Patch by default gender from profile API
      const matchedGender = this.genderArray.find(
        (item: any) => item._id === profileGender
      );

      if (matchedGender) {
        // Patch the gender dropdown with profile API gender
        this.form.controls["genders"].patchValue([matchedGender], { emitEvent: false });
        // Send the same gender to getEducationLevel function
        this.getEducationLevel(matchedGender._id);
      } else if (this.genderArray.length === 1) {
        // If profile gender not found but only one option available, use that
        this.form.controls["genders"].patchValue([this.genderArray[0]], { emitEvent: false });
        this.getEducationLevel(this.genderArray[0]._id);
      } else if (profileGender) {
        // If profile gender not found in dropdown options but profile has gender, send it to getEducationLevel
        this.getEducationLevel(profileGender);
      }
    } else if (this.genderArray.length === 1) {
      // If no profile gender but only one option available, use that
      this.form.controls["genders"].patchValue([this.genderArray[0]], { emitEvent: false });
      this.getEducationLevel(this.genderArray[0]._id);
    } else if (profileGender) {
      // If no gender dropdown value but profile has gender, send it to getEducationLevel
      this.getEducationLevel(profileGender);
    }

    // Mark gender as ready
    this.formControlsReady.gender = true;
    this.checkFormControlsReady();

    this.getEducationAdmin();

    // Initialize filter visibility (will be updated when league scope settings are loaded)
    this.initializeFilterVisibility();
  }

  getProfile() {
    let obj: any = {};
    this.api.getData(this.api.getProfileApiUrl(), obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.storageService.saveUser(res.data);
        this.user = res.data;
        const enabledSportTypes = Array.isArray(this.user?.leagueScopeSettings)
          ? this.user.leagueScopeSettings
            .filter((ls: any) => ls?.isSportTypeEnabled)
            .map((ls: any) => ls?.sportType)
          : [];

        // Build sport type dropdown list:
        // - Default (regular accounts): use sportsTypeListGuest (football/handball/volleyball/basketball)
        // - Accounts that have athletic/taekwondo: use full sportsTypeList (excluding "all")
        const userSportTypes: string[] = Array.isArray(this.user?.sportType)
          ? this.user.sportType
          : (this.user?.sportType ? [this.user.sportType] : []);
        const hasAthleticOrTaekwondo = userSportTypes.some((s: string) => {
          const v = (s || '').toLowerCase();
          return v === 'athletic' || v === 'taekwondo';
        });

        const baseSportList = hasAthleticOrTaekwondo
          ? this.api.sportsTypeList.filter((s: any) => s._id !== 'all')
          : this.api.sportsTypeListGuest;

        this.sporttypeArr = baseSportList.filter((s: any) =>
          userSportTypes.includes(s._id) &&
          (enabledSportTypes.length ? enabledSportTypes.includes(s._id) : true)
        );
        // if (this.user) {
        //   this.filteredSportsTypeList = this.sporttypeArr.filter((type) =>
        //     this.user.sportType.includes(type._id)
        //   );
        // }
        this.fullName = this.user.academyName;
        this.email = this.user.email;
        if (this.user.isExternal == false) {
        }

        // Filter education levels by current sportType
        const currentSportType = this.sportType || this.storageService.getItem("type") || '';
        const filterBySportType = (levels: any[]) => {
          if (!levels || !Array.isArray(levels)) return [];
          return levels.filter((level: any) => {
            if (!level || !level.sportType) return false;
            const sportTypes = Array.isArray(level.sportType) ? level.sportType : [level.sportType];
            return sportTypes.includes(currentSportType);
          });
        };

        if (this.user.gender == "boy") {
          const boysPrimary = filterBySportType(res?.data?.educationLevels?.boys?.primary || []);
          const boysSecondary = filterBySportType(res?.data?.educationLevels?.boys?.secondary || []);
          const boysHighSchool = filterBySportType(res?.data?.educationLevels?.boys?.highSchool || []);
          this.eduLevels = [
            ...boysPrimary,
            ...boysSecondary,
            ...boysHighSchool,
          ];
        } else {
          this.eduLevels = filterBySportType(res?.data?.educationLevels?.girls || []);
        }
        this.eduLevelsAll = this.eduLevels;

        // Now that user data is loaded, initialize gender and education admin
        this.initGender();

        // Initialize league scope settings
        this.initializeLeagueScopeSettings();

        // Update league type button visibility
        this.updateLeagueTypeButtonVisibility();

        // Check if update personal info popup should be shown
        // Check condition: operationRquirement > allowToUpdateProfileAtHome > true
        // Initialize flags
        this.showUpdatePersonalInfoPopup = false;
        this.showContractPopup = false;
        this.showPlayGroundDetailsPopup = false;



        if (res?.data?.operationRquirement &&
          Array.isArray(res.data.operationRquirement) &&
          res.data.operationRquirement.length > 0) {
          const operationRequirement = res.data.operationRquirement[0];
          const originalValue = operationRequirement?.allowToUpdateProfileAtHome;

          // Testing line - keep this
          //res.data.operationRquirement[0].allowToUpdateProfileAtHome = false;


          // Check the original value from API
          if (originalValue === true) {
            this.showUpdatePersonalInfoPopup = true;
            this.showContractPopup = false;
            this.showPlayGroundDetailsPopup = false;

          } else {
            // allowToUpdateProfileAtHome is false, check contractStatus

            if (res?.data?.contractStatus && Array.isArray(res.data.contractStatus) && res.data.contractStatus.length > 0) {
              // Get sport type from storage (in case it's not set yet in ngOnInit)
              const currentSportType = this.sportType || this.storageService.getItem("type") || '';
              const currentSportTypeLower = String(currentSportType).toLowerCase();

              // Filter contractStatus by current sport type (keep original comparison behaviour)
              const contractForCurrentSport = res.data.contractStatus.find((contract: any) =>
                contract && contract.sportType === currentSportType
              );

              // Determine if this is an athletic / taekwondo context (used only for role-based hiding)
              const isAthleticOrTaekwondo =
                currentSportTypeLower === 'athletic' || currentSportTypeLower === 'taekwondo';

              // If contract is not assigned for current sport type, decide whether to show contract popup
              // Check both false and undefined/null cases
              if (contractForCurrentSport &&
                (contractForCurrentSport.isAssignedContract === false ||
                  contractForCurrentSport.isAssignedContract === null ||
                  contractForCurrentSport.isAssignedContract === undefined)) {

                const role = res?.data?.role;

                if (isAthleticOrTaekwondo) {
                  // In athletic/taekwondo, hide contract popup for:
                  // reporting coordinator (sela_co), media coordinator (sela_media_co),
                  // regional coordinator (sela_reg_co), regional technical coordinator (sela_reg_tech_co),
                  // field technical coordinator (technical_co), field coordinator (play_ground_co),
                  // keeper, worker and referee.
                  const rolesToHideContractPopup = [
                    'referee',
                    'sela_media_co',
                    'sela_reg_tech_co',
                    'sela_reg_co',
                    'sela_co',
                    'technical_co',
                    'play_ground_co',
                    'keeper',
                    'worker',
                    'scouter',
                  ];

                  const shouldHideContractPopup = rolesToHideContractPopup.includes(role);

                  this.showContractPopup = !shouldHideContractPopup;
                } else {
                  // Regular process (non-athletic/taekwondo) → contract popup except scouter (no contract on home)
                  this.showContractPopup = res?.data?.role !== 'scouter';
                }

                this.showUpdatePersonalInfoPopup = false;
                // Don't show play ground details yet - it will be checked after contract submission
                this.showPlayGroundDetailsPopup = false;

              } else {
                // Contract is assigned, now check for play ground details popup
                // Check if user role is play_ground_co, technical_co, or sela_co
                const allowedRoles = ['play_ground_co', 'technical_co', 'sela_co'];
                const isAllowedRole = allowedRoles.includes(res?.data?.role);

                if (isAllowedRole && Array.isArray(res?.data?.sportTypeField) && res.data.sportTypeField.length > 0) {
                  // Find entry matching current sportType
                  const sportTypeFieldEntry = res.data.sportTypeField.find((field: any) =>
                    field && field.type === currentSportType
                  );

                  // Check if isFieldUpdated === false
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
              }
            } else {
              this.showPlayGroundDetailsPopup = false;
            }
          }
        } else {
          this.showPlayGroundDetailsPopup = false;
        }


      }
    });
  }

  /**
   * Initialize league scope settings from profile data
   */
  initializeLeagueScopeSettings() {
    // Load league scope settings from profile API
    this.loadLeagueScopeSettingsFromProfile();

    // Subscribe to league scope settings changes
    this.leagueScopeService.leagueScopeSettings$.subscribe(settings => {
      if (settings && settings.length > 0) {
        this.leagueScopeSettings = settings;
        // Apply filter visibility based on league scope settings
        this.applyLeagueScopeFilterVisibility();
      }
    });
  }

  /**
   * Load league scope settings from profile API
   */
  loadLeagueScopeSettingsFromProfile() {
    let obj: any = {};
    this.api.getData(this.api.getProfileApiUrl(), obj).subscribe((res: any) => {
      if (res.status === 200 && res.data && res.data.leagueScopeSettings) {
        // Set the league scope settings in the service
        this.leagueScopeService.setLeagueScopeSettings(res.data.leagueScopeSettings);
      }
    });
  }

  /**
   * Apply filter visibility based on league scope settings and sport type
   */
  applyLeagueScopeFilterVisibility() {
    if (!this.sportType) {
      return;
    }

    // Use the new service methods to determine filter visibility
    this.showEduAdminFilter = this.leagueScopeService.isEduAdminEnabled(this.sportType);
    this.showSubEduAdminFilter = this.leagueScopeService.isSubEduAdminEnabled(this.sportType);
    this.showOfficeFilter = this.leagueScopeService.isOfficeEnabled(this.sportType);

    // Apply additional sport-specific logic
    this.applySportSpecificFilterLogic();
  }

  /**
   * Apply sport-specific filter logic
   */
  applySportSpecificFilterLogic() {
    // Additional sport-specific logic can be added here if needed
    // The main logic is now handled by the league scope service methods

    // Example: if (this.sportType === 'basketball') { ... }
  }

  /**
   * Check if General League button should be shown
   */
  isGeneralLeagueEnabled(): boolean {
    if (!this.user?.leagueScopeSettings || !this.sportType) {
      return true; // Default to show if no data
    }

    // Find the sport-specific league scope settings
    const sportSettings = this.user.leagueScopeSettings.find((ls: any) => ls.sportType === this.sportType);

    if (!sportSettings?.leagueType) {
      return true; // Default to show if no league type data
    }

    const generalLeagueType = sportSettings.leagueType.find((lt: any) => lt.league === 'GENERAL');
    const result = generalLeagueType ? generalLeagueType.isLeagueType : true;
    return result;
  }

  /**
   * Check if Regional League button should be shown
   */
  isRegionalLeagueEnabled(): boolean {
    if (!this.user?.leagueScopeSettings || !this.sportType) {
      return true; // Default to show if no data
    }

    // Find the sport-specific league scope settings
    const sportSettings = this.user.leagueScopeSettings.find((ls: any) => ls.sportType === this.sportType);
    if (!sportSettings?.leagueType) {
      return true; // Default to show if no league type data
    }

    const regionalLeagueType = sportSettings.leagueType.find((lt: any) => lt.league === 'REGIONAL');
    return regionalLeagueType ? regionalLeagueType.isLeagueType : true;
  }

  /**
   * Check if Elite League button should be shown
   */
  isEliteLeagueEnabled(): boolean {
    if (!this.user?.leagueScopeSettings || !this.sportType) {
      return true; // Default to show if no data
    }

    // Find the sport-specific league scope settings
    const sportSettings = this.user.leagueScopeSettings.find((ls: any) => ls.sportType === this.sportType);
    if (!sportSettings?.leagueType) {
      return true; // Default to show if no league type data
    }

    const eliteLeagueType = sportSettings.leagueType.find((lt: any) => lt.league === 'ELITE');
    return eliteLeagueType ? eliteLeagueType.isLeagueType : true;
  }

  /** ELITE row in leagueScopeSettings for the active sport (user profile or service cache). */
  private getEliteLeagueScopeTypeEntry(): any | null {
    const st = this.sportType || this.storageService.getItem('type') || '';
    if (!st) {
      return null;
    }
    let sportSettings: any = null;
    if (Array.isArray(this.user?.leagueScopeSettings)) {
      sportSettings = this.user.leagueScopeSettings.find((ls: any) => ls.sportType === st) || null;
    }
    if (!sportSettings && Array.isArray(this.leagueScopeSettings)) {
      sportSettings = this.leagueScopeSettings.find((ls: any) => ls.sportType === st) || null;
    }
    if (!sportSettings?.leagueType || !Array.isArray(sportSettings.leagueType)) {
      return null;
    }
    return sportSettings.leagueType.find((lt: any) => String(lt?.league || '').toUpperCase() === 'ELITE') || null;
  }

  private getEliteLeagueScopeFlags(): { groupingStage: boolean; knockout: boolean } {
    const elite = this.getEliteLeagueScopeTypeEntry();
    if (!elite) {
      return { groupingStage: true, knockout: true };
    }
    const groupingStage = elite.GROUPING_STAGE === true;
    const knockout = elite.KNOCKOUT === true;
    if (!groupingStage && !knockout) {
      return { groupingStage: true, knockout: true };
    }
    return { groupingStage, knockout };
  }

  /** Home ELITE sub-tab: grouping stage (only when scope enables it). */
  showHomeEliteGroupingStageButton(): boolean {
    return this.getEliteLeagueScopeFlags().groupingStage;
  }

  /** Home ELITE sub-tab: knockout (only when scope enables it). */
  showHomeEliteKnockoutButton(): boolean {
    return this.getEliteLeagueScopeFlags().knockout;
  }

  /**
   * Update league type button visibility
   */
  updateLeagueTypeButtonVisibility() {
    this.showGeneralLeagueButton = this.isGeneralLeagueEnabled();
    this.showRegionalLeagueButton = this.isRegionalLeagueEnabled();
    this.showEliteLeagueButton = this.isEliteLeagueEnabled();
  }

  /**
   * Get the appropriate column class based on number of visible buttons
   */
  getButtonColumnClass(): string {
    const visibleButtonsCount = this.getVisibleButtonsCount();

    if (visibleButtonsCount === 2) {
      return 'col-6 nav-item';
    } else {
      return 'col-4 nav-item';
    }
  }

  /**
   * Count the number of visible league type buttons
   */
  getVisibleButtonsCount(): number {
    let count = 0;

    if (this.loggedInUser?.isExternal === false && this.showGeneralLeagueButton) {
      count++;
    }
    if (this.showRegionalLeagueButton) {
      count++;
    }
    if (this.showEliteLeagueButton) {
      count++;
    }

    return count;
  }

  /**
   * Initialize filter visibility with default values
   */
  initializeFilterVisibility() {
    // Set default visibility (all filters shown by default)
    this.showEduAdminFilter = true;
    this.showSubEduAdminFilter = true;
    this.showOfficeFilter = true;

    // If league scope settings are already available, apply them
    if (this.leagueScopeService.isServiceInitialized()) {
      this.applyLeagueScopeFilterVisibility();
    }
  }

  /**
   * Get sport-specific league scope settings using the new service methods
   */
  getSportSpecificLeagueScopeSettings(): any {
    if (!this.sportType) {
      // Return default settings (all enabled) if no sport type available
      return {
        showEduAdmin: true,
        showSubEduAdmin: true,
        showOffice: true
      };
    }

    // Use the new service methods to check each field condition
    const showEduAdmin = this.leagueScopeService.isEduAdminEnabled(this.sportType);
    const showSubEduAdmin = this.leagueScopeService.isSubEduAdminEnabled(this.sportType);
    const showOffice = this.leagueScopeService.isOfficeEnabled(this.sportType);

    return {
      showEduAdmin,
      showSubEduAdmin,
      showOffice
    };
  }

  private getHomeLeagueTypeStorageKey(): string | null {
    const uid = this.user?._id || this.storageService.getUser()?._id;
    return uid ? `${this.homeLeagueTypeStorageKeyPrefix}_${uid}` : null;
  }

  private setHomeLeagueTypePreference(t: 'GENERAL' | 'REGIONAL' | 'ELITE'): void {
    const key = this.getHomeLeagueTypeStorageKey();
    if (key) {
      this.storageService.setItem(key, t);
    }
  }

  private getStoredHomeLeagueType(): 'GENERAL' | 'REGIONAL' | 'ELITE' | null {
    const key = this.getHomeLeagueTypeStorageKey();
    if (!key) return null;
    const s = this.storageService.getItem(key);
    if (s === 'GENERAL' || s === 'REGIONAL' || s === 'ELITE') return s;
    return null;
  }

  private getResolvedHomeSportTypeForStorage(): string {
    return this.normalizeSportType(this.sportType || this.storageService.getItem('type'));
  }

  private getInternalLeagueTabStorageKey(): string | null {
    const uid = this.user?._id || this.storageService.getUser()?._id;
    const sport = this.getResolvedHomeSportTypeForStorage();
    return uid && sport ? `${this.internalLeagueTabStoragePrefix}_${uid}_${sport}` : null;
  }

  private getInternalSubLeagueTabStorageKey(): string | null {
    const uid = this.user?._id || this.storageService.getUser()?._id;
    const sport = this.getResolvedHomeSportTypeForStorage();
    return uid && sport ? `${this.internalSubLeagueTabStoragePrefix}_${uid}_${sport}` : null;
  }

  private normalizeInternalSubLeagueTabForStorage(
    leagueTab: 'GENERAL' | 'REGIONAL' | 'ELITE',
    subLeagueTab?: string
  ): 'GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT' | null {
    const sub = String(subLeagueTab || '').toUpperCase();
    if (leagueTab === 'REGIONAL') {
      return 'KNOCKOUT';
    }
    if (leagueTab === 'ELITE') {
      if (sub === 'GROUPING_STAGE' || sub === 'KNOCKOUT') {
        return sub;
      }
      return null;
    }
    if (sub === 'GROUPING_STAGE' || sub === 'FINAL_KNOCKOUT') {
      return sub;
    }
    return null;
  }

  /** Persist main league pill + sub-stage for My Activities (new keys only). */
  private persistInternalLeagueUiSelection(
    leagueTab: 'GENERAL' | 'REGIONAL' | 'ELITE',
    subLeagueTab?: string
  ): void {
    const tabKey = this.getInternalLeagueTabStorageKey();
    if (tabKey) {
      this.storageService.setItem(tabKey, leagueTab);
    }
    const normalizedSub = this.normalizeInternalSubLeagueTabForStorage(leagueTab, subLeagueTab);
    const subKey = this.getInternalSubLeagueTabStorageKey();
    if (subKey && normalizedSub) {
      this.storageService.setItem(subKey, normalizedSub);
    }
  }

  /** Reset bootstrap gate on fresh Home entry so the first implicit leagueDetail omits leagueType. */
  private resetHomeLeagueDetailBootstrapState(): void {
    this.homeLeagueDetailBootstrapComplete = false;
  }

  /**
   * Explicit tab/sub-stage arg > per-user stored preference only.
   * Do not use `leagueData.leagueType` from the last leagueDetail response — that caused every follow-up
   * request (and sometimes the first chained call) to send leagueType=GENERAL.
   * Omit the param when neither explicit nor stored (first home load / backend default).
   */
  private resolveLeagueTypeForHomeRequest(explicit?: 'GENERAL' | 'REGIONAL' | 'ELITE'): 'GENERAL' | 'REGIONAL' | 'ELITE' | null {
    if (explicit) return explicit;
    return this.getStoredHomeLeagueType();
  }

  leagueDetail(
    subLeagueType?: string,
    leagueType?: 'GENERAL' | 'REGIONAL' | 'ELITE',
    options?: { syncFromApiResponse?: boolean }
  ) {
    const syncFromApiResponse = options?.syncFromApiResponse === true;
    this.homeSyncLeagueFromApiResponse = syncFromApiResponse;
    if (syncFromApiResponse) {
      this.clearHomeSelectedLeagueTab();
      this.homeInnerNavArm = null;
    }

    let loggedInUser = this.storageService.getUser();
    let obj: any = {};
    this.api.loaderOn(true);
    this.sportType ? (obj.sportType = this.sportType) : "";
    let resolvedLeagueType = syncFromApiResponse
      ? null
      : this.resolveLeagueTypeForHomeRequest(leagueType);
    // First implicit `leagueDetail()` after ngOnInit (checkFormControlsReady): never send leagueType
    // until one response returns — avoids stale `homeLeagueType_*` and matches backend bootstrap contract.
    if (!syncFromApiResponse && leagueType === undefined && !this.homeLeagueDetailBootstrapComplete) {
      resolvedLeagueType = null;
    }
    const requestIncludedLeagueType = !!resolvedLeagueType;
    if (resolvedLeagueType) {
      obj.leagueType = resolvedLeagueType;
      if (obj.leagueType === 'REGIONAL') {
        obj.subLeagueType = 'KNOCKOUT';
      }
    }
    if (subLeagueType) {
      obj.subLeagueType = subLeagueType;
    } else {
      obj.leagueCardUpdateOn = 'home';
    }

    // Get sport-specific league scope settings
    const sportSettings = this.getSportSpecificLeagueScopeSettings();

    if (this.api.constants.version == "v2") {
      obj.system = this.api.constants.system;
      // Only add subEduLevelId if sub education admin filter is enabled
      if (sportSettings.showSubEduAdmin !== false) {
        obj.subEduLevelId = loggedInUser.subEducationAdminId._id;
      }
    } else {
      // Only add officeId if office filter is enabled and sport type is football
      if (this.sportType == "football" && sportSettings.showOffice !== false) {
        obj.officeId = this.form.value.officeId ? this.form.value.officeId[0]?._id : this.user.officeId?._id;
      }
    }

    // Conditionally add eduAdminId based on league scope settings
    if (sportSettings.showEduAdmin !== false) {
      obj.eduAdminId = this.form.value.eduAdminId ? this.form.value.eduAdminId[0]?._id : this.user?.educationAdminId._id;
    }

    // Conditionally add subEducationAdminId based on league scope settings
    if (sportSettings.showSubEduAdmin !== false) {
      obj.subEducationAdminId = this.form.value.subEduAdminId ? this.form.value.subEduAdminId[0]?._id : this.user?.subEducationAdminId._id;
    }

    // Handle educationLevel - always send eduLevelId if available
    if (this.form.value.educationLevel && this.form.value.educationLevel.length > 0) {
      const eduLevel = this.form.value.educationLevel[0];
      if (eduLevel && eduLevel._id) {
        obj.eduLevelId = eduLevel._id;
      }
    } else if (this.api.allowedRolesForEduLevels.includes(this.user?.role) && this.user?.educationLevel && this.user.educationLevel.length > 0) {
      // Fallback to user's education level if form doesn't have value
      const userEduLevel = this.user.educationLevel[0];
      if (typeof userEduLevel === 'string') {
        obj.eduLevelId = userEduLevel;
      } else if (userEduLevel && userEduLevel._id) {
        obj.eduLevelId = userEduLevel._id;
      }
    }

    obj.gender = this.form.value.genders && this.form.value.genders.length > 0
      ? (this.form.value.genders[0]._id == "boy" ? "boy" : "girl")
      : (this.user?.gender || "boy");

    this.filterState.setFilters(obj);

    this.api
      .getData(this.api.apiUrl.leagueDetail, obj)
      .subscribe({
        next: (res: any) => {
          if (res.status === 200) {
            this.homeLeagueDetailBootstrapComplete = true;
            // Drop stale tab storage when this request did not send leagueType (bootstrap), so the next implicit call
            // does not resurrect leagueType=GENERAL from an old session.
            if (!requestIncludedLeagueType) {
              const k = this.getHomeLeagueTypeStorageKey();
              if (k) this.storageService.removeItem(k);
            }
            // res.data.leagueType = 'home';
            let allData = res.data;
            // Manual sub-stage / tab only — filter sync uses leagueDetail response as-is for UI + child APIs.
            if (!this.homeSyncLeagueFromApiResponse) {
              if (subLeagueType) {
                allData.subLeagueType = subLeagueType;
              }
              if (leagueType === 'GENERAL') {
                allData.leagueType = 'GENERAL';
              }
            }
            const detailLeagueType = String(allData?.leagueType || '').toUpperCase();
            const detailSubLeagueType = String(allData?.subLeagueType || '').toUpperCase();
            if (detailLeagueType === 'GENERAL' && detailSubLeagueType) {
              localStorage.setItem('subLeagueType_Final_Knockout_Flow', detailSubLeagueType);
            }
            // Filter sync: always persist API leagueType. Manual: persist only when request/response align.
            if (
              allData.leagueType === 'GENERAL' ||
              allData.leagueType === 'REGIONAL' ||
              allData.leagueType === 'ELITE'
            ) {
              if (this.homeSyncLeagueFromApiResponse) {
                this.setHomeLeagueTypePreference(allData.leagueType);
              } else if (requestIncludedLeagueType) {
                const responseLt = String(allData.leagueType).toUpperCase();
                const requestLt = resolvedLeagueType ? String(resolvedLeagueType).toUpperCase() : '';
                const mayPersist =
                  !!leagueType || !requestLt || responseLt === requestLt;
                if (mayPersist) {
                  this.setHomeLeagueTypePreference(allData.leagueType);
                }
              }
            }
            console.log("🚀 ~ HomeComponent ~ leagueDetail ~ allData:", allData)
            this.leagueId = res.data._id;
            console.log("🚀 ~ HomeComponent ~ leagueDetail ~  this.leagueId:", this.leagueId)
            const isDirect = allData?.isDirectMoveToElite === true;
            this.leagueTabsData = allData;
            // Requirement: when direct move to elite from REGIONAL, show "no league available" banner
            // by clearing leagueData, but keep buttons available via leagueTabsData.
            this.leagueData = isDirect && detailLeagueType === 'REGIONAL' ? null : allData;
            if (this.leagueId) {
              const childCtx = this.resolveHomeChildApiLeagueContext(
                detailLeagueType,
                detailSubLeagueType,
                resolvedLeagueType,
                subLeagueType
              );
              if (
                childCtx.leagueType === 'GENERAL' ||
                childCtx.leagueType === 'REGIONAL' ||
                childCtx.leagueType === 'ELITE'
              ) {
                this.persistInternalLeagueUiSelection(childCtx.leagueType, childCtx.subLeagueType);
              }
              if (this.isHomeKnockoutStage(childCtx.leagueType, childCtx.subLeagueType)) {
                this.clearHomeGroupingStandingData();
                this.allRounds = [];
                this.knockoutUpcomingMatches = [];
                this.knockoutOngoingMatches = [];
                this.knockoutCompletedMatches = [];
                this.getRoundsList(childCtx.leagueType, childCtx.subLeagueType);
              } else if (childCtx.leagueType === 'GENERAL' && childCtx.subLeagueType === 'GROUPING_STAGE') {
                this.allRounds = [];
                this.knockoutUpcomingMatches = [];
                this.knockoutOngoingMatches = [];
                this.knockoutCompletedMatches = [];
                this.getLeagueResultTable();
              } else {
                this.clearHomeGroupingStandingData();
                this.allRounds = [];
                this.knockoutUpcomingMatches = [];
                this.knockoutOngoingMatches = [];
                this.knockoutCompletedMatches = [];
              }
              this.getScheduleDate(childCtx.subLeagueType, childCtx.leagueType);
              this.getTeamMatchesOfLeague(childCtx.subLeagueType, childCtx.leagueType);
            }
            let self = this;
            if (allData.status == "Upcoming" && allData.startDate) {
              setInterval(() => {
                //allData.forEach(function(item: any, key: any) {
                self.api.checkDates(allData);
                self.timerData = self.api.timerCount(allData.startDate);
                allData.counter = self.timerData;
                // });
              }, 1500);
            }
            this.maybeShowDirectMoveToEliteToast(allData, this.leagueId);
            (this.leagueData || this.leagueTabsData)?._id
              ? (this.selectedEduLevel =
                (this.leagueTabsData?.gender == "boy"
                  ? this.leagueTabsData?.educationLevelMale
                  : this.leagueTabsData?.educationLevelFemale))
              : "";
            (this.leagueData || this.leagueTabsData)?._id
              ? this.leagueType((this.leagueData || this.leagueTabsData)._id)
              : "";
            this.reloadSubEduAdminFilterOptionsIfNeeded();
          }
          this.homeSyncLeagueFromApiResponse = false;
        },
        error: () => {
          this.homeSyncLeagueFromApiResponse = false;
        },
      });
  }

  /**
   * After leagueDetail (e.g. education level change), sub-edu multiselect may be re-created via *ngIf.
   * Reload the full list from getEduAdmin when it was hidden for Elite football or data is empty.
   */
  private reloadSubEduAdminFilterOptionsIfNeeded(): void {
    const hiddenByElite = this.isHomeLeagueDetailFootballElite();
    if (!this.shouldShowSubEduAdminFilter()) {
      this.subEduFilterWasHiddenByElite = hiddenByElite;
      return;
    }
    const needsReload =
      this.subEduFilterWasHiddenByElite ||
      !Array.isArray(this.subEduArray) ||
      this.subEduArray.length === 0;
    this.subEduFilterWasHiddenByElite = false;
    if (needsReload) {
      this.reloadSubEduAdminFilterOptions();
    }
  }

  private reloadSubEduAdminFilterOptions(): void {
    if (!this.user || !this.shouldShowSubEduAdminFilter()) return;

    const eduAdminRaw = this.form.get('eduAdminId')?.value;
    let eduAdminId: string | null = null;
    if (Array.isArray(eduAdminRaw) && eduAdminRaw.length > 0) {
      eduAdminId = eduAdminRaw[0]?._id || eduAdminRaw[0] || null;
    } else if (eduAdminRaw && typeof eduAdminRaw === 'object' && eduAdminRaw._id) {
      eduAdminId = eduAdminRaw._id;
    }
    if (!eduAdminId) {
      eduAdminId = this.user.educationAdminId?._id || null;
    }
    if (!eduAdminId) return;

    const currentVal = this.form.get('subEduAdminId')?.value;
    const selectedIds: string[] = [];
    if (Array.isArray(currentVal)) {
      currentVal.forEach((v: any) => {
        const id = v?._id || v;
        if (id) selectedIds.push(String(id));
      });
    }

    const getData: any = { eduAdminId, sportType: this.sportType };
    this.api.getData(this.api.apiUrl.getEduAdmin, getData).subscribe((res: any) => {
      const list = Array.isArray(res?.data) ? res.data : [];
      this.subEduArray = list;

      let toSelect: any[] = [];
      if (selectedIds.length) {
        toSelect = list.filter((item: any) => selectedIds.includes(String(item._id)));
      }
      if (!toSelect.length && this.user.subEducationAdminId?._id) {
        const fromUser = list.find((item: any) => item._id === this.user.subEducationAdminId._id);
        if (fromUser) toSelect = [fromUser];
      }
      if (!toSelect.length && this.savedFilters?.subEducationAdminId) {
        const fromSaved = list.find((item: any) => item._id === this.savedFilters.subEducationAdminId);
        if (fromSaved) toSelect = [fromSaved];
      }
      if (!toSelect.length && list.length > 0) {
        toSelect = [list[0]];
      }
      if (toSelect.length) {
        this.form.controls['subEduAdminId'].patchValue(toSelect, { emitEvent: false });
      }

      setTimeout(() => this.changeDetection.detectChanges(), 0);
    });
  }

  private maybeShowDirectMoveToEliteToast(leagueDetailData: any, leagueId: any): void {
    const id = leagueId != null ? String(leagueId) : '';
    if (!id) return;

    const isDirect = leagueDetailData?.isDirectMoveToElite === true;
    const lt = String(leagueDetailData?.leagueType || '').toUpperCase();
    if (!isDirect || lt !== 'REGIONAL') return;

    // Avoid spamming: show once per leagueId.
    if (this.directMoveToEliteToastLeagueId === id) return;
    this.directMoveToEliteToastLeagueId = id;

    const msgEntry = (Array.isArray(this.staticMessages) ? this.staticMessages : []).find(
      (m: any) => String(m?.type || '').toLowerCase() === 'diretmovetoelite',
    );
    const lang = this.api.currentLanguage || 'en';
    const text =
      lang === 'ar'
        ? (msgEntry?.ar || msgEntry?.en || '')
        : (msgEntry?.en || msgEntry?.ar || '');
    if (!text || !String(text).trim()) return;

    // Use red style for this important notice.
    this.api.toastr.error(text, '', {
      timeOut: 30000,
      extendedTimeOut: 30000,
      closeButton: false,
      tapToDismiss: true,
    });
  }

  leagueType(leagueId: any) {
    this.api
      .getData(this.api.apiUrl.leagueType, { id: leagueId })
      .subscribe((resp) => {
        this.leagueTypeData = resp.data;
      });
  }

  private isHomeKnockoutStage(_leagueType?: string, subLeagueType?: string): boolean {
    const slt = String(subLeagueType || '').toUpperCase();
    return slt === 'FINAL_KNOCKOUT' || slt === 'KNOCKOUT';
  }

  shouldShowHomeKnockoutSection(): boolean {
    const ctx = this.resolveHomeChildApiLeagueContext();
    return this.isHomeKnockoutStage(ctx.leagueType, ctx.subLeagueType);
  }

  /** Raw leagueType/subLeagueType from the latest leagueDetail response (UI / display). */
  private getHomeLeagueContextFromDetail(): { leagueType: string; subLeagueType: string } {
    const src = this.leagueTabsData || this.leagueData;
    return {
      leagueType: String(src?.leagueType || '').toUpperCase(),
      subLeagueType: String(src?.subLeagueType || '').toUpperCase(),
    };
  }

  /**
   * Params for scheduleDates, teamMatchOfLeagues, leagueGroupsKnockout, teamMatchesOfGroupKnockout.
   * REGIONAL: always REGIONAL + KNOCKOUT (stable behaviour).
   * ELITE / GENERAL: leagueDetail response; Elite never uses FINAL_KNOCKOUT.
   */
  private resolveHomeChildApiLeagueContext(
    detailLeagueType?: string,
    detailSubLeagueType?: string,
    requestLeagueType?: 'GENERAL' | 'REGIONAL' | 'ELITE' | null,
    explicitSubLeagueType?: string
  ): { leagueType: string; subLeagueType: string } {
    const detail = this.getHomeLeagueContextFromDetail();
    const detailLt = String(detailLeagueType || detail.leagueType || '').toUpperCase();
    const detailSlt = String(detailSubLeagueType || detail.subLeagueType || '').toUpperCase();

    // Education / sub-edu filter change: child APIs + buttons follow leagueDetail response only.
    if (this.homeSyncLeagueFromApiResponse) {
      return { leagueType: detailLt, subLeagueType: detailSlt };
    }
    const explicitSlt = explicitSubLeagueType
      ? String(explicitSubLeagueType).toUpperCase()
      : '';
    const activeLt = (
      this.homeSelectedLeagueTab ||
      (requestLeagueType ? String(requestLeagueType).toUpperCase() : '') ||
      this.getStoredHomeLeagueType() ||
      detailLt ||
      ''
    ).toUpperCase() as 'GENERAL' | 'REGIONAL' | 'ELITE' | '';

    if (activeLt === 'REGIONAL') {
      return { leagueType: 'REGIONAL', subLeagueType: 'KNOCKOUT' };
    }

    if (activeLt === 'ELITE') {
      const slt = explicitSlt && (explicitSlt === 'GROUPING_STAGE' || explicitSlt === 'KNOCKOUT')
        ? explicitSlt
        : detailLt === 'ELITE' && (detailSlt === 'GROUPING_STAGE' || detailSlt === 'KNOCKOUT')
          ? detailSlt
          : this.resolveHomeSubLeagueTypeForApis('ELITE', detailLt === 'ELITE' ? detailSlt : undefined);
      return { leagueType: 'ELITE', subLeagueType: slt };
    }

    // GENERAL: explicit sub-stage click (Grouping / Final knockout) wins over API/storage fallback
    const generalSlt =
      explicitSlt ||
      detailSlt ||
      this.resolveHomeSubLeagueTypeForApis('GENERAL', detailSlt);
    return {
      leagueType: 'GENERAL',
      subLeagueType: generalSlt,
    };
  }

  /** Group standings + group tabs: only General league grouping stage (not Regional/Elite/Final knockout). */
  shouldShowHomeGroupingStandingTable(): boolean {
    const ctx = this.getHomeLeagueContextFromDetail();
    if (!this.homeSelectedLeagueTab) {
      return ctx.leagueType === 'GENERAL' && ctx.subLeagueType === 'GROUPING_STAGE';
    }
    const lt = this.getEffectiveHomeLeagueTypeForApis() || this.getCurrentHomeLeagueType();
    if (lt !== 'GENERAL') return false;
    const slt = this.resolveHomeSubLeagueTypeForApis(String(lt), ctx.subLeagueType);
    return slt === 'GROUPING_STAGE';
  }

  private clearHomeGroupingStandingData(): void {
    this.allGroups = [];
    this.resultTableArray = [];
  }

  private getHomeKnockoutParams(
    leagueType?: string,
    subLeagueType?: string
  ): { leagueType: 'GENERAL' | 'REGIONAL' | 'ELITE'; subLeagueType: 'FINAL_KNOCKOUT' | 'KNOCKOUT' } | null {
    const ctx = this.resolveHomeChildApiLeagueContext(leagueType, subLeagueType);
    const lt = ctx.leagueType;
    const slt = ctx.subLeagueType;

    if (lt === 'GENERAL' && slt === 'FINAL_KNOCKOUT') {
      return { leagueType: 'GENERAL', subLeagueType: 'FINAL_KNOCKOUT' };
    }
    if (lt === 'REGIONAL' && slt === 'KNOCKOUT') {
      return { leagueType: 'REGIONAL', subLeagueType: 'KNOCKOUT' };
    }
    if (lt === 'ELITE' && slt === 'KNOCKOUT') {
      return { leagueType: 'ELITE', subLeagueType: 'KNOCKOUT' };
    }
    return null;
  }

  openModal(template: TemplateRef<any>) {
    this.api.showModal(template, "lg  dialog-centered", true);
    jQuery(".fade").addClass("modal_center");
    this.changeDetection.detectChanges();
  }

  goTo(leagueId) {
    this.api.navigate("/generalLeague", leagueId);
  }

  private getCurrentHomeLeagueType(): 'GENERAL' | 'REGIONAL' | 'ELITE' | '' {
    const lt = String(this.leagueTabsData?.leagueType || this.leagueData?.leagueType || '').toUpperCase();
    if (lt === 'GENERAL' || lt === 'REGIONAL' || lt === 'ELITE') return lt;
    return '';
  }

  /** User-selected tab wins for child APIs when set; otherwise API `leagueType`. */
  private getEffectiveHomeLeagueTypeForApis(): 'GENERAL' | 'REGIONAL' | 'ELITE' | '' {
    if (this.homeSelectedLeagueTab) return this.homeSelectedLeagueTab;
    return this.getCurrentHomeLeagueType();
  }

  /** REGIONAL → always KNOCKOUT; GENERAL uses `subLeagueType_Final_Knockout_Flow` storage only. */
  private resolveHomeSubLeagueTypeForApis(
    leagueType: string,
    apiSubLeagueType?: string,
    explicitSubLeagueType?: string
  ): string {
    if (explicitSubLeagueType) return explicitSubLeagueType;
    const lt = String(leagueType || '').toUpperCase();
    if (lt === 'REGIONAL') return 'KNOCKOUT';
    if (lt === 'ELITE') {
      const slt = String(apiSubLeagueType || '').toUpperCase();
      // FINAL_KNOCKOUT is General-only; never use it for Elite (e.g. stale storage after filter change).
      if (slt === 'GROUPING_STAGE' || slt === 'KNOCKOUT') return slt;
      const flags = this.getEliteLeagueScopeFlags();
      return flags.groupingStage ? 'GROUPING_STAGE' : (flags.knockout ? 'KNOCKOUT' : 'GROUPING_STAGE');
    }
    const slt = String(apiSubLeagueType || '').toUpperCase();
    if (slt === 'GROUPING_STAGE' || slt === 'FINAL_KNOCKOUT') return slt;
    const stored = this.storageService.getItem('subLeagueType_Final_Knockout_Flow');
    if (stored === 'GROUPING_STAGE' || stored === 'FINAL_KNOCKOUT') return stored;
    return 'GROUPING_STAGE';
  }

  /** Tab highlight + navigation context: user-selected tab wins; else API `leagueType`. */
  private getActiveHomeLeagueTabForUi(): 'GENERAL' | 'REGIONAL' | 'ELITE' | '' {
    if (this.homeSelectedLeagueTab) return this.homeSelectedLeagueTab;
    return this.getCurrentHomeLeagueType();
  }

  /** Active pill: selected button when user clicked a tab; otherwise leagueDetail API `leagueType`. */
  isHomeLeagueTabActive(tab: 'GENERAL' | 'REGIONAL' | 'ELITE'): boolean {
    if (this.getActiveHomeLeagueTabForUi() !== tab) return false;
    if (tab === 'GENERAL' && !this.leagueTabsData?.startDate) return false;
    return true;
  }

  showHomeGeneralSubStageTabs(): boolean {
    if (!this.leagueTabsData?._id) return false;
    if (this.homeSelectedLeagueTab) return this.homeSelectedLeagueTab === 'GENERAL';
    return String(this.leagueTabsData?.leagueType || '').toUpperCase() === 'GENERAL';
  }

  showHomeEliteSubStageTabs(): boolean {
    if (!this.leagueTabsData?._id) return false;
    if (this.homeSelectedLeagueTab) return this.homeSelectedLeagueTab === 'ELITE';
    return String(this.leagueTabsData?.leagueType || '').toUpperCase() === 'ELITE';
  }

  private clearHomeSelectedLeagueTab(): void {
    this.homeSelectedLeagueTab = null;
  }

  /**
   * True when the user should navigate to the inner league page (second click after switch,
   * or first click when home already shows that league type from initial load).
   */
  private shouldNavigateHomeTab(targetType: 'GENERAL' | 'REGIONAL' | 'ELITE'): boolean {
    if (this.homeInnerNavArm === targetType) {
      return true;
    }
    if (!this.homeInnerNavArm && !this.homeSelectedLeagueTab && this.getCurrentHomeLeagueType() === targetType) {
      return true;
    }
    return false;
  }

  private resolveLeagueIdForHomeNavigation(): string {
    return String(this.leagueId || this.leagueTabsData?._id || this.leagueData?._id || '');
  }

  handleHomeGeneralTabClick(_leagueId: any) {
    const src = this.leagueTabsData || this.leagueData;
    if (!src?.startDate) return;
    if (this.shouldNavigateHomeTab('GENERAL')) {
      this.homeInnerNavArm = null;
      this.setHomeLeagueTypePreference('GENERAL');
      this.goTo(this.resolveLeagueIdForHomeNavigation());
      return;
    }
    this.homeSelectedLeagueTab = 'GENERAL';
    this.homeInnerNavArm = 'GENERAL';
    this.setHomeLeagueTypePreference('GENERAL');
    const generalSub = this.resolveHomeSubLeagueTypeForApis(
      'GENERAL',
      String(this.leagueTabsData?.subLeagueType || this.leagueData?.subLeagueType || '')
    );
    this.persistInternalLeagueUiSelection('GENERAL', generalSub);
    this.leagueDetail(undefined, 'GENERAL');
  }

  handleHomeRegionalTabClick(_leagueId: any) {
    const src = this.leagueTabsData || this.leagueData;
    if (!src?.startDate) return;
    const canOpenRegional =
      this.isHomeEliteEnableFromLeagueDetail() ||
      this.leagueTypeData?.leagueType == 'REGIONAL' ||
      this.leagueTypeData?.leagueType == 'ELITE';
    if (!canOpenRegional) return;
    if (this.shouldNavigateHomeTab('REGIONAL')) {
      this.homeInnerNavArm = null;
      this.setHomeLeagueTypePreference('REGIONAL');
      this.goToRegional(this.resolveLeagueIdForHomeNavigation());
      return;
    }
    this.homeSelectedLeagueTab = 'REGIONAL';
    this.homeInnerNavArm = 'REGIONAL';
    this.setHomeLeagueTypePreference('REGIONAL');
    this.storageService.setItem('playType', 'KNOCKOUT');
    this.persistInternalLeagueUiSelection('REGIONAL', 'KNOCKOUT');
    this.leagueDetail(undefined, 'REGIONAL');
  }

  handleHomeEliteTabClick(_leagueId: any) {
    const src = this.leagueTabsData || this.leagueData;
    if (!src?.startDate) return;
    if (this.shouldNavigateHomeTab('ELITE')) {
      this.homeInnerNavArm = null;
      this.setHomeLeagueTypePreference('ELITE');
      this.goToEllite(this.resolveLeagueIdForHomeNavigation());
      return;
    }
    this.homeSelectedLeagueTab = 'ELITE';
    this.homeInnerNavArm = 'ELITE';
    this.setHomeLeagueTypePreference('ELITE');
    const eliteSub = this.resolveHomeSubLeagueTypeForApis(
      'ELITE',
      String(this.leagueTabsData?.subLeagueType || this.leagueData?.subLeagueType || '')
    );
    this.persistInternalLeagueUiSelection('ELITE', eliteSub);
    this.leagueDetail(undefined, 'ELITE');
  }

  /**
   * When user selects City league Grouping stage or City league general final Knockout on home,
   * persist the choice, re-fetch APIs with the selected subLeagueType (GROUPING_STAGE or FINAL_KNOCKOUT).
   */
  onSelectHomeSubStage(subStage: 'GROUPING_STAGE' | 'FINAL_KNOCKOUT') {
    if (!this.leagueData?._id && !this.leagueTabsData?._id) return;
    this.homeSelectedLeagueTab = 'GENERAL';
    this.storageService.setItem('subLeagueType_Final_Knockout_Flow', subStage);
    this.storageService.setItem('playType', subStage === 'GROUPING_STAGE' ? 'general' : 'FINAL_KNOCKOUT');
    this.persistInternalLeagueUiSelection('GENERAL', subStage);
    this.leagueDetail(subStage, 'GENERAL');
  }

  /**
   * Elite home sub-stage selector (ELITE has GROUPING_STAGE / KNOCKOUT).
   * Keep isolated from the GENERAL "final knockout flow" storage keys.
   */
  onSelectHomeEliteSubStage(subStage: 'GROUPING_STAGE' | 'KNOCKOUT') {
    if (!this.leagueData?._id && !this.leagueTabsData?._id) return;
    this.homeSelectedLeagueTab = 'ELITE';
    // Keep existing global playType semantics (used elsewhere for routing), but do not touch GENERAL-only stored sub-stage.
    this.storageService.setItem('playType', subStage === 'GROUPING_STAGE' ? 'general' : 'KNOCKOUT');
    localStorage.setItem('playType', subStage === 'GROUPING_STAGE' ? 'general' : 'KNOCKOUT');
    this.persistInternalLeagueUiSelection('ELITE', subStage);
    this.leagueDetail(subStage, 'ELITE');
  }

  onChangeEducationLevel(event: any) {
    this.selectedEduLevel = event;
    this.leagueDetail(undefined, undefined, { syncFromApiResponse: true });
  }
  onChangeSport(event: any) {
    const selectedSport = this.normalizeSportType(event);

    // Update local sport type + storage first so downstream logic sees the new value
    this.sportType = selectedSport;
    this.storageService.setItem("type", selectedSport);
    this.storageService.setItem("sportType", selectedSport);
    jQuery("body").attr("sport", selectedSport);

    const individualSports = ['athletic', 'taekwondo'];
    // When switching to Taekwondo/Athletic, always navigate into individual-player flow.
    // Keep the existing "update currentSportType" call but avoid the full page reload.
    if (individualSports.includes(selectedSport)) {
      const obj: any = { currentSportType: selectedSport };
      this.api.putData(this.api.apiUrl.update, obj).subscribe((resp: any) => {
        if (resp?.status === 200) {
          this.getProfile();
        }
        this.router.navigate(['/individual-player/home']);
      });
      return;
    }

    // Clear stale league UI before reloading for the new sport.
    this.leagueData = null;
    this.leagueTabsData = null;
    this.clearHomeSelectedLeagueTab();
    this.clearHomeGroupingStandingData();

    // Regular process (football/handball/volleyball/basketball or non team_manager roles)
    this.updatecurrentSport();

    // Apply league scope filter visibility when sport type changes
    this.applyLeagueScopeFilterVisibility();

    // Update league type button visibility when sport type changes
    this.updateLeagueTypeButtonVisibility();

    // Re-fetch education levels for the new sport type
    if (this.user && this.form.controls["genders"]?.value?.length > 0) {
      const genderType = this.form.controls["genders"].value[0]._id;
      this.getEducationLevel(genderType);
    }

    this.leagueDetail(undefined, undefined, { syncFromApiResponse: true });
  }

  private normalizeSportType(input: any): string {
    const raw = (input && typeof input === 'string') ? input : String(input ?? '');
    const v = raw.toLowerCase().trim();
    if (!v) return 'football';
    // Backend/UI sometimes sends "athletics" but UI logic expects "athletic"
    if (v === 'athletics' || v.startsWith('athlet')) return 'athletic';
    if (v.replace(/\s+/g, '') === 'taekwondo') return 'taekwondo';
    return v;
  }
  updatecurrentSport() {
    let obj = {};
    obj["currentSportType"] = this.sportType;
    this.api.putData(this.api.apiUrl.update, obj).subscribe((resp) => {
      if (resp.status == 200) {
        // this.api.toastr.success(this.api.currentLanguage == 'en' ? 'You have been registered in the new sport successfully' : 'تم تسجيلك بنجاح في الرياضة الجديدة');
        this.getProfile();
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      }
    });
  }
  // getResultTable() {
  //   let obj: any = {};
  //   if (!this.LeagueType && !this.subLeagueType) {
  //     obj.leagueType = "GENERAL";
  //     obj.subLeagueType = "GROUPING_STAGE";
  //   } else {
  //     if (
  //       this.subLeagueType == "general" &&
  //       this.LeagueType == "generalLeague"
  //     ) {
  //       (obj.leagueType = "GENERAL"), (obj.subLeagueType = "GROUPING_STAGE");
  //     }

  //     if (
  //       this.subLeagueType == "knockout" &&
  //       this.LeagueType == "generalLeague"
  //     ) {
  //       (obj.leagueType = "GENERAL"), (obj.subLeagueType = "KNOCKOUT");
  //     }

  //     if (
  //       this.subLeagueType == "finalKnockout" &&
  //       this.LeagueType == "generalLeague"
  //     ) {
  //       (obj.leagueType = "GENERAL"), (obj.subLeagueType = "FINAL_KNOCKOUT");
  //     }

  //     if (this.LeagueType == "regionalLeague") {
  //       (obj.leagueType = "REGIONAL"), (obj.subLeagueType = "KNOCKOUT");
  //     }

  //     if (this.subLeagueType == "general" && this.LeagueType == "eliteLeague") {
  //       (obj.leagueType = "ELITE"), (obj.subLeagueType = "GROUPING_STAGE");
  //     }
  //     if (
  //       this.subLeagueType == "knockout" &&
  //       this.LeagueType == "eliteLeague"
  //     ) {
  //       (obj.leagueType = "ELITE"), (obj.subLeagueType = "KNOCKOUT");
  //     }
  //   }
  //   obj.leagueId = this.leagueId;
  //   this.api
  //     .getData(this.api.apiUrl.topTeamsOfLeagues, obj)
  //     .subscribe((resp) => {
  //       this.resultTableArray = resp.data;
  //     });
  // }
  getScheduleDate(subLeagueType?: string, leagueType?: string) {
    const ctx = this.resolveHomeChildApiLeagueContext(leagueType, subLeagueType);
    const params: any = { leagueId: this.leagueId };
    if (ctx.leagueType) {
      params.leagueType = ctx.leagueType;
    }
    if (ctx.subLeagueType) {
      params.subLeagueType = ctx.subLeagueType;
    }
    this.api
      .getData(this.api.apiUrl.scheduleDates, params)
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
              item.status == "past"
                ? "gray"
                : item.status == "upcomming"
                  ? "green"
                  : "blue",
          };
        });
      });
  }

  getTeamMatchesOfLeague(subLeagueType?: string, leagueType?: string) {
    const ctx = this.resolveHomeChildApiLeagueContext(leagueType, subLeagueType);
    const params: any = { leagueId: this.leagueId };
    if (ctx.leagueType) {
      params.leagueType = ctx.leagueType;
    }
    if (ctx.subLeagueType) {
      params.subLeagueType = ctx.subLeagueType;
    }
    this.api
      .getData(this.api.apiUrl.teamMatchOfLeague, params)
      .subscribe((resp) => {
        this.teamMatchesOfLeague = resp.data;
        if (this.teamMatchesOfLeague) {
          this.ongoingMatches = this.teamMatchesOfLeague.onGoing.map((ele) => ({
            ...ele,
            formattedStartTime: ele.startTime != null && ele.startTime !== undefined && !isNaN(Number(ele.startTime)) && Number(ele.startTime) > 0
              ? this.formatDate(ele.startTime)
              : '--',
          }));
        }
        if (this.teamMatchesOfLeague) {
          this.upcoming = this.teamMatchesOfLeague.upcoming.map((ele) => ({
            ...ele,
            formattedStartTime: ele.startTime != null && ele.startTime !== undefined && !isNaN(Number(ele.startTime)) && Number(ele.startTime) > 0
              ? this.formatDate(ele.startTime)
              : '--',
          }));
        }
      });
  }
  formatDate(timestamp: number): any {
    const date = new Date(timestamp);
    return this.datePipe.transform(date, "EEEE, MMM dd, yyyy | h:mm a");
  }

  isRegionalFootballMatchCard(item: any): boolean {
    return (
      String(this.sportType || '').toLowerCase() === 'football' &&
      String(item?.leagueId?.leagueType || this.leagueData?.leagueType || '').toUpperCase() === 'REGIONAL'
    );
  }

  shouldShowRegionalResultScore(item: any): boolean {
    return this.isRegionalFootballMatchCard(item) && String(item?.resultStatus || '').toUpperCase() === 'APPROVED';
  }

  eventClick(event, type?: any) {
    this.popupLeft =
      this.api.currentLanguage == "en" ? event.pageX - 300 : event.pageX - 70;
    this.popupTop = event.pageY + 20;
  }

  dateClick1(event: any): void {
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
      console.log('allDateOriinal', this.allDateOriinal);
      console.log('formattedDate', formattedDate);
      console.log('foundItem', foundItem);
    }
  }

  /**
   * Resolve league context for homepage calendar APIs.
   * Scoped so user-role regional football always sends both leagueType and subLeagueType.
   */
  private getHomeCalendarLeagueContext(): { leagueType?: string; subLeagueType?: string } {
    const ctx = this.resolveHomeChildApiLeagueContext();
    if (ctx.leagueType && ctx.subLeagueType) {
      return { leagueType: ctx.leagueType, subLeagueType: ctx.subLeagueType };
    }
    if (ctx.subLeagueType) {
      return { subLeagueType: ctx.subLeagueType };
    }
    return {};
  }

  getgamesList(date) {
    this.api.loaderOn(true);
    let obj = {};
    obj["matchTime"] = date;
    obj["leagueId"] = this.leagueId;
    const leagueContext = this.getHomeCalendarLeagueContext();
    if (leagueContext.leagueType) {
      obj["leagueType"] = leagueContext.leagueType;
    }
    if (leagueContext.subLeagueType) {
      obj["subLeagueType"] = leagueContext.subLeagueType;
    }
    this.api
      .getData(this.api.apiUrl.teamMatchesOfGroup, obj)
      .subscribe((res: any) => {
        this.popupVisible = true;
        this.calendarPopup = res.data;
      });
  }

  openViewMapLocation(template: any, data?: any): void {
    if (data) {
      this.groupArrangementData = data;
    } else {
      this.groupArrangementData = '';
    }
    this.api.showModal(template, 'xl playerteam_pop  dialog-centered', true);
  }

  onCloseDateInfo(event: any) {
    this.popupVisible = false;
  }

  goToRegional(leagueId) {
    this.api.navigate("/regionalLeague", leagueId);
  }

  goToEllite(leagueId) {
    const flags = this.getEliteLeagueScopeFlags();
    if (this.api.constants.version == "v2") {
      this.storageService.setItem("playType", "knockout");
    } else {
      const playType =
        flags.groupingStage ? "general" : (flags.knockout ? "knockout" : "general");
      this.storageService.setItem("playType", playType);
    }
    this.api.navigate("/eliteLeague", leagueId);
  }

  // Filters work----
  applyFilters() {
    this.leagueDetail(undefined, undefined, { syncFromApiResponse: true });
  }

  resetForm() {
    if (!Object.keys(this.form.value).some((k) => !!this.form.value[k])) {
      this.api.filterResetError();
    } else {
      this.api.loaderOn(true);
      this.form.reset();
    }
  }

  filterBtnClicked() {
    this.status = "";
    this.selectQualified = false;
    this.isFilterOpen = this.isFilterOpen == true ? false : true;
  }

  /**
   * Check if dropdown settings are ready
   */
  isDropdownSettingsReady(settings: any): boolean {
    return settings && settings.idField;
  }

  /**
   * Check if sport type dropdown should be shown
   * Hide for special roles when educationLevel array length > 1
   */
  shouldShowSportTypeDropdown(): boolean {
    if (!this.user) {
      return true; // Default to show if user not loaded
    }

    const hiddenRoles = ['play_ground_co', 'technical_co', 'sela_co', 'worker', 'keeper'];
    const isSpecialRole = hiddenRoles.includes(this.user.role);

    // Hide sportType dropdown if it's a special role AND educationLevel length > 1
    if (isSpecialRole) {
      const hasMultipleEducationLevels = Array.isArray(this.user.educationLevel) && this.user.educationLevel.length > 1;
      if (hasMultipleEducationLevels) {
        return false;
      }
    }

    return !isSpecialRole;
  }

  /**
   * Check if education administration filter should be shown
   * Hide for special roles when sportType is not 'football'
   */
  shouldShowEduAdminFilter(): boolean {
    if (!this.user) {
      return true;
    }

    const isSpecialRole = this.user.role === 'play_ground_co' || this.user.role === 'technical_co' ||
      this.user.role === 'sela_co' || this.user.role === 'worker' || this.user.role === 'keeper';

    if (isSpecialRole && this.sportType !== 'football') {
      return false;
    }

    return this.showEduAdminFilter && !this.form?.controls['eduAdminId']?.disabled;
  }

  /**
   * True when the loaded league detail is football + ELITE (from API `leagueType` / `sportType`).
   * Used to hide the Sub city education administration filter on Home for that context.
   * The league banner applies the same football + ELITE rule to hide `subEduAdminInfo` (see `LeagueBannerComponent`).
   */
  private isHomeLeagueDetailFootballElite(): boolean {
    const src: any = this.leagueData || this.leagueTabsData;
    if (!src) return false;
    const leagueType = String(src.leagueType || '').toUpperCase();
    if (leagueType !== 'ELITE') return false;
    const respSport = String(src.sportType || '').toLowerCase().trim();
    const appSport = String(this.sportType || '').toLowerCase().trim();
    return respSport === 'football' || (!respSport && appSport === 'football');
  }

  /**
   * Check if sub education administration filter should be shown
   * Hide for special roles when sportType is not 'football'
   */
  shouldShowSubEduAdminFilter(): boolean {
    if (!this.user) {
      return true;
    }

    if (this.user.role === 'scouter') {
      return false;
    }

    if (this.isHomeLeagueDetailFootballElite()) {
      return false;
    }

    const isSpecialRole = this.user.role === 'play_ground_co' || this.user.role === 'technical_co' ||
      this.user.role === 'sela_co' || this.user.role === 'worker' || this.user.role === 'keeper';

    if (isSpecialRole && this.sportType !== 'football') {
      return false;
    }

    return this.showSubEduAdminFilter && !this.form?.controls['subEduAdminId']?.disabled;
  }

  /**
   * Check if office filter should be shown
   * Hide for special roles when sportType is not 'football'
   */
  shouldShowOfficeFilter(): boolean {
    if (!this.user) {
      return true;
    }

    const isSpecialRole = this.user.role === 'play_ground_co' || this.user.role === 'technical_co' ||
      this.user.role === 'sela_co' || this.user.role === 'worker' || this.user.role === 'keeper';

    if (isSpecialRole && this.sportType !== 'football') {
      return false;
    }

    return this.sportType === 'football' && this.showOfficeFilter && !this.form?.controls['officeId']?.disabled;
  }

  /**
   * Check if role is one of the special roles that need filters for non-football sports
   */
  isSpecialRoleForFilters(): boolean {
    if (!this.user) {
      return false;
    }
    const specialRoles = ['play_ground_co', 'technical_co', 'sela_co', 'worker', 'keeper'];
    return specialRoles.includes(this.user.role);
  }

  /**
   * Check if filter button should be shown
   * Show for special roles when sportType is not 'football' AND educationLevel length > 1
   */
  shouldShowFilterButton(): boolean {
    if (!this.user) {
      return !this.areAllFiltersHidden();
    }

    // For special roles: show filter button only if educationLevel array length > 1
    if (this.isSpecialRoleForFilters()) {
      if (this.sportType === 'football') {
        return false;
      }
      // Check if educationLevel array exists and has length > 1
      const hasMultipleEducationLevels = Array.isArray(this.user.educationLevel) && this.user.educationLevel.length > 1;
      return hasMultipleEducationLevels;
    }

    return !this.areAllFiltersHidden();
  }

  /**
   * Check if education level filter should be shown
   * Show for special roles when sportType is not 'football'
   */
  shouldShowEducationLevelFilter(): boolean {
    if (!this.form || !this.user) {
      return false;
    }

    // For special roles: show when sportType is not 'football'
    if (this.isSpecialRoleForFilters() && this.sportType !== 'football') {
      return !this.form.controls['educationLevel']?.disabled;
    }

    // Existing logic for other roles
    return !this.form.controls['educationLevel']?.disabled && this.user?.role != 'play_ground_co';
  }

  /** Home filter panel: show gender when API allows both genders; hidden for scouter (profile gender used in APIs). */
  showHomeGenderFilter(): boolean {
    if (this.user?.role === 'scouter') {
      return false;
    }
    return !!this.bothGenderOrNot;
  }

  /**
   * Check if all filters are hidden/not showing
   * Returns true if all filters should be hidden, false otherwise
   */
  areAllFiltersHidden(): boolean {
    // Safety check: if form is not initialized, return false (show filters by default)
    if (!this.form) {
      return false;
    }

    // For special roles with non-football sports, check if gender and education level are visible
    if (this.isSpecialRoleForFilters() && this.sportType !== 'football') {
      const genderVisible = this.showHomeGenderFilter();
      const educationLevelVisible = this.shouldShowEducationLevelFilter();
      return !genderVisible && !educationLevelVisible;
    }

    // Check each filter's visibility condition
    const eduAdminVisible = this.shouldShowEduAdminFilter();
    const subEduAdminVisible = this.shouldShowSubEduAdminFilter();
    const officeVisible = this.shouldShowOfficeFilter();
    const genderVisible = this.showHomeGenderFilter();
    const educationLevelVisible = this.shouldShowEducationLevelFilter();

    const allHidden = !eduAdminVisible && !subEduAdminVisible && !officeVisible && !genderVisible && !educationLevelVisible;

    // If all filters are hidden and filter box is open, close it
    if (allHidden && this.isFilterOpen) {
      this.isFilterOpen = false;
    }

    // Return true if all filters are hidden
    return allHidden;
  }

  getEducationAdmin = (): void => {
    // Safety check: ensure user data is loaded
    if (!this.user) {
      return;
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, {}).subscribe((res: any) => {
      this.educationAdmins = res.data;
      if (this.user.educationAdminId?._id) {
        const matchedEduAdmin = this.educationAdmins.find(
          (item: any) => item._id === this.user.educationAdminId._id
        );
        if (matchedEduAdmin) {
          this.form.controls["eduAdminId"].patchValue([matchedEduAdmin]);
        }
        this.onEducationAdmin(matchedEduAdmin, "");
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
      }
    });
  };

  onEducationAdmin = (event: any, type): void => {
    // Safety check: ensure user data is loaded
    if (!this.user) {
      return;
    }

    const getData: any = {};
    getData["eduAdminId"] = event._id;
    getData["sportType"] = this.sportType;
    this.api
      .getData(this.api.apiUrl.getEduAdmin, getData)
      .subscribe((res: any) => {
        this.subEduArray = res.data;
        this.form.controls["eduAdminId"].disable();
        if (this.user.subEducationAdminId?._id) {
          const matchedSubEduAdmin = this.subEduArray.find(
            (item: any) => item._id === this.user.subEducationAdminId._id
          );
          if (matchedSubEduAdmin) {
            this.form.controls["subEduAdminId"].patchValue([
              matchedSubEduAdmin,
            ]);
            this.sportType == "football" ? this.onSubEducationAdmin(matchedSubEduAdmin, "") : '';
            this.user.role == 'sela_reg_co' ? '' : this.form.controls["subEduAdminId"].disable();
          }
        } else {
          this.form.controls["subEduAdminId"].patchValue([this.subEduArray[0]]);
          this.sportType == "football" ? this.onSubEducationAdmin(this.subEduArray[0], "") : '';
        }

        // Override with saved sub-education admin if available
        if (this.savedFilters?.subEducationAdminId) {
          const savedSubEdu = this.subEduArray.find(
            (item: any) => item._id === this.savedFilters.subEducationAdminId
          );
          if (savedSubEdu) {
            this.form.controls["subEduAdminId"].patchValue([savedSubEdu]);
            if (this.sportType === 'football') {
              this.onSubEducationAdmin(savedSubEdu, "");
            }
          }
        }
        // Mark sub-education admin as ready
        this.formControlsReady.subEduAdmin = true;
        if (this.sportType != 'football') {
          this.formControlsReady.office = true;
        }
        this.checkFormControlsReady();
        // Publish selected filters to shared service
        this.publishSharedFilters();
      });
  };
  onSubEducationAdmin = (event: any, type): void => {
    // Safety check: ensure user data is loaded
    if (!this.user) {
      return;
    }

    this.subEduAdmin = event._id;
    const getData: any = {};
    getData["subEduAdminId"] = this.subEduAdmin;
    this.api
      .getData(this.api.apiUrl.getEduAdmin, getData)
      .subscribe((res: any) => {
        this.offices = res.data;

        if (this.user.officeId?._id) {
          const matchedOffice = this.offices.find(
            (item: any) => item._id === this.user.officeId._id
          );
          if (matchedOffice) {
            this.form.controls["officeId"].patchValue([
              matchedOffice,
            ]);
            this.form.controls["officeId"].disable();
          }
        } else {
          this.form.controls["officeId"].patchValue([this.offices[0]]);
        }

        // Override with saved office if available
        if (this.savedFilters?.officeId) {
          const savedOffice = this.offices.find(
            (item: any) => item._id === this.savedFilters.officeId
          );
          if (savedOffice) {
            this.form.controls["officeId"].patchValue([savedOffice]);
          }
        }

        // Mark office as ready
        this.formControlsReady.office = true;
        this.checkFormControlsReady();
        // Publish selected filters to shared service
        this.publishSharedFilters();
      });
  };
  onGenderSelect = (event: any, type): void => {
    this.form.controls["educationLevel"].patchValue('');
    this.getEducationLevel(event._id);
    // Publish immediately so other pages/components update their controls
    this.publishSharedFilters();
  };

  private publishSharedFilters(): void {
    const getId = (val: any) => {
      if (val == null) return null;
      if (Array.isArray(val)) {
        const first = val[0];
        if (!first) return null;
        return typeof first === 'string' ? first : (first._id || first);
      }
      if (typeof val === 'object') return val._id || null;
      return val; // string or primitive
    };

    const genderVal = getId(this.form.controls['genders']?.value) || this.user?.gender || null;
    const eduVal = getId(this.form.controls['educationLevel']?.value) || null;
    const subEduVal = getId(this.form.controls['subEduAdminId']?.value) || null;
    // If the current user is a team_manager, publish education under a gender-specific key
    if (this.user?.role === 'team_manager') {
      if (genderVal === 'boy' || genderVal === 'male') {
        this.sharedFilters.setFilters({ gender: genderVal, educationLevelMale: eduVal, subEduAdminId: subEduVal });
      } else {
        // default to female key
        this.sharedFilters.setFilters({ gender: genderVal, educationLevel: eduVal, subEduAdminId: subEduVal });
      }
    } else {
      this.sharedFilters.setFilters({ gender: genderVal, educationLevel: eduVal, subEduAdminId: subEduVal });
    }
  }

  getEducationLevel = (genderType): void => {
    // Safety check: ensure user data is loaded
    if (!this.user) {
      return;
    }
    let obj: any = {};
    this.user.role == 'team_manager' ? obj.isHomeFilter = true : ''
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

      // Filter education levels by current sportType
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

        if (isAthleticOrTaekwondo && this.isAllowedAllEducationLevel) {
          const levelName = (level.admin_en || level.admin_ar || level.en || level.ar || '').toUpperCase();
          const isU15 = levelName.includes('U15') || levelName.includes('15');
          const isU18 = levelName.includes('U18') || levelName.includes('18');
          // Only keep education levels that look like U15 or U18
          return isU15 || isU18;
        }

        // Regular behaviour for all other cases
        return matchesSportType;
      });

      //   this.educationlevel = Object.values(res.data.data.educationLevels.boys).flat();
      // } else {
      //   this.educationlevel = Object.values(res.data.data.educationLevels.girls).flat();
      // }

      // Priority 1: Override with saved education level if available
      if (this.savedFilters?.eduLevelId) {
        const savedEduLevel = this.educationlevel.find(
          (item: any) => item._id === this.savedFilters.eduLevelId
        );
        if (savedEduLevel) {
          // Use setValue for disabled controls to ensure binding
          if (this.form.controls["educationLevel"].disabled) {
            this.form.controls["educationLevel"].setValue([savedEduLevel], { emitEvent: false });
          } else {
            this.form.controls["educationLevel"].patchValue([savedEduLevel]);
          }
          this.isAllowedAllEducationLevel == false ? this.form.controls["educationLevel"].disable() : '';
          // Mark education level as ready
          this.formControlsReady.educationLevel = true;
          this.checkFormControlsReady();
          return; // Exit early if saved filter is applied
        }
      }

      // Priority 2: Patch from user's educationLevel if available and role is allowed
      // But only if the user's education level matches the current sport type
      if (this.user?.educationLevel?.length > 0 && this.api?.allowedRolesForEduLevels.includes(this.user.role)) {
        // Handle both string and object formats
        const userEduLevelId = typeof this.user.educationLevel[0] === 'string'
          ? this.user.educationLevel[0]
          : (this.user.educationLevel[0]?._id || this.user.educationLevel[0]);

        const matchedEduLevel = this.educationlevel.find(
          (item: any) => item._id === userEduLevelId
        );
        if (matchedEduLevel) {
          // Use setValue for disabled controls to ensure binding
          if (this.form.controls["educationLevel"].disabled) {
            this.form.controls["educationLevel"].setValue([matchedEduLevel], { emitEvent: false });
          } else {
            this.form.controls["educationLevel"].patchValue([matchedEduLevel]);
          }
          this.isAllowedAllEducationLevel == false ? this.form.controls["educationLevel"].disable() : '';
        } else if (this.educationlevel.length > 0) {
          // If user's education level not found (might be for different sport), use first available
          if (this.form.controls["educationLevel"].disabled) {
            this.form.controls["educationLevel"].setValue([this.educationlevel[0]], { emitEvent: false });
          } else {
            this.form.controls["educationLevel"].patchValue([this.educationlevel[0]]);
          }
        }
      } else if (this.educationlevel.length > 0) {
        // Priority 3: Default to first education level if no user education level
        if (this.form.controls["educationLevel"].disabled) {
          this.form.controls["educationLevel"].setValue([this.educationlevel[0]], { emitEvent: false });
        } else {
          this.form.controls["educationLevel"].patchValue([this.educationlevel[0]]);
        }
      }

      // Mark education level as ready
      this.formControlsReady.educationLevel = true;
      this.checkFormControlsReady();
    });
  };

  // Update personal info popup methods
  onCloseUpdatePersonalInfoPopup(): void {
    this.showUpdatePersonalInfoPopup = false;
    this.showContractPopup = false;
    this.showPlayGroundDetailsPopup = false;
  }

  onUpdatePersonalInfo(): void {
    // Close the popup
    this.showUpdatePersonalInfoPopup = false;
    this.showContractPopup = false;

    // You can add navigation or other actions here
    // For example, open the personal information popup for editing
    // this.api.showModal(template, "lg modal-dialog-centered", true);
  }

  // Contract popup methods
  onContractSubmit(event: any): void {
    // Handle contract submission
    this.showContractPopup = false;
    this.showUpdatePersonalInfoPopup = false;
    // After contract submission, check for play ground details popup
    // Refresh profile to update contract status and check play ground details
    this.getProfile();
  }


  // Sports contracts popup methods
  onCloseSportsContractsPopup(): void {
    this.showSportsContractsPopup = false;
  }

  onSportsContractsAction(action: string): void {
    // Handle different actions (accept, decline, etc.)
    if (action === 'accept') {
      // Handle contract acceptance
    } else if (action === 'decline') {
      // Handle contract decline
    }
    // Close popup after action
    this.showSportsContractsPopup = false;
  }


  /**
   * Fetch rounds for City league general final knockout (FINAL_KNOCKOUT) and set allRounds.
   * Used when leagueData.subLeagueType === 'FINAL_KNOCKOUT'.
   */
  getRoundsList(leagueType?: string, subLeagueType?: string): void {
    const knockoutParams = this.getHomeKnockoutParams(leagueType, subLeagueType);
    if (!knockoutParams) {
      this.allRounds = [];
      this.knockoutUpcomingMatches = [];
      this.knockoutOngoingMatches = [];
      this.knockoutCompletedMatches = [];
      return;
    }
    const obj: any = {
      leagueId: this.leagueId,
      leagueType: knockoutParams.leagueType,
      subLeagueType: knockoutParams.subLeagueType,
      sportType: this.sportType
    };
    this.api.getData(this.api.apiUrl.leagueGroupsKnockout, obj).subscribe((res: any) => {
      const rounds = res?.data?.rounds || [];
      this.allRounds = rounds;
      if (rounds.length > 0) {
        this.storageService.setItem('rounds', JSON.stringify(rounds));
        this.storageService.setItem('round_id', rounds[0]._id);
        this.getKnockoutMatchesForRound(rounds[0]._id, knockoutParams.leagueType, knockoutParams.subLeagueType);
      } else {
        this.knockoutUpcomingMatches = [];
        this.knockoutOngoingMatches = [];
        this.knockoutCompletedMatches = [];
      }
    });
  }

  /**
   * Fetch knockout matches for a round (teamMatchesOfGroupKnockout) without matchTime.
   * Used on home page when FINAL_KNOCKOUT is selected; shows ongoing, upcoming, completed with winner.
   */
  getKnockoutMatchesForRound(roundId: string, leagueType?: string, subLeagueType?: string): void {
    const knockoutParams = this.getHomeKnockoutParams(leagueType, subLeagueType);
    if (!roundId || !knockoutParams) return;
    const obj: any = {
      roundId,
      leagueId: this.leagueId,
      leagueType: knockoutParams.leagueType,
      subLeagueType: knockoutParams.subLeagueType,
      sportType: this.sportType
    };
    this.api.getData(this.api.apiUrl.teamMatchesOfGroupKnockout, obj).subscribe((res: any) => {
      const matches = res?.data?.matches || [];
      const upcoming = matches.filter((m: any) => m._id === 'Upcoming');
      const ongoing = matches.filter((m: any) => m._id === 'Ongoing');
      const completed = matches.filter((m: any) => m._id === 'Completed');
      this.knockoutUpcomingMatches = (upcoming[0]?.teamMatches || []).map((ele: any) => ({
        ...ele,
        formattedStartTime: ele.startTime != null && ele.startTime !== undefined && !isNaN(Number(ele.startTime)) && Number(ele.startTime) > 0
          ? this.formatDate(ele.startTime)
          : '--',
      }));
      this.knockoutOngoingMatches = (ongoing[0]?.teamMatches || []).map((ele: any) => ({
        ...ele,
        formattedStartTime: ele.startTime != null && ele.startTime !== undefined && !isNaN(Number(ele.startTime)) && Number(ele.startTime) > 0
          ? this.formatDate(ele.startTime)
          : '--',
      }));
      this.knockoutCompletedMatches = (completed[0]?.teamMatches || []).map((ele: any) => ({
        ...ele,
        formattedStartTime: ele.startTime != null && ele.startTime !== undefined && !isNaN(Number(ele.startTime)) && Number(ele.startTime) > 0
          ? this.formatDate(ele.startTime)
          : '--',
      }));
      this.knockoutOngoingPage = 1;
      this.knockoutUpcomingPage = 1;
      this.knockoutCompletedPage = 1;
    });
  }

  /** Slice of knockout ongoing matches for current page (3 per page). */
  getPaginatedKnockoutOngoing(): any[] {
    const list = this.knockoutOngoingMatches || [];
    const start = (this.knockoutOngoingPage - 1) * this.knockoutMatchPageSize;
    return list.slice(start, start + this.knockoutMatchPageSize);
  }
  /** Slice of knockout upcoming matches for current page (3 per page). */
  getPaginatedKnockoutUpcoming(): any[] {
    const list = this.knockoutUpcomingMatches || [];
    const start = (this.knockoutUpcomingPage - 1) * this.knockoutMatchPageSize;
    return list.slice(start, start + this.knockoutMatchPageSize);
  }
  /** Slice of knockout completed matches for current page (3 per page). */
  getPaginatedKnockoutCompleted(): any[] {
    const list = this.knockoutCompletedMatches || [];
    const start = (this.knockoutCompletedPage - 1) * this.knockoutMatchPageSize;
    return list.slice(start, start + this.knockoutMatchPageSize);
  }

  onKnockoutOngoingPageChange(event: { page: number }): void {
    this.knockoutOngoingPage = event.page;
  }
  onKnockoutUpcomingPageChange(event: { page: number }): void {
    this.knockoutUpcomingPage = event.page;
  }
  onKnockoutCompletedPageChange(event: { page: number }): void {
    this.knockoutCompletedPage = event.page;
  }

  getLeagueResultTable() {
    this.allGroups = [];
    let obj: any = {};
    obj.leagueId = this.leagueId;
    obj.sportType = this.sportType;
    this.api.getData(this.api.apiUrl.leagueGroups, obj).subscribe((resp) => {
      this.storageService.setItem('groups', JSON.stringify(resp.data));
      this.allGroups = resp.data;
      this.getResultTable(resp.data[0]._id);
    });
  }

  getResultTable(groupId) {
    if (!this.shouldShowHomeGroupingStandingTable()) {
      this.clearHomeGroupingStandingData();
      return;
    }
    this.popupVisible = false;
    let obj: any = {};
    this.api.getData(this.api.apiUrl.groupTeamMatch + '/' + groupId, obj).subscribe((resp) => {
      this.resultTableArray = resp.data;
    });
  }

  updateGroupIndex(obj: any) {
    this.groupId = this.storageService.getItem('groupId');
    this.index = obj?.idx;
    const ctx = this.resolveHomeChildApiLeagueContext();
    const lt = ctx.leagueType;
    const slt = ctx.subLeagueType;
    if (this.isHomeKnockoutStage(lt, slt)) {
      // round-info sets 'roundId' and 'groupId' on round click; prefer those so the clicked round's id is sent
      const roundId = this.storageService.getItem('roundId') || this.storageService.getItem('groupId') || this.storageService.getItem('round_id');
      if (roundId) this.getKnockoutMatchesForRound(roundId, lt, slt);
    } else {
      this.getResultTable(this.groupId);
    }
  }

  /**
   * Get team name direction based on whether team name starts with Arabic school name
   * If team name starts with Arabic characters, use RTL
   * Otherwise, use LTR
   */
  getTeamNameDirection(teamData: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamData) return 'auto';

    const teamName = teamData?.name;
    if (!teamName) {
      // Fallback: check if school has Arabic name
      const hasArabicSchoolName = teamData?.userId?.schoolId?.ar &&
        teamData?.userId?.schoolId?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    // Remove any leading/trailing whitespace
    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if team name contains ANY Arabic characters (not just first character)
    // This handles cases like "U18_1_ثانوية ابوبكر الصديق" where it starts with English but contains Arabic
    const hasArabicChars = /[\u0600-\u06FF]/.test(trimmedName);

    if (hasArabicChars) {
      return 'rtl';
    }

    // Check if first character is English/Latin
    const firstChar = trimmedName.charAt(0);
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    if (isLatinChar) {
      return 'ltr';
    }

    // Fallback: check if school has Arabic name
    const hasArabicSchoolName = teamData?.userId?.schoolId?.ar &&
      teamData?.userId?.schoolId?.ar.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  /**
   * Get full team name for tooltip
   */
  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
  }

}
