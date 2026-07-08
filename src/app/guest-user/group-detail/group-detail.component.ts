import { Component, ChangeDetectorRef } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGrigPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { MapsAPILoader } from '@agm/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { take } from 'rxjs/operators';
import { parseMatchStartToMillis } from '../../app.helpers';
declare var jQuery: any;

@Component({
  selector: 'app-guest-group-detail',
  templateUrl: './group-detail.component.html',
  styleUrls: ['./group-detail.component.css'],
})
export class GuestGroupDetailComponent {
  Math = Math;
  /** Guest view: hide tie resolution and other write actions */
  isGuestView = true;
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
  athleticMatchCardPageSize: number = 3;
  athleticOngoingPage: number = 1;
  athleticCompletedPage: number = 1;
  athleticUpcomingPage: number = 1;
  athleticWinnersPageSize: number = 6;
  athleticWinnersPage: number = 1;
  matchTime: any;
  isActiveTabId: any = '';
  alltoprankingData: any = [];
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
  public iconUrl = "assets/images/map-pin.svg";
  /** Local tab state for guest athletic: 'games' | 'winners' | 'topRanking'. */
  currentTab: string = 'games';
  isSubLeagueTypeWinner: boolean = true;

  title: string = 'AGM project';
  latitude: number = 24.774265;
  longitude: number = 46.738586;
  zoom: number = 8;
  address: string = '';
  geoCoder;
  groupArrangementData: any;
  LeagueType: any;
  subLeagueType: any;
  activePlayerId: any = '';
  public sportsTypeByStorage: any;
  // Tracks selected ranks across tied rows to prevent duplicates
  selectedTieRanks: Set<number> = new Set<number>();
  hasTieRows: boolean = false;
  /** Team players modal: do not open again until it is closed */
  teamPlayersModalOpen = false;
  teamPlayersModalInProgress = false;
  /** Athletic winners API response (guest athletic Winners tab). */
  individualAthleticMatchesResponse: any = null;
  /** Prevent duplicate getIndividualAthleticMatches calls per group in same view session. */
  private athleticWinnersMatchesCacheByGroupId: Map<string, any> = new Map<string, any>();
  private athleticWinnersMatchesInFlightByGroupId: Set<string> = new Set<string>();
  athleticStandingPlayers: any[] = [];
  athleticStandingPayload: any = null;

  constructor(
    private mapsAPILoader: MapsAPILoader,
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,
    private datePipe: DatePipe,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.isTieForm = this.fb.group({
      isTie: [''],
    });

    this.sportsTypeByStorage = this.storageService.getItem('type')
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.groupId = routeParams ? routeParams['groupId'] : '';
    this.gameStatus = routeParams ? routeParams['winners'] : '';
    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.storageService.getItem('playType');

  }
  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    const indexStr = localStorage.getItem('currentindex');
    this.index = indexStr != null ? JSON.parse(indexStr) : 0;
    const authStr = this.storageService.getItem('auth-user');
    if (authStr) {
      try {
        this.authuserData = JSON.parse(authStr);
        this.schoolId = this.authuserData?.schoolId ? this.authuserData.schoolId._id : '';
      } catch (_) { }
    }
    this.getgroupId = localStorage.getItem('groupId');
    this.loadLeagueDetailForWinnerTabs();

    // Initialize tab state based on route for athletic; keep legacy behaviour for others.
    if (this.isGuestAthleticSport() && this.isWinnersRoute()) {
      this.currentTab = 'winners';
    } else if (this.gameStatus == 'topRanking') {
      this.currentTab = 'topRanking';
    } else {
      this.currentTab = 'games';
    }

