import { Component, VERSION, Inject, OnChanges, Input } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service'; 
import { animate, style, transition, trigger } from '@angular/animations';
import { smoothlyMenu } from '../../app.helpers';
import { Router } from '@angular/router';
declare var jQuery: any;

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
export class SidebarComponent implements OnChanges {
   @Input() sportType = 'football'
  expanded: boolean = false;
  user: any;
  fullName: string = '';
  regId: any;
  natId: any;
  userImg: string = '';
  email: string = '';
  showWatchCoursesButton: boolean = false;
  constructor(
    @Inject(DOCUMENT) private document: Document,
    private storageService: StorageService,
    public router: Router,
    public api: AuthService,
  ) {
  }

  ngOnInit(): void {
    this.document.body.classList.add('hideSidebar');  
    // Use storage value only if sportType is still the default
    const storedType = this.storageService.getItem('type');
    if (storedType && this.sportType === 'football') {
      this.sportType = storedType;
    }
    // Ensure sportType always has a value
    if (!this.sportType) {
      this.sportType = 'football';
    }

    // Initialize from any stored flag, then refresh from guest settings API
    const storedWatchCourses = this.storageService.getItem('guest_showWatchCourses');
    this.showWatchCoursesButton = storedWatchCourses === 'true';
    this.getGuestSettings();

    this.updateSidebarColor();
  }

  ngOnChanges() {
    // Ensure sportType has a value when input changes
    if (!this.sportType) {
      this.sportType = this.storageService.getItem('type') || 'football';
    }
    if (this.sportType) {
      this.updateSidebarColor();
    }
  }

  private getGuestSettings(): void {
    this.api.getData(this.api.apiUrl.getGuestSettings, {}).subscribe((res: any) => {
      if (res?.status === 200 && Array.isArray(res?.data?.settingData)) {
        const courseVisibility = res.data.settingData.find((item: any) => item?.type === 'courseVisibility');
        if (courseVisibility) {
          // Same logic as onboarding: ishide === true -> show button; false -> hide
          this.showWatchCoursesButton = courseVisibility.ishide === true;
          this.storageService.setItem('guest_showWatchCourses', this.showWatchCoursesButton ? 'true' : 'false');
        }
      }
    });
  }

  private updateSidebarColor(): void {
    // Update body class and attribute based on sportType to change sidebar colors
    // Remove all sport type classes first
    this.document.body.classList.remove('football', 'volleyball', 'basketball', 'handball');
    
    // Add the current sportType class
    if (this.sportType) {
      this.document.body.classList.add(this.sportType);
      // Also set the sport attribute for jQuery compatibility (used by other components)
      if (typeof jQuery !== 'undefined') {
        jQuery('body').attr('sport', this.sportType);
      }
    }
  }

 

  expandSidebar() {
    this.expanded = this.expanded == true ? false : true;
    if(this.expanded == true)
    {
      this.document.body.classList.remove('hideSidebar');
      this.document.body.classList.add('showSidebar');
    }
    else 
    {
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
      if(res.status === 200)
      {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.api.clearStorage();
      }
    },
    (error) => {
    });
  }
}
