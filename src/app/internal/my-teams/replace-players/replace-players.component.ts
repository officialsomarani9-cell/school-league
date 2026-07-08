import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-replace-players',
  templateUrl: './replace-players.component.html',
  styleUrls: ['./replace-players.component.css']
})
export class ReplacePlayersComponent implements OnInit {
  orignalLength = 0
  type = 'suggestedPlayer'
  sportType: string = 'football';
  teamId: any;
  myTeam: any = [];
  suggestedList: any;
  selectedSugestedPlayerId: any;
  playerMoveToMyteam: any;
  selectedMyTeamPlayerId: any;
  playerMoveToSuggestedList: any;
  leaguetype: string;
  leagueId: any;
  updatedPlayerCount: number = 0
  disableSelection: boolean = false
  myTeamSelectedPlayerArray: any = []
  selectedSuggestedPlayerArray: any = []
  myTeamSelectedPlayerArrayData: any = []
  selectedSuggestedPlayerArrayData: any = []
  combinedDataForReplace: any = [];
  toggleSwapButton = true
  totalSuggestedPlayers: any;
  currentPage: any = 1;
  searchValue: any;
  teamSchoolDetail: any;
  playType: any;
  subLeagueType: any;
  loggedInUser: any;
  educationLevel: any = '';
  gender_type: any;
  constructor(public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,) {
    this.loggedInUser = this.storageService.getUser();
    this.sportType = this.storageService.getItem('type');
    const routeParams = this.activeRoute.snapshot.params;
    this.teamId = routeParams ? routeParams['teamID'] : '';
    this.leagueId = routeParams ? routeParams['leagueId'] : '';

    this.activeRoute.queryParams.subscribe(params => {
      this.leaguetype = params['leaguetype'];
      this.subLeagueType = params['subLeagueType'];

    });
    this.playType = this.storageService.getItem('playType');
  }
  ngOnInit(): void {
    this.getTeamDetail()
  }

