import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-game-schedule',
  templateUrl: './game-schedule.component.html',
  styleUrls: ['./game-schedule.component.css']
})
export class GameScheduleComponent {
  sportType: string = 'football';
  leagueId: any;
  winners: string = '';
  allData: any;
  leagueData: any;
  authuserData: any;
  authuserData_id: any;
  schoolId: any;
  isActiveTabId: any = '';
  newleagugeType: any;
  leagueGender: any = '';
  playType: any;
  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute) {
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.winners = routeParams ? routeParams['winners'] : '';
    this.leagueGender = this.storageService.getItem('leagueGender');
  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    this.storageService.removeItem('groupId');
    this.authuserData = this.storageService.getItem('auth-user');
    this.authuserData = JSON.parse((this.authuserData))
    //this.schoolId = this.authuserData.schoolId._id
    this.newleagugeType = this.storageService.getItem('newleagugeType');
    this.playType = this.storageService.getItem('playType');
    this.getGameschedule();

  }

  getGameschedule() {
    let loggedInUser = this.storageService.getUser();
    this.storageService.removeItem('groups');

    let obj: any = {};
    obj['leagueId'] = this.leagueId
    obj.sportType = this.sportType;
    // if (this.api.constants.version == 'v2') {
    //   // obj.system = this.api.constants.system;
    //   // obj.subEduLevelId = loggedInUser.subEducationAdminId._id
    // }
    if (this.newleagugeType === 'generalLeague') {
      obj['leagueType'] = 'GENERAL'
    } else if (this.newleagugeType === 'eliteLeague') {
      obj['leagueType'] = 'ELITE'
    }
    this.api.getData(this.api.apiUrl.leagueGroups, obj).subscribe((res: any) => {
      this.allData = res.data;
      this.storageService.setItem('groups', JSON.stringify(this.allData));
    })
  }

  getGroupDetail(i, groupId) {
    localStorage.setItem('currentindex', i);
    localStorage.setItem('groupId', groupId._id);
    if (this.winners == 'winners') {
      this.router.navigate(['/groupDetail', this.leagueId, groupId._id, 'winners']);
    }
    else {
      this.router.navigate(['/groupDetail', this.leagueId, groupId._id]);
    }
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

}
