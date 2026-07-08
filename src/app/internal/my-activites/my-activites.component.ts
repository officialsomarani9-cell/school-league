import { Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone, AfterViewInit } from '@angular/core';
import { MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { TableCommonModel } from '../../shared/models/table.common.model';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { Options } from '@angular-slider/ngx-slider';
import { checkStatus } from '../../app.helpers';
import { DatepickerOptions } from 'ng2-datepicker';
import { forkJoin } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { SharedFiltersService } from '../../_services/shared-filters.service';
import { LeagueScopeService } from '../../_services/league-scope.service';
declare var jQuery: any;
@Component({
  selector: 'app-my-activites',
  templateUrl: './my-activites.component.html',
  styleUrls: ['./my-activites.component.css']
})
export class MyActivitesComponent implements OnInit, OnDestroy, AfterViewInit {
  restrictedRoles: string[] = [
    'team_manager',
    'play_ground_co',
    'technical_co',
    'sela_co'
  ];
  selectedTab: any = 'GENERAL';
  /**
   * Home ↔ My Activities UI sync (separate from legacy storage keys).
   * Keys: `klInternalLeagueTab_<userId>_<sport>`, `klInternalSubLeagueTab_<userId>_<sport>`.
   */
  private readonly internalLeagueTabStoragePrefix = 'klInternalLeagueTab';
  private readonly internalSubLeagueTabStoragePrefix = 'klInternalSubLeagueTab';
  /** City/Regional league sub-stage: GROUPING_STAGE, KNOCKOUT, or FINAL_KNOCKOUT (default FINAL_KNOCKOUT). */
  selectedCitySubLeagueType: 'GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT' = 'FINAL_KNOCKOUT';
  leagueStageStatus: any;

  /**
   * subLeagueType for API payloads (activities, educationAdmin, searchTeamAndUsers, etc.).
   * Uses the sub-stage row when league scope is loaded; otherwise still sends a value for
   * GENERAL / REGIONAL / ELITE so calls are not missing subLeagueType (storage, then in-memory selection).
   */
  private getSubLeagueTypeForApi(): 'GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT' | null {
    if (this.shouldShowSubStageButtons()) {
      return this.selectedCitySubLeagueType;
    }
    const tab = String(this.selectedTab || '').toUpperCase();
    if (tab !== 'GENERAL' && tab !== 'REGIONAL' && tab !== 'ELITE') {
      return null;
    }
    try {
      const stored = this.storageService.getItem('subLeagueType_Final_Knockout_Flow');
      if (stored === 'GROUPING_STAGE' || stored === 'KNOCKOUT' || stored === 'FINAL_KNOCKOUT') {
        return stored as 'GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT';
      }
    } catch {
      /* ignore */
    }
    return this.selectedCitySubLeagueType;
  }

  /** Sub-stage for `educationAdmin` field list: UI selection or persisted flow key (e.g. GENERAL + FINAL_KNOCKOUT). */
  private getSubLeagueTypeForFieldsApi(): 'GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT' | null {
    const fromUi = this.getSubLeagueTypeForApi();
    if (fromUi) return fromUi;
    try {
      const stored = this.storageService.getItem('subLeagueType_Final_Knockout_Flow');
      if (stored === 'GROUPING_STAGE' || stored === 'KNOCKOUT' || stored === 'FINAL_KNOCKOUT') {
        return stored as 'GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT';
      }
    } catch {
      /* ignore */
    }
    return null;
  }

  /** Normalize any incoming league value into API leagueStage enum. */
  private normalizeLeagueStage(value: any): 'GENERAL' | 'REGIONAL' | 'ELITE' | null {
    const raw = String(value || '').trim();
    if (!raw) return null;
    const upper = raw.toUpperCase();
    if (upper === 'GENERAL' || upper === 'REGIONAL' || upper === 'ELITE') return upper;

    const lower = raw.toLowerCase();
    if (lower === 'generalleague') return 'GENERAL';
    if (lower === 'regionalleague') return 'REGIONAL';
    if (lower === 'eliteleague') return 'ELITE';
    return null;
  }

  private getResolvedActivitiesSportTypeForStorage(): string {
    const raw = String(this.sportsTypeByStorage || this.storageService.getItem('type') || 'football')
      .toLowerCase()
      .trim();
    if (!raw) return 'football';
    if (raw === 'athletics' || raw.startsWith('athlet')) return 'athletic';
    if (raw.replace(/\s+/g, '') === 'taekwondo') return 'taekwondo';
    return raw;
  }

  private getInternalLeagueTabStorageKey(): string | null {
    const uid = this.userData?._id || this.storageService.getUser()?._id;
    const sport = this.getResolvedActivitiesSportTypeForStorage();
    return uid && sport ? `${this.internalLeagueTabStoragePrefix}_${uid}_${sport}` : null;
  }

  private getInternalSubLeagueTabStorageKey(): string | null {
    const uid = this.userData?._id || this.storageService.getUser()?._id;
    const sport = this.getResolvedActivitiesSportTypeForStorage();
    return uid && sport ? `${this.internalSubLeagueTabStoragePrefix}_${uid}_${sport}` : null;
  }

  private getStoredInternalLeagueTab(): 'GENERAL' | 'REGIONAL' | 'ELITE' | null {
    const key = this.getInternalLeagueTabStorageKey();
    if (!key) return null;
    const stored = this.storageService.getItem(key);
    if (stored === 'GENERAL' || stored === 'REGIONAL' || stored === 'ELITE') {
      return stored;
    }
    return null;
  }

  private getStoredInternalSubLeagueTab(): 'GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT' | null {
    const key = this.getInternalSubLeagueTabStorageKey();
    if (!key) return null;
    const stored = this.storageService.getItem(key);
    if (stored === 'GROUPING_STAGE' || stored === 'KNOCKOUT' || stored === 'FINAL_KNOCKOUT') {
      return stored;
    }
    return null;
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

  private applyInternalSubLeagueFromStorage(): void {
    const storedSub = this.getStoredInternalSubLeagueTab();
    if (storedSub) {
      this.selectedCitySubLeagueType = storedSub;
    } else if (String(this.selectedTab || '').toUpperCase() === 'REGIONAL') {
      this.selectedCitySubLeagueType = 'KNOCKOUT';
    }
  }

  /** Apply league pill + sub-stage saved from Home (`klInternal*` keys). */
  private applyInternalLeagueUiFromStorage(): void {
    const storedTab = this.getStoredInternalLeagueTab();
    if (storedTab) {
      this.selectedTab = storedTab;
    }
    this.applyInternalSubLeagueFromStorage();
    this.normalizeSubLeagueTypeForCurrentTab();
  }

  /**
   * Keep My Activities league stage in sync with Home selection.
   * Priority: shared filters -> `klInternal*` keys (Home UI) -> legacy storage keys.
   */
  private applySelectedTabFromHomeContext(source?: any): void {
    const fromSource =
      this.normalizeLeagueStage(source?.leagueStage) ||
      this.normalizeLeagueStage(source?.leagueType) ||
      this.normalizeLeagueStage(source?.newleagugeType);
    if (fromSource) {
      this.selectedTab = fromSource;
    } else {
      const fromInternal = this.getStoredInternalLeagueTab();
      if (fromInternal) {
        this.selectedTab = fromInternal;
      } else {
        const fromStorage =
          this.normalizeLeagueStage(this.storageService.getItem('newleagugeType')) ||
          this.normalizeLeagueStage(this.storageService.getItem('leagueType')) ||
          this.normalizeLeagueStage(localStorage.getItem('newleagugeType')) ||
          this.normalizeLeagueStage(localStorage.getItem('leagueType'));
        if (fromStorage) {
          this.selectedTab = fromStorage;
        }
      }
    }
    this.applyInternalSubLeagueFromStorage();
    this.normalizeSubLeagueTypeForCurrentTab();
  }
  gameStatus: any;
  selectedGameStatus: any;
  actionTypeStatus: any;
  educationLevelGirllist: any[];
  educationLevelBoyslist: any[];
  userProfileData: any[];
  userData: any;
  // control visibility of female education dropdown when shared filters specify male-only
  showFemaleEducationFilter: boolean = true;
  form: FormGroup;
  viewType = 'gallery';
  setStatus: boolean = false;
  myModel;
  data: any;
  isFilterOpen: boolean = false;
  timerData: any = [];
  leagueData: any = [];
  dropdownSettings = {};
  dropdownSettings2 = {};

  options: DatepickerOptions = {
    format: 'MM/dd/yyyy', // date format to display in input
    placeholder: this.api.currentLanguage == "en" ? 'Select Start Date' : 'اختر تاريخ البدء',
  };

  options1: DatepickerOptions = {
    format: 'MM/dd/yyyy', // date format to display in input
    placeholder: this.api.currentLanguage == 'en' ? 'Game date' : 'تاريخ المباراة',
  };
  @ViewChild('search', { static: false }) searchElementRef: ElementRef;
  @ViewChild('schoolSelect', { static: false }) schoolSelect: MatSelect;
  @ViewChild('coachSelect', { static: false }) coachSelect: MatSelect;
  @ViewChild('teamSelect', { static: false }) teamSelect: MatSelect;
  @ViewChild('addReportPopup', { static: false }) addReportPopup: any;
  @ViewChild('addEditReportPopup', { static: false }) addEditReportPopup: any;
  public ongoingDataList: any;
  public upcomingDataList: any;
  public completedDataList: any;
  public sportsTypeByStorage: any;
  public myTeam: any;
  groupArrangementData: any;
  selectedTeamData: any;
  input: any;
  resultTypeBtn: any;
  selectedGameData: any;
  isViewMatchReport: boolean = false;

  // School dropdown properties
  schoolArray: any[] = [];
  schoolArrayAll: any[] = [];
  public schoolIdSearch: FormControl = new FormControl();
  schoolPageNo = 0;
  schoolIsLoading = false;
  schoolIsLastPage = false;
  schoolTotalCount = 0;

  // Coach dropdown properties
  coachArray: any[] = [];
  coachArrayAll: any[] = [];
  public coachIdSearch: FormControl = new FormControl();
  coachPageNo = 0;
  coachIsLoading = false;
  coachIsLastPage = false;
  coachTotalCount = 0;

  // Team dropdown properties
  teamArray: any[] = [];
  teamArrayAll: any[] = [];
  public teamIdSearch: FormControl = new FormControl();
  teamIsLoading = false;

  // Sub Education Admin dropdown properties
  subEduAdminArray: any[] = [];
  subEduAdminArrayAll: any[] = [];
  public subEduAdminIdSearch: FormControl = new FormControl();
  subEduAdminIsLoading = false;

  // Field dropdown properties
  fieldsArray: any[] = [];
  fieldsArrayAll: any[] = [];
  public fieldIdSearch: FormControl = new FormControl();
  fieldIsLoading = false;

  /** `common/v1/staticMessages` response may include `staticMessages` array plus policy maps. */
  staticMessages: any[] = [];
  /** Per sport: when true, ELITE match commissioner sees Male + Female; when false, profile gender only. */
  needToShowMatchCommissionGenderInMyActivity: Record<string, boolean> | null = null;
  /** Per sport for ELITE scouter: when true, show Male + Female; when false, profile gender only (`staticMessages` API). */
  needToShowGenderInMyActivityForScouter: Record<string, boolean> | null = null;

  private subscriptions: Subscription[] = [];
  role: string;
  coach_id: string;
  educationLevelboy_id: any;
  educationLevel_Storage: any;
  // Flag and cache to mark filters received from Home page
  filtersFromHome: boolean = false;
  sharedFiltersCache: any = null;
  private callActivitiesAfterDropdown: boolean = false;
  private educationLevelsLoaded: boolean = false;
  private pendingLoadTeamsCall: { coachId: string, edulevel_id?: any } | null = null;
  private lastLoadTeamsKey: string | null = null;
  private inflightTeamRequests: { [coachId: string]: boolean } = {};
  private pendingTeamEduByCoach: { [coachId: string]: any } = {};
  private callCoachesAfterDropdown: boolean = false;
  private lastCoachCallKey: string | null = null;
  // Roles that must see education filter for non-football sports
  private eduFilterRoles: string[] = ['play_ground_co', 'technical_co', 'sela_co', 'worker', 'keeper'];
  // Pending education id coming from SharedFilters when dropdowns are not yet loaded
  private pendingSharedEduId: string | null = null;
  // Support separate pending ids for team_manager male/female education keys
  private pendingSharedEduIdFemale: string | null = null;
  private pendingSharedEduIdMale: string | null = null;
  private activitiesCalledOnInit: boolean = false;

  /** Tell `app-top-nav` to show "Match Commissioner" only for ELITE commissioner context. */
  private syncTopNavEliteCommissionerContext(): void {
    try {
      const isElite = String(this.selectedTab || '').toUpperCase() === 'ELITE';
      const isCommissioner = isElite && this.resolveEliteCommissionerFlag();
      if (isCommissioner) {
        localStorage.setItem('eliteMatchCommissionerContext', 'true');
      } else {
        localStorage.removeItem('eliteMatchCommissionerContext');
      }
      window.dispatchEvent(new Event('eliteMatchCommissionerContextChanged'));
    } catch {
      // ignore
    }
  }

  /** Football + ELITE: hide sub-edu admin in UI and omit subEducationAdminId / subEduAdminId on My Activities APIs. */
  private isEliteFootballOmittingSubEduAdmin(): boolean {
    return (
      String(this.sportsTypeByStorage || '').toLowerCase() === 'football' &&
      String(this.selectedTab || '').toUpperCase() === 'ELITE'
    );
  }

  private stripSubEducationAdminFromActivityPayload(obj: any): void {
    if (!obj || !this.isEliteFootballOmittingSubEduAdmin()) return;
    delete obj.subEducationAdminId;
    delete obj.subEduAdminId;
  }

  /** Sub education administration dropdown: sela_reg_co + football, except Elite tab. */
  showSubEducationAdminField(): boolean {
    return (
      String(this.sportsTypeByStorage || '').toLowerCase() === 'football' &&
      this.userData?.role === 'sela_reg_co' &&
      !this.isEliteFootballOmittingSubEduAdmin()
    );
  }

  /**
   * Build activities API payload using current form values but prefer shared/persisted filters
   */
  private buildActivityPayload(): any {
    let obj: any = {};
    // leagueDate
    if (this.form.controls['leagueDate']?.value) {
      let leagueDate = this.form.controls['leagueDate']?.value
      const yy = new Date(leagueDate).getFullYear();
      const mm = new Date(leagueDate).getMonth() + 1;
      const dd = new Date(leagueDate).getDate();
      obj.leagueDate = yy + '/' + mm + '/' + dd;
    }
    // leagueStageStatus
    this.form.get('leagueStageStatus')?.value?.length > 0 ? obj.leagueStageStatus = this.form.get('leagueStageStatus')?.value.map((o: any) => o._id).join(',') : '';

    // educationLevel
    if (this.userData?.role === 'team_manager') {
      const femaleLevels = this.form.get('educationLevel')?.value || [];
      const maleLevels = this.form.get('educationLevelMale')?.value || [];
      const allLevels = [...femaleLevels, ...maleLevels];
      if (allLevels.length > 0) {
        obj.educationLevel = allLevels.map((o: any) => o._id || o).join(',');
      }
    } else {
      this.form.get('educationLevel')?.value?.length > 0 ? obj.educationLevel = this.form.get('educationLevel')?.value.map((o: any) => o._id).join(',') : '';
    }

    // defaults if empty
    if (!obj.educationLevel || obj.educationLevel === '') {
      const eg = this.effectiveEducationFilterGender();
      if (eg === 'girl' && this.educationLevelGirllist && this.educationLevelGirllist.length > 0) {
        obj.educationLevel = this.educationLevelGirllist[0]._id || this.educationLevelGirllist[0];
      } else if (eg === 'boy' && this.educationLevelBoyslist && this.educationLevelBoyslist.length > 0) {
        obj.educationLevel = this.educationLevelBoyslist[0]._id || this.educationLevelBoyslist[0];
      } else if (this.educationLevel_Storage) {
        obj.educationLevel = this.educationLevel_Storage;
      }
    }

    // prefer shared filters (support team_manager gender-specific keys)
    if (this.filtersFromHome && this.sharedFiltersCache) {
      if (this.userData?.role === 'team_manager') {
        const parts: string[] = [];
        if (this.sharedFiltersCache.educationLevel) parts.push(this.sharedFiltersCache.educationLevel);
        if (this.sharedFiltersCache.educationLevelMale) parts.push(this.sharedFiltersCache.educationLevelMale);
        if (parts.length) obj.educationLevel = parts.join(',');
      } else {
        if (this.sharedFiltersCache.educationLevel) obj.educationLevel = this.sharedFiltersCache.educationLevel;
      }
      if (this.sharedFiltersCache.subEduAdminId && !this.isEliteFootballOmittingSubEduAdmin()) {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      }
    }

    // league/team names
    this.form.get('leagueName')?.value?.length > 0 ? obj.leagueName = this.form.get('leagueName')?.value : '';
    this.form.get('teamName')?.value?.length > 0 ? obj.teamName = this.form.get('teamName')?.value : '';

    // school
    const schoolIdValue = this.form.get('schoolId')?.value;
    if (schoolIdValue) {
      if (typeof schoolIdValue === 'string') {
        obj.school_Id = schoolIdValue;
      } else if (typeof schoolIdValue === 'object' && schoolIdValue._id) {
        obj.school_Id = schoolIdValue._id;
      } else if (Array.isArray(schoolIdValue) && schoolIdValue.length > 0) {
        obj.school_Id = schoolIdValue.map((s: any) => s._id || s).join(',');
      }
    }

    // team
    const teamIdValue = this.form.get('teamId')?.value;
    if (teamIdValue) {
      if (typeof teamIdValue === 'string') {
        obj.team_Id = teamIdValue;
      } else if (typeof teamIdValue === 'object' && teamIdValue._id) {
        obj.team_Id = teamIdValue._id;
      } else if (Array.isArray(teamIdValue) && teamIdValue.length > 0) {
        obj.team_Id = teamIdValue.map((t: any) => t._id || t).join(',');
      }
    }

    this.stripSubEducationAdminFromActivityPayload(obj);
    return obj;
  }
  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private fb: FormBuilder,
    private sharedFilters: SharedFiltersService,
    private leagueScopeService: LeagueScopeService) {
    this.sportsTypeByStorage = this.storageService.getItem('type')
    this.ongoingDataList = new TableCommonModel();
    this.upcomingDataList = new TableCommonModel();
    this.completedDataList = new TableCommonModel();
    this.myModel = new TableCommonModel();
    this.form = this.fb.group({
      leagueStageStatus: [''],
      leagueDate: [''],
      //gameStatus: [''],
      leagueName: [''],
      teamName: [''],
      teamId: [''],
      educationLevel: [''],
      educationLevelMale: [''], // For team_manager role - male education level
      schoolId: [''],
      coachId: [''],
      subEduAdminId: [''],
      fieldId: [''],
      createdAt: [''],
      /** ELITE tab + isEliteMatchCommissioner[sport]: filter activities/education lists by selected gender */
      activitiesEliteGender: [''],
    });
  }

  ngOnInit(): void {
    this.fetchStaticMessages();
    this.getProfile();
    this.userData = this.storageService.getUser();
    this.applySelectedTabFromHomeContext();
    this.educationLevel_Storage = this.userData?.educationLevel[0];
    // initialize female education visibility based on stored user gender and role
    this.showFemaleEducationFilter = (this.userData?.gender === 'girl');
    // Subscribe to shared filters from HomeComponent and other pages
    this.subscriptions.push(
      this.sharedFilters.filters$.subscribe((filters) => {
        if (!filters) return;
        // Mark that filters were received from Home and cache them
        this.filtersFromHome = true;
        this.sharedFiltersCache = filters;
        this.applySelectedTabFromHomeContext(filters);
        // Patch subEduAdminId directly (mat-select stores id)
        if (filters.subEduAdminId !== undefined && !this.isEliteFootballOmittingSubEduAdmin()) {
          this.form.patchValue({ subEduAdminId: filters.subEduAdminId || '' }, { emitEvent: false });
        }

        // If Home changed gender, ensure opposite gender edu control is cleared for team_manager
        if (filters.gender && this.userData?.role === 'team_manager') {
          const g = (filters.gender || '').toString().toLowerCase();
          if (g === 'boy' || g === 'male') {
            // male selected on Home -> clear female education control
            try { this.form.patchValue({ educationLevel: '' }, { emitEvent: false }); } catch (e) { }
            this.pendingSharedEduIdFemale = null;
            // hide female dropdown when male selected via shared filters
            this.showFemaleEducationFilter = false;
          } else if (g === 'girl' || g === 'female') {
            // female selected on Home -> clear male education control
            try { this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false }); } catch (e) { }
            this.pendingSharedEduIdMale = null;
            // show female dropdown when female selected
            this.showFemaleEducationFilter = true;
          }
          // Additional normalization after applying parsed values: prefer explicit keys
          try {
            if (this.userData?.role === 'team_manager') {
              if (filters.educationLevelMale) {
                this.form.patchValue({ educationLevel: '' }, { emitEvent: false });
                this.pendingSharedEduIdFemale = null;
              } else if (filters.educationLevel) {
                this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false });
                this.pendingSharedEduIdMale = null;
              }
            }
          } catch (err) { }
        }

        // Handle educationLevel for regular users and team_manager separately
        const findInLists = (eduId: any) => {
          if (!eduId) return null;
          let found: any = null;
          if (Array.isArray(this.educationLevelGirllist)) {
            found = this.educationLevelGirllist.find((e: any) => (e._id || e) === eduId);
          }
          if (!found && Array.isArray(this.educationLevelBoyslist)) {
            found = this.educationLevelBoyslist.find((e: any) => (e._id || e) === eduId);
          }
          return found;
        };

        // team_manager may provide gender-specific education keys
        if (this.userData?.role === 'team_manager') {
          if (filters.educationLevel !== undefined) {
            const eduId = filters.educationLevel;
            if (!eduId) {
              this.form.patchValue({ educationLevel: '' }, { emitEvent: false });
              this.pendingSharedEduIdFemale = null;
            } else {
              const matched = findInLists(eduId);
              if (matched) {
                // ensure component picks up the value after change detection
                setTimeout(() => {
                  try { this.form.patchValue({ educationLevel: [matched] }, { emitEvent: false }); } catch (e) { }
                }, 0);
                // When female education is set, clear male control to keep them mutually exclusive
                try { this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false }); } catch (e) { }
                this.pendingSharedEduIdFemale = null;
              } else {
                this.pendingSharedEduIdFemale = eduId;
              }
            }
          }
          if (filters.educationLevelMale !== undefined) {
            const eduIdMale = filters.educationLevelMale;
            if (!eduIdMale) {
              this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false });
              this.pendingSharedEduIdMale = null;
            } else {
              const matchedMale = findInLists(eduIdMale);
              if (matchedMale) {
                // ensure component picks up the value after change detection
                setTimeout(() => {
                  try { this.form.patchValue({ educationLevelMale: [matchedMale] }, { emitEvent: false }); } catch (e) { }
                }, 0);
                // When male education is set, clear female control to keep them mutually exclusive
                try { this.form.patchValue({ educationLevel: '' }, { emitEvent: false }); } catch (e) { }
                this.pendingSharedEduIdMale = null;
              } else {
                this.pendingSharedEduIdMale = eduIdMale;
              }
            }
          }
        } else {
          // non team_manager behavior (single educationLevel)
          if (filters.educationLevel !== undefined) {
            const eduId = filters.educationLevel;
            if (!eduId) {
              // clear control
              this.form.patchValue({ educationLevel: '' }, { emitEvent: false });
              this.pendingSharedEduId = null;
            } else {
              const matched = findInLists(eduId);
              if (matched) {
                this.form.patchValue({ educationLevel: [matched] }, { emitEvent: false });
                this.pendingSharedEduId = null;
              } else {
                this.pendingSharedEduId = eduId;
              }
            }
          }
        }
        // Support sela_reg_tech_co: when Home changes girl's educationLevel it should update female control
        if (this.userData?.role === 'sela_reg_tech_co') {
          // If Home sent a gender change, show/hide female dropdown accordingly
          if (filters.gender) {
            const g2 = (filters.gender || '').toString().toLowerCase();
            if (g2 === 'girl' || g2 === 'female') {
              this.showFemaleEducationFilter = true;
            } else if (g2 === 'boy' || g2 === 'male') {
              this.showFemaleEducationFilter = false;
            }
          }
          if (filters.educationLevel !== undefined) {
            const eduId2 = filters.educationLevel;
            if (!eduId2) {
              this.form.patchValue({ educationLevel: '' }, { emitEvent: false });
              this.pendingSharedEduId = null;
            } else {
              const matched2 = findInLists(eduId2);
              if (matched2) {
                setTimeout(() => { try { this.form.patchValue({ educationLevel: [matched2] }, { emitEvent: false }); } catch (e) { } }, 0);
                // ensure male control is cleared for sela_reg_tech_co when female edu applied
                try { this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false }); } catch (e) { }
                this.pendingSharedEduId = null;
              } else {
                this.pendingSharedEduId = eduId2;
              }
            }
          }
        }
        // Normalization: if shared filters specify one education key, ensure the opposite control is cleared
        try {
          if (this.userData?.role === 'team_manager') {
            if (filters.educationLevelMale) {
              this.form.patchValue({ educationLevel: '' }, { emitEvent: false });
              this.pendingSharedEduIdFemale = null;
              // if male education id is present with male gender, hide female dropdown
              if ((filters.gender || '').toString().toLowerCase() === 'boy' || (filters.gender || '').toString().toLowerCase() === 'male') {
                this.showFemaleEducationFilter = false;
              }
            } else if (filters.educationLevel) {
              this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false });
              this.pendingSharedEduIdMale = null;
              // ensure female dropdown visible when female education provided
              this.showFemaleEducationFilter = true;
            }
          }
        } catch (err) { }
      })
    );

    // If the user edits the local form, stop treating params as "from Home"
    this.subscriptions.push(
      this.form.valueChanges.subscribe(() => {
        if (this.filtersFromHome) {
          this.filtersFromHome = false;
          this.sharedFiltersCache = null;
        }
      })
    );
    // Also load shared filters from localStorage on init (persisted by SharedFiltersService)
    try {
      const raw = localStorage.getItem('sharedFilters');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && !this.filtersFromHome) {
          this.filtersFromHome = true;
          this.sharedFiltersCache = parsed;
          this.applySelectedTabFromHomeContext(parsed);
          // Apply subEduAdminId if present (not for football ELITE — field omitted from APIs)
          if (parsed.subEduAdminId !== undefined && !this.isEliteFootballOmittingSubEduAdmin()) {
            this.form.patchValue({ subEduAdminId: parsed.subEduAdminId || '' }, { emitEvent: false });
          }

          // If parsed shared filters include gender, clear the opposite gender edu control for team_manager
          if (parsed.gender && this.userData?.role === 'team_manager') {
            const g = (parsed.gender || '').toString().toLowerCase();
            if (g === 'boy' || g === 'male') {
              try { this.form.patchValue({ educationLevel: '' }, { emitEvent: false }); } catch (e) { }
              this.pendingSharedEduIdFemale = null;
              // hide female dropdown when parsed gender is male
              this.showFemaleEducationFilter = false;
            } else if (g === 'girl' || g === 'female') {
              try { this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false }); } catch (e) { }
              this.pendingSharedEduIdMale = null;
              // show female dropdown when parsed gender is female
              this.showFemaleEducationFilter = true;
            }
          }

          // Apply educationLevel(s) if present (map id to dropdown object)
          if (this.userData?.role === 'team_manager') {
            if (parsed.educationLevel !== undefined) {
              const eduId = parsed.educationLevel;
              if (!eduId) {
                this.form.patchValue({ educationLevel: '' }, { emitEvent: false });
                this.pendingSharedEduIdFemale = null;
              } else {
                let found: any = null;
                if (Array.isArray(this.educationLevelGirllist)) {
                  found = this.educationLevelGirllist.find((e: any) => (e._id || e) === eduId);
                }
                if (!found && Array.isArray(this.educationLevelBoyslist)) {
                  found = this.educationLevelBoyslist.find((e: any) => (e._id || e) === eduId);
                }
                if (found) {
                  // ensure component picks up the value after change detection
                  setTimeout(() => {
                    try { this.form.patchValue({ educationLevel: [found] }, { emitEvent: false }); } catch (e) { }
                  }, 0);
                  // Ensure male control is cleared when female edu is applied
                  try { this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false }); } catch (e) { }
                  // ensure female dropdown visible when female education applied from parsed filters
                  this.showFemaleEducationFilter = true;
                  this.pendingSharedEduIdFemale = null;
                } else {
                  this.pendingSharedEduIdFemale = eduId;
                }
              }
            }
            if (parsed.educationLevelMale !== undefined) {
              const eduIdMale = parsed.educationLevelMale;
              if (!eduIdMale) {
                this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false });
                this.pendingSharedEduIdMale = null;
              } else {
                let foundMale: any = null;
                if (Array.isArray(this.educationLevelGirllist)) {
                  foundMale = this.educationLevelGirllist.find((e: any) => (e._id || e) === eduIdMale);
                }
                if (!foundMale && Array.isArray(this.educationLevelBoyslist)) {
                  foundMale = this.educationLevelBoyslist.find((e: any) => (e._id || e) === eduIdMale);
                }
                if (foundMale) {
                  // ensure component picks up the value after change detection
                  setTimeout(() => {
                    try { this.form.patchValue({ educationLevelMale: [foundMale] }, { emitEvent: false }); } catch (e) { }
                  }, 0);
                  // Ensure female control is cleared when male edu is applied
                  try { this.form.patchValue({ educationLevel: '' }, { emitEvent: false }); } catch (e) { }
                  // hide female dropdown when male education applied from parsed filters
                  this.showFemaleEducationFilter = false;
                  this.pendingSharedEduIdMale = null;
                } else {
                  this.pendingSharedEduIdMale = eduIdMale;
                }
              }
            }
          } else {
            if (parsed.educationLevel !== undefined) {
              const eduId = parsed.educationLevel;
              if (!eduId) {
                this.form.patchValue({ educationLevel: '' }, { emitEvent: false });
                this.pendingSharedEduId = null;
              } else {
                let found: any = null;
                if (Array.isArray(this.educationLevelGirllist)) {
                  found = this.educationLevelGirllist.find((e: any) => (e._id || e) === eduId);
                }
                if (!found && Array.isArray(this.educationLevelBoyslist)) {
                  found = this.educationLevelBoyslist.find((e: any) => (e._id || e) === eduId);
                }
                if (found) {
                  this.form.patchValue({ educationLevel: [found] }, { emitEvent: false });
                  this.pendingSharedEduId = null;
                } else {
                  this.pendingSharedEduId = eduId;
                }
              }
            }
          }
          // Also support parsed filters for sela_reg_tech_co similar to non-team_manager
          if (this.userData?.role === 'sela_reg_tech_co') {
            if (parsed.gender) {
              const g3 = (parsed.gender || '').toString().toLowerCase();
              if (g3 === 'girl' || g3 === 'female') {
                this.showFemaleEducationFilter = true;
              } else if (g3 === 'boy' || g3 === 'male') {
                this.showFemaleEducationFilter = false;
              }
            }
            if (parsed.educationLevel !== undefined) {
              const eduId3 = parsed.educationLevel;
              if (!eduId3) {
                this.form.patchValue({ educationLevel: '' }, { emitEvent: false });
                this.pendingSharedEduId = null;
              } else {
                let found3: any = null;
                if (Array.isArray(this.educationLevelGirllist)) {
                  found3 = this.educationLevelGirllist.find((e: any) => (e._id || e) === eduId3);
                }
                if (!found3 && Array.isArray(this.educationLevelBoyslist)) {
                  found3 = this.educationLevelBoyslist.find((e: any) => (e._id || e) === eduId3);
                }
                if (found3) {
                  setTimeout(() => { try { this.form.patchValue({ educationLevel: [found3] }, { emitEvent: false }); } catch (e) { } }, 0);
                  // clear male control when applying female education for sela_reg_tech_co
                  try { this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false }); } catch (e) { }
                  this.pendingSharedEduId = null;
                } else {
                  this.pendingSharedEduId = eduId3;
                }
              }
            }
          }
        }
      }
    } catch (err) {
      // ignore
    }
    this.userData.isExternal == true && this.userData.role == 'referee' ? this.selectedTab = 'ELITE' : '';
    //this.getMyActivities();
    this.dropdownSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == "en" ? 'admin_en' : 'admin_ar',
      selectAllText: this.api.currentLanguage == "en" ? 'Select All' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == "en" ? 'UnSelect All' : 'إلغاء تحديد الكل',
      itemsShowLimit: 2,
      allowSearchFilter: false,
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

    // Subscribe to coach search (server-side filtering)
    this.subscriptions.push(
      this.coachIdSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe((searchTerm) => {
          if (searchTerm && searchTerm.trim()) {
            this.searchCoaches(searchTerm);
          } else {
            // Reset to original data when search is cleared
            this.coachArray = this.coachArrayAll;
            this.coachPageNo = 0;
            this.coachIsLastPage = false;
          }
        })
    );

    // Subscribe to team search (client-side filtering)
    this.subscriptions.push(
      this.teamIdSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe((searchTerm) => {
          if (searchTerm && searchTerm.trim()) {
            // Client-side filtering
            const search = searchTerm.toLowerCase();
            this.teamArray = this.teamArrayAll.filter(team => {
              const name = team.name ? team.name.toLowerCase() : '';
              return name.indexOf(search) > -1;
            });
          } else {
            // Reset to original data when search is cleared
            this.teamArray = this.teamArrayAll;
          }
        })
    );

    // Subscribe to sub education admin search (client-side filtering)
    this.subscriptions.push(
      this.subEduAdminIdSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe((searchTerm) => {
          if (searchTerm && searchTerm.trim()) {
            // Client-side filtering
            const search = searchTerm.toLowerCase();
            this.subEduAdminArray = this.subEduAdminArrayAll.filter(subEdu => {
              const nameEn = subEdu.en ? subEdu.en.toLowerCase() : '';
              const nameAr = subEdu.ar ? subEdu.ar.toLowerCase() : '';
              return nameEn.indexOf(search) > -1 || nameAr.indexOf(search) > -1;
            });
          } else {
            // Reset to original data when search is cleared
            this.subEduAdminArray = this.subEduAdminArrayAll;
          }
        })
    );

    // Subscribe to field search (client-side filtering)
    this.subscriptions.push(
      this.fieldIdSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe((searchTerm) => {
          if (searchTerm && searchTerm.trim()) {
            // Client-side filtering
            const search = searchTerm.toLowerCase();
            this.fieldsArray = this.fieldsArrayAll.filter(field => {
              const nameEn = field.en ? field.en.toLowerCase() : '';
              const nameAr = field.ar ? field.ar.toLowerCase() : '';
              return nameEn.indexOf(search) > -1 || nameAr.indexOf(search) > -1;
            });
          } else {
            // Reset to original data when search is cleared
            this.fieldsArray = this.fieldsArrayAll;
          }
        })
    );

    // Subscribe to school selection changes to reload coaches
    const schoolIdControl = this.form.get('schoolId');
    if (schoolIdControl) {
      this.subscriptions.push(
        schoolIdControl.valueChanges.subscribe(() => {
          // Reset coach dropdown and reload with new filter
          this.coachArray = [];
          this.coachArrayAll = [];
          this.coachPageNo = 0;
          this.coachIsLastPage = false;
          this.coachTotalCount = 0;
          this.coachIdSearch.setValue('');
          // Clear coach selection when school changes
          this.form.controls['coachId'].patchValue('');
          // Reload coaches with new filter
          this.loadCoachesByDefault();
        })
      );
    }

    // Subscribe to coach selection changes to load teams
    const coachIdControl = this.form.get('coachId');
    if (coachIdControl) {
      this.subscriptions.push(
        coachIdControl.valueChanges.subscribe((coachId) => {
          // Clear team selection when coach changes
          this.form.controls['teamId'].patchValue('');
          this.teamArray = [];
          this.teamArrayAll = [];
          this.teamIdSearch.setValue('');

          if (coachId) {
            // Extract coach ID
            let coachIdValue = '';
            if (typeof coachId === 'string') {
              coachIdValue = coachId;
            } else if (typeof coachId === 'object' && coachId._id) {
              coachIdValue = coachId._id;
            }

            if (coachIdValue) {
              this.coach_id = coachIdValue
              this.loadTeamsByCoach(coachIdValue);
            }
          }
        })
      );
    }

    // Subscribe to sub education admin selection changes to reload schools
    const subEduAdminIdControl = this.form.get('subEduAdminId');
    if (subEduAdminIdControl) {
      this.subscriptions.push(
        subEduAdminIdControl.valueChanges.subscribe(() => {
          // Reset school dropdown and reload with new filter
          this.schoolArray = [];
          this.schoolArrayAll = [];
          this.schoolPageNo = 0;
          this.schoolIsLastPage = false;
          this.schoolTotalCount = 0;
          this.schoolIdSearch.setValue('');
          // Clear school selection when sub education admin changes
          this.form.controls['schoolId'].patchValue('');
          // Reload schools with new filter
          this.loadSchoolsByDefault();
        })
      );
    }

    // Load schools by default
    this.loadSchoolsByDefault();
    // Load coaches by default. If user has gender, defer coaches load until dropdowns load
    if (this.userData?.gender === 'boy' || this.userData?.gender === 'girl') {
      this.callCoachesAfterDropdown = true;
    } else {
      this.loadCoachesByDefault();
    }
    // Load sub education admin by default
    this.loadSubEduAdminByDefault();
    // Load fields by default
    this.loadFieldsByDefault();

    // Check if coach dropdown is hidden
    const isCoachDropdownHidden = !(this.api.constants.hideFields &&
      this.api.constants.hideFields['office'] == false &&
      this.userData?.role != 'team_manager');

    // If coach dropdown is hidden, check localStorage for auth-user
    if (isCoachDropdownHidden) {
      try {
        const authUserStr = localStorage.getItem('auth-user');
        if (authUserStr) {
          const authUser = JSON.parse(authUserStr);
          // If role is team_manager, use the user's own _id as coach_id
          if (authUser?.role === 'team_manager' && authUser?._id) {
            const coachId = authUser._id;
            this.form.controls['coachId'].patchValue(coachId, { emitEvent: false });
            this.loadTeamsByCoach(coachId);
          }
        }
      } catch (error) {
      }
    }

    // Also check userData for team_manager (fallback)
    if (this.userData?.role === 'team_manager' && this.userData?._id) {
      // Auto-select coach and load teams using user's own _id
      const coachId = this.userData._id;
      // Only set if not already set from localStorage
      if (!this.form.get('coachId')?.value) {
        this.form.controls['coachId'].patchValue(coachId);
        this.loadTeamsByCoach(coachId);
      }
    }

    // For sela_reg_co with football, wait for sub education admin to load before calling activities API
    // Otherwise, call it immediately. If user has gender, load dropdowns first and then call activities
    const shouldWaitForSubEduAdmin =
      this.userData?.role === 'sela_reg_co' &&
      this.sportsTypeByStorage === 'football' &&
      !this.isEliteFootballOmittingSubEduAdmin();

    if (!shouldWaitForSubEduAdmin) {
      // If filters were provided from Home (or persisted), call activities immediately
      if (this.filtersFromHome && this.sharedFiltersCache) {
        this.getSchoolLeagueActivities();
        this.activitiesCalledOnInit = true;
        // Also ensure dropdowns and lists are loaded so other APIs run as before
        try {
          this.getDropDownListData();
        } catch (err) { }
        try {
          this.loadSchoolsByDefault();
        } catch (err) { }
        try {
          this.loadCoachesByDefault();
        } catch (err) { }
        try {
          this.loadSubEduAdminByDefault();
        } catch (err) { }
        try {
          this.loadFieldsByDefault();
        } catch (err) { }
      } else if (this.userData?.gender == 'boy' || this.userData?.gender == 'girl') {
        // Defer activities call until dropdowns (education levels) are loaded so defaults follow gender
        this.callActivitiesAfterDropdown = true;
      } else {
        // No gender and no Home filters: call immediately with resolver/defaults
        this.getSchoolLeagueActivities();
      }
    }

    this.legaueAndGameStatus();
    if (this.userData.gender == 'boy' || this.userData.gender == 'girl') {
      this.getDropDownListData();
    }

    // If persisted/shared filters exist and activities were not triggered earlier,
    // build the payload and call the three activity endpoints to ensure network calls run on reload.
    try {
      if (this.filtersFromHome && !this.activitiesCalledOnInit) {
        const payload = this.buildActivityPayload();
        this.storageService.setItem('activityFilterObj', JSON.stringify(payload));
        this.activitiesCalledOnInit = true;
        this.getOngoingGames(payload);
        this.getUpcomingGames(payload);
        this.getCompletedGames(payload);
      }
    } catch (err) {
      // ignore
    }
  }

  ngAfterViewInit(): void {
    // Scroll handler is attached in onSelectOpened method
  }

  filterBtnClicked() {
    this.isFilterOpen = this.isFilterOpen == true ? false : true;
  }

  applyFilters(el: HTMLElement) {
    if (this.isFilterOpen == true) {
      if (!Object.keys(this.form.value).some(k => !!this.form.value[k])) {
        this.api.filterApplyError();
      }
      else {
        el.scrollIntoView();
        this.getSchoolLeagueActivities();
      }
    }
  }

  resetForm() {
    if (!Object.keys(this.form.value).some(k => !!this.form.value[k])) {
      this.api.filterResetError();
    }
    else {
      this.api.loaderOn(true);

      // Save education level values BEFORE any reset operations to preserve them
      const savedEducationLevel = this.form.controls['educationLevel'].value;
      const savedEducationLevelMale = this.form.controls['educationLevelMale']?.value;

      // Reset individual form controls (but NOT educationLevel and educationLevelMale)
      this.form.controls['createdAt'].patchValue('', { emitEvent: false });
      this.form.controls['leagueStageStatus'].patchValue('', { emitEvent: false });
      this.form.controls['leagueDate'].patchValue('', { emitEvent: false });
      //this.form.controls['gameStatus'].patchValue('');
      this.form.controls['leagueName'].patchValue('', { emitEvent: false });
      this.form.controls['teamName'].patchValue('', { emitEvent: false });
      // Don't clear educationLevel and educationLevelMale - preserve them
      this.form.controls['subEduAdminId'].patchValue('', { emitEvent: false });
      this.form.controls['fieldId'].patchValue('', { emitEvent: false });
      this.form.controls['schoolId'].patchValue('', { emitEvent: false });
      this.form.controls['coachId'].patchValue('', { emitEvent: false });
      this.form.controls['teamId'].patchValue('', { emitEvent: false });

      this.ongoingDataList.currentPage = 1;
      this.upcomingDataList.currentPage = 1;
      this.completedDataList.currentPage = 1;
      localStorage.removeItem("savedFilters2");

      // Reset school dropdown
      this.schoolArray = [];
      this.schoolArrayAll = [];
      this.schoolPageNo = 0;
      this.schoolIsLastPage = false;
      this.schoolTotalCount = 0;
      this.schoolIdSearch.setValue('');
      // Reload schools by default after reset
      this.loadSchoolsByDefault();

      // Reset coach dropdown
      this.coachArray = [];
      this.coachArrayAll = [];
      this.coachPageNo = 0;
      this.coachIsLastPage = false;
      this.coachTotalCount = 0;
      this.coachIdSearch.setValue('');
      // Reload coaches by default after reset
      this.loadCoachesByDefault();

      // Reset team dropdown
      this.teamArray = [];
      this.teamArrayAll = [];
      this.teamIdSearch.setValue('');

      // Reset sub education admin dropdown
      this.subEduAdminArray = [];
      this.subEduAdminArrayAll = [];
      this.subEduAdminIdSearch.setValue('');

      // Reset field dropdown
      this.fieldsArray = [];
      this.fieldsArrayAll = [];
      this.fieldIdSearch.setValue('');

      // Restore education level values after all reset operations
      // Use setTimeout to ensure restoration happens after any async operations
      setTimeout(() => {
        if (savedEducationLevel && (Array.isArray(savedEducationLevel) ? savedEducationLevel.length > 0 : savedEducationLevel)) {
          this.form.controls['educationLevel'].patchValue(savedEducationLevel, { emitEvent: false });
        }
        if (savedEducationLevelMale && this.userData?.role === 'team_manager' && (Array.isArray(savedEducationLevelMale) ? savedEducationLevelMale.length > 0 : savedEducationLevelMale)) {
          this.form.controls['educationLevelMale']?.patchValue(savedEducationLevelMale, { emitEvent: false });
        }
      }, 100);

      // Check if coach dropdown is hidden
      const isCoachDropdownHidden = !(this.api.constants.hideFields &&
        this.api.constants.hideFields['office'] == false &&
        this.userData?.role != 'team_manager');

      // If coach dropdown is hidden, check localStorage for auth-user
      if (isCoachDropdownHidden) {
        try {
          const authUserStr = localStorage.getItem('auth-user');
          if (authUserStr) {
            const authUser = JSON.parse(authUserStr);
            // If role is team_manager, use the user's own _id as coach_id
            if (authUser?.role === 'team_manager' && authUser?._id) {
              const coachId = authUser._id;
              this.form.controls['coachId'].patchValue(coachId, { emitEvent: false });
              this.loadTeamsByCoach(coachId);
            }
          }
        } catch (error) {
        }
      }

      // Also check userData for team_manager (fallback)
      if (this.userData?.role === 'team_manager' && this.userData?._id) {
        // Auto-select coach and load teams using user's own _id
        const coachId = this.userData._id;
        // Only set if not already set from localStorage
        if (!this.form.get('coachId')?.value) {
          this.form.controls['coachId'].patchValue(coachId, { emitEvent: false });
          this.loadTeamsByCoach(coachId);
        }
      }

      // Reload sub education admin after reset (skip when football ELITE — field hidden / omitted)
      if (this.showSubEducationAdminField()) {
        this.loadSubEduAdminByDefault();
      }
      // Reload fields after reset
      this.loadFieldsByDefault();

      this.getSchoolLeagueActivities();
    }
  }

  // Select Tabs --------
  onSelectTab(tab: any) {
    const previousTab = String(this.selectedTab || '').toUpperCase();
    this.selectedTab = tab;
    const tabUpper = String(tab || '').toUpperCase();
    if (tabUpper === 'GENERAL' || tabUpper === 'REGIONAL' || tabUpper === 'ELITE') {
      this.persistInternalLeagueUiSelection(tabUpper, this.selectedCitySubLeagueType);
    }
    this.normalizeSubLeagueTypeForCurrentTab();
    // Landing on Elite from another main tab: default to Knockout when that stage exists (matches product default).
    if (tabUpper === 'ELITE' && previousTab !== 'ELITE') {
      const eliteCfg = this.getCurrentLeagueTypeConfig();
      if (eliteCfg?.KNOCKOUT) {
        this.selectedCitySubLeagueType = 'KNOCKOUT';
        this.persistInternalLeagueUiSelection('ELITE', 'KNOCKOUT');
      }
    }
    if (this.isEliteFootballOmittingSubEduAdmin()) {
      try {
        this.form.patchValue({ subEduAdminId: '' }, { emitEvent: false });
      } catch {
        /* ignore */
      }
    }
    this.form.controls['leagueStageStatus'].reset();
    this.ongoingDataList.currentPage = this.upcomingDataList.currentPage = this.completedDataList.currentPage = 1;
    this.legaueAndGameStatus();
    const reloadListsAndActivities = () => {
      this.loadCoachList();
      this.loadSchoolList();
      this.getSchoolLeagueActivities();
      this.loadFieldsByDefault();
    };
    if (tabUpper === 'ELITE' && this.resolveEliteCommissionerFlag()) {
      const cur = this.form.get('activitiesEliteGender')?.value;
      if (cur !== 'boy' && cur !== 'girl') {
        this.form.patchValue(
          { activitiesEliteGender: this.userData?.gender === 'girl' ? 'girl' : 'boy' },
          { emitEvent: false }
        );
      }
      this.syncEliteMatchCommissionerGenderToPolicy();
      this.lastCoachCallKey = null;
      this.coachPageNo = 0;
      this.coachIsLastPage = false;
      this.coachArray = [];
      this.coachArrayAll = [];
      this.schoolPageNo = 0;
      this.schoolIsLastPage = false;
      this.schoolArray = [];
      this.schoolArrayAll = [];
      this.getDropDownListData(() => reloadListsAndActivities());
    } else if (tabUpper === 'ELITE' && this.showScouterEliteGenderFilterInActivities()) {
      const curSc = this.form.get('activitiesEliteGender')?.value;
      if (curSc !== 'boy' && curSc !== 'girl') {
        this.form.patchValue(
          { activitiesEliteGender: this.userData?.gender === 'girl' ? 'girl' : 'boy' },
          { emitEvent: false }
        );
      }
      this.syncScouterEliteGenderToPolicy();
      this.lastCoachCallKey = null;
      this.coachPageNo = 0;
      this.coachIsLastPage = false;
      this.coachArray = [];
      this.coachArrayAll = [];
      this.schoolPageNo = 0;
      this.schoolIsLastPage = false;
      this.schoolArray = [];
      this.schoolArrayAll = [];
      this.getDropDownListData(() => reloadListsAndActivities());
    } else {
      reloadListsAndActivities();
    }
    this.syncTopNavEliteCommissionerContext();
  }

  /** Select City league sub-stage; persists `klInternalSubLeagueTab_*` for Home ↔ My Activities sync. */
  onSelectCitySubLeague(type: 'GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT') {
    this.selectedCitySubLeagueType = type;
    const tabUpper = String(this.selectedTab || '').toUpperCase();
    if (tabUpper === 'GENERAL' || tabUpper === 'REGIONAL' || tabUpper === 'ELITE') {
      this.persistInternalLeagueUiSelection(tabUpper, type);
    }
    this.ongoingDataList.currentPage = this.upcomingDataList.currentPage = this.completedDataList.currentPage = 1;
    this.getSchoolLeagueActivities();
    // Re-hit searchTeamAndUsers with the new subLeagueType so coach/team dropdowns reflect the selected stage
    this.refreshSearchTeamAndUsersWithSubLeagueType();
    this.loadFieldsByDefault();
  }

  /**
   * Refresh coach list (and team list if a coach is selected) so searchTeamAndUsers is called with current subLeagueType.
   * Call this when the City league sub-stage tabs (Grouping stage / Knockout / Final knockout) are clicked.
   */
  private refreshSearchTeamAndUsersWithSubLeagueType(): void {
    if (!this.shouldShowSubStageButtons()) return;
    this.coachPageNo = 0;
    this.coachIsLastPage = false;
    this.coachIsLoading = false;
    this.coachArray = [];
    this.coachArrayAll = [];
    this.loadCoachList();
    const coachIdValue = this.form.get('coachId')?.value;
    const coachId = coachIdValue && (typeof coachIdValue === 'object' && coachIdValue._id) ? coachIdValue._id : (coachIdValue || null);
    if (coachId) {
      this.lastLoadTeamsKey = null;
      this.loadTeamsByCoach(coachId);
    }
  }


  getSchoolLeagueActivities = (): void => {
    let obj: any = {};
    if (this.form.controls['leagueDate']?.value) {
      let leagueDate = this.form.controls['leagueDate']?.value
      const yy = new Date(leagueDate).getFullYear();
      const mm = new Date(leagueDate).getMonth() + 1;
      const dd = new Date(leagueDate).getDate();
      obj.leagueDate = yy + '/' + mm + '/' + dd;
    }
    this.form.get('leagueStageStatus')?.value?.length > 0 ? obj.leagueStageStatus = this.form.get('leagueStageStatus')?.value.map((obj) => obj._id).join(',') : '';
    //this.form.get('gameStatus')?.value?.length > 0 ? obj.gameStatus = this.form.get('gameStatus')?.value.map((obj) => obj._id).join(',') : '';

    // Handle education level - for team_manager, combine both male and female
    if (this.userData?.role === 'team_manager') {
      const femaleLevels = this.form.get('educationLevel')?.value || [];
      const maleLevels = this.form.get('educationLevelMale')?.value || [];
      const allLevels = [...femaleLevels, ...maleLevels];
      if (allLevels.length > 0) {
        obj.educationLevel = allLevels.map((obj: any) => obj._id || obj).join(',');
      }
    } else {
      this.form.get('educationLevel')?.value?.length > 0 ? obj.educationLevel = this.form.get('educationLevel')?.value.map((obj) => obj._id).join(',') : '';
    }
    // If no education level selected, default by effective gender (ELITE commissioner filter or profile)
    if (!obj.educationLevel || obj.educationLevel === '') {
      const eg = this.effectiveEducationFilterGender();
      if (eg === 'girl' && this.educationLevelGirllist && this.educationLevelGirllist.length > 0) {
        obj.educationLevel = this.educationLevelGirllist[0]._id || this.educationLevelGirllist[0];
      } else if (eg === 'boy' && this.educationLevelBoyslist && this.educationLevelBoyslist.length > 0) {
        obj.educationLevel = this.educationLevelBoyslist[0]._id || this.educationLevelBoyslist[0];
      } else if (this.educationLevel_Storage) {
        // fallback to stored education level if available
        obj.educationLevel = this.educationLevel_Storage;
      }
    }

    // If filters were updated from Home, prefer the shared educationLevel id(s)
    if (this.filtersFromHome && this.sharedFiltersCache) {
      if (this.userData?.role === 'team_manager') {
        const parts: string[] = [];
        if (this.sharedFiltersCache.educationLevel) parts.push(this.sharedFiltersCache.educationLevel);
        if (this.sharedFiltersCache.educationLevelMale) parts.push(this.sharedFiltersCache.educationLevelMale);
        if (parts.length) obj.educationLevel = parts.join(',');
      } else if (this.sharedFiltersCache.educationLevel) {
        obj.educationLevel = this.sharedFiltersCache.educationLevel;
      }
      // If filters include a sub-education admin, send it too
      if (this.sharedFiltersCache.subEduAdminId && this.sportsTypeByStorage == 'football') {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      }
    }
    this.form.get('leagueName')?.value?.length > 0 ? obj.leagueName = this.form.get('leagueName')?.value : '';
    this.form.get('teamName')?.value?.length > 0 ? obj.teamName = this.form.get('teamName')?.value : '';

    // Handle single select for subEduAdminId - only send if role is sela_reg_co and sportType is football
    if (this.userData?.role === 'sela_reg_co' && this.sportsTypeByStorage === 'football') {
      // If Home provided a subEduAdminId, prefer it
      if (this.filtersFromHome && this.sharedFiltersCache?.subEduAdminId && this.sportsTypeByStorage === 'football') {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      } else {
        const subEduAdminIdValue = this.form.get('subEduAdminId')?.value;
        if (subEduAdminIdValue && this.sportsTypeByStorage === 'football') {
          if (typeof subEduAdminIdValue === 'string') {
            obj.subEducationAdminId = subEduAdminIdValue;
          } else if (typeof subEduAdminIdValue === 'object' && subEduAdminIdValue._id) {
            obj.subEducationAdminId = subEduAdminIdValue._id;
          } else if (Array.isArray(subEduAdminIdValue) && subEduAdminIdValue.length > 0) {
            obj.subEducationAdminId = subEduAdminIdValue.map((s: any) => s._id || s).join(',');
          }
        } else if (this.subEduAdminArrayAll && this.subEduAdminArrayAll.length > 0) {
          // If no value is selected but list is loaded, use first option by default
          const firstOption = this.subEduAdminArrayAll[0];
          if (firstOption && firstOption._id) {
            obj.subEducationAdminId = firstOption._id;
          }
        }
      }
    }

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

    if (this.form.controls['createdAt']?.value) {
      let createdAt = this.form.controls['createdAt']?.value
      const yy = new Date(createdAt).getFullYear();
      const mm = new Date(createdAt).getMonth() + 1;
      const dd = new Date(createdAt).getDate();
      obj.gameDate = yy + '-' + mm + '-' + dd;
    }

    // City/Regional league: send subLeagueType from localStorage (subLeagueType_Final_Knockout_Flow)
    const subLeague = this.getSubLeagueTypeForApi();
    if (subLeague) obj.subLeagueType = subLeague;

    // Handle single select for schoolId
    const schoolIdValue = this.form.get('schoolId')?.value;
    if (schoolIdValue) {
      if (typeof schoolIdValue === 'string') {
        obj.school_Id = schoolIdValue;
      } else if (typeof schoolIdValue === 'object' && schoolIdValue._id) {
        obj.school_Id = schoolIdValue._id;
      } else if (Array.isArray(schoolIdValue) && schoolIdValue.length > 0) {
        obj.school_Id = schoolIdValue.map((s: any) => s._id || s).join(',');
      }
    }

    // Note: coachId is not sent to activities API, it's only used to load teams

    // Handle single select for teamId
    const teamIdValue = this.form.get('teamId')?.value;
    if (teamIdValue) {
      if (typeof teamIdValue === 'string') {
        obj.team_Id = teamIdValue;
      } else if (typeof teamIdValue === 'object' && teamIdValue._id) {
        obj.team_Id = teamIdValue._id;
      } else if (Array.isArray(teamIdValue) && teamIdValue.length > 0) {
        obj.team_Id = teamIdValue.map((t: any) => t._id || t).join(',');
      }
    }

    // Activities API must not receive `gender`; education level already reflects male/female selection.
    delete obj.gender;

    this.stripSubEducationAdminFromActivityPayload(obj);
    this.storageService.setItem('activityFilterObj', JSON.stringify(obj));

    this.getOngoingGames(obj);
    this.getUpcomingGames(obj);
    this.getCompletedGames(obj);
  }

  getOngoingGames(obj: any) {
    this.api.loaderOn(true);
    // Ensure shared/persisted filters are applied to this specific call
    if (this.filtersFromHome && this.sharedFiltersCache) {
      if ((!obj.educationLevel || obj.educationLevel === '')) {
        if (this.userData?.role === 'team_manager') {
          const parts: string[] = [];
          if (this.sharedFiltersCache.educationLevel) parts.push(this.sharedFiltersCache.educationLevel);
          if (this.sharedFiltersCache.educationLevelMale) parts.push(this.sharedFiltersCache.educationLevelMale);
          if (parts.length) obj.educationLevel = parts.join(',');
        } else if (this.sharedFiltersCache.educationLevel) {
          obj.educationLevel = this.sharedFiltersCache.educationLevel;
        }
      }
      if (
        (!obj.subEducationAdminId || obj.subEducationAdminId === '') &&
        this.sharedFiltersCache.subEduAdminId &&
        this.sportsTypeByStorage === 'football' &&
        !this.isEliteFootballOmittingSubEduAdmin()
      ) {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      }
    }
    obj.leagueStage = this.selectedTab,
      obj.status = 'Ongoing',
      obj.sportType = this.sportsTypeByStorage,
      obj.pageNo = this.ongoingDataList.currentPage
    this.applyRegionalEduAdminIdFromProfile(obj);
    if (obj.educationLevel == undefined || obj.educationLevel == null || obj.educationLevel == '') {
      if (this.educationLevel_Storage) {
        obj.educationLevel = this.educationLevel_Storage;
      }
    }
    const subLeagueCoachPaginated = this.getSubLeagueTypeForApi();
    if (subLeagueCoachPaginated) obj.subLeagueType = subLeagueCoachPaginated;
    this.stripSubEducationAdminFromActivityPayload(obj);
    this.api.getData(this.api.apiUrl.getSchoolV1Activities, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.ongoingDataList.allData = res.data.teamMatches;
        this.ongoingDataList.totalItems = res.data.count
      }
    });
  }

  getUpcomingGames(obj: any) {
    this.api.loaderOn(true);
    // Ensure shared/persisted filters are applied to this specific call
    if (this.filtersFromHome && this.sharedFiltersCache) {
      if ((!obj.educationLevel || obj.educationLevel === '')) {
        if (this.userData?.role === 'team_manager') {
          const parts: string[] = [];
          if (this.sharedFiltersCache.educationLevel) parts.push(this.sharedFiltersCache.educationLevel);
          if (this.sharedFiltersCache.educationLevelMale) parts.push(this.sharedFiltersCache.educationLevelMale);
          if (parts.length) obj.educationLevel = parts.join(',');
        } else if (this.sharedFiltersCache.educationLevel) {
          obj.educationLevel = this.sharedFiltersCache.educationLevel;
        }
      }
      if (
        (!obj.subEducationAdminId || obj.subEducationAdminId === '') &&
        this.sharedFiltersCache.subEduAdminId &&
        this.sportsTypeByStorage === 'football' &&
        !this.isEliteFootballOmittingSubEduAdmin()
      ) {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      }
    }
    obj.leagueStage = this.selectedTab,
      obj.status = 'Upcoming',
      obj.sportType = this.sportsTypeByStorage,
      obj.pageNo = this.upcomingDataList.currentPage
    this.applyRegionalEduAdminIdFromProfile(obj);
    if (obj.educationLevel == undefined || obj.educationLevel == null || obj.educationLevel == '') {
      if (this.educationLevel_Storage) {
        obj.educationLevel = this.educationLevel_Storage;
      }
    }
    const subLeagueCoachPaginated = this.getSubLeagueTypeForApi();
    if (subLeagueCoachPaginated) obj.subLeagueType = subLeagueCoachPaginated;
    delete obj.gender;
    this.stripSubEducationAdminFromActivityPayload(obj);
    this.api.getData(this.api.apiUrl.getSchoolV1Activities, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.upcomingDataList.allData = res.data.teamMatches;
        this.upcomingDataList.totalItems = res.data.count
      }
    });
  }

  getCompletedGames(obj: any) {
    this.api.loaderOn(true);
    // Ensure shared/persisted filters are applied to this specific call
    if (this.filtersFromHome && this.sharedFiltersCache) {
      if ((!obj.educationLevel || obj.educationLevel === '') && this.sharedFiltersCache.educationLevel) {
        obj.educationLevel = this.sharedFiltersCache.educationLevel;
      }
      if (
        (!obj.subEducationAdminId || obj.subEducationAdminId === '') &&
        this.sharedFiltersCache.subEduAdminId &&
        this.sportsTypeByStorage === 'football' &&
        !this.isEliteFootballOmittingSubEduAdmin()
      ) {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      }
    }
    obj.leagueStage = this.selectedTab,
      obj.status = 'Completed',
      obj.sportType = this.sportsTypeByStorage,
      obj.pageNo = this.completedDataList.currentPage
    this.applyRegionalEduAdminIdFromProfile(obj);
    if (obj.educationLevel == undefined || obj.educationLevel == null || obj.educationLevel == '') {
      if (this.educationLevel_Storage) {
        obj.educationLevel = this.educationLevel_Storage;
      }
    }

    const subLeagueCoachPaginated = this.getSubLeagueTypeForApi();
    if (subLeagueCoachPaginated) obj.subLeagueType = subLeagueCoachPaginated;
    this.stripSubEducationAdminFromActivityPayload(obj);
    this.api.getData(this.api.apiUrl.getSchoolV1Activities, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.completedDataList.allData = res.data.teamMatches;
        this.completedDataList.totalItems = res.data.count
      }
    });
  }
  // Pagination --------
  pageChangedOfOngoing(event: any): void {
    this.ongoingDataList.currentPage = event.page;
    let obj: any = {};
    obj = JSON.parse(this.storageService.getItem('activityFilterObj'));
    this.getOngoingGames(obj);
  }
  pageChangedOfUpcoming(event: any): void {
    this.upcomingDataList.currentPage = event.page;
    let obj: any = {};
    obj = JSON.parse(this.storageService.getItem('activityFilterObj'));
    this.getUpcomingGames(obj);
  }
  pageChangedOfCompleted(event: any): void {
    this.completedDataList.currentPage = event.page;
    let obj: any = {};
    obj = JSON.parse(this.storageService.getItem('activityFilterObj'));
    this.getCompletedGames(obj);
  }

  openCenterModal(teamId: any, upcomingTemplate: any) {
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
    const subLeague = this.getSubLeagueTypeForApi();
    if (subLeague) obj.subLeagueType = subLeague;
    this.api.getData(this.api.apiUrl.teamDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        // Ensure leagueId is available for child components like app-team-players
        const leagueIdFromResponse =
          (res.data && (res.data.leagueId || res.data.league?._id)) ||
          this.selectedTeamData?.leagueId;

        // Pass leagueId and current subLeagueType down to team-players popup
        this.myTeam = leagueIdFromResponse
          ? { ...res.data, leagueId: leagueIdFromResponse, subLeagueType: subLeague }
          : { ...res.data, subLeagueType: subLeague };
        this.api.showModal(template, 'dialog-centered modal-xl', true);
        jQuery('.modal.fade').addClass(
          'open-contractZoom locationfield viewDetailprofile'
        );
      }
    });
  }



  legaueAndGameStatus() {
    let obj: any = {};
    obj.sportType = this.sportsTypeByStorage;
    obj.leagueType = this.selectedTab;
    this.api.getData(this.api.apiUrl.legaueAndGameStatus, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.leagueStageStatus = res.data.leagueStageStatus;
        this.gameStatus = res.data.gameStatus;
      }
    });
  }

  /** Profile `isEliteMatchCommissioner` for the sport the user logged in with (storage `type`). */
  private resolveEliteCommissionerFlag(): boolean {
    const sportKey = this.getEliteCommissionerSportKey(this.sportsTypeByStorage);
    if (!sportKey) return false;
    const commissionerBySport = (this.userProfileData as any)?.isEliteMatchCommissioner;
    if (!commissionerBySport || typeof commissionerBySport !== 'object') return false;
    const commissionerAccess = commissionerBySport[sportKey];
    if (typeof commissionerAccess === 'boolean') return commissionerAccess;
    if (typeof commissionerAccess === 'string') return commissionerAccess.toLowerCase() === 'true';
    return false;
  }

  /** ELITE tab only: show gender filter when profile marks commissioner for current sport. */
  showEliteGenderFilterInActivities(): boolean {
    return String(this.selectedTab || '').toUpperCase() === 'ELITE' && this.resolveEliteCommissionerFlag();
  }

  /** ELITE tab + scouter: gender filter from static API `needToShowGenderInMyActivityForScouter`. */
  showScouterEliteGenderFilterInActivities(): boolean {
    return String(this.selectedTab || '').toUpperCase() === 'ELITE' && this.userData?.role === 'scouter';
  }

  /**
   * When either ELITE match commissioner or ELITE scouter gender filter is active,
   * `activitiesEliteGender` drives education / coach / school APIs.
   */
  usesEliteActivitiesGenderFromFilter(): boolean {
    return this.showEliteGenderFilterInActivities() || this.showScouterEliteGenderFilterInActivities();
  }

  /** When ELITE commissioner gender filter is shown: true = Male + Female; false = system (profile) gender only. */
  showBothGendersForEliteMatchCommissioner(): boolean {
    if (!this.showEliteGenderFilterInActivities()) return false;
    const sportKey = this.getEliteCommissionerSportKey(this.sportsTypeByStorage);
    const map = this.needToShowMatchCommissionGenderInMyActivity;
    if (!sportKey || !map || typeof map !== 'object') return true;
    const v = (map as any)[sportKey];
    return v === true || String(v).toLowerCase() === 'true';
  }

  /** If API restricts ELITE commissioner to system gender, force control + reload lists when needed. */
  private syncEliteMatchCommissionerGenderToPolicy(): void {
    if (!this.showEliteGenderFilterInActivities()) return;
    if (this.showBothGendersForEliteMatchCommissioner()) return;
    const sys = this.userData?.gender === 'girl' ? 'girl' : 'boy';
    const cur = this.form.get('activitiesEliteGender')?.value;
    if (cur !== sys) {
      this.form.patchValue({ activitiesEliteGender: sys }, { emitEvent: false });
      this.onEliteActivitiesGenderChange();
    }
  }

  /** Scouter ELITE: when API flag is false, lock filter to profile gender. */
  private syncScouterEliteGenderToPolicy(): void {
    if (!this.showScouterEliteGenderFilterInActivities()) return;
    if (this.showBothGendersForScouterEliteActivities()) return;
    const sys = this.userData?.gender === 'girl' ? 'girl' : 'boy';
    const cur = this.form.get('activitiesEliteGender')?.value;
    if (cur !== sys) {
      this.form.patchValue({ activitiesEliteGender: sys }, { emitEvent: false });
      this.onEliteActivitiesGenderChange();
    }
  }

  /** When ELITE scouter gender filter is shown: true = Male + Female; false = profile gender only. */
  showBothGendersForScouterEliteActivities(): boolean {
    if (!this.showScouterEliteGenderFilterInActivities()) return false;
    const sportKey = this.getEliteCommissionerSportKey(this.sportsTypeByStorage);
    const map = this.needToShowGenderInMyActivityForScouter;
    if (!sportKey || !map || typeof map !== 'object') return true;
    const v = (map as any)[sportKey];
    return v === true || String(v).toLowerCase() === 'true';
  }

  /** Boy/girl for ELITE commissioner or scouter filter + list APIs; otherwise profile gender. */
  effectiveEducationFilterGender(): 'boy' | 'girl' | '' {
    if (this.usesEliteActivitiesGenderFromFilter()) {
      const v = this.form.get('activitiesEliteGender')?.value;
      if (v === 'boy' || v === 'girl') return v;
    }
    if (this.userData?.gender === 'boy' || this.userData?.gender === 'girl') return this.userData.gender;
    return '';
  }

  isFemaleEducationFilterVisible(): boolean {
    if (this.isEduRole() && this.sportsTypeByStorage == 'football') return false;
    if (!this.usesEliteActivitiesGenderFromFilter()) {
      return (this.userData?.gender == 'girl') && (this.showFemaleEducationFilter || this.isEduFilterEnabledForRole());
    }
    return this.form.get('activitiesEliteGender')?.value === 'girl';
  }

  isMaleEducationFilterVisible(): boolean {
    if (this.isEduRole() && this.sportsTypeByStorage == 'football') return false;
    if (!this.usesEliteActivitiesGenderFromFilter()) {
      return ((this.userData?.gender == 'boy') || ((this.userData?.gender == 'girl') && this.userData?.role == 'team_manager') || (this.userData?.gender == 'boy' && this.isEduFilterEnabledForRole()));
    }
    const g = this.form.get('activitiesEliteGender')?.value;
    return g === 'boy' || (g === 'girl' && this.userData?.role === 'team_manager');
  }

  onEliteActivitiesGenderChange(): void {
    if (!this.usesEliteActivitiesGenderFromFilter()) return;
    this.form.patchValue({ educationLevel: '', educationLevelMale: '' }, { emitEvent: false });
    this.educationLevelsLoaded = false;
    this.lastCoachCallKey = null;
    this.coachPageNo = 0;
    this.coachIsLastPage = false;
    this.coachArray = [];
    this.coachArrayAll = [];
    this.schoolPageNo = 0;
    this.schoolIsLastPage = false;
    this.schoolArray = [];
    this.schoolArrayAll = [];
    this.getDropDownListData(() => {
      this.loadCoachList();
      this.loadSchoolList();
      this.getSchoolLeagueActivities();
      this.loadFieldsByDefault();
    });
  }

  getDropDownListData(onLoaded?: () => void) {
    // Get gender from localStorage auth-user first, then fallback to userData
    let gender: any = null;
    try {
      const authUserStr = localStorage.getItem('auth-user');
      if (authUserStr) {
        const authUser = JSON.parse(authUserStr);
        gender = authUser?.gender;
      }
    } catch (error) {
      console.error('Error parsing auth-user from localStorage:', error);
    }

    // Fallback to userData if not found in localStorage
    if (!gender) {
      gender = this.userData?.gender;
    }

    // ELITE + match commissioner or scouter: education dropdown API follows filter gender
    if (this.usesEliteActivitiesGenderFromFilter()) {
      const eg = this.form.get('activitiesEliteGender')?.value;
      if (eg === 'boy' || eg === 'girl') {
        gender = eg;
      }
    }

    const role = this.userData?.role;

    // Build API request object
    let obj: any = {};
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
    }
    obj.sportType = this.sportsTypeByStorage;

    // For team_manager role, send isHomeFilter
    if (role === 'team_manager') {
      obj.isHomeFilter = true;
    }

    // Send gender parameter based on gender from localStorage/userData
    if (gender) {
      // Convert "boy" to "boys" and "girl" to "girls"
      if (gender === 'boy') {
        obj.gender = 'boys';
      } else if (gender === 'girl') {
        obj.gender = 'girls';
      } else {
        obj.gender = gender;
      }
    }

    // Explicitly remove role if it exists
    delete obj.role;

    // Make single API call
    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((resp) => {
      // API response structure: resp.data.data.data.educationLevels (triple nested data)
      const educationLevels = resp?.data?.data?.data?.educationLevels || resp?.data?.data?.educationLevels || {};
      const boysLevels = educationLevels.boys || {};
      const girlsLevels = educationLevels.girls || [];

      // Safely combine boys primary, secondary and highSchool arrays
      const boysPrimary = Array.isArray(boysLevels.primary) ? boysLevels.primary : [];
      const boysSecondary = Array.isArray(boysLevels.secondary) ? boysLevels.secondary : [];
      const boysHighSchool = Array.isArray(boysLevels.highSchool) ? boysLevels.highSchool : [];
      this.educationLevelBoyslist = [...boysPrimary, ...boysSecondary, ...boysHighSchool];

      // Safely handle girls array
      this.educationLevelGirllist = Array.isArray(girlsLevels) ? girlsLevels : [];
      // Choose default education level based on user gender when available.
      // Do not overwrite if filters were provided from Home (sharedFiltersCache)
      const shouldApplyDefaults = !this.filtersFromHome || (!this.sharedFiltersCache?.educationLevel && !this.sharedFiltersCache?.educationLevelMale);
      // Check if sharedFilters explicitly has both education levels as null (for team_manager with gender girl)
      const bothEducationLevelsNull = this.filtersFromHome &&
        this.sharedFiltersCache &&
        this.userData?.role === 'team_manager' &&
        this.userData?.gender === 'girl' &&
        this.sharedFiltersCache.educationLevel === null &&
        this.sharedFiltersCache.educationLevelMale === null;

      if (shouldApplyDefaults) {
        if (gender === 'girl') {
          // For team_manager role with gender girl, handle female and male controls separately
          if (this.userData?.role === 'team_manager') {
            // Female education control - only use girls' list, never fall back to boys
            const currentFemale = this.form.get('educationLevel')?.value;
            if ((!currentFemale || (Array.isArray(currentFemale) && currentFemale.length === 0))) {
              if (this.educationLevelGirllist.length > 0) {
                this.form.controls['educationLevel'].patchValue([this.educationLevelGirllist[0]]);
                this.loadTeamsByCoach(this.coach_id, this.educationLevelGirllist[0]._id);
              }
              // Don't fall back to boys' list for female control - keep it empty if girls' list is empty
            }
            // Male education control - only use boys' list
            // Skip default patching if sharedFilters explicitly has both education levels as null
            if (!bothEducationLevelsNull) {
              const currentMale = this.form.get('educationLevelMale')?.value;
              if ((!currentMale || (Array.isArray(currentMale) && currentMale.length === 0))) {
                if (this.educationLevelBoyslist.length > 0) {
                  this.form.controls['educationLevelMale']?.patchValue([this.educationLevelBoyslist[0]]);
                  // Only load teams if male control is being set and female is empty
                  if (!this.form.get('educationLevel')?.value || (Array.isArray(this.form.get('educationLevel')?.value) && this.form.get('educationLevel')?.value.length === 0)) {
                    this.loadTeamsByCoach(this.coach_id, this.educationLevelBoyslist[0]._id);
                  }
                }
              }
            }
          } else {
            // Non-team_manager: use single educationLevel control
            const current = this.form.get('educationLevel')?.value;
            if ((!current || (Array.isArray(current) && current.length === 0))) {
              if (this.educationLevelGirllist.length > 0) {
                this.form.controls['educationLevel'].patchValue([this.educationLevelGirllist[0]]);
                this.loadTeamsByCoach(this.coach_id, this.educationLevelGirllist[0]._id);
              } else if (this.educationLevelBoyslist.length > 0) {
                this.form.controls['educationLevel'].patchValue([this.educationLevelBoyslist[0]]);
                this.loadTeamsByCoach(this.coach_id, this.educationLevelBoyslist[0]._id);
              }
            }
          }
        } else if (gender === 'boy') {
          const current = this.form.get('educationLevel')?.value;
          if ((!current || (Array.isArray(current) && current.length === 0))) {
            if (this.educationLevelBoyslist.length > 0) {
              this.form.controls['educationLevel'].patchValue([this.educationLevelBoyslist[0]]);
              this.loadTeamsByCoach(this.coach_id, this.educationLevelBoyslist[0]._id);
            } else if (this.educationLevelGirllist.length > 0) {
              this.form.controls['educationLevel'].patchValue([this.educationLevelGirllist[0]]);
              this.loadTeamsByCoach(this.coach_id, this.educationLevelGirllist[0]?._id);
            }
          }
        } else {
          // No gender specified: prefer girls list if available, otherwise boys
          const current = this.form.get('educationLevel')?.value;
          if ((!current || (Array.isArray(current) && current.length === 0))) {
            if (this.educationLevelGirllist.length > 0) {
              this.form.controls['educationLevel'].patchValue([this.educationLevelGirllist[0]]);
              this.loadTeamsByCoach(this.coach_id, this.educationLevelGirllist[0]._id);
            } else if (this.educationLevelBoyslist.length > 0) {
              this.form.controls['educationLevel'].patchValue([this.educationLevelBoyslist[0]]);
              this.loadTeamsByCoach(this.coach_id, this.educationLevelBoyslist[0]._id);
            }
          }
        }
      }

      // Mark education levels loaded and process any pending loadTeams call
      this.educationLevelsLoaded = true;
      // If shared filters provided education ids before lists loaded, apply them now
      if (this.pendingSharedEduIdFemale) {
        const eduId = this.pendingSharedEduIdFemale;
        this.pendingSharedEduIdFemale = null;
        let matched: any = null;
        if (this.educationLevelGirllist && this.educationLevelGirllist.length) {
          matched = this.educationLevelGirllist.find((e: any) => (e._id || e) === eduId);
        }
        if (!matched && this.educationLevelBoyslist && this.educationLevelBoyslist.length) {
          matched = this.educationLevelBoyslist.find((e: any) => (e._id || e) === eduId);
        }
        if (matched) {
          // ensure component picks up the value after change detection
          setTimeout(() => {
            try { this.form.patchValue({ educationLevel: [matched] }, { emitEvent: false }); } catch (e) { }
          }, 0);
          // Clear male control when applying female education from pending shared filters
          try { this.form.patchValue({ educationLevelMale: '' }, { emitEvent: false }); } catch (e) { }
        }
      }
      if (this.pendingSharedEduIdMale) {
        const eduIdMale = this.pendingSharedEduIdMale;
        this.pendingSharedEduIdMale = null;
        let matchedMale: any = null;
        if (this.educationLevelGirllist && this.educationLevelGirllist.length) {
          matchedMale = this.educationLevelGirllist.find((e: any) => (e._id || e) === eduIdMale);
        }
        if (!matchedMale && this.educationLevelBoyslist && this.educationLevelBoyslist.length) {
          matchedMale = this.educationLevelBoyslist.find((e: any) => (e._id || e) === eduIdMale);
        }
        if (matchedMale) {
          // ensure component picks up the value after change detection
          setTimeout(() => {
            try { this.form.patchValue({ educationLevelMale: [matchedMale] }, { emitEvent: false }); } catch (e) { }
          }, 0);
          // Clear female control when applying male education from pending shared filters
          try { this.form.patchValue({ educationLevel: '' }, { emitEvent: false }); } catch (e) { }
        }
      }
      // Legacy single pending id
      if (this.pendingSharedEduId) {
        const eduId = this.pendingSharedEduId;
        this.pendingSharedEduId = null;
        let matched: any = null;
        if (this.educationLevelGirllist && this.educationLevelGirllist.length) {
          matched = this.educationLevelGirllist.find((e: any) => (e._id || e) === eduId);
        }
        if (!matched && this.educationLevelBoyslist && this.educationLevelBoyslist.length) {
          matched = this.educationLevelBoyslist.find((e: any) => (e._id || e) === eduId);
        }
        if (matched) {
          // ensure component picks up the value after change detection
          setTimeout(() => {
            try { this.form.patchValue({ educationLevel: [matched], educationLevelMale: [matched] }, { emitEvent: false }); } catch (e) { }
          }, 0);
        }
      }
      if (this.pendingLoadTeamsCall) {
        const p = this.pendingLoadTeamsCall;
        this.pendingLoadTeamsCall = null;
        this.loadTeamsByCoach(p.coachId, p.edulevel_id);
      }

      // If caller requested activities be executed after dropdown load, do it now
      if (this.callActivitiesAfterDropdown) {
        this.callActivitiesAfterDropdown = false;
        this.getSchoolLeagueActivities();
      }
      // If coaches load was deferred, do it now
      if (this.callCoachesAfterDropdown) {
        this.callCoachesAfterDropdown = false;
        this.loadCoachesByDefault();
      }
      if (onLoaded) {
        try {
          onLoaded();
        } catch (e) {
          /* ignore */
        }
      }
    }, (error) => {
      this.educationLevelBoyslist = [];
      this.educationLevelGirllist = [];
    })
  }

  openViewMapLocation(template: any, data?: any) {
    if (data) {
      this.groupArrangementData = data;
    } else if (!data) {
      this.groupArrangementData = '';
    }
    this.api.showModal(template, 'xl playerteam_pop  dialog-centered', true);
  }

  /**
   * Load schools by default with isSchool=true
   */
  loadSchoolsByDefault(): void {
    if (this.api.constants.hideFields && this.api.constants.hideFields['office'] == false) {
      this.schoolPageNo = 0;
      this.schoolIsLastPage = false;
      this.schoolIsLoading = false;
      this.loadSchoolList();
    }
  }

  /**
   * Get education admin IDs for school filtering
   * If sportType is football, use subEduAdminId from auth-user
   * If sportType is not football, use eduAdminId from auth-user
   */
  private getEducationAdminIds(): { eduAdminId?: string, subEduAdminId?: string } {
    const result: any = {};
    const sportType = this.sportsTypeByStorage || 'football';

    if (this.isEliteFootballOmittingSubEduAdmin()) {
      return result;
    }

    // Check if sub education admin is selected in form
    const subEduAdminIdValue = this.form.get('subEduAdminId')?.value;
    if (subEduAdminIdValue) {
      if (typeof subEduAdminIdValue === 'string') {
        result.subEduAdminId = subEduAdminIdValue;
      } else if (typeof subEduAdminIdValue === 'object' && subEduAdminIdValue._id) {
        result.subEduAdminId = subEduAdminIdValue._id;
      }
      return result; // If form has value, use it regardless of sportType
    }

    // If no form selection, get from auth-user based on sportType
    try {
      const authUserStr = localStorage.getItem('auth-user');
      if (authUserStr) {
        const authUser = JSON.parse(authUserStr);

        if (sportType === 'football') {
          // For football, use subEduAdminId from auth-user
          const subEduAdminId = authUser?.subEducationAdminId?._id;
          if (subEduAdminId) {
            result.subEduAdminId = subEduAdminId;
          }
        } else {
          // For non-football, use eduAdminId from auth-user
          const eduAdminId = authUser?.educationAdminId?._id;
          if (eduAdminId) {
            result.eduAdminId = eduAdminId;
          }
        }
      }
    } catch (error) {
      console.error('Error getting education admin IDs from localStorage:', error);
    }

    return result;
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
    obj.search = searchTerm;
    obj.pageNo = this.schoolPageNo;
    obj.isSchool = true;
    obj.pageSize = 20;
    obj.sportType = this.sportsTypeByStorage || 'football';

    // Include gender (prefer auth-user) and role
    try {
      const authUserStr = localStorage.getItem('auth-user');
      const authUser = authUserStr ? JSON.parse(authUserStr) : null;
      const genderFromAuth = authUser?.gender || this.userData?.gender;
      if (genderFromAuth) {
        if (genderFromAuth === 'boy') obj.gender = 'boys';
        else if (genderFromAuth === 'girl') obj.gender = 'girls';
        else obj.gender = genderFromAuth;
      }
      if (authUser?.role) obj.role = authUser.role;
    } catch (err) {
      // fallback to userData
      const genderFallback = this.userData?.gender;
      if (genderFallback) {
        obj.gender = genderFallback === 'boy' ? 'boys' : genderFallback === 'girl' ? 'girls' : genderFallback;
      }
      if (this.userData?.role) obj.role = this.userData.role;
    }

    // Resolve education level once
    const resolvedEdu = this.resolveEducationLevelForCoachSearch();
    if (resolvedEdu) obj.educationLevel = resolvedEdu;

    // Get gender from userData and convert to plural form
    const gender = this.userData?.gender;
    if (gender) {
      // Convert "boy" to "boys" and "girl" to "girls"
      if (gender === 'boy') {
        obj.gender = 'boys';
      } else if (gender === 'girl') {
        obj.gender = 'girls';
      } else {
        obj.gender = gender;
      }
    }
    if (this.usesEliteActivitiesGenderFromFilter()) {
      const gr = this.form.get('activitiesEliteGender')?.value;
      if (gr === 'boy') obj.gender = 'boys';
      else if (gr === 'girl') obj.gender = 'girls';
    }

    // Add role parameter
    if (this.userData?.role) {
      obj.role = this.userData.role;
    }

    // Add isMyActivity parameter
    obj.isMyActivity = true;

    // Get education admin IDs
    const adminIds = this.getEducationAdminIds();
    if (adminIds.subEduAdminId && this.sportsTypeByStorage === 'football') {
      obj.subEduAdminId = adminIds.subEduAdminId;
    } else if (adminIds.eduAdminId) {
      obj.eduAdminId = adminIds.eduAdminId;
    }

    // Resolve and include education level by default (uses same resolver as coach/team searches)
    const resolvedEduForSchool = this.resolveEducationLevelForCoachSearch();
    if (resolvedEduForSchool) {
      obj.educationLevel = resolvedEduForSchool;
    }

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
    }
    const subLeague = this.getSubLeagueTypeForApi();
    if (subLeague) obj.subLeagueType = subLeague;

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
    const obj: any = {};
    if (this.schoolIsLoading || this.schoolIsLastPage) {
      this.schoolIsLoading = true;
    }

    // Include search term if available
    if (this.schoolIdSearch.value && this.schoolIdSearch.value.trim()) {
      obj.search = this.schoolIdSearch.value;
    }
    obj.pageNo = this.schoolPageNo;
    obj.isSchool = true;
    obj.pageSize = 20;
    obj.sportType = this.sportsTypeByStorage || 'football';
    // Gender: ELITE commissioner or scouter uses filter; else profile gender
    const genderRaw = this.usesEliteActivitiesGenderFromFilter()
      ? this.form.get('activitiesEliteGender')?.value
      : this.userData?.gender;
    if (genderRaw) {
      if (genderRaw === 'boy') {
        obj.gender = 'boys';
      } else if (genderRaw === 'girl') {
        obj.gender = 'girls';
      } else {
        obj.gender = genderRaw;
      }
    }

    // Add role parameter
    if (this.userData?.role) {
      obj.role = this.userData.role;
    }

    // Add isMyActivity parameter
    obj.isMyActivity = true;

    // Get education admin IDs
    const adminIds = this.getEducationAdminIds();
    if (adminIds.subEduAdminId && this.sportsTypeByStorage === 'football') {
      obj.subEduAdminId = adminIds.subEduAdminId;
    } else if (adminIds.eduAdminId) {
      obj.eduAdminId = adminIds.eduAdminId;
    }
    if (this.selectedTab == 'REGIONAL') {
      delete obj.subEduAdminId;
      obj.leagueType = this.selectedTab;
    }

    // Include resolved educationLevel by default so initial load sends it
    try {
      const resolvedEdu = this.resolveEducationLevelForCoachSearch();
      if (resolvedEdu) {
        obj.educationLevel = resolvedEdu;
      }
    } catch (err) {
      // ignore
    }

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
    }
    const subLeaguePaginated = this.getSubLeagueTypeForApi();
    if (subLeaguePaginated) obj.subLeagueType = subLeaguePaginated;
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
  onSelectOpened(opened: boolean, type?: string): void {
    if (opened) {
      let select: MatSelect | undefined;
      if (type === 'coach') {
        select = this.coachSelect;
      } else {
        select = this.schoolSelect;
      }

      if (select) {
        const panel = select.panel?.nativeElement;
        if (panel) {
          panel.addEventListener('scroll', (event: any) => this.onScrollHandler(event, type));
        }
      }
    }
  }

  /**
   * Scroll detection for school and coach
   */
  onScrollHandler(event: any, type?: string): void {
    const scrollTop = event.target.scrollTop;
    const scrollHeight = event.target.scrollHeight;
    const clientHeight = event.target.clientHeight;

    if (type === 'coach') {
      if (scrollTop + clientHeight >= scrollHeight - 10 && !this.coachIsLoading && !this.coachIsLastPage) {
        this.coachPageNo++;
        this.loadCoachList();
      }
    } else {
      if (scrollTop + clientHeight >= scrollHeight - 10 && !this.schoolIsLoading && !this.schoolIsLastPage) {
        this.schoolPageNo++;
        this.loadSchoolList();
      }
    }
  }

  /**
   * Get additional parameters from localStorage for searchTeamAndUsers API
   */
  private getCoachApiParams(): any {
    const params: any = {};

    // Prefer the activity filter object saved by the activities flow (most authoritative)
    try {
      const savedAct = this.storageService.getItem('activityFilterObj');
      if (savedAct) {
        const parsedAct = JSON.parse(savedAct);
        if (parsedAct?.educationLevel) {
          params.educationLevel = parsedAct.educationLevel;
        }
        if (parsedAct?.subEducationAdminId) {
          params.subEduAdminId = parsedAct.subEducationAdminId;
        }
      }
    } catch (err) {
      // ignore parse errors
    }

    // Next prefer shared filters (Home) if activityFilterObj did not provide educationLevel
    if ((!params.educationLevel || params.educationLevel === '') && this.filtersFromHome && this.sharedFiltersCache) {
      if (this.sharedFiltersCache.subEduAdminId) {
        params.subEduAdminId = this.sharedFiltersCache.subEduAdminId;
      }
      if (this.userData?.role === 'team_manager') {
        const parts: string[] = [];
        if (this.sharedFiltersCache.educationLevel) parts.push(this.sharedFiltersCache.educationLevel);
        if (this.sharedFiltersCache.educationLevelMale) parts.push(this.sharedFiltersCache.educationLevelMale);
        if (parts.length) params.educationLevel = parts.join(',');
      } else if (this.sharedFiltersCache.educationLevel) {
        params.educationLevel = this.sharedFiltersCache.educationLevel;
      }
    }

    // Finally fall back to auth-user values if still missing
    try {
      const authUserStr = localStorage.getItem('auth-user');
      if (authUserStr) {
        const authUser = JSON.parse(authUserStr);

        // Get eduAdminId if available
        if (authUser?.educationAdminId?._id) {
          params.eduAdminId = authUser.educationAdminId._id;
        } else if (authUser?.educationAdminId && typeof authUser.educationAdminId === 'string') {
          params.eduAdminId = authUser.educationAdminId;
        }

        // Get subEduAdminId if available (don't override if already set)
        if ((!params.subEduAdminId || params.subEduAdminId === '') && authUser?.subEducationAdminId?._id) {
          params.subEduAdminId = authUser.subEducationAdminId._id;
        } else if ((!params.subEduAdminId || params.subEduAdminId === '') && authUser?.subEducationAdminId && typeof authUser.subEducationAdminId === 'string') {
          params.subEduAdminId = authUser.subEducationAdminId;
        }

        // Prefer ELITE commissioner or scouter filter gender, then userData, then auth-user
        const gender =
          this.usesEliteActivitiesGenderFromFilter()
            ? (this.form.get('activitiesEliteGender')?.value || this.userData?.gender || authUser?.gender)
            : (this.userData?.gender || authUser?.gender);
        if (gender) {
          params.gender = gender;
        }

        // If we still don't have an educationLevel, try userData or authUser educationLevel
        if ((!params.educationLevel || params.educationLevel === '')) {
          const userEdu = this.userData?.educationLevel;
          if (userEdu && (Array.isArray(userEdu) ? userEdu.length > 0 : !!userEdu)) {
            if (Array.isArray(userEdu)) {
              const educationLevelIds = userEdu.map((level: any) => (typeof level === 'string' ? level : level?._id)).filter((id: any) => !!id);
              if (educationLevelIds.length > 0) params.educationLevel = educationLevelIds.join(',');
            } else if (typeof userEdu === 'string') {
              params.educationLevel = userEdu;
            }
          } else if (authUser?.educationLevel) {
            if (Array.isArray(authUser.educationLevel) && authUser.educationLevel.length > 0) {
              const educationLevelIds = authUser.educationLevel.map((level: any) => {
                if (typeof level === 'string') return level;
                if (level?._id) return level._id;
                return null;
              }).filter((id: any) => id !== null);
              if (educationLevelIds.length > 0) {
                params.educationLevel = educationLevelIds.join(',');
              }
            } else if (typeof authUser.educationLevel === 'string') {
              params.educationLevel = authUser.educationLevel;
            }
          }
        }
      }
    } catch (error) {
      console.error('Error getting coach API params from localStorage:', error);
    }

    // If education levels dropdowns haven't loaded yet and user has a gender,
    // avoid sending educationLevel here — it can be incorrect (from stale auth-user).
    if (!this.educationLevelsLoaded && (this.userData?.gender === 'girl' || this.userData?.gender === 'boy')) {
      if (params.educationLevel) {
        delete params.educationLevel;
      }
    }

    // If filters originated from Home page, prefer those values for edu/sub-edu
    if (this.filtersFromHome && this.sharedFiltersCache) {
      if (this.sharedFiltersCache.subEduAdminId) {
        params.subEduAdminId = this.sharedFiltersCache.subEduAdminId;
      }
      if (this.sharedFiltersCache.educationLevel) {
        params.educationLevel = this.sharedFiltersCache.educationLevel;
      }
    }

    if (this.isEliteFootballOmittingSubEduAdmin()) {
      delete params.subEduAdminId;
    }

    return params;
  }

  /**
   * Resolve a single educationLevel id to use for coach/team search APIs.
   * Uses the same priority as activity filtering: form selection -> gender-default lists -> stored value.
   */
  private resolveEducationLevelForCoachSearch(): string | null {
    try {
      // If filters came from Home, prefer that educationLevel id
      if (this.filtersFromHome && this.sharedFiltersCache?.educationLevel) {
        return this.sharedFiltersCache.educationLevel;
      }
      // If team_manager, check both female and male controls
      if (this.userData?.role === 'team_manager') {
        const femaleSel = this.form.get('educationLevel')?.value;
        const maleSel = this.form.get('educationLevelMale')?.value;
        const fId = this.extractEducationId(femaleSel);
        if (fId) return fId;
        const mId = this.extractEducationId(maleSel);
        if (mId) return mId;
      }

      // General single-select educationLevel control
      const selected = this.form.get('educationLevel')?.value;
      const selId = this.extractEducationId(selected);
      if (selId) return selId;

      // If dropdown lists are loaded, prefer gender-specific default first item
      if (this.educationLevelsLoaded) {
        const eg = this.effectiveEducationFilterGender();
        if (eg === 'girl' && this.educationLevelGirllist && this.educationLevelGirllist.length > 0) return this.educationLevelGirllist[0]._id || this.educationLevelGirllist[0];
        if (eg === 'boy' && this.educationLevelBoyslist && this.educationLevelBoyslist.length > 0) return this.educationLevelBoyslist[0]._id || this.educationLevelBoyslist[0];
        if (this.educationLevelGirllist && this.educationLevelGirllist.length > 0) return this.educationLevelGirllist[0]._id || this.educationLevelGirllist[0];
        if (this.educationLevelBoyslist && this.educationLevelBoyslist.length > 0) return this.educationLevelBoyslist[0]._id || this.educationLevelBoyslist[0];
      }

      // Fallback to stored user educationLevel
      if (this.educationLevel_Storage) return this.educationLevel_Storage;
    } catch (err) {
      console.error('Error resolving education level for coach search:', err);
    }
    return null;
  }

  /**
   * Return the educationLevel id selected in the form controls (female/male) if any.
   */
  private getSelectedEducationControlId(): string | null {
    try {
      if (this.userData?.role === 'team_manager') {
        const femaleSel = this.form.get('educationLevel')?.value;
        const maleSel = this.form.get('educationLevelMale')?.value;
        const fId = this.extractEducationId(femaleSel);
        if (fId) return fId;
        const mId = this.extractEducationId(maleSel);
        if (mId) return mId;
      }
      const selected = this.form.get('educationLevel')?.value;
      const selId = this.extractEducationId(selected);
      if (selId) return selId;
    } catch (err) {
      // ignore
    }
    return null;
  }

  /**
   * Extract a single education id from various control value shapes:
   * - Array of objects [{_id,...}]
   * - Single object {_id: ...}
   * - String id
   */
  private extractEducationId(value: any): string | null {
    try {
      if (!value && value !== 0) return null;
      if (Array.isArray(value) && value.length > 0) {
        const v = value[0];
        if (v && typeof v === 'object' && (v._id || v.id)) return String(v._id || v.id);
        return String(v);
      }
      if (typeof value === 'object' && value !== null) {
        if (value._id || value.id) return String(value._id || value.id);
        return null;
      }
      if (typeof value === 'string' || typeof value === 'number') return String(value);
    } catch (err) {
      // ignore
    }
    return null;
  }

  /**
   * Load coaches by default with pagination
   */
  loadCoachesByDefault(): void {
    this.coachPageNo = 0;
    this.coachIsLastPage = false;
    this.coachIsLoading = false;
    this.loadCoachList();
  }

  /**
   * Search coaches with API call
   */
  searchCoaches(searchTerm: string): void {
    this.coachIsLoading = true;
    this.coachArray = []; // Clear existing results
    this.coachPageNo = 0;
    this.coachIsLastPage = false;

    const obj: any = {};
    obj.type = 'user';
    obj.search = searchTerm;
    obj.pageNo = 1; // API uses 1-based page numbers
    obj.sportType = this.sportsTypeByStorage;
    obj.leagueType = this.selectedTab;

    // Add additional parameters from localStorage
    const additionalParams = this.getCoachApiParams();
    Object.assign(obj, additionalParams);

    // Ensure educationLevel used by coach search matches activity logic.
    // Prefer the educationLevel saved in activityFilterObj (used by getSchoolV1Activities),
    // then resolver, then additionalParams.
    try {
      const saved = this.storageService.getItem('activityFilterObj');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.educationLevel) {
          // Use the exact educationLevel value saved by the activities payload
          obj.educationLevel = parsed.educationLevel;
        }
      }
    } catch (err) {
      // ignore
    }
    // If user has an explicit selection in the form, prefer that id (it may be inside additionalParams list)
    const selectedEduId = this.getSelectedEducationControlId();
    if (selectedEduId) {
      obj.educationLevel = selectedEduId;
    } else if (!obj.educationLevel) {
      const resolvedEduCoach = this.resolveEducationLevelForCoachSearch();
      if (resolvedEduCoach) {
        obj.educationLevel = resolvedEduCoach;
      } else if (additionalParams?.educationLevel) {
        obj.educationLevel = additionalParams.educationLevel;
      }
    }

    // Add schoolId if school is selected (must be included in dedupe key)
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

    // Deduplicate identical coach search requests
    const subLeagueKey = this.getSubLeagueTypeForApi() || '';
    const coachKey = `user_${obj.pageNo}_${obj.search || ''}_${obj.sportType || ''}_${obj.schoolId || ''}_${obj.eduAdminId || ''}_${obj.subEduAdminId || ''}_${obj.gender || ''}_${obj.educationLevel || ''}_${obj.leagueType || ''}_${subLeagueKey}`;
    if (this.lastCoachCallKey === coachKey) {
      this.coachIsLoading = false;
      return;
    }
    this.lastCoachCallKey = coachKey;

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportsTypeByStorage || 'football';
    }
    const subLeagueCoach = this.getSubLeagueTypeForApi();
    if (subLeagueCoach) obj.subLeagueType = subLeagueCoach;

    this.api.getData(this.api.apiUrl.searchTeamAndUsers, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data?.result || res?.data?.data || [];
        this.coachTotalCount = res?.data?.totalCount || 0;

        // Update coachArrayAll with new coaches from search results
        newData.forEach(coach => {
          const existsInAll = this.coachArrayAll.some(existing => existing._id === coach._id);
          if (!existsInAll) {
            this.coachArrayAll.push(coach);
          }
        });

        this.coachArray = newData; // Replace with search results

        // Always include the selected coach if it exists and is not already in the array
        const selectedCoachId = this.form.get('coachId')?.value;
        if (selectedCoachId) {
          const selectedCoachExists = this.coachArray.some(coach => {
            const coachId = coach._id || coach;
            return coachId === (selectedCoachId._id || selectedCoachId);
          });
          if (!selectedCoachExists) {
            // Find the selected coach from coachArrayAll and add it to coachArray
            const selectedCoach = this.coachArrayAll.find(coach => {
              const coachId = coach._id || coach;
              return coachId === (selectedCoachId._id || selectedCoachId);
            });
            if (selectedCoach) {
              this.coachArray = [selectedCoach, ...this.coachArray];
            }
          }
        }

        this.coachIsLoading = false;
        // allow same request again after short interval
        setTimeout(() => { if (this.lastCoachCallKey === coachKey) this.lastCoachCallKey = null; }, 1000);

        // Stop loading when all data fetched
        if (this.coachArray.length >= this.coachTotalCount) {
          this.coachIsLastPage = true;
        }
      },
      error: () => {
        this.coachIsLoading = false;
        if (this.lastCoachCallKey === coachKey) this.lastCoachCallKey = null;
      }
    });
  }

  /**
   * Load coach list for infinite scroll
   */
  loadCoachList(): void {
    // if (this.coachIsLoading || this.coachIsLastPage) return;
    this.coachIsLoading = true;
    const obj: any = {};
    obj.type = 'user';

    // Include search term if available
    if (this.coachIdSearch.value && this.coachIdSearch.value.trim()) {
      obj.search = this.coachIdSearch.value;
    }
    // API uses 1-based page numbers, so add 1 to 0-based coachPageNo
    obj.pageNo = this.coachPageNo + 1;
    obj.sportType = this.sportsTypeByStorage;
    obj.leagueType = this.selectedTab;

    // Add additional parameters from localStorage
    const additionalParams = this.getCoachApiParams();

    // Keep educationLevel from additionalParams as-is (may be comma-separated)

    Object.assign(obj, additionalParams);

    // Ensure educationLevel used by coach list matches activity logic.
    // Prefer activityFilterObj -> resolver -> additionalParams
    try {
      const saved = this.storageService.getItem('activityFilterObj');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.educationLevel) {
          // Use the exact educationLevel value saved by the activities payload
          obj.educationLevel = parsed.educationLevel;
        }
      }
    } catch (err) {
      // ignore
    }
    // Prefer the currently selected education control id if present
    const selectedEduId2 = this.getSelectedEducationControlId();
    if (selectedEduId2) {
      obj.educationLevel = selectedEduId2;
    } else if (!obj.educationLevel) {
      const resolvedEdu2 = this.resolveEducationLevelForCoachSearch();
      if (resolvedEdu2) {
        obj.educationLevel = resolvedEdu2;
      } else if (additionalParams?.educationLevel) {
        obj.educationLevel = additionalParams.educationLevel;
      }
    }

    // Add schoolId if school is selected (must be included in dedupe key)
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
    // Deduplicate identical coach list requests
    const subLeagueKeyPaginated = this.getSubLeagueTypeForApi() || '';
    const coachKey = `user_${obj.pageNo}_${obj.search || ''}_${obj.sportType || ''}_${obj.schoolId || ''}_${obj.eduAdminId || ''}_${obj.subEduAdminId || ''}_${obj.gender || ''}_${obj.educationLevel || ''}_${obj.leagueType || ''}_${subLeagueKeyPaginated}`;
    if (this.lastCoachCallKey === coachKey) {
      this.coachIsLoading = false;
      return;
    }
    this.lastCoachCallKey = coachKey;

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportsTypeByStorage || 'football';
    }
    if (this.sportsTypeByStorage != 'football' || this.selectedTab == 'REGIONAL' || this.isEliteFootballOmittingSubEduAdmin()) {
      delete obj.subEduAdminId;
    }
    const subLeagueCoachPaginated = this.getSubLeagueTypeForApi();
    if (subLeagueCoachPaginated) obj.subLeagueType = subLeagueCoachPaginated;

    this.api.getData(this.api.apiUrl.searchTeamAndUsers, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data?.result || res?.data?.data || [];
        this.coachTotalCount = res?.data?.totalCount || 0;

        this.coachArray = [...this.coachArray, ...newData];
        this.coachArrayAll = [...this.coachArrayAll, ...newData];
        this.coachIsLoading = false;

        // Stop loading when all data fetched
        if (this.coachArray.length >= this.coachTotalCount) {
          this.coachIsLastPage = true;
        }
      },
      error: () => {
        this.coachIsLoading = false;
        // clear dedupe key on error
        this.lastCoachCallKey = null;
      }
    });
  }

  /**
   * Load sub education admin by default
   */
  loadSubEduAdminByDefault(): void {
    if (!this.showSubEducationAdminField()) {
      return;
    }
    try {
      const authUserStr = localStorage.getItem('auth-user');
      if (authUserStr) {
        const authUser = JSON.parse(authUserStr);
        const eduAdminId = authUser?.educationAdminId?._id;

        if (eduAdminId) {
          this.loadSubEduAdminList(eduAdminId);
        }
      }
    } catch (error) {
    }
  }

  /**
   * Load sub education admin list from API
   */
  loadSubEduAdminList(eduAdminId: string): void {
    if (this.subEduAdminIsLoading || !eduAdminId) return;
    this.subEduAdminIsLoading = true;

    const obj: any = {};
    obj.eduAdminId = eduAdminId;

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportsTypeByStorage || 'football';
    }
    const subLeagueSubEdu = this.getSubLeagueTypeForApi();
    if (subLeagueSubEdu) obj.subLeagueType = subLeagueSubEdu;

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data || [];
        this.subEduAdminArray = newData;
        this.subEduAdminArrayAll = newData;
        this.subEduAdminIsLoading = false;

        // If role is sela_reg_co and sportType is football, select first option by default (not ELITE tab)
        if (
          this.userData?.role === 'sela_reg_co' &&
          this.sportsTypeByStorage === 'football' &&
          !this.isEliteFootballOmittingSubEduAdmin() &&
          newData.length > 0
        ) {
          const firstOption = newData[0];
          if (firstOption && firstOption._id) {
            // Only set if not already set
            if (!this.form.get('subEduAdminId')?.value) {
              this.form.get('subEduAdminId')?.patchValue(firstOption._id);
              // Trigger activities API call with the selected subEducationAdminId
              // This is the first call for sela_reg_co with football, so no need for setTimeout
              this.getSchoolLeagueActivities();
            }
          }
        }

        // Apply search filter if there's a search term
        if (this.subEduAdminIdSearch.value && this.subEduAdminIdSearch.value.trim()) {
          const search = this.subEduAdminIdSearch.value.toLowerCase();
          this.subEduAdminArray = this.subEduAdminArrayAll.filter(subEdu => {
            const nameEn = subEdu.en ? subEdu.en.toLowerCase() : '';
            const nameAr = subEdu.ar ? subEdu.ar.toLowerCase() : '';
            return nameEn.indexOf(search) > -1 || nameAr.indexOf(search) > -1;
          });
        }
      },
      error: (err) => {
        this.subEduAdminIsLoading = false;
      }
    });
  }

  /**
   * Load fields by default with isField=true and gender
   */
  loadFieldsByDefault(): void {
    try {
      const authUserStr = localStorage.getItem('auth-user');
      if (authUserStr) {
        const authUser = JSON.parse(authUserStr);
        const eduAdminId = authUser?.educationAdminId?._id;
        const genderRaw = this.usesEliteActivitiesGenderFromFilter()
          ? this.form.get('activitiesEliteGender')?.value
          : (this.userData?.gender || authUser?.gender);

        if (eduAdminId && genderRaw) {
          this.loadFieldsList(eduAdminId, genderRaw);
        }
      }
    } catch (error) {
    }
  }

  /**
   * Load fields list from API
   */
  loadFieldsList(eduAdminId: string, gender: string): void {
    if (!eduAdminId || !gender) return;
    this.fieldIsLoading = true;

    // Convert "boy" to "boys" and "girl" to "girls"
    let genderParam = gender;
    if (gender === 'boy') {
      genderParam = 'boys';
    } else if (gender === 'girl') {
      genderParam = 'girls';
    }

    const obj: any = {};
    obj.isField = true;
    obj.eduAdminId = eduAdminId;
    obj.gender = genderParam;
    obj.sportType = this.sportsTypeByStorage;
    obj.leagueType = this.selectedTab;

    const eduForFields = this.getSelectedEducationControlId() || this.resolveEducationLevelForCoachSearch();
    if (eduForFields) {
      obj.educationLevel = eduForFields;
    }

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportsTypeByStorage || 'football';
    }
    const subLeagueFields = this.getSubLeagueTypeForFieldsApi();
    if (subLeagueFields) obj.subLeagueType = subLeagueFields;

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
      next: (res: any) => {
        const newData = res?.data || [];
        this.fieldsArray = newData;
        this.fieldsArrayAll = newData;
        this.fieldIsLoading = false;

        // Apply search filter if there's a search term
        if (this.fieldIdSearch.value && this.fieldIdSearch.value.trim()) {
          const search = this.fieldIdSearch.value.toLowerCase();
          this.fieldsArray = this.fieldsArrayAll.filter(field => {
            const nameEn = field.en ? field.en.toLowerCase() : '';
            const nameAr = field.ar ? field.ar.toLowerCase() : '';
            return nameEn.indexOf(search) > -1 || nameAr.indexOf(search) > -1;
          });
        }
      },
      error: (err) => {
        this.fieldIsLoading = false;
      }
    });
  }

  onEducationLevelChange(event: any) {
    // Determine which education control triggered the change and clear the opposite one.
    const femaleControl = 'educationLevel';
    const maleControl = 'educationLevelMale';

    const femaleVal: any = this.form.get(femaleControl)?.value;
    const maleVal: any = this.form.get(maleControl)?.value;

    let sourceControl: string | null = null;

    // Try to infer source from the event item (if available)
    try {
      if (event) {
        const eventId = (event && (event._id || event)) || null;
        if (eventId) {
          if (Array.isArray(femaleVal) && femaleVal.some((v: any) => (v && (v._id || v)) === eventId)) {
            sourceControl = femaleControl;
          }
          if (!sourceControl && Array.isArray(maleVal) && maleVal.some((v: any) => (v && (v._id || v)) === eventId)) {
            sourceControl = maleControl;
          }
        }
      }
    } catch (err) {
      // ignore
    }

    // Fallback: prefer the control that currently has a non-empty value
    if (!sourceControl) {
      const femaleHas = Array.isArray(femaleVal) ? femaleVal.length > 0 : !!femaleVal;
      const maleHas = Array.isArray(maleVal) ? maleVal.length > 0 : !!maleVal;
      if (femaleHas && !maleHas) sourceControl = femaleControl;
      else if (maleHas && !femaleHas) sourceControl = maleControl;
      else if (femaleHas) sourceControl = femaleControl; // arbitrary prefer female when both filled
    }

    // Clear the opposite control so only one education filter is active
    if (sourceControl === femaleControl) {
      if (this.form.get(maleControl)?.value) {
        this.form.controls[maleControl]?.patchValue('');
      }
    } else if (sourceControl === maleControl) {
      if (this.form.get(femaleControl)?.value) {
        this.form.controls[femaleControl]?.patchValue('');
      }
    }

    // Extract selected education level id (if any)
    let selectedValues: any = sourceControl ? this.form.get(sourceControl)?.value : null;
    let educationLevelId: any = null;
    if (Array.isArray(selectedValues) && selectedValues.length > 0) {
      educationLevelId = selectedValues[0]._id || selectedValues[0];
    } else if (typeof selectedValues === 'string' && selectedValues) {
      educationLevelId = selectedValues;
    }

    // Reset school filter and paging when education level changes, then reload the schools
    this.form.controls['schoolId']?.patchValue('');
    this.schoolPageNo = 0;
    this.schoolIsLastPage = false;
    this.schoolTotalCount = 0;
    this.schoolIdSearch.setValue('');
    this.loadSchoolsByDefault();

    // Refresh field list: educationAdmin `isField` expects leagueType, subLeagueType, and current educationLevel
    try {
      this.form.controls['fieldId']?.patchValue('', { emitEvent: false });
      this.fieldIsLoading = false;
      this.loadFieldsByDefault();
    } catch {
      /* ignore */
    }

    // If coach dropdown is hidden and auth-user is team_manager, load teams for that coach with new edu level
    const isCoachDropdownHidden = !(this.api.constants.hideFields &&
      this.api.constants.hideFields['office'] == false &&
      this.userData?.role != 'team_manager');

    if (isCoachDropdownHidden) {
      try {
        const authUserStr = localStorage.getItem('auth-user');
        if (authUserStr) {
          const authUser = JSON.parse(authUserStr);
          if (authUser?.role === 'team_manager' && authUser?._id) {
            const coachId = authUser._id;
            this.loadTeamsByCoach(coachId, educationLevelId);
          }
        }
      } catch (error) {
        // ignore
      }
    }
  }


  /**
   * Load teams by coach ID
   */
  loadTeamsByCoach(coachId: string, edulevel_id?: any): void {
    // get additional params early so we can decide whether to defer
    const additionalParams = this.getCoachApiParams();
    // If education levels not yet loaded and we don't have an explicit edulevel,
    // and the user has a gender (boy/girl), defer the call so defaults come from dropdowns.
    const deferG = this.effectiveEducationFilterGender();
    if (!this.educationLevelsLoaded && !edulevel_id && (deferG === 'girl' || deferG === 'boy')) {
      this.pendingLoadTeamsCall = { coachId, edulevel_id };
      return;
    }

    if (!coachId) return;

    const obj: any = {};
    obj.type = 'teamByCoach';
    obj.coach_id = coachId;
    obj.sportType = this.sportsTypeByStorage;
    obj.leagueType = this.selectedTab;

    // Determine education level to use.
    // Priority: explicit param -> activityFilterObj (getSchoolV1Activities) -> additionalParams -> resolver -> gender-based -> storage
    let eduLevelToUse: any = '';
    if (edulevel_id) {
      eduLevelToUse = edulevel_id;
    } else {
      // Prefer the user's explicit selection from the form (female/male education control) if available
      const selectedFromForm = this.getSelectedEducationControlId();
      if (selectedFromForm) {
        eduLevelToUse = selectedFromForm;
      } else {
        // Prefer the educationLevel used by getSchoolV1Activities (saved activityFilterObj) if available
        try {
          const saved = this.storageService.getItem('activityFilterObj');
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && parsed.educationLevel) {
              // Use the exact educationLevel value saved by the activities payload
              eduLevelToUse = parsed.educationLevel;
            }
          }
        } catch (err) {
          // ignore
        }
        // fallback to additional params if still empty
        if (!eduLevelToUse && additionalParams?.educationLevel) {
          eduLevelToUse = additionalParams.educationLevel;
        }
      }
    }
    // If still not set, try resolver (form selection -> gender lists -> storage)
    if (!eduLevelToUse) {
      const resolved = this.resolveEducationLevelForCoachSearch();
      if (resolved) {
        eduLevelToUse = resolved;
      }
    }

    // Fallback to gender-based first item if still not set
    if (!eduLevelToUse) {
      const eg = this.effectiveEducationFilterGender();
      if (eg === 'girl' && this.educationLevelGirllist && this.educationLevelGirllist.length > 0) {
        eduLevelToUse = this.educationLevelGirllist[0]._id || this.educationLevelGirllist[0];
      } else if (eg === 'boy' && this.educationLevelBoyslist && this.educationLevelBoyslist.length > 0) {
        eduLevelToUse = this.educationLevelBoyslist[0]._id || this.educationLevelBoyslist[0];
      } else if (this.educationLevel_Storage) {
        eduLevelToUse = this.educationLevel_Storage;
      }
    }

    // Build dedupe key (coach + education)
    const eduKey = eduLevelToUse ? String(eduLevelToUse) : '';
    const key = `${coachId}_${eduKey}`;

    // If same key was just executed, skip
    if (this.lastLoadTeamsKey === key) return;

    // If a request for this coach is already in flight, schedule desired edu and return
    if (this.inflightTeamRequests[coachId]) {
      this.pendingTeamEduByCoach[coachId] = eduLevelToUse || null;
      return;
    }

    // Mark as in-flight and set dedupe key
    this.inflightTeamRequests[coachId] = true;
    this.lastLoadTeamsKey = key;

    if (eduLevelToUse) {
      obj.educationLevel = eduLevelToUse;
    }

    // Use getData with the searchTeamAndUsers endpoint
    this.teamIsLoading = true;
    // Ensure we send the authoritative educationLevel used by activities API when available
    try {
      const savedAct = this.storageService.getItem('activityFilterObj');
      if (savedAct) {
        const parsedAct = JSON.parse(savedAct);
        // Only fallback to activityFilterObj if we don't already have an educationLevel (do not overwrite user's selection)
        if (parsedAct && parsedAct.educationLevel && (!obj.educationLevel || obj.educationLevel === '')) {
          obj.educationLevel = parsedAct.educationLevel;
        }
      }
    } catch (err) {
      // ignore
    }
    const subLeagueTeam = this.getSubLeagueTypeForApi();
    if (subLeagueTeam) obj.subLeagueType = subLeagueTeam;

    this.api.getData(this.api.apiUrl.searchTeamAndUsers, obj).subscribe({
      next: (res: any) => {
        // API returns data.result array
        const newData = res?.data?.result || res?.data?.data || res?.data || [];

        this.teamArray = newData;
        this.teamArrayAll = newData;
        this.teamIsLoading = false;

        // Apply search filter if there's a search term
        if (this.teamIdSearch.value && this.teamIdSearch.value.trim()) {
          const search = this.teamIdSearch.value.toLowerCase();
          this.teamArray = this.teamArrayAll.filter(team => {
            const name = team.name ? team.name.toLowerCase() : '';
            return name.indexOf(search) > -1;
          });
        }

        // clear in-flight marker and handle pending desired edu (coalesce multiple quick calls)
        this.inflightTeamRequests[coachId] = false;
        const pending = this.pendingTeamEduByCoach[coachId];
        delete this.pendingTeamEduByCoach[coachId];
        if (pending !== undefined && pending !== null && String(pending) !== eduKey) {
          // Prefer authoritative educationLevel from activityFilterObj when scheduling a follow-up
          let nextEdu = pending;
          try {
            const saved = this.storageService.getItem('activityFilterObj');
            if (saved) {
              const parsedSaved = JSON.parse(saved);
              if (parsedSaved && parsedSaved.educationLevel) {
                nextEdu = parsedSaved.educationLevel;
              }
            }
          } catch (err) {
            // ignore
          }
          // If the authoritative value matches the already-run key, skip scheduling
          if (String(nextEdu) !== eduKey) {
            setTimeout(() => this.loadTeamsByCoach(coachId, nextEdu), 0);
          } else {
            this.lastLoadTeamsKey = null;
          }
        } else {
          // allow same key again later
          this.lastLoadTeamsKey = null;
        }
      },
      error: (err) => {
        this.teamIsLoading = false;
        // clear in-flight marker and dedupe key on error
        this.inflightTeamRequests[coachId] = false;
        const pendingErr = this.pendingTeamEduByCoach[coachId];
        delete this.pendingTeamEduByCoach[coachId];
        this.lastLoadTeamsKey = null;
        if (pendingErr !== undefined && pendingErr !== null) {
          // Prefer authoritative educationLevel from activityFilterObj when scheduling a follow-up on error
          let nextEduErr = pendingErr;
          try {
            const savedErr = this.storageService.getItem('activityFilterObj');
            if (savedErr) {
              const parsedErr = JSON.parse(savedErr);
              if (parsedErr && parsedErr.educationLevel) {
                nextEduErr = parsedErr.educationLevel;
              }
            }
          } catch (err) {
            // ignore
          }
          setTimeout(() => this.loadTeamsByCoach(coachId, nextEduErr), 0);
        }
      }
    });
  }

  ngOnDestroy() {
    this.storageService.removeItem('activityFilterObj');
    try {
      localStorage.removeItem('eliteMatchCommissionerContext');
      window.dispatchEvent(new Event('eliteMatchCommissionerContextChanged'));
    } catch {
      // ignore
    }

    // Unsubscribe from all subscriptions
    this.subscriptions.forEach(sub => {
      if (sub && !sub.closed) {
        sub.unsubscribe();
      }
    });
    this.subscriptions = [];
  }

  getGames() {
    this.api.loaderOn(true)
    let obj: any = {};
    obj = JSON.parse(this.storageService.getItem('activityFilterObj'));
    // this.selectedGameStatus == 'Ongoing' ? this.getOngoingGames(obj) : this.getCompletedGames(obj);
    this.getOngoingGames(obj);
    this.getCompletedGames(obj);
  }

  openModelCenter(template: any, teamData?: any, resultType?: any, gameStatus?: any, actionType?: any) {
    this.resultTypeBtn = resultType;
    this.selectedGameStatus = gameStatus;
    this.actionTypeStatus = actionType;
    if (teamData) {
      // teamData.leagueType = this.stage == 'generalLeague' ? 'GENERAL' : this.stage == 'regionalLeague' ? 'REGIONAL' : 'ELITE';
      // teamData.subLeagueType = this.stage_type == 'groupingStage' ? 'GROUPING_STAGE' : this.stage_type == 'FINAL_KNOCKOUT' ? 'FINAL_KNOCKOUT' : 'FINAL_KNOCKOUT';
      // /* This game result in the grouping stage,  and this league already moved to the knockout stage. 
      // in this case we will hide the edit game result as this league already moved to the knockout stage */
      // if (teamData.leagueType == this.leagueData.leagueType && teamData.subLeagueType == this.leagueData.subLeagueType) {
      //   // Limit the edit functionality to twice for each Super Admin and sub admin - report coordinator and field technical coordinator.
      //   // for this we added a key - isResultCanBeEdited into the API
      //   teamData.hideEditBtn = teamData.isResultCanBeEdited == true ? false : true; 
      // } else {
      //   teamData.hideEditBtn = true;
      // }
      // teamData.sportType = this.sportType;


      this.selectedTeamData = teamData;
      this.api.showModal(template, 'xl playerteam_pop modal-dialog-centered', true);


    }

  }

  openAddReportPopup(template: any, matchData?: any, input?: string) {
    if (matchData) {
      const merged = { ...matchData };
      if (!merged.sportType && this.sportsTypeByStorage) {
        merged.sportType = this.sportsTypeByStorage;
      }
      merged._activitiesLeagueTab = this.selectedTab;
      this.selectedTeamData = merged;
      if (this.isScouterEliteFootballMatchContext(merged) && this.hasScouterEliteFootballScoutReport(merged)) {
        input = 'view';
      }
      this.input = input;
    }
    this.api.showModal(template, 'dialog-centered');
  }

  /** Scouter + football + ELITE tab + ELITE match: form scout report only (ongoing/completed). */
  isScouterEliteFootballMatchContext(matchData?: any): boolean {
    if (this.userData?.role !== 'scouter') {
      return false;
    }
    const sport = (matchData?.sportType || this.sportsTypeByStorage || '').toString().toLowerCase();
    if (sport !== 'football') {
      return false;
    }
    const tab = this.normalizeLeagueStage(this.selectedTab);
    if (tab !== 'ELITE') {
      return false;
    }
    const rawLeague =
      matchData?.leagueType ??
      matchData?.leagueInfo?.leagueType ??
      matchData?.leagueStage ??
      matchData?.league?.leagueType;
    const matchLeague = this.normalizeLeagueStage(rawLeague);
    if (matchLeague === 'ELITE') {
      return true;
    }
    // Ongoing lists often omit league fields; ELITE tab + football scouter still gets the scout flow.
    if (matchLeague === null && (rawLeague === undefined || rawLeague === null || String(rawLeague).trim() === '')) {
      return true;
    }
    return false;
  }

  showScouterEliteFootballReportButton(matchData?: any): boolean {
    const sport = (matchData?.sportType || this.sportsTypeByStorage || '').toString().toLowerCase();
    if (sport !== 'football') {
      return false;
    }
    return this.isScouterEliteFootballMatchContext(matchData);
  }

  /** Ongoing/Completed activities: API `scouterReportSubmit` means scout form report exists. */
  private isScouterOngoingOrCompletedStatus(data: any): boolean {
    const status = String(data?.status || '').trim();
    return status === 'Ongoing' || status === 'Completed';
  }

  hasScouterEliteFootballScoutReport(data: any): boolean {
    if (!data) {
      return false;
    }
    const sport = (data?.sportType || this.sportsTypeByStorage || '').toString().toLowerCase();
    if (sport !== 'football') {
      return false;
    }
    if (this.isScouterOngoingOrCompletedStatus(data) && data?.scouterReportSubmit === true) {
      return true;
    }
    const docs = data.technical_co_result_doc;
    if (Array.isArray(docs) && docs.some((d: any) => String(d?.type || '') === 'Scout')) {
      return true;
    }
    if (data.scoutReportForm && typeof data.scoutReportForm === 'object') {
      return true;
    }
    return false;
  }

  // Triggered from AddReportPopup "Match Report"
  onOpenMatchReport() {
    try {
      this.isViewMatchReport = true;
      const matchId = this.selectedTeamData?._id;
      if (matchId) {
        // Load fresh match details so teamId_a_Info/teamId_b_Info are present (same as add result flow)
        const obj: any = { matchId };
        const subLeagueMatch = this.getSubLeagueTypeForApi();
        if (subLeagueMatch) obj.subLeagueType = subLeagueMatch;
        this.api.getData(this.api.apiUrl.getTeamMatchById, obj).subscribe((res: any) => {
          if (res && Array.isArray(res.data)) {
            const match = res.data.find((m: any) => m._id === matchId) || res.data[0];
            if (match) {
              // Merge on top of existing selectedTeamData to retain local properties if any
              this.selectedTeamData = { ...this.selectedTeamData, ...match };
            }
          }
          // Open the drawer after data is ready
          this.openAddEditReportPopup(this.addEditReportPopup);
        }, _err => {
          // Fallback: open with what we have
          this.openAddEditReportPopup(this.addEditReportPopup);
        });
      } else {
        // No match id, just open
        this.openAddEditReportPopup(this.addEditReportPopup);
      }
    } catch (err) {
      this.openAddEditReportPopup(this.addEditReportPopup);
    }
  }

  // Receive optimistic submit from AddEditReport popup and reflect to activity lists
  handleReportSubmitted(event: { roleType: 'sela_co' | 'technical_co' }) {
    try {
      const matchId = this.selectedTeamData?._id || this.selectedTeamData?.id;
      if (!matchId) {
        return;
      }
      if (event?.roleType === 'sela_co') {
        this.selectedTeamData.sela_co_report_submit = true;
      } else {
        this.selectedTeamData.technical_co_report_submit = true;
      }
      const applyToList = (list: any) => {
        if (!list || !Array.isArray(list.allData)) return;
        const idx = list.allData.findIndex((m: any) => (m?._id || m?.id) === matchId);
        if (idx > -1) {
          if (event?.roleType === 'sela_co') {
            list.allData[idx].sela_co_report_submit = true;
          } else {
            list.allData[idx].technical_co_report_submit = true;
          }
          // Trigger change detection
          list.allData = [...list.allData];
        }
      };
      applyToList(this.ongoingDataList);
      applyToList(this.upcomingDataList);
      applyToList(this.completedDataList);
    } catch { }
  }

  handleUploadReport(file: File) {
    // Handle upload report action
    // Add your upload report logic here
    // You can upload the file using this.api.fileUpload() or similar method
  }

  handleUploadScoutReport(file: File) {
    // Handle upload scout report action
    // Add your upload scout report logic here
    // You can upload the file using this.api.fileUpload() or similar method
  }

  // Receive delete event from AddEditReport popup and reflect to activity lists
  handleReportDeleted(event: { roleType: 'sela_co' | 'technical_co' }) {
    try {
      const matchId = this.selectedTeamData?._id || this.selectedTeamData?.id;
      if (!matchId) return;
      // Update selectedTeamData flags
      if (event?.roleType === 'sela_co') {
        this.selectedTeamData.sela_co_report_submit = false;
      } else {
        this.selectedTeamData.technical_co_report_submit = false;
      }
      // Apply to lists
      const applyToList = (list: any) => {
        if (!list || !Array.isArray(list.allData)) return;
        const idx = list.allData.findIndex((m: any) => (m?._id || m?.id) === matchId);
        if (idx > -1) {
          if (event?.roleType === 'sela_co') {
            list.allData[idx].sela_co_report_submit = false;
          } else {
            list.allData[idx].technical_co_report_submit = false;
          }
          // Trigger change detection
          list.allData = [...list.allData];
        }
      };
      applyToList(this.ongoingDataList);
      applyToList(this.upcomingDataList);
      applyToList(this.completedDataList);
      // Clear view-only mode flag (optional)
      this.isViewMatchReport = false;
    } catch { }
  }

  // Helper method to check if report exists based on role
  hasReport(data: any): boolean {
    if (!data) return false;

    // For sela_co role, check sela_co_result_doc
    if (this.userData?.role === 'sela_co') {
      return data.sela_co_result_doc && Array.isArray(data.sela_co_result_doc) && data.sela_co_result_doc.length > 0;
    }

    // For RTC (sela_reg_tech_co): show View Report when report submitted OR when technical_co_result_doc has any documents
    if (this.userData?.role === 'sela_reg_tech_co') {
      const hasDocs = data.technical_co_result_doc && Array.isArray(data.technical_co_result_doc) && data.technical_co_result_doc.length > 0;
      return data?.technical_co_report_submit === true || hasDocs;
    }

    // For technical_co, require submit flag AND at least one document present
    if (this.userData?.role === 'technical_co') {
      const hasDocs = data.technical_co_result_doc && Array.isArray(data.technical_co_result_doc) && data.technical_co_result_doc.length > 0;
      return data?.technical_co_report_submit === true && hasDocs;
    }

    // For other roles (e.g., admins), keep original behavior: any technical_co document means a report exists
    return data.technical_co_result_doc && Array.isArray(data.technical_co_result_doc) && data.technical_co_result_doc.length > 0;
  }

  // Helper method to check if report has both Report and Scout (for technical_co)
  hasBothReports(data: any): boolean {
    if (!data) return false;

    // For sela_co role, check if sela_co_result_doc has at least one report
    if (this.userData?.role === 'sela_co') {
      return data.sela_co_result_doc && Array.isArray(data.sela_co_result_doc) && data.sela_co_result_doc.length > 0;
    }

    // For other roles, check if technical_co_result_doc has both Report and Scout (length === 2)
    return data.technical_co_result_doc && Array.isArray(data.technical_co_result_doc) && data.technical_co_result_doc.length === 2;
  }

  // Helper method to get report button text
  getReportButtonText(data: any): string {
    if (this.userData?.role === 'scouter' && this.isScouterEliteFootballMatchContext(data)) {
      return this.hasScouterEliteFootballScoutReport(data)
        ? (this.api.currentLanguage === 'en' ? 'View Report' : 'عرض التقرير')
        : (this.api.currentLanguage === 'en' ? 'Add Report' : 'إضافة تقرير');
    }
    // RC (sela_co): if report was submitted, show View Report
    if (this.userData?.role === 'sela_co' && data?.sela_co_report_submit === true) {
      return this.api.currentLanguage === 'en' ? 'View Report' : 'عرض التقرير';
    }
    // RTC (sela_reg_tech_co): same as FTC - View Report when report submitted
    if (this.userData?.role === 'sela_reg_tech_co') {
      const hasDocs = data?.technical_co_result_doc && Array.isArray(data.technical_co_result_doc) && data.technical_co_result_doc.length > 0;
      if (data?.technical_co_report_submit === true && hasDocs) {
        return this.api.currentLanguage === 'en' ? 'View Report' : 'عرض التقرير';
      }
      return this.api.currentLanguage === 'en' ? 'Add Report' : 'إضافة تقرير';
    }
    // FTC (technical_co): if report was submitted, show View Report
    if (this.userData?.role === 'technical_co') {
      const hasDocs = data?.technical_co_result_doc && Array.isArray(data.technical_co_result_doc) && data.technical_co_result_doc.length > 0;
      if (data?.technical_co_report_submit === true && hasDocs) {
        return this.api.currentLanguage === 'en' ? 'View Report' : 'عرض التقرير';
      }
      return this.api.currentLanguage === 'en' ? 'Add Report' : 'إضافة تقرير';
    }
    if (this.hasBothReports(data)) {
      return this.api.currentLanguage === 'en' ? 'View Report' : 'عرض التقرير';
    }
    return this.api.currentLanguage === 'en' ? 'Add Report' : 'إضافة تقرير';
  }

  /**
   * Whether current user is FTC (technical_co), RC (sela_co), or RTC (sela_reg_tech_co).
   * Only these roles see result/report/approve buttons in completed and ongoing games.
   */
  isFtcRcOrRtcRole(): boolean {
    const r = this.userData?.role;
    return r === 'technical_co' || r === 'sela_co' || r === 'sela_reg_tech_co';
  }

  /**
   * Whether to show add/view result and add/view report buttons.
   * FTC (technical_co) and RC (sela_co): add/view result and add/view report.
   * RTC (sela_reg_tech_co): when status is Completed, View Result and View Report only (no Add result/Add report).
   */
  showResultReportButtons(matchData?: any): boolean {
    const r = this.userData?.role;
    if (!(r === 'technical_co' || r === 'sela_co' || r === 'sela_reg_tech_co')) {
      return false;
    }

    // RTC only: in ELITE tab + ELITE match, use profile isEliteMatchCommissioner[sportType].
    if (!this.canRtcManageEliteResultReport(matchData)) {
      return false;
    }

    return true;
  }

  /** Result buttons visibility; RTC ELITE uses commissioner access. */
  showResultButtons(matchData?: any): boolean {
    const r = this.userData?.role;
    if (!(r === 'technical_co' || r === 'sela_co' || r === 'sela_reg_tech_co')) {
      return false;
    }
    return this.canRtcManageEliteResultReport(matchData);
  }

  /** Report buttons visibility; hidden only for RTC in ELITE tab + ELITE matches. */
  showReportButtons(matchData?: any): boolean {
    if (!this.showResultReportButtons(matchData)) return false;
    if (this.isRtcEliteMatchContext(matchData)) return false;
    return true;
  }

  /**
   * Restrict RTC result/report actions only for ELITE matches in ELITE tab
   * using profile API `isEliteMatchCommissioner[sportType]`.
   * For all non-RTC paths or non-ELITE contexts, preserve current behavior.
   */
  private canRtcManageEliteResultReport(matchData?: any): boolean {
    if (this.userData?.role !== 'sela_reg_tech_co') return true;

    if (!this.isRtcEliteMatchContext(matchData)) return true;

    const sportKey = this.getEliteCommissionerSportKey(this.sportsTypeByStorage);
    if (!sportKey) return false;

    const commissionerBySport = (this.userProfileData as any)?.isEliteMatchCommissioner;
    if (!commissionerBySport || typeof commissionerBySport !== 'object') return false;

    const commissionerAccess = commissionerBySport[sportKey];
    if (typeof commissionerAccess === 'boolean') {
      return commissionerAccess;
    }
    if (typeof commissionerAccess === 'string') {
      return commissionerAccess.toLowerCase() === 'true';
    }
    return false;
  }

  /** True only for RTC + ELITE selected tab + ELITE match card. */
  private isRtcEliteMatchContext(matchData?: any): boolean {
    if (this.userData?.role !== 'sela_reg_tech_co') return false;

    const selectedLeague = String(this.selectedTab || '').toUpperCase();
    if (selectedLeague !== 'ELITE') return false;

    const matchLeague =
      String(matchData?.leagueType || matchData?.leagueInfo?.leagueType || '').toUpperCase();
    return matchLeague === 'ELITE';
  }

  /** Normalize sport key to match profile isEliteMatchCommissioner keys. */
  private getEliteCommissionerSportKey(sportType: any): string {
    const rawSport = String(sportType || '').trim().toLowerCase();
    if (!rawSport) return '';

    const sportAliasMap: { [key: string]: string } = {
      football: 'football',
      handball: 'handball',
      'hand ball': 'handball',
      hand_ball: 'handball',
      basketball: 'basketball',
      'basket ball': 'basketball',
      basket_ball: 'basketball',
      volleyball: 'volleyball',
      'volley ball': 'volleyball',
      volley_ball: 'volleyball',
      taekwondo: 'taekwondo',
      athletic: 'athletic',
      athletics: 'athletic'
    };

    return sportAliasMap[rawSport] || rawSport.replace(/\s+/g, '');
  }

  /**
   * Whether the game result is pending (result added but not approved).
   * When true, UI should show only score (teamId_a_count & teamId_b_count) for all roles.
   */
  isGameResultPending(game: any): boolean {
    return game?.resultStatus === 'Pending';
  }

  /** Ongoing/Upcoming cards: show actual score only after result is added and score keys exist. */
  shouldShowOngoingUpcomingScore(game: any): boolean {
    if (!game || game?.isResultAdded !== true) return false;
    return (
      game?.teamId_a_count !== null &&
      game?.teamId_a_count !== undefined &&
      game?.teamId_b_count !== null &&
      game?.teamId_b_count !== undefined
    );
  }

  /** Ongoing/Upcoming cards: when result not added and either score is 0, force 1:10 display. */
  shouldShowDefaultOneTenDuration(game: any): boolean {
    if (!game || game?.isResultAdded !== false) return false;
    const a = Number(game?.teamId_a_count);
    const b = Number(game?.teamId_b_count);
    return (isFinite(a) && a === 0) || (isFinite(b) && b === 0);
  }

  /**
   * Get all completed volleyball set scores in order
   * Returns array of scores from all completed sets (result_a, result_b, result_c, result_d, result_e)
   */
  getAllVolleyballScores(data: any): Array<{ teamA: number, teamB: number }> {
    if (!data?.volleyball_results || this.sportsTypeByStorage !== 'volleyball') {
      return [];
    }

    const setOrder = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    const scores: Array<{ teamA: number, teamB: number }> = [];

    for (const setKey of setOrder) {
      const result = data.volleyball_results[setKey];
      if (result && result.isResultAdded === true) {
        scores.push({
          teamA: result.teamId_a_count || 0,
          teamB: result.teamId_b_count || 0
        });
      }
    }

    return scores;
  }

  /**
   * Completed card center score for volleyball:
   * pick the latest added set score from volleyball_results.
   */
  getLatestVolleyballScore(data: any): { teamA: number, teamB: number } | null {
    if (!data?.volleyball_results || this.sportsTypeByStorage !== 'volleyball') {
      return null;
    }
    const setOrder = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    let latest: { teamA: number, teamB: number } | null = null;
    for (const setKey of setOrder) {
      const result = data.volleyball_results[setKey];
      if (result && result.isResultAdded === true) {
        latest = {
          teamA: result.teamId_a_count || 0,
          teamB: result.teamId_b_count || 0
        };
      }
    }
    return latest;
  }

  /**
   * Check if any volleyball result has isResultAdded: true
   */
  hasVolleyballResultAdded(data: any): boolean {
    if (!data?.volleyball_results || this.sportsTypeByStorage !== 'volleyball') {
      return false;
    }

    const setKeys = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    return setKeys.some(key => {
      const result = data.volleyball_results[key];
      return result && result.isResultAdded === true;
    });
  }

  openAddRefereeModal(template: any, gameData?: any) {
    if (gameData) {
      this.selectedGameData = gameData;
      this.api.showModal(template, 'dialog-centered', true);
    }
  }

  onRefereeSubmit(formData: any) {
    // API call is handled in add-referee-popup component
    // Just refresh the activities list to show updated referee information
    this.getSchoolLeagueActivities();
  }

  getAllRefereeNames(refereeArray: any[] | null | undefined): string {

    if (!Array.isArray(refereeArray) || refereeArray.length === 0) {
      return '';
    }

    return refereeArray
      .map(ref => {
        return this.api.currentLanguage === 'en'
          ? ref?.fullName
          : ref?.fullNameArabic;
      })
      .filter(name => !!name)
      .join(', ');
  }
  getAllSelaCoNames(selaCoArray: any[] | null | undefined): string {

    if (!Array.isArray(selaCoArray) || selaCoArray.length === 0) {
      return '';
    }

    return selaCoArray
      .map(ref => {
        return this.api.currentLanguage === 'en'
          ? ref?.fullName
          : ref?.fullNameArabic;
      })
      .filter(name => !!name)
      .join(', ');
  }

  getAllSelaMediaCoNames(selaMediaCoArray: any[] | null | undefined): string {

    if (!Array.isArray(selaMediaCoArray) || selaMediaCoArray.length === 0) {
      return '';
    }

    return selaMediaCoArray
      .map(ref => {
        return this.api.currentLanguage === 'en'
          ? ref?.fullName
          : ref?.fullNameArabic;
      })
      .filter(name => !!name)
      .join(', ');
  }



  getAllTechnicalCoNames(technicalCoArray: any[] | null | undefined): string {

    if (!Array.isArray(technicalCoArray) || technicalCoArray.length === 0) {
      return '';
    }

    return technicalCoArray
      .map(ref => {
        return this.api.currentLanguage === 'en'
          ? ref?.fullName
          : ref?.fullNameArabic;
      })
      .filter(name => !!name)
      .join(', ');
  }

  getAllPlayGroundCoNames(playGroundCoArray: any[] | null | undefined): string {

    if (!Array.isArray(playGroundCoArray) || playGroundCoArray.length === 0) {
      return '';
    }

    return playGroundCoArray
      .map(ref => {
        return this.api.currentLanguage === 'en'
          ? ref?.fullName
          : ref?.fullNameArabic;
      })
      .filter(name => !!name)
      .join(', ');
  }


  approveResult(template: any, data: any) {
    this.selectedTeamData = data;
    this.api.showModal(template, 'dialog-centered', true);
    this.role = 'approveResult';
  }

  afterConfirm(event: any) {
    let obj: any = {};
    obj.resultStatus = "Approved";
    obj.sportType = this.selectedTeamData.sportType;
    obj.resultType = 'report';
    obj.isEdit = true;
    obj.isResultAdded = true;
    obj.addReport = false; // Set addReport to true when report is uploaded
    obj.leagueId = this.selectedTeamData.leagueId;
    obj.leagueType = this.selectedTeamData.leagueType;
    obj.subLeagueType = this.selectedTeamData.subLeagueType;
    obj.teamId = this.selectedTeamData.teamId;
    obj.teamId_a = this.selectedTeamData.teamId_a;
    obj.teamId_a_count = this.selectedTeamData.teamId_a_count;
    obj.teamId_b = this.selectedTeamData.teamId_b;
    obj.teamId_b_count = this.selectedTeamData.teamId_b_count;
    obj.lead = this.selectedTeamData.lead;
    obj.teamId_a_bestSetter = this.selectedTeamData.teamId_a_bestSetter;
    obj.teamId_b_bestSetter = this.selectedTeamData.teamId_b_bestSetter;
    obj.teamId_a_goalMaker = this.selectedTeamData.teamId_a_goalMaker;
    obj.teamId_a_yellowCard = this.selectedTeamData.teamId_a_yellowCard;
    obj.teamId_a_redCard = this.selectedTeamData.teamId_a_redCard;
    obj.teamId_a_topPlayer = this.selectedTeamData.teamId_a_topPlayer;
    obj.teamId_a_goalKeeper = this.selectedTeamData.teamId_a_goalKeeper;
    obj.teamId_a_manOfMatch = this.selectedTeamData.teamId_a_manOfMatch;
    obj.teamId_a_mostGoalMaker = this.selectedTeamData.teamId_a_mostGoalMaker;
    obj.teamId_b_goalMaker = this.selectedTeamData.teamId_b_goalMaker;
    obj.teamId_b_yellowCard = this.selectedTeamData.teamId_b_yellowCard;
    obj.teamId_b_redCard = this.selectedTeamData.teamId_b_redCard;
    obj.teamId_b_topPlayer = this.selectedTeamData.teamId_b_topPlayer;
    obj.teamId_b_goalKeeper = this.selectedTeamData.teamId_b_goalKeeper;
    obj.teamId_b_manOfMatch = this.selectedTeamData.teamId_b_manOfMatch;
    obj.teamId_b_mostGoalMaker = this.selectedTeamData.teamId_b_mostGoalMaker;
    obj.matchApprove = true;
    // RTC approval requires knockoutResult key in payload for regional operations.
    if(this.selectedTeamData?.subLeagueType === 'KNOCKOUT' || this.selectedTeamData?.subLeagueType === 'FINAL_KNOCKOUT'){
      if (this.userData?.role === 'sela_reg_tech_co') {
        obj.knockoutResult = this.selectedTeamData?.knockoutResult ?? null;
      }
    }
    if (this.sportsTypeByStorage == 'basketball') {
      obj.zero_case_match = this.selectedTeamData.zero_case_match ? this.selectedTeamData.zero_case_match : null;
    }

    const sub = String(this.selectedTeamData?.subLeagueType || '').toUpperCase();
    const leagueType = String(this.selectedTeamData?.leagueType || '').toLowerCase();
    const shouldUseKnockoutOperationApi =
      sub === 'KNOCKOUT' ||
      sub === 'FINAL_KNOCKOUT' ||
      leagueType === 'regional';
    const approveApiUrl = shouldUseKnockoutOperationApi
      ? this.api.apiUrl.addMatchResultKnockoutOperation + '/' + this.selectedTeamData._id
      : this.api.apiUrl.addMatchResult + '/' + this.selectedTeamData._id;
      
    this.api.putData(approveApiUrl, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.hideModal();
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        // Update local data with approved status
        if (this.selectedTeamData) {
          this.selectedTeamData.resultStatus = 'Approved';
        }
        // Refresh the games list to show updated status
        let refreshObj: any = {};
        // if (this.selectedTab) {
        //   refreshObj.leagueType = this.selectedTab;
        // }
        if (this.selectedGameStatus == 'Completed') {
          this.getCompletedGames(refreshObj);
        }
      }
    });
  }

  /**
   * Get text direction for team name based on content
   */
  getTeamNameDirection(teamData: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamData) return 'auto';

    const teamName = teamData?.name;
    if (!teamName) {
      // Fallback: check if school has Arabic name
      const schoolInfo = teamData?.school_a_Info || teamData?.school_b_Info || teamData?.schoolId;
      const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    // Remove any leading/trailing whitespace
    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if team name contains ANY Arabic characters (not just first character)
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
    const schoolInfo = teamData?.school_a_Info || teamData?.school_b_Info || teamData?.schoolId;
    const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  /**
   * Get full team name for tooltip
   */
  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
  }

  /**
   * Get text direction for school name based on content
   */
  getSchoolNameDirection(schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!schoolInfo) return 'auto';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return 'auto';

    const trimmedName = schoolName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if school name contains ANY Arabic characters
    const hasArabicChars = /[\u0600-\u06FF]/.test(trimmedName);

    if (hasArabicChars) {
      return 'rtl';
    }

    // Check if first character is English/Latin
    const firstChar = trimmedName.charAt(0);
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    return isLatinChar ? 'ltr' : 'auto';
  }

  /**
   * Whether to force-show education filter for specific roles on non-football sports
   */
  isEduFilterEnabledForRole(): boolean {
    try {
      const role = this.userData?.role;
      const sport = this.sportsTypeByStorage;
      return !!role && this.eduFilterRoles.includes(role) && sport !== 'football';
    } catch {
      return false;
    }
  }

  /**
   * Whether current role is in the edu filter roles list
   */
  isEduRole(): boolean {
    try {
      return !!this.userData?.role && this.eduFilterRoles.includes(this.userData.role);
    } catch {
      return false;
    }
  }
  /**
   * Get full school name for tooltip
   */
  getFullSchoolName(schoolInfo: any): string {
    if (!schoolInfo) return '--';
    return this.api.currentLanguage === 'en' ? (schoolInfo?.en || '--') : (schoolInfo?.ar || '--');
  }

  /**
   * Whether completed game should hide result/report actions in General Final Knockout.
   *
   * Cases:
   * - Any role when leagueType === GENERAL, subLeagueType === FINAL_KNOCKOUT and resultStatus === 'Pending'
   * - For role play_ground_co (for ball sports only), always hide in GENERAL + FINAL_KNOCKOUT
   */
  isGeneralFinalKnockoutPending(game: any): boolean {
    const isGeneralFinalPending =
      game?.leagueType === 'GENERAL' &&
      game?.subLeagueType === 'FINAL_KNOCKOUT' &&
      game?.resultStatus === 'Pending';

    const isPlaygroundCoGeneralFinal =
      this.userData?.role === 'play_ground_co' &&
      this.isBallSport() &&
      game?.leagueType === 'GENERAL' &&
      game?.subLeagueType === 'FINAL_KNOCKOUT';

    return isGeneralFinalPending || isPlaygroundCoGeneralFinal;
  }

  /**
   * Whether to show assigned roles list (referee / media / reporting / field / scouter) for a game card.
   *
   * Default behaviour (existing):
   * - Show when leagueType !== 'ELITE' and subLeagueType !== 'FINAL_KNOCKOUT'
   * - Hide for ELITE FINAL_KNOCKOUT (handled by dedicated component)
   *
   * New requirement:
   * - For role play_ground_co in ball sports (basketball, volleyball, handball, football),
   *   show roles even when leagueType === 'GENERAL' and subLeagueType === 'FINAL_KNOCKOUT'.
   */
  shouldShowRoles(game: any): boolean {
    if (!game) return false;

    const isEliteFinalKnockout =
      game.leagueType === 'ELITE' && game.subLeagueType === 'FINAL_KNOCKOUT';
    if (isEliteFinalKnockout) {
      // Still handled separately by <app-elite-knockout-assigned-roles>
      return false;
    }

    const isGeneralFinalKnockout =
      game.leagueType === 'GENERAL' && game.subLeagueType === 'FINAL_KNOCKOUT';

    if (
      isGeneralFinalKnockout &&
      this.isBallSport()
    ) {
      return true;
    }

    // Fallback to original condition
    return game.leagueType === 'ELITE' && game.subLeagueType !== 'FINAL_KNOCKOUT';
  }

  /** Whether current sport is one of the main ball sports. */
  private isBallSport(): boolean {
    const sport = (this.sportsTypeByStorage || '').toString().toLowerCase();
    return (
      sport === 'basketball' ||
      sport === 'volleyball' ||
      sport === 'handball' ||
      sport === 'football'
    );
  }

  openAddEditReportPopup(template: any) {
    // Open as right-side drawer (reuse existing side modal styling)
    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class').addClass('open-contractZoom');
  }

  /** Load `common/v1/staticMessages` (payload may include commissioner / scouter gender policy maps). */
  private fetchStaticMessages(): void {
    const sub = this.api.getData(this.api.apiUrl.staticMessages, {}).subscribe({
      next: (resp: any) => {
        const d = resp?.data;
        if (d && typeof d === 'object' && !Array.isArray(d)) {
          this.staticMessages = Array.isArray((d as any).staticMessages) ? (d as any).staticMessages : [];
          this.needToShowMatchCommissionGenderInMyActivity =
            (d as any).needToShowMatchCommissionGenderInMyActivity ?? null;
          this.needToShowGenderInMyActivityForScouter =
            (d as any).needToShowGenderInMyActivityForScouter ?? null;
        } else if (Array.isArray(d)) {
          this.staticMessages = d;
          this.needToShowMatchCommissionGenderInMyActivity = null;
          this.needToShowGenderInMyActivityForScouter = null;
        } else {
          this.staticMessages = [];
          this.needToShowMatchCommissionGenderInMyActivity = null;
          this.needToShowGenderInMyActivityForScouter = null;
        }
        this.syncEliteMatchCommissionerGenderToPolicy();
        this.syncScouterEliteGenderToPolicy();
      },
      error: () => {
        this.staticMessages = [];
        this.needToShowMatchCommissionGenderInMyActivity = null;
        this.needToShowGenderInMyActivityForScouter = null;
      },
    });
    this.subscriptions.push(sub);
  }

  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.userProfileData = res.data;
        if (res.data?.leagueScopeSettings && Array.isArray(res.data.leagueScopeSettings)) {
          this.leagueScopeService.setLeagueScopeSettings(res.data.leagueScopeSettings);
        }
        this.applyInternalLeagueUiFromStorage();
        if (String(this.selectedTab || '').toUpperCase() === 'ELITE' && this.resolveEliteCommissionerFlag()) {
          const cur = this.form.get('activitiesEliteGender')?.value;
          if (cur !== 'boy' && cur !== 'girl') {
            this.form.patchValue(
              { activitiesEliteGender: this.userData?.gender === 'girl' ? 'girl' : 'boy' },
              { emitEvent: false }
            );
          }
          this.getDropDownListData(() => {
            this.getSchoolLeagueActivities();
          });
        }
        if (String(this.selectedTab || '').toUpperCase() === 'ELITE' && this.userData?.role === 'scouter') {
          const curS = this.form.get('activitiesEliteGender')?.value;
          if (curS !== 'boy' && curS !== 'girl') {
            this.form.patchValue(
              { activitiesEliteGender: this.userData?.gender === 'girl' ? 'girl' : 'boy' },
              { emitEvent: false }
            );
          }
          this.getDropDownListData(() => {
            this.getSchoolLeagueActivities();
          });
        }
        this.syncTopNavEliteCommissionerContext();
        this.syncEliteMatchCommissionerGenderToPolicy();
        this.syncScouterEliteGenderToPolicy();
      }
    });
  }

  /**
   * My Activities (internal): for REGIONAL league stage, ensure `eduAdminId`
   * is sent from profile API (`educationAdminId._id`) when available.
   */
  private applyRegionalEduAdminIdFromProfile(obj: any): void {
    if (!obj) return;
    const leagueStage = String(obj.leagueStage || this.selectedTab || '').toUpperCase();
    if (leagueStage !== 'REGIONAL') return;
    if (obj.eduAdminId && String(obj.eduAdminId).trim() !== '') return;

    const profileData: any = this.userProfileData as any;
    const profileEduAdminRaw =
      profileData?.educationAdminId?._id ??
      profileData?.educationAdminId;
    const profileEduAdminId =
      profileEduAdminRaw != null ? String(profileEduAdminRaw).trim() : '';
    if (profileEduAdminId) {
      obj.eduAdminId = profileEduAdminId;
    }
  }

  /** Get leagueType config for current sport and selected tab (GENERAL/REGIONAL/ELITE) from leagueScopeSettings. */
  private getCurrentLeagueTypeConfig(): any {
    const sportType = this.sportsTypeByStorage;
    if (!sportType) return null;
    const sportSettings = this.leagueScopeService.getLeagueScopeSettingBySportType(sportType);
    if (!sportSettings?.leagueType || !Array.isArray(sportSettings.leagueType)) return null;
    const league = sportSettings.leagueType.find((lt: any) => lt.league === this.selectedTab);
    return league && league.isLeagueType ? league : null;
  }

  /** Show sub-stage row when selected tab has at least one stage (GROUPING_STAGE, KNOCKOUT, FINAL_KNOCKOUT) true. */
  shouldShowSubStageButtons(): boolean {
    const config = this.getCurrentLeagueTypeConfig();
    if (!config) return false;
    return !!(config.GROUPING_STAGE || config.KNOCKOUT || config.FINAL_KNOCKOUT);
  }

  shouldShowGroupingStageButton(): boolean {
    const config = this.getCurrentLeagueTypeConfig();
    return config ? !!config.GROUPING_STAGE : false;
  }

  shouldShowKnockoutButton(): boolean {
    const config = this.getCurrentLeagueTypeConfig();
    return config ? !!config.KNOCKOUT : false;
  }

  shouldShowFinalKnockoutButton(): boolean {
    const config = this.getCurrentLeagueTypeConfig();
    return config ? !!config.FINAL_KNOCKOUT : false;
  }

  /** When tab changes, ensure selectedCitySubLeagueType is allowed; prefer `klInternalSubLeagueTab_*`, then legacy keys. */
  private normalizeSubLeagueTypeForCurrentTab(): void {
    const config = this.getCurrentLeagueTypeConfig();
    if (!config) return;
    const allowedList: ('GROUPING_STAGE' | 'KNOCKOUT' | 'FINAL_KNOCKOUT')[] = [];
    if (config.GROUPING_STAGE) allowedList.push('GROUPING_STAGE');
    if (config.KNOCKOUT) allowedList.push('KNOCKOUT');
    if (config.FINAL_KNOCKOUT) allowedList.push('FINAL_KNOCKOUT');
    if (allowedList.length === 0) return;
    const internalSub = this.getStoredInternalSubLeagueTab();
    if (internalSub && allowedList.includes(internalSub)) {
      this.selectedCitySubLeagueType = internalSub;
      return;
    }
    if (!allowedList.includes(this.selectedCitySubLeagueType)) {
      const stored = this.storageService.getItem('subLeagueType_Final_Knockout_Flow');
      const storedValid = stored === 'GROUPING_STAGE' || stored === 'KNOCKOUT' || stored === 'FINAL_KNOCKOUT';
      this.selectedCitySubLeagueType = (storedValid && allowedList.includes(stored)) ? stored : allowedList[0];
    }
  }

}

