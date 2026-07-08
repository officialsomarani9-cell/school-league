import { Component } from '@angular/core';
import { AuthService } from '../../../../../_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGrigPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { MapsAPILoader } from '@agm/core';
import { take } from 'rxjs/operators';
declare var jQuery: any;

@Component({
  selector: 'app-knockout-stage',
  templateUrl: './knockout-stage.component.html',
  styleUrls: ['./knockout-stage.component.css']
})
export class KnockoutStageComponent {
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
  /** Team players modal: do not open again until it is closed */
  teamPlayersModalOpen = false;
  teamPlayersModalInProgress = false;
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
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const formattedDate = `${year}-${month}-${day}`;
      const foundItem = this.allDateOriinal.find(
        (item) => item.startDate === formattedDate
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
  getscheduleDates(groupId: any, date?: any) {
    let obj = {};
    obj['roundId'] = this.round_id;
    obj['sportType'] = this.sportType
    obj['leagueId'] = this.leagueId;
    // scheduleDatesKnockout: send leagueType/subLeagueType ONLY for ELITE
    if (this.newleagugeType == 'eliteLeague') {
      obj['leagueType'] = 'ELITE';
      // Elite knockout uses KNOCKOUT (not FINAL_KNOCKOUT). Fallback to KNOCKOUT when playType is legacy.
      obj['subLeagueType'] = (this.playType == 'KNOCKOUT') ? 'KNOCKOUT' : 'KNOCKOUT';
    }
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
      else if (this.playType == 'KNOCKOUT' && this.newleagugeType == 'regionalLeague') {
        obj['leagueType'] = 'REGIONAL';
        obj['subLeagueType'] = 'KNOCKOUT';
      }
      else if ((this.playType == 'KNOCKOUT' || this.playType == 'FINAL_KNOCKOUT') && this.newleagugeType == 'eliteLeague') {
        obj['leagueType'] = 'ELITE';
        obj['subLeagueType'] = 'KNOCKOUT';
      }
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
                ...ele,
                formattedStartTime: this.formatDate(ele.startTime),
              })
            );
          }

          if (this.upcomingMatches.length > 0) {
            this.upcomingMatches = this.upcomingMatches[0].teamMatches.map(
              (ele) => ({
                ...ele,
                formattedStartTime: this.formatDate(ele.startTime),
              })
            );
          }

          if (this.completedMatches.length > 0) {
            this.completedMatches = this.completedMatches[0].teamMatches.map(
              (ele) => ({
                ...ele,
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
      else if (this.playType == 'KNOCKOUT' && this.newleagugeType == 'regionalLeague') {
        obj['leagueType'] = 'REGIONAL';
        obj['subLeagueType'] = 'KNOCKOUT';
      }
      else if (this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'eliteLeague') {
        obj['leagueType'] = 'ELITE';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
      }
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

  formatDate(timestamp: number | null | undefined): string {
    if (timestamp == null || timestamp === undefined || (typeof timestamp === 'number' && (isNaN(timestamp) || timestamp <= 0))) {
      return '--';
    }
    const date = new Date(timestamp);
    return this.datePipe.transform(date, 'EEEE, MMM dd, yyyy | h:mm a') ?? '--';
  }

  formatDurationMs(durationMs: any): string {
    const ms = Number(durationMs);
    if (!isFinite(ms) || ms <= 0) return '--:--';
    const totalMinutes = Math.floor(ms / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const mm = String(minutes).padStart(2, '0');
    return `${hours}:${mm}`;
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
      this.round_id ? this.getwinnerData(this.round_id) : '';
    }
    this.getscheduleDates(this.groupId);
    //  this.getgamesList(this.groupId)
    // this.getgamesList()
    this.index = obj?.idx ? obj.idx : 0;

  }
  detailsTab(tab: any) {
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
      this.round_id ? this.getwinnerData(this.round_id) : '';
    }
  }

  getwinnerData(id) {

    let obj = {};
    obj['roundId'] = this.round_id;
    obj['leagueId'] = this.leagueId;
    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.getTeamWinnersMatchesKnockout, obj)
      .subscribe((res: any) => {
        const data = res.data || [];
        this.allwinnerData = data.map((ele: any) => {
          const isBye = !ele.teamId_b_Info && !ele.teamId_b;
          return {
            ...ele,
            formattedStartTime: ele.startTime != null && ele.startTime !== undefined && !isNaN(Number(ele.startTime)) && Number(ele.startTime) > 0
              ? this.formatDate(ele.startTime)
              : '--',
            isBye: !!isBye,
          };
        });
      });
  }
  gettopRankings(id) {
    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.topRankingKnockout + '/' + id, {})
      .subscribe((res: any) => {
        this.alltoprankingData = res.data;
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
    else if (this.playType == 'KNOCKOUT' && this.newleagugeType == 'regionalLeague') {
      obj['leagueType'] = 'REGIONAL';
      obj['subLeagueType'] = 'KNOCKOUT';
    }
    else if ((this.playType == 'KNOCKOUT' || this.playType == 'FINAL_KNOCKOUT') && this.newleagugeType == 'eliteLeague') {
      obj['leagueType'] = 'ELITE';
      obj['subLeagueType'] = 'KNOCKOUT';
    }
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
            this.checkNextStage(obj._id, index);
          })
        }
      });
  }

  checkNextStage(id: any, idx: any) {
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
    let loggedInUser = this.storageService.getUser();
    let obj: any = {};
    obj['leagueId'] = this.leagueId
    // Send leagueType/subLeagueType only for ELITE (GROUPING_STAGE / KNOCKOUT only)
    if (this.newleagugeType == 'eliteLeague') {
      obj['leagueType'] = 'ELITE';
      obj['subLeagueType'] = 'KNOCKOUT';
    }
    obj['sportType'] = this.sportType;
    this.api.getData(this.api.apiUrl.leagueGroupsKnockout, obj).subscribe((res: any) => {
      this.allData = res.data.rounds;
      this.allRounds = this.allData;
      if (res.data.rounds.length > 0) {
        this.finalRoundId = this.allData[res.data.rounds.length - 1]._id;
        this.round_id = !this.round_id ? res.data.rounds[0]._id : this.storageService.getItem('groupId');
        this.storageService.setItem('rounds', JSON.stringify(this.allData));
        this.storageService.setItem('round_id', this.round_id)
      }
      this.getscheduleDates(this.leagueId);
    })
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

  openViewMapLocation(template: any, data?: any) {
    if (data) {
      this.groupArrangementData = data;
    } else if (!data) {
      this.groupArrangementData = '';
    }
    this.api.showModal(template, 'xl playerteam_pop dialog-centered', true);
  }

  /**
   * Returns volleyball set scores for display (one line per set).
   * Only for sportType === 'volleyball'. Each completed set: { teamA, teamB }.
   */
  getVolleyballSetScores(data: any): Array<{ teamA: number; teamB: number }> {
    if (!data?.volleyball_results || this.sportType !== 'volleyball') {
      return [];
    }
    const scores: Array<{ teamA: number; teamB: number }> = [];
    const sets = [
      data.volleyball_results?.result_a,
      data.volleyball_results?.result_b,
      data.volleyball_results?.result_c
    ];
    for (const s of sets) {
      if (s?.isResultAdded) {
        scores.push({
          teamA: s.teamId_a_count ?? 0,
          teamB: s.teamId_b_count ?? 0
        });
      }
    }
    return scores;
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

  shouldUseRegionalFootballResultLogic(match: any): boolean {
    const isFootball = String(this.sportType || '').toLowerCase() === 'football';
    const fromRoute = String(this.newleagugeType || '').toLowerCase() === 'regionalleague';
    const fromMatch = String(match?.leagueType || '').toUpperCase() === 'REGIONAL';
    return isFootball && (fromRoute || fromMatch);
  }

  getRegionalFootballCenterText(match: any): string {
    if (!this.shouldUseRegionalFootballResultLogic(match)) {
      return '--:--';
    }
    const status = String(match?.resultStatus || '').toUpperCase();
    if (status === 'APPROVED') {
      return `${match?.teamId_a_count ?? 0}-${match?.teamId_b_count ?? 0}`;
    }
    if (match?.resultStatus) {
      return String(match.resultStatus);
    }
    return 'VS';
  }

  private normalizeMatchId(value: any): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string' || typeof value === 'number') {
      return String(value).trim().toLowerCase();
    }
    const candidate = value?._id || value?.id || value?.$oid || value?.oid || '';
    return String(candidate).trim().toLowerCase();
  }

  isWinnerTeam(match: any, side: 'a' | 'b'): boolean {
    // Apply normalized winner matching only for regional football view.
    // Keep legacy matching for all other flows.
    if (!this.shouldUseRegionalFootballResultLogic(match)) {
      const lead = match?.lead;
      const team = side === 'a' ? match?.teamId_a : match?.teamId_b;
      const teamInfo = side === 'a' ? match?.teamId_a_Info?._id : match?.teamId_b_Info?._id;
      return lead === team || lead === teamInfo;
    }

    const leadId = this.normalizeMatchId(match?.lead);
    if (!leadId) return false;
    const teamId = side === 'a'
      ? this.normalizeMatchId(match?.teamId_a)
      : this.normalizeMatchId(match?.teamId_b);
    const teamInfoId = side === 'a'
      ? this.normalizeMatchId(match?.teamId_a_Info?._id)
      : this.normalizeMatchId(match?.teamId_b_Info?._id);
    return leadId === teamId || leadId === teamInfoId;
  }

  isApprovedResultStatus(match: any): boolean {
    // Normalize status only for regional football; keep old check elsewhere.
    if (this.shouldUseRegionalFootballResultLogic(match)) {
      return String(match?.resultStatus || '').trim().toUpperCase() === 'APPROVED';
    }
    return match?.resultStatus === 'Approved';
  }
}
