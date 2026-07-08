import { Component, Input, OnChanges, SimpleChanges, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
import { Router, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-individual-player-league-banner',
  templateUrl: './league-banner.component.html',
  styleUrls: ['./league-banner.component.css']
})
export class IndividualPlayerLeagueBannerComponent implements OnChanges, OnInit, OnDestroy {
  sportType: string = 'football';
  authuserData: any;
  user_role: any;
  userRole: any;
  sportTypeField: any;
  currentSportType: any;
  details: any;
  generalTrophy: string | null;
  eliteTrophy: string | null;
  route: any;
  private routeSubscription: Subscription | null = null;

  /** When set (e.g. from Home), keeps banner badges/icons in sync with dropdown. */
  @Input() appSportType?: string;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['appSportType'] && changes['appSportType'].currentValue != null) {
      const next = String(changes['appSportType'].currentValue).trim().toLowerCase();
      if (next) {
        this.sportType = next;
      }
    }
  }

  @Input() leagueData: any;

  constructor(
    public api: AuthService,
    private storageService: StorageService,
    private router: Router,
  ) {
    this.generalTrophy = localStorage.getItem('generalTrophy');
    this.eliteTrophy = localStorage.getItem('eliteTrophy');
    this.updateRoute();
  }

  /**
   * Update route and remove the last ID segment if present
   */
  updateRoute(): void {
    const fullRoute = this.router.url;
    const routeParts = fullRoute.split('/').filter(part => part !== '');
    
    // Remove the last segment if it looks like an ID (24 character hex string)
    if (routeParts.length > 0) {
      const lastSegment = routeParts[routeParts.length - 1];
      // Check if last segment is a MongoDB-like ID (24 hex characters)
      if (lastSegment && /^[a-f0-9]{24}$/i.test(lastSegment)) {
        routeParts.pop();
      }
    }
    
    // Reconstruct the route without the ID
    this.route = '/' + routeParts.join('/');
  }

  ngOnInit() {
    const fromParent = this.appSportType != null ? String(this.appSportType).trim().toLowerCase() : '';
    this.sportType = fromParent || this.storageService.getItem('type') || 'football';
    this.authuserData = this.storageService.getItem('auth-user');
    
    if (this.authuserData) {
      try {
        const parsedData = JSON.parse(this.authuserData);
        this.sportTypeField = parsedData.sportTypeField;
        this.currentSportType = parsedData.currentSportType;
        const matchedSport = this.sportTypeField?.find(
          (item: any) => item.type === this.currentSportType
        );
        this.details = matchedSport?.details || null;
        this.userRole = parsedData.role;
      } catch (e) {
        console.error('Error parsing auth-user data:', e);
      }
    }

    // Subscribe to route changes
    this.routeSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.updateRoute();
      });
  }

  ngOnDestroy(): void {
    if (this.routeSubscription) {
      this.routeSubscription.unsubscribe();
    }
  }

  /** Weight category display with first letter capitalized (taekwondo banner). */
  get weightCategoryDisplay(): string {
    const w = this.leagueData?.weightCategroy;
    if (w == null) return '';
    const str = typeof w === 'object'
      ? (this.api.currentLanguage === 'en' ? w.weightEnglish : w.weightArabic) ?? w.weightCategroy ?? ''
      : String(w);
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * For athletics: display as "60 M [league name]" (number, then M, then title).
   * Normalizes "m" to "M" and reorders so distance always appears first.
   */
  getLeagueTitleDisplay(text: string | null | undefined): string {
    if (text == null || text === '') return text ?? '-';
    if (this.sportType !== 'athletic') return text;
    const s = String(text).trim();
    // Match "60 M", "60m", "M 60", "60 M" etc. and capture the number
    const numMatch = s.match(/\b(60|120|600)\s*[mM]\b|\b[mM]\s*(60|120|600)\b/);
    if (!numMatch) return s;
    const num = numMatch[1] || numMatch[2];
    // Remove the number and M (in either order) to get the league name
    const rest = s
      .replace(/\s*(60|120|600)\s*[mM]\s*/gi, ' ')
      .replace(/\s*[mM]\s*(60|120|600)\s*/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return rest ? `${num} M ${rest}` : `${num} M`;
  }
}

