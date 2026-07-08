import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';

@Component({
  selector: 'app-individual-player-view-games-on-date',
  templateUrl: './view-games-on-date.component.html',
  styleUrls: ['./view-games-on-date.component.css']
})
export class IndividualPlayerViewGamesOnDateComponent implements OnInit, OnChanges {
  @Input() inputFromparent: any;
  @Input() sportType: any;
  @Input() scheduleDates: any;
  @Input() left: number = 0;
  @Input() top: number = 0;
  @Output() closeDateInfo = new EventEmitter<any>();
  upcomingMatches: any[] = [];
  pendingMatches: any[] = [];
  ongoingMatches: any[] = [];
  completedMatches: any[] = [];
  actualSportType: string = 'football'; // Get from storage

  ngOnInit(): void {
    this.syncSportType();
    this.processInputFromParent();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['inputFromparent'] || changes['sportType']) {
      this.syncSportType();
      this.processInputFromParent();
    }
  }

  private syncSportType(): void {
    if (!this.sportType) {
      this.actualSportType = this.storageService.getItem('type') || 'football';
    } else {
      this.actualSportType = this.sportType;
    }
  }

  /** `teamMatchesOfGroup` returns a flat list of matches; legacy home calendar used status buckets. */
  private isFlatMatchList(dataArray: any[]): boolean {
    if (!dataArray.length) {
      return false;
    }
    const first = dataArray[0];
    const bucketIds = ['Pending', 'Upcoming', 'Ongoing', 'Completed'];
    if (first && bucketIds.includes(first._id) && Array.isArray(first.data)) {
      return false;
    }
    return true;
  }

  processInputFromParent(): void {
    this.pendingMatches = [];
    this.upcomingMatches = [];
    this.ongoingMatches = [];
    this.completedMatches = [];

    if (!this.inputFromparent) {
      return;
    }

    const dataArray = Array.isArray(this.inputFromparent) ? this.inputFromparent : [this.inputFromparent];

    if (this.isFlatMatchList(dataArray)) {
      const rows = dataArray.map((ele: any) => ({
        ...ele,
        formattedStartTime: this.formatDate(ele?.startTime || ele?.startDateTimeMilli),
      }));
      this.pendingMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'pending');
      this.upcomingMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'upcoming');
      this.ongoingMatches = rows.filter((m: any) => String(m?.status || '').toLowerCase() === 'ongoing');
      this.completedMatches = rows.filter((m: any) => {
        const s = String(m?.status || '').toLowerCase();
        return s === 'completed' || s === 'past';
      });
      return;
    }

    const pendingMatchId = 'Pending';
    const upcomingMatchId = 'Upcoming';
    const ongoingMatchId = 'Ongoing';
    const completedMatchId = 'Completed';

    const pendingMatchObj = dataArray.find((item: any) => item._id === pendingMatchId);
    const upcomingMatchObj = dataArray.find((item: any) => item._id === upcomingMatchId);
    const ongoingMatchObj = dataArray.find((item: any) => item._id === ongoingMatchId);
    const completedMatchObj = dataArray.find((item: any) => item._id === completedMatchId);

    if (pendingMatchObj && pendingMatchObj.data && Array.isArray(pendingMatchObj.data)) {
      this.pendingMatches = pendingMatchObj.data.map((ele: any) => ({
        ...ele,
        formattedStartTime: this.formatDate(ele.matchDetail?.startTime || ele.startDateTimeMilli || ele.startTime),
      }));
    }

    if (upcomingMatchObj && upcomingMatchObj.data && Array.isArray(upcomingMatchObj.data)) {
      this.upcomingMatches = upcomingMatchObj.data.map((ele: any) => ({
        ...ele,
        formattedStartTime: this.formatDate(ele.matchDetail?.startTime || ele.startDateTimeMilli || ele.startTime),
      }));
    }

    if (ongoingMatchObj && ongoingMatchObj.data && Array.isArray(ongoingMatchObj.data)) {
      this.ongoingMatches = ongoingMatchObj.data.map((ele: any) => ({
        ...ele,
        formattedStartTime: this.formatDate(ele.matchDetail?.startTime || ele.startDateTimeMilli || ele.startTime),
      }));
    }

    if (completedMatchObj && completedMatchObj.data && Array.isArray(completedMatchObj.data)) {
      this.completedMatches = completedMatchObj.data.map((ele: any) => ({
        ...ele,
        formattedStartTime: this.formatDate(ele.matchDetail?.startTime || ele.startDateTimeMilli || ele.startTime),
      }));
    }
  }

  closePopup() {
    let obj: any = {};
    this.closeDateInfo.emit(obj);
  }

  constructor(public api: AuthService, private datePipe: DatePipe, private storageService: StorageService) { }

  /** Athletic `teamMatchesOfGroup` rows: list players for the popup. */
  getAthleticMatchPlayersForPopup(match: any): any[] {
    return Array.isArray(match?.players) && match.players.length > 0 ? match.players : [];
  }

  getAthleticPopupPlayerName(player: any): string {
    const d = player?.playerDetail;
    if (!d) {
      return '--';
    }
    return this.api.currentLanguage === 'en'
      ? d.fullName || d.arabicFullName || '--'
      : d.arabicFullName || d.fullName || '--';
  }

  /** Secondary line: Arabic school name as in design; falls back to EN. */
  getAthleticPopupPlayerSchool(player: any): string {
    const ar = player?.schoolDetail?.ar;
    const en = player?.schoolDetail?.en;
    return ar || en || '--';
  }

  formatDate(timestamp: number): any {
    if (!timestamp) return '--';
    const date = new Date(timestamp);
    return this.datePipe.transform(date, 'EEEE, MMM dd, yyyy | h:mm a');
  }

  // For athletic: single player
  getPlayerName(data: any): string {
    if (this.actualSportType === 'athletic') {
      // Support multiple possible locations for player detail in the API response
      const playerDetail =
        data?.singlePlayerDetail ||
        data?.playerADetail ||
        data?.matchDetail?.playerADetail;

      if (playerDetail) {
        return this.api.currentLanguage === 'en'
          ? (playerDetail.fullName || '')
          : (playerDetail.arabicFullName || playerDetail.fullName || '');
      }
    }
    return '--';
  }

  // For athletic: single player school
  getPlayerSchool(data: any): string {
    if (this.actualSportType === 'athletic') {
      if (data?.subEducationAdminDetail) {
        return this.api.currentLanguage === 'en'
          ? data.subEducationAdminDetail.en
          : data.subEducationAdminDetail.ar;
      } else if (data?.educationAdminDetail) {
        return this.api.currentLanguage === 'en'
          ? data.educationAdminDetail.en
          : data.educationAdminDetail.ar;
      }
    }
    return '--';
  }

  // For taekwondo: Player A name
  getPlayerAName(data: any): string {
    if (this.actualSportType === 'taekwondo' && data?.playerADetail) {
      return this.api.currentLanguage === 'en'
        ? data.playerADetail.fullName
        : data.playerADetail.arabicFullName;
    }
    return '--';
  }

  // For taekwondo: Player B name
  getPlayerBName(data: any): string {
    if (this.actualSportType === 'taekwondo' && data?.playerBDetail) {
      return this.api.currentLanguage === 'en'
        ? data.playerBDetail.fullName
        : data.playerBDetail.arabicFullName;
    }
    return '--';
  }

  // For taekwondo: Player A school
  getPlayerASchool(data: any): string {
    if (this.actualSportType === 'taekwondo') {
      const schoolInfo = data?.playerADetail?.schoolInfo;
      const schoolInfoName =
        (this.api.currentLanguage === 'ar'
          ? (schoolInfo?.ar || schoolInfo?.en)
          : (schoolInfo?.en || schoolInfo?.ar)) ||
        schoolInfo?.name ||
        schoolInfo?.schoolName;
      const directSchool =
        data?.playerASchool ||
        data?.matchDetail?.playerASchool ||
        schoolInfoName ||
        data?.playerADetail?.schoolName ||
        data?.playerADetail?.school ||
        data?.playerADetail?.schoolNameEn ||
        data?.playerADetail?.schoolNameAr;
      if (directSchool) {
        return directSchool;
      }
      // if (data?.subEducationAdminDetail) {
      //   return this.api.currentLanguage === 'en'
      //     ? data.subEducationAdminDetail.en
      //     : data.subEducationAdminDetail.ar;
      // } else if (data?.educationAdminDetail) {
      //   return this.api.currentLanguage === 'en'
      //     ? data.educationAdminDetail.en
      //     : data.educationAdminDetail.ar;
      // }
    }
    return '--';
  }

  // For taekwondo: Player B school
  getPlayerBSchool(data: any): string {
    if (this.actualSportType === 'taekwondo') {
      const schoolInfo = data?.playerBDetail?.schoolInfo;
      const schoolInfoName =
        (this.api.currentLanguage === 'ar'
          ? (schoolInfo?.ar || schoolInfo?.en)
          : (schoolInfo?.en || schoolInfo?.ar)) ||
        schoolInfo?.name ||
        schoolInfo?.schoolName;
      const directSchool =
        data?.playerBSchool ||
        data?.matchDetail?.playerBSchool ||
        schoolInfoName ||
        data?.playerBDetail?.schoolName ||
        data?.playerBDetail?.school ||
        data?.playerBDetail?.schoolNameEn ||
        data?.playerBDetail?.schoolNameAr;
      if (directSchool) {
        return directSchool;
      }
      // if (data?.subEducationAdminDetail) {
      //   return this.api.currentLanguage === 'en'
      //     ? data.subEducationAdminDetail.en
      //     : data.subEducationAdminDetail.ar;
      // } else if (data?.educationAdminDetail) {
      //   return this.api.currentLanguage === 'en'
      //     ? data.educationAdminDetail.en
      //     : data.educationAdminDetail.ar;
      // }
    }
    return '--';
  }

  // Get score for taekwondo (if available)
  getTaekwondoScore(data: any): string {
    if (this.actualSportType === 'taekwondo' && data?.matchDetail) {
      const playerAScore = data.matchDetail.playerA_score || 0;
      const playerBScore = data.matchDetail.playerB_score || 0;
      return `${playerAScore} - ${playerBScore}`;
    }
    return '0 - 0';
  }

  /** Taekwondo calendar popup: same duration format as main game card (e.g. 0:6 + Mins). */
  getTaekwondoDurationDisplay(match: any): string {
    const duration = Number(match?.duration || match?.matchDetail?.duration || 0);
    if (!Number.isFinite(duration) || duration <= 0) return '';
    const hours = Math.floor(duration / 3600000);
    const mins = Math.floor((duration % 3600000) / 60000);
    return `${hours}:${mins}`;
  }

  getLocation(data: any): string {
    if (this.actualSportType === 'taekwondo') {
      if (data?.cityInfo) {
        return this.api.currentLanguage === 'en'
          ? (data.cityInfo.en || data.cityInfo.ar || 'Riyadh')
          : (data.cityInfo.ar || data.cityInfo.en || 'الرياض');
      }
      return this.api.currentLanguage === 'en' ? 'Riyadh' : 'الرياض';
    }

    if (data?.subEducationAdminDetail) {
      return this.api.currentLanguage === 'en'
        ? data.subEducationAdminDetail.en
        : data.subEducationAdminDetail.ar;
    } else if (data?.educationAdminDetail) {
      return this.api.currentLanguage === 'en'
        ? data.educationAdminDetail.en
        : data.educationAdminDetail.ar;
    } else if (data?.cityInfo) {
      return this.api.currentLanguage === 'en'
        ? (data.cityInfo.en || data.cityInfo.ar || '--')
        : (data.cityInfo.ar || data.cityInfo.en || '--');
    }
    return '--';
  }

  getSportInfo(data: any): string {
    if (data?.matchDetail) {
      const sportName = data.matchDetail.sportName || '';
      const trackCategory = data.matchDetail.trackCategory || '';
      if (sportName && trackCategory) {
        return `${sportName} - ${trackCategory} M`;
      } else if (sportName) {
        return sportName;
      }
    }
    return '--';
  }
}

