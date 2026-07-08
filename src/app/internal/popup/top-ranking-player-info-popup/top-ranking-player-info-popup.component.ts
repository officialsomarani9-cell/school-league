import { DatePipe } from '@angular/common';
import { Component, Input, Output, EventEmitter, ChangeDetectorRef, AfterViewInit, ElementRef, HostListener, ViewChild } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-top-ranking-player-info-popup',
  templateUrl: './top-ranking-player-info-popup.component.html',
  styleUrls: ['./top-ranking-player-info-popup.component.css'],
  providers: [DatePipe]
})
export class TopRankingPlayerInfoPopupComponent implements AfterViewInit {
  @Input() type = ''
  /** Guest-only behavior tweaks (Pending → show duration, hide winner crown). */
  @Input() isGuestUser: boolean = false;
  sportType: string = 'football';
  @Input() infoData: any = [];
  @Output() onClosePopup = new EventEmitter<any>()
  @ViewChild('popupRoot') popupRoot!: ElementRef<HTMLDivElement>;
  topplayerName: string | null;
  topplayerprofileImage: string | null;
  topplayerGender: string | null;
  userRole: string | null = null;
  isDetailsVisible = true;
  isGameDetailsVisible = true;
  isPlayerStatsVisible = false;
  expandedTeamNames: Set<string> = new Set();
  // Track expanded school names separately
  expandedSchoolNames: Set<string> = new Set();

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    this.topplayerName = localStorage.getItem('topplayerName');
    this.topplayerprofileImage = localStorage.getItem('topplayerprofileImage');
    this.topplayerGender = localStorage.getItem('topplayerGender');

