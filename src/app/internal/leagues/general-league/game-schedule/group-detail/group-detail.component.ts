import { Component, ChangeDetectorRef } from '@angular/core';
import { AuthService } from '../../../../../_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGrigPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { MapsAPILoader } from '@agm/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { take } from 'rxjs/operators';
declare var jQuery: any;
@Component({
  selector: 'app-group-detail',
  templateUrl: './group-detail.component.html',
  styleUrls: ['./group-detail.component.css'],
})
export class GroupDetailComponent {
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
    this.index = localStorage.getItem('currentindex');
    this.index = JSON.parse(this.index);
    this.authuserData = this.storageService.getItem('auth-user');
    this.authuserData = JSON.parse(this.authuserData);
    this.schoolId = this.authuserData.schoolId ? this.authuserData.schoolId._id : '';
    this.getgroupId = localStorage.getItem('groupId');
    if (this.gameStatus == 'topRanking') {
      this.gettopRankings(this.getgroupId);
    } else {
      this.getscheduleDates(this.getgroupId);
      this.getResultTable(this.getgroupId);
    }
    this.mapsAPILoader.load().then(() => {
      this.setCurrentLocation();
      this.geoCoder = new google.maps.Geocoder;
    });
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
      this.popupTop = event.pageY + 700;
    }
  }
  getscheduleDates(groupId: any, date?: any) {
    let obj = {};
    obj['groupId'] = groupId ? groupId : this.groupId;
    obj['leagueId'] = this.leagueId;
    // For ELITE only, API expects leagueType + subLeagueType
    const lt = String(this.LeagueType || '').toLowerCase();
    const slt = String(this.subLeagueType || this.storageService.getItem('playType') || '').toUpperCase();
    if (lt === 'eliteleague' || lt === 'elite') {
      obj['leagueType'] = 'ELITE';
      // Elite supports GROUPING_STAGE / KNOCKOUT; normalize from stored playType
      obj['subLeagueType'] = slt === 'KNOCKOUT' ? 'KNOCKOUT' : 'GROUPING_STAGE';
    }
    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.scheduleDates, obj)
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
  // on select group
  getgamesList(id?: any, date?: any) {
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
      // For ELITE only, API expects leagueType + subLeagueType
      const lt = String(this.LeagueType || '').toLowerCase();
      const slt = String(this.subLeagueType || this.storageService.getItem('playType') || '').toUpperCase();
      if (lt === 'eliteleague' || lt === 'elite') {
        obj['leagueType'] = 'ELITE';
        obj['subLeagueType'] = slt === 'KNOCKOUT' ? 'KNOCKOUT' : 'GROUPING_STAGE';
      }
      this.api
        .getData(this.api.apiUrl.teamMatchesOfGroup, obj)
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
                ...ele,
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
                ...ele,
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
                ...ele,
                formattedStartTime: this.formatDate(ele.startTime),
              })
            );
            this.completedMatches.forEach((obj, index) => {
              this.getRolAttendence('completed', obj._id, index)
            })
          }

        });
    } else if (date) {
      if (id) {
        obj['groupId'] = id ? id : this.groupId;
      } else {
        obj['groupId'] = localStorage.getItem('groupId') ? localStorage.getItem('groupId') : this.groupId;
      }
      obj['matchTime'] = date;
      obj['leagueId'] = this.leagueId;
      // For ELITE only, API expects leagueType + subLeagueType
      const lt = String(this.LeagueType || '').toLowerCase();
      const slt = String(this.subLeagueType || this.storageService.getItem('playType') || '').toUpperCase();
      if (lt === 'eliteleague' || lt === 'elite') {
        obj['leagueType'] = 'ELITE';
        obj['subLeagueType'] = slt === 'KNOCKOUT' ? 'KNOCKOUT' : 'GROUPING_STAGE';
      }
      this.api
        .getData(this.api.apiUrl.teamMatchesOfGroup, obj)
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

  formatDate(timestamp: number): any {
    const date = new Date(timestamp);
    return this.datePipe.transform(date, 'EEEE, MMM dd, yyyy | h:mm a');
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
    //  this.getgamesList(this.groupId)
    // this.getgamesList()
    this.index = obj.idx;
  }
  detailsTab(tab: any) {
    if (tab == 'topRanking') {
      this.gettopRankings(localStorage.getItem('groupId'));
    }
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
    let obj = {};
    this.matchTime = this.datePipe.transform(event.start, 'yyyy-M-d');
    this.formattedDate = this.datePipe.transform(
      this.matchTime,
      'dd MMMM, yyyy'
    );
    obj['matchTime'] = this.datePipe.transform(event.start, 'yyyy-M-d');
    obj['groupId'] = localStorage.getItem('groupId') ? localStorage.getItem('groupId') : this.groupId;
    obj['leagueId'] = this.leagueId;
    // For ELITE only, API expects leagueType + subLeagueType
    const lt = String(this.LeagueType || '').toLowerCase();
    const slt = String(this.subLeagueType || this.storageService.getItem('playType') || '').toUpperCase();
    if (lt === 'eliteleague' || lt === 'elite') {
      obj['leagueType'] = 'ELITE';
      obj['subLeagueType'] = slt === 'KNOCKOUT' ? 'KNOCKOUT' : 'GROUPING_STAGE';
    }
    this.api.loaderOn(true);

    this.api
      .getData(this.api.apiUrl.teamMatchesOfGroup, obj)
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
              ...ele,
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
              ...ele,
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
              ...ele,
              formattedStartTime: this.formatDate(ele.startTime),
            })
          );
          this.completedMatches.forEach((obj, index) => {
            this.getRolAttendence('completed', obj._id, index)
          })
        }
      });
  }

  openSportsTypeModel(attendancePopup, teamMatchId: any, fieldInfo: any, gameStatus: any) {
    this.fieldInfo = fieldInfo;
    this.fieldInfo.gameStatus = gameStatus;
    this.teamMatchesId = teamMatchId
    this.api.showModal(attendancePopup, 'dialog-centered', true);
  }

  getRolAttendence(type: any, teamMatchesId: any, index: any) {
    let setElegibility: any = {};
    let isEligible: any = false;
    // for all roles we are checking attendance Eligibility from this api
    this.api.getData(this.api.apiUrl.userRoleAttendence, { teamMatchesId: teamMatchesId }).subscribe((resp) => {
      isEligible = true;
      setElegibility = resp.data;
      if (this.authuserData.role == 'worker' || this.authuserData.role == 'keeper') { // Only isMain: true worker/keeper will be able to mark the attendance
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
    const teamInfo = side === 'a' ? match?.teamId_a : match?.teamId_b;
    const participantInfo = side === 'a' ? match?.teamId_a_Info : match?.teamId_b_Info;
    const schoolInfo = side === 'a'
      ? (match?.teamId_a_SchoolInfo || teamInfo?.schoolId)
      : (match?.teamId_b_SchoolInfo || teamInfo?.schoolId);

    const candidates = [
      teamInfo?.eduAdminInfo,
      teamInfo?.educationAdminDetail,
      teamInfo?.educationAdminId,
      teamInfo?.userId?.educationAdminId,
      participantInfo?.eduAdminInfo,
      participantInfo?.educationAdminDetail,
      participantInfo?.educationAdminId,
      participantInfo?.userId?.educationAdminId,
      schoolInfo?.eduAdminInfo,
      schoolInfo?.educationAdminDetail,
      schoolInfo?.educationAdminId,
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

  isEliteLeagueContext(match?: any): boolean {
    const matchLeagueType = String(match?.leagueType || '').trim().toUpperCase();
    if (matchLeagueType) return matchLeagueType === 'ELITE';
    return this.LeagueType === 'eliteLeague';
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
