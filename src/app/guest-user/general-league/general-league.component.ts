import { Component, Input, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  Validators,
  FormBuilder,
  FormGroup,
  FormControl,
} from '@angular/forms';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { LeagueScopeService } from '../../_services/league-scope.service';
import { TableCommonModel } from '../../shared/models/table.common.model';

declare var jQuery: any;

@Component({
  selector: 'app-guest-general-league',
  templateUrl: './general-league.component.html',
  styleUrls: ['./general-league.component.css']
})
export class GuestGeneralLeagueComponent {
  expandedTeamNames: Set<string> = new Set();
  @Input() items: { header: string, content: string, isOpen: boolean }[] = [];
  sportType: string = 'football';
  isProcessing = false;
  form: FormGroup;
  myModel;
  leagueData: any;
  infoData: any;
  leagueId: any;
  otherUsersJoinedTeam: any;
  checkIsTeamLoosed: boolean = false;
  teamLoosedMsg: any;
  myTeams: any;
  myTeam: any;
  selectedTeam: string = '';
  role = 'add';
  source: any = 'editTeamInLeague';
  playerId: any = null;
  teamId: any = '';
  isBodyClickEnable = true;
  btnDisabled = false;
  dataForDelete: any;
  itemToDelete: any;
  itemToRejoin: any;
  currentStages: any = {};
  public teamSearch: FormControl = new FormControl();
  play_type: string | null;
  active: any;
  leagueType: any;
  LeagueType: any;
  playType: any;
  subLeagueType: any;
  data: any;
  checkPermissions: any;
  public allTeamPlayerLimits: any;
  public myTeamList: any = [];
  leagueTypeData: any;
  groupArrangementData: any;
  private hasLoadedPublicFieldInfo = false;
  private preferredPlayTypeFromGuest: 'general' | 'finalKnockout' | 'knockout' | null = null;
  private readonly participantsPageSize = 10;
  athleticParticipants: any[] = [];
  // League scope service properties
  showGroupingStageButton: boolean = true;
  showKnockoutStageButton: boolean = true;
  showFinalKnockoutButton: boolean = true;
  leagueTeamPlayers: any = [];
  isAthleticSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'athletic';
  }

  /** Guest: hide Elite "grouping stage" pill for football only (inner elite league page). */
  showGuestGroupingStagePill(): boolean {
    const normalizedSport = String(this.sportType || '').toLowerCase();
    if (!(this.leagueType === 'generalLeague' || this.leagueType === 'eliteLeague')) {
      return false;
    }
    if (!this.showGroupingStageButton || this.isAthleticSport()) {
      return false;
    }
    if (normalizedSport === 'taekwondo' || normalizedSport === 'taewondo') {
      return false;
    }
    if (this.leagueType === 'eliteLeague' && normalizedSport === 'football') {
      return false;
    }
    return true;
  }

  private coerceGuestEliteFootballPlayTypeAwayFromGroupingStage(): void {
    if (this.leagueType !== 'eliteLeague' || String(this.sportType || '').toLowerCase() !== 'football') {
      return;
    }
    if (this.active === 'general') {
      this.active = 'finalKnockout';
      localStorage.setItem('playType', 'finalKnockout');
    }
  }
  constructor(
    public api: AuthService,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router,
    private leagueScopeService: LeagueScopeService,
    private cdr: ChangeDetectorRef) {

    this.form = this.fb.group({
      reason: ['', [Validators.required]]
    });
    this.sportType = this.storageService.getItem('type');
    this.myModel = new TableCommonModel();
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    const pathSegments = this.router.url.split('/').filter(Boolean);
    // Guest route is guestUser/generalLeague/:leagueId so league type is at index 1; internal is generalLeague/:leagueId at index 0
    this.leagueType = pathSegments[0] === 'guestUser' ? (pathSegments[1] || 'generalLeague') : (pathSegments[0] || 'generalLeague');
    this.storageService.setItem('newleagugeType', this.leagueType);
    //  this.getMyTeams('new');
    this.getAllTeamPlayerLimits();

  }



  toggleAccordion(item: any) {
    item.details[0].isOpen = !item.details[0].isOpen;
  }
  covenants: any = [
    { provinceID: 1, name: 'abc' },
    { provinceID: 2, name: 'abc' },
    { provinceID: 3, name: 'abc' },
    { provinceID: 4, name: 'abc' },
    { provinceID: 5, name: 'abc' },
  ];
  panelOpenState = false;
  openCoverages = false;
  indexSelectedCoverage = 1;

  ngOnInit() {
    this.covenants.forEach((_covenants) => {
      _covenants.isExpanded = false;
    });
    this.LeagueType = this.storageService.getItem('newleagugeType');
    const persistedGuestStage = this.storageService.getItem('guestSelectedStage');
    if (persistedGuestStage === 'GROUPING_STAGE') {
      this.preferredPlayTypeFromGuest = 'general';
      this.active = 'general';
      localStorage.setItem('playType', 'general');
    } else if (persistedGuestStage === 'KNOCKOUT') {
      this.preferredPlayTypeFromGuest = 'knockout';
      this.active = 'knockout';
      localStorage.setItem('playType', 'knockout');
    } else if (persistedGuestStage === 'FINAL_KNOCKOUT') {
      this.preferredPlayTypeFromGuest = 'finalKnockout';
      this.active = 'finalKnockout';
      localStorage.setItem('playType', 'finalKnockout');
    } else if (this.LeagueType == 'eliteLeague' && this.api.constants.version == 'v2') {
      localStorage.setItem('playType', 'knockout');
    } else {
      localStorage.setItem('playType', 'general');
    }
    if (this.isAthleticSport() && (this.leagueType === 'generalLeague' || this.leagueType === 'eliteLeague')) {
      this.active = 'finalKnockout';
      localStorage.setItem('playType', 'finalKnockout');
    }
    this.coerceGuestEliteFootballPlayTypeAwayFromGroupingStage();
    // Initialize league scope settings
    this.initializeLeagueScopeSettings();

    // Once league type/stage is known from backend, load initial data
    this.getLeagueTypeFromSchoolApi();

    console.log("7May2026")
  }

  /**
   * Resolve correct league stage from backend and ensure local storage / active tab
   * reflect the real current stage before any listing APIs are called.
   */
  getLeagueTypeFromSchoolApi(onComplete?: () => void): void {
    if (!this.leagueId) {
      return;
    }

    this.api.getData(this.api.apiUrl.leagueType, { id: this.leagueId }).subscribe((resp: any) => {
      if (resp?.status !== 200 || !resp?.data) {
        // Fallback when league type API fails: use existing local settings,
        // ensure buttons visibility is applied, and load league header + teams.
        this.applyLeagueScopeButtonVisibility();
        this.coerceGuestEliteFootballPlayTypeAwayFromGroupingStage();
        this.leagueDetail(undefined, onComplete);
        // Single hit: include both pageNo + myTeam in one payload
        this.loadLeagueTeamsOnce('new');
        return;
      }

      this.leagueTypeData = resp.data;
      const subType = this.leagueTypeData.subLeagueType;
      const subNorm = (subType ?? '').toString().toUpperCase();

      if (this.preferredPlayTypeFromGuest) {
        if (this.preferredPlayTypeFromGuest === 'general') {
          this.active = 'general';
          localStorage.setItem('playType', 'general');
        } else if (this.preferredPlayTypeFromGuest === 'knockout') {
          this.active = 'knockout';
          localStorage.setItem('playType', 'knockout');
        } else {
          this.active = 'finalKnockout';
          localStorage.setItem('playType', 'finalKnockout');
        }
        this.preferredPlayTypeFromGuest = null;
        localStorage.removeItem('guestSelectedStage');
      } else {
        if (this.isAthleticSport() && (this.leagueType === 'generalLeague' || this.leagueType === 'eliteLeague')) {
          this.active = 'finalKnockout';
          localStorage.setItem('playType', 'finalKnockout');
        }

        else if (this.leagueType === 'generalLeague') {
          if (subNorm === 'FINAL_KNOCKOUT' || subNorm === 'FINAL_QUALIFIERS_GROUPING_STAGE') {
            // Final knockout stage
            this.active = 'finalKnockout';
            localStorage.setItem('playType', 'finalKnockout');
          } else {
            // Default to grouping stage
            this.active = 'general';
            localStorage.setItem('playType', 'general');
          }
        }

        else if (this.leagueType === 'eliteLeague') {
          if (subNorm === 'FINAL_KNOCKOUT' || subNorm === 'KNOCKOUT') {
            this.active = 'finalKnockout';
            localStorage.setItem('playType', 'finalKnockout');
          } else {
            this.active = 'general';
            localStorage.setItem('playType', 'general');
          }
        }

        // REGIONAL: must sync playType from API — otherwise ngOnInit leaves 'general' and
        // leagueTeamsDetail / leagueDetail send wrong subLeagueType (GROUPING_STAGE).
        else if (this.leagueType === 'regionalLeague') {
          if (subNorm === 'FINAL_KNOCKOUT') {
            this.active = 'finalKnockout';
            localStorage.setItem('playType', 'finalKnockout');
          } else if (subNorm === 'KNOCKOUT') {
            this.active = 'knockout';
            localStorage.setItem('playType', 'knockout');
          } else {
            this.active = 'general';
            localStorage.setItem('playType', 'general');
          }
        }
      }

      this.coerceGuestEliteFootballPlayTypeAwayFromGroupingStage();

      // Apply scope visibility based on resolved league type
      this.applyLeagueScopeButtonVisibility();

      // Start loading league header/banner immediately so card appears early.
      this.leagueDetail(undefined, onComplete);

      // Load initial teams/leagues with correct stage parameters in parallel.
      // Single hit: include both pageNo + myTeam in one payload
      this.loadLeagueTeamsOnce('new');

      this.cdr.detectChanges();
    });
  }
  selectItemCoverages(index: number) {
    //this.openCoverages = this.openCoverages && this.indexSelectedCoverage === index ? false : true;
    //this.indexSelectedCoverage = index;
  }
  // ngOnInit() {
  //   this.getOtherUsersJoinedTeams();
  // }

  /**
   * Build leagueType and subLeagueType for API calls in a single place
   * so that all requests stay in sync with the selected stage.
   */
  private buildLeagueStageParams(): { leagueType: string; subLeagueType: string } {
    const storedLeagueType = this.storageService.getItem('newleagugeType');
    const storedPlayType = this.storageService.getItem('playType');

    let leagueType = 'GENERAL';
    let subLeagueType = 'GROUPING_STAGE';

    if (!storedLeagueType && !storedPlayType) {
      return { leagueType, subLeagueType };
    }

    // Map league type
    if (storedLeagueType === 'regionalLeague') {
      leagueType = 'REGIONAL';
    } else if (storedLeagueType === 'eliteLeague') {
      leagueType = 'ELITE';
    } else {
      leagueType = 'GENERAL';
    }

    const pt = (storedPlayType || '').toString();

    // Normalise playType to API subLeagueType
    if (pt === 'general' || pt === 'GROUPING_STAGE') {
      subLeagueType = 'GROUPING_STAGE';
    } else if (pt === 'knockout' || pt === 'KNOCKOUT') {
      subLeagueType = 'KNOCKOUT';
    } else if (pt === 'finalKnockout' || pt === 'FINAL_KNOCKOUT') {
      subLeagueType = 'FINAL_KNOCKOUT';
    }

    // Elite knockout button must always call backend with KNOCKOUT
    // (never FINAL_KNOCKOUT) to keep leagueTeamsDetail payload correct.
    if (
      leagueType === 'ELITE' &&
      (subLeagueType === 'FINAL_KNOCKOUT' || subLeagueType === 'KNOCKOUT')
    ) {
      subLeagueType = 'KNOCKOUT';
    }

    // leagueDetail API: GROUPING_STAGE must be requested with leagueType GENERAL, not REGIONAL.
    if (String(subLeagueType || '').toUpperCase() === 'GROUPING_STAGE' && leagueType === 'REGIONAL') {
      leagueType = 'GENERAL';
    }

    // Guest taekwondo general league should always use KNOCKOUT APIs.
    if (
      String(this.sportType || '').toLowerCase() === 'taekwondo' &&
      leagueType === 'GENERAL'
    ) {
      subLeagueType = 'KNOCKOUT';
    }

    // Guest athletic qualifier flow:
    // Always use final qualifiers grouping stage for guest stage APIs.
    if (
      String(this.sportType || '').toLowerCase() === 'athletic' &&
      (leagueType === 'GENERAL' || leagueType === 'ELITE')
    ) {
      subLeagueType = 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }

    return { leagueType, subLeagueType };
  }

  isGuestTaekwondoGeneralLeague(): boolean {
    const sport = String(this.sportType || '').toLowerCase();
    return (sport === 'taekwondo' || sport === 'taewondo') && this.leagueType === 'generalLeague';
  }

  private isGuestTaekwondoSport(): boolean {
    const sport = String(this.sportType || '').toLowerCase();
    return sport === 'taekwondo' || sport === 'taewondo';
  }

  private toSchoolDetailFromParticipantSchool(school: any): any {
    if (!school) return {};
    if (typeof school === 'string') {
      return { en: school, ar: school };
    }
    return {
      en: school?.en || school?.name || school?.ar || '',
      ar: school?.ar || school?.name || school?.en || '',
    };
  }

  private mapTaekwondoParticipantsFromLeagueDetail(leagueDetailData: any): any[] {
    const participants = Array.isArray(leagueDetailData?.participantsDetail) ? leagueDetailData.participantsDetail : [];
    return participants.map((participant: any, idx: number) => {
      const id = participant?._id || participant?.teamId || `taekwondo-participant-${idx}`;
      const fullName = participant?.fullName || participant?.name || participant?.arabicFullName || '--';
      const arabicFullName = participant?.arabicFullName || participant?.fullName || participant?.name || '--';
      const schoolDetail = this.toSchoolDetailFromParticipantSchool(
        participant?.schoolName || participant?.school || participant?.schoolInfo
      );
      // Table template (athletic + taekwondo) reads `schoolName`; leagueDetail uses plain `schoolName` on rows.
      const schoolName =
        participant?.schoolName ||
        participant?.school ||
        (typeof participant?.schoolInfo === 'string' ? participant.schoolInfo : '') ||
        participant?.schoolDetail?.en ||
        participant?.schoolDetail?.ar ||
        schoolDetail?.en ||
        schoolDetail?.ar ||
        '--';
      return {
        _id: id,
        teamId: id,
        isMyTeam: false,
        teamDetails: { name: fullName },
        schoolDetail,
        schoolName,
        coachName: participant?.coachName || '--',
        fullName,
        arabicFullName,
        profileImage: participant?.profileImage || participant?.image || participant?.playerImage || null,
        image: participant?.image || participant?.profileImage?.thumbnail || participant?.playerImage || '',
        gender: participant?.gender || leagueDetailData?.gender || '',
        playerCount: 0,
        playerDetails: [],
      };
    });
  }

  shouldShowTaekwondoParticipantsTable(): boolean {
    return this.isGuestTaekwondoGeneralLeague();
  }

  getGuestParticipantsTablePlayerName(row: any): string {
    if ((this.isGuestTaekwondoSport() || this.isAthleticSport()) && this.api.currentLanguage === 'ar') {
      return row?.arabicFullName || row?.fullName || row?.name || '--';
    }
    return row?.fullName || row?.name || row?.arabicFullName || '--';
  }



  private isAthleticQualifierSubLeague(subLeagueType: string | undefined): boolean {
    const sub = String(subLeagueType || '').toUpperCase();
    return (
      sub === 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE' ||
      sub === 'FINAL_QUALIFIERS_GROUPING_STAGE'
    );
  }

  private shouldUseAthleticParticipantsDetailFlow(stageParams: { leagueType: string; subLeagueType: string }): boolean {
    return (
      String(this.sportType || '').toLowerCase() === 'athletic' &&
      stageParams.leagueType === 'GENERAL' &&
      this.isAthleticQualifierSubLeague(stageParams.subLeagueType)
    );
  }

  shouldShowAthleticParticipantsTable(): boolean {
    return this.shouldUseAthleticParticipantsDetailFlow({
      leagueType: this.currentStages?.leagueType || this.buildLeagueStageParams().leagueType,
      subLeagueType: this.currentStages?.subLeagueType || this.buildLeagueStageParams().subLeagueType,
    });
  }

  private mapAthleticParticipantsFromLeagueDetail(leagueDetailData: any): any[] {
    const participants = Array.isArray(leagueDetailData?.participantsDetail)
      ? leagueDetailData.participantsDetail
      : [];
    return participants.map((participant: any, idx: number) => ({
      _id: participant?._id || participant?.playerId || `athletic-participant-${idx}`,
      image: participant?.image || participant?.profileImage?.thumbnail || participant?.profileImage || '',
      fullName: participant?.fullName || participant?.arabicFullName || participant?.name || '--',
      arabicFullName: participant?.arabicFullName || participant?.fullName || participant?.name || '--',
      schoolName:
        participant?.schoolName ||
        participant?.schoolDetail?.en ||
        participant?.schoolDetail?.ar ||
        participant?.schoolId?.en ||
        participant?.schoolId?.ar ||
        '--',
      coachName:
        participant?.coachName ||
        participant?.coachDetail?.fullName ||
        participant?.coachDetail?.fullNameArabic ||
        participant?.coachId?.fullName ||
        participant?.coachId?.fullNameArabic ||
        '--',
      sportName: participant?.sportName,
      finalTrackCategory: participant?.finalTrackCategory ?? participant?.trackCategory ?? participant?.trackCategoryName,
    }));
  }

  leagueDetail(type?: any, onComplete?: () => void) {
    let loggedInUser = this.storageService.getUser();
    let obj: any = {};

    const stageParams = this.buildLeagueStageParams();
    obj.leagueType = stageParams.leagueType;
    obj.subLeagueType = stageParams.subLeagueType;

    this.currentStages = { 'leagueType': obj.leagueType, 'subLeagueType': obj.subLeagueType };
    obj.leagueId = this.leagueId;
    obj.sportType = this.sportType;
    this.teamId ? obj.teamId = this.teamId : '';
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.subEduLevelId = loggedInUser.subEducationAdminId._id
    }
    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe({
      next: (res: any) => {
        if (res.status === 200) {
          const normalizedLeagueData = Array.isArray(res.data) ? (res.data[0] || null) : res.data;
          if (!normalizedLeagueData) {
            this.athleticParticipants = [];
            return;
          }
          this.athleticParticipants = Array.isArray(normalizedLeagueData?.participantsDetail)
            ? normalizedLeagueData.participantsDetail
            : [];
          const existingFieldInfo = this.leagueData?.fieldInfo;

          normalizedLeagueData.routeLeagueType = this.leagueType;
          this.leagueData = normalizedLeagueData;

          // Preserve already loaded fieldInfo to avoid banner blinking
          if (existingFieldInfo && !this.leagueData.fieldInfo) {
            this.leagueData.fieldInfo = existingFieldInfo;
          }

          // Persist gender for other components
          this.storageService.setItem('leagueGender', normalizedLeagueData.gender);

          // Enrich league data with public field info for guest view only once
          if (!this.hasLoadedPublicFieldInfo) {
            this.loadPublicLeagueFieldInfo();
          }
        }
      },
      error: () => {
        if (onComplete) {
          onComplete();
        }
      },
      complete: () => {
        if (onComplete) {
          onComplete();
        }
      }
    });
  }

  /**
   * Single loader for leagueTeamsDetail (hit once).
   * Sends both `pageNo` and `myTeam` in one payload, then:
   * - fills participants list/pagination (myModel)
   * - detects "my team" from response and loads team detail when present
   */
  private loadLeagueTeamsOnce(action?: any): void {
    const stageParams = this.buildLeagueStageParams();
    const obj: any = {
      leagueId: this.leagueId,
      sportType: this.sportType,
      leagueType: stageParams.leagueType,
      subLeagueType: stageParams.subLeagueType,
      // requirement: send in ONE payload
      pageNo: this.myModel.currentPage,
      myTeam: true,
    };

    if (this.isGuestTaekwondoSport() || this.isAthleticSport()) {
      const leagueDetailObj: any = {
        leagueId: obj.leagueId,
        leagueType: stageParams.leagueType,
        subLeagueType: stageParams.subLeagueType,
        sportType: obj.sportType,
      };
      this.api.loaderOn(true);
      this.api.getData(this.api.apiUrl.leagueDetail, leagueDetailObj).subscribe({
        next: (res: any) => {
          if (res.status !== 200) {
            return;
          }
          const leagueData = Array.isArray(res?.data) ? (res.data[0] || null) : res?.data;
          const mapped = this.isGuestTaekwondoSport()
            ? this.mapTaekwondoParticipantsFromLeagueDetail(leagueData)
            : this.mapAthleticParticipantsFromLeagueDetail(leagueData);
          const page = Math.max(1, Number(this.myModel.currentPage) || 1);
          const start = (page - 1) * this.participantsPageSize;
          this.myModel.totalItems = mapped.length;
          this.myModel.allData = mapped.slice(start, start + this.participantsPageSize);
          this.myTeams = [];
          this.teamId = '';
          this.myTeam = [];

          if (!this.leagueData && leagueData) {
            leagueData.routeLeagueType = this.leagueType;
            this.leagueData = leagueData;
          }
        },
        error: () => { },
      });
      return;
    }

    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.leagueTeamsDetail, obj).subscribe({
      next: (res: any) => {
        if (res.status !== 200) {
          return;
        }

        // Participants list / pagination (same as old getOtherUsersJoinedTeams)
        this.myModel.totalItems = res.data.total;
        this.myModel.allData = res.data.teams;

        // My team selection (same outcome as old getMyTeams, but derived from the same response)
        const teams: any[] = Array.isArray(res?.data?.teams) ? res.data.teams : [];
        const myTeamRow = teams.find((t: any) => t?.isMyTeam === true) || null;

        // Keep myTeams available (was used for dropdown; currently commented in template)
        // Store only "my" teams to avoid changing any future logic that expects myTeams = my teams.
        this.myTeams = teams.filter((t: any) => t?.isMyTeam === true);

        if (action !== 'update') {
          this.teamId = myTeamRow?.teamDetails?._id || '';
        }

        if (this.teamId) {
          this.getTeamDetail();
        } else {
          this.myTeam = [];
        }

        if (!teams.length && !this.leagueData) {
          this.leagueDetail();
        }
      },
      error: () => { }
    });
  }

  getOtherUsersJoinedTeams() {
    this.loadLeagueTeamsOnce();
  }

  pageChanged(event: any): void {
    const nextPage = Number(event?.page || this.myModel?.currentPage || 1);
    this.myModel.currentPage = nextPage > 0 ? nextPage : 1;
    this.getOtherUsersJoinedTeams();
  }

  getShowingStart(): number {
    const totalItems = Number(this.myModel?.totalItems || 0);
    if (totalItems <= 0) {
      return 0;
    }
    const currentPage = Number(this.myModel?.currentPage || 1);
    return ((currentPage - 1) * this.participantsPageSize) + 1;
  }

  getShowingEnd(): number {
    const totalItems = Number(this.myModel?.totalItems || 0);
    if (totalItems <= 0) {
      return 0;
    }
    const currentPage = Number(this.myModel?.currentPage || 1);
    const currentPageCount = Number(this.myModel?.allData?.length || 0);
    const end = ((currentPage - 1) * this.participantsPageSize) + currentPageCount;
    return Math.min(end, totalItems);
  }

  getMyTeams(action: any) {
    this.loadLeagueTeamsOnce(action);
  }

  onChangeTeam(event: any) {
    this.teamId = event;
    this.getTeamDetail();
  }

  getTeamDetail() {
    let obj: any = {};
    obj.id = this.teamId;
    obj.leagueStage = this.leagueType == 'regionalLeague' ? 'REGIONAL' : this.leagueType == 'generalLeague' ? 'GENERAL' : 'ELITE'
    if (!this.LeagueType && !this.subLeagueType) {
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.subLeagueType = 'GROUPING_STAGE'
      }
      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'eliteLeague')) {
        obj.subLeagueType = 'FINAL_KNOCKOUT'
      }
    }
    this.api.getData(this.api.apiUrl.teamDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.myTeam = res.data
        res.data.players.forEach((team: any) => {
          let checkEnable = this.checkEnabledPermissions(
            team.educationLevel,
            team.playerSportType,
            team.gender
          );
          team.isTeamCanEdit = false;
          team.isTeamCanDelete = false;
          if (checkEnable) {
            team.isTeamCanAdd = checkEnable.isTeamCanAdd;
            team.isTeamCanEdit = checkEnable.isTeamCanEdit;
            team.isTeamCanDelete = checkEnable.isTeamCanDelete;
            team.isPlayerCanAdd = checkEnable.isPlayerCanAdd;
            team.isPlayerCanEdit = checkEnable.isPlayerCanEdit;
            team.isPlayerCanDelete = checkEnable.isPlayerCanDelete;
          }
        });
        this.myTeamList = res.data.players
        console.log('myTeamList', this.myTeamList)
        this.leagueDetail();
        this.checkTeamLoosedMatch();
      }
    });
  }

  checkTeamLoosedMatch() {
    if (this.teamId) {
      let obj: any = {};
      obj.id = this.teamId;
      obj.leagueId = this.leagueId;
      const stageParams = this.buildLeagueStageParams();
      obj.leagueType = stageParams.leagueType;
      obj.subLeagueType = stageParams.subLeagueType;
      this.api.getData(this.api.apiUrl.checkTeamLoosedMatch, obj).subscribe((res: any) => {
        if (res.status === 200) {
          this.checkIsTeamLoosed = res.data.isLoosed;
          if (this.checkIsTeamLoosed == true) {
            let isTeamLostMatch = res.data;
            let lt = isTeamLostMatch?.leagueId?.leagueType
            let slt = isTeamLostMatch?.leagueId?.subLeagueType
            let ft = ""
            if (lt == 'GENERAL' && slt == 'GROUPING_STAGE') {
              ft = 'generalOfficeTournamentGroupingStageLeague';
            } else if (lt == 'GENERAL' && slt == 'FINAL_KNOCKOUT') {
              ft = 'officeTournamentGeneralKnockoutLeague';
            } else if (lt == 'GENERAL' && slt == 'FINAL_KNOCKOUT') {
              ft = 'finalOfficeTournamentGeneralKnockoutLeague';
            } else if (lt == 'REGIONAL' && slt == 'FINAL_KNOCKOUT') {
              ft = 'regionalKnockoutLeague';
            } else if (lt == 'ELITE' && slt == 'GROUPING_STAGE') {
              ft = 'eliteTournamentGroupingStageLeague';
            } else if (lt == 'ELITE' && slt == 'FINAL_KNOCKOUT') {
              ft = 'eliteTournamentKnockoutLeague';
            }
            this.teamLoosedMsg = this.api.leagueStages.find(x => x._id === ft);
          }
        }
      });
    }
  }

  openModelSide(template?: any, role?: any, id?: any, playerId?: any) {
    this.teamId = '';
    this.playerId = '';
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
    if (role == 'addNewPlayer') {
      this.teamId = id
      this.playerId = null
    }
    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class create_new_team').addClass('open-contractZoom');
    this.role == 'editPlayer' || this.role == 'addNewPlayer' ? jQuery('.modalblock').addClass('playerReg') : '';

  }

  refreshPlayerListing(teamid: any) {
    this.getTeamDetail()
  }

  getResponse(event: any) {
    this.getMyTeams('updateTeam')
    this.leagueDetail();
    //this.teamId!= '' ? this.getTeamDetail() : this.myTeam  = [];

  }

  openModal(template: any) {
    this.btnDisabled = false;
    this.form.reset();
    this.api.showModal(template, 'md dialog-centered withdraw_popup', true);
  }

  widthdrawSubmit() {
    if (this.api.isFormValid(this.form)) {
      this.btnDisabled = true;
      let obj: any = {};
      const stageParams = this.buildLeagueStageParams();
      obj.leagueType = stageParams.leagueType;
      obj.subLeagueType = stageParams.subLeagueType;
      obj.reason = this.form.controls['reason'].value;
      obj.leagueId = this.leagueId;
      obj.teamId = this.teamId;
      this.api.loaderOn(true);
      this.api.postData(this.api.apiUrl.withdrawLeague, obj).subscribe((res: any) => {
        if (res.status === 200) {
          this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
          this.api.hideModal();
          this.getMyTeams('widthdraw');
          this.getOtherUsersJoinedTeams();
          this.leagueDetail();
        }
      },
        (error) => {
          this.btnDisabled = false;
        });
    }
  }

  confirmToDelete(data: any, type: any, teamId: any, template: any) {
    this.teamId = teamId;
    this.dataForDelete = data;
    this.itemToDelete = type;
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  confirmYes() {
    if (this.itemToDelete == 'player') {
      this.deletePlayer(this.dataForDelete);
    }
  }

  confirmYesRejoin() {
    this.rejoin_delete()
  }

  deletePlayer(player) {
    this.api.loaderOn(true);
    this.api.deleteData(this.api.apiUrl.deleteTeamPlayer + `/${player?.isReplacedFrom == false ? player?._id : player?.replacePlayerInfo[0]?.newPlayerDetails?._id}`).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getTeamDetail();
        this.api.hideModal();
      }
    });
  }

  Rejoin_openModal(myTeam: any, type: any, template: any) {
    this.dataForDelete = myTeam;
    this.itemToRejoin = type;
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  rejoin_delete() {
    this.api.loaderOn(true);
    let obj: any = {};
    const stageParams = this.buildLeagueStageParams();
    obj.leagueType = stageParams.leagueType;
    obj.subLeagueType = stageParams.subLeagueType;
    this.api.putData(this.api.apiUrl.rejoinLeaguge + `/${this.leagueId}/${this.teamId}/${obj.leagueType}/${obj.subLeagueType}`, {}).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getMyTeams('rejoin');
        this.getOtherUsersJoinedTeams();
        this.leagueDetail();
        this.api.hideModal();
      }
    });

  }

  setLeague(type: any) {
    // If the requested stage is already active, do nothing to avoid extra API calls
    if (this.active === type) {
      return;
    }
    this.active = type;
    localStorage.setItem('playType', type);
    this.getMyTeams('');
    this.leagueDetail(type);
  }

  navigateToRoute() {
    localStorage.removeItem('winners');
    this.play_type = localStorage.getItem('playType');
    if (this.isAthleticSport()) {
      this.router.navigate(['/guestUser/gameSchedule', this.leagueId]);
      return;
    }
    if (this.play_type == 'general') {
      this.router.navigate(['/guestUser/gameSchedule', this.leagueId]);
    } else if (
      this.play_type == 'FINAL_KNOCKOUT' ||
      this.play_type == 'finalKnockout' ||
      this.play_type == 'knockout'
    ) {
      this.router.navigate(['/guestUser/knockoutStage/general', this.leagueId]);
    }
  }

  /**
   * Open field location map modal when user clicks on field name/icon
   * from the league banner or other places in this guest view.
   */
  openViewMapLocation(template: any, data?: any) {
    if (data) {
      this.groupArrangementData = data;
    } else {
      this.groupArrangementData = '';
    }
    this.api.showModal(template, 'xl playerteam_pop dialog-centered', true);
  }

  goToWinnersPage(leagueId: any) {
    this.play_type = localStorage.getItem('playType');
    if (this.isAthleticSport()) {
      this.router.navigate(['/guestUser/gameSchedule', leagueId, 'winners']);
      return;
    }
    if (this.play_type == 'general') {
      this.router.navigate(['/guestUser/gameSchedule', leagueId, 'winners']);
    } else if (
      this.play_type == 'FINAL_KNOCKOUT' ||
      this.play_type == 'finalKnockout' ||
      this.play_type == 'knockout'
    ) {
      this.router.navigate(['/guestUser/knockoutStage/general', this.leagueId]);
    }
  }

  goToCustomizeMyTeam() {
    if (this.leagueType == 'regionalLeague') {
      this.leagueType = 'regional';
    } else {
      this.leagueType = 'elite';
    }
    this.router.navigate(['customizeMyTeam', this.teamId, this.leagueId], { queryParams: { leaguetype: this.leagueType } })
  }

  goToReplacePlayers() {
    this.router.navigate(['replacePlayers', this.teamId, this.leagueId], { queryParams: { leaguetype: this.leagueType, subLeagueType: this.subLeagueType } })
  }

  showHideTopRankPlayerInfo(data, index, playerId, action) {

    let obj: any = {};
    obj.pageNo = 1;
    obj.leagueId = this.leagueId;
    obj.playerId = playerId;
    const stageParams = this.buildLeagueStageParams();
    obj.leagueType = stageParams.leagueType;
    obj.subLeagueType = stageParams.subLeagueType;

    if (action == 'open') {
      data.forEach((ele, i) => {
        if (index != i) {
          ele.showMatchDetails = false;
        }
      });
      localStorage.setItem('topplayerName', data[index].isReplacedFrom == false ? (this.api.currentLanguage == 'en' ? data[index].fullName : data[index].arabicFullName) : (this.api.currentLanguage == 'en' ? data[index].replacePlayerInfo[0]?.newPlayerDetails?.fullName : data[index].replacePlayerInfo[0]?.newPlayerDetails?.arabicFullName));
      localStorage.setItem(
        'topplayerprofileImage',
        data[index].isReplacedFrom == false ? (data[index].profileImage.thumbnail) : (data[index].replacePlayerInfo[0]?.newPlayerDetails?.profileImage.thumbnail)
      );
      localStorage.setItem(
        'topplayerGender',
        data[index].isReplacedFrom == false ? (data[index].gender) : (data[index].replacePlayerInfo[0]?.newPlayerDetails?.gender)
      );
      this.api.getData(this.api.apiUrl.getTopRankingOfPlayers, obj).subscribe((res: any) => {
        if (res.status === 200) {
          const info = res?.data?.data;
          const matches = info?.matchesDetails;

          // Only open popup when there is at least one match detail.
          if (Array.isArray(matches) && matches.length > 0) {
            this.infoData = info;
            data[index].showMatchDetails = data[index].isReplacedFrom == false
              ? !data[index].showMatchDetails
              : !(data[index].replacePlayerInfo[0]?.newPlayerDetails?.showMatchDetails);
          } else {
            // Ensure popup stays closed when there is no data
            // and show a small note instead of an empty popup.
            data[index].showMatchDetails = false;
            if (data[index].isReplacedFrom && data[index].replacePlayerInfo[0]?.newPlayerDetails) {
              data[index].replacePlayerInfo[0].newPlayerDetails.showMatchDetails = false;
            }
            const noDataMsg =
              this.api.currentLanguage === 'en'
                ? 'No game details are available yet for this player.'
                : 'لا توجد تفاصيل مباريات متاحة لهذا اللاعب حتى الآن.';
            this.api.toastr.info(noDataMsg);
            this.cdr.detectChanges();
          }
        }
      });
    } else if (action == 'close') {
      data.forEach((ele, i) => {

        ele.showMatchDetails = false;

      });
    }
  }

  getAllTeamPlayerLimits() {
    let obj: any = {};
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getAllTeamPlayerLimits, obj).subscribe(
      (res: any) => {
        if (res.status === 200) {
          this.allTeamPlayerLimits = res.data.limits;
        }
      },
      (error) => { }
    );
  }
  checkEnabledPermissions(eduLevelId: any, sportType: any, gender: any) {
    let checkEnable = this.allTeamPlayerLimits.find(
      (limit) =>
        limit.educationLevel._id === eduLevelId &&
        limit.sportType === sportType &&
        limit.gender === gender
    );
    this.checkPermissions = checkEnable;
    return checkEnable;
  }

  /**
   * Initialize league scope settings
   */
  initializeLeagueScopeSettings() {
    this.leagueScopeService.leagueScopeSettings$.subscribe(settings => {
      if (settings && settings.length > 0) {
        this.applyLeagueScopeButtonVisibility();
      }
    });
  }

  /**
   * Apply league scope button visibility based on current league type and sport type
   */
  applyLeagueScopeButtonVisibility() {
    const currentLeagueType = this.getCurrentLeagueTypeForScope();
    if (!currentLeagueType) return;

    // Get the sport-specific settings
    const sportSettings = this.leagueScopeService.getLeagueScopeSettingBySportType(this.sportType);
    if (!sportSettings || !sportSettings.leagueType) return;

    // Find the current league type settings
    const leagueTypeSettings = sportSettings.leagueType.find((lt: any) =>
      lt.league === currentLeagueType
    );

    if (leagueTypeSettings) {
      this.showGroupingStageButton = leagueTypeSettings.GROUPING_STAGE || false;
      //this.showKnockoutStageButton = leagueTypeSettings.KNOCKOUT || false;
      this.showFinalKnockoutButton = leagueTypeSettings.FINAL_KNOCKOUT || false;
    }
  }

  /**
   * Get current league type for scope checking
   */
  getCurrentLeagueTypeForScope(): string | null {
    if (this.leagueType === 'generalLeague') return 'GENERAL';
    // if (this.leagueType === 'regionalLeague') return 'REGIONAL';
    // if (this.leagueType === 'eliteLeague') return 'ELITE';
    return null;
  }

  /**
   * Get the appropriate column class based on number of visible buttons
   */
  getButtonColumnClass(): string {
    const visibleButtonsCount = this.getVisibleButtonsCount();

    if (visibleButtonsCount === 2) {
      return 'col-6 nav-item';
    } else {
      return 'col-6 nav-item';
    }
  }

  /**
   * Count the number of visible buttons
   */
  getVisibleButtonsCount(): number {
    let count = 0;

    if (this.showGuestGroupingStagePill()) {
      count++;
    }
    if (this.showKnockoutStageButton) {
      count++;
    }
    if (this.showFinalKnockoutButton) {
      count++;
    }

    return count;
  }

  isSingleVisibleStageButton(): boolean {
    const normalizedSport = String(this.sportType || '').toLowerCase();
    const isGeneralOrElite = this.leagueType === 'generalLeague' || this.leagueType === 'eliteLeague';
    let visibleCount = 0;

    if (this.showGuestGroupingStagePill()) {
      visibleCount++;
    }

    if (isGeneralOrElite && this.showFinalKnockoutButton) {
      visibleCount++;
    }

    if (this.leagueType === 'regionalLeague' && this.showKnockoutStageButton) {
      visibleCount++;
    }

    return visibleCount === 1;
  }

  /**
   * Get team name direction based on whether team name starts with Arabic characters
   */
  getTeamNameDirection(teamName: string | null | undefined, schoolDetail: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamName) {
      // Fallback: check if school has Arabic name
      const hasArabicSchoolName = schoolDetail?.ar && schoolDetail?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if first character is Arabic (Arabic Unicode range: \u0600-\u06FF)
    const firstChar = trimmedName.charAt(0);
    const isArabicChar = /[\u0600-\u06FF]/.test(firstChar);

    if (isArabicChar) {
      return 'rtl';
    }

    // Check if first character is English/Latin
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    if (isLatinChar) {
      return 'ltr';
    }

    // Fallback: check if school has Arabic name
    const hasArabicSchoolName = schoolDetail?.ar && schoolDetail?.ar.trim().length > 0;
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
   * Get unique key for team name expansion
   */
  getTeamExpansionKey(teamId: string): string {
    return `team_${teamId}`;
  }

  /**
   * Check if team name is expanded
   */
  isTeamNameExpanded(teamId: string): boolean {
    const key = this.getTeamExpansionKey(teamId);
    return this.expandedTeamNames.has(key);
  }

  /**
   * Toggle team name expansion
   */
  toggleTeamNameExpansion(teamId: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const key = this.getTeamExpansionKey(teamId);
    if (this.expandedTeamNames.has(key)) {
      this.expandedTeamNames.delete(key);
    } else {
      this.expandedTeamNames.add(key);
    }
    this.cdr.detectChanges();
  }

  /**
   * Get team name display with truncation and expandable ellipsis
   * Returns HTML string with ellipsis span embedded (like guest-user component)
   */
  getTeamNameDisplay(teamName: string | null | undefined, teamId: string, maxLength: number = 30): string {
    if (!teamName) return '--';

    const fullName = this.api.fixTeamName(teamName);
    const isExpanded = this.isTeamNameExpanded(teamId);

    if (isExpanded || fullName.length <= maxLength) {
      return fullName;
    }

    const truncated = fullName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(var(--primarycolor), 0.7); cursor: pointer; text-decoration: underline;">...</span>';
  }

  // Display League Team Players
  getLeagueTeamPlayers(teamData: any) {
    let obj: any = {};
    obj.leagueId = this.leagueId;
    const stageParams = this.buildLeagueStageParams();
    obj.leagueType = stageParams.leagueType;
    obj.subLeagueType = stageParams.subLeagueType;
    const resolvedTeamId = String(
      (typeof teamData === 'string' ? teamData : null) ||
      teamData?.teamId ||
      teamData?._id ||
      teamData?.teamDetails?._id ||
      ''
    ).trim();
    if (resolvedTeamId) {
      obj.teamId = resolvedTeamId;
    }
    // For guest user knockout (and other stages), also send explicit playerIds
    // so backend can resolve only those players.
    const teamRow =
      teamData && typeof teamData === 'object'
        ? teamData
        : (Array.isArray(this.myModel?.allData)
          ? this.myModel.allData.find((t: any) => {
            const candidateId = String(t?.teamId || t?._id || t?.teamDetails?._id || '').trim();
            return !!resolvedTeamId && candidateId === resolvedTeamId;
          })
          : null);
    if (teamRow && Array.isArray(teamRow.playerDetails) && teamRow.playerDetails.length) {
      const playerIds = teamRow.playerDetails
        .map((player: any) =>
          player?.isReplacedFrom === false
            ? player?._id
            : player?.replacePlayerInfo?.[0]?.newPlayerDetails?._id
        )
        .filter((id: any) => !!id);
      if (playerIds.length) {
        obj.playerIds = playerIds.join(',');
      }
    }
    this.api.getData(this.api.apiUrl.leagueTeamPlayers, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.leagueTeamPlayers = res.data.players;
        for (let i = 0; i < this.myModel.allData.length; i++) {
          const rowTeamId = String(
            this.myModel.allData[i]?.teamId ||
            this.myModel.allData[i]?._id ||
            this.myModel.allData[i]?.teamDetails?._id ||
            ''
          ).trim();
          if (resolvedTeamId && resolvedTeamId === rowTeamId) {
            this.leagueTeamPlayers = [...this.myModel.allData[i].playerDetails, ...res.data.players];
            break;
          }

        }
      }
    });
  }

  /**
   * Load public league information (including fieldInfo) using leagueDetail API
   * so that guest league banner can access accurate field location data.
   */
  loadPublicLeagueFieldInfo(): void {
    if (!this.leagueId || !this.sportType || this.hasLoadedPublicFieldInfo) {
      return;
    }

    // Mark as attempted before calling API so it is only requested once
    // per component instance, even if the request fails.
    this.hasLoadedPublicFieldInfo = true;

    const stageParams = this.buildLeagueStageParams();
    const obj: any = {
      leagueId: this.leagueId,
      sportType: this.sportType,
      leagueType: stageParams.leagueType,
      subLeagueType: stageParams.subLeagueType,
    };

    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe((res: any) => {
      if (res?.status === 200 && res?.data) {
        const detail = Array.isArray(res.data) ? (res.data[0] || null) : res.data;
        if (detail && detail.fieldInfo) {
          this.leagueData = {
            ...this.leagueData,
            fieldInfo: detail.fieldInfo
          };
          this.cdr.detectChanges();
        }
      }
    });
  }
}
