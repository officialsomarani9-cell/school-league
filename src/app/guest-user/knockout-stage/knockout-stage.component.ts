import { Component } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGrigPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { MapsAPILoader } from '@agm/core';
import { take } from 'rxjs/operators';
import { parseMatchStartToMillis } from '../../app.helpers';
declare var jQuery: any;

@Component({
  selector: 'app-guest-knockout-stage',
  templateUrl: './knockout-stage.component.html',
  styleUrls: ['./knockout-stage.component.css']
})
export class GuestKnockoutStageComponent {
  popupLeft = 0;
  popupTop = 0;
  finalRoundId: any;
  pageType: any = 'knockoutGames';
  currentTab: string = 'games';
  popupVisible = false;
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
  allRounds: any;
  getgroupId: string | null;
  teamId: any;
  myTeam: any;
  completedMatches: any;
  ongoingMatches: any;
  upcomingMatches: any;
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
  round_id: any;
  showcalendar: boolean = false;
  winner: boolean;
  topRanking: boolean = false;
  allwinnerData: any;
  qualifiedindex: any;
  playType: any;
  newleagugeType: any;
  public iconUrl = "assets/images/map-pin.svg";

  title: string = 'AGM project';
  latitude: number = 24.774265;
  longitude: number = 46.738586;
  zoom: number = 8;
  address: string = '';
  geoCoder;
  location: any = [];
  groupArrangementData: any;
  fieldInfo: any;
  resultTypeBtn: any;
  isSubLeagueTypeWinner: boolean = true;
  /** Team players modal: do not open again until it is closed */
  teamPlayersModalOpen = false;
  teamPlayersModalInProgress = false;
  leagueData: any;
  constructor(
    private mapsAPILoader: MapsAPILoader,
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,
    private datePipe: DatePipe
  ) {
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.gameStatus = routeParams ? routeParams['winners'] : '';
  }
  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    if (this.isGuestAthleticSport() && this.isWinnersRoute()) {
      this.currentTab = 'Winners';
      this.winner = true;
      this.showcalendar = true;
    }
    this.index = localStorage.getItem('currentindex');
    this.index = JSON.parse(this.index);
    this.authuserData = this.storageService.getItem('auth-user');
    this.authuserData = JSON.parse(this.authuserData);
    //this.schoolId = this.authuserData.schoolId._id;
    this.getgroupId = localStorage.getItem('groupId');
    this.playType = this.storageService.getItem('playType');
    this.newleagugeType = this.storageService.getItem('newleagugeType');
    this.getroundsList();
    this.qualifiedindex = this.storageService.getItem('qualifiedindex');
    if (this.qualifiedindex == undefined || this.qualifiedindex == 'NaN' || this.qualifiedindex == '') {
      this.qualifiedindex = 2;
    }
    this.mapsAPILoader.load().then(() => {
      this.setCurrentLocation();
      this.geoCoder = new google.maps.Geocoder;
    });
    this.loadLeagueDetailForWinnerTabs();
  }

  private loadLeagueDetailForWinnerTabs(): void {
    let obj: any = {};
    obj.leagueId = this.leagueId;
    obj.sportType = this.sportType;

    const playType = this.playType;
    const leagueType = this.newleagugeType;

    if ((playType == 'general') && (leagueType == 'generalLeague')) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    }

    if ((playType == 'FINAL_KNOCKOUT') && (leagueType == 'generalLeague')) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'FINAL_KNOCKOUT';
    }

    if ((playType == 'finalKnockout') && (leagueType == 'generalLeague')) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'FINAL_KNOCKOUT';
    }

    if ((playType == 'FINAL_KNOCKOUT') && (leagueType == 'regionalLeague')) {
      obj.leagueType = 'REGIONAL';
      obj.subLeagueType = 'FINAL_KNOCKOUT';
    }

    if ((playType == 'general') && (leagueType == 'eliteLeague')) {
      obj.leagueType = 'ELITE';
      obj.subLeagueType = 'GROUPING_STAGE';
    }

    if ((playType == 'FINAL_KNOCKOUT') && (leagueType == 'eliteLeague')) {
      obj.leagueType = 'ELITE';
      obj.subLeagueType = 'FINAL_KNOCKOUT';
    }

    this.applyFootballKnockoutLeagueContext(obj);

    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe((res: any) => {
      if (res.status === 200 && res.data) {
        this.leagueData = res.data;
        this.isSubLeagueTypeWinner =
          typeof this.leagueData?.isSubLeagueTypeWinner === 'boolean'
            ? this.leagueData.isSubLeagueTypeWinner
            : true;
        if (!this.isSubLeagueTypeWinner && (this.currentTab === 'Winners' || this.currentTab === 'topRanking')) {
          this.currentTab = 'games';
          this.winner = false;
        }
      }
    }, () => {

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

        } else {
          window.alert('No results found');
        }
      } else {
        window.alert('Geocoder failed due to: ' + status);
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
    if (this.sportType == 'volleyball') {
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
      const fallbackDate = `${year}-${Number(month)}-${Number(day)}`;
      const foundItem = this.allDateOriinal.find(
        (item) => item.startDate === formattedDate || item.startDate === fallbackDate
      );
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
        this.api.currentLanguage == 'en' ? event.pageX - 350 : event.pageX - 70;
      this.popupTop = event.pageY + 620;
    }
  }
  private applyFootballKnockoutLeagueContext(obj: any): void {
    const sport = String(this.sportType || '').toLowerCase();
    const leagueType = String(this.newleagugeType || '').toLowerCase();
    const playType = String(this.playType || '').toUpperCase();

    // Guest taekwondo general league knockout APIs expect KNOCKOUT.
    if (sport === 'taekwondo' && leagueType === 'generalleague') {
      obj['leagueType'] = 'GENERAL';
      obj['subLeagueType'] = 'KNOCKOUT';
      return;
    }

    if (leagueType === 'regionalleague') {
      // Regional knockout APIs expect KNOCKOUT.
      obj['leagueType'] = 'REGIONAL';
      obj['subLeagueType'] = 'KNOCKOUT';
      return;
    }

    if (leagueType === 'eliteleague') {
      // Elite knockout tab must send KNOCKOUT (not FINAL_KNOCKOUT).
      obj['leagueType'] = 'ELITE';
      obj['subLeagueType'] =
        playType === 'GENERAL' || playType === 'GROUPING_STAGE'
          ? 'GROUPING_STAGE'
          : 'KNOCKOUT';
      return;
    }

    // General knockout-stage route context.
    obj['leagueType'] = 'GENERAL';
    obj['subLeagueType'] =
      playType === 'GENERAL' || playType === 'GROUPING_STAGE'
        ? 'GROUPING_STAGE'
        : 'FINAL_KNOCKOUT';
  }

  isGuestTaekwondoSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'taekwondo';
  }

  isGuestAthleticSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'athletic';
  }

  private hasValidRoundId(): boolean {
    const raw = this.round_id;
    if (raw === null || raw === undefined) return false;
    const value = String(raw).trim().toLowerCase();
    return !!value && value !== 'undefined' && value !== 'null';
  }

  private applyRoundAndMatchTimeSafety(obj: any): void {
    if (!obj || typeof obj !== 'object') return;
    if (!this.hasValidRoundId()) {
      delete obj.roundId;
      delete obj.matchTime;
    }
  }

  /** Guest Taekwondo: forward player/weight filters from last-applied guest home filters. */
  private applyGuestTaekwondoKnockoutMatchFilters(obj: any): void {
    if (!this.isGuestTaekwondoSport() || !obj) {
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
      const weight = parsed?.weightCategroy ?? parsed?.weightClass;
      if (weight != null && String(weight).trim() !== '') {
        obj.weightCategroy = String(weight).trim();
      }
    } catch {
      delete obj.playerId;
    }
  }

  isWinnersRoute(): boolean {
    return String(this.gameStatus || '').toLowerCase() === 'winners';
  }

  shouldShowTabNavigation(): boolean {
    return !this.isWinnersRoute() || this.isGuestAthleticSport();
  }

  private toLocalizedTextObject(value: any): any {
    if (!value) return value;
    if (typeof value === 'string') {
      return { en: value, ar: value };
    }
    if (value?.en || value?.ar) {
      return value;
    }
    if (value?.name) {
      return { en: value.name, ar: value.name };
    }
    return value;
  }

  private normalizeTaekwondoKnockoutMatch(match: any): any {
    if (!this.isGuestTaekwondoSport() || !match) {
      return match;
    }

    const participantA = this.normalizeTaekwondoParticipantName(
      match?.teamId_a_Info || match?.playerId_a_Info || match?.playerId_a || null
    );
    const participantB = this.normalizeTaekwondoParticipantName(
      match?.teamId_b_Info || match?.playerId_b_Info || match?.playerId_b || null
    );

    const schoolA =
      match?.teamId_a_SchoolInfo ||
      participantA?.schoolId ||
      participantA?.schoolInfo ||
      participantA?.school ||
      null;
    const schoolB =
      match?.teamId_b_SchoolInfo ||
      participantB?.schoolId ||
      participantB?.schoolInfo ||
      participantB?.school ||
      null;

    const city =
      match?.cityInfo ||
      participantA?.cityInfo ||
      participantB?.cityInfo ||
      participantA?.city ||
      participantB?.city ||
      null;

    return {
      ...match,
      teamId_a_Info: participantA,
      teamId_b_Info: participantB,
      teamId_a_SchoolInfo: this.toLocalizedTextObject(schoolA),
      teamId_b_SchoolInfo: this.toLocalizedTextObject(schoolB),
      cityInfo: this.toLocalizedTextObject(city),
    };
  }

  private normalizeTaekwondoParticipantName(participant: any): any {
    if (!participant || typeof participant !== 'object') {
      return participant;
    }

    const isArabic = this.api.currentLanguage === 'ar';
    const localizedName = isArabic
      ? (
        participant?.arabicName ||
        participant?.fullNameArabic ||
        participant?.arabicFullName ||
        participant?.ar ||
        participant?.name ||
        participant?.fullName
      )
      : (
        participant?.name ||
        participant?.fullName ||
        participant?.en ||
        participant?.arabicName ||
        participant?.fullNameArabic ||
        participant?.arabicFullName
      );

    return {
      ...participant,
      name: localizedName || participant?.name || participant?.fullName || '--',
    };
  }

  getscheduleDates(groupId: any, date?: any) {
    let obj = {};
    obj['roundId'] = this.round_id;
    obj['sportType'] = this.sportType
    obj['leagueId'] = this.leagueId;
    if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'generalLeague') {
      obj['leagueType'] = 'GENERAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    } else if (this.playType == 'finalKnockout' && this.newleagugeType == 'generalLeague') {
      obj['leagueType'] = 'GENERAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'regionalLeague') {
      obj['leagueType'] = 'REGIONAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'eliteLeague') {
      obj['leagueType'] = 'ELITE';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    this.applyFootballKnockoutLeagueContext(obj);
    this.applyRoundAndMatchTimeSafety(obj);
    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.scheduleDatesKnockout, obj)
      .subscribe((res: any) => {
        if (res.data) {
          this.allDateOriinal = res.data;
          if (date) {
            this.matchTime = date;
            let dateObj = new Date(this.matchTime);
            this.matchTime = this.datePipe.transform(dateObj, 'yyyy-M-d');
          } else {
            const date = new Date();
            this.matchTime = this.datePipe.transform(date, 'yyyy-M-d');
            this.matchTime = this.matchTime;
          }
          if (!date) {
            this.alldatesData = res.data.map((item) => {
              const date = new Date(item.startDate);
              const formattedDate = date.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              });
              return { date: formattedDate, status: item.status };
            });
          }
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
          // this.calendarOptions.events = res.data.map((item: any) => {
          //   const yy = new Date().getFullYear();
          //   const mm = new Date().getMonth();
          //   const dd = new Date().getDate();
          //   console.log("yy+mm+dd==>", yy + '-' + mm + '-' + dd);
          //   return {
          //     title: item.status,
          //     start: item.date,
          //     color: (new Date(item.date) > new Date()) ? '#01AB9E' : '#3846C3'
          //   }
          // })
        }
      });
    setTimeout(() => {
      this.getgamesList(groupId);
    }, 2000);
  }
  getgamesList(id?: any, date?: any) {
    let obj = {};
    if (!date) {
      if (id) {
        obj['roundId'] = this.round_id;
      } else {
        obj['roundId'] = this.round_id;
      }
      if (this.gameStatus) {
        obj['status'] = 'Completed';
      }
      obj['matchTime'] = this.matchTime;
      obj['leagueId'] = this.leagueId;
      if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'generalLeague') {
        obj['leagueType'] = 'GENERAL';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      } else if (this.playType == 'finalKnockout' && this.newleagugeType == 'generalLeague') {
        obj['leagueType'] = 'GENERAL';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      }
      else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'regionalLeague') {
        obj['leagueType'] = 'REGIONAL';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      }
      else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'eliteLeague') {
        obj['leagueType'] = 'ELITE';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      }
      this.applyFootballKnockoutLeagueContext(obj);
      this.applyRoundAndMatchTimeSafety(obj);
      this.applyGuestTaekwondoKnockoutMatchFilters(obj);
      this.api
        .getData(this.api.apiUrl.teamMatchesOfGroupKnockout, obj)
        .subscribe((res: any) => {
          this.allData = res.data;
          this.formattedDate = this.datePipe.transform(
            this.matchTime,
            'dd MMMM, yyyy'
          );
          const upcomingMatchId = 'Upcoming';
          const ongoingMatchId = 'Ongoing';
          const completedMatchId = 'Completed';
          this.upcomingMatches = res.data.matches.filter(
            (teamMatch) => teamMatch._id === upcomingMatchId
          );
          this.ongoingMatches = res.data.matches.filter(
            (teamMatch) => teamMatch._id === ongoingMatchId
          );
          this.completedMatches = res.data.matches.filter(
            (teamMatch) => teamMatch._id === completedMatchId
          );

          if (this.ongoingMatches.length > 0) {
            this.ongoingMatches = this.ongoingMatches[0].teamMatches.map(
              (ele) => ({
                ...this.normalizeTaekwondoKnockoutMatch(ele),
                formattedStartTime: this.formatDate(ele.startTime),
              })
            );
          }

          if (this.upcomingMatches.length > 0) {
            this.upcomingMatches = this.upcomingMatches[0].teamMatches.map(
              (ele) => ({
                ...this.normalizeTaekwondoKnockoutMatch(ele),
                formattedStartTime: this.formatDate(ele.startTime),
              })
            );
          }

          if (this.completedMatches.length > 0) {
            this.completedMatches = this.completedMatches[0].teamMatches.map(
              (ele) => ({
                ...this.normalizeTaekwondoKnockoutMatch(ele),
                formattedStartTime: this.formatDate(ele.startTime),
              })
            );
          }
        });
    } else if (date) {
      if (id) {
        obj['roundId'] = this.round_id;
      } else {
        obj['roundId'] = this.round_id;
      }
      obj['matchTime'] = date;
      obj['leagueId'] = this.leagueId;
      if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'generalLeague') {
        obj['leagueType'] = 'GENERAL';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      } else if (this.playType == 'finalKnockout' && this.newleagugeType == 'generalLeague') {
        obj['leagueType'] = 'GENERAL';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      }
      else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'regionalLeague') {
        obj['leagueType'] = 'REGIONAL';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      }
      else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'eliteLeague') {
        obj['leagueType'] = 'ELITE';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      }
      this.applyFootballKnockoutLeagueContext(obj);
      this.applyRoundAndMatchTimeSafety(obj);
      this.applyGuestTaekwondoKnockoutMatchFilters(obj);
      this.api
        .getData(this.api.apiUrl.teamMatchesOfGroupKnockout, obj)
        .subscribe((res: any) => {
          this.calendarPopup = res.data;
          // const upcomingMatchId = "Upcoming";
          // const ongoingMatchId = "Ongoing";
          // const completedMatchId = "Completed"
          // this.upcomingMatches = res.data.matches.filter(teamMatch => teamMatch._id === upcomingMatchId);
          // this.ongoingMatches = res.data.matches.filter(teamMatch => teamMatch._id === ongoingMatchId);
          // this.completedMatches = res.data.matches.filter(teamMatch => teamMatch._id === completedMatchId);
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
  setActive(index: number) {
    this.activeIndex = index;
  }
  getTeamDetail(id, template) {
    let obj: any = {};
    obj.id = id;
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
    this.round_id = this.storageService.getItem('groupId');
    if (this.currentTab == 'topRanking') {
      this.winner = false;
      this.showcalendar = true;
      this.round_id ? this.gettopRankings(this.round_id) : '';
    }
    if (this.currentTab == 'Winners') {
      this.winner = true;
      this.showcalendar = true;
      if (this.shouldLoadNonFinalRoundWinners()) {
        this.getwinnerData(this.round_id);
      } else {
        this.allwinnerData = [];
      }
    }
    this.getscheduleDates(this.groupId);
    //  this.getgamesList(this.groupId)
    // this.getgamesList()
    this.index = obj?.idx ? obj.idx : 0;

  }
  detailsTab(tab: any) {
    if ((tab === 'Winners' || tab === 'topRanking') && !this.isSubLeagueTypeWinner) {
      return;
    }
    if (this.currentTab === tab) {
      return;
    }
    this.currentTab = tab;
    if (tab == 'games') {
      this.winner = false;
    }
    if (tab == 'topRanking') {
      this.winner = false;
      this.showcalendar = true;
      this.round_id ? this.gettopRankings(this.round_id) : '';
    }
    if (tab == 'Winners') {
      this.winner = true;
      if (this.shouldLoadNonFinalRoundWinners()) {
        this.getwinnerData(this.round_id);
      } else {
        this.allwinnerData = [];
      }
    }
  }

  private shouldLoadNonFinalRoundWinners(): boolean {
    // Taekwondo guest should not use the legacy final-winner component.
    // Always load winners from individual/v1/getMatchesByRounds for selected round.
    if (this.isGuestTaekwondoSport()) {
      return !!this.round_id;
    }
    return !!this.round_id && !!this.finalRoundId && this.finalRoundId !== this.round_id;
  }

  private mapTaekwondoIndividualWinnerMatch(match: any): any {
    const playerAId = match?.playerAId || match?.userId_a || match?.playerId_a;
    const playerBId = match?.playerBId || match?.userId_b || match?.playerId_b;
    const playerAName = match?.playerAfullName || match?.playerAarabicFullName || '--';
    const playerBName = match?.playerBfullName || match?.playerBarabicFullName || '--';
    const schoolA = match?.playerASchool || '--';
    const schoolB = match?.playerBSchool || '--';

    const normalized = {
      ...match,
      teamId_a_Info: {
        _id: playerAId,
        name: playerAName,
        fullName: match?.playerAfullName || playerAName,
        fullNameArabic: match?.playerAarabicFullName || playerAName,
      },
      teamId_b_Info: {
        _id: playerBId,
        name: playerBName,
        fullName: match?.playerBfullName || playerBName,
        fullNameArabic: match?.playerBarabicFullName || playerBName,
      },
      teamId_a_SchoolInfo: { en: schoolA, ar: schoolA },
      teamId_b_SchoolInfo: { en: schoolB, ar: schoolB },
      teamId_a_count: match?.teamId_a_count ?? 0,
      teamId_b_count: match?.teamId_b_count ?? 0,
      formattedStartTime: this.formatDate(match?.startTime),
    };
    return this.normalizeTaekwondoKnockoutMatch(normalized);
  }

  private getTaekwondoWinnersFromIndividualRoundsResponse(res: any): any[] {
    const roundContainer = Array.isArray(res?.data) ? res.data[0] : res?.data;
    const buckets = Array.isArray(roundContainer?.matches) ? roundContainer.matches : [];
    if (!buckets.length) {
      return [];
    }

    const candidateRows = buckets.flatMap((bucket: any) =>
      Array.isArray(bucket?.data) ? bucket.data : []
    );

    const winnerRows = candidateRows.filter((row: any) => {
      const status = String(row?.resultStatus || row?.status || '').toLowerCase();
      return !!row?.lead || row?.isWin === true || status === 'approved' || status === 'completed';
    });

    const rowsToMap = winnerRows.length ? winnerRows : candidateRows;
    const seen = new Set<string>();
    return rowsToMap
      .filter((row: any) => {
        const id = String(row?._id || '').trim();
        if (!id) return true;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      })
      .map((row: any) => this.mapTaekwondoIndividualWinnerMatch(row));
  }

  getwinnerData(id) {

    let obj: any = {};
    obj['roundId'] = this.round_id;
    obj['leagueId'] = this.leagueId;
    this.api.loaderOn(true);
    if (this.isGuestTaekwondoSport()) {
      obj['isWinnerPage'] = true;
      this.api
        .getData(this.api.apiUrl.individualGetMatchesByRounds, obj)
        .subscribe((res: any) => {
          this.allwinnerData = this.getTaekwondoWinnersFromIndividualRoundsResponse(res);
        }, () => {
          this.allwinnerData = [];
        });
      return;
    }
    this.api
      .getData(this.api.apiUrl.getTeamWinnersMatchesKnockout, obj)
      .subscribe((res: any) => {
        this.allwinnerData = res.data;
        this.allwinnerData = res.data.map(
          (ele) => ({
            ...this.normalizeTaekwondoKnockoutMatch(ele),
            isBye: this.isRegionalFootballWinnerBye(ele),
            formattedStartTime: this.formatDate(ele.startTime),
          })
        );
      });
  }

  private isRegionalFootballWinnerBye(match: any): boolean {
    if (String(this.sportType || '').toLowerCase() !== 'football') {
      return false;
    }
    if (String(this.newleagugeType || '').toLowerCase() !== 'regionalleague') {
      return false;
    }
    return !match?.teamId_a || !match?.teamId_b;
  }

  private getWinnerComparableIds(value: any): string[] {
    const candidates = [
      value,
      value?._id,
      value?.id,
      value?.playerId,
      value?.teamId,
      value?.userId?._id,
      value?.userId,
      value?.teamInfo?._id,
      value?.teamInfo?.id,
      value?.playerInfo?._id,
      value?.playerInfo?.id,
    ];
    return candidates
      .map((id) => String(id || '').trim())
      .filter((id) => !!id);
  }

  private getWinnerSideIds(match: any, side: 'a' | 'b'): string[] {
    const sideInfo = side === 'a' ? match?.teamId_a_Info : match?.teamId_b_Info;
    const sideRaw = side === 'a' ? match?.teamId_a : match?.teamId_b;
    const merged = [
      ...this.getWinnerComparableIds(sideInfo),
      ...this.getWinnerComparableIds(sideRaw),
    ];
    return Array.from(new Set(merged));
  }

  isWinnerSide(match: any, side: 'a' | 'b'): boolean {
    const lead = String(match?.lead || '').trim();
    if (!lead) {
      return false;
    }
    return this.getWinnerSideIds(match, side).includes(lead);
  }

  getWinnerName(match: any): string {
    if (this.isWinnerSide(match, 'a')) {
      return this.api.fixTeamName(match?.teamId_a_Info?.name) || '--';
    }
    if (this.isWinnerSide(match, 'b')) {
      return this.api.fixTeamName(match?.teamId_b_Info?.name) || '--';
    }
    return '--';
  }

  getWinnerSchoolName(match: any): string {
    if (this.isWinnerSide(match, 'a')) {
      return this.api.currentLanguage === 'en'
        ? (match?.teamId_a_SchoolInfo?.en || '--')
        : (match?.teamId_a_SchoolInfo?.ar || '--');
    }
    if (this.isWinnerSide(match, 'b')) {
      return this.api.currentLanguage === 'en'
        ? (match?.teamId_b_SchoolInfo?.en || '--')
        : (match?.teamId_b_SchoolInfo?.ar || '--');
    }
    return '--';
  }
  gettopRankings(id) {
    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.topRankingKnockout + '/' + id, {})
      .subscribe((res: any) => {
        this.alltoprankingData = res.data;
        this.topRanking = Array.isArray(res.data) && res.data.length > 0;
      }, () => {
        this.topRanking = false;
      });
  }
  onCloseDateInfo(event: any) {
    this.popupVisible = false;
  }

  showHideTopRankPlayerInfo(data: any, index: any) {
    data.forEach((ele, i) => {
      if (index != i) {
        ele.showMatchDetails = false;
      }
    });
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
    data[index].showMatchDetails = data[index].showMatchDetails ? false : true;
  }


  dateClick2(event) {
    this.currentEvent = event;
    let obj = {};
    this.matchTime = this.datePipe.transform(event.start, 'yyyy-M-d');
    this.formattedDate = this.datePipe.transform(
      this.matchTime,
      'dd MMMM, yyyy'
    );
    obj['matchTime'] = this.datePipe.transform(event.start, 'yyyy-M-d');
    obj['roundId'] = this.round_id;
    obj['leagueId'] = this.leagueId;
    if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'generalLeague') {
      obj['leagueType'] = 'GENERAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    } else if (this.playType == 'finalKnockout' && this.newleagugeType == 'generalLeague') {
      obj['leagueType'] = 'GENERAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'regionalLeague') {
      obj['leagueType'] = 'REGIONAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'eliteLeague') {
      obj['leagueType'] = 'ELITE';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    this.applyFootballKnockoutLeagueContext(obj);
    this.applyRoundAndMatchTimeSafety(obj);
    this.applyGuestTaekwondoKnockoutMatchFilters(obj);
    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.teamMatchesOfGroupKnockout, obj)
      .subscribe((res: any) => {
        this.allteamsData = res.data;
        const upcomingMatchId = 'Upcoming';
        const ongoingMatchId = 'Ongoing';
        const completedMatchId = 'Completed';
        this.upcomingMatches = res.data.matches.filter(
          (teamMatch) => teamMatch._id === upcomingMatchId
        );
        this.ongoingMatches = res.data.matches.filter(
          (teamMatch) => teamMatch._id === ongoingMatchId
        );
        this.completedMatches = res.data.matches.filter(
          (teamMatch) => teamMatch._id === completedMatchId
        );
        if (this.ongoingMatches.length > 0) {
          this.ongoingMatches = this.ongoingMatches[0].teamMatches.map(
            (ele) => ({
              ...this.normalizeTaekwondoKnockoutMatch(ele),
              formattedStartTime: this.formatDate(ele.startTime),
            })
          );

          this.ongoingMatches.forEach((obj, index) => {
            this.getRolAttendence('onGoing', obj._id, index)
          })

        }

        if (this.upcomingMatches.length > 0) {
          this.upcomingMatches = this.upcomingMatches[0].teamMatches.map(
            (ele) => ({
              ...this.normalizeTaekwondoKnockoutMatch(ele),
              formattedStartTime: this.formatDate(ele.startTime),
            })
          );

          this.upcomingMatches.forEach((obj, index) => {
            this.getRolAttendence('upComing', obj._id, index)
          })

        }

        if (this.completedMatches.length > 0) {
          this.completedMatches = this.completedMatches[0].teamMatches.map(
            (ele) => ({
              ...this.normalizeTaekwondoKnockoutMatch(ele),
              formattedStartTime: this.formatDate(ele.startTime),
            })
          );
          this.completedMatches.forEach((obj, index) => {
            this.getRolAttendence('completed', obj._id, index)
            this.checkNextStage(obj._id, index);
          })
        }
      });
  }

  checkNextStage(id: any, idx: any) {
    // Taekwondo guest flow should not call checkNextStage API.
    if (this.isGuestTaekwondoSport()) {
      return;
    }
    let obj: any = {};
    obj.id = id;
    let data: any = [];
    this.api.getData(this.api.apiUrl.checkNextStage, obj).subscribe((res: any) => {
      if (res.status == 200) {
        this.completedMatches[idx].qualifiedFor = res.data;
      }
    });
  }

  openSportsTypeModel(attendancePopup, teamMatchId: any, fieldInfo: any, gameStatus: any) {
    this.fieldInfo = fieldInfo
    this.fieldInfo.gameStatus = gameStatus;
    this.teamMatchesId = teamMatchId
    this.api.showModal(attendancePopup, 'dialog-centered', true);
  }

  onSuccess(event) {
    this.dateClick2(this.currentEvent)

  }

  getroundsList() {
    if (this.isGuestAthleticSport()) {
      this.allData = [];
      this.allRounds = [];
      return;
    }
    let loggedInUser = this.storageService.getUser();
    let obj: any = {};
    obj['leagueId'] = this.leagueId
    if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'generalLeague') {
      obj['leagueType'] = 'GENERAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    } else if (this.playType == 'finalKnockout' && this.newleagugeType == 'generalLeague') {
      obj['leagueType'] = 'GENERAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'regionalLeague') {
      obj['leagueType'] = 'REGIONAL';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'eliteLeague') {
      obj['leagueType'] = 'ELITE';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
    }
    obj['sportType'] = this.sportType;
    this.applyFootballKnockoutLeagueContext(obj);
    this.api.getData(this.api.apiUrl.leagueGroupsKnockout, obj).subscribe((res: any) => {
      this.allData = res.data.rounds;
      this.allRounds = this.allData;
      console.log('allRounds>>>', this.allRounds);
      if (res.data.rounds.length > 0) {
        this.finalRoundId = this.allData[res.data.rounds.length - 1]._id;
        const rounds = res.data.rounds || [];
        const storedRoundId =
          this.storageService.getItem('roundId') ||
          this.storageService.getItem('round_id') ||
          this.storageService.getItem('groupId');
        const isStoredRoundInCurrentLeague = !!storedRoundId && rounds.some((r: any) => r?._id === storedRoundId);
        // Keep the same selected round from Home when it belongs to this league; otherwise fallback to first round.
        this.round_id = isStoredRoundInCurrentLeague ? storedRoundId : rounds[0]._id;
        this.storageService.setItem('rounds', JSON.stringify(this.allData));
        // Keep all round id keys in sync (components read different ones)
        this.storageService.setItem('round_id', this.round_id);
        this.storageService.setItem('groupId', this.round_id);
        this.storageService.setItem('roundId', this.round_id);
      }
      this.getscheduleDates(this.leagueId);
    })
  }

  /**
   * Temporarily disabled in guest knockout to avoid calling
   * school/v1/userRole-attendance for public/guest users.
   */
  getRolAttendence(type: any, teamMatchesId: any, index: any) {
    // Intentionally no-op for guest knockout case.
    return;
  }

  openViewMapLocation(template: any, data?: any) {
    if (data) {
      this.groupArrangementData = data;
    } else if (!data) {
      this.groupArrangementData = '';
    }
    this.api.showModal(template, 'xl playerteam_pop dialog-centered', true);
  }

  /** Team name direction for RTL/LTR (same as general-league). */
  getTeamNameDirection(teamName: string | null | undefined, schoolDetail: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamName) {
      const hasArabicSchoolName = schoolDetail?.ar && schoolDetail?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }
    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';
    const firstChar = trimmedName.charAt(0);
    if (/[\u0600-\u06FF]/.test(firstChar)) return 'rtl';
    if (/[A-Za-z0-9]/.test(firstChar)) return 'ltr';
    const hasArabicSchoolName = schoolDetail?.ar && schoolDetail?.ar.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  /** Full team name for title/tooltip (same as general-league). */
  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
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
    const sideInfo = side === 'a' ? match?.teamId_a_Info : match?.teamId_b_Info;
    const sideTeam = side === 'a' ? match?.teamId_a : match?.teamId_b;
    const sideSchool = side === 'a' ? match?.teamId_a_SchoolInfo : match?.teamId_b_SchoolInfo;
    const candidates = [
      sideInfo?.eduAdminDetail,
      sideInfo?.eduAdminInfo,
      sideInfo?.educationAdminDetail,
      sideInfo?.educationAdminId,
      sideInfo?.userId?.educationAdminId,
      sideTeam?.eduAdminInfo,
      sideTeam?.educationAdminDetail,
      sideTeam?.educationAdminId,
      sideTeam?.userId?.educationAdminId,
      sideSchool?.educationAdminDetail,
      sideSchool?.educationAdminId,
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

  isEliteGuestKnockoutContext(): boolean {
    return String(this.newleagugeType || '').toLowerCase() === 'eliteleague';
  }

  getEliteDurationDisplay(match: any): string {
    const raw = Number(match?.duration ?? match?.matchDetail?.duration ?? 0);
    if (!Number.isFinite(raw) || raw <= 0) {
      return '--:--';
    }

    // Taekwondo guest: match individual/home formatting (supports decimal minutes like 6.5).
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

  getBackLeagueRoute(): any[] {
    const leagueType = String(
      this.storageService.getItem('newleagugeType') || this.newleagugeType || ''
    ).toLowerCase();

    if (leagueType === 'eliteleague') {
      return ['/guestUser/eliteLeague', this.leagueId];
    }
    if (leagueType === 'regionalleague') {
      return ['/guestUser/regionalLeague', this.leagueId];
    }
    return ['/guestUser/generalLeague', this.leagueId];
  }
}
