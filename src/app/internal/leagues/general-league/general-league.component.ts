import { Component, Input, ChangeDetectorRef } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { StorageService } from '../../../_services/storage.service';
import { TableCommonModel } from '../../../shared/models/table.common.model';
import { LeagueScopeService } from '../../../_services/league-scope.service';
import {
  Validators,
  FormBuilder,
  FormGroup,
  FormControl,
} from '@angular/forms';
import { an } from '@fullcalendar/core/internal-common';
declare var jQuery: any
@Component({
  selector: 'app-general-league',
  templateUrl: './general-league.component.html',
  styleUrls: ['./general-league.component.css']
})
export class GeneralLeagueComponent {
  expandedTeamNames: Set<string> = new Set();
  @Input() items: { header: string, content: string, isOpen: boolean }[] = [];
  sportType: string = 'football';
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

  // League scope service properties
  showGroupingStageButton: boolean = true;
  showKnockoutStageButton: boolean = true;
  showFinalKnockoutButton: boolean = true;
  leagueTeamPlayers: any = [];
  flag: boolean = true;
  currentPlayType: any;
  groupArrangementData: any;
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
    this.leagueType = this.router.url.split('/')[1]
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
    // this.getOtherUsersJoinedTeams();
    // this.LeagueType = this.storageService.getItem('newleagugeType');
    // if (this.LeagueType == 'eliteLeague' && this.api.constants.version == 'v2') {
    //   localStorage.setItem('playType', 'FINAL_KNOCKOUT');
    // } else {
    //   localStorage.setItem('playType', 'general');
    // }
    console.log('localStorage.getItem("playType")>>>>>>>>>>', localStorage.getItem('playType'));
    if(localStorage.getItem('playType') == 'FINAL_KNOCKOUT' ){
      localStorage.setItem('playType', 'FINAL_KNOCKOUT');
    } else if(localStorage.getItem('playType') == 'finalKnockout' ){
      localStorage.setItem('playType', 'finalKnockout');
    } else if( localStorage.getItem('playType') == 'GROUPING_STAGE' ){
      localStorage.setItem('playType', 'GROUPING_STAGE');
    } else if (localStorage.getItem('playType') == 'KNOCKOUT') {
      localStorage.setItem('playType', 'KNOCKOUT');
    } else{
      localStorage.setItem('playType', 'general');
    }

    // Initialize league scope settings
    this.initializeLeagueScopeSettings();

    // Apply button visibility immediately if settings are already loaded
    setTimeout(() => {
      this.applyLeagueScopeButtonVisibility();
    }, 100);

