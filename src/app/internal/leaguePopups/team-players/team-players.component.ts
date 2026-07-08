import { Component, Input } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
@Component({
  selector: 'app-team-players',
  templateUrl: './team-players.component.html',
  styleUrls: ['./team-players.component.css']
})
export class TeamPlayersComponent {
  @Input() inputFromParent: any;
  infoData: any;
  LeagueType: any;
  subLeagueType: any;
  sportType: string = 'football';
  leagueId: any;
  userRole: string | null = null;
  constructor(
    private storageService: StorageService,
    public api: AuthService,
  ) {

  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');

    // Initialize league context so parent approval (approved icon) visibility works
    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.inputFromParent?.subLeagueType || this.storageService.getItem('playType');

    const user = this.storageService.getUser();
    this.userRole = user?.role || null;

    this.fetchLeagueIdFromLeagueDetail();
  }

  private fetchLeagueIdFromLeagueDetail(): void {
    const obj: any = {};
    const user = this.storageService.getUser();

    // Match leagueDetail query params: sportType, eduAdminId, subEducationAdminId, eduLevelId, gender
    obj.sportType = this.sportType || 'football';

    if (user?.educationAdminId?._id) {
      obj.eduAdminId = user.educationAdminId._id;
    }
    if (user?.subEducationAdminId?._id) {
      obj.subEducationAdminId = user.subEducationAdminId._id;
    }

    if (Array.isArray(user?.educationLevel) && user.educationLevel.length > 0) {
      const edu = user.educationLevel[0];
      obj.eduLevelId = typeof edu === 'string' ? edu : edu?._id;
    }

    obj.gender = (user?.gender || 'boy').toString().toLowerCase() === 'girl' ? 'girl' : 'boy';

    // Fetch current league details to get a reliable leagueId fallback
    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe(
      (res: any) => {
        if (res?.status === 200 && res.data) {
          this.leagueId = res.data._id || res.data.league?._id || null;
        }
      },
      () => { }
    );
  }

  showHideTopRankPlayerInfo(data: any[], index: number, playerId: string, action: 'open' | 'close') {
    let obj: any = {};
    obj.pageNo = 1;

    // Forcefully ensure leagueId is sent on API
    const leagueIdFromInput =
      this.inputFromParent?.leagueId ||
      this.inputFromParent?.league?._id ||
      this.inputFromParent?.league?._id ||
      this.inputFromParent?.leagueDetail?._id ||
      this.inputFromParent?.leagueDetails?._id;

    obj.leagueId = leagueIdFromInput || this.leagueId || '';

    obj.playerId = playerId;

    this.LeagueType = this.storageService.getItem('newleagugeType');
    this.subLeagueType = this.storageService.getItem('playType');

    if (!this.LeagueType && !this.subLeagueType) {
      obj.leagueType = 'GENERAL';
      obj.subLeagueType = 'GROUPING_STAGE';
    } else {
      if ((this.subLeagueType == 'general') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL';
        obj.subLeagueType = 'GROUPING_STAGE';
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }

      if ((this.subLeagueType == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
        obj.leagueType = 'GENERAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }

      if (this.LeagueType == 'regionalLeague') {
        obj.leagueType = 'REGIONAL';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }

      if ((this.subLeagueType == 'general') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE';
        obj.subLeagueType = 'GROUPING_STAGE';
      }

      if ((this.subLeagueType == 'FINAL_KNOCKOUT') && (this.LeagueType == 'eliteLeague')) {
        obj.leagueType = 'ELITE';
        obj.subLeagueType = 'FINAL_KNOCKOUT';
      }
    }

    if (action === 'open') {
      data.forEach((ele, i) => {
        if (index !== i) {
          ele.showMatchDetails = false;
        }
      });

      const isReplaced = data[index]?.isReplacedFrom === true;
      const basePlayer = isReplaced ? data[index]?.replacePlayerInfo?.[0]?.newPlayerDetails : data[index];

      localStorage.setItem(
        'topplayerName',
        this.api.currentLanguage === 'en'
          ? (basePlayer?.fullName || '')
          : (basePlayer?.arabicFullName || '')
      );
      localStorage.setItem(
        'topplayerprofileImage',
        basePlayer?.profileImage?.thumbnail || ''
      );
      localStorage.setItem(
        'topplayerGender',
        basePlayer?.gender || ''
      );

      this.api.getData(this.api.apiUrl.getTopRankingOfPlayers, obj).subscribe((res: any) => {
        if (res.status === 200) {
          this.infoData = res.data.data;
          data[index].showMatchDetails = !(data[index].showMatchDetails === true);
        }
      });
    } else if (action === 'close') {
      data.forEach((ele) => {
        ele.showMatchDetails = false;
      });
    }
  }

  /**
   * Get text direction for team name based on content
   */
  getTeamNameDirection(teamData: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamData) return 'auto';

    const teamName = teamData?.name;
    if (!teamName) {
      // Fallback: check if school has Arabic name
      const schoolInfo = teamData?.schoolDetail || teamData?.schoolId;
      const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    // Remove any leading/trailing whitespace
    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if team name contains ANY Arabic characters (not just first character)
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
    const schoolInfo = teamData?.schoolDetail || teamData?.schoolId;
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
   * Get text direction for school name based on content
   */
  getSchoolNameDirection(schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!schoolInfo) return 'auto';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return 'auto';

    const trimmedName = schoolName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if school name contains ANY Arabic characters
    const hasArabicChars = /[\u0600-\u06FF]/.test(trimmedName);

    if (hasArabicChars) {
      return 'rtl';
    }

    // Check if first character is English/Latin
    const firstChar = trimmedName.charAt(0);
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    return isLatinChar ? 'ltr' : 'auto';
  }

  /**
   * Get full school name for tooltip
   */
  getFullSchoolName(schoolInfo: any): string {
    if (!schoolInfo) return '--';
    return this.api.currentLanguage === 'en' ? (schoolInfo?.en || '--') : (schoolInfo?.ar || '--');
  }
}