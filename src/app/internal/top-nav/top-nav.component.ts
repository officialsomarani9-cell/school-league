import { Component, VERSION, Inject, ChangeDetectorRef } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { TranslateService } from '@ngx-translate/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { smoothlyMenu } from '../../app.helpers';
import { Router } from '@angular/router';
import { TableCommonModel } from '../../shared/models/table.common.model';
declare const jQuery: any;
@Component({
  selector: 'app-top-nav',
  templateUrl: './top-nav.component.html',
  styleUrls: ['./top-nav.component.css']
})
export class TopNavComponent {
  sportType: string = '';
  myModel;
  user: any;
  leagueId: any;
  pageType: any;
  expanded: boolean = false;
  role: string = '';
  gender: string = '';
  isLoggedIn = false;
  showAdminBoard = false;
  showModeratorBoard = false;
  username?: string;
  type?: string;
  timeout: number;
  notiType = 'all';
  totalNotfications = 0;
  isOpen: boolean = false;
  public sportTypeName: any;
  private storageCheckInterval: any;
  eliteMatchCommissionerContext: boolean = false;
  constructor(
    @Inject(DOCUMENT) private document: Document,
    private storageService: StorageService,
    public api: AuthService,
    public router: Router,
    public translate: TranslateService,
    private cdr: ChangeDetectorRef
  ) {
    this.myModel = new TableCommonModel();
    /*translate.addLangs(['en', 'ar']);
    translate.setDefaultLang('en');*/
  }

  ngOnInit(): void {
    this.document.body.classList.add('hideSidebar');
    this.isLoggedIn = this.storageService.isLoggedIn();
    this.updateSportType();
    if (this.isLoggedIn) {
      this.loadUserData();
      if (this.isLoggedIn) {
        this.getAllNotifications();
      }
    }
    // Listen for profile update events
    this.setupProfileUpdateListener();
    // Listen for sport type changes
    this.setupSportTypeListener();
    // Listen for elite commissioner context changes (My Activities ELITE only)
    window.addEventListener('eliteMatchCommissionerContextChanged', this.onEliteCommissionerContextChanged);
    this.updateEliteCommissionerContext();
  }

  updateSportType(): void {
    const storedType = this.storageService.getItem('type');
    const normalizedType = storedType ? (typeof storedType === 'string' ? storedType.toLowerCase() : storedType) : 'football';
    if (this.sportType !== normalizedType) {
      this.sportType = normalizedType;
      this.getSportType();
      this.cdr.detectChanges();
    }
  }

  setupSportTypeListener(): void {
    // Listen for custom event when sport type changes
    window.addEventListener('sportTypeChanged', this.onSportTypeChanged);
    
    // Also check storage periodically as a fallback
    this.storageCheckInterval = setInterval(() => {
      this.updateSportType();
    }, 500);
  }

  private onSportTypeChanged = () => {
    this.updateSportType();
  };

  loadUserData(): void {
    this.user = this.storageService.getUser();
    if (this.user) {
      this.role = this.user.role;
      this.gender = this.user.gender;
      this.username = this.user.firstName;
    }
  }

  private profileUpdateHandler = () => {
    this.refreshUserData();
  };

  private storageChangeHandler = () => {
    this.refreshUserData();
  };

  setupProfileUpdateListener(): void {
    // Listen for custom event when profile is updated
    window.addEventListener('profileUpdated', this.profileUpdateHandler);
    
    // Also listen to storage changes as a fallback
    window.addEventListener('storage', this.storageChangeHandler);
  }

  refreshUserData(): void {
    // Refresh user data from storage
    this.loadUserData();
    this.updateEliteCommissionerContext();
  }

  private onEliteCommissionerContextChanged = () => {
    this.updateEliteCommissionerContext();
  };

  private updateEliteCommissionerContext(): void {
    try {
      this.eliteMatchCommissionerContext = localStorage.getItem('eliteMatchCommissionerContext') === 'true';
      this.cdr.detectChanges();
    } catch {
      this.eliteMatchCommissionerContext = false;
    }
  }

  switchLang(lang: string) {
    this.translate.use(lang);
    this.api.changeLanguage(lang);
    this.getSportType();
  }
  getSportType(){
    // Normalize sportType to lowercase for consistent matching
    const normalizedType = this.sportType ? this.sportType.toLowerCase() : 'football';
    switch (normalizedType) {
      case 'football':
        this.sportTypeName = this.api.currentLanguage == 'en' ? "Football for" : "كرة القدم لـ";
        break;
      case 'handball':
        this.sportTypeName = this.api.currentLanguage == 'en' ? "Handball for" : "كرة اليد ل";
        break;
      case 'volleyball':
        this.sportTypeName = this.api.currentLanguage == 'en' ? "Vollyball for" : "الكرة الطائرة ل";
        break;
      case 'basketball':
        this.sportTypeName = this.api.currentLanguage == 'en' ? "Basketball for" : "كرة السلة ل";
        break;
      default:
        this.sportTypeName = '';  // optional: default value
    }
  }

  expandSidebar() {
    this.expanded = this.expanded == true ? false : true;
    if (this.expanded == true) {
      this.document.body.classList.remove('hideSidebar');
      this.document.body.classList.add('showSidebar');
    }
    else {
      this.document.body.classList.remove('showSidebar');
      this.document.body.classList.add('hideSidebar');
    }
    smoothlyMenu();
  }

  logout(): void {
    let obj: any = {};
    this.api.getData(this.api.apiUrl.logout, obj).subscribe((res: any) => {
      if (res.status === 200) {
        jQuery('body').removeClass('disable');
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.api.clearStorage();
      }
    },
      (error) => {
      });
  }

