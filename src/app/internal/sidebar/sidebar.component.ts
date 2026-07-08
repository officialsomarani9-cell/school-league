import { Component, VERSION, Inject, OnChanges, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { smoothlyMenu } from '../../app.helpers';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
  animations: [
    trigger('slidein', [
      transition(':enter', [
        // when ngif has true
        style({ transform: 'translateX(-100%)' }),
        animate(250, style({ transform: 'translateX(0)' }))
      ]),
      transition(':leave', [
        // when ngIf has false
        animate(250, style({ transform: 'translateX(-100%)' }))
      ])
    ])
  ]
})
export class SidebarComponent implements OnChanges, OnDestroy {
  sportType: string = 'football';
  expanded: boolean = false;
  user: any;
  fullName: string = '';
  regId: any;
  natId: any;
  userImg: string = '';
  email: string = '';
  role_type: any;
  userRole: any;
  private storageCheckInterval: any;
  constructor(
    @Inject(DOCUMENT) private document: Document,
    private storageService: StorageService,
    public router: Router,
    public api: AuthService,
    private cdr: ChangeDetectorRef
  ) {
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
  }

  ngOnInit(): void {
    this.getProfile();
    this.document.body.classList.add('hideSidebar');
    this.updateSportType();
    // Listen for sport type changes
    this.setupSportTypeListener();
  }

  updateSportType(): void {
    const storedType = this.storageService.getItem('type');
    const normalizedType = storedType ? (typeof storedType === 'string' ? storedType.toLowerCase() : storedType) : 'football';
    if (this.sportType !== normalizedType) {
      this.sportType = normalizedType;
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

  ngOnChanges() {
    console.log('inside');

  }

  getProfile() {
    let obj: any = {};
    this.api.getData(this.api.getProfileApiUrl(), obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.storageService.saveUser(res.data);
        this.user = res.data;
        if (this.user) {
          this.fullName = this.user.academyName;
          //this.userImg = this.user.profileImage.original ? this.user.profileImage.original : this.api.userPlaceholder;
          this.email = this.user.email;
          this.regId = this.user.registrationID ? this.user.registrationID : '';
          this.natId = this.user.nationalId ? this.user.nationalId : (this.user.iqamaID ? this.user.iqamaID : '');
          // Update userRole from user object if available
          if (this.user.role) {
            this.userRole = this.user.role;
          }
        }
      }
    });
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

  goTo(page: any) {
    this.storageService.removeItem('savedFilters2');
    this.storageService.removeItem('leagueViewType');
    this.storageService.removeItem('myActivites');
    this.storageService.removeItem('sourcePage');
    this.api.navigate(page);
  }

  /*logout(): void {
    this.storageService.clean();
    this.api.navigate('home');
  }*/
  logout(): void {
    let obj: any = {};
    this.api.getData(this.api.apiUrl.logout, obj).subscribe((res: any) => {
      //console.log('res', res)
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.api.clearStorage();
      }
    },
      (error) => {
      });
  }

  ngOnDestroy(): void {
    // Clean up event listeners and intervals
    window.removeEventListener('sportTypeChanged', this.onSportTypeChanged);
    if (this.storageCheckInterval) {
      clearInterval(this.storageCheckInterval);
    }
  }
}
