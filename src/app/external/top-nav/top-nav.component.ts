import { Component } from '@angular/core';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { TranslateService } from '@ngx-translate/core';
@Component({
  selector: 'app-top-nav',
  templateUrl: './top-nav.component.html',
  styleUrls: ['./top-nav.component.css']
})
export class TopNavComponent {
  private roles: string[] = [];
  isLoggedIn = false;
  showAdminBoard = false;
  showModeratorBoard = false;
  username?: string;
  type?: string;

  constructor(private storageService: StorageService,
    public api: AuthService,
    public translate: TranslateService
  ) {
    /*translate.addLangs(['en', 'ar']);
    translate.setDefaultLang('en');*/
  }

  ngOnInit(): void {
    this.isLoggedIn = this.storageService.isLoggedIn();

    if (this.isLoggedIn) {
      const user = this.storageService.getUser();
      //    this.roles = user.roles;
      /*
            this.showAdminBoard = this.roles.includes('ROLE_ADMIN');
            this.showModeratorBoard = this.roles.includes('ROLE_MODERATOR');*/

      this.username = user.firstName;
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
  }
}