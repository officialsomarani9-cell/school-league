import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { AuthService } from './auth.service';
import { Router } from '@angular/router';

export interface LeagueScopeSetting {
  _id: string;
  sportType: string;
  allowedScopes: string;
  isSportTypeEnabled: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  leagueType?: Array<{
    league: string;
    GROUPING_STAGE: boolean;
    KNOCKOUT: boolean;
    FINAL_KNOCKOUT: boolean;
    isLeagueType: boolean;
  }>;
}

@Injectable({
  providedIn: 'root'
})
export class LeagueScopeService {
  private leagueScopeSettingsSubject = new BehaviorSubject<LeagueScopeSetting[]>([]);
  public leagueScopeSettings$ = this.leagueScopeSettingsSubject.asObservable();
  private readonly STORAGE_KEY = 'leagueScopeSettings';
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds
  private isInitialized = false;

  constructor(private api: AuthService, private router: Router) {
    this.initializeData();
    // Only fetch latest settings on service init when not on the excluded guest route
    if (this.shouldCallFetchLatest()) {
      this.fetchLatestFromProfile();
    }
  }

  // Determine whether it's safe to call the profile fetch (exclude specific guest URL)
  private shouldCallFetchLatest(): boolean {
    try {
      const raw = (this.router && this.router.url) ? this.router.url : (typeof window !== 'undefined' ? window.location.pathname : '');
      const normalized = raw.replace(/^\/+/, '');
      // If URL starts with this guest route, do NOT call the fetch
      if (normalized.startsWith('guestUser')) {
        return false;
      }
    } catch (_e) {
      // if any error reading URL, fall back to allowing the fetch
    }
    return true;
  }

  // Initialize data from localStorage
  private initializeData(): void {
    const cachedData = this.getCachedData();
    if (cachedData && this.isCacheValid(cachedData)) {
      // console.log('LeagueScopeService: Loading data from cache');
      this.setLeagueScopeSettings(cachedData.data);
      this.isInitialized = true;
    } else {
      // console.log('LeagueScopeService: No valid cache found, waiting for data to be set');
      // Don't automatically fetch from API to avoid circular dependency
      // Data will be set by Home component or other components
    }
  }