    const user = this.storageService.getUser();
    this.userRole = user?.role || null;
    if (this.type != 'suggestedPlayer') {
      this.infoData = this.infoData.map(ele => ({
        ...ele,
        formattedStartTime: ele.startTime != null && ele.startTime !== undefined && !isNaN(Number(ele.startTime)) && Number(ele.startTime) > 0
              ? this.formatDate(ele.startTime)
              : '--',
      }));
    }
  }

  constructor(public api: AuthService,
    private datePipe: DatePipe,
    private storageService: StorageService,
    private cdr: ChangeDetectorRef,
    private elRef: ElementRef<HTMLElement>
  ) {

  }

  ngAfterViewInit(): void {
    // Allow view to render before calculating bounds
    setTimeout(() => this.fitWithinViewport(), 0);
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.fitWithinViewport();
  }

  private fitWithinViewport(): void {
    try {
      const rootEl: HTMLElement | null = this.popupRoot?.nativeElement ?? null;
      if (!rootEl) return;

      const padding = 12; // keep small margin from viewport
      const rect = rootEl.getBoundingClientRect();
      let translateX = 0;
      let translateY = 0;

      const overflowRight = rect.right - (window.innerWidth - padding);
      const overflowLeft = padding - rect.left;
      const overflowBottom = rect.bottom - (window.innerHeight - padding);
      const overflowTop = padding - rect.top;

      if (overflowRight > 0) translateX -= overflowRight;
      if (overflowLeft > 0) translateX += overflowLeft;
      if (overflowBottom > 0) translateY -= overflowBottom;
      if (overflowTop > 0) translateY += overflowTop;

      // Apply transform only if needed to avoid layout thrash
      const transformValue = `translate(${translateX}px, ${translateY}px)`;
      rootEl.style.transform = transformValue;
      rootEl.style.willChange = 'transform';
    } catch {
      // no-op: never break UI due to measurement errors
    }
  }

  formatDate(timestamp: number): any {
    const date = new Date(timestamp);
    return this.datePipe.transform(date, 'EEEE, MMM dd, yyyy | h:mma');
  }

  toggleGameDetails(type?: any) {
    if (this.isGameDetailsVisible == false) {
      this.isGameDetailsVisible = !this.isGameDetailsVisible;
      this.isPlayerStatsVisible = false;
    }
    // re-clamp after DOM update
    setTimeout(() => this.fitWithinViewport(), 0);
  }

  togglePlayerStats(type?: any) {
    if (this.isPlayerStatsVisible == false) {
      this.isPlayerStatsVisible = !this.isPlayerStatsVisible;
      this.isGameDetailsVisible = false;
    }
    // re-clamp after DOM update
    setTimeout(() => this.fitWithinViewport(), 0);
  }

  closePopup() {
    this.onClosePopup.emit();
  }

  /**
   * Get unique key for team name expansion (combines game index and team position)
   */
  getTeamExpansionKey(gameIndex: number, teamPosition: 'a' | 'b'): string {
    return `${gameIndex}_team_${teamPosition}`;
  }

  /**
   * Check if team name is expanded
   */
  isTeamNameExpanded(gameIndex: number, teamPosition: 'a' | 'b'): boolean {
    const key = this.getTeamExpansionKey(gameIndex, teamPosition);
    return this.expandedTeamNames.has(key);
  }

  /**
   * Toggle team name expansion
   */
  toggleTeamNameExpansion(gameIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getTeamExpansionKey(gameIndex, teamPosition);

    if (this.expandedTeamNames.has(expansionKey)) {
      this.expandedTeamNames.delete(expansionKey);
    } else {
      this.expandedTeamNames.add(expansionKey);
    }
    this.cdr.detectChanges();
  }

  /**
   * School name expansion helpers (mirror team name expansion behavior)
   */
  getSchoolExpansionKey(gameIndex: number, teamPosition: 'a' | 'b'): string {
    return `${gameIndex}_school_${teamPosition}`;
  }

  isSchoolNameExpanded(gameIndex: number, teamPosition: 'a' | 'b'): boolean {
    const key = this.getSchoolExpansionKey(gameIndex, teamPosition);
    return this.expandedSchoolNames.has(key);
  }

  toggleSchoolNameExpansion(gameIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getSchoolExpansionKey(gameIndex, teamPosition);
    console.log('toggleSchoolNameExpansion', expansionKey);
    if (this.expandedSchoolNames.has(expansionKey)) {
      this.expandedSchoolNames.delete(expansionKey);
    } else {
      this.expandedSchoolNames.add(expansionKey);
    }
    this.cdr.detectChanges();
  }

  /**
   * Get school name display with truncation and ellipsis flag
   */
  getSchoolNameDisplay(gameIndex: number, teamPosition: 'a' | 'b', schoolInfo: any, maxLength: number = 30): { display: string, showEllipsis: boolean } {
    if (!schoolInfo) return { display: '--', showEllipsis: false };

    const name = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!name) return { display: '--', showEllipsis: false };

    const expansionKey = this.getSchoolExpansionKey(gameIndex, teamPosition);
    const isExpanded = this.expandedSchoolNames.has(expansionKey);

    const fullName = name.trim();
    if (isExpanded || fullName.length <= maxLength) {
      return { display: fullName, showEllipsis: false };
    }

    const truncated = fullName.substring(0, maxLength);
    return { display: truncated, showEllipsis: true };
  }

  /**
   * Get team name display with truncation (returns object for string interpolation)
   */
  getTeamNameDisplay(gameIndex: number, teamPosition: 'a' | 'b', teamName: string | null | undefined, maxLength: number = 20): { display: string, showEllipsis: boolean } {
    if (!teamName) return { display: '--', showEllipsis: false };

    const fullName = this.api.fixTeamName(teamName);
    const expansionKey = this.getTeamExpansionKey(gameIndex, teamPosition);
    const isExpanded = this.expandedTeamNames.has(expansionKey);

    if (isExpanded || fullName.length <= maxLength) {
      return { display: fullName, showEllipsis: false };
    }

    const truncated = fullName.substring(0, maxLength);
    return { display: truncated, showEllipsis: true };
  }

  /**
   * Get team name direction based on whether team name starts with Arabic characters
   */
  getTeamNameDirection(teamName: string | null | undefined, schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamName) {
      // Fallback: check if school has Arabic name
      const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if first character is Arabic (Arabic Unicode range: \u0600-\u06FF)
    const firstChar = trimmedName.charAt(0);
    const isArabicChar = /[\u0600-\u06FF]/.test(firstChar);

    if (isArabicChar) {
      return 'rtl';
    }

    // Check if first character is English/Latin
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    if (isLatinChar) {
      return 'ltr';
    }

    // Fallback: check if school has Arabic name
    const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  /**
   * Get full team name for tooltip
   */
  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
  }

  /**
   * Get school name direction
   */
  getSchoolNameDirection(schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!schoolInfo) return 'auto';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return 'auto';

    const trimmedName = schoolName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if first character is Arabic
    const firstChar = trimmedName.charAt(0);
    const isArabicChar = /[\u0600-\u06FF]/.test(firstChar);

    return isArabicChar ? 'rtl' : 'ltr';
  }

  /**
   * Get full school name for tooltip
   */
  getFullSchoolName(schoolInfo: any): string {
    if (!schoolInfo) return '--';
    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    return schoolName || '--';
  }

  hasVolleyballResultAdded(data: any): boolean {
    const results = data?.volleyball_results || data?.volleyballResults || data?.volleyBallResults;
    if (!results) return false;
    const setKeys = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    return setKeys.some((key) => results?.[key]?.isResultAdded === true);
  }

  getVolleyballScores(data: any): Array<{ teamA: number; teamB: number }> {
    const results = data?.volleyball_results || data?.volleyballResults || data?.volleyBallResults;
    if (!results) return [];
    const setKeys = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    const scores: Array<{ teamA: number; teamB: number }> = [];
    for (const key of setKeys) {
      const row = results?.[key];
      if (row?.isResultAdded === true) {
        scores.push({
          teamA: Number(row?.teamId_a_count || 0),
          teamB: Number(row?.teamId_b_count || 0),
        });
      }
    }
    return scores;
  }
}
