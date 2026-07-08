import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
@Component({
  selector: 'app-league-banner',
  templateUrl: './league-banner.component.html',
  styleUrls: ['./league-banner.component.css']
})
export class LeagueBannerComponent implements OnChanges{
  @Output() fieldLocationClick = new EventEmitter<any>();
  /** When set (e.g. from Home), used with leagueData for ELITE + football banner rules. */
  @Input() appSportType?: string;
  sportType: string = 'football';
  authuserData: any;
  user_role: any;
  userRole: any;
  sportTypeField: any;
  currentSportType: any;
  details: any;
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['appSportType'] && changes['appSportType'].currentValue != null) {
      const next = String(changes['appSportType'].currentValue).trim();
      if (next) {
        this.sportType = next;
      }
    }
  }
  @Input() leagueData:any;
  constructor(
    public api: AuthService,
    private storageService: StorageService,
  ) {}

  ngOnInit(){
    const fromParent = this.appSportType != null ? String(this.appSportType).trim() : '';
    this.sportType = fromParent || this.storageService.getItem('type') || 'football';
    this.authuserData = this.storageService.getItem('auth-user');
    // Parse the JSON string
    const parsedData = JSON.parse(this.authuserData);

    this.sportTypeField = parsedData.sportTypeField;
    this.currentSportType = parsedData.currentSportType;
    const matchedSport = this.sportTypeField.find(
      (item: any) => item.type === this.currentSportType
    );

    this.details = matchedSport?.details || null;
    // Access the role key
    this.userRole = parsedData.role;
  }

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
   * Hide sub education admin line on the banner for football ELITE (aligned with Home filter rules).
   */
  shouldShowSubEduAdminBannerLine(): boolean {
    if (!this.leagueData?.subEduAdminInfo) {
      return false;
    }
    if (this.isFootballEliteBannerContext()) {
      return false;
    }
    return true;
  }

  private isFootballEliteBannerContext(): boolean {
    const leagueType = String(this.leagueData?.leagueType || '').toUpperCase();
    if (leagueType !== 'ELITE') {
      return false;
    }
    const respSport = String(this.leagueData?.sportType || '').toLowerCase().trim();
    const appSport = this.getAppSportTypeForEliteRule();
    return respSport === 'football' || (!respSport && appSport === 'football');
  }

  private getAppSportTypeForEliteRule(): string {
    const fromParent = this.appSportType;
    if (fromParent != null && String(fromParent).trim() !== '') {
      return String(fromParent).toLowerCase().trim();
    }
    return String(this.sportType || '').toLowerCase().trim();
  }
}
