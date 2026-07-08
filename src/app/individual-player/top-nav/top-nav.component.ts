import { Component, Inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { smoothlyMenu } from '../../app.helpers';
import { Router, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { PaginationModule } from 'ngx-bootstrap/pagination';
import { TableCommonModel } from '../../shared/models/table.common.model';

declare const jQuery: any;

@Component({
  selector: 'app-individual-player-top-nav',
  templateUrl: './top-nav.component.html',
  styleUrls: ['./top-nav.component.css'],
  standalone: true,
  imports: [CommonModule, TranslateModule, PaginationModule]
})
export class IndividualPlayerTopNavComponent implements OnInit, OnDestroy {
  sportType: string = '';
  user: any;
  expanded: boolean = false;
  isLoggedIn = false;
  username?: string;
  public sportTypeName: any;
  authType: any;
  role_type: any;
  userRole: any;

  myModel;
  leagueId: any;
  pageType: any;
  role: string = '';
  gender: string = '';
  showAdminBoard = false;
  showModeratorBoard = false;
  type?: string;
  timeout: number;
  notiType = 'all';
  totalNotfications = 0;
  isOpen: boolean = false;
  private subscriptions: Subscription[] = [];
  private lastCheckedSportType: string = '';
  private sportTypeCheckInterval: any;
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
    this.authType = JSON.parse(this.storageService.getItem("auth-user"));
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
    console.log('userRole', this.userRole);
  }

  ngOnInit(): void {
    this.document.body.classList.add('hideSidebar');
    this.isLoggedIn = this.storageService.isLoggedIn();
    this.updateSportType();
    
    // Subscribe to router events to check sport type on navigation
    const routerSub = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.updateSportType();
      });
    this.subscriptions.push(routerSub);
    
    // Also check periodically (every 1 second) for storage changes
    this.sportTypeCheckInterval = setInterval(() => {
      this.updateSportType();
    }, 1000);
    
    if (this.isLoggedIn) {
      this.loadUserData();
      this.getProfile();
      this.getAllNotifications();
    }
    this.setupProfileUpdateListener();
    window.addEventListener('sportTypeChanged', this.onSportTypeChanged);
    window.addEventListener('eliteMatchCommissionerContextChanged', this.onEliteCommissionerContextChanged);
    this.updateEliteCommissionerContext();
  }

  private onSportTypeChanged = () => {
    this.updateSportType();
  };

  loadUserData(): void {
    this.user = this.storageService.getUser();
    if (this.user) {
      this.username = `${this.user.firstName || ''} ${this.user.lastName || ''}`.trim() || 'Player';
      this.role = this.user.role;
      this.gender = this.user.gender;
    }
  }

  getProfile(): void {
    let obj: any = {};

    const apiUrl = this.api.getProfileApiUrl(this.user);

    this.api.getData(apiUrl, obj).subscribe((res: any) => {
      if (res.status === 200) {
        // Preserve authentication token and other critical auth fields when updating user data
        const currentUser = this.storageService.getUser();
        const updatedUserData = {
          ...res.data,
          // Preserve accessToken and other auth-related fields from current user
          accessToken: res.data.accessToken || currentUser?.accessToken,
          refreshToken: res.data.refreshToken || currentUser?.refreshToken,
          scope: res.data.scope || currentUser?.scope
        };
        this.storageService.saveUser(updatedUserData);
        this.api.syncSportTypeFromUser(updatedUserData);
        this.user = updatedUserData;
        this.updateSportType();
        if (this.user) {
          this.username = `${this.user.firstName || ''} ${this.user.lastName || ''}`.trim() || 'Player';
          this.getUnreadNotificationsCount();
        }
      }
    });
  }

  setupProfileUpdateListener(): void {
    window.addEventListener('profileUpdated', this.profileUpdateHandler);
    window.addEventListener('storage', this.storageChangeHandler);
  }

  switchLang(lang: string) {
    this.translate.use(lang);
    this.api.changeLanguage(lang);
    this.getSportType();
  }

  getSportType() {
    switch (this.sportType) {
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
      case 'athletic':
        this.sportTypeName = this.api.currentLanguage == 'en' ? "Athletic for" : "العاب القوى ل";
        break;
      case 'taekwondo':
        this.sportTypeName = this.api.currentLanguage == 'en' ? "Taekwondo for" : "التايواندو ل";
        break;
      default:
        this.sportTypeName = '';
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

  ngOnDestroy(): void {
    clearTimeout(this.timeout);
    this.subscriptions.forEach(s => s.unsubscribe());
    if (this.sportTypeCheckInterval) {
      clearInterval(this.sportTypeCheckInterval);
    }
    // Remove event listeners to prevent memory leaks
    window.removeEventListener('profileUpdated', this.profileUpdateHandler);
    window.removeEventListener('storage', this.storageChangeHandler);
    window.removeEventListener('sportTypeChanged', this.onSportTypeChanged);
    window.removeEventListener('eliteMatchCommissionerContextChanged', this.onEliteCommissionerContextChanged);
  }
  
  private profileUpdateHandler = () => {
    this.refreshUserData();
  };

  private storageChangeHandler = () => {
    this.refreshUserData();
  };
  
  refreshUserData(): void {
    this.loadUserData();
    this.updateEliteCommissionerContext();
    if (this.isLoggedIn && this.user) {
      this.getUnreadNotificationsCount();
    }
  }

  private onEliteCommissionerContextChanged = () => {
    this.updateEliteCommissionerContext();
  };

  private updateEliteCommissionerContext(): void {
    try {
      this.eliteMatchCommissionerContext = localStorage.getItem('eliteMatchCommissionerContext') === 'true';
      this.cdr.markForCheck();
    } catch {
      this.eliteMatchCommissionerContext = false;
    }
  }

  /**
   * Update sportType from storage and trigger change detection
   */
  updateSportType(): void {
    const storedType = this.storageService.getItem('type');
    const normalizedType = storedType
      ? (typeof storedType === 'string' ? storedType.toLowerCase() : storedType)
      : 'football';
    if (normalizedType !== this.lastCheckedSportType) {
      this.sportType = normalizedType;
      this.lastCheckedSportType = normalizedType;
      this.getSportType();
      if (this.isLoggedIn && this.user) {
        this.getUnreadNotificationsCount();
      }
      this.cdr.markForCheck();
    }
  }
}