  getTeamDetail() {
    let obj: any = {};
    obj.id = this.teamId;
    obj.leagueStage = this.leaguetype == 'generalLeague' ? 'GENERAL' : (this.leaguetype == 'regional' || this.leaguetype == 'regionalLeague') ? 'REGIONAL' : 'ELITE';
    let subLeagueType: any = '';
    if ((this.playType == 'general') && (this.leaguetype == 'generalLeague')) {
      subLeagueType = 'GROUPING_STAGE';
    }

    if ((this.playType == 'FINAL_KNOCKOUT') && (this.leaguetype == 'generalLeague')) {
      subLeagueType = 'FINAL_KNOCKOUT';
    }

    if ((this.playType == 'finalKnockout') && (this.leaguetype == 'generalLeague')) {
      subLeagueType = 'FINAL_KNOCKOUT';
    }

    if (this.leaguetype == 'regionalLeague') {
      subLeagueType = 'KNOCKOUT';
    }

    if ((this.playType == 'general') && (this.leaguetype == 'eliteLeague')) {
      subLeagueType = 'GROUPING_STAGE';
    }
    // ELITE supports GROUPING_STAGE / KNOCKOUT only.
    if (this.leaguetype == 'eliteLeague') {
      const fromQuery = String(this.subLeagueType || '').toUpperCase().trim();
      if (fromQuery === 'GROUPING_STAGE' || fromQuery === 'KNOCKOUT') {
        subLeagueType = fromQuery;
      } else {
        // Fallback: use stored playType if query param missing
        const pt = String(this.playType || '').toUpperCase().trim();
        subLeagueType = pt === 'KNOCKOUT' ? 'KNOCKOUT' : 'GROUPING_STAGE';
      }
    }
    obj.subLeagueType = subLeagueType;
    this.api.getData(this.api.apiUrl.teamDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.teamSchoolDetail = res.data.schoolDetail
        this.educationLevel = res.data.schoolLevel
        this.gender_type = res.data.gender
        this.myTeam = res.data?.players;
        this.orignalLength = this.myTeam.length
        this.updatedPlayerCount = 0;
        let replaceQuotaSet = false;
        if (this.leaguetype == 'generalLeague' || this.leaguetype == 'general') {
          this.updatedPlayerCount = res.data?.generalReplacePlayerCount ? 3 - res.data?.generalReplacePlayerCount : 3;
          replaceQuotaSet = true;
        }
        if (this.leaguetype == 'regional' || this.leaguetype == 'regionalLeague') {
          this.updatedPlayerCount = res.data?.regionalReplacePlayerCount ? 3 - res.data?.regionalReplacePlayerCount : 3;
          replaceQuotaSet = true;
        }
        if (this.leaguetype == 'elite' || this.leaguetype == 'eliteLeague') {
          this.updatedPlayerCount = res.data?.eliteReplacePlayerCount ? 3 - res.data?.eliteReplacePlayerCount : 3;
          replaceQuotaSet = true;
        }
        if (!replaceQuotaSet) {
          const used =
            res.data?.generalReplacePlayerCount ??
            res.data?.regionalReplacePlayerCount ??
            res.data?.eliteReplacePlayerCount;
          this.updatedPlayerCount =
            used != null && used !== '' ? Math.max(0, 3 - Number(used)) : 3;
        }
        this.syncDisableSelectionFromQuota();
        this.getSuggestedplayersList();
      }
    });
  }

  selectedSuggestedPlayer(id) {
    this.selectedSugestedPlayerId = id
  }


  selectedMyTeamPlayer(id) {
    this.selectedMyTeamPlayerId = id
  }

  /** Remaining replacement slots; disable lists/arrow only when none left. */
  private syncDisableSelectionFromQuota(): void {
    this.disableSelection = this.updatedPlayerCount <= 0;
  }

  /** One center action: both players selected and quota available. */
  canApplyReplacePair(): boolean {
    return (
      !this.disableSelection &&
      this.updatedPlayerCount > 0 &&
      !!this.selectedSugestedPlayerId &&
      !!this.selectedMyTeamPlayerId &&
      this.selectedSugestedPlayerId !== this.selectedMyTeamPlayerId
    );
  }

  /** Runs add-from-suggested then move-out-from-my-team in one click. */
  applyReplacePair(): void {
    if (!this.canApplyReplacePair()) {
      return;
    }
    const suggestedIdx = this.suggestedList.findIndex((item) => item._id === this.selectedSugestedPlayerId);
    const myTeamIdx = this.myTeam.findIndex((item) => item._id === this.selectedMyTeamPlayerId);
    if (suggestedIdx === -1 || myTeamIdx === -1) {
      return;
    }
    const beforeSuggestedLen = this.selectedSuggestedPlayerArray.length;
    this.fromSuggestedToMyteam();
    if (this.selectedSuggestedPlayerArray.length === beforeSuggestedLen) {
      return;
    }
    this.fromMyTeamToSuggested();
    this.selectedSugestedPlayerId = null;
    this.selectedMyTeamPlayerId = null;
  }

  fromSuggestedToMyteam() {


    const index = this.suggestedList.findIndex(item => item._id === this.selectedSugestedPlayerId);
    if (index !== -1) {
      this.playerMoveToMyteam = this.suggestedList.splice(index, 1)[0];
      this.myTeam = [...this.myTeam, this.playerMoveToMyteam];
      this.toggleSwapButton = !this.toggleSwapButton
      this.selectedSuggestedPlayerArray.push(this.selectedSugestedPlayerId)
      this.selectedSuggestedPlayerArrayData.push({ 'rep_id': this.selectedSugestedPlayerId, 'rep_en': this.playerMoveToMyteam.fullName, 'rep_ar': this.playerMoveToMyteam.arabicFullName })

      if (this.myTeamSelectedPlayerArray.length == this.selectedSuggestedPlayerArray.length) {
        this.updatedPlayerCount = --this.updatedPlayerCount
        this.syncDisableSelectionFromQuota()
      }

    }
  }

  fromMyTeamToSuggested() {

    const index = this.myTeam.findIndex(item => item._id === this.selectedMyTeamPlayerId);
    if (index !== -1) {
      this.playerMoveToSuggestedList = this.myTeam.splice(index, 1)[0];
      this.playerMoveToSuggestedList.position = this.playerMoveToSuggestedList.positionInfo;
      this.playerMoveToSuggestedList.schoolId = this.teamSchoolDetail;
      this.suggestedList = [...this.suggestedList, this.playerMoveToSuggestedList]
      this.toggleSwapButton = !this.toggleSwapButton
      this.myTeamSelectedPlayerArray.push(this.selectedMyTeamPlayerId)
      this.myTeamSelectedPlayerArrayData.push({ 'id': this.selectedMyTeamPlayerId, 'en': this.playerMoveToSuggestedList.fullName, 'ar': this.playerMoveToSuggestedList.arabicFullName })

      if (this.myTeamSelectedPlayerArray.length == this.selectedSuggestedPlayerArray.length) {
        this.updatedPlayerCount = --this.updatedPlayerCount
        this.syncDisableSelectionFromQuota()

        const pairIdx = this.myTeamSelectedPlayerArrayData.length - 1;
        const newMeta = this.selectedSuggestedPlayerArrayData[pairIdx];
        const oldMeta = this.myTeamSelectedPlayerArrayData[pairIdx];
        if (newMeta?.rep_id && oldMeta?.id) {
          const incoming = this.myTeam.find((p: any) => p?._id === newMeta.rep_id);
          if (incoming) {
            incoming.pendingReplaceFrom = {
              id: oldMeta.id,
              en: oldMeta.en,
              ar: oldMeta.ar,
            };
          }
        }
      }
    }
  }

  /**
   * Undo a staged pair before "Replace player" confirm: put old player back on my team and new player back in suggestions.
   */
  undoPendingReplacePair(newPlayer: any, event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    if (!newPlayer?._id || !newPlayer?.pendingReplaceFrom?.id) {
      return;
    }

    const newId = newPlayer._id;
    const oldId = newPlayer.pendingReplaceFrom.id;

    const idx = this.selectedSuggestedPlayerArrayData.findIndex((d: any) => d?.rep_id === newId);
    if (idx < 0 || this.myTeamSelectedPlayerArrayData[idx]?.id !== oldId) {
      return;
    }

    const newTeamIdx = this.myTeam.findIndex((p: any) => p?._id === newId);
    const oldSuggestedIdx = this.suggestedList.findIndex((p: any) => p?._id === oldId);
    if (newTeamIdx === -1 || oldSuggestedIdx === -1) {
      return;
    }

    const restoredNew = this.myTeam.splice(newTeamIdx, 1)[0];
    delete restoredNew.pendingReplaceFrom;

    const restoredOld = this.suggestedList.splice(oldSuggestedIdx, 1)[0];
    this.myTeam = [...this.myTeam, restoredOld];
    this.suggestedList = [...this.suggestedList, restoredNew];

    this.myTeamSelectedPlayerArray.splice(idx, 1);
    this.myTeamSelectedPlayerArrayData.splice(idx, 1);
    this.selectedSuggestedPlayerArray.splice(idx, 1);
    this.selectedSuggestedPlayerArrayData.splice(idx, 1);

    this.updatedPlayerCount++;
    this.syncDisableSelectionFromQuota();

    this.selectedMyTeamPlayerId = null;
    this.selectedSugestedPlayerId = null;
  }

  showHideTopRankPlayerInfo(data, index) {
    this.suggestedList = this.suggestedList.map((obj, i) => {
      if (index != i) {
        obj.showMatchDetails = false;
      }

      return obj
    })
    this.suggestedList[index].showMatchDetails = this.suggestedList[index].showMatchDetails ? false : true;
    this.suggestedList = [...this.suggestedList]
  }
  getSuggestedplayersList() {
    let obj: any = {}
    obj.gender = this.gender_type;
    obj.pageNo = this.currentPage;
    obj.sportType = this.sportType;
    obj.educationLevel = this.educationLevel;
    // Only for Elite grouping stage, send leagueType/subLeagueType to API
    const resolved = this.resolveLeagueQueryParams?.();
    if (resolved?.leagueType === 'ELITE' && resolved?.subLeagueType === 'GROUPING_STAGE') {
      obj.leagueType = 'ELITE';
      obj.subLeagueType = 'GROUPING_STAGE';
    }
    this.applySuggestedPlayerSearchParams(obj, this.searchValue);
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.suggestReplacePlayerList, obj).subscribe((resp) => {
      this.totalSuggestedPlayers = resp.data.total
      this.suggestedList = resp.data.players?.map((obj: any) => {
        obj.showMatchDetails = false
        return obj
      })


    })
  }
  confirmMyTeam(template: any) {

    this.combinedDataForReplace = this.myTeamSelectedPlayerArrayData.map((item, index) => ({
      ...item,
      ...this.selectedSuggestedPlayerArrayData[index] // Combine with the object at the same index
    }));

    this.api.showModal(template, 'md dialog-centered withdraw_popup', true);
  }

  onSubmitReasonText(replaceData: any) {
    let obj: any = {}
    //obj.replaceData = replaceData;
    // obj.teamId = this.teamId
    let leagueId = this.leagueId;
    let sportType = this.sportType;
    let leagueType: any = '';
    let subLeagueType: any = '';
    const incomingSubLeague = String(this.subLeagueType || '').toUpperCase().trim();
    if ((this.playType == 'general') && (this.leaguetype == 'generalLeague')) {
      leagueType = 'GENERAL';
      subLeagueType = 'GROUPING_STAGE';
    }

    if ((this.playType == 'FINAL_KNOCKOUT') && (this.leaguetype == 'generalLeague')) {
      leagueType = 'GENERAL';
      subLeagueType = 'FINAL_KNOCKOUT';
    }

    if ((this.playType == 'finalKnockout') && (this.leaguetype == 'generalLeague')) {
      leagueType = 'GENERAL';
      subLeagueType = 'FINAL_KNOCKOUT';
    }

    if (this.leaguetype == 'regionalLeague') {
      leagueType = 'REGIONAL';
      subLeagueType = 'KNOCKOUT';
    }

    // ELITE supports GROUPING_STAGE / KNOCKOUT only. Prefer query param, then playType.
    if (this.leaguetype == 'eliteLeague') {
      leagueType = 'ELITE';
      if (incomingSubLeague === 'GROUPING_STAGE' || incomingSubLeague === 'KNOCKOUT') {
        subLeagueType = incomingSubLeague;
      } else {
        const pt = String(this.playType || '').toUpperCase().trim();
        subLeagueType = pt === 'KNOCKOUT' ? 'KNOCKOUT' : 'GROUPING_STAGE';
      }
    }
    /*obj.newPlayerId = this.selectedSuggestedPlayerArray
    obj.replacedPlayerId = this.myTeamSelectedPlayerArray*/

    //this.api.loaderOn(true);
    let queryParams = '?leagueId=' + leagueId + '&sportType=' + sportType + '&leagueType=' + leagueType + '&subLeagueType=' + subLeagueType;
    this.api.postData(this.api.apiUrl.replacePlayer + queryParams, { 'replaceData': replaceData }).subscribe((resp) => {
      this.api.toastr.success(this.api.currentLanguage == 'en' ? resp.message.en : resp.message.ar);
      this.getTeamDetail();
      this.getSuggestedplayersList();
      this.selectedSuggestedPlayerArray = [];
      this.myTeamSelectedPlayerArray = [];
    })
  }

  private resolveLeagueQueryParams(): { leagueType: string; subLeagueType: string } {
    let leagueType = '';
    let subLeagueType = '';

    // Prefer incoming route query param when available.
    const incomingSubLeague = (this.subLeagueType || '').toString().toUpperCase().trim();

    if ((this.playType == 'general') && (this.leaguetype == 'generalLeague')) {
      leagueType = 'GENERAL';
      subLeagueType = 'GROUPING_STAGE';
    }

    if ((this.playType == 'FINAL_KNOCKOUT') && (this.leaguetype == 'generalLeague')) {
      leagueType = 'GENERAL';
      subLeagueType = 'FINAL_KNOCKOUT';
    }

    if ((this.playType == 'finalKnockout') && (this.leaguetype == 'generalLeague')) {
      leagueType = 'GENERAL';
      subLeagueType = 'FINAL_KNOCKOUT';
    }

    if (this.leaguetype == 'regional' || this.leaguetype == 'regionalLeague') {
      leagueType = 'REGIONAL';
      subLeagueType = incomingSubLeague || 'KNOCKOUT';
    }

    // ELITE supports GROUPING_STAGE / KNOCKOUT only. Prefer query param, then playType.
    if (this.leaguetype == 'elite' || this.leaguetype == 'eliteLeague') {
      leagueType = 'ELITE';
      if (incomingSubLeague === 'GROUPING_STAGE' || incomingSubLeague === 'KNOCKOUT') {
        subLeagueType = incomingSubLeague;
      } else {
        const pt = String(this.playType || '').toUpperCase().trim();
        subLeagueType = pt === 'KNOCKOUT' ? 'KNOCKOUT' : 'GROUPING_STAGE';
      }
    }

    return { leagueType, subLeagueType };
  }

  revertPlayer(player: any, event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    if (!player?.isReplacedFrom) return;

    const { leagueType, subLeagueType } = this.resolveLeagueQueryParams();
    const queryParams =
      '?leagueId=' + this.leagueId +
      '&sportType=' + this.sportType +
      '&leagueType=' + leagueType +
      '&subLeagueType=' + subLeagueType;

    const payload: any = {
      playerId: player?._id
    };

    this.api.loaderOn(true);
    this.api.postData(this.api.apiUrl.revertReplacePlayer + queryParams, payload).subscribe(
      (resp: any) => {
        this.api.loaderOn(false);
        this.api.toastr.success(this.api.currentLanguage == 'en' ? resp?.message?.en || 'Reverted successfully' : resp?.message?.ar || 'تم التراجع بنجاح');
        this.getTeamDetail();
        this.selectedMyTeamPlayerId = null;
        this.selectedSugestedPlayerId = null;
      },
      (error: any) => {
        this.api.loaderOn(false);
        const msg =
          this.api.currentLanguage == 'en'
            ? (error?.error?.message?.en || 'Unable to revert player')
            : (error?.error?.message?.ar || 'تعذر التراجع عن التبديل');
        this.api.toastr.error(msg);
      }
    );
  }

  pageChanged(event: any): void {
    this.currentPage = event.page;
    this.getSuggestedplayersList();
  }
  /**
   * suggestReplacePlayerList: search by `searchName` (name) or `playerId` (Mongo id / numeric id).
   */
  private applySuggestedPlayerSearchParams(obj: any, raw: string | null | undefined): void {
    const term = String(raw ?? '').trim();
    if (!term) return;
    const isMongoObjectId = /^[a-f\d]{24}$/i.test(term);
    const isNumericPlayerId = /^\d+$/.test(term);
    if (isMongoObjectId || isNumericPlayerId) {
      obj.playerId = term;
    } else {
      obj.searchName = term;
    }
  }

  searchSuggestedPlayer(event) {
    this.searchValue = event.target.value;
    this.currentPage = 1;
    this.getSuggestedplayersList();
  }
  goToPage(page: any) {
    this.router.navigate([page], {
      queryParams: {
        sportType: this.sportType,
        eduLevel: this.educationLevel,
        action: 'addTeam'
      }
    });
  }

}

