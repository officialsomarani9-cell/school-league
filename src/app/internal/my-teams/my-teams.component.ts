import { Component, OnInit, OnDestroy, TemplateRef, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { LeagueScopeService } from '../../_services/league-scope.service';
import { LeagueStageButtonService } from '../../_services/league-stage-button.service';
import { TableCommonModel } from '../../shared/models/table.common.model';
import { FormControl } from '@angular/forms';

declare const jQuery: any;
@Component({
  selector: 'app-my-teams',
  templateUrl: './my-teams.component.html',
  styleUrls: ['./my-teams.component.css']
})
export class MyTeamsComponent {
  @ViewChild('myButton', { static: false }) myButton!: ElementRef;
  sportTypes: string | undefined;
  sportType: string = 'football';
  role: any = 'add';
  teamId: any;
  myModel;
  data: any;
  myTeams: any;
  user: any;
  isBodyClickEnable = false
  showingTeamtable = true
  playerList: any;
  totalPlayer: any;
  playerId: any = null
  playerTeamId: any;
  dataForDelete: any;
  itemToDelete: any;
  sporttypeArr: { _id: string; ar: string; en: string; }[];
  selectedEduLevel: any;
  Sporttype: any = '';
  selectedTab: any = 'all';
  action: any = '';
  text: any;
  label: any;
  capsLeagueType: any;
  subLeagueType: any = '';
  /** League stage button visibility from profile (leagueScopeSettings) */
  showGroupingStageButton = true;
  showKnockoutStageButton = true;
  showFinalKnockoutButton = true;
  public allTeamPlayerLimits: any;
  public authUser: any;
  public sportList: any;

  // Track expanded team names
  expandedTeamNames: Set<string> = new Set();

  constructor(
    public api: AuthService,
    private router: Router,
    private activeRoute: ActivatedRoute,
    private storageService: StorageService,
    private leagueScopeService: LeagueScopeService,
    private leagueStageButtonService: LeagueStageButtonService,
    private cdr: ChangeDetectorRef) {
    this.myModel = new TableCommonModel();
    this.user = this.storageService.getUser();
    this.activeRoute.queryParams.subscribe(params => {
      let data: any = params;

      this.action = data.action;
      if (this.action == 'addTeam') {
        this.Sporttype = data.sportType;
        this.triggerClickAfterViewInit();
      }
    })
    if (this.user?.role != 'team_manager') {
      this.api.navigate('/profile')
    }

    this.getAllTeamPlayerLimits();
  }

  ngOnInit() {
    this.authUser = JSON.parse(this.storageService.getItem('auth-user') || '{}');
    this.sportList = this.api.sportsTypeList;
    this.getMyTeams();

    // Build sport filter: include Athletic & Taekwondo when they exist in account (same as internal home)
    const userSportTypes: string[] = Array.isArray(this.authUser?.sportType)
      ? this.authUser.sportType
      : (this.authUser?.sportType ? [this.authUser.sportType] : []);
    const hasAthleticOrTaekwondo = userSportTypes.some((s: string) => {
      const v = (s || '').toLowerCase();
      return v === 'athletic' || v === 'taekwondo';
    });
    const baseSportList = hasAthleticOrTaekwondo
      ? this.api.sportsTypeList.filter((s: any) => s._id !== 'all')
      : this.api.sportsTypeListGuest;
    this.sporttypeArr = (userSportTypes.length
      ? baseSportList.filter((s: any) => userSportTypes.includes(s._id))
      : this.api.sportsTypeListGuest) as { _id: string; ar: string; en: string }[];

    // Persist filter on refresh: read from storage and normalize to lowercase
    const storedSportType = this.storageService.getItem('type');
    this.sportType = storedSportType
      ? (typeof storedSportType === 'string' ? storedSportType.toLowerCase() : storedSportType)
      : (this.sporttypeArr.length ? this.sporttypeArr[0]._id.toLowerCase() : 'football');
    this.sportTypes = this.selectedTab != 'all' ? this.sportType : 'all';
    // Apply sport theme (body[sport] drives CSS colors) so Handball/Taekwondo/etc. show correct colours
    jQuery('body').attr('sport', this.sportType || 'football');
    // Dispatch custom event to notify other components of initial sport type
    window.dispatchEvent(new CustomEvent('sportTypeChanged', { detail: { sportType: this.sportType } }));
    // Initialize league stage button visibility from profile (leagueScopeSettings)
    this.initializeLeagueStageButtons();
    // Trigger change detection to ensure icons are updated on initialization
    this.cdr.detectChanges();
  }


  initializeLeagueStageButtons(): void {
    this.leagueScopeService.leagueScopeSettings$.subscribe(settings => {
      if (settings && settings.length > 0) {
        this.leagueStageButtonService.setLeagueScopeSettings(settings);
      }
    });
    this.leagueStageButtonService.leagueScopeSettings$.subscribe(() => {
      this.applyLeagueStageButtonVisibility();
    });
  }


  applyLeagueStageButtonVisibility(): void {
    const scopeKey = this.selectedTab === 'regional' ? 'regionalLeague'
      : this.selectedTab === 'elite' ? 'eliteLeague'
        : this.selectedTab;
    const leagueTypeScope = this.leagueStageButtonService.toLeagueTypeScope(scopeKey);
    if (!leagueTypeScope) return;

    const visibility = this.leagueStageButtonService.getVisibility(this.sportType, leagueTypeScope);
    this.showGroupingStageButton = visibility.showGroupingStage;
    this.showKnockoutStageButton = visibility.showKnockout;
    this.showFinalKnockoutButton = visibility.showFinalKnockout;


    if (this.selectedTab === 'generalLeague' && this.subLeagueType === 'GROUPING_STAGE') {
      if (!visibility.showGroupingStage) {
        this.subLeagueType = visibility.showKnockout ? 'KNOCKOUT' : visibility.showFinalKnockout ? 'FINAL_KNOCKOUT' : '';
      }
    }

    this.cdr.detectChanges();
  }

  triggerClickAfterViewInit() {
    if (this.myButton) {
      this.myButton.nativeElement.click();
    } else {
      // Log an error or delay the click if the button is not yet available
      setTimeout(() => {
        if (this.myButton) {
          this.myButton.nativeElement.click();
        } else {
        }
      }, 100); // Adjust the delay if needed
    }
  }

  getMyTeams(type?: any) {
    let obj: any = {};
    if (type == 'generalLeague') {
      obj.leagueType = 'GENERAL';
      // First button (grouping stage) -> GROUPING_STAGE; second button (final knockout) -> FINAL_KNOCKOUT
      obj.subLeagueType = this.subLeagueType || 'GROUPING_STAGE';
    } else if (type == 'regional') {
      obj.leagueType = 'REGIONAL';
    } else if (type == 'elite') {
      obj.leagueType = 'ELITE';
    }
    if (type != 'all' && type != 'generalLeague' && this.subLeagueType) {
      obj.subLeagueType = this.subLeagueType;
    }
    if (this.Sporttype != 'all' && (this.Sporttype != '' || this.sportTypes != undefined)) {
      let selectedSportType = this.Sporttype || this.sportTypes;
      selectedSportType != '' || selectedSportType != 'all' ? selectedSportType != 'all' ? obj.sportType = selectedSportType : '' : '';
    }
    obj.pageNo = this.myModel.currentPage;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.teams, obj).subscribe((res: any) => {
      if (res.status === 200) {
        let self = this;
        res.data.data.forEach((team: any) => {
          let checkEnable = self.checkEnabledPermissions(
            team.schoolLevel,
            team.teamSportType,
            team.gender
          );
          team.isTeamCanEdit = false;
          team.isTeamCanDelete = false;
          if (checkEnable) {
            team.isTeamCanEdit = checkEnable.isTeamCanEdit;
            team.isTeamCanDelete = checkEnable.isTeamCanDelete;
            team.playerLimit = checkEnable.playerLimit;

          }

          if (team?.leagueTeamsInfo[0]?.requestStatus == 'Withdraw') {
            let widthdrawStage: any = '';
            widthdrawStage = this.api.withdrawStages.filter(x => (x.leagueType == team?.leagueTeamsInfo[0]?.leagueType && x.subLeagueType == team?.leagueTeamsInfo[0]?.subLeagueType));
            if (widthdrawStage.length > 0) {
              team.widthdrawStage = widthdrawStage[0];
            }
          }
        });
        this.myModel.allData = res.data.data;
        this.myModel.totalItems = res.data.count;


      }
    });
  }

  getAllTeamPlayerLimits() {
    let obj: any = {};
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getAllTeamPlayerLimits, obj).subscribe(
      (res: any) => {
        if (res.status === 200) {
          this.allTeamPlayerLimits = res?.data?.limits;
        }

      },
      (error) => { }
    );
  }
  checkEnabledPermissions(eduLevelId: any, sportType: any, gender: any) {

    let checkEnable = this?.allTeamPlayerLimits.find(
      (limit) =>
        limit?.educationLevel?._id === eduLevelId &&
        limit?.sportType === sportType &&
        limit?.gender === gender
    );
    return checkEnable;
  }

  getSportType(type: any) {
    let typeInfo = this.api.sportsTypeList.find(x => x._id === type);
    return typeInfo;
  }

  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    this.getMyTeams();
  }

  openModelSide(template?: any, role?: any, id?: any, playerId?: any) {
    this.teamId = '';
    this.playerId = '';
    this.role = role ? role : 'add';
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

  getResponse(res: any) {
    if (res.case == 'teamPlayerAdded') {
      this.getMyTeams();
    }
  }

  getdata(res: any) {
    if (res == 'addNewPlayer') {
      this.getMyTeams();
    }
  }

  viewPlayers(teamId: any) {
    this.storageService.removeItem('game');
    this.storageService.removeItem('leagueDetail');
    this.api.navigate('viewPlayers', teamId);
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
  }

  deleteTeam(teamId: any) {
    this.api.loaderOn(true);
    this.api.deleteData(this.api.apiUrl.team + `/${teamId}`,).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getMyTeams();
        this.api.hideModal();
      }
    });
  }

  onChangeSportTYpe(event: any) {
    const selectedSport = (event && typeof event === 'string') ? event.toLowerCase() : '';
    const individualSports = ['athletic', 'taekwondo'];
    const user = this.storageService.getUser();

    // When user selects Taekwondo or Athletic on myTeams and account has that sport, navigate to individual-player/players
    if (selectedSport && individualSports.includes(selectedSport)) {
      const sportTypes = this.authUser?.sportType || user?.sportType;
      const hasSport = Array.isArray(sportTypes) ? sportTypes.includes(selectedSport) : sportTypes === selectedSport;
      if (hasSport) {
        this.sportType = selectedSport;
        this.Sporttype = event;
        this.storageService.setItem('type', selectedSport);
        jQuery('body').attr('sport', selectedSport);
        this.cdr.detectChanges(); // Trigger change detection for icon updates
        this.router.navigate(['/individual-player/players']);
        return;
      }
    }

    this.Sporttype = event;
    if (event && event !== 'all') {
      // Normalize sportType to lowercase for consistent icon paths
      const normalizedSportType = (typeof event === 'string') ? event.toLowerCase() : event;
      this.sportType = normalizedSportType;
      this.storageService.setItem('type', normalizedSportType);
      jQuery('body').attr('sport', normalizedSportType);
      // Dispatch custom event to notify other components (sidebar, top-nav) of sport type change
      window.dispatchEvent(new CustomEvent('sportTypeChanged', { detail: { sportType: normalizedSportType } }));
      // Trigger change detection to update icons immediately
      this.cdr.detectChanges();
    } else if (event === 'all') {
      // When 'all' is selected, keep the current sportType for icons
      // Don't change sportType, just update Sporttype for filtering
      this.cdr.detectChanges();
    }
    if (this.selectedTab !== 'all') {
      this.applyLeagueStageButtonVisibility();
    }
    this.getMyTeams();
  }

  selectTab(type) {
    this.selectedTab = type;
    this.subLeagueType = '';
    if (type === 'generalLeague') {
      this.subLeagueType = 'GROUPING_STAGE';
    }
    this.selectedTab != 'all' && this.Sporttype == '' ? this.Sporttype = this.sportType : 'all';
    if (this.selectedTab == 'all') {
      this.Sporttype = '';
    }
    else {
      if (type == 'generalLeague') {
        this.capsLeagueType = 'GENERAL';
      }
      if (type == 'regional') {
        this.capsLeagueType = 'REGIONAL';
      }
      if (type == 'elite') {
        this.capsLeagueType = 'ELITE';
      }
    }
    this.sportTypes = this.selectedTab != 'all' && this.Sporttype != '' ? this.Sporttype : 'all';

    this.applyLeagueStageButtonVisibility();
    this.getMyTeams(type);
  }

  selectSubLeagueType(subType: any) {
    this.subLeagueType = subType;
    if (this.selectedTab) {
      this.getMyTeams(this.selectedTab);
    }
  }

  getteamapi(type) {
    if (type == 'addAnother') {
      this.getMyTeams();
    }
  }

  getWithdrawReasonDescriptionTitle(): string {
    return this.api.currentLanguage === 'en' ? 'Withdraw Reason Description' : 'شرح سبب الانسحاب';
  }

  openModal(data?: any, label?: any, template?: any) {
    this.text = data;
    this.label = label;

    this.api.showModal(template, 'dialog-centered');
  }

  goToReplacePlayers(teamId: any, dummy: any) {
    let subLeagueType = '';
    if (this.selectedTab != 'all') {
      if (this.subLeagueType == 'GROUPING_STAGE') {
        subLeagueType = 'general';
      }
      if (this.subLeagueType == 'FINAL_KNOCKOUT') {
        subLeagueType = 'FINAL_KNOCKOUT';
      }
      if (this.subLeagueType == 'FINAL_KNOCKOUT') {
        subLeagueType = 'finalKnockout';
      }
    }
    this.router.navigate(['replacePlayers', teamId, dummy], { queryParams: { leaguetype: this.selectedTab, subLeagueType: subLeagueType } })
  }

  viewTeamPlayers(team: any) {
    this.storageService.setItem('teamName', team?.name);
    var eligibleInLeague = team?.leagueTeamsInfo[0]?.requestStatus == "Approved" ? true : false
    this.router.navigate(['teamPlayers', this.myModel.allData.length, team?._id, eligibleInLeague, team.isFinalApprovedForLeague])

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
   * Get unique key for team name expansion (combines row index)
   */
  getTeamExpansionKey(rowIndex: number): string {
    return `team_${rowIndex}`;
  }

  /**
   * Get team name display with truncation and expandable ellipsis
   */
  getTeamNameDisplay(rowIndex: number, teamName: string | null | undefined, maxLength: number = 40): string {
    if (!teamName) return '--';

    const fullName = this.fixTeamName(teamName);
    const expansionKey = this.getTeamExpansionKey(rowIndex);
    const isExpanded = this.expandedTeamNames.has(expansionKey);

    if (isExpanded || fullName.length <= maxLength) {
      return fullName;
    }

    const truncated = fullName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(var(--primarycolor), 0.7); cursor: pointer; text-decoration: underline;">...</span>';
  }

  /**
   * Toggle team name expansion
   */
  toggleTeamNameExpansion(rowIndex: number, event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getTeamExpansionKey(rowIndex);

    if (this.expandedTeamNames.has(expansionKey)) {
      this.expandedTeamNames.delete(expansionKey);
    } else {
      this.expandedTeamNames.add(expansionKey);
    }
    this.cdr.detectChanges();
  }

  /**
   * Get team name direction (always RTL as team names start with Arabic)
   */
  getTeamNameDirection(teamName: string | null | undefined): 'rtl' | 'ltr' | 'auto' {
    return 'rtl';
  }

  /**
   * Get full team name for tooltip
   */
  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.fixTeamName(teamName);
  }

  /**
   * Check if team name is expanded
   */
  isTeamNameExpanded(rowIndex: number): boolean {
    const expansionKey = this.getTeamExpansionKey(rowIndex);
    return this.expandedTeamNames.has(expansionKey);
  }

}
