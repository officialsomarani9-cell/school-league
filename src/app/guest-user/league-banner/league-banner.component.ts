import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-league-banner',
  templateUrl: './league-banner.component.html',
  styleUrls: ['./league-banner.component.css'],
})
export class LeagueBannerComponent implements OnChanges {
  @Input() sportType: string = 'football';
  @Input() leagueData: any;
  @Output() fieldLocationClick = new EventEmitter<any>();

  authuserData: any;
  user_role: any;
  userRole: any;
  sportTypeField: any;
  currentSportType: any;
  details: any;

  ngOnChanges(_changes: SimpleChanges): void { }
  constructor(
    public api: AuthService,
    private storageService: StorageService,
  ) { }

  ngOnInit(): void {
    // Preserve existing behaviour: default sport type comes from storage when available.
    const storedSportType = this.storageService.getItem('type');
    if (storedSportType) {
      this.sportType = storedSportType;
    }

    this.authuserData = this.storageService.getItem('auth-user');

    if (!this.authuserData) {
      return;
    }

    try {
      const parsedData = JSON.parse(this.authuserData);
      this.sportTypeField = parsedData.sportTypeField;
      this.currentSportType = parsedData.currentSportType;

      if (Array.isArray(this.sportTypeField)) {
        const matchedSport = this.sportTypeField.find(
          (item: any) => item.type === this.currentSportType,
        );
        this.details = matchedSport?.details || null;
      } else {
        this.details = null;
      }

      this.userRole = parsedData.role;
    } catch (e) {
      console.error('Error parsing auth-user data in guest league banner:', e);
      this.details = null;
      this.userRole = null;
    }
  }

  /**
   * Emit league data to parent when user clicks on field name/icon,
   * so parent can open the location popup without altering other flows.
   */
  onFieldLocationClick(): void {
    const hasCoords =
      this.leagueData &&
      this.leagueData.fieldInfo &&
      this.leagueData.fieldInfo.latitude != null &&
      this.leagueData.fieldInfo.longitude != null;

    if (hasCoords) {
      this.fieldLocationClick.emit(this.leagueData);
    }
  }

  /**
   * When true, the league card does not show the `fieldInfo` row.
   * Keep existing behaviour: hide only on Elite league cards.
   */
  shouldHideFieldNameOnLeagueCard(): boolean {
    const routeLeagueType = String(
      this.leagueData?.routeLeagueType ||
      this.storageService.getItem('newleagugeType') ||
      ''
    ).toLowerCase();
    const leagueType = String(this.leagueData?.leagueType || '').toUpperCase();
    return routeLeagueType === 'eliteleague' || leagueType === 'ELITE';
  }

  isAthleticOrTaekwondoSport(): boolean {
    const sport = String(this.sportType || '').toLowerCase();
    return sport === 'athletic' || sport === 'taekwondo';
  }

  getLeagueCardEducationLevel(): string {
    const isEn = this.api.currentLanguage === 'en';
    const gender = String(this.leagueData?.gender || '').toLowerCase();

    const male = this.leagueData?.educationLevelMaleInfo || this.leagueData?.educationLevelMale;
    const female = this.leagueData?.educationLevelFemaleInfo || this.leagueData?.educationLevelFemale;
    const info = this.leagueData?.educationLevelInfo;

    const ordered = gender === 'girl' ? [female, male, info] : [male, female, info];
    for (const level of ordered) {
      if (!level || typeof level !== 'object') continue;
      const value = isEn
        ? (level?.admin_en || level?.en || level?.en_year)
        : (level?.admin_ar || level?.ar || level?.ar_year);
      if (value) return value;
    }
    return '--';
  }
}
