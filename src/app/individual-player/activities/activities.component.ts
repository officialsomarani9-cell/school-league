import { SchoolDropdownService } from '../../_services/school-dropdown.service';
import { Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone, AfterViewInit } from '@angular/core';
import { MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { FormBuilder, FormGroup, FormControl, FormArray, AbstractControl } from '@angular/forms';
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
import { TranslateService } from '@ngx-translate/core';
declare var jQuery: any;

declare var jQuery: any;

/** Roles that see School name, Coach name, Select field filters on activities (taekwondo/athletic only). */
const ROLES_WITH_SCHOOL_COACH_FIELD_FILTERS = [
  'referee', 'sela_media_co', 'sela_reg_tech_co', 'sela_reg_co', 'sela_co', 'technical_co',
  'play_ground_co', 'keeper', 'worker', 'individual_player', 'team_manager'
];

@Component({
  selector: 'app-individual-player-activities',
  templateUrl: './activities.component.html',
  styleUrls: ['./activities.component.css']
})
export class IndividualPlayerActivitiesComponent implements OnInit, OnDestroy {

  winnerForm: FormGroup;
  sportType: string = 'athletic';
  sportNameArray: any[] = [];
  /** Athletic Add Result: one row per entry in activity `players` (MIN / SC / MS). */
  athleticHeatForm: FormGroup;
  /** Athletic View Result: GROUP Ranking list (sorted by `running_time`). */
  athleticViewRankingRows: Array<{ rank: number; playerLabel: string; timeDisplay: string }> = [];
  /** When true, athletic heat popup title shows Edit Result. */
  athleticHeatResultIsEdit = false;
  /** RTC (sela_reg_tech_co): allow only 1 edit after approval per match (client-side). */
  private rtcEditAfterApprovalUsed: Record<string, number> = {};
  private winnerResultIsEditMode: boolean = false;
  private winnerEditWasApproved: boolean = false;
  private athleticEditWasApproved: boolean = false;
  restrictedRoles: string[] = [
    'team_manager',
    'play_ground_co',
    'technical_co',
    'sela_co'
  ];

  private rtcIsRole(): boolean {
    return this.userData?.role === 'sela_reg_tech_co';
  }

  private rtcEditKey(matchId: any): string {
    return `rtc_edit_after_approval_used:${String(matchId ?? '')}`;
  }

  private rtcGetEditAfterApprovalCount(matchId: any): number {
    const id = String(matchId ?? '').trim();
    if (!id) return 0;
    if (this.rtcEditAfterApprovalUsed[id] != null) return this.rtcEditAfterApprovalUsed[id];
    try {
      const raw = localStorage.getItem(this.rtcEditKey(id));
      const n = raw ? parseInt(raw, 10) : 0;
      this.rtcEditAfterApprovalUsed[id] = Number.isFinite(n) ? n : 0;
      return this.rtcEditAfterApprovalUsed[id];
    } catch {
      this.rtcEditAfterApprovalUsed[id] = 0;
      return 0;
    }
  }

  private rtcMarkEditedAfterApproval(matchId: any): void {
    const id = String(matchId ?? '').trim();
    if (!id) return;
    const next = this.rtcGetEditAfterApprovalCount(id) + 1;
    this.rtcEditAfterApprovalUsed[id] = next;
    try {
      localStorage.setItem(this.rtcEditKey(id), String(next));
    } catch { /* ignore */ }
  }

  /** RTC: can edit after approval only once; before approval always allowed. */
  private rtcCanEditResultForMatch(matchData: any): boolean {
    if (!this.rtcIsRole()) return true;
    const isApproved = String(matchData?.resultStatus || '').toLowerCase() === 'approved';
    if (!isApproved) return true;
    const used = this.rtcGetEditAfterApprovalCount(matchData?._id);
    return used < 1;
  }

  /** Athletic View popup: show Edit Result only when RTC rule allows. */
  canEditAthleticResultFromView(): boolean {
    return this.rtcCanEditResultForMatch(this.selectedGameData);
  }

  /** Athletic: for individual_player role, show only Field + Category + Game date (+ Track when Running). */
  isAthleticIndividualPlayerFiltersOnly(): boolean {
    return (
      String(this.sportsTypeByStorage || '').toLowerCase() === 'athletic' &&
      String(this.userData?.role || '').toLowerCase() === 'individual_player'
    );
  }

  /** Taekwondo: for individual_player role, show only Field + Game date. */
  isTaekwondoIndividualPlayerFiltersOnly(): boolean {
    return (
      String(this.sportsTypeByStorage || '').toLowerCase() === 'taekwondo' &&
      String(this.userData?.role || '').toLowerCase() === 'individual_player'
    );
  }

  /** Any sport: minimal filters for individual_player role. */
  isIndividualPlayerMinimalFiltersOnly(): boolean {
    return this.isAthleticIndividualPlayerFiltersOnly() || this.isTaekwondoIndividualPlayerFiltersOnly();
  }
  selectedTab: any = 'GENERAL';
  /** Only initialize default tab from leagueScopeSettings once. */
  private didInitTabFromLeagueScope = false;
  /** If we used Home-cached leagueType to set default tab, don't override via leagueScopeSettings. */
  private didInitTabFromHomeLeagueType = false;
  /** City/Regional league sub-stage: GROUPING_STAGE, KNOCKOUT, or KNOCKOUT (default KNOCKOUT). */
  selectedCitySubLeagueType: any = 'KNOCKOUT';
  /**
   * Athletics + General league: API `subLeagueType` for qualifier rounds (see individual home / game-schedule).
   */
  selectedAthleticGeneralQualifierStage:
    | 'FINAL_QUALIFIERS_GROUPING_STAGE' = 'FINAL_QUALIFIERS_GROUPING_STAGE';
  leagueStageStatus: any;

  /** Return subLeagueType for API payload: athletic general qualifiers, else city sub-stage when that row is shown. */
  private getSubLeagueTypeForApi(): string | null {
    const sportLc = String(this.sportsTypeByStorage || '').toLowerCase();
    // Requirement: activities API must always send subLeagueType for these sports.
    if (sportLc === 'athletic') return 'FINAL_QUALIFIERS_GROUPING_STAGE';
    if (sportLc === 'taekwondo') return 'KNOCKOUT';

    if (this.shouldShowAthleticGeneralQualifierButtons()) {
      // Requirement: only one qualifier stage exists now.
      return 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }
    if (!this.shouldShowSubStageButtons()) return null;
    return this.selectedCitySubLeagueType;
  }
  gameStatus: any;
  selectedGameStatus: any;
  actionTypeStatus: any;
  educationLevelGirllist: any[];
  educationLevelBoyslist: any[];
  userProfileData: any[];
  userData: any;
  /** `common/v1/staticMessages` response may include `staticMessages` array plus policy maps. */
  staticMessages: any[] = [];
  /** Per sport: when true, ELITE match commissioner sees Male + Female; when false, profile gender only. */
  needToShowMatchCommissionGenderInMyActivity: Record<string, boolean> | null = null;
  private staticMessagesLoaded = false;
  /** Taekwondo: after ELITE gender filter change, reload individual/v1/filters and default first weight. */
  private forceResetTaekwondoWeightBeltOnNextLoad = false;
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
  selectedWinnerTeamId: string | null = null;
  // View-result (read-only) winner selection derived from `lead` + `zero_case_match`
  viewSelectedWinnerTeamId: 'A' | 'B' | 'Both' | '' = '';
  viewSelectedWinReason: 'Withdraw' | 'RegularWin' | 'WithdrawBoth' | '' = '';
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
  public playerNameSearch: FormControl = new FormControl();
  teamIsLoading = false;
  playerIsLoading = false;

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
  private lastFieldsCallKey: string | null = null;
  private playersDataInFlight = false;
  private lastPlayersDataKey: string | null = null;
  private playersDataPageNo: number = 1;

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
  private resolvedEducationLevelIdForApis: string | null = null;
  private activeEducationControl: 'educationLevel' | 'educationLevelMale' | null = null;

  // Guest-user-like click-to-expand for player/school names inside cards
  expandedActivityNames: Set<string> = new Set();

  private getActivityNameExpansionKey(
    section: 'ongoing' | 'upcoming' | 'completed',
    matchIndex: number,
    side: 'a' | 'b',
    kind: 'player' | 'school'
  ): string {
    return `${section}_${matchIndex}_${kind}_${side}`;
  }

  toggleActivityNameExpansion(
    section: 'ongoing' | 'upcoming' | 'completed',
    matchIndex: number,
    side: 'a' | 'b',
    kind: 'player' | 'school',
    event?: Event
  ): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const k = this.getActivityNameExpansionKey(section, matchIndex, side, kind);
    if (this.expandedActivityNames.has(k)) {
      this.expandedActivityNames.delete(k);
    } else {
      this.expandedActivityNames.add(k);
    }
  }

  isActivityNameExpanded(
    section: 'ongoing' | 'upcoming' | 'completed',
    matchIndex: number,
    side: 'a' | 'b',
    kind: 'player' | 'school'
  ): boolean {
    const k = this.getActivityNameExpansionKey(section, matchIndex, side, kind);
    return this.expandedActivityNames.has(k);
  }

  /** Home-like mapping for Athletic sportName dropdown items. */
  private toSportNameItem(id: string): { _id: string; en: string; ar: string } {
    const key = String(id || '').trim().toLowerCase();
    const labels: Record<string, { en: string; ar: string }> = {
      'running': { en: 'Running', ar: 'الجري' },
      'long jump': { en: 'Long Jump', ar: 'الوثب الطويل' },
      'shot put': { en: 'Shot Put', ar: 'دفع الجلة' },
      'taekwondo': { en: 'Taekwondo', ar: 'التايكوندو' }
    };
    const L = labels[key];
    const fallback = (key || '').replace(/\b\w/g, c => c.toUpperCase());
    return { _id: key, en: L?.en ?? fallback, ar: L?.ar ?? fallback };
  }

  /**
   * Normalize API sportName value (may come in Arabic/English) to canonical Athletic id.
   * This prevents duplicate options like "Running" + "الجري".
   */
  private normalizeAthleticSportNameKey(raw: any): string {
    const s = String(raw ?? '').trim().toLowerCase();
    if (!s) return '';
    // Arabic -> canonical ids
    const arMap: Record<string, string> = {
      'الجري': 'running',
      'الوثب الطويل': 'long jump',
      'دفع الجلة': 'shot put',
    };
    if (arMap[s]) return arMap[s];
    // Common english variants
    if (s === 'longjump') return 'long jump';
    if (s === 'shotput') return 'shot put';
    return s;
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
      if (this.userData?.gender === 'girl' && this.educationLevelGirllist && this.educationLevelGirllist.length > 0) {
        obj.educationLevel = this.educationLevelGirllist[0]._id || this.educationLevelGirllist[0];
      } else if (this.userData?.gender === 'boy' && this.educationLevelBoyslist && this.educationLevelBoyslist.length > 0) {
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
      if (this.sharedFiltersCache.subEduAdminId) obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
    }
    const activitiesEducationLevelId = this.getActivitiesEducationLevelId();
    if (activitiesEducationLevelId) obj.educationLevel = activitiesEducationLevelId;
    else delete obj.educationLevel;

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

    // Athletic category filter: only send sportName when athletic and value has a real id
    const sportName = this.getSelectedSportNameId();
    if (sportName) {
      obj.sportName = sportName;
    }
    const trackCategory = this.getSelectedTrackCategory();
    if (trackCategory) {
      obj.trackCategory = trackCategory;
    }

    // Taekwondo filters (same behavior as home)
    if (String(this.sportsTypeByStorage || '').toLowerCase() === 'taekwondo') {
      const weightVal = this.form.get('weightCategory')?.value;
      if (weightVal && (Array.isArray(weightVal) ? weightVal.length > 0 : true)) {
        const w = Array.isArray(weightVal) ? weightVal[0] : weightVal;
        const weightId = w && (w.id ?? w._id ?? w);
        if (weightId) obj.weightCategory = weightId;
      }
      const beltVal = this.form.get('beltLevel')?.value;
      if (beltVal && (Array.isArray(beltVal) ? beltVal.length > 0 : true)) {
        const b = Array.isArray(beltVal) ? beltVal[0] : beltVal;
        const beltId = b && (b.id ?? b._id ?? b);
        if (beltId) obj.beltLevel = beltId;
      }
    }

    return obj;
  }

  /** Lowercase id for activities API; only for athletic. Omits empty / null / invalid. */
  private getSelectedSportNameId(): string {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic') {
      return '';
    }
    const raw = this.form.get('sportName')?.value;
    return this.normalizeSportNameIdFromFormValue(raw);
  }

  private normalizeSportNameIdFromFormValue(raw: any): string {
    if (raw === null || raw === undefined) return '';
    if (Array.isArray(raw)) {
      for (const item of raw) {
        const id = this.normalizeSportNameIdFromSingle(item);
        if (id) return id;
      }
      return '';
    }
    return this.normalizeSportNameIdFromSingle(raw);
  }

  private normalizeSportNameIdFromSingle(selected: any): string {
    if (selected === null || selected === undefined) return '';
    if (typeof selected === 'string') {
      const s = selected.trim().toLowerCase();
      if (!s || s === 'undefined' || s === 'null') return '';
      return s;
    }
    if (typeof selected === 'object') {
      const id = selected._id ?? selected.id;
      if (id === null || id === undefined || id === '') return '';
      const s = String(id).trim().toLowerCase();
      if (!s || s === 'undefined' || s === 'null') return '';
      return s;
    }
    const s = String(selected).trim().toLowerCase();
    if (!s || s === 'undefined' || s === 'null') return '';
    return s;
  }

  /** Align request object with current form: set sportName only when valid; remove stale keys (e.g. pagination snapshot). */
  private mergeSportNameIntoActivitiesPayload(obj: any): void {
    if (!obj || typeof obj !== 'object') return;
    const sid = this.getSelectedSportNameId();
    if (sid) {
      obj.sportName = sid;
    } else {
      delete obj.sportName;
    }
  }

  /** Track distance (60 / 120 / 600) when athletic + Running is selected; sent as `trackCategory`. */
  private getSelectedTrackCategory(): string {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic') return '';
    if (this.getSelectedSportNameId() !== 'running') return '';
    const trackCat = this.form.get('trackCategory')?.value;
    if (!trackCat || !Array.isArray(trackCat) || trackCat.length === 0) return '';
    const first = trackCat[0];
    const id = first != null && (first.id ?? first._id ?? first);
    if (id === null || id === undefined || id === '') return '';
    return String(id).trim();
  }

  private mergeTrackCategoryIntoActivitiesPayload(obj: any): void {
    if (!obj || typeof obj !== 'object') return;
    const tc = this.getSelectedTrackCategory();
    if (tc) {
      obj.trackCategory = tc;
    } else {
      delete obj.trackCategory;
    }
    // Backward-compat: ensure we don't send the old key for Athletic running.
    delete obj.sportCategoryName;
  }

  private mergeAthleticFilterKeysIntoActivitiesPayload(obj: any): void {
    this.mergeSportNameIntoActivitiesPayload(obj);
    this.mergeTrackCategoryIntoActivitiesPayload(obj);
  }

  private readSportNameSelectionFromLocalStorage(): any[] {
    try {
      const raw = localStorage.getItem('sportName');
      if (raw == null || raw === '' || raw === 'null') return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (x: any) =>
            x != null &&
            ((x._id != null && x._id !== '') || (x.id != null && x.id !== ''))
        );
      }
      if (
        parsed &&
        typeof parsed === 'object' &&
        ((parsed._id != null && parsed._id !== '') || (parsed.id != null && parsed.id !== ''))
      ) {
        return [parsed];
      }
      return [];
    } catch {
      return [];
    }
  }

  private readTrackCategorySelectionFromLocalStorage(): string | null {
    try {
      const raw = localStorage.getItem('trackCategory');
      if (raw == null || raw === '' || raw === 'null') return null;
      const parsed = JSON.parse(raw);
      const normalize = (v: any): string =>
        String((v && (v._id ?? v.id ?? v)) ?? '').trim();
      if (Array.isArray(parsed) && parsed.length > 0) {
        const one = normalize(parsed[0]);
        return one ? one : null;
      }
      const one = normalize(parsed);
      return one ? one : null;
    } catch {
      return null;
    }
  }

  /** Athletic+Running: when trackCategory options exist, force-apply Home stored value (e.g. 600). */
  private applyStoredTrackCategoryToForm(force = false): boolean {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic') return false;
    if (this.getSelectedSportNameId() !== 'running') return false;
    const stored = this.readTrackCategorySelectionFromLocalStorage();
    if (!stored) return false;
    const list = Array.isArray(this.trackCategoryArray) ? this.trackCategoryArray : [];
    if (!list.length) return false;
    const match = list.find((x: any) => String(x?._id ?? x?.id ?? '').trim() === stored) || null;
    if (!match) return false;

    const ctrl = this.form?.get('trackCategory');
    const current = ctrl?.value;
    const currentId = Array.isArray(current) && current.length > 0
      ? String(current[0]?._id ?? current[0]?.id ?? current[0] ?? '').trim()
      : '';
    if (!force && currentId) return false;
    if (!force && currentId === stored) return false;

    ctrl?.patchValue([match], { emitEvent: false });
    return true;
  }

  /** After athletic categories load, apply Home-persisted selection so API/UI match localStorage shape `[{_id, en, ...}]`. */
  private applyStoredSportNameToForm(): void {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic') return;
    if (this.normalizeSportNameIdFromFormValue(this.form.get('sportName')?.value)) return;
    const stored = this.readSportNameSelectionFromLocalStorage();
    if (!stored.length || !this.sportNameArray?.length) return;
    const matched: any[] = [];
    for (const s of stored) {
      const want = this.normalizeSportNameIdFromSingle(s);
      if (!want) continue;
      const item = this.sportNameArray.find((x: any) => this.normalizeSportNameIdFromSingle(x) === want);
      if (item) matched.push(item);
    }
    if (!matched.length) return;
    this.form.patchValue({ sportName: matched }, { emitEvent: false });
    this.onSportNameChange(matched[0]);
    // Ensure Home stored trackCategory wins over default.
    this.applyStoredTrackCategoryToForm(true);
    this.getSchoolLeagueActivities();
  }

  /**
   * Athletic only: if no stored/selected sportName, default to first sport in dropdown.
   * If that sport is Running, default trackCategory to first option (60m) like Home.
   */
  private applyDefaultAthleticSportAndTrackSelections(): void {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic') return;

    let didPatch = false;

    // sportName default
    const sportCtrl = this.form?.get('sportName');
    const currentSportId = this.normalizeSportNameIdFromFormValue(sportCtrl?.value);
    if (!currentSportId && Array.isArray(this.sportNameArray) && this.sportNameArray.length > 0) {
      sportCtrl?.patchValue([this.sportNameArray[0]], { emitEvent: false });
      didPatch = true;
    }

    const selectedSportId = this.normalizeSportNameIdFromFormValue(this.form?.get('sportName')?.value);
    // keep UI in sync (show/hide track category)
    this.onSportNameChange(null);

    // trackCategory default when Running
    if (selectedSportId === 'running') {
      const trackCtrl = this.form?.get('trackCategory');
      const trackVal = trackCtrl?.value;
      const hasTrack = Array.isArray(trackVal) ? trackVal.length > 0 : !!trackVal;
      // Prefer Home-cached trackCategory (e.g. 600) over first-option default.
      const didStored = this.applyStoredTrackCategoryToForm(true);
      if (didStored) {
        didPatch = true;
      }
      if (!hasTrack && Array.isArray(this.trackCategoryArray) && this.trackCategoryArray.length > 0) {
        trackCtrl?.patchValue([this.trackCategoryArray[0]], { emitEvent: false });
        didPatch = true;
      }
    }

    if (didPatch) {
      this.getSchoolLeagueActivities();
    }
  }
  public sportNameDropdownSettings: any = {};
  public trackCategoryDropdownSettings: any = {};
  public weightClassDropdownSettings: any = {};
  public beltLevelDropdownSettings: any = {};
  public runningSportEnable: any;
  public trackCategoryArray: any[] = [];
  /** Athletic: Running track categories from individual/v1/getcoachfilter (e.g. ["120","600"]). */
  private athleticRunningTrackCategoryFromApi: string[] = [];
  /** individual_player + athletic/taekwondo: educationLevel _id from getcoachfilter (not lists API). */
  private activitiesCoachFilterEducationLevelId: string | null = null;
  /** Persist last educationLevel used by school/v1/activities, so field list stays consistent across navigation. */
  private lastActivitiesEduStorageKey(): string {
    const sport = String(this.sportsTypeByStorage || '').toLowerCase() || 'unknown';
    const league = String(this.getFieldListLeagueType?.() || this.selectedTab || 'GENERAL').toUpperCase();
    const g = this.effectiveEducationFilterGender?.() || '';
    const gender = (g === 'boy' || g === 'girl') ? g : (this.userData?.gender === 'girl' ? 'girl' : 'boy');
    return `activities:lastEducationLevel:${sport}:${league}:${gender}`;
  }

  private persistLastActivitiesEducationLevelId(rawEdu: any): void {
    try {
      const id = this.normalizeEducationId(rawEdu);
      if (!id) return;
      this.storageService.setItem(this.lastActivitiesEduStorageKey(), id);
    } catch {
      // ignore
    }
  }

  private readLastActivitiesEducationLevelId(): string | null {
    try {
      const id = String(this.storageService.getItem(this.lastActivitiesEduStorageKey()) || '').trim();
      return id || null;
    } catch {
      return null;
    }
  }
  public sportName: any = '';
  /** Weight categories from individual/v1/filters (Taekwondo, when education level selected). */
  public weightCategoryListFromApi: any[] = [];
  /** Belt colors from individual/v1/filters (Taekwondo, when education level selected). */
  public beltColorsListFromApi: any[] = [];
  public authType: any;
  public role_type: any;
  public userRole: any;
  public playerArray: any[] = [];

  // Constructor
  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,

    private fb: FormBuilder,
    private sharedFilters: SharedFiltersService,
    private leagueScopeService: LeagueScopeService,
    private translate: TranslateService) {
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
    console.log("this.userRole", this.userRole);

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
        this.api.currentLanguage == "en"
          ? "No data available"
          : "لا توجد بيانات متاحة",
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
      sportName: [''],
      trackCategory: [[]],
      weightCategory: [''],
      beltLevel: [''],
      playerId: [''],
      /** ELITE tab + isEliteMatchCommissioner[sport]: filter activities/education lists by selected gender */
      activitiesEliteGender: [''],
    });
    this.winnerForm = this.fb.group({
      selectedWinnerTeamId: [''],
      winReason: [''],
    });
    this.athleticHeatForm = this.fb.group({
      lanes: this.fb.array([]),
    });
  }

  get athleticHeatLanes(): FormArray {
    return this.athleticHeatForm.get('lanes') as FormArray;
  }

  /**
   * Sequential labels for athletic heat rows (UI only). Real `playerId` stays on each form row for the API.
   * English: Player A … Player Z, then Player 27…
   */
  getAthleticHeatPlayerTitle(index: number): string {
    if (index < 0) return '';
    return this.getAthleticPlayerLabelForMatchData(this.selectedGameData, index);
  }

  /** Player display label for an athletic match row (same logic as heat popup, any match object). */
  getAthleticPlayerLabelForMatchData(matchData: any, index: number): string {
    if (index < 0 || !matchData) return '';
    try {
      const players = Array.isArray(matchData?.players)
        ? matchData.players
        : Array.isArray(matchData?.teamMatches?.[0]?.players)
          ? matchData.teamMatches[0].players
          : [];
      const row = players[index];
      const detail =
        row?.playerInfo ||
        row?.playerDetail ||
        row?.playerADetail ||
        row?.playerBDetail ||
        row;
      const raw = this.getLocalizedIndividualPlayerRawName(detail);
      if (raw) {
        return this.api.fixTeamName(raw) || raw;
      }
    } catch (e) {
      // ignore
    }
    if (this.api.currentLanguage === 'en') {
      if (index < 26) {
        return `Player ${String.fromCharCode(65 + index)}`;
      }
      return `Player ${index + 1}`;
    }
    const arSeq = [
      'أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي', 'ك', 'ل', 'م', 'ن', 'س', 'ع', 'ف', 'ص', 'ق', 'ر', 'ش', 'ت', 'ث', 'خ', 'ذ', 'ض'
    ];
    if (index < arSeq.length) {
      return `اللاعب ${arSeq[index]}`;
    }
    return `اللاعب ${index + 1}`;
  }

  private athleticRunningTimeSortKey(p: any): number {
    const v = Number(p?.running_time);
    // IMPORTANT: For ranking / "top 3" we treat 0 as "no time entered" (API sometimes uses 0 as placeholder).
    // View Result popup can still render 0 as 00:00:00 explicitly.
    return isFinite(v) && v > 0 ? v : Number.POSITIVE_INFINITY;
  }

  /** Shot put / long jump: higher `distance` ranks better (decimal meters, same encoding as game-schedule). */
  private athleticDistanceRankingKey(p: any): number {
    const v = Number(p?.distance);
    if (!isFinite(v) || v < 0) {
      return Number.NEGATIVE_INFINITY;
    }
    return v;
  }

  /** Canonical athletic sport id from match row (running | long jump | shot put | ''). */
  getAthleticMatchSportNameKey(matchData: any): string {
    const raw =
      matchData?.sportName ??
      matchData?.sport_name ??
      matchData?.subSport ??
      matchData?.sub_sport ??
      '';
    return this.normalizeAthleticSportNameKey(raw);
  }

  /** True for field events that use M + CM inputs instead of time (individual athletic only). */
  isAthleticDistanceFieldSport(matchData: any): boolean {
    const k = this.getAthleticMatchSportNameKey(matchData);
    return k === 'long jump' || k === 'shot put';
  }

  private formatAthleticDistanceRankDisplay(distance: any): string {
    const n = Number(distance);
    if (!isFinite(n) || n < 0) {
      return '--';
    }
    const totalCentimeters = n >= 100 && Number.isInteger(n) ? Math.round(n) : Math.round(n * 100);
    const meters = Math.floor(totalCentimeters / 100);
    const centimeters = Math.abs(totalCentimeters % 100);
    return `${String(meters).padStart(2, '0')}:${String(centimeters).padStart(2, '0')}`;
  }

  /** Group #n and localized sub-sport for list cards and add/view result header (Figma). */
  getAthleticGroupSportHeading(matchData: any): string {
    const groupWord = this.translate.instant('LEAGUE.ATHLETICS_GROUP_LABEL');
    const numRaw =
      matchData?.groupNumber ??
      matchData?.group_number ??
      matchData?.groupNo ??
      matchData?.heatNumber ??
      matchData?.heat_number;
    const num = numRaw != null && String(numRaw).trim() !== '' ? String(numRaw).trim() : '';
    const sport = this.getAthleticSubSportDisplay(matchData);
    const sep = ' - ';
    if (num) {
      return `${groupWord} #${num}${sep}${sport}`;
    }
    return `${groupWord}${sep}${sport}`;
  }

  /**
   * Education / age category for the match (from list or GET-by-id payload).
   */
  getAthleticMatchEducationCategoryDisplay(data: any): string {
    if (!data) {
      return '--';
    }
    const isEn = this.api.currentLanguage === 'en';
    const pick = (o: any): string => {
      if (o == null || typeof o !== 'object') {
        return '';
      }
      const primary = isEn ? (o.admin_en ?? o.en) : (o.admin_ar ?? o.ar);
      const s = primary != null ? String(primary).trim() : '';
      if (s) {
        return this.api.fixTeamName(s) || s;
      }
      return '';
    };
    for (const k of ['educationLevelDetail', 'educationLevel_Info', 'educationLevel_info', 'educationLevelInfo']) {
      const v = pick((data as any)[k]);
      if (v) {
        return v;
      }
    }
    const g = data?.leagueInfo?.gender;
    if (g === 'boy' && Array.isArray(data?.levelmale) && data.levelmale[0]) {
      const v = pick(data.levelmale[0]);
      if (v) {
        return v;
      }
    }
    if (g === 'girl' && Array.isArray(data?.levelfemale) && data.levelfemale[0]) {
      const v = pick(data.levelfemale[0]);
      if (v) {
        return v;
      }
    }
    const tm0 = data?.teamMatches?.[0];
    if (tm0 && tm0 !== data) {
      for (const k of ['educationLevelDetail', 'educationLevel_Info', 'educationLevel_info']) {
        const v = pick((tm0 as any)[k]);
        if (v) {
          return v;
        }
      }
    }
    return '--';
  }

  /** Running only: track distance label (60m, 120m, …) from match payload. */
  getAthleticRunningTrackDistanceDisplay(data: any): string {
    if (!data || this.getAthleticMatchSportNameKey(data) !== 'running') {
      return '--';
    }
    return this.getAthleticCategoryDisplay(data);
  }

  shouldShowAthleticRunningTrackDistanceRow(data: any): boolean {
    const d = this.getAthleticRunningTrackDistanceDisplay(data);
    return d !== '' && d !== '--';
  }

  /**
   * Athletics My Activities card: top 3 — by time (running) or by distance desc (shot put / long jump).
   */
  getAthleticCardTopThree(data: any): Array<{ rank: number; playerLabel: string; timeDisplay: string }> {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic' || !data?.isResultAdded) {
      return [];
    }
    const raw = Array.isArray(data?.players)
      ? data.players
      : Array.isArray(data?.teamMatches?.[0]?.players)
        ? data.teamMatches[0].players
        : [];
    if (!raw.length) {
      return [];
    }
    const withIdx = raw.map((p: any, i: number) => ({ ...p, _laneIndex: i }));
    const distMode = this.isAthleticDistanceFieldSport(data);
    const sorted = [...withIdx].sort((a, b) => {
      if (distMode) {
        const ka = this.athleticDistanceRankingKey(a);
        const kb = this.athleticDistanceRankingKey(b);
        if (kb !== ka) {
          return kb - ka;
        }
        return (a._laneIndex ?? 0) - (b._laneIndex ?? 0);
      }
      const ka = this.athleticRunningTimeSortKey(a);
      const kb = this.athleticRunningTimeSortKey(b);
      if (ka !== kb) {
        return ka - kb;
      }
      return (a._laneIndex ?? 0) - (b._laneIndex ?? 0);
    });
    const finishers = distMode
      ? sorted.filter((p) => this.athleticDistanceRankingKey(p) > Number.NEGATIVE_INFINITY)
      : sorted.filter((p) => this.athleticRunningTimeSortKey(p) !== Number.POSITIVE_INFINITY);
    return finishers.slice(0, 3).map((p, i) => ({
      rank: i + 1,
      playerLabel: this.getAthleticPlayerLabelForMatchData(data, p._laneIndex ?? 0),
      timeDisplay: distMode
        ? this.formatAthleticDistanceRankDisplay(p.distance)
        : this.formatAthleticRunningTimeDisplay(p.running_time),
    }));
  }

  /** When true, game card shows ranking-based top 3 instead of a single winner (lead / team columns). */
  shouldShowAthleticRankingCardLayout(data: any): boolean {
    return this.getAthleticCardTopThree(data).length > 0;
  }

  /**
   * Normalize `individual/v1/getTeamMatchById` response to one match (includes `players[]` with nested details).
   */
  private extractIndividualMatchFromGetTeamByIdResponse(res: any, matchId: string): any | null {
    const raw = res?.data;
    if (raw == null) {
      return null;
    }
    if (Array.isArray(raw)) {
      const byId = raw.find((m: any) => m && (m._id === matchId || m.id === matchId));
      return byId || raw[0] || null;
    }
    if (typeof raw === 'object') {
      if (raw.match && typeof raw.match === 'object') {
        return raw.match;
      }
      if (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)) {
        const inner = raw.data as any;
        if (Array.isArray(inner.players)) {
          return inner;
        }
      }
      if (Array.isArray(raw.players)) {
        return raw;
      }
      if (raw._id === matchId || raw.id === matchId) {
        return raw;
      }
      if (Array.isArray(raw.teamMatches) && raw.teamMatches[0]) {
        return raw.teamMatches[0];
      }
    }
    return null;
  }

  /**
   * Resolve a string `playerId` from API shapes (id string, nested `{ _id }`, `playerInfo`).
   * Avoids `String(object)` → "[object Object]" so each lane maps to a distinct player on save.
   */
  private normalizeIndividualPlayerId(raw: any): string {
    if (raw == null || raw === '') {
      return '';
    }
    if (typeof raw === 'string' || typeof raw === 'number') {
      const s = String(raw).trim();
      return s === '[object Object]' ? '' : s;
    }
    if (typeof raw === 'object') {
      const nested =
        raw._id ?? raw.id ?? raw.playerId ?? raw.playerInfo?.playerId ?? raw.playerInfo?._id;
      return this.normalizeIndividualPlayerId(nested);
    }
    return '';
  }

  private readonly athleticSubmittedStatsStorageKeyPrefix = 'individualAthleticPlayerStats_v1_';

  /** When GET returns the same running_time for every player, overlay last successful addResult payload (session). */
  private cacheAthleticSubmittedPlayerStats(matchId: string, playerStats: any[]): void {
    if (!matchId || !Array.isArray(playerStats) || playerStats.length === 0) {
      return;
    }
    try {
      sessionStorage.setItem(
        this.athleticSubmittedStatsStorageKeyPrefix + matchId,
        JSON.stringify({ savedAt: Date.now(), playerStats })
      );
    } catch {
      /* ignore quota / private mode */
    }
  }

  private shouldMergeAthleticSubmittedStatsOverlay(players: any[]): boolean {
    if (!Array.isArray(players) || players.length < 2) {
      return false;
    }
    const times = players.map((p) => Number(p?.running_time));
    if (!times.every((t) => isFinite(t) && t >= 0)) {
      return false;
    }
    const first = times[0];
    return times.every((t) => t === first);
  }

  /**
   * Merge cached per-player stats (by playerId) when API duplicates one time across all rows.
   */
  private mergeAthleticSubmittedPlayerStatsIntoMatch(matchData: any): any {
    if (!matchData?._id || this.sportsTypeByStorage !== 'athletic') {
      return matchData;
    }
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(this.athleticSubmittedStatsStorageKeyPrefix + matchData._id);
    } catch {
      return matchData;
    }
    if (!raw) {
      return matchData;
    }
    let parsed: { playerStats?: any[] };
    try {
      parsed = JSON.parse(raw);
    } catch {
      return matchData;
    }
    const stats = parsed?.playerStats;
    if (!Array.isArray(stats) || stats.length === 0) {
      return matchData;
    }

    const cacheTimes = stats.map((s) => Number(s?.running_time));
    const cacheHasDistinctTimes =
      cacheTimes.length >= 2 &&
      cacheTimes.every((t) => isFinite(t)) &&
      new Set(cacheTimes).size > 1;

    const players = Array.isArray(matchData.players)
      ? matchData.players
      : Array.isArray(matchData?.teamMatches?.[0]?.players)
        ? matchData.teamMatches[0].players
        : null;
    if (
      !players ||
      players.length === 0 ||
      !this.shouldMergeAthleticSubmittedStatsOverlay(players) ||
      !cacheHasDistinctTimes
    ) {
      return matchData;
    }

    const byId = new Map<string, any>();
    for (const s of stats) {
      const id = this.normalizeIndividualPlayerId(s?.playerId);
      if (id) {
        byId.set(id, s);
      }
    }
    if (byId.size === 0) {
      return matchData;
    }

    const mergeRow = (p: any) => {
      const id = this.normalizeIndividualPlayerId(p?.playerId ?? p?._id ?? p?.playerInfo?.playerId);
      const s = id ? byId.get(id) : undefined;
      if (!s || typeof s.running_time !== 'number') {
        return p;
      }
      return {
        ...p,
        running_time: s.running_time,
        ...(typeof s.distance === 'number' ? { distance: s.distance } : {}),
        ...(typeof s.rank === 'number' ? { rank: s.rank } : {}),
        ...(typeof s.iswin === 'boolean' ? { iswin: s.iswin } : {}),
      };
    };

    if (Array.isArray(matchData.players)) {
      return { ...matchData, players: matchData.players.map(mergeRow) };
    }
    const tm = [...(matchData.teamMatches || [])];
    if (tm[0] && Array.isArray(tm[0].players)) {
      tm[0] = { ...tm[0], players: tm[0].players.map(mergeRow) };
      return { ...matchData, teamMatches: tm };
    }
    return matchData;
  }

  /**
   * Store athletic MIN / SC / MS (each 0–59) as one integer `running_time`:
   * `minutes * 60 * 1000 + seconds * 1000 + msField` — the value is a packed time token (not wall-clock ms).
   */
  private encodeAthleticMinSecMsToRunningTime(min: number, sec: number, msField: number): number {
    const m = Math.min(59, Math.max(0, Math.floor(min)));
    const s = Math.min(59, Math.max(0, Math.floor(sec)));
    const x = Math.min(59, Math.max(0, Math.floor(msField)));
    return m * 60 * 1000 + s * 1000 + x;
  }

  /**
   * Inverse of {@link encodeAthleticMinSecMsToRunningTime}. Non-integers are treated as seconds (legacy).
   */
  private decodeRunningTimeToAthleticParts(
    runningTime: any
  ): { min: number; sec: number; ms: number } | null {
    if (runningTime === undefined || runningTime === null || runningTime === '') {
      return null;
    }
    const n = Number(runningTime);
    if (!isFinite(n) || n < 0) {
      return null;
    }
    if (n === 0) {
      return { min: 0, sec: 0, ms: 0 };
    }
    let totalMs = Math.round(n);
    if (!Number.isInteger(Number(runningTime))) {
      totalMs = Math.round(n * 1000);
    }
    let rem = totalMs;
    const minutes = Math.floor(rem / (60 * 1000));
    rem = rem % (60 * 1000);
    const seconds = Math.floor(rem / 1000);
    const msField = rem % 1000;
    return {
      min: Math.min(59, Math.max(0, minutes)),
      sec: Math.min(59, Math.max(0, seconds)),
      ms: Math.min(59, Math.max(0, msField)),
    };
  }

  /** Two-digit strings 00–59 for form controls (matches Add/Edit inputs). */
  private athleticPartsToPaddedFormStrings(parts: {
    min: number;
    sec: number;
    ms: number;
  }): { min: string; sec: string; ms: string } {
    const p2 = (v: number) =>
      String(Math.min(59, Math.max(0, Math.floor(v)))).padStart(2, '0');
    return { min: p2(parts.min), sec: p2(parts.sec), ms: p2(parts.ms) };
  }

  /**
   * Split `running_time` into MIN / SC / MS for the form — must match {@link submitAthleticHeatResult} encoding.
   */
  private splitRunningTimeForForm(runningTime: any): { min: string; sec: string; ms: string } {
    const parts = this.decodeRunningTimeToAthleticParts(runningTime);
    if (!parts) {
      return { min: '', sec: '', ms: '' };
    }
    return this.athleticPartsToPaddedFormStrings(parts);
  }

  /** View Result: same `MM:SS:MS` two-digit segments as Add/Edit (SC = seconds, MS = sub-second field 0–59). */
  private formatAthleticRunningTimeDisplay(runningTime: any): string {
    const parts = this.decodeRunningTimeToAthleticParts(runningTime);
    if (!parts) {
      return '--';
    }
    const { min, sec, ms } = this.athleticPartsToPaddedFormStrings(parts);
    return `${min}:${sec}:${ms}`;
  }

  /** MIN / SC / MS: digits only, max 2 chars, numeric range 0–59 (while typing). */
  private sanitizeAthleticHeatTwoDigit059(raw: string): string {
    const digits = (raw ?? '').toString().replace(/\D/g, '').slice(0, 2);
    if (digits === '') return '';
    if (digits.length === 1) {
      const n = parseInt(digits, 10);
      return isNaN(n) ? '' : digits;
    }
    const n = parseInt(digits, 10);
    if (isNaN(n)) return '';
    if (n > 59) return '59';
    return digits;
  }

  /** M / CM (shot put, long jump): digits only, max 2 chars, 0–99. */
  private sanitizeAthleticHeatTwoDigit099(raw: string): string {
    const digits = (raw ?? '').toString().replace(/\D/g, '').slice(0, 2);
    if (digits === '') return '';
    if (digits.length === 1) {
      const n = parseInt(digits, 10);
      return isNaN(n) ? '' : digits;
    }
    const n = parseInt(digits, 10);
    if (isNaN(n)) return '';
    if (n > 99) return '99';
    return digits;
  }

  /**
   * Decode API `distance` (decimal meters or integer centimeters when ≥100) to two-digit M / CM strings.
   */
  private splitDistanceForForm(distance: any): { m: string; cm: string } {
    if (distance === undefined || distance === null || distance === '') {
      return { m: '', cm: '' };
    }
    const n = Number(distance);
    if (!isFinite(n) || n < 0) {
      return { m: '', cm: '' };
    }
    const totalCentimeters = n >= 100 && Number.isInteger(n) ? Math.round(n) : Math.round(n * 100);
    const meters = Math.min(99, Math.floor(totalCentimeters / 100));
    const centimeters = Math.min(99, Math.abs(totalCentimeters % 100));
    return {
      m: String(meters).padStart(2, '0'),
      cm: String(centimeters).padStart(2, '0'),
    };
  }

  onAthleticHeatTimePartInput(rowIndex: number, field: 'min' | 'sec' | 'ms', event: Event): void {
    const input = event.target as HTMLInputElement;
    const next = this.sanitizeAthleticHeatTwoDigit059(input.value);
    const ctrl = this.athleticHeatLanes.at(rowIndex)?.get(field);
    ctrl?.setValue(next, { emitEvent: false });
    if (input.value !== next) {
      input.value = next;
    }

    if (next.length === 2 && (field === 'min' || field === 'sec')) {
      const row = input.closest('.athletic-heat-row');
      const timeInputs = row?.querySelectorAll<HTMLInputElement>('.athletic-time-input');
      if (!timeInputs || timeInputs.length < 3) {
        return;
      }
      const targetIndex = field === 'min' ? 1 : 2;
      const target = timeInputs[targetIndex];
      if (!target) {
        return;
      }
      setTimeout(() => {
        target.focus();
        target.select();
      }, 0);
    }
  }

  onAthleticHeatDistancePartInput(
    rowIndex: number,
    field: 'distM' | 'distCm',
    event: Event
  ): void {
    const input = event.target as HTMLInputElement;
    const next = this.sanitizeAthleticHeatTwoDigit099(input.value);
    const ctrl = this.athleticHeatLanes.at(rowIndex)?.get(field);
    ctrl?.setValue(next, { emitEvent: false });
    if (input.value !== next) {
      input.value = next;
    }
    if (next.length === 2 && field === 'distM') {
      const row = input.closest('.athletic-heat-row');
      const distInputs = row?.querySelectorAll<HTMLInputElement>('.athletic-dist-input');
      const target = distInputs?.[1];
      if (target) {
        setTimeout(() => {
          target.focus();
          target.select();
        }, 0);
      }
    }
  }

  private buildAthleticHeatLanesFromActivity(data: any): void {
    const arr = this.athleticHeatLanes;
    arr.clear();
    const players = Array.isArray(data?.players)
      ? data.players
      : Array.isArray(data?.teamMatches?.[0]?.players)
        ? data.teamMatches[0].players
        : [];
    const distMode = this.isAthleticDistanceFieldSport(data);
    players.forEach((p: any) => {
      let min = '';
      let sec = '';
      let ms = '';
      let distM = '';
      let distCm = '';
      if (distMode) {
        const df = this.splitDistanceForForm(p?.distance);
        const blankDist =
          df.m === '00' && df.cm === '00'
            ? { m: '', cm: '' }
            : df;
        distM = this.sanitizeAthleticHeatTwoDigit099(blankDist.m);
        distCm = this.sanitizeAthleticHeatTwoDigit099(blankDist.cm);
      } else {
        const t = this.splitRunningTimeForForm(p?.running_time);
        const blank =
          t.min === '00' && t.sec === '00' && t.ms === '00'
            ? { min: '', sec: '', ms: '' }
            : t;
        min = this.sanitizeAthleticHeatTwoDigit059(blank.min);
        sec = this.sanitizeAthleticHeatTwoDigit059(blank.sec);
        ms = this.sanitizeAthleticHeatTwoDigit059(blank.ms);
      }
      arr.push(
        this.fb.group({
          playerId: [
            this.normalizeIndividualPlayerId(p?.playerId ?? p?._id ?? p?.playerInfo?.playerId),
          ],
          min: [min],
          sec: [sec],
          ms: [ms],
          distM: [distM],
          distCm: [distCm],
        })
      );
    });
  }

  openAthleticHeatResultPopup(template: any, data: any, isEdit = false): void {
    this.athleticEditWasApproved =
      !!isEdit && String(data?.resultStatus || '').toLowerCase() === 'approved';
    this.athleticHeatResultIsEdit = !!isEdit;
    const merged = this.mergeAthleticSubmittedPlayerStatsIntoMatch(data);
    this.selectedGameData = merged;
    this.buildAthleticHeatLanesFromActivity(merged);
    this.api.showModal(template, 'dialog-centered', true);
  }

  /** `players[]` or nested `teamMatches[0].players` (whichever has rows). */
  private getAthleticPlayersArrayFromMatchData(d: any): any[] {
    if (!d) return [];
    if (Array.isArray(d.players) && d.players.length) {
      return d.players;
    }
    if (Array.isArray(d?.teamMatches?.[0]?.players) && d.teamMatches[0].players.length) {
      return d.teamMatches[0].players;
    }
    return [];
  }

  private athleticPlayersByNormalizedId(rows: any[]): Map<string, any> {
    const m = new Map<string, any>();
    for (const p of rows) {
      const id = this.normalizeIndividualPlayerId(p?.playerId ?? p?._id ?? p?.playerInfo?.playerId);
      if (id) {
        m.set(id, p);
      }
    }
    return m;
  }

  private mergeAthleticLanePlayerRow(base: any, overlay: any): any {
    if (!overlay) {
      return { ...base };
    }
    const out = { ...base, ...overlay };
    if (!Object.prototype.hasOwnProperty.call(overlay, 'running_time')) {
      out.running_time = base?.running_time;
    }
    if (!Object.prototype.hasOwnProperty.call(overlay, 'distance')) {
      out.distance = base?.distance;
    }
    return out;
  }

  /**
   * View Result must list every participant. GET-by-id sometimes returns fewer `players[]` than the
   * activities list card; keep the longer roster and overlay times/details from the other source.
   */
  private buildFullAthleticRosterForView(cardData: any, apiMatch: any | null): any[] {
    const list = this.getAthleticPlayersArrayFromMatchData(cardData);
    const api = apiMatch ? this.getAthleticPlayersArrayFromMatchData(apiMatch) : [];
    if (!list.length && !api.length) {
      return [];
    }
    const base = list.length >= api.length ? list : api;
    const other = list.length >= api.length ? api : list;
    const byId = this.athleticPlayersByNormalizedId(other);
    return base.map((p) => {
      const id = this.normalizeIndividualPlayerId(p?.playerId ?? p?._id ?? p?.playerInfo?.playerId);
      const o = id ? byId.get(id) : undefined;
      return this.mergeAthleticLanePlayerRow(p, o);
    });
  }

  /** Write unified `players[]` onto the match object (top-level or first teamMatch). */
  private applyAthleticPlayersToMatchPayload(matchData: any, players: any[]): any {
    if (!matchData || !Array.isArray(players)) {
      return matchData;
    }
    if (Array.isArray(matchData.players)) {
      return { ...matchData, players: [...players] };
    }
    const tm = Array.isArray(matchData.teamMatches) ? [...matchData.teamMatches] : [];
    if (tm.length > 0 && tm[0]) {
      tm[0] = { ...tm[0], players: [...players] };
      return { ...matchData, teamMatches: tm };
    }
    return { ...matchData, players: [...players] };
  }

  /** Read-only GROUP Ranking for athletic matches with saved `players[].running_time`. */
  private buildAthleticViewRankingRowsFromMatch(matchData: any): void {
    const raw = this.getAthleticPlayersArrayFromMatchData(matchData);
    const withIdx = raw.map((p: any, i: number) => ({ ...p, _laneIndex: i }));
    const distMode = this.isAthleticDistanceFieldSport(matchData);
    const sorted = [...withIdx].sort((a, b) => {
      if (distMode) {
        const ka = this.athleticDistanceRankingKey(a);
        const kb = this.athleticDistanceRankingKey(b);
        if (kb !== ka) {
          return kb - ka;
        }
        return (a._laneIndex ?? 0) - (b._laneIndex ?? 0);
      }
      const ka = this.athleticRunningTimeSortKey(a);
      const kb = this.athleticRunningTimeSortKey(b);
      if (ka !== kb) {
        return ka - kb;
      }
      return (a._laneIndex ?? 0) - (b._laneIndex ?? 0);
    });
    this.athleticViewRankingRows = sorted.map((p, idx) => ({
      rank: idx + 1,
      playerLabel: this.getAthleticPlayerLabelForMatchData(matchData, p._laneIndex ?? 0),
      timeDisplay: distMode
        ? this.athleticDistanceRankingKey(p) === Number.NEGATIVE_INFINITY
          ? '--'
          : this.formatAthleticDistanceRankDisplay(p.distance)
        : this.athleticRunningTimeSortKey(p) === Number.POSITIVE_INFINITY
          ? Number(p?.running_time) === 0
            ? this.formatAthleticRunningTimeDisplay(0)
            : '--'
          : this.formatAthleticRunningTimeDisplay(p.running_time),
    }));
  }

  openAthleticViewResultPopup(template: any, data: any): void {
    this.selectedGameData = data;
    const matchId = data?._id;

    const applyAndOpen = (matchData: any) => {
      if (matchData) {
        this.selectedGameData = this.mergeAthleticSubmittedPlayerStatsIntoMatch(matchData);
      }
      this.buildAthleticViewRankingRowsFromMatch(this.selectedGameData);
      this.api.showModal(template, 'dialog-centered', true);
    };

    if (!matchId) {
      applyAndOpen(data);
      return;
    }

    const obj: any = { matchId };
    this.api.getData(this.api.apiUrl.individualGetTeamMatchById, obj).subscribe(
      (res: any) => {
        const match = this.extractIndividualMatchFromGetTeamByIdResponse(res, matchId);
        if (!match) {
          applyAndOpen(data);
          return;
        }
        let merged: any = { ...data, ...match };
        if (this.sportsTypeByStorage === 'athletic') {
          const fullPlayers = this.buildFullAthleticRosterForView(data, match);
          if (fullPlayers.length > 0) {
            merged = this.applyAthleticPlayersToMatchPayload(merged, fullPlayers);
          }
        }
        applyAndOpen(merged);
      },
      () => applyAndOpen(data)
    );
  }

  onEditAthleticResultFromView(editTemplate: any): void {
    this.api.hideModal();
    this.openAthleticHeatResultPopup(editTemplate, this.selectedGameData, true);
  }

  /** Fallback when `players` row is missing playerId (older payloads). */
  private getAthleticPlayerIdForLane(index: number, d: any): string | null {
    const fromForm = this.normalizeIndividualPlayerId(
      this.athleticHeatLanes.at(index)?.get('playerId')?.value
    );
    if (fromForm) {
      return fromForm;
    }
    if (!d) return null;
    const lists = [d.players, d.participants, d.heatParticipants, d.groupAthletes, d.data, d.matchAthletes];
    for (const list of lists) {
      if (Array.isArray(list) && list[index]) {
        const p = list[index];
        const id = p?.playerId ?? p?._id ?? p?.playerInfo?.playerId;
        const normalized = this.normalizeIndividualPlayerId(id);
        if (normalized) return normalized;
      }
    }
    const pair = [d.playerId_a, d.playerId_b];
    if (index < 2 && pair[index]) {
      return this.normalizeIndividualPlayerId(pair[index]) || null;
    }
    return null;
  }

  canSubmitAthleticHeat(): boolean {
    const lanes = this.athleticHeatLanes;
    const distMode = this.isAthleticDistanceFieldSport(this.selectedGameData);
    const partOkTime = (s: string): boolean => {
      const t = (s ?? '').toString().trim();
      if (!t || t.length > 2 || !/^\d{1,2}$/.test(t)) return false;
      const n = parseInt(t, 10);
      return !isNaN(n) && n >= 0 && n <= 59;
    };
    const partOkDist = (s: string): boolean => {
      const t = (s ?? '').toString().trim();
      if (!t || t.length > 2 || !/^\d{1,2}$/.test(t)) return false;
      const n = parseInt(t, 10);
      return !isNaN(n) && n >= 0 && n <= 99;
    };
    for (let i = 0; i < lanes.length; i++) {
      const g = lanes.at(i);
      if (distMode) {
        const dm = (g.get('distM')?.value ?? '').toString().trim();
        const dcm = (g.get('distCm')?.value ?? '').toString().trim();
        if (!partOkDist(dm) || !partOkDist(dcm)) return false;
      } else {
        const min = (g.get('min')?.value ?? '').toString().trim();
        const sec = (g.get('sec')?.value ?? '').toString().trim();
        const ms = (g.get('ms')?.value ?? '').toString().trim();
        if (!partOkTime(min) || !partOkTime(sec) || !partOkTime(ms)) return false;
      }
    }
    return lanes.length > 0;
  }



  ngOnInit(): void {
    // Same order as internal My Activities: staticMessages first (gender dropdown policy).
    this.fetchStaticMessages();
    this.getProfile();

    try {
      this.authType = JSON.parse(this.storageService.getItem('auth-user') || '{}');
    } catch {
      this.authType = {};
    }
    try {
      this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    } catch {
      this.role_type = {};
    }
    this.userRole = this.role_type?.role;
    this.userData = this.storageService.getUser();
    // Ensure sportType is available before applying Home-cached default tab.
    if (!this.sportsTypeByStorage) {
      this.sportsTypeByStorage = this.storageService.getItem('type');
    }
    this.applyDefaultSelectedTabFromHomeLeagueTypeCacheIfNeeded();
    try {
      const snRaw = localStorage.getItem('sportName');
      this.sportName = snRaw ? JSON.parse(snRaw) : null;
    } catch {
      this.sportName = null;
    }
    this.getAthleticCategoryDropdown();
    // Normalize stored educationLevel so APIs always receive the actual id (not an index like "6").
    this.educationLevel_Storage = this.normalizeEducationId(this.userData?.educationLevel?.[0]);
    // If role is individual_player, bypass getPlayersData API for athletic/taekwondo.
    const sportLcInit = String(this.sportsTypeByStorage || '').toLowerCase();
    if (!(this.userData?.role === 'individual_player' && (sportLcInit === 'athletic' || sportLcInit === 'taekwondo'))) {
      this.getPlayersList();
    }
    // initialize female education visibility based on stored user gender and role
    this.showFemaleEducationFilter = (this.userData?.gender === 'girl');
    // City/Regional sub-stage: init from localStorage (subLeagueType_Knockout_Flow)
    const storedSubLeague = this.storageService.getItem('subLeagueType_Knockout_Flow');
    if (storedSubLeague === 'KNOCKOUT') {
      this.selectedCitySubLeagueType = storedSubLeague;
    }
    // Subscribe to shared filters from HomeComponent and other pages
    this.subscriptions.push(
      this.sharedFilters.filters$.subscribe((filters) => {
        if (!filters) return;
        // Mark that filters were received from Home and cache them
        this.filtersFromHome = true;
        this.sharedFiltersCache = filters;
        // Patch subEduAdminId directly (mat-select stores id)
        if (filters.subEduAdminId !== undefined) {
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

        // NOTE: getPlayersData must be called only after `activityFilterObj` is saved
        // (so educationLevel matches school/v1/activities). We trigger it from getSchoolLeagueActivities().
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
          // Apply subEduAdminId if present
          if (parsed.subEduAdminId !== undefined) {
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
    this.syncTopNavEliteCommissionerContext();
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
    const shouldWaitForSubEduAdmin = this.userData?.role === 'sela_reg_co' && this.sportsTypeByStorage === 'football';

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
        this.persistLastActivitiesEducationLevelId(payload?.educationLevel);
        this.activitiesCalledOnInit = true;
        this.getOngoingGames(payload);
        this.getUpcomingGames(payload);
        this.getCompletedGames(payload);
      }
    } catch (err) {
      // ignore
    }
  }


  getPlayersList() {
    const sportLc = String(this.sportsTypeByStorage || '').toLowerCase();
    if (sportLc !== 'athletic' && sportLc !== 'taekwondo') {
      return;
    }

    let educationLevelFromActivitiesPayload: string | null = null;
    let leagueIdFromActivitiesPayload: string | null = null;
    try {
      const saved = this.storageService.getItem('activityFilterObj');
      if (saved) {
        const parsed = JSON.parse(saved);
        educationLevelFromActivitiesPayload = this.normalizeEducationId(parsed?.educationLevel);
        const lid = parsed?.leagueId || parsed?.league?._id || parsed?._id;
        leagueIdFromActivitiesPayload = lid ? String(lid) : null;
      }
    } catch (_e) {
      // ignore
    }

    // Gate: if we don't yet have the same educationLevel as activities, skip (avoids wrong first-time calls).
    if (!educationLevelFromActivitiesPayload) {
      return;
    }

    const obj: any = {};
    obj.pageNo = this.playersDataPageNo || 1;
    obj.lang = this.api.currentLanguage || 'en';
    obj.sportType = this.sportsTypeByStorage;
    obj.leagueType = this.selectedTab;

    const sub = this.getSubLeagueTypeForApi();
    if (sub) obj.subLeagueType = sub;

    // leagueId: prefer activityFilterObj, else shared filters cache (Home), else skip.
    if (leagueIdFromActivitiesPayload) obj.leagueId = leagueIdFromActivitiesPayload;
    if (!obj.leagueId) {
      const fromHome = this.sharedFiltersCache?.leagueId || this.sharedFiltersCache?._id;
      if (fromHome) obj.leagueId = String(fromHome);
    }
    obj.educationLevel = educationLevelFromActivitiesPayload;

    let sportName = '';
    let trackCategory = '';
    let weightCategroy = '';
    if (sportLc === 'athletic') {
      sportName = this.getSelectedSportNameId();
      if (sportName) obj.sportName = sportName;
      trackCategory = this.getSelectedTrackCategory();
      if (trackCategory) obj.trackCategory = trackCategory;
    } else if (sportLc === 'taekwondo') {
      // As requested: send sportName=taekwondo and weightCategroy from filter.
      obj.sportName = 'taekwondo';
      sportName = 'taekwondo';
      const wRaw = this.form.get('weightCategory')?.value;
      const w = Array.isArray(wRaw) ? wRaw[0] : wRaw;
      const wid = w && (w.id ?? w._id ?? w.weightCategroy ?? w.weightCategory ?? w);
      weightCategroy = wid != null ? String(wid).trim() : '';
      if (weightCategroy) obj.weightCategroy = weightCategroy;
    }
    const g = (this.userData?.gender || '').toString().toLowerCase();
    if (g) obj.gender = g;

    // Running requires trackCategory; don't hit until selected.
    if (sportLc === 'athletic' && sportName === 'running' && !trackCategory) {
      return;
    }
    // Taekwondo requires weight; don't hit until selected.
    if (sportLc === 'taekwondo' && !weightCategroy) {
      return;
    }

    const key = [
      obj.pageNo,
      obj.lang,
      obj.sportType,
      obj.leagueType,
      obj.subLeagueType,
      obj.leagueId || '',
      obj.educationLevel || '',
      obj.sportName || '',
      obj.trackCategory || '',
      obj.weightCategroy || '',
      obj.gender || '',
    ].join('|');
    if (this.playersDataInFlight && this.lastPlayersDataKey === key) {
      return;
    }
    if (this.lastPlayersDataKey === key) {
      return;
    }
    this.playersDataInFlight = true;
    this.lastPlayersDataKey = key;

    this.api.getData(this.api.apiUrl.individualgetPlayerData, obj).subscribe((res: any) => {
      this.playersDataInFlight = false;
      if (res.status === 200) {
        this.playerArray = res.data[0]?.data || [];
      }
    }, () => {
      this.playersDataInFlight = false;
    });
  }

  onWeightCategoryChange(_: any): void {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'taekwondo') return;
    this.playersDataPageNo = 1;
    try { this.getPlayersList(); } catch (_e) { /* ignore */ }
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
      this.resolvedEducationLevelIdForApis = null;
      this.activeEducationControl = null;

      // Save education level values BEFORE any reset operations to preserve them
      const savedEducationLevel = this.form.controls['educationLevel'].value;
      const savedEducationLevelMale = this.form.controls['educationLevelMale']?.value;
      // Preserve key sport-specific filters on Reset (requested behavior)
      const savedSportName = this.form.controls['sportName']?.value;
      const savedTrackCategory = this.form.controls['trackCategory']?.value;
      const savedWeightCategory = this.form.controls['weightCategory']?.value;
      const savedRunningSportEnable = this.runningSportEnable;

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
      // IMPORTANT: do NOT reset athletic category / running distance / taekwondo weight on Reset.
      // Keep the dropdown options and form values intact, so the UI does not clear.
      // (Users expect Reset to clear "other" filters only.)
      this.runningSportEnable = savedRunningSportEnable;

      // Restore education level values after all reset operations
      // Use setTimeout to ensure restoration happens after any async operations
      setTimeout(() => {
        if (savedEducationLevel && (Array.isArray(savedEducationLevel) ? savedEducationLevel.length > 0 : savedEducationLevel)) {
          this.form.controls['educationLevel'].patchValue(savedEducationLevel, { emitEvent: false });
        }
        if (savedEducationLevelMale && this.userData?.role === 'team_manager' && (Array.isArray(savedEducationLevelMale) ? savedEducationLevelMale.length > 0 : savedEducationLevelMale)) {
          this.form.controls['educationLevelMale']?.patchValue(savedEducationLevelMale, { emitEvent: false });
        }
        // Restore preserved sport filters after reset
        if (this.form.controls['sportName']) {
          this.form.controls['sportName'].patchValue(savedSportName, { emitEvent: false });
        }
        if (this.form.controls['trackCategory']) {
          this.form.controls['trackCategory'].patchValue(savedTrackCategory, { emitEvent: false });
        }
        if (this.form.controls['weightCategory']) {
          this.form.controls['weightCategory'].patchValue(savedWeightCategory, { emitEvent: false });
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

      // Reload sub education admin after reset
      this.loadSubEduAdminByDefault();
      // Reload fields after reset
      this.loadFieldsByDefault();

      const eliteGenderChangedOnReset = this.restoreEliteActivitiesGenderAfterReset();
      if (!eliteGenderChangedOnReset) {
        this.getSchoolLeagueActivities();
      }
    }
  }

  /** Default ELITE commissioner gender (profile-based; same as initial tab load). */
  private getDefaultEliteActivitiesGender(): 'boy' | 'girl' {
    return this.userData?.gender === 'girl' ? 'girl' : 'boy';
  }

  /**
   * On Reset: restore gender filter to default (not last user selection).
   * Returns true if gender changed and list reload was triggered.
   */
  private restoreEliteActivitiesGenderAfterReset(): boolean {
    if (!this.showEliteGenderFilterInActivities()) return false;
    const defaultGender = this.getDefaultEliteActivitiesGender();
    const previous = this.form.get('activitiesEliteGender')?.value;
    this.form.patchValue({ activitiesEliteGender: defaultGender }, { emitEvent: false });
    this.syncEliteMatchCommissionerGenderToPolicy();
    const current = this.form.get('activitiesEliteGender')?.value;
    if (current !== previous) {
      this.onEliteActivitiesGenderChange();
      return true;
    }
    return false;
  }

  // Select Tabs --------
  onSelectTab(tab: any) {
    if (this.selectedTab === tab) {
      return;
    }
    const tabUpper = String(tab || '').toUpperCase();
    this.selectedTab = tab;
    this.normalizeSubLeagueTypeForCurrentTab();
    // Requirement: athletic qualifiers only use FINAL stage; keep it selected by default.
    if (String(this.sportsTypeByStorage || '').toLowerCase() === 'athletic') {
      this.selectedAthleticGeneralQualifierStage = 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }
    this.form.controls['leagueStageStatus'].reset();
    this.ongoingDataList.currentPage = this.upcomingDataList.currentPage = this.completedDataList.currentPage = 1;
    this.legaueAndGameStatus();

    const reloadListsAndActivities = () => {
      setTimeout(() => {
        this.refreshSearchTeamAndUsersWithSubLeagueType();
        this.loadSchoolsByDefault();
        this.loadSubEduAdminByDefault();
        this.loadFieldsByDefault();
      }, 0);
      this.getSchoolLeagueActivities();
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
      this.lastFieldsCallKey = null;
      this.fieldsArray = [];
      this.fieldsArrayAll = [];
      this.fieldIsLoading = false;
      this.lastCoachCallKey = null;
      this.coachPageNo = 0;
      this.coachIsLastPage = false;
      this.coachArray = [];
      this.coachArrayAll = [];
      this.schoolPageNo = 0;
      this.schoolIsLastPage = false;
      this.schoolArray = [];
      this.schoolArrayAll = [];
      this.educationLevelsLoaded = false;
      this.getDropDownListData(() => reloadListsAndActivities());
      this.syncTopNavEliteCommissionerContext();
      if (String(this.sportsTypeByStorage || '').toLowerCase() === 'athletic') {
        try { this.getPlayersList(); } catch (_e) { /* ignore */ }
      }
      return;
    }

    // Clear dedupe keys so filter APIs re-hit on tab switch.
    this.lastCoachCallKey = null;
    this.lastLoadTeamsKey = null;
    this.lastFieldsCallKey = null;

    // Reset cached dropdown data & paging so the same APIs that run on init re-run here too.
    this.schoolArray = [];
    this.schoolArrayAll = [];
    this.schoolPageNo = 0;
    this.schoolIsLastPage = false;
    this.schoolIsLoading = false;

    this.coachArray = [];
    this.coachArrayAll = [];
    this.coachPageNo = 0;
    this.coachIsLastPage = false;
    this.coachIsLoading = false;

    this.fieldsArray = [];
    this.fieldsArrayAll = [];
    this.fieldIsLoading = false;

    // Re-hit dependent filter APIs (searchTeamAndUsers + educationAdmin) under the new tab context.
    setTimeout(() => {
      this.refreshSearchTeamAndUsersWithSubLeagueType();
      this.loadSchoolsByDefault();
      this.loadSubEduAdminByDefault();
      this.loadFieldsByDefault();
    }, 0);

    this.getSchoolLeagueActivities();

    // Also re-hit getPlayersData with the new leagueType (GENERAL/ELITE),
    // so player dropdown/list stays in sync with the selected tab.
    if (String(this.sportsTypeByStorage || '').toLowerCase() === 'athletic') {
      try {
        this.getPlayersList();
      } catch (_e) {
        // ignore
      }
    }
    this.syncTopNavEliteCommissionerContext();
  }

  /** Select City league sub-stage (in-memory only; do not update localStorage so previous flow is not disturbed). APIs use current selection via getSubLeagueTypeForApi(). */
  onSelectCitySubLeague(type: 'GROUPING_STAGE' | 'KNOCKOUT') {
    this.selectedCitySubLeagueType = type;
    this.ongoingDataList.currentPage = this.upcomingDataList.currentPage = this.completedDataList.currentPage = 1;
    this.getSchoolLeagueActivities();
    // Re-hit searchTeamAndUsers with the new subLeagueType so coach/team dropdowns reflect the selected stage
    this.refreshSearchTeamAndUsersWithSubLeagueType();
  }

  /** Athletics → General league: preliminary vs final qualifiers (matches API subLeagueType). */
  shouldShowAthleticGeneralQualifierButtons(): boolean {
    // Requirement: hide the "Final qualifiers grouping stage" button row on Activities for athletics.
    return false;
  }

  onSelectAthleticGeneralQualifierStage(
    stage: 'FINAL_QUALIFIERS_GROUPING_STAGE'
  ): void {
    if (this.selectedAthleticGeneralQualifierStage === stage) {
      return;
    }
    this.selectedAthleticGeneralQualifierStage = stage;
    this.ongoingDataList.currentPage = this.upcomingDataList.currentPage = this.completedDataList.currentPage = 1;
    this.getSchoolLeagueActivities();
    this.refreshSearchTeamAndUsersWithSubLeagueType();
  }

  /**
   * Refresh coach list (and team list if a coach is selected) so searchTeamAndUsers is called with current subLeagueType.
   * Call this when the City league sub-stage tabs (Grouping stage / Knockout / Final knockout) are clicked.
   */
  private refreshSearchTeamAndUsersWithSubLeagueType(): void {
    if (!this.shouldShowSubStageButtons() && !this.shouldShowAthleticGeneralQualifierButtons()) return;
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
    // Taekwondo + individual_player: wait for profile weight (avoids first call sending dropdown default like "U 33KG").
    if (this.isTaekwondoIndividualPlayer() && !this.profileLoaded) {
      return;
    }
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
    const activitiesEducationLevelId = this.getActivitiesEducationLevelId();
    if (activitiesEducationLevelId) obj.educationLevel = activitiesEducationLevelId;
    else delete obj.educationLevel;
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

    // City/Regional league: send subLeagueType from localStorage (subLeagueType_Knockout_Flow)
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

    // Athletic category filter key required by activities API
    const sportName = this.getSelectedSportNameId();
    if (sportName) {
      obj.sportName = sportName;
    }
    const trackCategory = this.getSelectedTrackCategory();
    if (trackCategory) {
      obj.trackCategory = trackCategory;
    }
    // Backward-compat: do not send old key
    delete obj.sportCategoryName;

    // Taekwondo filters (same behavior as home)
    if (String(this.sportsTypeByStorage || '').toLowerCase() === 'taekwondo') {
      const weightVal = this.form.get('weightCategory')?.value;
      if (weightVal && (Array.isArray(weightVal) ? weightVal.length > 0 : true)) {
        const w = Array.isArray(weightVal) ? weightVal[0] : weightVal;
        const weightId = w && (w.id ?? w._id ?? w);
        if (weightId) obj.weightCategory = weightId;
      }
      const beltVal = this.form.get('beltLevel')?.value;
      if (beltVal && (Array.isArray(beltVal) ? beltVal.length > 0 : true)) {
        const b = Array.isArray(beltVal) ? beltVal[0] : beltVal;
        const beltId = b && (b.id ?? b._id ?? b);
        if (beltId) obj.beltLevel = beltId;
      }
    }

    this.storageService.setItem('activityFilterObj', JSON.stringify(obj));
    this.persistLastActivitiesEducationLevelId(obj?.educationLevel);

    // Ensure getPlayersData uses the exact same resolved payload (educationLevel + filters).
    if (['athletic', 'taekwondo'].includes(String(this.sportsTypeByStorage || '').toLowerCase())) {
      setTimeout(() => {
        try { this.getPlayersList(); } catch (_e) { /* ignore */ }
      }, 0);
    }

    this.getOngoingGames(obj);
    this.getUpcomingGames(obj);
    this.getCompletedGames(obj);
  }

  getOngoingGames(obj: any) {
    this.api.loaderOn(true);
    this.mergeAthleticFilterKeysIntoActivitiesPayload(obj);
    const activitiesEducationLevelId = this.getActivitiesEducationLevelId();
    if (activitiesEducationLevelId) obj.educationLevel = activitiesEducationLevelId;
    else delete obj.educationLevel;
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
      if ((!obj.subEducationAdminId || obj.subEducationAdminId === '') && this.sharedFiltersCache.subEduAdminId && this.sportsTypeByStorage === 'football') {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      }
    }
    obj.leagueStage = this.selectedTab,
      obj.status = 'Ongoing',
      obj.sportType = this.sportsTypeByStorage,
      obj.pageNo = this.ongoingDataList.currentPage
    if (obj.educationLevel == undefined || obj.educationLevel == null || obj.educationLevel == '') {
      if (this.educationLevel_Storage) {
        obj.educationLevel = this.educationLevel_Storage;
      }
    }
    if (this.form.get('playerId')?.value) {
      obj.playerId = this.form.get('playerId')?.value;
    }
    const subLeagueCoachPaginated = this.getSubLeagueTypeForApi();
    if (subLeagueCoachPaginated) obj.subLeagueType = subLeagueCoachPaginated;
    this.ensureTaekwondoWeightCategoryFromProfileForActivities(obj);
    this.api.getData(this.api.apiUrl.getSchoolV1Activities, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.ongoingDataList.allData = res.data.teamMatches;
        this.ongoingDataList.totalItems = res.data.count
      }
    });
  }

  getUpcomingGames(obj: any) {
    this.api.loaderOn(true);
    this.mergeAthleticFilterKeysIntoActivitiesPayload(obj);
    const activitiesEducationLevelId = this.getActivitiesEducationLevelId();
    if (activitiesEducationLevelId) obj.educationLevel = activitiesEducationLevelId;
    else delete obj.educationLevel;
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
      if ((!obj.subEducationAdminId || obj.subEducationAdminId === '') && this.sharedFiltersCache.subEduAdminId && this.sportsTypeByStorage === 'football') {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      }
    }
    obj.leagueStage = this.selectedTab,
      obj.status = 'Upcoming',
      obj.sportType = this.sportsTypeByStorage,
      obj.pageNo = this.upcomingDataList.currentPage
    if (obj.educationLevel == undefined || obj.educationLevel == null || obj.educationLevel == '') {
      if (this.educationLevel_Storage) {
        obj.educationLevel = this.educationLevel_Storage;
      }
    }
    if (this.form.get('playerId')?.value) {
      obj.playerId = this.form.get('playerId')?.value;
    }
    const subLeagueCoachPaginated = this.getSubLeagueTypeForApi();
    if (subLeagueCoachPaginated) obj.subLeagueType = subLeagueCoachPaginated;
    this.ensureTaekwondoWeightCategoryFromProfileForActivities(obj);
    this.api.getData(this.api.apiUrl.getSchoolV1Activities, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.upcomingDataList.allData = res.data.teamMatches;
        this.upcomingDataList.totalItems = res.data.count
      }
    });
  }

  getCompletedGames(obj: any) {
    this.api.loaderOn(true);
    this.mergeAthleticFilterKeysIntoActivitiesPayload(obj);
    const activitiesEducationLevelId = this.getActivitiesEducationLevelId();
    if (activitiesEducationLevelId) obj.educationLevel = activitiesEducationLevelId;
    else delete obj.educationLevel;
    // Ensure shared/persisted filters are applied to this specific call
    if (this.filtersFromHome && this.sharedFiltersCache) {
      if ((!obj.educationLevel || obj.educationLevel === '') && this.sharedFiltersCache.educationLevel) {
        obj.educationLevel = this.sharedFiltersCache.educationLevel;
      }
      if ((!obj.subEducationAdminId || obj.subEducationAdminId === '') && this.sharedFiltersCache.subEduAdminId && this.sportsTypeByStorage === 'football') {
        obj.subEducationAdminId = this.sharedFiltersCache.subEduAdminId;
      }
    }
    obj.leagueStage = this.selectedTab,
      obj.status = 'Completed',
      obj.sportType = this.sportsTypeByStorage,
      obj.pageNo = this.completedDataList.currentPage
    if (obj.educationLevel == undefined || obj.educationLevel == null || obj.educationLevel == '') {
      if (this.educationLevel_Storage) {
        obj.educationLevel = this.educationLevel_Storage;
      }
    }
    if (this.form.get('playerId')?.value) {
      obj.playerId = this.form.get('playerId')?.value;
    }
    const subLeagueCoachPaginated = this.getSubLeagueTypeForApi();
    if (subLeagueCoachPaginated) obj.subLeagueType = subLeagueCoachPaginated;
    this.ensureTaekwondoWeightCategoryFromProfileForActivities(obj);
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

  getDropDownListData(onLoaded?: () => void) {
    // Get gender from localStorage auth-user first, then fallback to userData
    let gender = null;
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

    // ELITE + match commissioner: education dropdown API follows filter gender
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
        gender === 'girl' &&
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
      this.ensureTaekwondoEducationSelectionLikeHome();
      this.ensureAthleticMaleEducationSelectionByDefault();
      // Athletic: once lists are loaded, refresh activities so payload uses the correct educationLevel id.
      if (String(this.sportsTypeByStorage || '').toLowerCase() === 'athletic') {
        this.getSchoolLeagueActivities();
      }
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

      // Taekwondo: load weight/belt filters using currently selected/default education level.
      this.getWeightAndBeltData();

      if (this.isIndividualPlayerMinimalFiltersOnly()) {
        this.loadFieldsByDefault();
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
        onLoaded();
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

    // Check if sub education admin is selected in form
    const subEduAdminIdValue = this.form.get('subEduAdminId')?.value;
    if (subEduAdminIdValue) {
      if (typeof subEduAdminIdValue === 'string') {
        result.subEduAdminId = subEduAdminIdValue;
      } else if (typeof subEduAdminIdValue === 'object' && subEduAdminIdValue._id) {
        result.subEduAdminId = subEduAdminIdValue._id;
      }
      // NOTE: do not return early — for non-football we still must include eduAdminId.
    }

    // If no form selection, get from auth-user based on sportType
    try {
      const authUserStr = localStorage.getItem('auth-user');
      if (authUserStr) {
        const authUser = JSON.parse(authUserStr);

        if (sportType === 'football') {
          // For football, use subEduAdminId from auth-user
          const subEduAdminId = authUser?.subEducationAdminId?._id || authUser?.subEducationAdminId;
          if (subEduAdminId) {
            result.subEduAdminId = subEduAdminId;
          }
        } else {
          // For non-football, use eduAdminId from auth-user
          const eduAdminId = authUser?.educationAdminId?._id || authUser?.educationAdminId;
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
    // API uses 1-based page numbers
    obj.pageNo = this.schoolPageNo + 1;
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

    const genderRawSearch = this.usesEliteActivitiesGenderFromFilter()
      ? this.form.get('activitiesEliteGender')?.value
      : this.userData?.gender;
    if (genderRawSearch) {
      if (genderRawSearch === 'boy') {
        obj.gender = 'boys';
      } else if (genderRawSearch === 'girl') {
        obj.gender = 'girls';
      } else {
        obj.gender = genderRawSearch;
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

    // Resolve and include education level by default (uses same resolver as coach/team searches)
    const resolvedEduForSchool = this.resolveEducationLevelForCoachSearch();
    if (resolvedEduForSchool) {
      obj.educationLevel = resolvedEduForSchool;
    }

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
    }
    // Requirement: do NOT send subLeagueType to school/v1/educationAdmin

    if (this.userRole != 'individual_player') {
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
  }

  /**
   * Load school list for infinite scroll
   */
  loadSchoolList(): void {
    if (this.schoolIsLoading || this.schoolIsLastPage) return;
    this.schoolIsLoading = true;

    const obj: any = {};

    // Include search term if available
    if (this.schoolIdSearch.value && this.schoolIdSearch.value.trim()) {
      obj.search = this.schoolIdSearch.value;
    }

    // API uses 1-based page numbers
    obj.pageNo = this.schoolPageNo + 1;
    obj.isSchool = true;
    obj.pageSize = 20;
    obj.sportType = this.sportsTypeByStorage || 'football';

    // Gender: ELITE commissioner uses filter; else profile gender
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
    // Requirement: do NOT send subLeagueType to school/v1/educationAdmin

    if (this.userRole != 'individual_player') {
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
        if (this.activeEducationControl === 'educationLevelMale') {
          const activeMaleId = this.extractEducationId(maleSel);
          if (activeMaleId) return activeMaleId;
        }
        if (this.activeEducationControl === 'educationLevel') {
          const activeFemaleId = this.extractEducationId(femaleSel);
          if (activeFemaleId) return activeFemaleId;
        }
        // Athletic boys flow should always prefer male control when available.
        if (String(this.sportsTypeByStorage || '').toLowerCase() === 'athletic' && this.userData?.gender === 'boy') {
          const maleFirst = this.extractEducationId(maleSel);
          if (maleFirst) return maleFirst;
        }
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

  private normalizeEducationId(raw: any): string | null {
    if (raw === undefined || raw === null || raw === '') return null;
    const isMongoId = (v: any): boolean => {
      const s = String(v ?? '').trim();
      return /^[a-fA-F0-9]{24}$/.test(s);
    };
    if (Array.isArray(raw)) {
      if (!raw.length) return null;
      return this.normalizeEducationId(raw[0]);
    }
    if (typeof raw === 'object') {
      const id = raw._id || raw.id || raw.value;
      return id && isMongoId(id) ? String(id) : null;
    }
    // Some users have educationLevel stored as an index (e.g. 6). Only accept real ids.
    if (typeof raw === 'string' || typeof raw === 'number') {
      return isMongoId(raw) ? String(raw).trim() : null;
    }
    return null;
  }

  private isEducationLevelIdAllowedByLists(eduId: string | null | undefined): boolean {
    const id = (eduId ?? '').toString().trim();
    if (!id) return false;
    // Athletic requirement: educationLevel must come from school/v1/lists.
    // If lists are not loaded yet, don't allow fallback ids (prevents sending wrong ids).
    if (!this.educationLevelsLoaded) {
      return String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic';
    }

    const inList = (arr: any[] | null | undefined): boolean => {
      if (!Array.isArray(arr) || arr.length === 0) return false;
      return arr.some((e: any) => String(e?._id || e?.id || e || '').trim() === id);
    };

    const effectiveG = this.effectiveEducationFilterGender();
    const g = (effectiveG || this.userData?.gender || '').toString().toLowerCase();
    if (g === 'girl' || g === 'girls' || g === 'female') {
      return inList(this.educationLevelGirllist);
    }
    if (g === 'boy' || g === 'boys' || g === 'male') {
      return inList(this.educationLevelBoyslist);
    }
    return inList(this.educationLevelGirllist) || inList(this.educationLevelBoyslist);
  }

  /** Home-like default education id by gender (first index). */
  private getGenderDefaultEducationId(): string | null {
    const eg = this.effectiveEducationFilterGender();
    if (eg === 'boy' && this.educationLevelBoyslist?.length > 0) {
      return this.normalizeEducationId(this.educationLevelBoyslist[0]);
    }
    if (eg === 'girl' && this.educationLevelGirllist?.length > 0) {
      return this.normalizeEducationId(this.educationLevelGirllist[0]);
    }
    return null;
  }

  /**
   * Resolve one authoritative educationLevel id for all Activities API calls.
   * Priority:
   * - activityFilterObj (persisted payload used by school/v1/activities)
   * - Home shared filters cache (when coming from Home)
   * - selected control
   * - gender default
   * - cached resolved id
   * - storage
   */
  private getActivitiesEducationLevelId(): string | null {
    // individual_player + athletic/taekwondo: prefer getcoachfilter educationLevel.
    const coachEdu = this.getIndividualPlayerCoachFilterEducationLevelId();
    if (coachEdu) {
      this.resolvedEducationLevelIdForApis = coachEdu;
      return coachEdu;
    }

    // 1) If we already built an activities payload, reuse that exact educationLevel so all APIs match.
    try {
      const saved = this.storageService.getItem('activityFilterObj');
      if (saved) {
        const parsed = JSON.parse(saved);
        const fromPayload = this.normalizeEducationId(parsed?.educationLevel);
        if (fromPayload && this.isEducationLevelIdAllowedByLists(fromPayload)) {
          this.resolvedEducationLevelIdForApis = fromPayload;
          return fromPayload;
        }
      }
    } catch (_e) {
      // ignore
    }

    // 2) Prefer Home-selected educationLevel (sharedFiltersCache) when present.
    try {
      const fromHome = this.normalizeEducationId(this.sharedFiltersCache?.educationLevel);
      if (fromHome && this.isEducationLevelIdAllowedByLists(fromHome)) {
        this.resolvedEducationLevelIdForApis = fromHome;
        return fromHome;
      }
    } catch (_e) {
      // ignore
    }

    const selectedId = this.normalizeEducationId(this.getSelectedEducationControlId());
    if (selectedId && this.isEducationLevelIdAllowedByLists(selectedId)) {
      this.resolvedEducationLevelIdForApis = selectedId;
      return selectedId;
    }
    const defaultByGender = this.normalizeEducationId(this.getGenderDefaultEducationId());
    if (defaultByGender) {
      this.resolvedEducationLevelIdForApis = defaultByGender;
      return defaultByGender;
    }
    const cached = this.normalizeEducationId(this.resolvedEducationLevelIdForApis);
    if (cached && this.isEducationLevelIdAllowedByLists(cached)) return cached;
    const fallbackStorage = this.normalizeEducationId(this.educationLevel_Storage);
    if (fallbackStorage && this.isEducationLevelIdAllowedByLists(fallbackStorage)) {
      this.resolvedEducationLevelIdForApis = fallbackStorage;
      return fallbackStorage;
    }
    return null;
  }

  /**
   * Field Name API (`school/v1/educationAdmin?isField=true`) must use the SAME educationLevel
   * as `school/v1/activities` when it exists (saved activityFilterObj / Home shared cache).
   *
   * We intentionally do NOT prioritize getcoachfilter here because it can be broader than the
   * user's current league scope + gender and causes wrong defaults for taekwondo field list.
   */
  private getFieldListEducationLevelId(): string | null {
    // 0) If we have a persisted last activities educationLevel, use it immediately (navigation-safe).
    const persisted = this.normalizeEducationId(this.readLastActivitiesEducationLevelId());
    if (persisted && this.isEducationLevelIdAllowedByLists(persisted)) {
      return persisted;
    }

    // 1) Reuse the exact activities payload educationLevel when available.
    try {
      const saved = this.storageService.getItem('activityFilterObj');
      if (saved) {
        const parsed = JSON.parse(saved);
        const fromPayload = this.normalizeEducationId(parsed?.educationLevel);
        if (fromPayload && this.isEducationLevelIdAllowedByLists(fromPayload)) {
          return fromPayload;
        }
      }
    } catch (_e) {
      // ignore
    }

    // 2) Prefer Home-selected educationLevel (sharedFiltersCache) when present.
    try {
      const fromHome = this.normalizeEducationId(this.sharedFiltersCache?.educationLevel);
      if (fromHome && this.isEducationLevelIdAllowedByLists(fromHome)) {
        return fromHome;
      }
    } catch (_e) {
      // ignore
    }

    // 3) Then prefer current UI selection (education dropdown).
    const selectedId = this.normalizeEducationId(this.getSelectedEducationControlId());
    if (selectedId && this.isEducationLevelIdAllowedByLists(selectedId)) {
      return selectedId;
    }

    // 4) Then gender default from loaded lists.
    const defaultByGender = this.normalizeEducationId(this.getGenderDefaultEducationId());
    if (defaultByGender) return defaultByGender;

    // 5) Finally fallback to coachfilter education (individual_player athletic/taekwondo).
    const coachEdu = this.getIndividualPlayerCoachFilterEducationLevelId();
    if (coachEdu) return coachEdu;

    const cached = this.normalizeEducationId(this.resolvedEducationLevelIdForApis);
    if (cached && this.isEducationLevelIdAllowedByLists(cached)) return cached;

    const fallbackStorage = this.normalizeEducationId(this.educationLevel_Storage);
    if (fallbackStorage && this.isEducationLevelIdAllowedByLists(fallbackStorage)) return fallbackStorage;
    return null;
  }

  /**
   * For `individual/v1/getPlayersData` (athletic), backend expects `educationLevel` on every call,
   * even before lists finish loading. Prefer the exact educationLevel used by school/v1/activities.
   */
  private getEducationLevelIdForGetPlayersData(): string | null {
    try {
      const saved = this.storageService.getItem('activityFilterObj');
      if (saved) {
        const parsed = JSON.parse(saved);
        const fromPayload = this.normalizeEducationId(parsed?.educationLevel);
        if (fromPayload) return fromPayload;
      }
    } catch (_e) {
      // ignore
    }
    const fromHome = this.normalizeEducationId(this.sharedFiltersCache?.educationLevel);
    if (fromHome) return fromHome;
    const fromForm = this.normalizeEducationId(this.getSelectedEducationControlId());
    if (fromForm) return fromForm;
    const cached = this.normalizeEducationId(this.resolvedEducationLevelIdForApis);
    if (cached) return cached;
    const fromStorage = this.normalizeEducationId(this.educationLevel_Storage);
    if (fromStorage) return fromStorage;
    return null;
  }

  /** For Taekwondo, align with Home: auto-select visible gender education filter when empty. */
  private ensureTaekwondoEducationSelectionLikeHome(): void {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'taekwondo') return;
    const controlName = this.userData?.role === 'team_manager'
      ? (this.userData?.gender === 'boy' ? 'educationLevelMale' : 'educationLevel')
      : 'educationLevel';
    const cur = this.form.get(controlName)?.value;
    const hasValue = Array.isArray(cur) ? cur.length > 0 : !!cur;
    if (hasValue) return;
    if (this.userData?.gender === 'boy' && this.educationLevelBoyslist?.length > 0) {
      this.form.patchValue({ [controlName]: [this.educationLevelBoyslist[0]] }, { emitEvent: false });
    } else if (this.userData?.gender === 'girl' && this.educationLevelGirllist?.length > 0) {
      this.form.patchValue({ [controlName]: [this.educationLevelGirllist[0]] }, { emitEvent: false });
    }
  }

  /** For Athletic (boys flow), ensure male education is selected by default when empty. */
  private ensureAthleticMaleEducationSelectionByDefault(): void {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic') return;
    if (this.userData?.gender !== 'boy') return;
    if (!this.educationLevelBoyslist?.length) return;

    const controlName = this.userData?.role === 'team_manager' ? 'educationLevelMale' : 'educationLevel';
    const cur = this.form.get(controlName)?.value;
    const hasValue = Array.isArray(cur) ? cur.length > 0 : !!cur;
    if (hasValue) return;

    const defaultMale = this.educationLevelBoyslist[0];
    this.form.patchValue({ [controlName]: [defaultMale] }, { emitEvent: false });
    this.activeEducationControl = controlName as ('educationLevel' | 'educationLevelMale');
    const defaultId = this.normalizeEducationId(defaultMale);
    if (defaultId) {
      this.resolvedEducationLevelIdForApis = defaultId;
      if (this.coach_id) this.loadTeamsByCoach(this.coach_id, defaultId);
      // Keep list data in sync immediately with default selected education id.
      this.getSchoolLeagueActivities();
    }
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
    obj.sportType = this.sportsTypeByStorage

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
    const coachKey = `user_${obj.pageNo}_${obj.search || ''}_${obj.sportType || ''}_${obj.schoolId || ''}_${obj.eduAdminId || ''}_${obj.subEduAdminId || ''}_${obj.gender || ''}_${obj.educationLevel || ''}`;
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

    if (this.userData?.role != 'individual_player') {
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
  }

  /**
   * Load coach list for infinite scroll
   */
  loadCoachList(): void {
    if (this.coachIsLoading || this.coachIsLastPage) return;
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
    const coachKey = `user_${obj.pageNo}_${obj.search || ''}_${obj.sportType || ''}_${obj.schoolId || ''}_${obj.eduAdminId || ''}_${obj.subEduAdminId || ''}_${obj.gender || ''}_${obj.educationLevel || ''}`;
    if (this.lastCoachCallKey === coachKey) {
      this.coachIsLoading = false;
      return;
    }
    this.lastCoachCallKey = coachKey;

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = this.sportsTypeByStorage || 'football';
    }
    if (this.sportsTypeByStorage != 'football') {
      delete obj.subEduAdminId;
    }
    const subLeagueCoachPaginated = this.getSubLeagueTypeForApi();
    if (subLeagueCoachPaginated) obj.subLeagueType = subLeagueCoachPaginated;


    if (this.userData?.role != 'individual_player') {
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
  }

  /**
   * Load sub education admin by default
   */
  loadSubEduAdminByDefault(): void {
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

    if (this.userRole != 'individual_player') {
      this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
        next: (res: any) => {
          const newData = res?.data || [];
          this.subEduAdminArray = newData;
          this.subEduAdminArrayAll = newData;
          this.subEduAdminIsLoading = false;

          // If role is sela_reg_co and sportType is football, select first option by default
          if (this.userData?.role === 'sela_reg_co' && this.sportsTypeByStorage === 'football' && newData.length > 0) {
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
  }

  /**
   * Load fields by default with isField=true and gender
   */
  loadFieldsByDefault(): void {
    try {
      const authUserStr = localStorage.getItem('auth-user');
      const authUser = authUserStr ? JSON.parse(authUserStr) : {};
      const user = this.userData || this.storageService.getUser() || {};
      const eduAdminRaw = authUser?.educationAdminId ?? user?.educationAdminId;
      const eduAdminId =
        typeof eduAdminRaw === 'object' && eduAdminRaw !== null
          ? String(eduAdminRaw._id ?? eduAdminRaw.id ?? '').trim()
          : String(eduAdminRaw ?? '').trim();
      const genderRaw = this.usesEliteActivitiesGenderFromFilter()
        ? this.form.get('activitiesEliteGender')?.value
        : (user?.gender || authUser?.gender);

      if (eduAdminId && genderRaw) {
        this.loadFieldsList(eduAdminId, genderRaw);
      }
    } catch (error) {
    }
  }

  /** leagueType for Field Name API only — follows General / Elite / Regional tab. */
  private getFieldListLeagueType(): string {
    const tab = String(this.selectedTab || 'GENERAL').toUpperCase();
    if (tab === 'ELITE' || tab === 'REGIONAL') {
      return tab;
    }
    return 'GENERAL';
  }

  /** subLeagueType for Field Name API (athletic/taekwondo only); other filter APIs unchanged. */
  private applyFieldListSubLeagueParam(obj: any): void {
    const sportLc = String(this.sportsTypeByStorage || '').toLowerCase();
    if (sportLc !== 'athletic' && sportLc !== 'taekwondo') {
      return;
    }
    const sub = this.getSubLeagueTypeForApi();
    if (sub) {
      obj.subLeagueType = sub;
    }
  }

  /**
   * Load fields list from API
   */
  loadFieldsList(eduAdminId: string, gender: string): void {
    if (this.fieldIsLoading || !eduAdminId || !gender) return;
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

    // Send educationLevel as well (API returns fields based on it).
    try {
      const edu = this.getFieldListEducationLevelId();
      if (edu) obj.educationLevel = edu;
    } catch (_e) {
      // ignore
    }

    obj.leagueType = this.getFieldListLeagueType();
    this.applyFieldListSubLeagueParam(obj);

    // Dedupe: avoid hitting multiple times with different accidental educationLevel values.
    const fieldsKey = `${obj.eduAdminId || ''}_${obj.gender || ''}_${obj.sportType || ''}_${obj.educationLevel || ''}_${obj.leagueType || ''}_${obj.subLeagueType || ''}`;
    if (this.lastFieldsCallKey === fieldsKey) {
      this.fieldIsLoading = false;
      return;
    }
    this.lastFieldsCallKey = fieldsKey;
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe({
      next: (res: any) => {
        const raw = res?.data || [];
        const newData = Array.isArray(raw) ? raw : [];
        const normalizeField = (f: any) => {
          if (!f) return f;
          const en =
            f?.en ||
            f?.name?.en ||
            f?.fieldName?.en ||
            f?.field_name?.en ||
            f?.fieldNameEn ||
            f?.field_name_en ||
            f?.field_name ||
            f?.nameEn ||
            '';
          const ar =
            f?.ar ||
            f?.name?.ar ||
            f?.fieldName?.ar ||
            f?.field_name?.ar ||
            f?.fieldNameAr ||
            f?.field_name_ar ||
            f?.field_name_arabic ||
            f?.nameAr ||
            '';
          return { ...f, en, ar };
        };
        this.fieldsArray = newData.map(normalizeField);
        this.fieldsArrayAll = this.fieldsArray;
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
      error: (_err) => {
        this.fieldIsLoading = false;
        this.lastFieldsCallKey = null;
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
    this.activeEducationControl = sourceControl as ('educationLevel' | 'educationLevelMale' | null);

    // Extract selected education level id (if any)
    let selectedValues: any = sourceControl ? this.form.get(sourceControl)?.value : null;
    let educationLevelId: any = null;
    if (Array.isArray(selectedValues) && selectedValues.length > 0) {
      educationLevelId = selectedValues[0]._id || selectedValues[0];
    } else if (typeof selectedValues === 'string' && selectedValues) {
      educationLevelId = selectedValues;
    }
    this.resolvedEducationLevelIdForApis = this.normalizeEducationId(educationLevelId);

    // Reset school filter and paging when education level changes, then reload the schools
    this.form.controls['schoolId']?.patchValue('');
    this.schoolPageNo = 0;
    this.schoolIsLastPage = false;
    this.schoolTotalCount = 0;
    this.schoolIdSearch.setValue('');
    this.loadSchoolsByDefault();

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
    // Taekwondo: reload weight/belt options for selected education level
    this.getWeightAndBeltData(educationLevelId || undefined);
  }


  /**
   * Load teams by coach ID
   */
  loadTeamsByCoach(coachId: string, edulevel_id?: any): void {
    // get additional params early so we can decide whether to defer
    const additionalParams = this.getCoachApiParams();
    // If education levels not yet loaded and we don't have an explicit edulevel,
    // and the user has a gender (boy/girl), defer the call so defaults come from dropdowns.
    if (!this.educationLevelsLoaded && !edulevel_id && (this.userData?.gender === 'girl' || this.userData?.gender === 'boy')) {
      this.pendingLoadTeamsCall = { coachId, edulevel_id };
      return;
    }

    if (!coachId) return;

    const obj: any = {};
    obj.type = 'teamByCoach';
    obj.coach_id = coachId;
    obj.sportType = this.sportsTypeByStorage;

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
      if (this.userData?.gender === 'girl' && this.educationLevelGirllist && this.educationLevelGirllist.length > 0) {
        eduLevelToUse = this.educationLevelGirllist[0]._id || this.educationLevelGirllist[0];
      } else if (this.userData?.gender === 'boy' && this.educationLevelBoyslist && this.educationLevelBoyslist.length > 0) {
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
    this.playerIsLoading = true;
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

    if (this.userData?.role != 'individual_player') {
      this.api.getData(this.api.apiUrl.searchTeamAndUsers, obj).subscribe({
        next: (res: any) => {
          // API returns data.result array
          const newData = res?.data?.result || res?.data?.data || res?.data || [];

          this.teamArray = newData;
          this.teamArrayAll = newData;
          this.teamIsLoading = false;
          this.playerIsLoading = false;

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
          this.playerIsLoading = false;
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
      // teamData.subLeagueType = this.stage_type == 'groupingStage' ? 'GROUPING_STAGE' : this.stage_type == 'KNOCKOUT' ? 'KNOCKOUT' : 'KNOCKOUT';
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
      // Start with no winner selected so user must choose one before submit.
      this.selectedWinnerTeamId = null;
      this.winnerForm.patchValue({
        selectedWinnerTeamId: '',
        winReason: '',
      });
      this.api.showModal(template, 'xl playerteam_pop modal-dialog-centered', true);


    }

  }

  private getDefaultWinnerTeamId(teamData: any): string | null {
    if (!teamData) return null;
    if (teamData?.lead) return teamData.lead;
    if (teamData?.teamId_a) return teamData.teamId_a;
    return null;
  }

  onWinnerSelectionChange(teamId: string): void {
    this.selectedWinnerTeamId = teamId || null;
    this.winnerForm.patchValue({
      selectedWinnerTeamId: this.selectedWinnerTeamId || ''
    });
  }



  closeWinnerPopup(): void {
    this.api.hideModal();
  }

  openAddReportPopup(template: any, matchData?: any, input?: string) {
    if (this.isReportHiddenSport()) return;
    if (matchData) {
      this.selectedTeamData = matchData;
      this.input = input;
    }
    this.api.showModal(template, 'dialog-centered');
  }

  // Triggered from AddReportPopup "Match Report"
  onOpenMatchReport() {
    if (this.isReportHiddenSport()) return;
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
    return r === 'technical_co' || r === 'sela_co';
  }

  /**
   * Whether to show add/view result and add/view report buttons.
   * FTC (technical_co) and RC (sela_co): add/view result and add/view report.
   * RTC (sela_reg_tech_co): when status is Completed, View Result and View Report only (no Add result/Add report).
   */
  showResultReportButtons(): boolean {
    const r = this.userData?.role;
    return r === 'technical_co' || r === 'sela_co';
  }

  /** `localStorage` flag set when ELITE + match commissioner (see `syncTopNavEliteCommissionerContext`). */
  private isEliteMatchCommissionerContextActive(): boolean {
    try {
      return localStorage.getItem('eliteMatchCommissionerContext') === 'true';
    } catch {
      return false;
    }
  }

  /** ELITE tab + profile/localStorage commissioner flag (e.g. external referee). */
  isEliteMatchCommissionerForActivities(): boolean {
    if (String(this.selectedTab || '').toUpperCase() !== 'ELITE') return false;
    return this.resolveEliteCommissionerFlag() || this.isEliteMatchCommissionerContextActive();
  }

  private isTaekwondoOrAthleticSport(): boolean {
    const sport = String(this.sportsTypeByStorage || '').toLowerCase();
    return sport === 'taekwondo' || sport === 'athletic' || sport === 'athletics';
  }

  /** API may return boolean, number, or string for `isResultAdded`. */
  isMatchResultAdded(data: any): boolean {
    const v = data?.isResultAdded;
    if (v === true || v === 1) return true;
    if (typeof v === 'string') return v.trim().toLowerCase() === 'true';
    return false;
  }

  /**
   * Ongoing cards: FTC/RC unchanged; ELITE match commissioner sees Add/View result on Taekwondo & Athletic.
   */
  showOngoingEliteTaekwondoAddResultButton(): boolean {
    const r = this.userData?.role;
    if (r === 'technical_co' || r === 'sela_co') return true;
    if (!this.isTaekwondoOrAthleticSport()) return false;
    return this.isEliteMatchCommissionerForActivities();
  }

  /** Completed cards: FTC/RC, RTC (Taekwondo/Athletic), or ELITE match commissioner. */
  showCompletedResultButtons(): boolean {
    const r = this.userData?.role;
    if (r === 'technical_co' || r === 'sela_co') return true;
    const sport = String(this.sportsTypeByStorage || '').toLowerCase();
    if (r === 'sela_reg_tech_co' && (sport === 'taekwondo' || sport === 'athletic')) return true;
    if (!this.isTaekwondoOrAthleticSport()) return false;
    return this.isEliteMatchCommissionerForActivities();
  }

  /**
   * Completed Add/View result: RTC sees View only after result exists unless they are ELITE commissioner.
   * FTC/RC and ELITE commissioner get Add or View based on `isResultAdded`.
   */
  canShowCompletedAddOrViewResultButton(data: any): boolean {
    if (!this.showCompletedResultButtons()) return false;
    const isRtc = this.userData?.role === 'sela_reg_tech_co';
    if (isRtc && !this.isEliteMatchCommissionerForActivities()) {
      return this.isMatchResultAdded(data);
    }
    return true;
  }

  /** Completed: Approve for RTC or ELITE match commissioner when result exists and not yet approved. */
  canShowCompletedApproveButton(data: any): boolean {
    const sport = String(this.sportsTypeByStorage || '').toLowerCase();
    if (sport !== 'taekwondo' && sport !== 'athletic') return false;
    if (!this.isMatchResultAdded(data)) return false;
    if (String(data?.resultStatus || '') === 'Approved') return false;
    const isRtc = this.userData?.role === 'sela_reg_tech_co';
    return isRtc || this.isEliteMatchCommissionerForActivities();
  }

  /** Sports where Add/View report should be hidden in Activities. */
  isReportHiddenSport(): boolean {
    const sport = String(this.sportsTypeByStorage || '').toLowerCase();
    return sport === 'taekwondo' || sport === 'athletic';
  }

  /** Taekwondo: hide Add/View report only (result actions unchanged). */
  isTaekwondoActivitiesSport(): boolean {
    return String(this.sportsTypeByStorage || '').toLowerCase() === 'taekwondo';
  }

  /** Completed games card center: Taekwondo shows "vs" instead of duration or "-". */
  shouldShowVsInCompletedTaekwondoCenter(): boolean {
    return this.isTaekwondoActivitiesSport();
  }

  showAddViewReportButtons(): boolean {
    if (this.isReportHiddenSport()) return false;
    return this.showResultReportButtons();
  }

  /** Sports where match result is winner-based (not score-based). */
  isWinnerBasedSportForCenterDisplay(): boolean {
    const sport = String(this.sportsTypeByStorage || '').toLowerCase();
    return sport === 'taekwondo' || sport === 'athletic';
  }

  getMatchDurationDisplay(data: any): string {
    const raw = Number(data?.duration || 0);
    if (!Number.isFinite(raw) || raw <= 0) return '--:--';

    // API may send duration as milliseconds OR as minutes (sometimes float like 6.5).
    // Heuristic: small numbers (and/or non-integers) are minutes; large integers are milliseconds.
    const isMinutesValue = raw < 10000;
    const totalMinutes = isMinutesValue ? raw : raw / 60000;
    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '--:--';

    const hours = Math.floor(totalMinutes / 60);
    const minsFloat = totalMinutes % 60;
    const minsInt = Math.floor(minsFloat);
    const hasFraction = Math.abs(minsFloat - minsInt) > 0.0001;
    const minsDisplay = hasFraction ? minsFloat.toFixed(1).replace(/\.0$/, '') : String(minsInt);

    return `${hours}:${minsDisplay}`;
  }

  /**
   * Athletic Running: before a result exists, show track distance (60M, 120M, …) in the card center instead of duration.
   */
  shouldUseAthleticTrackInCenterInsteadOfDuration(data: any): boolean {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic') {
      return false;
    }
    if (data?.isResultAdded) {
      return false;
    }
    if (this.getAthleticMatchSportNameKey(data) !== 'running') {
      return false;
    }
    const tr = this.getAthleticCategoryDisplay(data);
    return !!tr && tr !== '--';
  }

  /** Center badge text: uppercase track label from match payload (e.g. 120M). */
  getAthleticCardCenterTrackDisplayUppercase(data: any): string {
    return this.getAthleticCategoryDisplay(data).toUpperCase();
  }

  /** Hide Add Refree only for Taekwondo and Athletic sports. */
  showAddRefreeButton(): boolean {
    const sport = String(this.sportsTypeByStorage || '').toLowerCase();
    return sport !== 'taekwondo' && sport !== 'athletic';
  }

  /**
   * Whether the game result is pending (result added but not approved).
   * When true, UI should show only score (teamId_a_count & teamId_b_count) for all roles.
   */
  isGameResultPending(game: any): boolean {
    return game?.resultStatus === 'Pending';
  }

  /**
   * Completed-games list cards: treat as a completed match when status is missing or Completed.
   */
  private isCompletedTabMatchRecord(data: any): boolean {
    const s = String(data?.status ?? '').trim().toLowerCase();
    return s === '' || s === 'completed';
  }

  /** True when `lead` matches the individual player id on the given side (normalized). */
  private completedCardLeadMatchesPlayerDetail(data: any, side: 'A' | 'B'): boolean {
    if (!data || !this.isCompletedTabMatchRecord(data)) return false;
    const lead = this.normalizeIndividualPlayerId(data.lead);
    if (!lead) return false;
    const detail = side === 'A' ? data.playerADetail : data.playerBDetail;
    const pid = this.normalizeIndividualPlayerId(
      detail?._id ?? detail?.playerId ?? detail?.id
    );
    return !!pid && lead === pid;
  }

  /**
   * Completed list: crown + orange for side A when Approved winner (existing rules) OR `lead` matches player A id.
   */
  completedCardHighlightPlayerA(data: any): boolean {
    if (!data) return false;
    if (this.shouldShowAthleticRankingCardLayout(data)) {
      return false;
    }
    const approvedA =
      data.resultStatus === 'Approved' &&
      (((data.lead == data.teamId_a && data.teamId_a_count > data.teamId_b_count) ||
        data.knockoutResult === 'teamAWin'));
    return approvedA || this.completedCardLeadMatchesPlayerDetail(data, 'A');
  }

  /**
   * Completed list: crown + orange for side B when Approved winner (existing rules) OR `lead` matches player B id.
   */
  completedCardHighlightPlayerB(data: any): boolean {
    if (!data) return false;
    if (this.shouldShowAthleticRankingCardLayout(data)) {
      return false;
    }
    const approvedB =
      data.resultStatus === 'Approved' &&
      (((data.lead == data.teamId_b && data.teamId_b_count > data.teamId_a_count) ||
        data.knockoutResult === 'teamBWin'));
    return approvedB || this.completedCardLeadMatchesPlayerDetail(data, 'B');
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

  afterConfirm(event: any,) {
    let obj: any = {};
    obj.matchApprove = true;
    const approveUrl = this.api.apiUrl.individualAddResult + '/' + this.selectedTeamData._id;
    this.api.postData(approveUrl, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.hideModal();
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        // Update local data with approved status
        if (this.selectedTeamData) {
          this.selectedTeamData.resultStatus = 'Approved';
        }
        // Keep server-sourced cards in sync for both Athletic and Taekwondo RTC approval flow.
        this.getSchoolLeagueActivities();
      }
      else {
        this.api.toastr.error(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
      }
    })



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
   * Resolved full name for individual (taekwondo) player cards / popups:
   * English → fullName, Arabic → arabicFullName, with cross-language fallback if primary is empty.
   */
  private getLocalizedIndividualPlayerRawName(playerDetail: any): string | null {
    if (playerDetail == null) return null;
    const isEn = this.api.currentLanguage === 'en';
    const primary = isEn ? playerDetail.fullName : playerDetail.arabicFullName;
    if (primary != null && String(primary).trim() !== '') {
      return String(primary).trim();
    }
    const secondary = isEn ? playerDetail.arabicFullName : playerDetail.fullName;
    if (secondary != null && String(secondary).trim() !== '') {
      return String(secondary).trim();
    }
    return null;
  }

  /** Static side label when player detail is missing or has no usable name (matches existing EN/AR copy). */
  getStaticIndividualPlayerLabel(side: 'A' | 'B'): string {
    if (side === 'A') {
      return this.api.currentLanguage === 'en' ? 'Player A' : 'اللاعب أ';
    }
    return this.api.currentLanguage === 'en' ? 'Player B' : 'اللاعب ب';
  }

  /**
   * Add/View result popups: localized + fixTeamName, or static Player A/B when detail is missing.
   */
  getIndividualPlayerDisplayLabel(playerDetail: any, side: 'A' | 'B'): string {
    const raw = this.getLocalizedIndividualPlayerRawName(playerDetail);
    if (raw) {
      const fixed = this.api.fixTeamName(raw);
      return fixed || this.getStaticIndividualPlayerLabel(side);
    }
    return this.getStaticIndividualPlayerLabel(side);
  }

  /**
   * Ongoing / Upcoming / Completed list cards: localized name or '--' (never Player A/B placeholders).
   */
  getIndividualPlayerListLabel(playerDetail: any): string {
    if (playerDetail == null) {
      return '--';
    }
    const raw = this.getLocalizedIndividualPlayerRawName(playerDetail);
    if (raw) {
      const fixed = this.api.fixTeamName(raw);
      return fixed || '--';
    }
    return '--';
  }

  /** Athletic card: localized sub-sport label from match payload. */
  getAthleticSubSportDisplay(data: any): string {
    const raw =
      data?.sportName ??
      data?.sport_name ??
      data?.subSport ??
      data?.sub_sport ??
      '';
    const key = String(raw || '').trim().toLowerCase();
    if (!key) return '--';
    const labels: Record<string, { en: string; ar: string }> = {
      'running': { en: 'Running', ar: 'الجري' },
      'long jump': { en: 'Long Jump', ar: 'الوثب الطويل' },
      'shot put': { en: 'Shot Put', ar: 'دفع الجلة' },
    };
    const m = labels[key];
    if (m) return this.api.currentLanguage === 'en' ? m.en : m.ar;
    return this.api.currentLanguage === 'en'
      ? this.api.fixTeamName(String(raw))
      : String(raw);
  }

  /** Athletic card: localized category (e.g., 60m) from match payload. */
  getAthleticCategoryDisplay(data: any): string {
    const raw =
      data?.sportCategoryName ??
      data?.sport_category_name ??
      data?.trackCategory ??
      data?.track_category ??
      '';
    const s = String(raw || '').trim();
    if (!s) return '--';
    return /m$/i.test(s) ? s : `${s}m`;
  }

  /** Athletic card: list participating players in match (localized names). */
  getAthleticParticipantsDisplay(data: any): string {
    const names: string[] = [];
    const addName = (detail: any) => {
      const n = this.getIndividualPlayerListLabel(detail);
      if (!n || n === '--') return;
      if (!names.includes(n)) names.push(n);
    };
    const players = Array.isArray(data?.players)
      ? data.players
      : Array.isArray(data?.teamMatches?.[0]?.players)
        ? data.teamMatches[0].players
        : [];
    players.forEach((p: any) => addName(p?.playerInfo || p?.playerDetail || p));
    addName(data?.playerADetail);
    addName(data?.playerBDetail);
    return names.length ? names.join(', ') : '--';
  }

  /** Athletic card summary line: participants + sub-sport + category. */
  getAthleticMatchSummaryLine(data: any): string {
    const participantsLabel = this.api.currentLanguage === 'en' ? 'Players' : 'اللاعبون';
    const subSportLabel = this.api.currentLanguage === 'en' ? 'Sub-sport' : 'النشاط الفرعي';
    const categoryLabel = this.api.currentLanguage === 'en' ? 'Category' : 'الفئة';
    const participants = this.getAthleticParticipantsDisplay(data);
    const subSport = this.getAthleticSubSportDisplay(data);
    const category = this.getAthleticCategoryDisplay(data);
    return `${participantsLabel}: ${participants} | ${subSportLabel}: ${subSport} | ${categoryLabel}: ${category}`;
  }

  /** Text direction for list card player name (no static Player A/B in direction). */
  getIndividualPlayerListTeamNameDirection(
    playerDetail: any,
    schoolInfo: any,
    side: 'A' | 'B'
  ): 'rtl' | 'ltr' | 'auto' {
    const raw =
      playerDetail == null ? null : this.getLocalizedIndividualPlayerRawName(playerDetail);
    const name = raw ?? undefined;
    const payload =
      side === 'A'
        ? { name, school_a_Info: schoolInfo }
        : { name, school_b_Info: schoolInfo };
    return this.getTeamNameDirection(payload);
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
   * - Any role when leagueType === GENERAL, subLeagueType === KNOCKOUT and resultStatus === 'Pending'
   * - For role play_ground_co (for ball sports only), always hide in GENERAL + KNOCKOUT
   */
  isGeneralFinalKnockoutPending(game: any): boolean {
    const isGeneralFinalPending =
      game?.leagueType === 'GENERAL' &&
      game?.subLeagueType === 'KNOCKOUT' &&
      game?.resultStatus === 'Pending';

    const isPlaygroundCoGeneralFinal =
      this.userData?.role === 'play_ground_co' &&
      this.isBallSport() &&
      game?.leagueType === 'GENERAL' &&
      game?.subLeagueType === 'KNOCKOUT';

    return isGeneralFinalPending || isPlaygroundCoGeneralFinal;
  }

  /**
   * Whether to show assigned roles list (referee / media / reporting / field / scouter) for a game card.
   *
   * Default behaviour (existing):
   * - Show when leagueType !== 'ELITE' and subLeagueType !== 'KNOCKOUT'
   * - Hide for ELITE KNOCKOUT (handled by dedicated component)
   *
   * New requirement:
   * - For role play_ground_co in ball sports (basketball, volleyball, handball, football),
   *   show roles even when leagueType === 'GENERAL' and subLeagueType === 'KNOCKOUT'.
   */
  shouldShowRoles(game: any): boolean {
    if (!game) return false;

    const isEliteFinalKnockout =
      game.leagueType === 'ELITE' && game.subLeagueType === 'KNOCKOUT';
    if (isEliteFinalKnockout) {
      // Still handled separately by <app-elite-knockout-assigned-roles>
      return false;
    }

    const isGeneralFinalKnockout =
      game.leagueType === 'GENERAL' && game.subLeagueType === 'KNOCKOUT';

    if (
      isGeneralFinalKnockout &&
      this.isBallSport()
    ) {
      return true;
    }

    // Fallback to original condition
    return game.leagueType !== 'ELITE' && game.subLeagueType !== 'KNOCKOUT';
  }

  /** Activities card (Ongoing/Upcoming): Taekwondo should always show assigned roles block. */
  shouldShowRolesForOngoingUpcoming(game: any): boolean {
    if (String(this.sportsTypeByStorage || '').toLowerCase() === 'taekwondo') return true;
    return this.shouldShowRoles(game);
  }

  /** Profile is needed for certain default filters (e.g., taekwondo weight for individual_player). */
  private profileLoaded: boolean = false;
  private isTaekwondoIndividualPlayer(): boolean {
    return (
      String(this.sportsTypeByStorage || '').toLowerCase() === 'taekwondo' &&
      String(this.userData?.role || '').toLowerCase() === 'individual_player'
    );
  }

  /** individual_player on athletic or taekwondo (minimal filter UI). */
  private isIndividualPlayerAthleticOrTaekwondo(): boolean {
    const sport = String(this.sportsTypeByStorage || '').toLowerCase();
    return (
      String(this.userData?.role || '').toLowerCase() === 'individual_player' &&
      (sport === 'athletic' || sport === 'taekwondo')
    );
  }

  /** Education level id from getcoachfilter for individual_player athletic/taekwondo. */
  private getIndividualPlayerCoachFilterEducationLevelId(): string | null {
    if (!this.isIndividualPlayerAthleticOrTaekwondo()) return null;
    const id = String(this.activitiesCoachFilterEducationLevelId || '').trim();
    return id || null;
  }

  private captureCoachFilterEducationLevelForIndividualPlayer(row0: any): void {
    if (!this.isIndividualPlayerAthleticOrTaekwondo()) return;
    const eduRaw = Array.isArray(row0?.educationLevel) ? row0.educationLevel : [];
    if (!eduRaw.length) return;
    const desired = this.effectiveEducationFilterGender(); // 'boy' | 'girl' | ''
    const normalizeGender = (g: any): 'boy' | 'girl' | '' => {
      const s = String(g ?? '').trim().toLowerCase();
      if (s === 'boy' || s === 'boys' || s === 'male') return 'boy';
      if (s === 'girl' || s === 'girls' || s === 'female') return 'girl';
      return '';
    };
    const pickByGender = (): any | null => {
      if (!desired) return null;
      for (const item of eduRaw) {
        if (!item || typeof item !== 'object') continue;
        const g1 = normalizeGender((item as any).gender);
        const g2 = normalizeGender((item as any).forGender);
        const g3 = normalizeGender((item as any).genderType);
        const g4 = normalizeGender((item as any).genderName);
        const g = g1 || g2 || g3 || g4;
        if (g && g === desired) return item;
      }
      return null;
    };

    const chosen = pickByGender() ?? eduRaw[0];
    const id = String(chosen?._id ?? chosen?.id ?? chosen?.value ?? '').trim();
    if (!id) return;
    this.activitiesCoachFilterEducationLevelId = id;
    this.resolvedEducationLevelIdForApis = id;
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
    if (this.isReportHiddenSport()) return;
    // Open as right-side drawer (reuse existing side modal styling)
    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class').addClass('open-contractZoom');
  }

  public league_scope_settings: any;

  /** Tell top-nav to show "Match Commissioner" only for ELITE commissioner context. */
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

  /** When ELITE match commissioner gender filter is active, `activitiesEliteGender` drives list APIs. */
  usesEliteActivitiesGenderFromFilter(): boolean {
    return this.showEliteGenderFilterInActivities();
  }

  /** When ELITE commissioner gender filter is shown: true = Male + Female; false = profile gender only. */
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

  /** Gender sent to `individual/v1/filters` and related list APIs (`boy` | `girl`). */
  private getFiltersApiGender(): 'boy' | 'girl' {
    const eg = this.effectiveEducationFilterGender();
    if (eg === 'boy' || eg === 'girl') return eg;
    return this.userData?.gender === 'girl' ? 'girl' : 'boy';
  }

  /** Boy/girl for ELITE commissioner filter + list APIs; otherwise profile gender. */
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
    this.forceResetTaekwondoWeightBeltOnNextLoad = true;
    this.form.patchValue({ educationLevel: '', educationLevelMale: '', weightCategory: [], beltLevel: [] }, { emitEvent: false });
    try {
      localStorage.removeItem('weightCategory');
      localStorage.removeItem('weightClass');
    } catch {
      // ignore
    }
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
      this.loadCoachesByDefault();
      this.loadSchoolsByDefault();
      // Taekwondo: wait for individual/v1/filters (called from getDropDownListData) to set default weight.
      if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'taekwondo') {
        this.getSchoolLeagueActivities();
      }
      this.loadFieldsByDefault();
    });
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

  /** Load `common/v1/staticMessages` (same as internal My Activities — commissioner gender dropdown policy). */
  private fetchStaticMessages(): void {
    const sub = this.api.getData(this.api.apiUrl.staticMessages, {}).subscribe({
      next: (resp: any) => {
        this.applyStaticMessagesFromResponse(resp);
        this.staticMessagesLoaded = true;
        this.syncEliteMatchCommissionerGenderToPolicy();
        this.syncTopNavEliteCommissionerContext();
      },
      error: () => {
        this.staticMessages = [];
        this.needToShowMatchCommissionGenderInMyActivity = null;
        this.staticMessagesLoaded = true;
      },
    });
    this.subscriptions.push(sub);
  }

  /** Parse staticMessages API body (supports `data` or nested `data.data`, array or object). */
  private applyStaticMessagesFromResponse(resp: any): void {
    const root = resp?.data;
    const d =
      root && typeof root === 'object' && !Array.isArray(root) && root.data && typeof root.data === 'object'
        ? root.data
        : root;

    if (d && typeof d === 'object' && !Array.isArray(d)) {
      this.staticMessages = Array.isArray((d as any).staticMessages) ? (d as any).staticMessages : [];
      this.needToShowMatchCommissionGenderInMyActivity =
        (d as any).needToShowMatchCommissionGenderInMyActivity ?? null;
    } else if (Array.isArray(d)) {
      this.staticMessages = d;
      this.needToShowMatchCommissionGenderInMyActivity = null;
    } else if (Array.isArray(root)) {
      this.staticMessages = root;
      this.needToShowMatchCommissionGenderInMyActivity = null;
    } else {
      this.staticMessages = [];
      this.needToShowMatchCommissionGenderInMyActivity = null;
    }
  }

  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {};
    if (this.userRole != 'individual_player') {

      this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
        if (res.status === 200) {
          this.userProfileData = res.data;
          this.profileLoaded = true;
          if (res.data?.leagueScopeSettings && Array.isArray(res.data.leagueScopeSettings)) {
            this.leagueScopeService.setLeagueScopeSettings(res.data.leagueScopeSettings);
            this.initializeDefaultSelectedTabFromLeagueScopeIfNeeded();

            // get the league scope settings for athletic GENERAL
            for (let i = 0; i < res.data.leagueScopeSettings.length; i++) {
              if (res.data.leagueScopeSettings[i].sportType === "athletic") {
                const leagueType = res.data.leagueScopeSettings[i].leagueType;
                for (let j = 0; j < leagueType.length; j++) {
                  if (leagueType[j].league === "GENERAL") {
                    this.league_scope_settings = leagueType[j];
                    console.log("this.league_scope_settings", this.league_scope_settings);
                  }
                }
              }
            }

          }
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
          if (!this.staticMessagesLoaded) {
            this.fetchStaticMessages();
          } else {
            this.syncEliteMatchCommissionerGenderToPolicy();
          }
          this.syncTopNavEliteCommissionerContext();
        }
      });
    } else {
      this.api.getData(this.api.apiUrl.individualProfile, obj).subscribe((res: any) => {
        if (res.status === 200) {
          this.userProfileData = res.data;
          this.profileLoaded = true;
          // Taekwondo (individual_player): prefer weightCategory from profile (e.g. "U 37KG").
          this.applyProfileTaekwondoWeightCategoryToFormIfNeeded();
          if (this.isIndividualPlayerMinimalFiltersOnly()) {
            this.loadFieldsByDefault();
          }
          // Even if leagueScopeSettings is missing, ensure first activities hit happens after profile is ready.
          if (this.isTaekwondoIndividualPlayer()) {
            this.getSchoolLeagueActivities();
          }
          if (res.data?.leagueScopeSettings && Array.isArray(res.data.leagueScopeSettings)) {
            this.leagueScopeService.setLeagueScopeSettings(res.data.leagueScopeSettings);
            this.initializeDefaultSelectedTabFromLeagueScopeIfNeeded();

            // get the league scope settings for athletic GENERAL
            for (let i = 0; i < res.data.leagueScopeSettings.length; i++) {
              if (res.data.leagueScopeSettings[i].sportType === "athletic") {
                const leagueType = res.data.leagueScopeSettings[i].leagueType;
                for (let j = 0; j < leagueType.length; j++) {
                  if (leagueType[j].league === "GENERAL") {
                    this.league_scope_settings = leagueType[j];
                    console.log("this.league_scope_settings", this.league_scope_settings);
                  }
                }
              }
            }
          }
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
          if (!this.staticMessagesLoaded) {
            this.fetchStaticMessages();
          } else {
            this.syncEliteMatchCommissionerGenderToPolicy();
          }
          this.syncTopNavEliteCommissionerContext();
        }
      });
    }

  }

  /** Taekwondo + individual_player: extract weight string from profile response. */
  private getProfileTaekwondoWeightValue(): string | null {
    try {
      const raw =
        (this.userProfileData && (this.userProfileData as any).weight) ||
        (this.userProfileData && (this.userProfileData as any).data && (this.userProfileData as any).data.weight) ||
        (this.userProfileData && (this.userProfileData as any).user && (this.userProfileData as any).user.weight) ||
        null;
      const v = String(raw ?? '').trim();
      return v ? v : null;
    } catch {
      return null;
    }
  }

  /**
   * Taekwondo + individual_player: set default weightCategory from profile weight,
   * so activities calls use that value instead of the first dropdown option.
   */
  private applyProfileTaekwondoWeightCategoryToFormIfNeeded(): void {
    const sportLc = String(this.sportsTypeByStorage || '').toLowerCase();
    const roleLc = String(this.userData?.role || '').toLowerCase();
    if (sportLc !== 'taekwondo' || roleLc !== 'individual_player') return;

    const preferred = this.getProfileTaekwondoWeightValue();
    if (!preferred) return;

    const ctrl = this.form?.get('weightCategory');
    const current = ctrl?.value;
    const hasSelected = Array.isArray(current) ? current.length > 0 : !!current;
    if (hasSelected) return;

    const list = Array.isArray(this.weightCategoryListFromApi) ? this.weightCategoryListFromApi : [];
    let match = list.find((w: any) => String(w?.id ?? '').trim() === preferred)
      || list.find((w: any) => String(w?.en ?? '').trim() === preferred)
      || list.find((w: any) => String(w?.ar ?? '').trim() === preferred);

    if (!match) {
      match = { id: preferred, en: preferred, ar: preferred };
      // Keep it visible in dropdown even if API list doesn't include it.
      this.weightCategoryListFromApi = [match, ...list];
    }
    ctrl?.patchValue([match], { emitEvent: false });
  }

  /** Taekwondo + individual_player: ensure activities payload includes profile weightCategory (even before dropdown loads). */
  private ensureTaekwondoWeightCategoryFromProfileForActivities(obj: any): void {
    const sportLc = String(this.sportsTypeByStorage || '').toLowerCase();
    const roleLc = String(this.userData?.role || '').toLowerCase();
    if (sportLc !== 'taekwondo' || roleLc !== 'individual_player') return;

    const preferred = this.getProfileTaekwondoWeightValue();
    if (!preferred) return;

    // Always prefer profile weight (even if dropdown default selected a different one).
    const already = String(obj?.weightCategory ?? '').trim();
    if (!already || already !== preferred) {
      obj.weightCategory = preferred;
    }
  }

  /**
   * Home-like behavior: choose default GENERAL/ELITE tab from leagueScopeSettings.
   * Only applies for role `individual_player`.
   */
  private initializeDefaultSelectedTabFromLeagueScopeIfNeeded(): void {
    if (this.didInitTabFromLeagueScope || this.didInitTabFromHomeLeagueType) return;
    if (String(this.userData?.role || '').toLowerCase() !== 'individual_player') return;
    const sportType = String(this.sportsTypeByStorage || '').toLowerCase();
    if (!sportType) return;

    const sportSettings = this.leagueScopeService.getLeagueScopeSettingBySportType(sportType);
    const leagues: any[] =
      sportSettings && Array.isArray((sportSettings as any).leagueType) ? (sportSettings as any).leagueType : [];
    if (!leagues.length) return;

    const enabled = (name: 'GENERAL' | 'REGIONAL' | 'ELITE'): boolean => {
      const row = leagues.find((lt: any) => String(lt?.league || '').toUpperCase() === name);
      return !!row && row.isLeagueType === true;
    };

    const nextTab: 'GENERAL' | 'REGIONAL' | 'ELITE' =
      enabled('GENERAL') ? 'GENERAL' : (enabled('ELITE') ? 'ELITE' : (enabled('REGIONAL') ? 'REGIONAL' : 'GENERAL'));

    this.didInitTabFromLeagueScope = true;
    this.selectedTab = nextTab;
    this.normalizeSubLeagueTypeForCurrentTab();
    // Ensure initial API payload uses the default-selected tab.
    this.getSchoolLeagueActivities();
  }

  /**
   * If Home cached a last leagueType for this sport (from getLeagueDetail),
   * use it to default-select Activities GENERAL/ELITE tab for role individual_player.
   */
  private applyDefaultSelectedTabFromHomeLeagueTypeCacheIfNeeded(): void {
    if (this.didInitTabFromHomeLeagueType) return;
    const sportLc = String(this.sportsTypeByStorage || '').toLowerCase();
    // Requirement:
    // - Taekwondo: use homeLeagueType_taekwondo (already implemented) for every role.
    // - Athletic: use `leaguge_type_for_activities` (cached by Home getLeagueDetail) to default GENERAL/ELITE.
    if (sportLc !== 'taekwondo' && sportLc !== 'athletic') return;
    try {
      const raw =
        sportLc === 'athletic'
          ? localStorage.getItem('leaguge_type_for_activities')
          : localStorage.getItem(`homeLeagueType_${sportLc}`);
      const lt = String(raw || '').toUpperCase();
      if (sportLc === 'athletic') {
        if (lt === 'GENERAL' || lt === 'ELITE') {
          this.didInitTabFromHomeLeagueType = true;
          this.selectedTab = lt;
          this.normalizeSubLeagueTypeForCurrentTab();
        }
        return;
      }
      // taekwondo
      if (lt === 'GENERAL' || lt === 'ELITE' || lt === 'REGIONAL') {
        this.didInitTabFromHomeLeagueType = true;
        this.selectedTab = lt;
        this.normalizeSubLeagueTypeForCurrentTab();
      }
    } catch (_e) {
      // ignore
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

  /** Show sub-stage row when selected tab has at least one stage (GROUPING_STAGE, KNOCKOUT) true. */
  shouldShowSubStageButtons(): boolean {
    const config = this.getCurrentLeagueTypeConfig();
    if (!config) return false;
    return !!(config.GROUPING_STAGE || config.KNOCKOUT || config.KNOCKOUT);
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
    return config ? !!config.KNOCKOUT : false;
  }

  /** When tab changes, ensure selectedCitySubLeagueType is allowed for the new tab; prefer value from storage (subLeagueType_Knockout_Flow), else first allowed. */
  private normalizeSubLeagueTypeForCurrentTab(): void {
    const config = this.getCurrentLeagueTypeConfig();
    if (!config) return;
    const allowedList: ('GROUPING_STAGE' | 'KNOCKOUT')[] = [];
    if (config.GROUPING_STAGE) allowedList.push('GROUPING_STAGE');
    if (config.KNOCKOUT) allowedList.push('KNOCKOUT');
    if (config.KNOCKOUT) allowedList.push('KNOCKOUT');
    if (allowedList.length === 0) return;
    if (!allowedList.includes(this.selectedCitySubLeagueType)) {
      const stored = this.storageService.getItem('subLeagueType_Knockout_Flow');
      const storedValid = stored === 'GROUPING_STAGE' || stored === 'KNOCKOUT' || stored === 'KNOCKOUT';
      this.selectedCitySubLeagueType = (storedValid && allowedList.includes(stored)) ? stored : allowedList[0];
    }
  }

  /** True when individual-player activities are opened for taekwondo (`type` in storage). */
  isActivitiesTaekwondoSport(): boolean {
    return (this.sportsTypeByStorage || '').toString().toLowerCase() === 'taekwondo';
  }

  /**
   * View Result popup: show reason row for taekwondo when winner is A or B and `zero_case_match` is Withdraw or RegularWin.
   */
  shouldShowTaekwondoViewResultReason(): boolean {
    if (!this.isActivitiesTaekwondoSport()) return false;
    if (this.viewSelectedWinnerTeamId !== 'A' && this.viewSelectedWinnerTeamId !== 'B') {
      return false;
    }
    return (
      this.viewSelectedWinReason === 'Withdraw' || this.viewSelectedWinReason === 'RegularWin'
    );
  }

  /** Localized win reason for read-only View Result (matches Add Result options). */
  getTaekwondoViewResultReasonDisplay(): string {
    const r = this.viewSelectedWinReason;
    const en = this.api.currentLanguage === 'en';
    if (r === 'Withdraw') return en ? 'Withdraw' : 'انسحاب';
    if (r === 'RegularWin') return en ? 'Regular Win' : 'فوز عادي';
    return '';
  }

  // Winner Selection
  private deriveWinnerSelectionFromMatchData(gameData: any): { selectedWinnerTeamId: 'A' | 'B' | 'Both'; winReason: 'Withdraw' | 'RegularWin' | '' } {
    const zeroCase = gameData?.zero_case_match;

    if (zeroCase === 'WithdrawBoth') {
      return { selectedWinnerTeamId: 'Both', winReason: '' };
    }

    const lead = gameData?.lead;
    const aId = gameData?.playerId_a;
    const bId = gameData?.playerId_b;
    const selectedWinnerTeamId: 'A' | 'B' = lead === aId ? 'A' : 'B';

    const winReason: 'Withdraw' | 'RegularWin' = zeroCase === 'Withdraw' ? 'Withdraw' : 'RegularWin';
    return { selectedWinnerTeamId, winReason };
  }

  openViewResultPopup(template: any, data: any): void {
    this.selectedGameData = data;

    const matchId = data?._id;
    // const subLeagueType = this.getSubLeagueTypeForApi();

    const applyAndOpen = (matchData: any) => {
      if (matchData) this.selectedGameData = matchData;
      const derived = this.deriveWinnerSelectionFromMatchData(this.selectedGameData);
      this.viewSelectedWinnerTeamId = derived.selectedWinnerTeamId;
      this.viewSelectedWinReason = derived.selectedWinnerTeamId === 'Both' ? 'WithdrawBoth' : (derived.winReason as any);
      this.api.showModal(template, 'dialog-centered', true);
    };

    if (!matchId) {
      applyAndOpen(data);
      return;
    }

    const obj: any = { matchId };
    // if (subLeagueType) obj.subLeagueType = subLeagueType;

    this.api.getData(this.api.apiUrl.individualGetTeamMatchById, obj).subscribe(
      (res: any) => {
        const match = this.extractIndividualMatchFromGetTeamByIdResponse(res, matchId);
        applyAndOpen(match ? { ...data, ...match } : data);
      },
      () => applyAndOpen(data)
    );
  }

  onUpdateResultFromView(winnerTemplate: any): void {
    // Taekwondo rule: after approval, only RTC can update result.
    if (!this.canUpdateResultFromView()) {
      return;
    }
    this.api.hideModal();
    this.openModeWinnerSelection(winnerTemplate, this.selectedGameData, 'a', 'edit');
  }

  canUpdateResultFromView(): boolean {
    const sport = String(this.sportsTypeByStorage || '').toLowerCase();
    if (sport !== 'taekwondo') return true;
    const isApproved = String(this.selectedGameData?.resultStatus || '').toLowerCase() === 'approved';
    if (!isApproved) return true;
    if (this.userData?.role !== 'sela_reg_tech_co') return false;
    // RTC: only one edit after approval
    return this.rtcCanEditResultForMatch(this.selectedGameData);
  }

  openModeWinnerSelection(template: any, data: any, type: string, status: string) {
    this.selectedGameData = data;
    this.winnerResultIsEditMode = status === 'edit';
    this.winnerEditWasApproved =
      this.winnerResultIsEditMode && String(data?.resultStatus || '').toLowerCase() === 'approved';

    // Open winner selection as a centered dialog (not side drawer)
    if (status === 'edit') {
      const derived = this.deriveWinnerSelectionFromMatchData(data);
      this.winnerForm.reset(
        {
          selectedWinnerTeamId: derived.selectedWinnerTeamId,
          winReason: derived.selectedWinnerTeamId === 'Both' ? '' : derived.winReason,
        },
        { emitEvent: false }
      );
    } else {
      this.winnerForm.reset({
        selectedWinnerTeamId: '',
        winReason: '',
      });
    }

    this.api.showModal(template, 'dialog-centered', true);
  }

  /** When user selects Player A/B, preselect RegularWin in the reason dropdown. */
  onWinnerTeamIdChanged(teamId: string): void {
    if (teamId === 'A' || teamId === 'B') {
      this.winnerForm.patchValue({ winReason: 'RegularWin' }, { emitEvent: false });
    } else {
      // Keep Both Player Withdraw without a reason dropdown selection.
      this.winnerForm.patchValue({ winReason: '' }, { emitEvent: false });
    }
  }

  /** True when Player A or B is selected in the winner popup. */
  isWinnerPlayerSelected(): boolean {
    const v = this.winnerForm?.get('selectedWinnerTeamId')?.value;
    return v === 'A' || v === 'B';
  }

  /** Submit enabled only when a player is chosen and a reason is selected. */
  canSubmitWinnerSelection(): boolean {
    const v = this.winnerForm?.get('selectedWinnerTeamId')?.value;
    if (v === 'Both') return true;
    if (!this.isWinnerPlayerSelected()) return false;
    const r = this.winnerForm?.get('winReason')?.value;
    return r === 'RegularWin' || r === 'Withdraw';
  }

  submitWinnerSelection(): void {
    if (!this.canSubmitWinnerSelection()) return;
    if (!this.selectedGameData?._id) return;

    const selectedWinner = this.winnerForm.value.selectedWinnerTeamId;
    const winReason = this.winnerForm.value.winReason;

    // Build request payload based on selection:
    // - Player A/B: include `lead` + `zero_case_match` (Withdraw/RegularWin)
    // - Both Player Withdraw: include only `zero_case_match: WithdrawBoth`
    const obj: any = {};
    if (selectedWinner === 'Both') {
      obj.zero_case_match = 'WithdrawBoth';
    } else {
      obj.lead = selectedWinner === 'A' ? this.selectedGameData.playerId_a : this.selectedGameData.playerId_b;
      if (winReason === 'Withdraw') obj.zero_case_match = 'Withdraw';
      else if (winReason === 'RegularWin') obj.zero_case_match = 'RegularWin';
    }
    console.log("obj:", obj)

    this.api.postData(this.api.apiUrl.individualAddResult + '/' + this.selectedGameData._id, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.hideModal();
        // RTC: count the one allowed edit after approval (taekwondo).
        if (this.rtcIsRole() && this.winnerResultIsEditMode && this.winnerEditWasApproved) {
          this.rtcMarkEditedAfterApproval(this.selectedGameData?._id);
        }
        this.getSchoolLeagueActivities();
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
      } else {
        this.api.toastr.error(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
      }
    });
  }



  submitAthleticHeatResult(): void {
    const obj: any = {};
    if (!this.canSubmitAthleticHeat()) {
      const distMode = this.isAthleticDistanceFieldSport(this.selectedGameData);
      const msgEn = distMode
        ? 'Please enter M and CM for each player (2 digits max, 0–99 each).'
        : 'Please enter MIN, SC and MS for each player (2 digits max, 0–59 each).';
      const msgAr = distMode
        ? 'يرجى إدخال المتر والسنتيمتر لكل لاعب (رقمان كحد أقصى، من 0 إلى 99 لكل حقل).'
        : 'يرجى إدخال دقيقة وثانية وجزء الثانية لكل لاعب (رقمان كحد أقصى، من 0 إلى 59 لكل حقل).';
      this.api.toastr.error(this.api.currentLanguage === 'en' ? msgEn : msgAr);
      return;
    }
    const d = this.selectedGameData;
    if (!d?._id) return;

    const distMode = this.isAthleticDistanceFieldSport(d);
    const rawLanes = this.athleticHeatLanes.getRawValue() as Array<{
      playerId: string;
      min: string;
      sec: string;
      ms: string;
      distM: string;
      distCm: string;
    }>;
    // const athletic_results = rawLanes.map((row, i) => {
    //   const pid = row.playerId?.trim() || this.getAthleticPlayerIdForLane(i, d);
    //   const minutes = +row.min || 0;
    //   const seconds = +row.sec || 0;
    //   const milliseconds = +row.ms || 0;
    //   const running_time = minutes * 60 * 1000 + seconds * 1000 + milliseconds;
    //   const base: any = {
    //     lane: i < 26 ? String.fromCharCode(65 + i) : String(i + 1),
    //     minutes,
    //     seconds,
    //     milliseconds,
    //     running_time,
    //   };
    //   if (pid) base.playerId = pid;
    //   return base;
    // });

    const pidAt = (row: typeof rawLanes[0], i: number) =>
      this.normalizeIndividualPlayerId(
        (row.playerId && String(row.playerId).trim()) || this.getAthleticPlayerIdForLane(i, d)
      );

    const rows = rawLanes.map((lane, i) => {
      const playerId = pidAt(lane, i);
      const prev = Array.isArray(d?.players) ? d.players[i] : null;
      if (distMode) {
        const m = Math.min(99, parseInt(String(lane.distM ?? '0'), 10) || 0);
        const cm = Math.min(99, parseInt(String(lane.distCm ?? '0'), 10) || 0);
        // Long jump / shot put payload expects total centimeters (e.g. 1m 2cm => 102).
        const distance = m * 100 + cm;
        return {
          playerId,
          running_time: 0,
          distance,
          _lane: i,
        };
      }
      const minutes = parseInt(String(lane.min ?? '0'), 10) || 0;
      const seconds = parseInt(String(lane.sec ?? '0'), 10) || 0;
      const milliseconds = parseInt(String(lane.ms ?? '0'), 10) || 0;
      const running_time = this.encodeAthleticMinSecMsToRunningTime(minutes, seconds, milliseconds);
      return {
        playerId,
        running_time,
        distance: typeof prev?.distance === 'number' ? prev.distance : 0,
        _lane: i,
      };
    });

    const ranked = [...rows]
      .filter((r) => r.playerId)
      .sort((a, b) => {
        if (distMode) {
          if (b.distance !== a.distance) {
            return b.distance - a.distance;
          }
          return a._lane - b._lane;
        }
        if (a.running_time !== b.running_time) {
          return a.running_time - b.running_time;
        }
        return a._lane - b._lane;
      });
    const rankByPlayerId = new Map<string, number>();
    ranked.forEach((r, idx) => rankByPlayerId.set(r.playerId, idx + 1));
    const leadPlayerId = ranked[0]?.playerId ?? null;

    if (this.selectedGameData?.sportName == 'running') {
      const statRow = (r: (typeof rows)[0]) => ({
        playerId: r.playerId,
        running_time: r.running_time,
      });
      obj.playerStats = rows.map(statRow);
    } else {
      const statRow = (r: (typeof rows)[0]) => ({
        playerId: r.playerId,
        distance: r.distance,
      });
      obj.playerStats = rows.map(statRow);
    }
    // const statRow = (r: (typeof rows)[0]) => ({
    //   playerId: r.playerId,
    //   running_time: r.running_time,
    //   distance: r.distance,
    //   rank: r.playerId ? rankByPlayerId.get(r.playerId) ?? 0 : 0,
    //   iswin: !!(leadPlayerId && r.playerId && r.playerId === leadPlayerId),
    // });

    // obj.playerStats = rows.map(statRow);
    if (leadPlayerId) {
      obj.lead = leadPlayerId;
    }
    // console.log(">>>>>", obj)
    // return;
    this.api.loaderOn(true);
    this.api.postData(this.api.apiUrl.individualAddResult + '/' + this.selectedGameData._id, obj).subscribe(
      (res: any) => {
        this.api.loaderOn(false);
        if (res.status === 200) {
          this.cacheAthleticSubmittedPlayerStats(this.selectedGameData._id, obj.playerStats);
          this.api.hideModal();
          // RTC: count the one allowed edit after approval (athletic).
          if (this.rtcIsRole() && this.athleticHeatResultIsEdit && this.athleticEditWasApproved) {
            this.rtcMarkEditedAfterApproval(this.selectedGameData?._id);
          }
          this.getSchoolLeagueActivities();
          this.api.toastr.success(this.api.currentLanguage === 'en' ? res.message.en : res.message.ar);
        } else {
          this.api.toastr.error(this.api.currentLanguage === 'en' ? res.message?.en : res.message?.ar);
        }
      },
      () => {
        this.api.loaderOn(false);
      }
    );
  }


  // Athletic Category Dropdown
  getAthleticCategoryDropdown(): void {
    const params: any = { sportType: String(this.sportType || this.sportsTypeByStorage || 'athletic').toLowerCase() };
    this.api.getData(this.api.apiUrl.individualGetCoachFilter, params).subscribe({
      next: (res: any) => {
        const row0 = res?.data?.[0] || {};
        this.captureCoachFilterEducationLevelForIndividualPlayer(row0);
        if (this.isIndividualPlayerMinimalFiltersOnly()) {
          setTimeout(() => this.loadFieldsByDefault(), 0);
        }
        if (res.status === 200 && Array.isArray(row0?.sportName)) {
          const rawList: any[] = row0.sportName;
          const canonical: string[] = [];
          const seen = new Set<string>();
          for (const v of rawList) {
            const key = this.normalizeAthleticSportNameKey(v);
            if (!key) continue;
            if (key === 'taekwondo') continue; // same as Home: do not show in Athletic context
            if (seen.has(key)) continue;
            seen.add(key);
            canonical.push(key);
          }
          // Match Home sequence for Athletic
          const preferred = ['running', 'long jump', 'shot put'];
          const ordered = [
            ...preferred.filter((id) => seen.has(id)),
            ...canonical.filter((id) => !preferred.includes(id)),
          ];
          this.sportNameArray = ordered.map((id) => this.toSportNameItem(id));
        } else {
          this.sportNameArray = [];
        }

        // Athletic: capture Running track categories from API so UI matches backend options.
        const rawTrack = Array.isArray(row0?.trackCategory) ? row0.trackCategory : [];
        this.athleticRunningTrackCategoryFromApi = rawTrack
          .map((v: any) => String(v ?? '').trim())
          .filter((v: string) => !!v);

        this.applyStoredSportNameToForm();
        this.applyDefaultAthleticSportAndTrackSelections();
      },
      error: () => {
        this.sportNameArray = [];
        this.athleticRunningTrackCategoryFromApi = [];
        this.applyDefaultAthleticSportAndTrackSelections();
      }
    });
  }

  onSportNameChange(_: any): void {
    const raw = this.form.get('sportName')?.value;
    const selectedId = this.normalizeSportNameIdFromFormValue(raw);
    this.runningSportEnable = selectedId === 'running';
    if (this.runningSportEnable) {
      const list = (this.athleticRunningTrackCategoryFromApi && this.athleticRunningTrackCategoryFromApi.length > 0)
        ? this.athleticRunningTrackCategoryFromApi
        : ['60', '120', '600'];
      this.trackCategoryArray = [...list]
        .sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0))
        .map((v) => ({ _id: v, en: `${v} meter`, ar: `${v} متر` }));
      // When options arrive, prefer Home stored selection (e.g. 600) over default.
      const appliedStored = this.applyStoredTrackCategoryToForm(true);

      // If user switched away from running and back again, ensure we select a default distance.
      // Requirement: when selecting Running, auto-select the first track category if none is selected.
      const ctrl = this.form?.get('trackCategory');
      const cur = ctrl?.value;
      const hasCur = Array.isArray(cur) ? cur.length > 0 : !!cur;
      if (!appliedStored && !hasCur && Array.isArray(this.trackCategoryArray) && this.trackCategoryArray.length > 0) {
        ctrl?.patchValue([this.trackCategoryArray[0]], { emitEvent: false });
      }

      // Now that trackCategory is selected (stored or default), refresh players list.
      try { this.getPlayersList(); } catch (_e) { /* ignore */ }
      return;
    }
    this.trackCategoryArray = [];
    this.form?.get('trackCategory')?.patchValue([], { emitEvent: false });
    // Shot put / long jump: hit API immediately (no trackCategory).
    if (String(this.sportsTypeByStorage || '').toLowerCase() === 'athletic') {
      try { this.getPlayersList(); } catch (_e) { /* ignore */ }
    }
  }

  onTrackCategoryChange(_: any): void {
    // Running only: hit API when user selects trackCategory.
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'athletic') return;
    if (this.getSelectedSportNameId() !== 'running') return;
    const tc = this.getSelectedTrackCategory();
    if (!tc) return;
    try { this.getPlayersList(); } catch (_e) { /* ignore */ }
  }

  private readWeightCategorySelectionFromLocalStorage(): string | null {
    try {
      const raw = localStorage.getItem('weightCategory') || localStorage.getItem('weightClass');
      if (raw == null || raw === '' || raw === 'null') return null;
      const parsed = JSON.parse(raw);
      const normalize = (v: any): string =>
        String((v && (v.id ?? v._id ?? v.weightCategory ?? v.weightCategroy ?? v)) ?? '').trim();
      if (Array.isArray(parsed) && parsed.length > 0) {
        const one = normalize(parsed[0]);
        return one ? one : null;
      }
      const one = normalize(parsed);
      return one ? one : null;
    } catch {
      return null;
    }
  }

  /** Taekwondo: apply Home-stored weight selection (FTC / coach / etc.). */
  private applyStoredWeightCategoryToForm(force = false): boolean {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'taekwondo') return false;
    const stored = this.readWeightCategorySelectionFromLocalStorage();
    if (!stored) return false;
    const ctrl = this.form?.get('weightCategory');
    const current = ctrl?.value;
    const currentId = Array.isArray(current) && current.length > 0
      ? String(current[0]?.id ?? current[0]?._id ?? current[0] ?? '').trim()
      : '';
    if (!force && currentId) return false;
    if (!force && currentId === stored) return false;

    const list = Array.isArray(this.weightCategoryListFromApi) ? this.weightCategoryListFromApi : [];
    const match =
      list.find((w: any) => String(w?.id ?? '').trim() === stored) ||
      list.find((w: any) => String(w?.en ?? '').trim() === stored) ||
      list.find((w: any) => String(w?.ar ?? '').trim() === stored) ||
      { id: stored, en: stored, ar: stored };
    ctrl?.patchValue([match], { emitEvent: false });
    return true;
  }

  // get data for filter of weight and belt
  getWeightAndBeltData(educationLevelId?: string): void {
    if (String(this.sportsTypeByStorage || '').toLowerCase() !== 'taekwondo') return;
    const resetDefaults = this.forceResetTaekwondoWeightBeltOnNextLoad;
    this.forceResetTaekwondoWeightBeltOnNextLoad = false;

    if (resetDefaults) {
      this.weightCategoryListFromApi = [];
      this.beltColorsListFromApi = [];
      this.form?.get('weightCategory')?.patchValue([], { emitEvent: false });
      this.form?.get('beltLevel')?.patchValue([], { emitEvent: false });
    }

    const obj: any = {};
    obj.gender = this.getFiltersApiGender();
    const resolvedEdu =
      educationLevelId ||
      this.getActivitiesEducationLevelId() ||
      this.resolveEducationLevelForCoachSearch() ||
      '';
    if (resolvedEdu) {
      obj.educationLevel = resolvedEdu;
    }

    // Also send logged-in user context so filters can be constrained
    // per coach/team-manager requirements.
    const loggedInUser = this.storageService.getUser();
    if (loggedInUser && loggedInUser._id) {
      obj.userId = loggedInUser._id;
    }
    // Prefer current role
    const role = this.userData?.role || loggedInUser?.role;
    if (role) {
      obj.role = role;
    }
    this.api.getData(this.api.apiUrl.individualFilters, obj).subscribe((res: any) => {
      if (res.status === 200 && res.data) {
        let weightList: any[] = [];
        if (Array.isArray(res.data.Weight)) {
          weightList = res.data.Weight;
        } else if (Array.isArray(res.data.weightCategories)) {
          weightList = res.data.weightCategories;
        } else if (Array.isArray(res.data.weightCategory)) {
          weightList = res.data.weightCategory;
        } else if (Array.isArray(res.data)) {
          weightList = res.data;
        }
        this.weightCategoryListFromApi = weightList
          .filter((item: any) => item && (item.weightCategroy || item.weightCategory || item.id || item._id))
          .map((item: any) => ({
            id: item.weightCategroy || item.weightCategory || item.id || item._id,
            en: item.weightCategroy || item.weightCategory || item.en || item.name || '',
            ar: item.weightCategroy || item.weightCategory || item.ar || item.name || '',
          }));
        this.beltColorsListFromApi = Array.isArray(res.data.beltColors) ? res.data.beltColors : [];

        const ctrl = this.form?.get('weightCategory');
        const beltCtrl = this.form?.get('beltLevel');
        const current = ctrl?.value;
        const hasSelected = !resetDefaults && (Array.isArray(current) ? current.length > 0 : !!current);
        let didDefaultWeight = false;

        const roleLc = String(this.userData?.role || '').toLowerCase();
        const sportLc = String(this.sportsTypeByStorage || '').toLowerCase();

        // Gender change: always first weight for that gender; skip Home-stored / profile defaults.
        if (!resetDefaults && roleLc !== 'individual_player') {
          const didStored = this.applyStoredWeightCategoryToForm(true);
          if (didStored) {
            didDefaultWeight = true;
          }
        }

        if (resetDefaults || !hasSelected) {
          const list = Array.isArray(this.weightCategoryListFromApi) ? this.weightCategoryListFromApi : [];
          let picked: any = null;

          if (!resetDefaults && sportLc === 'taekwondo' && roleLc === 'individual_player') {
            const preferred = this.getProfileTaekwondoWeightValue();
            if (preferred) {
              picked =
                list.find((w: any) => String(w?.id ?? '').trim() === preferred) ||
                list.find((w: any) => String(w?.en ?? '').trim() === preferred) ||
                list.find((w: any) => String(w?.ar ?? '').trim() === preferred) ||
                { id: preferred, en: preferred, ar: preferred };
            }
          }

          if (!picked && list.length > 0) {
            picked = list[0];
          }

          if (picked) {
            if (
              !resetDefaults &&
              sportLc === 'taekwondo' &&
              roleLc === 'individual_player' &&
              !list.some((w: any) => String(w?.id ?? '').trim() === String(picked?.id ?? '').trim())
            ) {
              this.weightCategoryListFromApi = [picked, ...list];
            }
            ctrl?.patchValue([picked], { emitEvent: false });
            didDefaultWeight = true;
          } else {
            ctrl?.patchValue([], { emitEvent: false });
          }

          if (resetDefaults) {
            beltCtrl?.patchValue([], { emitEvent: false });
          }
        }

        if (resetDefaults || didDefaultWeight) {
          this.getSchoolLeagueActivities();
        }
      } else {
        this.weightCategoryListFromApi = [];
        this.beltColorsListFromApi = [];
        this.form?.get('weightCategory')?.patchValue([], { emitEvent: false });
        if (resetDefaults) {
          this.getSchoolLeagueActivities();
        }
      }
    });
  }

}

