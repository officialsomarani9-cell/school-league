import { Component, Output, EventEmitter, AfterViewInit, Input, OnChanges, SimpleChanges } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-guest-round-info',
  templateUrl: './guest-round-info.component.html',
  styleUrls: ['./guest-round-info.component.css']
})
export class GuestRoundInfoComponent implements OnChanges, AfterViewInit {
  @Output() updateIndex = new EventEmitter<any>()
  @Input() allData: any;
  @Input() showSummary: boolean = true;
  isActiveTabId: any = '';
  sportType: string = 'football';
  leagueId: any;
  winners: string = '';
  leagueData: any;
  eliteLeagueDetail: any = null;
  allinfo: any;
  play_type: string | null;
  leagueTypeKey: string | null;
  round_id: any;
  localstorageRoundId: any;
  private eliteCityStorageKey = '';
  private eliteCityFetchInProgress = false;
  private eliteCityFetchDoneForKey = '';
  private normalizeId(value: any): string {
    const id = String(value ?? '').trim();
    if (!id || id.toLowerCase() === 'undefined' || id.toLowerCase() === 'null') return '';
    return id;
  }

  private resolveLeagueId(): string {
    return (
      this.normalizeId(this.leagueId) ||
      this.normalizeId(this.storageService.getItem('leagueId')) ||
      this.normalizeId(localStorage.getItem('leagueId')) ||
      this.normalizeId(this.leagueData?.leagueData?.leagueId?._id) ||
      ''
    );
  }

