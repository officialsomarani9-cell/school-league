import { Component, Inject, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { TranslateService } from '@ngx-translate/core';
import { DOCUMENT } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { smoothlyMenu } from 'src/app/app.helpers';
declare var jQuery: any;
@Component({
  selector: 'app-top-nav',
  templateUrl: './top-nav.component.html',
  styleUrls: ['./top-nav.component.css']
})
export class TopNavComponent implements OnInit, OnChanges {
  @Input() sportType = 'football'
  @Input() userName?: string;
  @Input() displayId?: string;
  @Input() userId?: string;
  public displayIdValue?: string;
  currentLanguage: any = 'ar';
  gender: string = 'boy';
  private roles: string[] = [];
  isLoggedIn = false;
  showAdminBoard = false;
  showModeratorBoard = false;
  username?: string;
  type?: string;
  expanded: boolean = false;
  isGuestRegistrationPage: boolean = false;
  private readonly VIDEO_PROGRESS_KEY = 'guest_video_progress';
  private readonly GUEST_SESSION_KEY = 'guest_user_session';
  constructor(@Inject(DOCUMENT) private document: Document, private storageService: StorageService,
    public api: AuthService,
    public translate: TranslateService,
    private router: Router
  ) {
    /*translate.addLangs(['en', 'ar']);
    translate.setDefaultLang('en');*/
  }

  ngOnInit(): void {
    this.loadUserInfo();
    this.displayIdValue = this.displayId || this.userId || '';
    this.checkCurrentRoute();
    
    // Listen to route changes
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.checkCurrentRoute();
    });
  }

  private checkCurrentRoute(): void {
    const currentUrl = this.router.url;
    this.isGuestRegistrationPage = currentUrl.includes('/guestRegistration') || currentUrl === '/guestRegistration';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['userName'] && changes['userName'].currentValue) {
      this.username = changes['userName'].currentValue;
    } else {
      this.loadUserInfo();
    }
    if (changes['displayId'] || changes['userId']) {
      this.displayIdValue = this.displayId || this.userId || '';
    }
  }

  private loadUserInfo(): void {
    // Use storage value only if sportType is still the default
    const storedType = this.storageService.getItem('type');
    if (storedType && this.sportType === 'football') {
      this.sportType = storedType;
    }
    // Ensure sportType always has a value
    if (!this.sportType) {
      this.sportType = 'football';
    }
    this.isLoggedIn = this.storageService.isLoggedIn();

    // If userName is passed as input, use it (takes priority)
    if (this.userName) {
      this.username = this.userName;
      return;
    }

    // Check for guest session (from cookies or localStorage)
    const session = this.storageService.getGuestSession();
    if (session) {
      if (session.userName) {
        this.username = session.userName;
      }
      // Load displayId from session if not provided as input
      if (!this.displayId && !this.userId) {
        this.displayIdValue = session.displayId || session.saudiId || session.iqamaId || session.userId || '';
      } else {
        this.displayIdValue = this.displayId || this.userId || '';
      }
      if (session.userName) {
        return;
      }
    }

    // Set displayIdValue if provided as input
    if (this.displayId || this.userId) {
      this.displayIdValue = this.displayId || this.userId || '';
    }

    // If logged in as regular user, get from storage
    if (this.isLoggedIn) {
      const user = this.storageService.getUser();
      if (user && user.firstName) {
        this.username = user.firstName;
        return;
      }
    }

    // Fallback to empty string if no username found (will use translation in template)
    if (!this.username) {
      this.username = this.api.currentLanguage == 'en' ? 'guest' : 'ضيف';
    }
  }

  switchLang(lang: string) {
    this.translate.use(lang);
    this.changeLanguage(lang);
  }

  changeLanguage(lang: any) {
    this.currentLanguage = lang;
    jQuery('body').attr('dir', lang == 'en' ? 'ltr' : 'rtl');
    jQuery('body').attr('lang', lang);
    this.storageService.setItem('lang', lang);
    // Don't reload page - preserve current step and state
    // Language change is handled by translate service without reload
    this.api.changeLanguage(lang);
  }

  logout(): void {
    // Save current step from URL before clearing session (if on guest registration page)
    const currentUrl = this.router.url;
    if (currentUrl.includes('/guestRegistration/')) {
      const urlParts = currentUrl.split('/guestRegistration/');
      if (urlParts.length > 1) {
        const stepFromUrl = urlParts[1].split('?')[0]; // Remove query params if any
        const validSteps = ['registration', 'splash', 'videos', 'survey', 'score', 'certificate'];
        if (validSteps.includes(stepFromUrl) && stepFromUrl !== 'registration') {
          // Save step using displayId (saudiId/iqamaId) so it persists across logout/login
          const displayId = this.displayIdValue || this.displayId || this.userId || '';
          if (displayId) {
            localStorage.setItem(`guest_logout_step_${displayId}`, stepFromUrl);
            console.log('Saved step from URL before logout:', stepFromUrl, 'for displayId:', displayId);
          }
        }
      }
    }

    // Clear guest session (localStorage and cookies)
    this.storageService.removeGuestSession();
    localStorage.removeItem(this.VIDEO_PROGRESS_KEY);

    // Clear sessionStorage
    sessionStorage.removeItem('guest_login_userId');
    sessionStorage.removeItem('guest_login_userName');
    sessionStorage.removeItem('guest_login_userType');

    // Clear all localStorage items related to guest
    // But preserve logout step (so it can be restored on login)
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('guest_') || key.startsWith('GUEST_'))) {
        // Don't remove logout step - it should persist for login restoration
        if (!key.includes('logout_step')) {
          keysToRemove.push(key);
        }
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));

    // Remove type from localStorage
    this.storageService.removeItem('type');

    // Navigate to welcome page
    this.api.navigate('welcome');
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


}