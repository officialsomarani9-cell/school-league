import { Component, Inject, OnInit, OnChanges, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { smoothlyMenu } from '../../app.helpers';
import { Router, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-individual-player-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
  animations: [
    trigger('slidein', [
      transition(':enter', [
        style({ transform: 'translateX(-100%)' }),
        animate(250, style({ transform: 'translateX(0)' }))
      ]),
      transition(':leave', [
        animate(250, style({ transform: 'translateX(-100%)' }))
      ])
    ])
  ]
})
export class IndividualPlayerSidebarComponent implements OnInit, OnChanges, OnDestroy {
  sportType: string = 'football';
  expanded: boolean = false;
  user: any;
  fullName: string = '';
  natId: any;
  userImg: string = '';
  email: string = '';
  authType: any;
  role_type: any;
  userRole: any;
  private subscriptions: Subscription[] = [];
  private lastCheckedSportType: string = '';
  private sportTypeCheckInterval: any;

  constructor(
    @Inject(DOCUMENT) private document: Document,
    private storageService: StorageService,
    public router: Router,
    public api: AuthService,
    private cdr: ChangeDetectorRef
  ) {

    this.authType = JSON.parse(this.storageService.getItem("auth-user"));
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
    console.log('userRole',this.userRole);
  }

  ngOnInit(): void {
    this.getProfile();
    this.document.body.classList.add('hideSidebar');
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
  }

  ngOnChanges() {
    console.log('inside');
    console.log('sportType>>>',this.sportType);
    this.updateSportType();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
    if (this.sportTypeCheckInterval) {
      clearInterval(this.sportTypeCheckInterval);
    }
  }

  /**
   * Update sportType from storage and trigger change detection
   */
  updateSportType(): void {
    const currentSportType = this.storageService.getItem('type') || 'football';
    if (currentSportType !== this.lastCheckedSportType) {
      this.sportType = currentSportType;
      this.lastCheckedSportType = currentSportType;
      this.cdr.markForCheck();
      console.log('sportType updated>>>', this.sportType);
    }
  }

  getProfile() {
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
          this.fullName = `${this.user.firstName || ''} ${this.user.lastName || ''}`.trim();
          this.email = this.user.email || '';
          this.natId = this.user.nationalId || this.user.id || '';
          // Update userRole from user object if available
          if (this.user.role) {
            this.userRole = this.user.role;
          }
        }
      }
    });
  }

  expandSidebar(event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.expanded = !this.expanded;
    if (this.expanded) {
      this.document.body.classList.remove('hideSidebar');
      this.document.body.classList.add('showSidebar');
    } else {
      this.document.body.classList.remove('showSidebar');
      this.document.body.classList.add('hideSidebar');
    }
    smoothlyMenu();
  }

  goTo(page: any) {
    // Navigate within the individual-player module
    this.router.navigate([`/individual-player/${page}`]);
  }

  /**
   * Check if user can see the coordinator players page (sela_reg_tech_co / sela_reg_co + taekwondo or athletic)
   */
  canSeeCoordinatorPlayers(): boolean {
    const allowedRoles = ['sela_reg_tech_co', 'sela_reg_co'];
    const roleOk = this.userRole && allowedRoles.includes(this.userRole);
    return roleOk && this.isAthleticOrTaekwondo();
  }

  /**
   * Check if current sport context is taekwondo or athletic (for any user role)
   */
  isAthleticOrTaekwondo(): boolean {
    // Check current sportType from storage / state
    const currentSportType = (this.sportType || this.storageService.getItem('type') || '').toLowerCase();

    // Also check if user has taekwondo or athletic in their sportType array (if available)
    const userSportTypes: string[] = this.user?.sportType || this.authType?.sportType || [];
    const hasTaekwondoOrAthletic = userSportTypes.some(
      (s: string) => s === 'taekwondo' || s === 'athletic'
    );

    return currentSportType === 'taekwondo' ||
           currentSportType === 'athletic' ||
           hasTaekwondoOrAthletic;
  }

  /**
   * Open delete account dialog
   * For now, just display a placeholder - functionality will be implemented in phase 2
   */
  openDeleteAccountDialog(): void {
    // TODO: Implement delete account functionality in phase 2
    // For now, just show a message that this feature is coming soon
    const message = this.api.currentLanguage === 'en' 
      ? 'Delete account functionality will be available soon.'
      : 'ستكون وظيفة حذف الحساب متاحة قريبًا.';
    this.api.toastr.info(message);
  }

  logout(): void {
    let obj: any = {};
    this.api.getData(this.api.apiUrl.logout, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.api.clearStorage();
      }
    },
      (error) => {
      });
  }
}