    if (this.currentTab === 'topRanking') {
      this.gettopRankings(this.getgroupId);
    } else {
      this.getscheduleDates(this.getgroupId);
      this.getResultTable(this.getgroupId);
      if (this.isGuestAthleticSport() && this.currentTab === 'winners') {
        this.fetchIndividualAthleticMatchesForWinnersTab();
      }
    }
    if (this.mapsAPILoader) {
      this.mapsAPILoader.load().then(() => {
        this.setCurrentLocation();
        this.geoCoder = new google.maps.Geocoder;
      });
    }
  }

  // When a tie-rank is selected for a row
  onTieRankChange(item: any, value: any) {
    const newRank = Number(value);
    if (Number.isNaN(newRank)) {
      return;
    }
    if (item && item.selectedRank) {
      this.selectedTieRanks.delete(Number(item.selectedRank));
    }
    item.selectedRank = newRank;
    this.selectedTieRanks.add(newRank);
  }

  // Only show options that are not already picked by other tied rows
  shouldShowOption(rank: number, currentItem?: any): boolean {
    if (currentItem && Number(currentItem.selectedRank) === rank) {
      return true;
    }
    return !this.selectedTieRanks.has(rank);
  }

  // Reset all tie selections
  resetTieSelections() {
    this.selectedTieRanks.clear();
    this.resultTableArray?.forEach((row: any) => {
      if (row?.isTie) {
        delete row.selectedRank;
      }
    });
  }

  // Check if all tied rows have a selected rank
  isTieSelectionComplete(): boolean {
    if (!Array.isArray(this.resultTableArray)) {
      return false;
    }
    const tiedRows = this.resultTableArray.filter((r: any) => r?.isTie);
    if (tiedRows.length === 0) {
      return false;
    }
    return tiedRows.every((r: any) => !!r?.selectedRank);
  }

  // Submit resolved tie selections to backend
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
    this.api.postData(this.api.apiUrl.resolveTie, payload).subscribe((resp: any) => {
      // Refresh table after resolve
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
    else { }
  }

  getAddress(latitude, longitude) {
    this.geoCoder.geocode({ 'location': { lat: latitude, lng: longitude } }, (results, status) => {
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
    // only for Volleyball General > Grouping stage to add/edit 3 results
    if (this.sportType == 'volleyball' && this.LeagueType == 'generalLeague' && (this.subLeagueType == 'groupingStage' || this.subLeagueType == 'general')) {
      this.api.loaderOn(true)
      let obj: any = {};
      obj.matchId = teamData._id;
      obj.resultType = resultType;
      this.api.getData(this.api.apiUrl.singleMatchVolleyBall, obj).subscribe((res: any) => {
        teamData = {};
        this.resultDetail = [];
        //res.data.isResultAdded = false
        teamData = res.data;
        this.resultDetail = teamData;
        this.api.showModal(template, 'dialog-centered modal-xl', true);
      })
    } else {
      this.api.loaderOn(true)
      let obj: any = {};
      obj.matchId = teamData._id;
      this.api.getData(this.api.apiUrl.getTeamMatchById, obj).subscribe((res: any) => {
        teamData = {};
        this.resultDetail = [];
        //res.data.isResultAdded = false
        teamData = res.data[0];
        this.resultDetail = teamData;
        this.api.showModal(template, 'dialog-centered modal-xl', true);
      })
    }
  }
  dateClick1(event) {
    this.currentEvent = event
    if (event) {
      const date = new Date(event);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;
      const foundItem = this.allDateOriinal.find(
        (item) => item.startDate == formattedDate
      );
      if (this.isGuestAthleticSport()) {
        this.matchTime = formattedDate;
        this.formattedDate = this.datePipe.transform(formattedDate, 'dd MMMM, yyyy');
        this.popupVisible = foundItem != undefined;
        this.getgamesList(this.groupId, formattedDate);
        return;
      }
      if (foundItem != undefined) {
        this.popupVisible = true;
        this.getgamesList(this.groupId, formattedDate);
      } else {
        this.popupVisible = false;
      }
    }
  }
  eventClick(event, type?: any) {

    if (type == 'hide') {
      this.allteamsData = [];
      this.upcomingMatches = [];
      this.ongoingMatches = [];
      this.completedMatches = [];
    } else {

      this.popupLeft =
        this.api.currentLanguage == 'en' ? event.pageX - 300 : event.pageX - 70;
      this.popupTop = event.pageY + 20;
    }
  }

  private applyGuestLeagueContext(obj: any): void {
    if (!obj) return;
    // Always read latest values from storage so calendar date-click
    // requests keep league context even after route/state transitions.
    const currentLeagueType = this.storageService.getItem('newleagugeType') || this.LeagueType;
    const currentSubLeagueType = this.storageService.getItem('playType') || this.subLeagueType;
    const leagueTypeRaw = String(currentLeagueType || '').trim().toLowerCase();
    const subTypeRaw = String(currentSubLeagueType || '').trim().toUpperCase();
    const sportRaw = String(this.sportType || '').trim().toLowerCase();

    const normalizedSubType =
      subTypeRaw === 'GENERAL' ? 'GROUPING_STAGE'
        : subTypeRaw === 'FINALKNOCKOUT' ? 'FINAL_KNOCKOUT'
          : subTypeRaw || 'GROUPING_STAGE';

    // Taekwondo guest knockout APIs expect KNOCKOUT sub league.
    if (sportRaw === 'taekwondo') {
      obj.leagueType =
        leagueTypeRaw === 'eliteleague' ? 'ELITE'
          : leagueTypeRaw === 'regionalleague' ? 'REGIONAL'
            : 'GENERAL';
      obj.subLeagueType = 'KNOCKOUT';
      return;
    }

    // Athletic guest flow maps to qualifiers sub-league types (GENERAL + ELITE).
    if (sportRaw === 'athletic' && leagueTypeRaw !== 'regionalleague') {
      obj.leagueType = leagueTypeRaw === 'eliteleague' ? 'ELITE' : 'GENERAL';
      obj.subLeagueType =
        normalizedSubType === 'FINAL_KNOCKOUT' || normalizedSubType === 'KNOCKOUT'
          ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
          : 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
      return;
    }

    if (leagueTypeRaw === 'regionalleague') {
      obj.leagueType = 'REGIONAL';
      // Regional guest flow is knockout-only.
      obj.subLeagueType = normalizedSubType === 'GROUPING_STAGE' ? 'KNOCKOUT' : normalizedSubType;
      return;
    }

    if (leagueTypeRaw === 'eliteleague') {
      obj.leagueType = 'ELITE';
      obj.subLeagueType = normalizedSubType;
      return;
    }

    // Default + generalLeague
    obj.leagueType = 'GENERAL';
    obj.subLeagueType = normalizedSubType;
  }

  private toQueryString(obj: any): string {
    const params = new URLSearchParams();
    Object.keys(obj || {}).forEach((key) => {
      const value = (obj as any)[key];
      if (value === undefined || value === null || value === '') return;
      params.append(key, String(value));
    });
    return params.toString();
  }

  /** Guest Athletic: forward `playerId` from last-applied activity filters (guest home). */
  private applyGuestAthleticPlayerIdFromActivityFilter(obj: any): void {
    if (!this.isGuestAthleticSport() || !obj) {
      return;
    }
    try {
      const raw = this.storageService.getItem('activityFilterObj');
      if (!raw) {
        delete obj.playerId;
        return;
      }
      const parsed = JSON.parse(raw);
      const playerId = parsed?.playerId;
      if (playerId != null && String(playerId).trim() !== '') {
        obj.playerId = String(playerId).trim();
      } else {
        delete obj.playerId;
      }
    } catch {
      delete obj.playerId;
    }
  }

  /** `sportName` for individual schedule: guest filter object, then standing payload (same idea as guest-home + leagueData). */
  private resolveAthleticSportNameForScheduleRequest(): string | null {
    try {
      const raw = this.storageService.getItem('activityFilterObj');
      if (raw) {
        const o = JSON.parse(raw);
        const sn = o?.sportName;
        if (sn != null && String(sn).trim() !== '') {
          return String(sn).trim();
        }
      }
    } catch {
      /* ignore */
    }
    const fromStanding = String(this.athleticStandingPayload?.sportName || '').trim();
    return fromStanding || null;
  }

  /** League context for `individual/v1/scheduleMatchesDates` (no school `groupId`). */
  private applyAthleticGuestIndividualScheduleRequest(req: any): void {
    this.applyGuestLeagueContext(req);
    delete req.groupId;
    delete req.matchTime;
    delete req.status;
    const sn = this.resolveAthleticSportNameForScheduleRequest();
    if (sn) {
      req.sportName = sn;
    }
  }

  /** Shared calendar UI from `scheduleDates` or `scheduleMatchesDates` rows. */
  private applyScheduleDatesCalendarResponse(rows: any[], dateArg?: any): void {
    if (!Array.isArray(rows) || rows.length === 0) {
      return;
    }
    this.allDateOriinal = rows;
    if (dateArg) {
      this.matchTime = dateArg;
      const dateObj = new Date(this.matchTime);
      this.matchTime = this.datePipe.transform(dateObj, 'yyyy-M-d');
    } else {
      const today = new Date();
      this.matchTime = this.datePipe.transform(today, 'yyyy-M-d');
    }
    if (!dateArg) {
      this.alldatesData = rows.map((item) => {
        const d = new Date(item.startDate);
        const formattedDate = d.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
        return { date: formattedDate, status: item.status };
      });
    }
    this.calendarOptions.events = rows.map((item: any) => {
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
            : item.status == 'upcoming' || item.status == 'upcomming'
              ? 'green'
              : 'blue',
      };
    });
  }

  getscheduleDates(groupId: any, date?: any) {
    if (this.isGuestAthleticSport()) {
      const athleticObj: any = { leagueId: this.leagueId };
      if (this.sportType) {
        athleticObj.sportType = this.sportType;
      }
      this.applyAthleticGuestIndividualScheduleRequest(athleticObj);
      this.api.loaderOn(true);
      this.api.getData(this.api.apiUrl.individualscheduleMatchesDates, athleticObj).subscribe({
        next: (res: any) => {
          if (res?.data && Array.isArray(res.data)) {
            this.applyScheduleDatesCalendarResponse(res.data, date);
          }
        },
        error: () => {
          this.allDateOriinal = [];
          this.calendarOptions.events = [];
        },
      });
      setTimeout(() => {
        this.getgamesList(groupId);
      }, 2000);
      return;
    }

    let obj = {};
    obj['groupId'] = groupId ? groupId : this.groupId;
    obj['leagueId'] = this.leagueId;
    if (this.sportType) {
      obj['sportType'] = this.sportType;
    }
    this.applyGuestLeagueContext(obj);
    this.api.loaderOn(true);
    const scheduleDatesUrl = `${this.api.apiUrl.scheduleDates}?${this.toQueryString(obj)}`;
    this.api
      .getData(scheduleDatesUrl, {})
      .subscribe((res: any) => {
        if (res.data) {
          this.applyScheduleDatesCalendarResponse(res.data, date);
        }
      });
    setTimeout(() => {
      this.getgamesList(groupId);
    }, 2000);
  }
  // on select group
  getgamesList(id?: any, date?: any) {
    if (this.isGuestAthleticSport()) {
      const req: any = { leagueId: this.leagueId };
      this.applyGuestLeagueContext(req);
      this.applyGuestAthleticPlayerIdFromActivityFilter(req);
      delete req.groupId;
      delete req.status;

      const gid = this.resolveGuestAthleticGroupIdForRowFilter(id);
      if (!this.leagueId || !gid) {
        this.allData = [];
        this.applyTeamMatchesResponse([]);
        this.api.loaderOn(false);
        return;
      }

      this.api.loaderOn(true);
      this.api.getData(this.api.apiUrl.individualGetMatchesByLeagueId, req).subscribe({
        next: (res: any) => {
          const buckets = Array.isArray(res?.data) ? res.data : [];
          const rows: any[] = buckets.reduce((acc: any[], bucket: any) => {
            if (Array.isArray(bucket?.data)) {
              acc.push(...bucket.data);
            }
            return acc;
          }, []);
          const filtered = rows.filter(
            (row: any) => String(row?.groupId || row?._id || '').trim() === gid
          );
          const filterDay = this.getGuestAthleticCalendarFilterDay(date);
          const pool = filtered.filter((row: any) =>
            this.athleticGuestRowMatchesCalendarDate(row, filterDay)
          );
          const fromCalendarPicker = date != null && String(date).trim() !== '';
          if (fromCalendarPicker) {
            const merged = this.mergeAthleticGuestRowsByRaceKey(pool);
            const bucket: Record<string, any[]> = {
              Pending: [],
              Upcoming: [],
              Ongoing: [],
              Completed: [],
            };
            merged.forEach((row: any) => {
              const players = this.resolveAthleticMatchPlayersForGuestGroup(row);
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
                name: p?.playerDetail?.fullName || p?.playerDetail?.arabicFullName || '--',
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
            this.allteamsData = pool;
            this.applyTeamMatchesResponse(pool);
          } else {
            this.allData = pool;
            this.formattedDate = this.datePipe.transform(filterDay, 'dd MMMM, yyyy');
            this.applyTeamMatchesResponse(pool);
          }
          this.api.loaderOn(false);
        },
        error: () => {
          this.allData = [];
          this.allteamsData = [];
          this.calendarPopup = { matches: [] };
          this.applyTeamMatchesResponse([]);
          this.api.loaderOn(false);
        },
      });
      return;
    }

    let obj = {};
    if (!date) {
      if (id) {
        obj['groupId'] = id ? id : this.groupId;
      } else {
        obj['groupId'] = localStorage.getItem('groupId') ? localStorage.getItem('groupId') : this.groupId;
      }
      if (this.gameStatus) {
        obj['status'] = 'Completed';
      }
      obj['matchTime'] = this.matchTime;
      obj['leagueId'] = this.leagueId;
      if (this.sportType) {
        obj['sportType'] = this.sportType;
      }
      this.applyGuestLeagueContext(obj);
      const teamMatchesUrl = `${this.api.apiUrl.teamMatchesOfGroup}?${this.toQueryString(obj)}`;
      this.api
        .getData(teamMatchesUrl, {})
        .subscribe((res: any) => {
          this.allData = res.data;
          this.formattedDate = this.datePipe.transform(
            this.matchTime,
            'dd MMMM, yyyy'
          );
          this.applyTeamMatchesResponse(res?.data);
        });
    } else if (date) {
      if (id) {
        obj['groupId'] = id ? id : this.groupId;
      } else {
        obj['groupId'] = localStorage.getItem('groupId') ? localStorage.getItem('groupId') : this.groupId;
      }
      obj['matchTime'] = date;
      obj['leagueId'] = this.leagueId;
      if (this.sportType) {
        obj['sportType'] = this.sportType;
      }
      this.applyGuestLeagueContext(obj);
      const teamMatchesUrl = `${this.api.apiUrl.teamMatchesOfGroup}?${this.toQueryString(obj)}`;
      this.api
        .getData(teamMatchesUrl, {})
        .subscribe((res: any) => {
          this.calendarPopup = res.data;
          this.applyTeamMatchesResponse(res?.data);
        });
    }
  }

  formatDate(timestamp: number): string | null {
    const ms = parseMatchStartToMillis(timestamp);
    if (ms === null) {
      return null;
    }
    return this.datePipe.transform(new Date(ms), 'EEEE, MMM dd, yyyy | h:mm a');
  }
  private normalizeMatchCardRow(ele: any): any {
    return {
      ...ele,
      formattedStartTime: this.formatDate(ele?.startTime || ele?.startDateTimeMilli),
    };
  }

  /** Individual `getMatchesByLeagueId` runner rows reuse `_id` as groupId — one card per race slot. */
  private buildGuestAthleticRaceGroupKey(row: any): string | null {
    const t = Number(row?.startTime ?? row?.matchDetail?.startTime ?? 0);
    const track = String(row?.trackCategory ?? '').trim();
    if (!Number.isFinite(t) || t <= 0) {
      return null;
    }
    return `race:${t}:${track}`;
  }

  /** Flat runner row from individual athletic API (not a school `teamMatches` document). */
  private isGuestAthleticFlatIndividualRow(row: any): boolean {
    if (!this.isGuestAthleticSport() || !row || typeof row !== 'object') {
      return false;
    }
    if (row?.matchDetail && typeof row.matchDetail === 'object') {
      return false;
    }
    return !!(
      row?.playerId ||
      row?.playerDataId ||
      String(row?.playerfullName || '').trim() ||
      String(row?.playerarabicFullName || '').trim()
    );
  }

  private normalizeAthleticGroupMatchCards(rows: any[]): any[] {
    const source = Array.isArray(rows) ? rows : [];
    const grouped = new Map<string, any>();

    source.forEach((row: any, index: number) => {
      const raceKey = this.buildGuestAthleticRaceGroupKey(row);
      const flatIndividual = this.isGuestAthleticFlatIndividualRow(row);
      const matchId = String(row?._id || row?.matchId || '').trim();
      const fallbackKey = `${row?.startTime || row?.startDateTimeMilli || 0}_${row?.fieldInfo?._id || ''}_${index}`;
      const key = flatIndividual && raceKey ? raceKey : matchId || fallbackKey;
      const cardId = flatIndividual && raceKey ? raceKey : matchId || key;

      if (!grouped.has(key)) {
        const base = this.normalizeMatchCardRow(row);
        grouped.set(key, {
          ...base,
          _id: cardId,
          cityInfo: base?.cityInfo || {
            en: row?.city || row?.cityInfo?.en || '',
            ar: row?.city_ar || row?.cityInfo?.ar || '',
          },
          players: [],
          __playerIds: new Set<string>(),
        });
      }

      const current = grouped.get(key);
      const nestedPlayers = Array.isArray(row?.players) ? row.players : [];
      if (nestedPlayers.length > 0) {
        nestedPlayers.forEach((p: any) => {
          const nestedId = String(p?.playerId || p?._id || '').trim();
          const nestedNameEn = p?.playerDetail?.fullName || p?.fullName || '';
          const nestedNameAr = p?.playerDetail?.arabicFullName || p?.arabicFullName || '';
          const nestedKey = nestedId || `${nestedNameEn}__${nestedNameAr}`.trim();
          if (!nestedKey || current.__playerIds.has(nestedKey)) return;
          current.players.push({
            ...p,
            playerId: nestedId || null,
            fullName: nestedNameEn || null,
            arabicFullName: nestedNameAr || null,
            schoolDetail: p?.schoolDetail || {
              en: '',
              ar: '',
            },
          });
          current.__playerIds.add(nestedKey);
        });
      } else {
        const playerId = String(row?.playerId || row?.playerDataId || '').trim();
        const playerNameEn = row?.playerfullName || row?.fullName || '';
        const playerNameAr = row?.playerarabicFullName || row?.arabicFullName || '';
        const dedupeKey = playerId || `${playerNameEn}__${playerNameAr}`.trim();

        if (dedupeKey && !current.__playerIds.has(dedupeKey)) {
          current.players.push({
            playerId: playerId || null,
            fullName: playerNameEn || null,
            arabicFullName: playerNameAr || null,
            schoolDetail: {
              en: row?.playerSchool || row?.schoolName || row?.schoolNameEn || '',
              ar: row?.playerSchool || row?.schoolNameArabic || row?.schoolNameAr || '',
            },
          });
          current.__playerIds.add(dedupeKey);
        }
      }
    });

    return Array.from(grouped.values()).map((item: any) => {
      delete item.__playerIds;
      return item;
    });
  }

  private applyTeamMatchesResponse(data: any): void {
    if (Array.isArray(data)) {
      const normalizedRows = data.map((ele: any) => this.normalizeMatchCardRow(ele));
      const rows = this.isGuestAthleticSport()
        ? this.normalizeAthleticGroupMatchCards(normalizedRows)
        : normalizedRows;
      this.ongoingMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'ongoing');
      this.upcomingMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'upcoming');
      this.completedMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'completed');
    } else {
      const buckets = data?.matches || [];
      const upcomingRows = (buckets.find((teamMatch: any) => teamMatch?._id === 'Upcoming')?.teamMatches || []).map(
        (ele: any) => this.normalizeMatchCardRow(ele),
      );
      const ongoingRows = (buckets.find((teamMatch: any) => teamMatch?._id === 'Ongoing')?.teamMatches || []).map(
        (ele: any) => this.normalizeMatchCardRow(ele),
      );
      const completedRows = (buckets.find((teamMatch: any) => teamMatch?._id === 'Completed')?.teamMatches || []).map(
        (ele: any) => this.normalizeMatchCardRow(ele),
      );
      this.upcomingMatches = this.isGuestAthleticSport()
        ? this.normalizeAthleticGroupMatchCards(upcomingRows)
        : upcomingRows;
      this.ongoingMatches = this.isGuestAthleticSport()
        ? this.normalizeAthleticGroupMatchCards(ongoingRows)
        : ongoingRows;
      this.completedMatches = this.isGuestAthleticSport()
        ? this.normalizeAthleticGroupMatchCards(completedRows)
        : completedRows;
    }

    this.athleticOngoingPage = 1;
    this.athleticUpcomingPage = 1;
    this.athleticCompletedPage = 1;

    this.ongoingMatches?.forEach((obj: any, index: number) => this.getRolAttendence('onGoing', obj?._id, index));
    this.upcomingMatches?.forEach((obj: any, index: number) => this.getRolAttendence('upComing', obj?._id, index));
    this.completedMatches?.forEach((obj: any, index: number) => this.getRolAttendence('completed', obj?._id, index));
  }

  /** Individual `getMatchesByLeagueId` flat row → school-style `players[]` entry for templates. */
  private resolveAthleticMatchPlayersForGuestGroup(row: any): any[] {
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

  /** Guest athletic: avoid school `teamMatchesOfGroup` — merge individual rows that share startTime. */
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
        const players = bucket.flatMap((r: any) => this.resolveAthleticMatchPlayersForGuestGroup(r));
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

  /** Filter athletic rows to the calendar day: explicit click arg, else `matchTime`, else today. */
  private getGuestAthleticCalendarFilterDay(explicit?: any): string {
    const ex = explicit != null && String(explicit).trim() !== '' ? String(explicit).trim() : '';
    if (ex) {
      return this.normalizeGuestAthleticCalendarYmd(ex) || ex;
    }
    const mt = this.matchTime != null && String(this.matchTime).trim() !== '' ? String(this.matchTime).trim() : '';
    if (mt) {
      return this.normalizeGuestAthleticCalendarYmd(mt) || mt;
    }
    const today = this.datePipe.transform(new Date(), 'yyyy-M-d') || '';
    return this.normalizeGuestAthleticCalendarYmd(today) || today;
  }

  private athleticGuestRowCalendarYmd(row: any): string | null {
    const ms = parseMatchStartToMillis(row?.startTime ?? row?.matchDetail?.startTime);
    if (ms === null) {
      return null;
    }
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) {
      return null;
    }
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private athleticGuestRowMatchesCalendarDate(row: any, ymd: string): boolean {
    const rowDay = this.athleticGuestRowCalendarYmd(row);
    const needle = this.normalizeGuestAthleticCalendarYmd(ymd);
    return rowDay != null && needle != null && rowDay === needle;
  }

  private resolveGuestAthleticGroupIdForRowFilter(idFromCaller?: any): string | null {
    const raw =
      (idFromCaller != null && String(idFromCaller).trim() !== '' ? String(idFromCaller).trim() : null) ||
      this.getGroupIdForIndividualAthleticApi();
    if (raw == null || raw === '') {
      return null;
    }
    return raw.startsWith('athletic_group_') ? raw.replace(/^athletic_group_/, '') : raw;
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
  setActive(index: number) {
    this.activeIndex = index;
  }
  getTeamDetail(id, template) {
    let obj: any = {};
    obj.id = id;
    // let newleagugeType = this.storageService.getItem('newleagugeType');
    // if(newleagugeType === 'generalLeague'){
    //   obj['leagueStage'] = 'GENERAL'
    // }else if(newleagugeType === 'regionalLeague'){
    //   obj['leagueStage'] = 'REGIONAL'
    // }else if(newleagugeType === 'eliteLeague'){
    //   obj['leagueStage'] = 'ELITE'
    // }

    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueStage = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueStage = 'GENERAL',
          obj.subLeagueType = 'GROUPING_STAGE'
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueStage = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueStage = 'GENERAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueStage = 'REGIONAL',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueStage = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueStage = 'ELITE',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }
    }
    this.api.getData(this.api.apiUrl.teamDetail, obj).subscribe({
      next: (res: any) => {
        this.teamPlayersModalInProgress = false;
        if (res.status === 200) {
          this.myTeam = res.data;
          this.teamPlayersModalOpen = true;
          this.api.showModal(template, 'dialog-centered modal-xl', true);
          jQuery('.modal.fade').addClass(
            'open-contractZoom locationfield viewDetailprofile'
          );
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
    this.groupId = this.storageService.getItem('groupId');
    this.getscheduleDates(this.groupId);
    this.getResultTable(this.groupId);
    if (this.isGuestAthleticSport() && this.currentTab === 'winners') {
      this.fetchIndividualAthleticMatchesForWinnersTab();
    }
    this.index = obj.idx;
  }
  isGuestAthleticSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'athletic';
  }

  isGuestTaekwondoSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'taekwondo';
  }

  isWinnersRoute(): boolean {
    return String(this.gameStatus || '').toLowerCase() === 'winners';
  }

  private loadLeagueDetailForWinnerTabs(): void {
    const obj: any = {
      leagueId: this.leagueId,
      sportType: this.sportType,
    };
    this.applyGuestLeagueContext(obj);
    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe({
      next: (res: any) => {
        const detail = Array.isArray(res?.data) ? (res.data[0] || null) : res?.data;
        this.isSubLeagueTypeWinner =
          typeof detail?.isSubLeagueTypeWinner === 'boolean' ? detail.isSubLeagueTypeWinner : true;
        if (!this.isSubLeagueTypeWinner && this.currentTab === 'winners') {
          this.currentTab = 'games';
        }
      },
      error: () => {
        this.isSubLeagueTypeWinner = true;
      },
    });
  }

  detailsTab(tab: any) {
    // Athletic guest: internal tab switching, same UX as individual athletic.
    if (this.isGuestAthleticSport()) {
      if (tab === 'winners' && !this.isSubLeagueTypeWinner) {
        return;
      }
      this.currentTab = tab;
      if (tab === 'winners') {
        if (!this.isWinnersRoute()) {
          this.router.navigate(['/guestUser/groupDetail', this.leagueId, this.groupId, 'winners']);
        }
        this.fetchIndividualAthleticMatchesForWinnersTab();
      }
      if (tab === 'games') {
        this.getscheduleDates(this.groupId);
        this.getResultTable(this.groupId);
      }
      return;
    }
    // Non-athletic: keep legacy behaviour.
    if (tab == 'topRanking') {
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

  /** Called from Winners tab (guest athletic). */
  fetchIndividualAthleticMatchesForWinnersTab(): void {
    if (!this.isGuestAthleticSport()) {
      return;
    }
    const groupId = this.getGroupIdForIndividualAthleticApi();
    if (!groupId) {
      this.individualAthleticMatchesResponse = null;
      return;
    }
    const cached = this.athleticWinnersMatchesCacheByGroupId.get(groupId);
    if (cached) {
      this.individualAthleticMatchesResponse = cached;
      this.athleticWinnersPage = 1;
      return;
    }
    if (this.athleticWinnersMatchesInFlightByGroupId.has(groupId)) {
      return;
    }
    this.athleticWinnersMatchesInFlightByGroupId.add(groupId);
    const params: Record<string, string> = {
      sportType: 'athletic',
      groupId,
      isWinnerPage: 'true',
    };
    this.api.getData(this.api.apiUrl.individualGetIndividualAthleticMatches, params).subscribe({
      next: (res: any) => {
        const normalized = res?.data ?? res;
        this.athleticWinnersMatchesCacheByGroupId.set(groupId, normalized);
        this.individualAthleticMatchesResponse = normalized;
        this.athleticWinnersPage = 1;
        this.athleticWinnersMatchesInFlightByGroupId.delete(groupId);
      },
      error: () => {
        this.individualAthleticMatchesResponse = null;
        this.athleticWinnersPage = 1;
        this.athleticWinnersMatchesInFlightByGroupId.delete(groupId);
      },
    });
  }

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
    const s = Number(match?.startTime);
    const e = Number(match?.endTime);
    if (!Number.isFinite(s)) {
      return '--';
    }
    const datePart = this.datePipe.transform(new Date(s), 'EEE, MMM d y') || '';
    const startClock = this.datePipe.transform(new Date(s), 'h:mm a') || '';
    if (!Number.isFinite(e)) {
      return `${datePart} | ${startClock}`;
    }
    const endClock = this.datePipe.transform(new Date(e), 'h:mm a') || '';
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
    const rank = Number(player?.rank);
    return player?.iswin === true || player?.isWin === true || rank === 1;
  }

  getAthleticWinnerResultStatusDisplay(match: any): string {
    const v = match?.resultStatus;
    return v != null && String(v).trim() !== '' ? String(v) : '--';
  }

  getAthleticGroupParticipantName(row: any): string {
    if (!row) return '--';
    return this.api.fixTeamName(
      row?.fullName ||
      row?.arabicFullName ||
      row?.playerDetail?.fullName ||
      row?.playerDetail?.arabicFullName ||
      row?.teamId?.name ||
      row?.name ||
      '--'
    );
  }

  getAthleticGroupParticipantSchool(row: any): string {
    const school =
      row?.schoolName ||
      row?.schoolInfo ||
      row?.schoolId ||
      row?.playerDetail?.schoolId ||
      row?.teamId?.userId?.schoolId;
    if (!school) return '';
    if (typeof school === 'string') {
      // If only ObjectId is available from standingTable API, hide instead of showing raw id.
      return /^[a-f0-9]{24}$/i.test(school.trim()) ? '' : school;
    }
    return this.api.currentLanguage === 'en'
      ? (school?.en || school?.ar || '')
      : (school?.ar || school?.en || '');
  }

  getAthleticGroupParticipantCoach(row: any): string {
    const coach =
      row?.coachName ||
      row?.coachInfo ||
      row?.coachId ||
      row?.playerDetail?.coachInfo ||
      row?.teamId?.coachInfo ||
      row?.teamId?.coachId;
    if (!coach) return '';
    if (typeof coach === 'string') return coach;
    return (
      coach?.fullName ||
      coach?.arabicFullName ||
      coach?.name ||
      coach?.en ||
      coach?.ar ||
      ''
    );
  }

  getGuestAthleticGroupList(): any[] {
    if (Array.isArray(this.allData?.groupTeams) && this.allData.groupTeams.length > 0) {
      return this.allData.groupTeams;
    }
    return Array.isArray(this.athleticStandingPlayers) ? this.athleticStandingPlayers : [];
  }

  getAthleticStandingPlayerName(row: any): string {
    if (!row) return '--';
    return this.api.fixTeamName(
      this.api.currentLanguage === 'ar'
        ? (row?.arabicFullName || row?.fullName || row?.name || '--')
        : (row?.fullName || row?.arabicFullName || row?.name || '--')
    );
  }

  private isGuestAthleticRunningStandingSport(): boolean {
    const sportName = String(this.athleticStandingPayload?.sportName || '').trim().toLowerCase();
    if (sportName) {
      return sportName === 'running';
    }
    const rows = Array.isArray(this.resultTableArray) ? this.resultTableArray : [];
    return rows.some((row: any) => row?.running_time != null || row?.runningTime != null);
  }

  private formatGuestAthleticMillisecondsToMobileTime(msValue: any): string {
    const ms = Number(msValue);
    if (!Number.isFinite(ms) || ms < 0) return '--';
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const millis = Math.floor(ms % 1000);
    const mm = `${minutes}`;
    const ss = `${seconds}`.padStart(2, '0');
    const mss = `${millis}`.padStart(3, '0');
    return `${mm}m / ${ss}s / ${mss}ms`;
  }

  private formatGuestAthleticMetersToMetersCentimeters(value: any): string {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return '--';
    const totalCentimeters = n >= 100 ? Math.round(n) : Math.round(n * 100);
    const meters = Math.floor(totalCentimeters / 100);
    const centimeters = Math.abs(totalCentimeters % 100);
    return `${meters}m / ${String(centimeters).padStart(2, '0')}cm`;
  }

  getAthleticStandingScoreTime(row: any): string {
    if (!row) return '--';
    if (this.isGuestAthleticRunningStandingSport()) {
      const rawTime = row?.running_time ?? row?.runningTime ?? row?.score ?? row?.time;
      return this.formatGuestAthleticMillisecondsToMobileTime(rawTime);
    }
    const rawMeters = row?.distance ?? row?.meters ?? row?.score ?? row?.result;
    return this.formatGuestAthleticMetersToMetersCentimeters(rawMeters);
  }

  getAthleticMatchPlayers(match: any): any[] {
    return Array.isArray(match?.players) ? match.players : [];
  }

  getAthleticMatchPlayerName(player: any): string {
    if (!player) return '--';
    const directEn = player?.fullName || player?.name;
    const directAr = player?.arabicFullName;
    const nestedEn = player?.playerDetail?.fullName;
    const nestedAr = player?.playerDetail?.arabicFullName;
    if (this.api.currentLanguage === 'ar') {
      return nestedAr || directAr || nestedEn || directEn || '--';
    }
    return nestedEn || directEn || nestedAr || directAr || '--';
  }

  getAthleticMatchPlayerSchool(player: any): string {
    if (!player) return '';
    const school = player?.schoolDetail || player?.schoolInfo || player?.playerDetail?.schoolId;
    if (!school) return '';
    if (typeof school === 'string') return school;
    return this.api.currentLanguage === 'ar'
      ? (school?.ar || school?.en || '')
      : (school?.en || school?.ar || '');
  }

  getAthleticMatchLocationPill(match: any): string {
    const city =
      this.api.currentLanguage === 'ar'
        ? match?.cityInfo?.ar || match?.cityInfo?.en || '--'
        : match?.cityInfo?.en || match?.cityInfo?.ar || '--';
    const rawDate = Number(match?.startTime || match?.startDateTimeMilli || 0);
    const formatted = rawDate > 0 ? this.datePipe.transform(new Date(rawDate), 'EEEE, MMMM d, y | h:mm a') : '--';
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
    return `0:${String(roundedToOneDecimal)} Mins`;
  }

  getAthleticMediaRoleIcon(): string {
    const key = (this.sportType || '').toLowerCase();
    if (key === 'volleyball') return 'assets/images/selavolleyball.svg';
    if (key === 'basketball') return 'assets/images/selabasketball.svg';
    if (key === 'handball') return 'assets/images/selahandball.svg';
    return 'assets/images/selafootball.svg';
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

  isGuestGroupTeamWinnerRow(data: any): boolean {
    const winnerId = this.allData?.winnerTeamInfo?.winnerTeam?.[0]?._id;
    const teamId = data?.teamId?._id || data?._id || data?.playerId;
    return !!winnerId && !!teamId && String(winnerId) === String(teamId);
  }

  isGuestGroupTeamMyTeam(data: any): boolean {
    return !!data?.teamId?.isMyTeam && !this.isGuestGroupTeamWinnerRow(data);
  }

  gettopRankings(id) {
    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.topRanking + '/' + id, {})
      .subscribe((res: any) => {
        this.alltoprankingData = res.data;
      });
  }
  onCloseDateInfo(event: any) {
    this.popupVisible = false;
  }

  showHideTopRankPlayerInfo(data: any, index: any, playerId?: any) {
    // data.forEach((ele, i) => {
    //   if (ele.playerDetails._id != playerId) {
    //     ele.showMatchDetails = false;
    //   }
    // });
    // 🔁 Same player clicked → toggle close
    if (this.activePlayerId === playerId) {
      this.closeAllPopups();
      this.activePlayerId = null;
      return;
    }

    // Close ALL existing popups (both lists)
    this.closeAllPopups();

    // ✅ Open clicked popup
    data[index].showMatchDetails = true;
    this.activePlayerId = playerId;

    localStorage.setItem('topplayerName', data[index].playerDetails.isReplacedFrom == false ? (this.api.currentLanguage == 'en' ? data[index].playerDetails.fullName : data[index].playerDetails.arabicFullName) : (this.api.currentLanguage == 'en' ? data[index].playerDetails.replacePlayerInfo[0]?.newPlayerDetails?.fullName : data[index].playerDetails.replacePlayerInfo[0]?.newPlayerDetails?.arabicFullName));
    localStorage.setItem(
      'topplayerprofileImage',
      data[index].playerDetails.isReplacedFrom == false ? (data[index].playerDetails.profileImage.thumbnail) : (data[index].playerDetails.replacePlayerInfo[0]?.newPlayerDetails?.profileImage.thumbnail)
    );
    localStorage.setItem(
      'topplayerGender',
      data[index].playerDetails.isReplacedFrom == false ? (data[index].playerDetails.teamId.userId.gender) : (data[index].playerDetails.replacePlayerInfo[0]?.newPlayerDetails?.gender)
    );

    /* localStorage.setItem('topplayerName', data[index].playerDetails.fullName);
     localStorage.setItem(
       'topplayerprofileImage',
       data[index].playerDetails.profileImage.thumbnail
     );
     localStorage.setItem(
       'topplayerGender',
       data[index].playerDetails.teamId.userId.gender
     );*/
    // data[index].showMatchDetails = data[index].showMatchDetails ? false : true;
  }

  closeAllPopups() {
    this.alltoprankingData?.mostGoalMaker?.forEach(p => p.showMatchDetails = false);
    this.alltoprankingData?.goalMakers?.forEach(p => p.showMatchDetails = false);
    this.alltoprankingData?.manOfMatch?.forEach(p => p.showMatchDetails = false);
    this.alltoprankingData?.mostGoalMaker?.forEach(p => p.showMatchDetails = false);
    this.alltoprankingData?.redCards?.forEach(p => p.showMatchDetails = false);
    this.alltoprankingData?.yellowCards?.forEach(p => p.showMatchDetails = false);
    this.alltoprankingData?.topPlayers?.forEach(p => p.showMatchDetails = false);
  }

  getResultTable(groupId) {
    this.popupVisible = false;
    if (String(this.sportType || '').toLowerCase() === 'athletic') {
      const obj: any = {
        groupId: String(groupId || this.groupId || ''),
      };
      this.api.getData(this.api.apiUrl.individualGetStandingTable, obj).subscribe((resp: any) => {
        const payload = resp?.data ?? resp;
        this.athleticStandingPayload = payload;
        this.athleticStandingPlayers = Array.isArray(payload?.players) ? payload.players : [];
        const rows = Array.isArray(payload?.standingTable) ? payload.standingTable : [];
        this.resultTableArray = rows.map((row: any) => ({
          ...row,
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
        this.hasTieRows = false;
      }, () => {
        this.athleticStandingPayload = null;
        this.athleticStandingPlayers = [];
        this.resultTableArray = [];
        this.hasTieRows = false;
      });
      return;
    }
    let obj: any = {};
    //obj.groupId = groupId ? groupId : this.groupId;
    this.api
      .getData(this.api.apiUrl.groupTeamMatch + '/' + this.groupId, obj)
      .subscribe((resp) => {
        this.resultTableArray = resp.data;
        this.hasTieRows = Array.isArray(this.resultTableArray)
          ? this.resultTableArray.some((r: any) => r?.isTie)
          : false;
      });
  }
  getResultTableOLD_API(groupId) {
    this.popupVisible = false;
    let obj: any = {};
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
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }
    }

    obj.groupId = groupId ? groupId : this.groupId;
    this.api
      .getData(this.api.apiUrl.topTeamsOfLeagues, obj)
      .subscribe((resp) => {
        this.resultTableArray = resp.data;
      });
  }
  // on date click event
  dateClick2(event) {
    this.currentEvent = event
    this.matchTime = this.datePipe.transform(event.start, 'yyyy-M-d');
    this.formattedDate = this.datePipe.transform(
      this.matchTime,
      'dd MMMM, yyyy'
    );
    if (this.isGuestAthleticSport()) {
      this.getgamesList(this.groupId, this.matchTime);
      return;
    }
    let obj = {};
    obj['matchTime'] = this.datePipe.transform(event.start, 'yyyy-M-d');
    obj['groupId'] = localStorage.getItem('groupId') ? localStorage.getItem('groupId') : this.groupId;
    obj['leagueId'] = this.leagueId;
    if (this.sportType) {
      obj['sportType'] = this.sportType;
    }
    this.applyGuestLeagueContext(obj);
    this.api.loaderOn(true);

    const teamMatchesUrl = `${this.api.apiUrl.teamMatchesOfGroup}?${this.toQueryString(obj)}`;
    this.api
      .getData(teamMatchesUrl, {})
      .subscribe((res: any) => {
        this.allteamsData = res.data;
        this.applyTeamMatchesResponse(res?.data);
      });
  }

  openSportsTypeModel(attendancePopup, teamMatchId: any, fieldInfo: any, gameStatus: any) {
    this.fieldInfo = fieldInfo;
    this.fieldInfo.gameStatus = gameStatus;
    this.teamMatchesId = teamMatchId
    this.api.showModal(attendancePopup, 'dialog-centered', true);
  }

  getRolAttendence(type: any, teamMatchesId: any, index: any) {
    if (this.isGuestView || !this.authuserData) return;
    let setElegibility: any = {};
    let isEligible: any = false;
    this.api.getData(this.api.apiUrl.userRoleAttendence, { teamMatchesId: teamMatchesId }).subscribe((resp) => {
      isEligible = true;
      setElegibility = resp.data;
      if (this.authuserData.role == 'worker' || this.authuserData.role == 'keeper') {
        let obj: any = {};
        this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
          if (res.status === 200) {
            isEligible = true;
            setElegibility.attendanceEligibilityForMatches = res.data.isMain == true ? true : false;
          }
        });
      }
    })

    setTimeout(() => {
      if (isEligible === true && setElegibility) {
        if (type == "onGoing") {
          this.ongoingMatches[index].userRoleAttendence = setElegibility
          this.ongoingMatches = [...this.ongoingMatches]
        }
        if (type == 'upComing') {
          this.upcomingMatches[index].userRoleAttendence = setElegibility
          this.upcomingMatches = [...this.upcomingMatches]
        }
        if (type == 'completed') {
          this.completedMatches[index].userRoleAttendence = setElegibility
          this.completedMatches = [...this.completedMatches]
        }
      }
    }, 2000);
  }
  onSuccess(event) {
    this.dateClick2(this.currentEvent)

  }

  openViewMapLocation(template: any, data?: any) {
    if (data) {
      this.groupArrangementData = data;
    } else if (!data) {
      this.groupArrangementData = '';
    }
    this.api.showModal(template, 'xl playerteam_pop dialog-centered', true);
  }

  /**
   * Get team name direction based on whether team name contains Arabic characters
   * If team name contains Arabic characters (like Arabic school names), use RTL
   * Otherwise, use LTR
   */
  getTeamNameDirection(teamName: string | null | undefined, schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamName) {
      // Fallback: check if school has Arabic name
      const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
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
   * Get school name direction
   */
  getSchoolNameDirection(schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!schoolInfo) return 'auto';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return 'auto';

    const trimmedName = schoolName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if first character is Arabic
    const firstChar = trimmedName.charAt(0);
    const isArabicChar = /[\u0600-\u06FF]/.test(firstChar);

    return isArabicChar ? 'rtl' : 'ltr';
  }

  /**
   * Get unique key for school name expansion
   */
  getSchoolExpansionKey(matchIndex: number, teamPosition: 'a' | 'b'): string {
    return `school_${matchIndex}_${teamPosition}`;
  }

  /**
   * Check if school name is expanded
   */
  isSchoolNameExpanded(matchIndex: number, teamPosition: 'a' | 'b'): boolean {
    const key = this.getSchoolExpansionKey(matchIndex, teamPosition);
    return this.expandedSchoolNames.has(key);
  }

  /**
   * Toggle school name expansion
   */
  toggleSchoolNameExpansion(matchIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const key = this.getSchoolExpansionKey(matchIndex, teamPosition);
    if (this.expandedSchoolNames.has(key)) {
      this.expandedSchoolNames.delete(key);
    } else {
      this.expandedSchoolNames.add(key);
    }
    this.cdr.detectChanges();
  }

  /**
   * Get school name display with truncation and expandable ellipsis
   */
  getSchoolNameDisplay(matchIndex: number, teamPosition: 'a' | 'b', schoolInfo: any, maxLength: number = 20): string {
    if (!schoolInfo) return '--';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return '--';

    const fullName = schoolName.trim();
    const isExpanded = this.isSchoolNameExpanded(matchIndex, teamPosition);

    if (isExpanded || fullName.length <= maxLength) {
      return fullName;
    }

    const truncated = fullName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(255,255,255,0.7); cursor: pointer; text-decoration: underline;">...</span>';
  }

  /**
   * Get full school name for tooltip
   */
  getFullSchoolName(schoolInfo: any): string {
    if (!schoolInfo) return '--';
    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    return schoolName || '--';
  }

  private getLocalizedInfoName(value: any): string {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return this.api.currentLanguage === 'en'
      ? (value?.en || value?.name || '')
      : (value?.ar || value?.name || '');
  }

  getMatchEducationAdminName(match: any, side: 'a' | 'b'): string {
    if (!match) return '';
    const participantInfo = side === 'a' ? match?.teamId_a_Info : match?.teamId_b_Info;
    const teamInfo = participantInfo || (side === 'a' ? match?.teamId_a : match?.teamId_b);
    const schoolInfo = side === 'a'
      ? (match?.teamId_a_SchoolInfo || match?.teamId_a?.schoolId)
      : (match?.teamId_b_SchoolInfo || match?.teamId_b?.schoolId);

    const candidates = [
      participantInfo?.eduAdminDetail,
      participantInfo?.eduAdminInfo,
      participantInfo?.educationAdminDetail,
      participantInfo?.educationAdminId,
      participantInfo?.userId?.educationAdminId,
      teamInfo?.eduAdminDetail,
      teamInfo?.eduAdminInfo,
      teamInfo?.educationAdminDetail,
      teamInfo?.educationAdminId,
      teamInfo?.userId?.educationAdminId,
      schoolInfo?.eduAdminDetail,
      schoolInfo?.eduAdminInfo,
      schoolInfo?.educationAdminDetail,
      schoolInfo?.educationAdminId,
      match?.eduAdminDetail,
      match?.eduAdminInfo,
      match?.educationAdminDetail,
      match?.educationAdminId,
    ];

    for (const candidate of candidates) {
      const localized = this.getLocalizedInfoName(candidate);
      if (localized) return localized;
    }
    return '';
  }

  isGuestEliteLeagueContext(match?: any): boolean {
    const matchLeagueType = String(match?.leagueType || '').trim().toUpperCase();
    if (matchLeagueType) return matchLeagueType === 'ELITE';
    return this.LeagueType === 'eliteLeague';
  }

  getGuestGroupMatchDurationDisplay(match: any): string {
    const raw = Number(match?.duration ?? match?.matchDetail?.duration ?? 0);
    if (!Number.isFinite(raw) || raw <= 0) {
      return '--:--';
    }

    // Taekwondo: align with home/guest taekwondo formatter (supports decimal minutes like 6.5).
    if (String(this.sportType || '').toLowerCase() === 'taekwondo') {
      const isMinutesValue = raw < 10000;
      const totalMinutes = isMinutesValue ? raw : raw / 60000;
      if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
        return '--:--';
      }
      const hours = Math.floor(totalMinutes / 60);
      const minsFloat = totalMinutes % 60;
      const minsInt = Math.floor(minsFloat);
      const hasFraction = Math.abs(minsFloat - minsInt) > 0.0001;
      const minsDisplay = hasFraction ? minsFloat.toFixed(1).replace(/\.0$/, '') : String(minsInt);
      return `${hours}:${minsDisplay}`;
    }

    // Non-taekwondo: keep existing padded H:M format.
    const hoursPart = Math.floor(raw / 3600000);
    const minsPart = Math.floor((raw % 3600000) / 60000);
    return `${hoursPart}:${String(minsPart).padStart(2, '0')}`;
  }

  isGuestTaekwondoCompletedStatus(match: any): boolean {
    const status = String(match?.status || match?.matchstatus || '').trim().toLowerCase();
    const resultStatus = String(match?.resultStatus || '').trim().toLowerCase();
    return status === 'completed' || resultStatus === 'approved';
  }

  /** Hide officials / venue metadata row for finished matches (Taekwondo + other sports on guest schedule). */
  shouldShowGuestTaekwondoMatchRolesRow(match: any): boolean {
    if (this.isGuestTaekwondoSport()) {
      return !this.isGuestTaekwondoCompletedStatus(match);
    }
    const status = String(match?.status || match?.matchstatus || '').trim().toLowerCase();
    return status !== 'completed';
  }

  hasGuestVolleyballResultAdded(match: any): boolean {
    if (!match || String(this.sportType || '').toLowerCase() !== 'volleyball') {
      return false;
    }
    if (!this.isGuestEliteLeagueContext(match)) {
      return false;
    }
    const results = match?.volleyball_results;
    if (!results) return false;
    const setKeys = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    return setKeys.some((key) => results?.[key]?.isResultAdded === true);
  }

  getGuestVolleyballScores(match: any): Array<{ teamA: number; teamB: number }> {
    if (!this.hasGuestVolleyballResultAdded(match)) {
      return [];
    }
    const results = match?.volleyball_results || {};
    const setKeys = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    const scores: Array<{ teamA: number; teamB: number }> = [];
    for (const key of setKeys) {
      const row = results?.[key];
      if (row?.isResultAdded === true) {
        scores.push({
          teamA: Number(row?.teamId_a_count || 0),
          teamB: Number(row?.teamId_b_count || 0)
        });
      }
    }
    return scores;
  }

  // Update the tie rank for a row
  updateTieRank(item?: any, value?: any) {
    const obj: any = {};
    obj.sportType = this.sportType;
    obj.groupId = this.groupId;
    obj.leagueId = this.leagueId;
    // obj.leagueType = this.LeagueType;
    // obj.subLeagueType = this.subLeagueType;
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
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'GROUPING_STAGE'
      }
      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE',
          obj.subLeagueType = 'FINAL_KNOCKOUT'
      }
    }

    obj.teams = (this.resultTableArray || [])
      .filter((r: any) => r?.isTie)
      .map((r: any) => ({
        teamId: r?.teamId,
        teamPosition: Number(r?.selectedRank),
      }));


    console.log("🚀 ~ GroupDetailComponent ~ updateTieRank ~ obj:>>>>", obj)
    // return;
    this.api.postData(this.api.apiUrl.resolveTie, obj).subscribe((resp) => {
      console.log("🚀 ~ GroupDetailComponent ~ updateTieRank ~ resp:>>>>", resp)
      this.resultTableArray = resp.data;
      this.getResultTable(this.groupId);
    });
  }


}
