import { Component } from '@angular/core';
import { StorageService } from './_services/storage.service';
import { AuthService } from './_services/auth.service';
import { BodyIdService } from './_services/body-id.service';
import { TranslateService } from '@ngx-translate/core';
import { Title } from '@angular/platform-browser'; 
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';
declare var jQuery: any;
@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  private roles: string[] = [];
  isLoggedIn = false;
  showAdminBoard = false;
  showModeratorBoard = false;
  username?: string;
  type?: string;
  appTitle = 'School League Web';
  loading: false;
  subscription: Subscription;
  constructor(private storageService: StorageService, 
    public api: AuthService,
    public translate: TranslateService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private BodyIdService: BodyIdService,
    private titleService: Title
  ) {
    /*translate.addLangs(['en', 'ar']);
    translate.setDefaultLang('en');*/
    //this.isUserLoggedIn();
    this.subscription = this.api.loaderStatus.subscribe(status => {
        this.loading = status;
      });
  }

  ngOnInit(): void {
    this.isLoggedIn = this.storageService.isLoggedIn();
    if (this.isLoggedIn) {
      const user = this.storageService.getUser();
      this.api.syncSportTypeFromUser(user);
      this.username = user?.firstName;
      this.api.ensureAuthenticatedHomeRoute();
    } else {
      const sportType = this.storageService.getItem('type');
      if (!sportType) {
        this.storageService.setItem('type', 'football');
      }
    }
    jQuery('body').attr('sport', this.api.getActiveSportType());
    this.router.events.pipe(  
        filter(event => event instanceof NavigationEnd),  
      ).subscribe(() => {  
        const rt = this.getChild(this.activatedRoute);  
        rt.data.subscribe(data => {
          const pageTitle = data?.title || 'Home';
          this.titleService.setTitle(`${this.appTitle} | ${pageTitle}`);
        });
      });
  }

  getChild(activatedRoute: ActivatedRoute) {  
    if (activatedRoute.firstChild) {  
      return this.getChild(activatedRoute.firstChild);  
    } else {  
      return activatedRoute;  
    }  
  }

  isUserLoggedIn() {
    this.isLoggedIn = this.storageService.isLoggedIn();
    if(!this.isLoggedIn)
    {
      this.api.navigate('welcome');
    }
    else
    {
      // Check if team_manager with athletic or taekwondo should use individual player routes
      const currentUser = this.storageService.getUser();
      const currentSportType = this.storageService.getItem('type') || 
        (currentUser?.currentSportType) ||
        (currentUser?.sportType && Array.isArray(currentUser?.sportType) && currentUser?.sportType.length > 0 
          ? currentUser?.sportType[0] 
          : currentUser?.sportType) ||
        'football';
      
      // Regular sports that should ALWAYS use regular home page
      const regularSports = ['football', 'volleyball', 'handball', 'basketball'];
      const isRegularSport = regularSports.includes(currentSportType?.toLowerCase());
      
      // For regular sports, always use regular home (never individual-player)
      if (isRegularSport) {
        this.api.navigate('home');
        return;
      }
      
      // Only check individual-player routes for athletic/taekwondo
      if (currentUser?.role === 'team_manager') {
        const individualSportTypes = ['athletic', 'taekwondo'];
        if (individualSportTypes.includes(currentSportType?.toLowerCase())) {
          // Navigate to individual player home
          this.router.navigate(['/individual-player/home']);
          return;
        }
      }
      
      this.api.navigate('home');
    }  
  }

  switchLang(lang: string) {
    this.translate.use(lang);
    this.api.changeLanguage(lang);
  }

  logout(): void {
        this.storageService.removeItem('auth-user');
        this.storageService.removeItem('type');
        this.api.navigate('login');
    /*this.api.logout().subscribe({
      next: res => { 
        //console.log(res);

        //window.location.reload();
      },
      error: err => {
        //console.log(err);
      }
    });*/
  }
}