  // Get cached data from localStorage
  private getCachedData(): { data: LeagueScopeSetting[], timestamp: number } | null {
    try {
      const cached = localStorage.getItem(this.STORAGE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      // console.error('LeagueScopeService: Error reading from localStorage:', error);
      return null;
    }
  }

  // Check if cached data is still valid
  private isCacheValid(cachedData: { data: LeagueScopeSetting[], timestamp: number }): boolean {
    const now = Date.now();
    return (now - cachedData.timestamp) < this.CACHE_DURATION;
  }

  // Cache data to localStorage
  private cacheData(settings: LeagueScopeSetting[]): void {
    try {
      const cacheData = {
        data: settings,
        timestamp: Date.now()
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(cacheData));
      // console.log('LeagueScopeService: Data cached to localStorage');
    } catch (error) {
      // console.error('LeagueScopeService: Error caching to localStorage:', error);
    }
  }

  // Public method to refresh data (this will be called by components with AuthService)
  public refreshData(): Observable<LeagueScopeSetting[]> {
    // console.log('LeagueScopeService: Requesting data refresh');
    // Return current data as Observable - actual refresh will be handled by calling component
    return of(this.getLeagueScopeSettings());
  }

  /**
   * Fetch latest league scope settings from profile API and update service state
   */
  private fetchLatestFromProfile(): void {
    try {
      const obj: any = {};
      const endpoint = this.api.getProfileApiUrl();

      this.api.getData(endpoint, obj).subscribe((res: any) => {
        if (res?.status === 200 && Array.isArray(res?.data?.leagueScopeSettings)) {
          this.setLeagueScopeSettings(res.data.leagueScopeSettings);
          this.isInitialized = true;
        }
      });
    } catch (_) {
      // swallow; service will continue using cached or previously set data
    }
  }

  /**
   * Public method to force refresh from server (e.g., after login or manual reloads)
   */
  public refreshFromServer(): void {
    if (this.shouldCallFetchLatest()) {
      this.fetchLatestFromProfile();
    }
  }

  // Set the league scope settings data
  setLeagueScopeSettings(settings: LeagueScopeSetting[]): void {
    // console.log('LeagueScopeService: Setting league scope settings:', settings);
    this.leagueScopeSettingsSubject.next(settings);
    this.cacheData(settings);
  }

  // Get current league scope settings
  getLeagueScopeSettings(): LeagueScopeSetting[] {
    return this.leagueScopeSettingsSubject.value;
  }

  // Get league scope setting for a specific sport type
  getLeagueScopeSettingBySportType(sportType: string): LeagueScopeSetting | null {
    const settings = this.getLeagueScopeSettings();
    return settings.find(setting => setting.sportType === sportType) || null;
  }

  // Check if a sport type is enabled
  isSportTypeEnabled(sportType: string): boolean {
    const setting = this.getLeagueScopeSettingBySportType(sportType);
    const isEnabled = setting ? setting.isSportTypeEnabled : false;
    //console.log(`LeagueScopeService: Checking ${sportType} - setting:`, setting, 'isEnabled:', isEnabled);
    //console.log(`LeagueScopeService: Current settings array:`, this.getLeagueScopeSettings());
    return isEnabled;
  }

  // Check if EduAdmin is enabled for a sport type
  isEduAdminEnabled(sportType: string): boolean {
    const setting = this.getLeagueScopeSettingBySportType(sportType);
    if (!setting) return false;

    return setting.allowedScopes === 'EDUADMIN' ||
      setting.allowedScopes === 'EDUADMIN_SUBEDUADMIN' ||
      setting.allowedScopes === 'EDUADMIN_SUBEDUADMIN_OFFICE';
  }

  // Check if SubEduAdmin is enabled for a sport type
  isSubEduAdminEnabled(sportType: string): boolean {
    const setting = this.getLeagueScopeSettingBySportType(sportType);
    if (!setting) return false;

    return setting.allowedScopes === 'SUBEDUADMIN' ||
      setting.allowedScopes === 'EDUADMIN_SUBEDUADMIN' ||
      setting.allowedScopes === 'EDUADMIN_SUBEDUADMIN_OFFICE' ||
      setting.allowedScopes === 'SUBEDUADMIN_OFFICE';
  }

  // Check if Office is enabled for a sport type
  isOfficeEnabled(sportType: string): boolean {
    const setting = this.getLeagueScopeSettingBySportType(sportType);
    if (!setting) return false;

    return setting.allowedScopes === 'OFFICE' ||
      setting.allowedScopes === 'EDUADMIN_SUBEDUADMIN_OFFICE' ||
      setting.allowedScopes === 'SUBEDUADMIN_OFFICE';
  }

  // Get all enabled sport types
  getEnabledSportTypes(): string[] {
    const settings = this.getLeagueScopeSettings();
    return settings
      .filter(setting => setting.isSportTypeEnabled)
      .map(setting => setting.sportType);
  }

  // Check if user has access to a specific scope for a sport type
  hasAccessToScope(sportType: string, scope: 'eduAdmin' | 'subEduAdmin' | 'office'): boolean {
    if (!this.isSportTypeEnabled(sportType)) return false;

    switch (scope) {
      case 'eduAdmin':
        return this.isEduAdminEnabled(sportType);
      case 'subEduAdmin':
        return this.isSubEduAdminEnabled(sportType);
      case 'office':
        return this.isOfficeEnabled(sportType);
      default:
        return false;
    }
  }

  // Update a specific league scope setting
  updateLeagueScopeSetting(updatedSetting: LeagueScopeSetting): void {
    const currentSettings = this.getLeagueScopeSettings();
    const index = currentSettings.findIndex(setting => setting._id === updatedSetting._id);

    if (index !== -1) {
      currentSettings[index] = updatedSetting;
      this.setLeagueScopeSettings([...currentSettings]);
    }
  }

  // Check if service is initialized
  public isServiceInitialized(): boolean {
    return this.isInitialized;
  }

  // Clear cache (useful for logout or when data needs to be refreshed)
  public clearCache(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      // console.log('LeagueScopeService: Cache cleared');
    } catch (error) {
      // console.error('LeagueScopeService: Error clearing cache:', error);
    }
  }

  // Force refresh data (clear cache)
  public forceRefresh(): Observable<LeagueScopeSetting[]> {
    this.clearCache();
    this.isInitialized = false;
    return of([]);
  }
}