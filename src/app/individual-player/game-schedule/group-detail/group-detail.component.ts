import { Component, OnDestroy, OnInit } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGrigPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { MapsAPILoader } from '@agm/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Subscription } from 'rxjs';
import { distinctUntilChanged, filter, map, take } from 'rxjs/operators';
declare var jQuery: any;

@Component({
  selector: 'app-individual-player-group-detail',
  templateUrl: './group-detail.component.html',
  styleUrls: ['./group-detail.component.css'],
})
export class IndividualPlayerGroupDetailComponent {
  Math = Math;
  isTieForm: FormGroup;
  expandedSchoolNames: Set<string> = new Set();
  popupLeft = 0;
  popupTop = 0;
  popupVisible = false;
  fieldInfo: any;
  location: any = [];
  resultTypeBtn: any;
  calendarOptions: CalendarOptions = {
    displayEventTime: false,
    initialView: 'dayGridMonth',
    selectable: true,
    plugins: [dayGridPlugin, timeGrigPlugin, interactionPlugin],
    dayMaxEventRows: true,
    views: {
      timeGrid: {
        dayMaxEventRows: 0,
      },
    },
    events: [],
    dateClick: (event) => {
      this.dateClick1(event.dateStr);
    },
  };

  sportType: string = 'football';
  index: any;
  alldatesData: any;
  activeIndex = 0;
  allDateOriinal: any;
  authuserData: any;
  schoolId: any;
  allData: any;
  getgroupId: string | null;
  teamId: any;
  myTeam: any;
  completedMatches: any;
  ongoingMatches: any;
  upcomingMatches: any;
  /** Athletic match cards pagination (frontend). */
  athleticMatchCardPageSize: number = 3;
  athleticOngoingPage: number = 1;
  athleticCompletedPage: number = 1;
  athleticUpcomingPage: number = 1;
  /** Athletic Winners tab (getIndividualAthleticMatches) pagination (frontend). */
  athleticWinnersPageSize: number = 6;
  athleticWinnersPage: number = 1;
  matchTime: any;
  isActiveTabId: any = '';
  alltoprankingData: any = null;
  groupId: any;
  calendarPopup: any;
  resultTableArray: any;
  winners: any;
  gameStatus: any;
  leagueId: any;
  formattedDate: string | null;
  currentGroupId: any;
  allteamsData: any;
  resultDetail: any;
  teamMatchesId: any;
  currentEvent: any;
  public iconUrl = 'assets/images/map-pin.svg';

  title: string = 'AGM project';
  latitude: number = 24.774265;
  longitude: number = 46.738586;
  zoom: number = 8;
  address: string = '';
  geoCoder: any;
  groupArrangementData: any;
  LeagueType: any;
  subLeagueType: any;
  activePlayerId: any = '';
  public sportsTypeByStorage: any;
  selectedTieRanks: Set<number> = new Set<number>();
  hasTieRows: boolean = false;
  teamPlayersModalOpen = false;
  teamPlayersModalInProgress = false;
  individualStandingTableResponse: any = null;
  /** Populated when athletic user opens Winners tab (`getIndividualAthleticMatches`). */
  individualAthleticMatchesResponse: any = null;
  /** True while athletic user has the Winners pill active (Bootstrap tab). */
  athleticWinnersTabActive = false;
  private groupIdRouteSub?: Subscription;
  getDisplayedStandingRank(row: any, index: number): number {
    const selected = Number(row?.selectedRank);
    if (Number.isFinite(selected) && selected > 0) return selected;
    return index + 1;
  }

  /** Standing table row highlight (1=gold,2=silver,3=bronze). */
  getPodiumRowClassByRank(rank: number | null | undefined): string {
    const r = Number(rank);
    if (!Number.isFinite(r)) return '';
    if (r === 1) return 'podium-row podium-row--gold';
    if (r === 2) return 'podium-row podium-row--silver';
    if (r === 3) return 'podium-row podium-row--bronze';
    return '';
  }

  constructor(
    private mapsAPILoader: MapsAPILoader,
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,
    private datePipe: DatePipe,
    private fb: FormBuilder,
  ) {
    this.isTieForm = this.fb.group({
      isTie: [''],
    });

    this.sportsTypeByStorage = this.storageService.getItem('type');
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.groupId = routeParams ? routeParams['groupId'] : '';
    this.gameStatus = routeParams ? routeParams['winners'] : '';
    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.storageService.getItem('playType');
  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    this.index = localStorage.getItem('currentindex');
    this.index = this.index ? JSON.parse(this.index) : 0;
    this.authuserData = this.storageService.getItem('auth-user');
    this.authuserData = this.authuserData ? JSON.parse(this.authuserData) : null;
    this.schoolId = this.authuserData?.schoolId ? this.authuserData.schoolId._id : '';
    this.getgroupId = localStorage.getItem('groupId');

    if (this.gameStatus == 'topRanking' && !this.isAthleticSport()) {
      this.gettopRankings(this.getgroupId);
    } else {
      if (this.isAthleticSport()) {
        this.syncAthleticGroupTeamsFromCache(this.getgroupId);
      }
      this.getscheduleDates(this.getgroupId);
      this.getResultTable(this.getgroupId);
    }

    this.mapsAPILoader.load().then(() => {
      this.setCurrentLocation();
      // @ts-ignore
      this.geoCoder = new google.maps.Geocoder();
    });

    // When URL groupId changes (info-box navigation, back/forward), keep state in sync and refetch Winners API if that tab is open.
    this.groupIdRouteSub = this.activeRoute.paramMap
      .pipe(
        map((pm) => pm.get('groupId')),
        filter((id): id is string => !!id && id.trim() !== ''),
        distinctUntilChanged(),
      )
      .subscribe((gid) => {
        this.groupId = gid;
        this.storageService.setItem('groupId', gid);
        if (this.isAthleticSport() && this.athleticWinnersTabActive) {
          this.fetchIndividualAthleticMatchesForWinnersTab();
        }
      });
  }