  private refreshEliteCityStorageKey(): void {
    const resolvedLeagueId = this.resolveLeagueId();
    this.eliteCityStorageKey = `guest_round_cityinfo_${resolvedLeagueId || 'unknown'}`;
  }
  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute) {
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.winners = routeParams ? routeParams['winners'] : '';
  }

  ngOnInit() {
    this.play_type = localStorage.getItem('playType');
    this.leagueTypeKey =
      this.storageService.getItem('newleagugeType') ||
      localStorage.getItem('newleagugeType') ||
      sessionStorage.getItem('newleagugeType');
    this.isActiveTabId = this.storageService.getItem('groupId');
    this.localstorageRoundId = this.storageService.getItem('round_id');
    this.sportType = this.storageService.getItem('type');
    this.refreshEliteCityStorageKey();
    this.roundDetail(this.localstorageRoundId);
    this.ensureEliteCityInfoFromLeagueDetail();
  }

  ngOnChanges(changes: SimpleChanges): void {
    const allData = changes['allData'];
    if (allData?.currentValue?.length) {
      const rounds = allData.currentValue as any[];
      // Always default to the first round when rounds list changes.
      // User can switch rounds by clicking tabs (getroundDetail).
      this.localstorageRoundId = rounds[0]._id;
      this.isActiveTabId = this.localstorageRoundId;
      this.storageService.setItem('round_id', this.localstorageRoundId);
      this.storageService.setItem('groupId', this.localstorageRoundId);
      this.storageService.setItem('roundId', this.localstorageRoundId);
      this.round_id = this.localstorageRoundId;
      this.roundDetail(this.localstorageRoundId);
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.allData?.length && !this.localstorageRoundId) {
        this.localstorageRoundId = this.allData[0]._id;
        this.isActiveTabId = this.allData[0]._id;
        this.storageService.setItem('round_id', this.localstorageRoundId);
        this.round_id = this.localstorageRoundId;
        this.roundDetail(this.localstorageRoundId);
      }
    }, 500);
  }

  roundDetail(id?: any) {
    this.api.loaderOn(true);
    let obj: any = {};
    if (id) {
      this.round_id = id;
    } else {
      this.round_id = this.round_id;
    }
    if (this.round_id) {
      this.api.getData(this.api.apiUrl.round + '/' + this.round_id, {}).subscribe((res: any) => {
        if (res.status === 200) {
          this.api.loaderOn(false);
          // res.data.leagueType = 'general';
          this.leagueData = res.data;
          console.log('res.data', res.data);
          this.refreshEliteCityStorageKey();
          this.ensureEliteCityInfoFromLeagueDetail();
        }
      });
    }
  }

  getroundDetail(roundId: any, i?: any) {
    this.localstorageRoundId = roundId;
    this.storageService.setItem('round_id', roundId);
    this.storageService.setItem('groupId', roundId);
    this.storageService.setItem('roundId', roundId);
    this.storageService.setItem('qualifiedindex', i + 2);
    this.updateIndex.emit();
    if (roundId) {
      this.roundDetail(roundId);
    }
  }

  /** API-provided round label (en/ar object or string); index-based labels use template translate pipe. */
  getApiRoundLabel(round: any): string | null {
    const roundName = round?.roundName ?? round?.name;
    const isTaekwondoArabic = this.isGuestTaekwondoSport() && this.api.currentLanguage !== 'en';
    if (typeof roundName === 'string' && roundName.trim()) {
      const normalizedLabel = roundName.trim();
      return isTaekwondoArabic
        ? this.getTaekwondoArabicRoundLabel(normalizedLabel)
        : normalizedLabel;
    }
    if (roundName && typeof roundName === 'object') {
      const isEn = this.api.currentLanguage === 'en';
      const localized = isEn ? roundName?.en : roundName?.ar;
      if (localized && String(localized).trim()) {
        return String(localized).trim();
      }
      const fallback = roundName?.en || roundName?.ar;
      if (fallback && String(fallback).trim()) {
        const normalizedFallback = String(fallback).trim();
        return isTaekwondoArabic
          ? this.getTaekwondoArabicRoundLabel(normalizedFallback)
          : normalizedFallback;
      }
    }
    return null;
  }

  private isGuestTaekwondoSport(): boolean {
    return String(this.sportType || '').trim().toLowerCase() === 'taekwondo';
  }

  /**
   * Guest taekwondo API can return round labels in English strings.
   * Normalize only for Arabic UI without affecting other sports.
   */
  private getTaekwondoArabicRoundLabel(label: string): string {
    const compact = String(label || '').trim();
    if (!compact) return compact;

    const lowered = compact.toLowerCase();
    if (lowered === 'final') return 'النهائي';
    if (lowered === 'semi final' || lowered === 'semi-final' || lowered === 'semifinal') return 'نصف النهائي';
    if (lowered === 'quarter final' || lowered === 'quarter-final' || lowered === 'quarterfinal') return 'ربع النهائي';

    const roundMatch = lowered.match(/^round\s+(\d+)$/);
    if (roundMatch?.[1]) {
      return `الجولة ${roundMatch[1]}`;
    }

    return compact;
  }

  isEliteLeagueFromStorage(): boolean {
    const leagueKey =
      this.leagueTypeKey ||
      this.storageService.getItem('newleagugeType') ||
      localStorage.getItem('newleagugeType') ||
      sessionStorage.getItem('newleagugeType') ||
      '';
    return String(leagueKey).toLowerCase() === 'eliteleague';
  }

  /** Guest home: show U15/U18-style labels from education level objects for these sports only. */
  private isGuestTaekwondoOrAthleticSport(): boolean {
    const s = String(this.sportType || '').trim().toLowerCase();
    return s === 'taekwondo' || s === 'athletic';
  }

  private getStoredEliteCityInfo(): any {
    try {
      const raw = localStorage.getItem(this.eliteCityStorageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private setStoredEliteCityInfo(cityInfo: any): void {
    if (!cityInfo || !this.eliteCityStorageKey) return;
    try {
      localStorage.setItem(this.eliteCityStorageKey, JSON.stringify(cityInfo));
    } catch {
      // Ignore storage failures
    }
  }

  private ensureEliteCityInfoFromLeagueDetail(): void {
    if (!this.isEliteLeagueFromStorage()) return;
    const resolvedLeagueId = this.resolveLeagueId();
    if (!resolvedLeagueId) return;
    this.refreshEliteCityStorageKey();
    if (this.getStoredEliteCityInfo() && this.eliteLeagueDetail) return;
    if (this.eliteCityFetchInProgress) return;
    if (this.eliteCityFetchDoneForKey === this.eliteCityStorageKey) return;

    const playType = String(this.play_type || localStorage.getItem('playType') || '').toUpperCase();
    const sport = String(this.sportType || '').toLowerCase();

    const obj: any = {
      leagueId: resolvedLeagueId,
      sportType: this.sportType,
      leagueType: 'ELITE'
    };

    if (sport === 'athletic') {
      obj.subLeagueType = 'FINAL_QUALIFIERS_GROUPING_STAGE';
    } else {
      obj.subLeagueType =
        playType === 'GENERAL' || playType === 'GROUPING_STAGE'
          ? 'GROUPING_STAGE'
          : 'KNOCKOUT';
    }

    this.eliteCityFetchInProgress = true;
    this.eliteCityFetchDoneForKey = this.eliteCityStorageKey;
    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe({
      next: (res: any) => {
        const detail = Array.isArray(res?.data) ? res.data[0] : res?.data;
        if (res?.status === 200 && detail) {
          this.eliteLeagueDetail = detail;
          if (detail?.cityInfo) {
            this.setStoredEliteCityInfo(detail.cityInfo);
          }
        }
      },
      error: () => {
        this.eliteCityFetchDoneForKey = '';
      },
      complete: () => {
        this.eliteCityFetchInProgress = false;
      }
    });
  }

  getLocationDisplay(): string {
    const isEn = this.api.currentLanguage === 'en';
    const baseCity = this.leagueData?.leagueData?.leagueId?.cityInfo;

    if (this.isEliteLeagueFromStorage()) {
      const cityInfo = this.getStoredEliteCityInfo() || this.leagueData?.cityInfo;
      if (typeof cityInfo === 'string' && cityInfo) return cityInfo;
      if (cityInfo && typeof cityInfo === 'object') {
        const eliteCity = isEn ? cityInfo?.en : cityInfo?.ar;
        if (eliteCity) return eliteCity;
        if (cityInfo?.name) return cityInfo.name;
      }
    }

    if (typeof baseCity === 'string' && baseCity) return baseCity;
    if (baseCity && typeof baseCity === 'object') {
      const fallbackCity = isEn ? baseCity?.en : baseCity?.ar;
      if (fallbackCity) return fallbackCity;
      if (baseCity?.name) return baseCity.name;
    }

    return '--';
  }

  getEliteLeagueDetailEducation(lang: 'en' | 'ar'): string {
    const detail = this.eliteLeagueDetail;
    if (!detail) return '--';
    const gender = String(detail?.gender || '').toLowerCase();
    const maleCandidates = [
      detail?.educationLevelMaleInfo,
      detail?.educationLevelMale,
      detail?.educationLevelInfo
    ];
    const femaleCandidates = [
      detail?.educationLevelFemaleInfo,
      detail?.educationLevelFemale,
      detail?.educationLevelInfo
    ];
    const orderedCandidates: any[] = gender === 'boy'
      ? [...maleCandidates, ...femaleCandidates]
      : [...femaleCandidates, ...maleCandidates];

    for (const level of orderedCandidates) {
      if (!level || typeof level !== 'object') continue;
      if (this.isGuestTaekwondoOrAthleticSport()) {
        if (lang === 'en' && (level?.en)) {
          return level?.en;
        }
        if (lang === 'ar' && (level?.ar)) {
          return level?.ar;
        }
      } else {
        if (lang === 'en' && (level?.en)) {
          return level?.en;
        }
        if (lang === 'ar' && (level?.ar)) {
          return level?.ar;
        }
      }
    }
    return '--';
  }

  getAgeGroupDisplay(): string {
    const lang = this.api.currentLanguage === 'en' ? 'en' : 'ar';

    if (this.isEliteLeagueFromStorage()) {
      return this.getEliteLeagueDetailEducation(lang);
    }

    const league = this.leagueData?.leagueData?.leagueId;
    const gender = String(league?.gender || '').toLowerCase();
    const maleCandidates = [
      league?.educationLevelMaleInfo,
      league?.educationLevelMale,
      league?.educationLevelInfo
    ];
    const femaleCandidates = [
      league?.educationLevelFemaleInfo,
      league?.educationLevelFemale,
      league?.educationLevelInfo
    ];
    const orderedCandidates: any[] = gender === 'boy'
      ? [...maleCandidates, ...femaleCandidates]
      : [...femaleCandidates, ...maleCandidates];
    for (const level of orderedCandidates) {
      if (!level || typeof level !== 'object') continue;
       if (this.isGuestTaekwondoOrAthleticSport()) {
        if (lang === 'en' && (level?.en)) {
          return level?.en;
        }
        if (lang === 'ar' && (level?.ar)) {
          return level?.ar;
        }
      } else {
      if (lang === 'en' && (level?.en_year || level?.en)) {
        return level?.en_year || level?.en;
      }
      if (lang === 'ar' && (level?.ar_year || level?.ar)) {
        return level?.ar_year || level?.ar;
      }
    }
    }
    return '--';
  }

  getEducationLevelDisplay(): string {
    const isEn = this.api.currentLanguage === 'en';
    const langKey = isEn ? 'admin_en' : 'admin_ar';

    const roundLeague = this.leagueData?.leagueData?.leagueId;
    const eliteLeague = this.eliteLeagueDetail;
    const gender = String((eliteLeague?.gender ?? roundLeague?.gender ?? '') || '').toLowerCase();

    const maleLevel =
      eliteLeague?.educationLevelMaleInfo ||
      eliteLeague?.educationLevelMale ||
      roundLeague?.educationLevelMaleInfo ||
      roundLeague?.educationLevelMale;
    const femaleLevel =
      eliteLeague?.educationLevelFemaleInfo ||
      eliteLeague?.educationLevelFemale ||
      roundLeague?.educationLevelFemaleInfo ||
      roundLeague?.educationLevelFemale;
    const infoLevel =
      eliteLeague?.educationLevelInfo ||
      roundLeague?.educationLevelInfo;

    const orderedCandidates: any[] = gender === 'boy'
      ? [maleLevel, femaleLevel, infoLevel]
      : [femaleLevel, maleLevel, infoLevel];

    for (const level of orderedCandidates) {
      if (level && typeof level === 'object' && level?.[langKey]) {
        return level[langKey];
      }
    }
    return '--';
  }
}