  openNotificationDialog(template: any) {
    this.totalNotfications = 0;
    this.myModel.currentPage = 1;
    this.isOpen = true;
    this.getList('all');
    this.api.showModal(template, 'notificationModel');
    jQuery('.fade').addClass('custom-class modalblock');
  }

  hideModal() {
    this.isOpen = false;
    this.api.hideModal();
    jQuery('.fade').removeClass('custom-class');
  }

  getAllNotifications() {
    this.timeout = setTimeout(() => {
      if (this.user) {
        this.getUnreadNotificationsCount();
      }
      this.getAllNotifications();
    }, 9000);
  }

  getUnreadNotificationsCount() {
    //this.totalNotfications = 0;
    //this.notiType = type;
    if (this.isLoggedIn) {
      let obj: any = {};
      obj.userId = this.user._id;
      obj.sportType = this.sportType;
      if (this.user) {
        this.api.getData(this.api.apiUrl.notificationsCount, obj).subscribe((res: any) => {
          if (res.status === 200) {
            this.totalNotfications = res.data.count;
          }
        });
      }
    }
  }
  getList(type: any) {
    this.notiType = type;
    let obj: any = {};
    obj.pageNo = this.myModel.currentPage;
    obj.sportType = this.sportType;
    if (type == 'unread') {
      obj.readStatus = true;
    }
    this.api.getData(this.api.apiUrl.notifications, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.myModel.allData = res.data.data;
        this.myModel.totalItems = res.data.total;
        this.totalNotfications = res.data.count;
      }
    });
  }

  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    this.getList(this.notiType);
  }

  timeDiff(timestamp) {
    let a = new Date().getTime();
    let b = new Date(timestamp).getTime();
    let diff: any = {};

    diff.milliseconds = a > b ? a % b : b % a;
    diff.seconds = diff.milliseconds / 1000;
    diff.minutes = diff.seconds / 60;
    diff.hours = diff.minutes / 60;
    diff.days = diff.hours / 24;
    diff.weeks = diff.days / 7;

    let obj: any = {};
    if (parseInt(diff.minutes) > 0 && parseInt(diff.minutes) <= 60 && parseInt(diff.hours) == 0) {
      obj.duration = parseInt(diff.minutes);
      obj.type = this.api.currentLanguage == 'en' ? 'minutes' : 'دقيقة';
    }
    else if (parseInt(diff.hours) > 0 && parseInt(diff.days) == 0) {
      obj.duration = parseInt(diff.hours);
      obj.type = this.api.currentLanguage == 'en' ? 'hours' : 'ساعة';
    }
    else if (parseInt(diff.days) > 0) {
      obj.duration = parseInt(diff.days);
      obj.type = this.api.currentLanguage == 'en' ? 'days' : 'يوم';
    }
    return obj;
  }

  onNotificationClick(data: any) {
    // if(this.leagueId == data.leagueId && this.pageType == data.type) {
    //   window.location.reload();
    // }
    // if(data.type == 'GROUPS_MANAGED' && data.clickable == true) {
    //   this.leagueId = data.leagueId;
    //   this.pageType = data.type;
    //   this.api.hideModal();
    //   this.api.navigate('/gamesDetails', data.leagueId);
    // }
    // if(data.type == 'UPDATED_LEAGUE' && data.clickable == true) {
    //   this.leagueId = data.leagueId;
    //   this.pageType = data.type;
    //   this.api.hideModal();
    //   this.api.navigate('/leagueDetails', data.leagueId);
    // }
    // if(data.type == 'GAME_SCHEDULE' && data.clickable == true) {
    //   this.leagueId = data.leagueId;
    //   this.pageType = data.type;
    //   this.api.hideModal();
    //   this.api.navigate('/gamesDetails', data.leagueId);
    // }
    if(data.type !='groupMatchTeamTie'){
      if (data.leagueType == 'GENERAL' && data.subLeagueType == 'GROUPING_STAGE') {
        this.api.hideModal();
        this.api.navigate(`/groupDetail/${data.leagueId}/${data.groupId}`);
      }
  
      if (data.leagueType == 'GENERAL' && data.subLeagueType == 'FINAL_KNOCKOUT') {
        this.api.hideModal();
        this.api.navigate('/knockoutStage/general', data.leagueId);
      }
  
      if (data.leagueType == 'GENERAL' && data.subLeagueType == 'FINAL_KNOCKOUT') {
        this.api.hideModal();
        this.api.navigate('/knockoutStage/general', data.leagueId);
      }
  
      if (data.leagueType == 'REGIONAL' && data.subLeagueType == 'FINAL_KNOCKOUT') {
        this.api.hideModal();
        this.api.navigate('/knockoutStage/general', data.leagueId);
      }
      if (data.leagueType == 'ELITE' && data.subLeagueType == 'GROUPING_STAGE') {
        this.api.hideModal();
        this.api.navigate(`/groupDetail/${data.leagueId}/${data.groupId}`);
      }
  
      if (data.leagueType == 'ELITE' && data.subLeagueType == 'FINAL_KNOCKOUT') {
        this.api.hideModal();
        this.api.navigate('/knockoutStage/general', data.leagueId);
      }
    }

  }

  ngOnDestroy(): void {
    clearTimeout(this.timeout);
    // Remove event listeners to prevent memory leaks
    window.removeEventListener('profileUpdated', this.profileUpdateHandler);
    window.removeEventListener('storage', this.storageChangeHandler);
    window.removeEventListener('sportTypeChanged', this.onSportTypeChanged);
    window.removeEventListener('eliteMatchCommissionerContextChanged', this.onEliteCommissionerContextChanged);
    if (this.storageCheckInterval) {
      clearInterval(this.storageCheckInterval);
    }
  }
}