  ngOnDestroy(): void {
    this.groupIdRouteSub?.unsubscribe();
  }

  onTieRankChange(item: any, value: any) {
    const newRank = Number(value);
    if (Number.isNaN(newRank)) return;
    if (item && item.selectedRank) this.selectedTieRanks.delete(Number(item.selectedRank));
    item.selectedRank = newRank;
    this.selectedTieRanks.add(newRank);
  }

  shouldShowOption(rank: number, currentItem?: any): boolean {
    if (currentItem && Number(currentItem.selectedRank) === rank) return true;
    return !this.selectedTieRanks.has(rank);
  }

  resetTieSelections() {
    this.selectedTieRanks.clear();
    this.resultTableArray?.forEach((row: any) => {
      if (row?.isTie) delete row.selectedRank;
    });
  }

  isTieSelectionComplete(): boolean {
    if (!Array.isArray(this.resultTableArray)) return false;
    const tiedRows = this.resultTableArray.filter((r: any) => r?.isTie);
    if (tiedRows.length === 0) return false;
    return tiedRows.every((r: any) => !!r?.selectedRank);
  }

  submitResolvedTie() {
    const payload: any = {
      groupId: this.groupId,
      teams: (this.resultTableArray || [])
        .filter((r: any) => r?.isTie && r?.selectedRank)
        .map((r: any) => ({
          teamMatchId: r?._id,
          rank: Number(r?.selectedRank),
        })),
    };
    this.api.postData(this.api.apiUrl.resolveTie, payload).subscribe(() => {
      this.getResultTable(this.groupId);
    });
  }

