import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output, ChangeDetectorRef, OnChanges, SimpleChanges } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { parseMatchStartToMillis } from 'src/app/app.helpers';

@Component({
  selector: 'app-guest-view-games-on-date',
  templateUrl: './view-games-on-date.component.html',
  styleUrls: ['./view-games-on-date.component.css']
})
export class ViewGamesOnDateComponent implements OnChanges {
  @Input() inputFromparent: any;
  @Input() sportType: any;
  @Input() scheduleDates: any;
  @Input() left: number = 0;
  @Input() top: number = 0;
  @Output() closeDateInfo = new EventEmitter<any>()
  pendingMatches: any[] = [];
  upcomingMatches: any[] = [];
  ongoingMatches: any[] = [];
  completedMatches: any[] = [];
  expandedTeamNames: Set<string> = new Set();
  expandedSchoolNames: Set<string> = new Set();
  closePopup() {
    let obj: any = {};
    this.closeDateInfo.emit(obj);
  }
  constructor(public api: AuthService, private datePipe: DatePipe, private cdr: ChangeDetectorRef) {
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['inputFromparent'] && this.inputFromparent) {
      this.buildMatchBuckets();
    }
  }

  private getPopupMatchesPayload(): any[] {
    const payload = this.inputFromparent;
    if (!payload) return [];
    if (Array.isArray(payload?.matches)) return payload.matches;
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    return [];
  }

  private buildMatchBuckets(): void {
    const pendingMatchId = 'Pending';
    const upcomingMatchId = 'Upcoming';
    const ongoingMatchId = 'Ongoing';
    const completedMatchId = 'Completed';

    const matches = this.getPopupMatchesPayload();

    this.pendingMatches = [];
    this.upcomingMatches = [];
    this.ongoingMatches = [];
    this.completedMatches = [];

    if (!Array.isArray(matches) || matches.length === 0) {
      this.cdr.detectChanges();
      return;
    }

    const isBucketedResponse = matches.some((m: any) => Array.isArray(m?.teamMatches));
    if (!isBucketedResponse) {
      const normalizedFlat = matches.map((ele: any) => ({
        ...ele,
        formattedStartTime: this.formatDate(ele?.startTime),
      }));
      this.pendingMatches = normalizedFlat.filter((m: any) => String(m?.status || '').toLowerCase() === 'pending');
      this.upcomingMatches = normalizedFlat.filter((m: any) => String(m?.status || '').toLowerCase() === 'upcoming');
      this.ongoingMatches = normalizedFlat.filter((m: any) => String(m?.status || '').toLowerCase() === 'ongoing');
      this.completedMatches = normalizedFlat.filter((m: any) => String(m?.status || '').toLowerCase() === 'completed');
      this.cdr.detectChanges();
      return;
    }

    const pending = matches.find(teamMatch => teamMatch._id === pendingMatchId);
    const upcoming = matches.find(teamMatch => teamMatch._id === upcomingMatchId);
    const ongoing = matches.find(teamMatch => teamMatch._id === ongoingMatchId);
    const completed = matches.find(teamMatch => teamMatch._id === completedMatchId);

    if (pending?.teamMatches?.length) {
      this.pendingMatches = pending.teamMatches.map(ele => ({
        ...ele,
        formattedStartTime: this.formatDate(ele.startTime)
      }));
    }

    if (upcoming?.teamMatches?.length) {
      this.upcomingMatches = upcoming.teamMatches.map(ele => ({
        ...ele,
        formattedStartTime: this.formatDate(ele.startTime)
      }));
    }

    if (ongoing?.teamMatches?.length) {
      this.ongoingMatches = ongoing.teamMatches.map(ele => ({
        ...ele,
        formattedStartTime: this.formatDate(ele.startTime)
      }));
    }

    if (completed?.teamMatches?.length) {
      this.completedMatches = completed.teamMatches.map(ele => ({
        ...ele,
        formattedStartTime: this.formatDate(ele.startTime)
      }));
    }

    this.cdr.detectChanges();
  }

  isGuestTaekwondoSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'taekwondo';
  }

  /**
   * Popup duration display:
   * - Taekwondo uses home-aligned H:M (supports minute decimals like 6.5)
   * - Other sports keep rounded H:M
   */
  getPopupDurationDisplay(match: any): string {
    const durationMs = Number(match?.duration);

    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      return '--:--';
    }

    if (this.isGuestTaekwondoSport()) {
      // Same heuristic as individual/guest taekwondo cards:
      // small values are minutes (possibly decimal), large values are milliseconds.
      const isMinutesValue = durationMs < 10000;
      const totalMinutes = isMinutesValue ? durationMs : durationMs / 60000;
      if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
        return '--:--';
      }
      const hours = Math.floor(totalMinutes / 60);
      const minsFloat = totalMinutes % 60;
      const minsInt = Math.floor(minsFloat);
      const hasFraction = Math.abs(minsFloat - minsInt) > 0.0001;
      const minsDisplay = hasFraction ? minsFloat.toFixed(1).replace(/\.0$/, '') : String(minsInt);
      return `${hours}:${minsDisplay}`;
    }

    // Always use floor to avoid rounding bugs
    const hoursPart = Math.floor(durationMs / 3600000);
    const minsPart = Math.floor((durationMs % 3600000) / 60000);

    // Optional: keep consistent formatting across all cases
    return `${hoursPart}:${String(minsPart).padStart(2, '0')}`;
  }

  isGuestAthleticPopupMatch(match: any): boolean {
    if (String(this.sportType || '').toLowerCase() !== 'athletic') {
      return false;
    }
    const athleticPlayers = Array.isArray(match?.athleticPlayers) ? match.athleticPlayers : [];
    const apiPlayers = Array.isArray(match?.players) ? match.players : [];
    return athleticPlayers.length > 0 || apiPlayers.length > 0;
  }

  getAthleticPopupPlayers(match: any): any[] {
    if (!this.isGuestAthleticPopupMatch(match)) {
      return [];
    }
    const athleticPlayers = Array.isArray(match?.athleticPlayers) ? match.athleticPlayers : [];
    if (athleticPlayers.length > 0) {
      return athleticPlayers.map((player: any) => ({
        name:
          this.api.currentLanguage === 'ar'
            ? (player?.arabicName || player?.name || player?.fullName || '--')
            : (player?.name || player?.fullName || player?.arabicName || '--'),
        school:
          this.api.currentLanguage === 'ar'
            ? (player?.schoolAr || player?.school || '--')
            : (player?.school || player?.schoolAr || '--'),
      }));
    }

    const apiPlayers = Array.isArray(match?.players) ? match.players : [];
    return apiPlayers.map((player: any) => {
      const fullName =
        this.api.currentLanguage === 'ar'
          ? (player?.playerDetail?.arabicFullName || player?.playerDetail?.fullName)
          : (player?.playerDetail?.fullName || player?.playerDetail?.arabicFullName);

      const schoolName =
        this.api.currentLanguage === 'ar'
          ? (player?.schoolDetail?.ar || player?.schoolDetail?.en)
          : (player?.schoolDetail?.en || player?.schoolDetail?.ar);

      return {
        name: fullName || '--',
        school: schoolName || '--',
      };
    });
  }

  private getPopupParticipantInfo(match: any, side: 'a' | 'b'): any {
    const teamInfo = side === 'a' ? match?.teamId_a_Info : match?.teamId_b_Info;
    if (!this.isGuestTaekwondoSport()) {
      return teamInfo;
    }
    return side === 'a'
      ? (match?.playerId_a_Info || match?.playerId_a || teamInfo)
      : (match?.playerId_b_Info || match?.playerId_b || teamInfo);
  }

  getPopupParticipantName(match: any, side: 'a' | 'b'): string {
    const info = this.getPopupParticipantInfo(match, side);
    const isArabic = this.api.currentLanguage === 'ar';
    const rawName = isArabic
      ? (
        info?.arabicName ||
        info?.fullNameArabic ||
        info?.arabicFullName ||
        info?.ar ||
        info?.name ||
        info?.fullName ||
        info?.en ||
        ''
      )
      : (
        info?.name ||
        info?.fullName ||
        info?.en ||
        info?.arabicName ||
        info?.fullNameArabic ||
        info?.arabicFullName ||
        info?.ar ||
        ''
      );
    return this.fixTeamName(rawName) || '--';
  }

  getPopupParticipantSchoolInfo(match: any, side: 'a' | 'b'): any {
    const defaultSchool = side === 'a' ? match?.teamId_a_SchoolInfo : match?.teamId_b_SchoolInfo;
    if (!this.isGuestTaekwondoSport()) {
      return defaultSchool;
    }

    const info = this.getPopupParticipantInfo(match, side);
    const school =
      info?.school ||
      info?.schoolId ||
      info?.schoolInfo ||
      info?.userId?.schoolId ||
      defaultSchool;

    if (typeof school === 'string') {
      return { en: school, ar: school };
    }
    return school || defaultSchool;
  }

  getPopupCityName(match: any): string {
    const city =
      match?.fieldInfo?.cityInfo ||
      match?.fieldInfo?.city ||
      match?.cityInfo ||
      match?.city ||
      match?.educationAdminDetail?.cityInfo;
    if (!city) return '--';
    if (typeof city === 'string') return city;
    return this.api.currentLanguage === 'en' ? (city?.en || city?.name || '--') : (city?.ar || city?.name || '--');
  }

  fixTeamName(name: string | null | undefined): string {
    if (!name) return '--';

    const lang = this.api.currentLanguage;

    // 1. Remove hidden RTL/LTR unicode controls
    let cleaned = name.replace(/[\u202A-\u202E\u200E\u200F]/g, '');

    // 2. Normalize underscore spacing
    cleaned = cleaned.replace(/\s*_\s*/g, '_');

    // 3. Fix multiple underscores
    cleaned = cleaned.replace(/_+/g, '_');

    // Split into sections
    let parts = cleaned.split('_');
    // Example: ["ابتدائية المعرفة الأهلية", "أبطال المعرفة الأهلية", "1", "U9"]

    // Only Arabic fixes needed
    if (lang === 'ar') {
      const last = parts[parts.length - 1];     // U9
      const secondLast = parts[parts.length - 2]; // 1

      // Flip only the last two items
      parts[parts.length - 1] = last;
      parts[parts.length - 2] = secondLast;
    }

    // Apply LTR isolation to English/number items
    parts = parts.map(p => /[A-Za-z0-9]/.test(p) ? `\u2066${p}\u2069` : p);

    return parts.join('_');
  }



  formatDate(timestamp: number): string | null {
    const ms = parseMatchStartToMillis(timestamp);
    if (ms === null) {
      return null;
    }
    return this.datePipe.transform(new Date(ms), 'EEEE, MMM dd, yyyy | h:mm a');
  }

  /**
   * Get team expansion key (includes match type and index for uniqueness)
   */
  getTeamExpansionKey(matchType: string, matchIndex: number, teamPosition: 'a' | 'b'): string {
    return `${matchType}_${matchIndex}_team_${teamPosition}`;
  }

  /**
   * Get school expansion key (includes match type and index for uniqueness)
   */
  getSchoolExpansionKey(matchType: string, matchIndex: number, teamPosition: 'a' | 'b'): string {
    return `${matchType}_${matchIndex}_school_${teamPosition}`;
  }

  /**
   * Get team name display with truncation and expandable ellipsis
   */
  getTeamNameDisplay(matchType: string, matchIndex: number, teamPosition: 'a' | 'b', teamName: string | null | undefined, maxLength: number = 40): string {
    if (!teamName) return '--';

    const fullName = this.fixTeamName(teamName);
    const expansionKey = this.getTeamExpansionKey(matchType, matchIndex, teamPosition);
    const isExpanded = this.expandedTeamNames.has(expansionKey);

    if (isExpanded || fullName.length <= maxLength) {
      return fullName;
    }

    // Show first part of name and put ellipsis at the end (left side visually for RTL)
    const truncated = fullName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(0,0,0,0.5); cursor: pointer; text-decoration: underline; display: inline-block;">...</span>';
  }

  /**
   * Toggle team name expansion
   */
  toggleTeamNameExpansion(matchType: string, matchIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getTeamExpansionKey(matchType, matchIndex, teamPosition);
    const schoolKey = this.getSchoolExpansionKey(matchType, matchIndex, teamPosition);

    if (this.expandedTeamNames.has(expansionKey)) {
      this.expandedTeamNames.delete(expansionKey);
      this.expandedSchoolNames.delete(schoolKey);
    } else {
      this.expandedTeamNames.add(expansionKey);
      // Show full school under the player in one action (layout stacks; avoids school hidden beside name).
      this.expandedSchoolNames.add(schoolKey);
    }
    this.cdr.detectChanges();
  }

  /**
   * Check if team name is expanded
   */
  isTeamNameExpanded(matchType: string, matchIndex: number, teamPosition: 'a' | 'b'): boolean {
    const expansionKey = this.getTeamExpansionKey(matchType, matchIndex, teamPosition);
    return this.expandedTeamNames.has(expansionKey);
  }

  /**
   * Get team name direction
   */
  getTeamNameDirection(teamName: string | null | undefined): 'rtl' | 'ltr' | 'auto' {
    return 'rtl';
  }

  /**
   * Get full team name for tooltip
   */
  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.fixTeamName(teamName);
  }

  /**
   * Get school name display with truncation and expandable ellipsis
   */
  getSchoolNameDisplay(matchType: string, matchIndex: number, teamPosition: 'a' | 'b', schoolInfo: any, maxLength: number = 30): string {
    if (!schoolInfo) return '--';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return '--';

    const expansionKey = this.getSchoolExpansionKey(matchType, matchIndex, teamPosition);
    const isExpanded = this.expandedSchoolNames.has(expansionKey);

    if (isExpanded || schoolName.length <= maxLength) {
      return schoolName;
    }

    // Show first part of name and put ellipsis at the end (left side visually for RTL)
    const truncated = schoolName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(100,100,100,0.7); cursor: pointer; text-decoration: underline; display: inline-block;">...</span>';
  }

  /**
   * Toggle school name expansion
   */
  toggleSchoolNameExpansion(matchType: string, matchIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getSchoolExpansionKey(matchType, matchIndex, teamPosition);

    if (this.expandedSchoolNames.has(expansionKey)) {
      this.expandedSchoolNames.delete(expansionKey);
    } else {
      this.expandedSchoolNames.add(expansionKey);
    }
    this.cdr.detectChanges();
  }

  /**
   * Check if school name is expanded
   */
  isSchoolNameExpanded(matchType: string, matchIndex: number, teamPosition: 'a' | 'b'): boolean {
    const expansionKey = this.getSchoolExpansionKey(matchType, matchIndex, teamPosition);
    return this.expandedSchoolNames.has(expansionKey);
  }

  /**
   * Get school name direction
   */
  getSchoolNameDirection(schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!schoolInfo) return 'auto';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return 'auto';

    // Check if school name contains Arabic characters
    const hasArabicChars = /[\u0600-\u06FF]/.test(schoolName);
    return hasArabicChars ? 'rtl' : 'ltr';
  }

  /**
   * Get full school name for tooltip
   */
  getFullSchoolName(schoolInfo: any): string {
    if (!schoolInfo) return '--';
    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    return schoolName || '--';
  }

  isResultApproved(match: any): boolean {
    // Guest APIs are inconsistent: some responses provide `resultStatus`,
    // others only have `status` + `isResultAdded`. Treat "Completed + result added"
    // as approved for display purposes in guest calendar popup (esp. volleyball sets).
    if (match?.resultStatus) {
      return String(match.resultStatus).trim().toLowerCase() === 'approved';
    }

    const isCompleted = match?.status === 'Completed';
    const hasResultAdded = match?.isResultAdded === true;
    if (isCompleted && hasResultAdded) return true;

    // Fallback: if any volleyball set result is present, allow display.
    const v = match?.volleyball_results;
    const anySetAdded =
      v?.result_a?.isResultAdded === true ||
      v?.result_b?.isResultAdded === true ||
      v?.result_c?.isResultAdded === true ||
      v?.result_d?.isResultAdded === true ||
      v?.result_e?.isResultAdded === true;
    return isCompleted && anySetAdded;
  }

  hasVolleyballResultAdded(match: any): boolean {
    const v = match?.volleyball_results || match?.volleyballResults || match?.volleyBallResults;
    if (!v) return false;
    return (
      v?.result_a?.isResultAdded === true ||
      v?.result_b?.isResultAdded === true ||
      v?.result_c?.isResultAdded === true ||
      v?.result_d?.isResultAdded === true ||
      v?.result_e?.isResultAdded === true
    );
  }

  getAllVolleyballScores(match: any): Array<{ teamA: number; teamB: number }> {
    const v = match?.volleyball_results || match?.volleyballResults || match?.volleyBallResults;
    if (!v) return [];
    const setKeys = ['result_a', 'result_b', 'result_c', 'result_d', 'result_e'];
    const scores: Array<{ teamA: number; teamB: number }> = [];
    setKeys.forEach((key) => {
      const row = v?.[key];
      if (row?.isResultAdded === true) {
        scores.push({
          teamA: Number(row?.teamId_a_count || 0),
          teamB: Number(row?.teamId_b_count || 0),
        });
      }
    });
    return scores;
  }

  private toSafeNumberString(value: any): string {
    const n = Number(value);
    return Number.isFinite(n) ? String(n) : '0';
  }

  getDisplayTeamScore(match: any, team: 'a' | 'b'): string {
    return team === 'a'
      ? this.toSafeNumberString(match?.teamId_a_count)
      : this.toSafeNumberString(match?.teamId_b_count);
  }

  isGuestTaekwondoCompletedStatus(match: any): boolean {
    const status = String(match?.status || match?.matchstatus || '').trim().toLowerCase();
    const resultStatus = String(match?.resultStatus || '').trim().toLowerCase();
    return status === 'completed' || resultStatus === 'approved';
  }

  shouldShowPenaltyScore(match: any): boolean {
    return this.isResultApproved(match) && match?.isPenaltyResultAdded === true;
  }

  getDisplayPenaltyScore(match: any, team: 'a' | 'b'): string {
    if (!this.shouldShowPenaltyScore(match)) return '0';
    return team === 'a'
      ? this.toSafeNumberString(match?.teamId_a_penalty_count)
      : this.toSafeNumberString(match?.teamId_b_penalty_count);
  }

}