    this.LeagueType = this.storageService.getItem('newleagugeType');
    // Fetch league detail first (without home-page subLeagueType); success handler will sync from API and call getOtherUsersJoinedTeams / getMyTeams
    this.leagueDetail();
  }
  selectItemCoverages(index: number) {
    //this.openCoverages = this.openCoverages && this.indexSelectedCoverage === index ? false : true;
    //this.indexSelectedCoverage = index;
  }
  // ngOnInit() {
  //   this.getOtherUsersJoinedTeams();
  // }

  leagueDetail(type?: any) {
    let loggedInUser = this.storageService.getUser();
    let obj: any = {};

    this.currentPlayType = localStorage.getItem('playType');
    console.log('this.currentPlayType>>>>>>>>>>', this.currentPlayType);
    this.playType = this.storageService.getItem('newleagugeType');
    // On button click use the clicked type; otherwise prefer storage (last user selection) so leagueDetail API always gets correct subLeagueType when called from getMyTeams/getTeamDetail
    if (type !== undefined && type !== null) {
      this.subLeagueType = type;
    } else {
      const fromStorage = this.storageService.getItem('playType');
      const effective = this.getEffectiveSubLeagueType();
      this.subLeagueType = fromStorage ?? (effective === 'GROUPING_STAGE' ? 'general' : effective === 'FINAL_KNOCKOUT' ? 'FINAL_KNOCKOUT' : effective === 'KNOCKOUT' ? 'KNOCKOUT' : null);
    }
    const isFirstLoad = !this.leagueData && !type;
    if (isFirstLoad) {
      // First load on general-league page: do NOT send subLeagueType so API returns league with its own subLeagueType (not home page selection)
      obj.leagueType = this.LeagueType === 'generalLeague' ? 'GENERAL' : (this.LeagueType === 'regionalLeague' ? 'REGIONAL' : (this.LeagueType === 'eliteLeague' ? 'ELITE' : 'GENERAL'));
      // obj.subLeagueType intentionally omitted - use API response
    } else if (type !== undefined && type !== null) {
      // User clicked tab: Grouping stage -> GROUPING_STAGE, Final knockout -> FINAL_KNOCKOUT in leagueDetail API
      obj.leagueType = this.LeagueType === 'generalLeague' ? 'GENERAL' : (this.LeagueType === 'regionalLeague' ? 'REGIONAL' : (this.LeagueType === 'eliteLeague' ? 'ELITE' : 'GENERAL'));
      obj.subLeagueType = (type === 'general')
        ? 'GROUPING_STAGE'
        : ((obj.leagueType === 'REGIONAL' || obj.leagueType === 'ELITE') ? 'KNOCKOUT' : 'FINAL_KNOCKOUT');
    } else if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL',
          obj.subLeagueType = 'KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if (((this.subLeagueType == 'FINAL_KNOCKOUT') || (this.subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'KNOCKOUT'
      }
      }
    this.currentStages = { 'leagueType': obj.leagueType, 'subLeagueType': obj.subLeagueType || null };
    obj.leagueId = this.leagueId;
    obj.sportType = this.sportType;
    this.teamId ? obj.teamId = this.teamId : '';
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.subEduLevelId = loggedInUser.subEducationAdminId._id
    }
    // When user clicked the button, use their selection for success sync (same flow as before); otherwise use API response
    const requestedSubType = (type !== undefined && type !== null)
      ? (type === 'general' ? 'GROUPING_STAGE' : ((obj.leagueType === 'REGIONAL' || obj.leagueType === 'ELITE') ? 'KNOCKOUT' : 'FINAL_KNOCKOUT'))
      : null;
    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        res.data.routeLeagueType = this.leagueType;
        const wasFirstLoad = !this.leagueData;
        this.leagueData = res.data;
        this.storageService.setItem('leagueGender', res.data.gender);

        // On button click use requested type; on first load use API response. Set statusSubLeagueType so UI (button + badge) updates.
        // NOTE: Elite leagueDetail sometimes returns subLeagueType=GROUPING_STAGE even when requesting KNOCKOUT.
        // To avoid UI snapping back, prefer the requested `obj.subLeagueType` for ELITE whenever present.
        const eliteOverride =
          obj?.leagueType === 'ELITE' && obj?.subLeagueType
            ? obj.subLeagueType
            : null;
        const sub =
          requestedSubType ??
          eliteOverride ??
          this.leagueData?.statusSubLeagueType ??
          this.leagueData?.subLeagueType ??
          this.leagueData?.league?.subLeagueType ??
          this.leagueData?.currentStage ??
          null;
        if (this.leagueData && sub) {
          this.leagueData = { ...this.leagueData, subLeagueType: sub, statusSubLeagueType: sub };
        }
        if (sub === 'GROUPING_STAGE') {
          this.active = 'general';
          this.subLeagueType = sub;
          this.storageService.setItem('playType', 'general');
        } else if (sub === 'FINAL_KNOCKOUT') {
          this.active = 'FINAL_KNOCKOUT';
          this.subLeagueType = sub;
          this.storageService.setItem('playType', 'FINAL_KNOCKOUT');
        } else if (sub === 'KNOCKOUT' && (this.LeagueType === 'regionalLeague' || this.LeagueType === 'eliteLeague')) {
          this.active = this.LeagueType === 'eliteLeague' ? 'KNOCKOUT' : 'FINAL_KNOCKOUT';
          this.subLeagueType = sub;
          this.storageService.setItem('playType', 'KNOCKOUT');
          localStorage.setItem('playType', 'KNOCKOUT');
        } else if (sub) {
          this.subLeagueType = sub;
          this.storageService.setItem('playType', sub === 'FINAL_KNOCKOUT' ? 'FINAL_KNOCKOUT' : 'general');
        }

        if (this.flag) {
          this.getOtherUsersJoinedTeams();
        }
        if (wasFirstLoad) {
          this.getMyTeams('new');
        }
        this.cdr.detectChanges();
      }
    });
  }

  /** Effective ongoing stage for button selection and badge: use statusSubLeagueType from leagueDetail API first. */
  getEffectiveSubLeagueType(): string | null {
    if (!this.leagueData) return null;
    return this.leagueData.statusSubLeagueType ?? this.leagueData.league?.statusSubLeagueType ?? this.leagueData.subLeagueType ?? this.leagueData.league?.subLeagueType ?? this.leagueData.currentStage ?? null;
  }

  /** Regional/Elite leagues use API subLeagueType KNOCKOUT; others use FINAL_KNOCKOUT for the knockout tab / schedule routing. */
  isEffectiveKnockoutStage(): boolean {
    const sub = this.getEffectiveSubLeagueType();
    if (sub === 'FINAL_KNOCKOUT') return true;
    if (this.leagueType === 'regionalLeague' && sub === 'KNOCKOUT') return true;
    if (this.leagueType === 'eliteLeague' && sub === 'KNOCKOUT') return true;
    return false;
  }

  getEffectiveTabStatus(): string | null {
    if (!this.leagueData) return null;
    return this.leagueData.statusSubLeagueType ?? this.leagueData.league?.statusSubLeagueType ?? this.leagueData.currentStage ?? null;
  }

  getOtherUsersJoinedTeams() {
    let obj: any = {};
    obj.leagueId = this.leagueId;
    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.storageService.getItem('playType');
    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL',
          obj.subLeagueType = 'KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if (((this.subLeagueType == 'FINAL_KNOCKOUT') || (this.subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'KNOCKOUT'
      }
    }
    obj.sportType = this.sportType;
    obj.pageNo = this.myModel.currentPage;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.leagueTeamsDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.myModel.totalItems = res.data.total;
        this.myModel.allData = res.data.teams;


      }
    });
  }

  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    this.getOtherUsersJoinedTeams();
  }

  getMyTeams(action: any) {
    this.teamId = '';
    let obj: any = {};
    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.storageService.getItem('playType');
    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL',
          obj.subLeagueType = 'KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if (((this.subLeagueType == 'FINAL_KNOCKOUT') || (this.subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'KNOCKOUT'
      }
    }
    obj.leagueId = this.leagueId;
    obj.myTeam = true;
    obj.sportType = this.sportType;
    this.api.getData(this.api.apiUrl.leagueTeamsDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.myTeams = res.data.teams;
        // get my first team id for detail
        action != 'update' ? this.myTeams.length ? this.teamId = this.myTeams[0].teamDetails._id : '' : '';
        //get team detail
        this.teamId ? this.getTeamDetail() : this.myTeam = [];
        res.data.teams.length == 0 ? this.leagueDetail() : '';

      }
    });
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
        obj.subLeagueType = 'KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.subLeagueType = 'GROUPING_STAGE'
      }
      if (((this.subLeagueType == 'FINAL_KNOCKOUT') || (this.subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
        obj.subLeagueType = 'KNOCKOUT'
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
      this.LeagueType = this.storageService.getItem('newleagugeType');
      let subLeagueType = this.storageService.getItem('playType');
      if ((subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL',
          obj.subLeagueType = 'KNOCKOUT'
      }

      if ((subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if (((subLeagueType == 'FINAL_KNOCKOUT') || (subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'KNOCKOUT'
      }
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
      this.LeagueType = this.storageService.getItem('newleagugeType');
      this.subLeagueType = this.storageService.getItem('playType');
      if (!this.LeagueType && !this.subLeagueType) {
        obj.leagueType = 'GENERAL';
        obj.subLeagueType = 'GROUPING_STAGE';
      } else {
        if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
          obj.leagueType = 'GENERAL',
            obj.subLeagueType = 'GROUPING_STAGE'
        }

        if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
          obj.leagueType = 'GENERAL',
            obj.subLeagueType = 'FINAL_KNOCKOUT'
        }

        if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
          obj.leagueType = 'GENERAL',
            obj.subLeagueType = 'FINAL_KNOCKOUT'
        }

        if (this.LeagueType == 'regionalLeague') {
          obj.leagueType = 'REGIONAL',
            obj.subLeagueType = 'KNOCKOUT'
        }

        if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
          obj.leagueType = 'ELITE',
            obj.subLeagueType = 'GROUPING_STAGE'
        }
        if (((this.subLeagueType == 'FINAL_KNOCKOUT') || (this.subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
          obj.leagueType = 'ELITE',
            obj.subLeagueType = 'KNOCKOUT'
        }
      }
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
    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.storageService.getItem('playType');
    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL',
          obj.subLeagueType = 'KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if (((this.subLeagueType == 'FINAL_KNOCKOUT') || (this.subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'KNOCKOUT'
      }
    }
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
    this.flag = false;
    this.active = type;
    localStorage.setItem('playType', type);
    // Keep StorageService in sync; many requests read playType from StorageService (not localStorage)
    this.storageService.setItem('playType', type);
    this.getOtherUsersJoinedTeams();
    this.getMyTeams('');
    this.leagueDetail(type)

  }

  navigateToRoute() {
    localStorage.removeItem('winners');
    const fromLs = localStorage.getItem('playType');
    const fromSvc = this.storageService.getItem('playType');
    this.play_type = fromLs ?? fromSvc;

    const knockoutNav =
      fromLs == 'FINAL_KNOCKOUT' ||
      fromLs == 'finalKnockout' ||
      fromSvc == 'FINAL_KNOCKOUT' ||
      fromSvc == 'finalKnockout' ||
      (this.leagueType === 'regionalLeague' &&
        (fromLs == 'KNOCKOUT' || fromSvc == 'KNOCKOUT')) ||
      (this.leagueType === 'eliteLeague' &&
        (fromLs == 'KNOCKOUT' || fromSvc == 'KNOCKOUT')) ||
      this.isEffectiveKnockoutStage() ||
      (this.leagueType === 'regionalLeague' &&
        (this.active === 'FINAL_KNOCKOUT' || this.active === 'finalKnockout')) ||
      (this.leagueType === 'eliteLeague' && this.active === 'KNOCKOUT');

    if (knockoutNav) {
      this.router.navigate(['knockoutStage/general', this.leagueId]);
    } else if (fromLs == 'general' || fromSvc == 'general') {
      this.router.navigate(['/gameSchedule', this.leagueId]);
    }
  }

  goToWinnersPage(leagueId: any) {
    const fromLs = localStorage.getItem('playType');
    const fromSvc = this.storageService.getItem('playType');
    this.play_type = fromLs ?? fromSvc;

    const knockoutNav =
      fromLs == 'FINAL_KNOCKOUT' ||
      fromLs == 'finalKnockout' ||
      fromSvc == 'FINAL_KNOCKOUT' ||
      fromSvc == 'finalKnockout' ||
      (this.leagueType === 'regionalLeague' &&
        (fromLs == 'KNOCKOUT' || fromSvc == 'KNOCKOUT')) ||
      (this.leagueType === 'eliteLeague' &&
        (fromLs == 'KNOCKOUT' || fromSvc == 'KNOCKOUT')) ||
      this.isEffectiveKnockoutStage() ||
      (this.leagueType === 'regionalLeague' &&
        (this.active === 'FINAL_KNOCKOUT' || this.active === 'finalKnockout')) ||
      (this.leagueType === 'eliteLeague' && this.active === 'KNOCKOUT');

    if (knockoutNav) {
      this.router.navigate(['knockoutStage/general', this.leagueId]);
    } else if (fromLs == 'general' || fromSvc == 'general') {
      this.router.navigate(['gameSchedule', leagueId, 'winners']);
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
    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.storageService.getItem('playType');
    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL',
          obj.subLeagueType = 'KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if (((this.subLeagueType == 'FINAL_KNOCKOUT') || (this.subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'KNOCKOUT'
      }
    }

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
          this.infoData = res.data.data;
          data[index].showMatchDetails = data[index].isReplacedFrom == false ? (data[index].showMatchDetails ? false : true) : (data[index].replacePlayerInfo[0]?.newPlayerDetails?.showMatchDetails ? false : true);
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

  openViewMapLocation(template: any, data?: any): void {
    if (data) {
      this.groupArrangementData = data;
    } else {
      this.groupArrangementData = '';
    }
    this.api.showModal(template, 'xl playerteam_pop  dialog-centered', true);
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
      this.showKnockoutStageButton = leagueTypeSettings.KNOCKOUT || false;
      this.showFinalKnockoutButton = leagueTypeSettings.FINAL_KNOCKOUT || false;
    }
  }

  /**
   * Get current league type for scope checking
   */
  getCurrentLeagueTypeForScope(): string | null {
    if (this.leagueType === 'generalLeague') return 'GENERAL';
    if (this.leagueType === 'regionalLeague') return 'REGIONAL';
    if (this.leagueType === 'eliteLeague') return 'ELITE';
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
      return 'col-4 nav-item';
    }
  }

  /**
   * Count the number of visible buttons
   */
  getVisibleButtonsCount(): number {
    let count = 0;

    if (this.showGroupingStageButton) {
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
  getLeagueTeamPlayers(data: any) {
    let obj: any = {};
    obj.leagueId = this.leagueId;
    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.storageService.getItem('playType');
    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL',
          obj.subLeagueType = 'KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if (((this.subLeagueType == 'FINAL_KNOCKOUT') || (this.subLeagueType == 'KNOCKOUT')) && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'KNOCKOUT'
      }
    }
    obj.teamId = data;
    // same names are showing so sending player id's
     // so backend can resolve only those players.
     const teamRow = Array.isArray(this.myModel?.allData)
     ? this.myModel.allData.find((t: any) => t?.teamId === data)
     : null;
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
          if (data == this.myModel.allData[i].teamId) {
            this.leagueTeamPlayers = [...this.myModel.allData[i].playerDetails, ...res.data.players];
            break;
          }

        }
      }
    });
  }

}