  private setCurrentLocation() {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        this.latitude = position.coords.latitude;
        this.longitude = position.coords.longitude;
        this.zoom = 8;
        this.getAddress(this.latitude, this.longitude);
      });
    }
  }

  getAddress(latitude: number, longitude: number) {
    if (!this.geoCoder) return;
    this.geoCoder.geocode({ location: { lat: latitude, lng: longitude } }, (results: any, status: any) => {
      if (status === 'OK') {
        if (results[0]) {
          this.zoom = 12;
          this.address = results[0].formatted_address;
          let locationsArray: any = [];
          locationsArray[0] = this.latitude;
          locationsArray[1] = this.longitude;
          this.location = locationsArray;
        }
      }
    });
  }

  openCenterModal(template: any, id?: any) {
    if (this.teamPlayersModalOpen || this.teamPlayersModalInProgress) return;
    this.teamPlayersModalInProgress = true;
    this.getTeamDetail(id, template);
  }

  openGameResultModal(template: any, teamData?: any, resultType?: any) {
    this.resultTypeBtn = resultType;
    this.api.loaderOn(true);
    let obj: any = {};
    obj.matchId = teamData._id;
    if (this.sportType == 'volleyball' && this.LeagueType == 'generalLeague' && (this.subLeagueType == 'groupingStage' || this.subLeagueType == 'general')) {
      obj.resultType = resultType;
      this.api.getData(this.api.apiUrl.singleMatchVolleyBall, obj).subscribe((res: any) => {
        this.resultDetail = res.data;
        this.api.showModal(template, 'dialog-centered modal-xl', true);
      });
      return;
    }
    this.api.getData(this.api.apiUrl.getTeamMatchById, obj).subscribe((res: any) => {
      this.resultDetail = res.data?.[0];
      this.api.showModal(template, 'dialog-centered modal-xl', true);
    });
  }

  dateClick1(event: any) {
    this.currentEvent = event;
    if (event) {
      const date = new Date(event);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;
      const foundItem = this.allDateOriinal?.find((item: any) => item.startDate == formattedDate);
      if (foundItem != undefined) {
        this.popupVisible = true;
        this.getgamesList(this.groupId, formattedDate);
      } else {
        this.popupVisible = false;
      }
    }
  }

  eventClick(event: any, type?: any) {
    if (type == 'hide') {
      this.allteamsData = [];
      this.upcomingMatches = [];
      this.ongoingMatches = [];
      this.completedMatches = [];
    } else {
      this.popupLeft = this.api.currentLanguage == 'en' ? event.pageX - 300 : event.pageX - 70;
      this.popupTop = event.pageY + 700;
    }
  }

  getscheduleDates(groupId: any, date?: any) {
    let obj: any = {};
    obj['groupId'] = groupId ? groupId : this.groupId;
    obj['leagueId'] = this.leagueId;
    if (this.isAthleticSport()) {
      obj['sportType'] = 'athletic';
    }
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.scheduleDates, obj).subscribe((res: any) => {
      if (res.data) {
        this.allDateOriinal = res.data;
        if (date) {
          this.matchTime = date;
          let dateObj = new Date(this.matchTime);
          this.matchTime = this.datePipe.transform(dateObj, 'yyyy-M-d');
        } else {
          const now = new Date();
          this.matchTime = this.datePipe.transform(now, 'yyyy-M-d');
        }
        if (!date) {
          this.alldatesData = res.data.map((item: any) => {
            const dt = new Date(item.startDate);
            const formattedDate = dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
            return { date: formattedDate, status: item.status };
          });
        }
        this.calendarOptions.events = res.data.map((item: any) => ({
          title: item.count,
          start: new Date(item.startDate),
          className: item.status,
          color: item.status == 'past' ? 'gray' : item.status == 'upcomming' ? 'green' : 'blue',
        }));
      }
    });
    setTimeout(() => {
      this.getgamesList(groupId);
    }, 2000);
  }

  getgamesList(id?: any, date?: any) {
    let obj: any = {};
    if (!date) {
      obj['groupId'] = id ? id : (localStorage.getItem('groupId') || this.groupId);
      if (this.gameStatus) obj['status'] = 'Completed';
      obj['matchTime'] = this.matchTime;
      obj['leagueId'] = this.leagueId;
      if (this.isAthleticSport()) {
        obj['sportType'] = 'athletic';
      }
      this.api.getData(this.api.apiUrl.teamMatchesOfGroup, obj).subscribe((res: any) => {
        this.allData = res.data || {};
        if (this.isAthleticSport() && !this.allData?.groupTeams?.length) {
          this.syncAthleticGroupTeamsFromCache(obj['groupId']);
        }
        this.formattedDate = this.datePipe.transform(this.matchTime, 'dd MMMM, yyyy');
        this.applyTeamMatchesResponse(res?.data);
      });
      return;
    }

    obj['groupId'] = id ? id : (localStorage.getItem('groupId') || this.groupId);
    obj['matchTime'] = date;
    obj['leagueId'] = this.leagueId;
    if (this.isAthleticSport()) {
      obj['sportType'] = 'athletic';
    }
    this.api.getData(this.api.apiUrl.teamMatchesOfGroup, obj).subscribe((res: any) => {
      this.calendarPopup = res.data;
      this.applyTeamMatchesResponse(res?.data);
    });
  }

  /**
   * `school/v1/teamMatchesOfGroup` (athletic) sends epoch ms on root `startTime`; some rows may only have
   * `matchDetail.startTime` — prefer root when present, then detail.
   */
  private resolveGroupMatchStartRaw(match: any): any {
    if (!match) return null;
    const md = match.matchDetail;
    const pick = (v: any) => (v !== undefined && v !== null && v !== '' ? v : null);
    return (
      pick(match.startTime) ??
      pick(match.startDateTimeMilli) ??
      pick(md?.startTime) ??
      pick(md?.startDateTimeMilli) ??
      null
    );
  }

  private coerceGroupMatchTimeToDate(raw: any): Date | null {
    if (raw === null || raw === undefined || raw === '') return null;
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      const d = new Date(raw);
      return isNaN(d.getTime()) ? null : d;
    }
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (/^\d+$/.test(trimmed)) {
        const n = Number(trimmed);
        if (Number.isFinite(n)) {
          const d = new Date(n);
          return isNaN(d.getTime()) ? null : d;
        }
      }
      const d = new Date(trimmed);
      return isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  formatDate(timestamp: any): any {
    const d = this.coerceGroupMatchTimeToDate(timestamp);
    if (!d) return '';
    return this.datePipe.transform(d, 'EEEE, MMM d, y | h:mm a');
  }

  setActive(index: number) {
    this.activeIndex = index;
  }

  getTeamDetail(id: any, template: any) {
    let obj: any = {};
    obj.id = id;
    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueStage = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueStage = 'GENERAL';
        obj.subLeagueType = 'GROUPING_STAGE';
      }
      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueStage = 'GENERAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueStage = 'GENERAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
      if (this.LeagueType == 'regionalLeague') {
        obj.leagueStage = 'REGIONAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueStage = 'ELITE';
        obj.subLeagueType = 'GROUPING_STAGE';
      }
      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueStage = 'ELITE';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
    }
    this.api.getData(this.api.apiUrl.teamDetail, obj).subscribe({
      next: (res: any) => {
        this.teamPlayersModalInProgress = false;
        if (res.status === 200) {
          this.myTeam = res.data;
          this.teamPlayersModalOpen = true;
          this.api.showModal(template, 'dialog-centered modal-xl', true);
          jQuery('.modal.fade').addClass('open-contractZoom locationfield viewDetailprofile');
          this.api.modalRef?.onHidden?.pipe(take(1)).subscribe(() => {
            this.teamPlayersModalOpen = false;
          });
        }
      },
      error: () => {
        this.teamPlayersModalInProgress = false;
      },
    });
  }

  updateGroupIndex(obj: any) {
    const fromEmit =
      obj?.groupId != null && String(obj.groupId).trim() !== '' ? String(obj.groupId) : null;
    const next =
      fromEmit ||
      this.storageService.getItem('groupId') ||
      this.groupId ||
      this.activeRoute.snapshot.paramMap.get('groupId');
    if (next) {
      this.groupId = String(next);
      this.storageService.setItem('groupId', this.groupId);
    }
    this.individualAthleticMatchesResponse = null;
    if (this.isAthleticSport()) {
      this.syncAthleticGroupTeamsFromCache(this.groupId);
    }
    this.getscheduleDates(this.groupId);
    this.getResultTable(this.groupId);
    this.index = obj.idx;
    if (this.isAthleticSport() && this.athleticWinnersTabActive && fromEmit) {
      this.fetchIndividualAthleticMatchesForWinnersTab();
    }
  }

  detailsTab(tab: any) {
    if (tab === 'games') {
      this.athleticWinnersTabActive = false;
      return;
    }
    if (tab === 'athleticWinners') {
      this.athleticWinnersTabActive = true;
      this.athleticWinnersPage = 1;
      if (this.isAthleticSport()) {
        this.fetchIndividualAthleticMatchesForWinnersTab();
      }
      return;
    }
    if (tab == 'topRanking') {
      this.athleticWinnersTabActive = false;
      if (this.isAthleticSport()) return;
      this.gettopRankings(localStorage.getItem('groupId'));
    }
  }

  /** groupId for individual athletic APIs (strip `athletic_group_` prefix when present). */
  private getGroupIdForIndividualAthleticApi(): string | null {
    const raw =
      (this.groupId != null && String(this.groupId).trim() !== '' ? String(this.groupId) : null) ||
      this.storageService.getItem('groupId') ||
      this.activeRoute.snapshot.paramMap.get('groupId');
    if (raw == null || raw === '') {
      return null;
    }
    const s = String(raw);
    if (s.startsWith('athletic_group_')) {
      return s.replace(/^athletic_group_/, '');
    }
    return s;
  }

  /** Called from Winners tab (athletic only). */
  fetchIndividualAthleticMatchesForWinnersTab(): void {
    if (!this.isAthleticSport()) {
      return;
    }
    const groupId = this.getGroupIdForIndividualAthleticApi();
    if (!groupId) {
      return;
    }
    const params: Record<string, string> = {
      sportType: 'athletic',
      groupId,
    };
    this.api.getData(this.api.apiUrl.individualGetIndividualAthleticMatches, params).subscribe({
      next: (res: any) => {
        this.individualAthleticMatchesResponse = res?.data ?? res;
        this.athleticWinnersPage = 1;
      },
      error: () => {
        this.individualAthleticMatchesResponse = null;
        this.athleticWinnersPage = 1;
      },
    });
  }

  isAthleticSport(): boolean {
    return (this.sportType || '').toLowerCase() === 'athletic';
  }

  /** Matches from `getIndividualAthleticMatches` (Winners tab). */
  getIndividualAthleticWinnerMatches(): any[] {
    const raw = this.individualAthleticMatchesResponse;
    const matches = raw?.matches;
    return Array.isArray(matches) ? matches : [];
  }

  getPaginatedIndividualAthleticWinnerMatches(): any[] {
    const all = this.getIndividualAthleticWinnerMatches();
    const page = Math.max(1, Number(this.athleticWinnersPage) || 1);
    const size = Math.max(1, Number(this.athleticWinnersPageSize) || 6);
    const start = (page - 1) * size;
    return all.slice(start, start + size);
  }

  onAthleticWinnersPageChange(event: any): void {
    const page = Number(event?.page);
    this.athleticWinnersPage = Number.isFinite(page) && page > 0 ? page : 1;
  }

  getAthleticWinnerMatchTimeRange(match: any): string {
    const startD = this.coerceGroupMatchTimeToDate(this.resolveGroupMatchStartRaw(match));
    const endRaw =
      match?.endTime ??
      match?.matchDetail?.endTime ??
      match?.endDateTimeMilli ??
      match?.matchDetail?.endDateTimeMilli ??
      null;
    const endD = this.coerceGroupMatchTimeToDate(endRaw);
    if (!startD) {
      return '--';
    }
    const datePart = this.datePipe.transform(startD, 'EEE, MMM d y') || '';
    const startClock = this.datePipe.transform(startD, 'h:mm a') || '';
    if (!endD) {
      return `${datePart} | ${startClock}`;
    }
    const endClock = this.datePipe.transform(endD, 'h:mm a') || '';
    return `${datePart} | ${startClock} - ${endClock}`;
  }

  getAthleticWinnerSportNameLabel(match: any): string {
    const n = String(match?.sportName || '').trim();
    if (!n) {
      return '--';
    }
    return n.replace(/\b\w/g, (c) => c.toUpperCase());
  }

  getAthleticWinnerPlayersSorted(match: any): any[] {
    const arr = Array.isArray(match?.players) ? [...match.players] : [];
    return arr.sort((a, b) => (Number(a?.rank) || 0) - (Number(b?.rank) || 0));
  }

  getAthleticWinnerPlayerDisplayName(player: any): string {
    if (!player) {
      return '--';
    }
    if (this.api.currentLanguage === 'ar') {
      return player?.arabicFullName || player?.fullName || '--';
    }
    return player?.fullName || player?.arabicFullName || '--';
  }

  /** Secondary name line (Arabic under EN primary, English under AR) — matches game-schedule group list pattern. */
  getAthleticWinnerPlayerSubline(player: any): string {
    if (!player) {
      return '';
    }
    if (this.api.currentLanguage === 'ar') {
      const en = String(player?.fullName || '').trim();
      const primary = String(player?.arabicFullName || '').trim();
      return en && en !== primary ? en : '';
    }
    const ar = String(player?.arabicFullName || '').trim();
    const primary = String(player?.fullName || '').trim();
    return ar && ar !== primary ? ar : '';
  }

  isAthleticWinnerPlayerWin(player: any): boolean {
    return player?.iswin === true || player?.isWin === true;
  }

  getAthleticWinnerResultStatusDisplay(match: any): string {
    const v = match?.resultStatus;
    return v != null && String(v).trim() !== '' ? String(v) : '--';
  }

  private getIndividualStandingTable(groupId: any): void {
    if (!groupId) return;
    const obj: any = {
      groupId: String(groupId),
    };
    this.api.getData(this.api.apiUrl.individualGetStandingTable, obj).subscribe({
      next: (res: any) => {
        this.individualStandingTableResponse = res?.data ?? res;
      },
      error: (err: any) => {
        this.individualStandingTableResponse = null;
        console.error('individualGetStandingTable error:', err);
      },
    });
  }

  getIndividualStandingRows(): any[] {
    const rows = this.individualStandingTableResponse?.standingTable;
    return Array.isArray(rows) ? rows : [];
  }

  isRunningStandingSport(): boolean {
    const sportName = String(this.individualStandingTableResponse?.sportName || '').trim().toLowerCase();
    return sportName === 'running';
  }

  getStandingThirdColumnLabel(): string {
    const isEn = this.api.currentLanguage === 'en';
    if (this.isRunningStandingSport()) {
      return isEn ? 'Score (Time)' : 'النتيجة (الوقت)';
    }
    return isEn ? 'Score (Meters)' : 'النتيجة (المتر)';
  }

  getStandingPlayerName(row: any): string {
    if (!row) return '--';
    if (this.api.currentLanguage === 'ar') {
      return row?.arabicFullName || row?.fullName || '--';
    }
    return row?.fullName || row?.arabicFullName || '--';
  }

  private formatMillisecondsToMobileTime(msValue: any): string {
    const ms = Number(msValue);
    if (!Number.isFinite(ms) || ms < 0) return '--';
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const millis = Math.floor(ms % 1000);
    const mm = `${minutes}`;
    const ss = `${seconds}`.padStart(2, '0');
    const mss = `${millis}`.padStart(3, '0');
    // Mobile format: 10m / 00s / 000ms
    return `${mm}m / ${ss}s / ${mss}ms`;
  }

  private formatMetersToMetersCentimeters(value: any): string {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return '--';

    // Preserve distance precision using centimeters.
    // Examples:
    // 10 -> 10m / 00cm
    // 10.25 -> 10m / 25cm
    // 250 (when backend sends centimeters by mistake) -> 2m / 50cm
    const totalCentimeters = n >= 100 ? Math.round(n) : Math.round(n * 100);
    const meters = Math.floor(totalCentimeters / 100);
    const centimeters = Math.abs(totalCentimeters % 100);
    return `${meters}m / ${String(centimeters).padStart(2, '0')}cm`;
  }

  getStandingThirdValue(row: any): string | number {
    if (!row) return '--';
    if (this.isRunningStandingSport()) {
      const rawTime = row?.running_time ?? row?.runningTime ?? row?.score ?? row?.time;
      return this.formatMillisecondsToMobileTime(rawTime);
    }
    const rawMeters = row?.distance ?? row?.meters ?? row?.score ?? row?.result;
    return this.formatMetersToMetersCentimeters(rawMeters);
  }

  /** Numeric score/result used for podium highlighting (0 / empty => no highlight). */
  getStandingThirdNumeric(row: any): number {
    if (!row) return 0;
    if (this.isRunningStandingSport()) {
      const rawTime = row?.running_time ?? row?.runningTime ?? row?.score ?? row?.time;
      const n = Number(rawTime);
      return Number.isFinite(n) ? n : 0;
    }
    const rawMeters = row?.distance ?? row?.meters ?? row?.score ?? row?.result;
    const n = Number(rawMeters);
    return Number.isFinite(n) ? n : 0;
  }

  shouldHighlightStandingRow(row: any): boolean {
    // If backend sends 0 it means Pending/Not played (per user feedback).
    return this.getStandingThirdNumeric(row) > 0;
  }

  /** Parsed groups JSON from game-schedule (same shape as mapAthleticApiGroupsToAllData). */
  private getCachedGroupsArray(): any[] {
    const raw = this.storageService.getItem('groups');
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  /**
   * Find athletic group from cached `groups`.
   * Stored id can be either:
   * - match grouping `groupId` (matchDetail.groupId) OR
   * - participant id (older navigation stored a participant _id / playerDataId)
   */
  findCachedAthleticGroup(storedId: string | null | undefined): any | null {
    if (storedId == null || storedId === '') return null;
    const sid = String(storedId);
    for (const g of this.getCachedGroupsArray()) {
      const gGroupId = g?.groupId != null ? String(g.groupId) : '';
      const gNumber = g?.groupNumber != null ? String(g.groupNumber) : '';
      const gIdRaw = g?._id != null ? String(g._id) : '';
      const normalizedFromPrefix = gIdRaw.startsWith('athletic_group_')
        ? gIdRaw.replace(/^athletic_group_/, '')
        : '';

      // New flow: matchDetail.groupId stored in localStorage.
      if (gGroupId && gGroupId === sid) return g;
      if (gNumber && gNumber === sid) return g;
      if (normalizedFromPrefix && normalizedFromPrefix === sid) return g;

      // Old flow: participant stored in localStorage.
      const teams = g?.teams || [];
      const hit = teams.some((t: any) => {
        const pid =
          t?.teamInfo?._id ||
          t?.playerInfo?._id ||
          t?.playerInfo?.playerDataId ||
          t?.playerInfo?.playerId;
        return pid != null && String(pid) === sid;
      });
      if (hit) return g;
    }
    return null;
  }

  private athleticSchoolLineFromTeam(team: any): string {
    const schoolRaw = team?.schoolInfo ?? team?.playerInfo?.playerSchool;
    if (typeof schoolRaw === 'string' && schoolRaw.trim()) return schoolRaw.trim();
    const d =
      team?.playerInfo?.schoolDetail ||
      team?.playerInfo?.subEducationAdminDetail ||
      team?.playerInfo?.educationAdminDetail;
    if (d && typeof d === 'object') {
      const lang = this.api.currentLanguage || 'en';
      if (lang === 'ar') {
        return (d.ar || d.admin_ar || d.en || d.admin_en || '').trim();
      }
      return (d.en || d.admin_en || d.ar || d.admin_ar || '').trim();
    }
    return '';
  }

  private athleticCoachLineFromTeam(team: any): string {
    const p = team?.playerInfo;
    if (!p) return '';
    const lang = this.api.currentLanguage || 'en';
    const ar = (p.coachfullNameArabic || '').trim();
    const en = (p.coachfullName || '').trim();
    if (lang === 'ar' && ar) return ar;
    return en || ar || '';
  }

  private mapAthleticTeamToGroupTeamRow(team: any): any {
    const tid = team?.teamInfo?._id || team?.playerInfo?._id || team?.playerInfo?.playerDataId;
    const schoolRaw = team?.schoolInfo ?? team?.playerInfo?.playerSchool;
    let schoolId: any = null;
    if (typeof schoolRaw === 'string' && schoolRaw.trim()) {
      schoolId = { en: schoolRaw, ar: schoolRaw };
    } else if (schoolRaw && typeof schoolRaw === 'object') {
      schoolId = schoolRaw;
    } else {
      schoolId =
        team?.playerInfo?.schoolDetail ||
        team?.playerInfo?.subEducationAdminDetail ||
        team?.playerInfo?.educationAdminDetail ||
        null;
    }
    const isWinner =
      team?.isWinner === true ||
      team?.iswin === true ||
      Number(team?.playerInfo?.rank) === 1;
    return {
      teamId: {
        _id: tid,
        name: team?.teamInfo?.name,
        isMyTeam: team?.teamInfo?.isMyTeam,
        userId: schoolId ? { schoolId } : {},
      },
      winnerTeamInfo: isWinner ? { winnerTeam: [{ _id: tid }] } : undefined,
      isAthleticWinner: isWinner,
      athleticSchoolLine: this.athleticSchoolLineFromTeam(team),
      athleticCoachLine: this.athleticCoachLineFromTeam(team),
    };
  }

  /** School line for group list (athletic cache or standard team school). */
  getGroupTeamSchoolDisplay(data: any): string {
    if (!data) return '';
    if (data.athleticSchoolLine) return data.athleticSchoolLine;
    const s = data?.teamId?.userId?.schoolId;
    if (!s) return '';
    if (typeof s === 'string') return s.trim();
    const lang = this.api.currentLanguage || 'en';
    if (lang === 'ar') return (s.ar || s.en || '').trim();
    return (s.en || s.ar || '').trim();
  }

  getGroupTeamCoachDisplay(data: any): string {
    if (!data) return '';
    if (data.athleticCoachLine) return data.athleticCoachLine;
    return '';
  }

  isGroupTeamWinnerRow(data: any): boolean {
    if (!data) return false;
    if (data.isAthleticWinner === true) return true;
    const w = data?.winnerTeamInfo?.winnerTeam?.[0]?._id;
    const tid = data?.teamId?._id;
    return w != null && tid != null && String(w) === String(tid);
  }

  /**
   * Athletic card navigation stores playerInfo._id as groupId; school teamMatchesOfGroup often has no groupTeams.
   * Rebuild `allData.groupTeams` from the same `groups` list used on game-schedule.
   */
  syncAthleticGroupTeamsFromCache(storedParticipantId: string | null | undefined): boolean {
    if (!this.isAthleticSport()) return false;
    const cached = this.findCachedAthleticGroup(storedParticipantId);
    if (!cached?.teams?.length) return false;
    const groupTeams = (cached.teams || []).map((t: any) => this.mapAthleticTeamToGroupTeamRow(t));
    this.allData = { ...(this.allData && typeof this.allData === 'object' ? this.allData : {}), groupTeams };
    return true;
  }

  private tryAthleticAlternateStandingsGroupId(participantId: string): string | null {
    const cached = this.findCachedAthleticGroup(participantId);
    if (!cached) return null;
    if (cached.groupNumber != null && cached.groupNumber !== '') {
      return String(cached.groupNumber);
    }
    const raw = cached._id != null ? String(cached._id) : '';
    if (raw.startsWith('athletic_group_')) {
      return raw.replace(/^athletic_group_/, '');
    }
    return null;
  }

  gettopRankings(id: any) {
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.topRanking + '/' + id, {}).subscribe({
      next: (res: any) => {
        this.alltoprankingData = res.data;
        this.api.loaderOn(false);
      },
      error: () => this.api.loaderOn(false),
    });
  }

  onCloseDateInfo() {
    this.popupVisible = false;
  }

  getResultTable(groupId: any) {
    this.popupVisible = false;
    const gid = groupId || this.storageService.getItem('groupId') || this.groupId;
    if (this.isAthleticSport()) {
      this.resultTableArray = [];
      this.hasTieRows = false;
      this.getIndividualStandingTable(gid);
      return;
    }
    let obj: any = {};
    const applyRows = (rows: any) => {
      this.resultTableArray = rows;
      this.hasTieRows = Array.isArray(this.resultTableArray) ? this.resultTableArray.some((r: any) => r?.isTie) : false;
    };
    this.api.getData(this.api.apiUrl.groupTeamMatch + '/' + gid, obj).subscribe((resp: any) => {
      const rows = resp.data;
      applyRows(rows);
    });
  }

  dateClick2(event: any) {
    this.currentEvent = event;
    let obj: any = {};
    this.matchTime = this.datePipe.transform(event.start, 'yyyy-M-d');
    this.formattedDate = this.datePipe.transform(this.matchTime, 'dd MMMM, yyyy');
    obj['matchTime'] = this.datePipe.transform(event.start, 'yyyy-M-d');
    obj['groupId'] = localStorage.getItem('groupId') ? localStorage.getItem('groupId') : this.groupId;
    obj['leagueId'] = this.leagueId;
    if (this.isAthleticSport()) {
      obj['sportType'] = 'athletic';
    }
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.teamMatchesOfGroup, obj).subscribe((res: any) => {
      this.allteamsData = res.data;
      this.applyTeamMatchesResponse(res?.data);
    });
  }

  private normalizeMatchCardRow(ele: any): any {
    return {
      ...ele,
      formattedStartTime: this.formatDate(this.resolveGroupMatchStartRaw(ele)),
    };
  }

  private applyTeamMatchesResponse(data: any): void {
    // New athletic response shape: data is array of match rows.
    if (Array.isArray(data)) {
      const rows = data.map((ele: any) => this.normalizeMatchCardRow(ele));
      this.ongoingMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'ongoing');
      this.upcomingMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'upcoming');
      this.completedMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'completed');
      this.athleticOngoingPage = 1;
      this.athleticUpcomingPage = 1;
      this.athleticCompletedPage = 1;
      return;
    }

    // Old response shape: data.matches buckets.
    const upcomingMatchId = 'Upcoming';
    const ongoingMatchId = 'Ongoing';
    const completedMatchId = 'Completed';
    const buckets = data?.matches || [];
    this.upcomingMatches = (buckets.find((teamMatch: any) => teamMatch?._id === upcomingMatchId)?.teamMatches || []).map(
      (ele: any) => this.normalizeMatchCardRow(ele),
    );
    this.ongoingMatches = (buckets.find((teamMatch: any) => teamMatch?._id === ongoingMatchId)?.teamMatches || []).map(
      (ele: any) => this.normalizeMatchCardRow(ele),
    );
    this.completedMatches = (buckets.find((teamMatch: any) => teamMatch?._id === completedMatchId)?.teamMatches || []).map(
      (ele: any) => this.normalizeMatchCardRow(ele),
    );
    this.athleticOngoingPage = 1;
    this.athleticUpcomingPage = 1;
    this.athleticCompletedPage = 1;
  }

  private paginate<T>(items: T[] | null | undefined, page: number, perPage: number): T[] {
    const list = Array.isArray(items) ? items : [];
    const p = Math.max(1, Number(page || 1));
    const size = Math.max(1, Number(perPage || 1));
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  }

  getPaginatedAthleticOngoingMatches(): any[] {
    return this.paginate(this.ongoingMatches, this.athleticOngoingPage, this.athleticMatchCardPageSize);
  }

  getPaginatedAthleticCompletedMatches(): any[] {
    return this.paginate(this.completedMatches, this.athleticCompletedPage, this.athleticMatchCardPageSize);
  }

  getPaginatedAthleticUpcomingMatches(): any[] {
    return this.paginate(this.upcomingMatches, this.athleticUpcomingPage, this.athleticMatchCardPageSize);
  }

  onAthleticOngoingPageChange(e: any): void {
    this.athleticOngoingPage = Number(e?.page || this.athleticOngoingPage || 1);
  }

  onAthleticCompletedPageChange(e: any): void {
    this.athleticCompletedPage = Number(e?.page || this.athleticCompletedPage || 1);
  }

  onAthleticUpcomingPageChange(e: any): void {
    this.athleticUpcomingPage = Number(e?.page || this.athleticUpcomingPage || 1);
  }

  getAthleticMatchPlayers(match: any): any[] {
    return Array.isArray(match?.players) ? match.players : [];
  }

  getAthleticMatchPlayerName(player: any): string {
    if (!player) return '--';
    if (this.api.currentLanguage === 'ar') {
      return player?.playerDetail?.arabicFullName || player?.playerDetail?.fullName || '--';
    }
    return player?.playerDetail?.fullName || player?.playerDetail?.arabicFullName || '--';
  }

  getAthleticMatchPlayerSchool(player: any): string {
    if (!player) return '';
    if (this.api.currentLanguage === 'ar') {
      return player?.schoolDetail?.ar || player?.schoolDetail?.en || '';
    }
    return player?.schoolDetail?.en || player?.schoolDetail?.ar || '';
  }

  /** Completed athletic matches only: API `rank` 1–3 → gold / silver / bronze on player name. */
  getAthleticPlayerNamePodiumClass(player: any): Record<string, boolean> {
    const r = Number(player?.rank);
    return {
      'athletic-player-name--gold': r === 1,
      'athletic-player-name--silver': r === 2,
      'athletic-player-name--bronze': r === 3,
    };
  }

  getAthleticMatchLocationLine(match: any): string {
    const city =
      this.api.currentLanguage === 'ar'
        ? match?.cityInfo?.ar || match?.cityInfo?.en
        : match?.cityInfo?.en || match?.cityInfo?.ar;
    const field =
      this.api.currentLanguage === 'ar'
        ? match?.fieldInfo?.ar || match?.fieldInfo?.en
        : match?.fieldInfo?.en || match?.fieldInfo?.ar;
    return [city, field].filter(Boolean).join(' | ');
  }

  getAthleticMatchLocationPill(match: any): string {
    const city =
      this.api.currentLanguage === 'ar'
        ? match?.cityInfo?.ar || match?.cityInfo?.en || '--'
        : match?.cityInfo?.en || match?.cityInfo?.ar || '--';
    const startD =
      this.coerceGroupMatchTimeToDate(this.resolveGroupMatchStartRaw(match)) ||
      this.coerceGroupMatchTimeToDate(match?.createdAt);
    const formatted = startD
      ? this.datePipe.transform(startD, 'EEEE, MMM d, y | h:mm a') || '--'
      : '--';
    return `${city} | ${formatted || '--'}`;
  }

  getAthleticFieldName(match: any): string {
    if (this.api.currentLanguage === 'ar') {
      return match?.fieldInfo?.ar || match?.fieldInfo?.en || '--';
    }
    return match?.fieldInfo?.en || match?.fieldInfo?.ar || '--';
  }

  getAthleticDurationLabel(match: any): string {
    const totalMs = Number(match?.duration || 0);
    if (!Number.isFinite(totalMs) || totalMs <= 0) return '--';
    const totalMinutes = totalMs / 60000;
    const roundedToOneDecimal = Math.round(totalMinutes * 10) / 10;
    const minsStr = String(roundedToOneDecimal);
    return `0:${minsStr} Mins`;
  }

  getAthleticMediaRoleIcon(): string {
    const key = (this.sportType || '').toLowerCase();
    if (key === 'volleyball') return 'assets/images/selavolleyball.svg';
    if (key === 'basketball') return 'assets/images/selabasketball.svg';
    if (key === 'handball') return 'assets/images/selahandball.svg';
    return 'assets/images/selafootball.svg';
  }

  openViewMapLocation(template: any, data: any) {
    this.groupArrangementData = data || '';
    this.api.showModal(template, 'xl playerteam_pop  dialog-centered', true);
  }

  getAthleticTechCoordinator(match: any): string {
    const p = match?.technical_co_Id_Info?.[0];
    if (!p) return '';
    if (this.api.currentLanguage === 'ar') return p?.fullNameArabic || p?.fullName || '';
    return p?.fullName || p?.fullNameArabic || '';
  }

  getAthleticRoleName(list: any[] | undefined): string {
    const p = Array.isArray(list) ? list[0] : null;
    if (!p) return '';
    if (this.api.currentLanguage === 'ar') {
      return p?.fullNameArabic || p?.fullName || '';
    }
    return p?.fullName || p?.fullNameArabic || '';
  }

  getAthleticMatchStatusKey(status: any): string {
    const s = String(status || '').trim().toLowerCase();
    if (s === 'completed') return 'LEAGUE.COMPLETED';
    if (s === 'upcoming') return 'LEAGUE.UPCOMING';
    return 'LEAGUE.ONGOING';
  }

  getTeamNameDirection(teamName: string | null | undefined, schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamName) {
      const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }
    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';
    const hasArabicChars = /[\u0600-\u06FF]/.test(trimmedName);
    if (hasArabicChars) return 'rtl';
    const firstChar = trimmedName.charAt(0);
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    if (isLatinChar) return 'ltr';
    const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
  }

  onGroupHeaderImgError(ev: Event): void {
    const img = ev?.target as HTMLImageElement | null;
    if (img) {
      img.src = `assets/images/${this.sportType}/ball.svg`;
    }
  }

  getTopPlayerAvatar(data: any): string {
    const d = data?.playerDetails;
    if (!d) return this.api.malePlaceholder;
    if (d.isReplacedFrom === false) {
      const thumb = d.profileImage?.thumbnail;
      if (thumb) return thumb;
      return d.gender === 'boy' ? this.api.malePlaceholder : this.api.femalePlaceholder;
    }
    const rep =
      d.replacePlayerInfo?.[0]?.newPlayerDetails?.profileImage?.thumbnail ||
      (d.gender === 'boy' ? this.api.malePlaceholder : this.api.femalePlaceholder);
    return rep;
  }

  showHideTopRankPlayerInfo(data: any, index: any, playerId?: any): void {
    if (!data || index == null || !data[index]) return;
    if (this.activePlayerId === playerId) {
      this.closeAllPopups();
      this.activePlayerId = null;
      return;
    }
    this.closeAllPopups();
    data[index].showMatchDetails = true;
    this.activePlayerId = playerId;
    const row = data[index].playerDetails;
    const nameEn =
      row?.isReplacedFrom === false
        ? row?.fullName
        : row?.replacePlayerInfo?.[0]?.newPlayerDetails?.fullName;
    const nameAr =
      row?.isReplacedFrom === false
        ? row?.arabicFullName
        : row?.replacePlayerInfo?.[0]?.newPlayerDetails?.arabicFullName;
    localStorage.setItem('topplayerName', this.api.currentLanguage === 'en' ? nameEn : nameAr);
    localStorage.setItem(
      'topplayerprofileImage',
      row?.isReplacedFrom === false
        ? row?.profileImage?.thumbnail || ''
        : row?.replacePlayerInfo?.[0]?.newPlayerDetails?.profileImage?.thumbnail || '',
    );
    localStorage.setItem(
      'topplayerGender',
      row?.isReplacedFrom === false
        ? row?.teamId?.userId?.gender || ''
        : row?.replacePlayerInfo?.[0]?.newPlayerDetails?.gender || '',
    );
  }

  closeAllPopups(): void {
    const d = this.alltoprankingData;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return;
    d.mostGoalMaker?.forEach((p: any) => (p.showMatchDetails = false));
    d.goalMakers?.forEach((p: any) => (p.showMatchDetails = false));
    d.manOfMatch?.forEach((p: any) => (p.showMatchDetails = false));
    d.redCards?.forEach((p: any) => (p.showMatchDetails = false));
    d.yellowCards?.forEach((p: any) => (p.showMatchDetails = false));
    d.topPlayers?.forEach((p: any) => (p.showMatchDetails = false));
  }

  updateTieRank(): void {
    const obj: any = {};
    obj.sportType = this.sportType;
    obj.groupId = this.groupId || this.storageService.getItem('groupId');
    obj.leagueId = this.leagueId;
    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if (this.subLeagueType == 'general' && this.LeagueType == 'generalLeague') {
        obj.leagueType = 'GENERAL';
        obj.subLeagueType = 'GROUPING_STAGE';
      }
      if (this.subLeagueType == 'FINAL_KNOCKOUT' && this.LeagueType == 'generalLeague') {
        obj.leagueType = 'GENERAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
      if (this.subLeagueType == 'finalKnockout' && this.LeagueType == 'generalLeague') {
        obj.leagueType = 'GENERAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
      if (this.subLeagueType == 'general' && this.LeagueType == 'eliteLeague') {
        obj.leagueType = 'ELITE';
        obj.subLeagueType = 'GROUPING_STAGE';
      }
      if (this.subLeagueType == 'FINAL_KNOCKOUT' && this.LeagueType == 'eliteLeague') {
        obj.leagueType = 'ELITE';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
    }
    obj.teams = (this.resultTableArray || [])
      .filter((r: any) => r?.isTie)
      .map((r: any) => ({
        teamId: r?.teamId,
        teamPosition: Number(r?.selectedRank),
      }));
    const gid = obj.groupId;
    this.api.postData(this.api.apiUrl.resolveTie, obj).subscribe((resp: any) => {
      this.resultTableArray = resp.data;
      this.getResultTable(gid);
    });
  }
}

