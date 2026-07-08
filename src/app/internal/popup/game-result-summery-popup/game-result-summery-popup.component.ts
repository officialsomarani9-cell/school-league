import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';

@Component({
  selector: 'app-game-result-summery-popup',
  templateUrl: './game-result-summery-popup.component.html',
  styleUrls: ['./game-result-summery-popup.component.css']
})
export class GameResultSummeryPopupComponent implements OnInit {
  @Input() summaryData: any;
  @Output() closed: EventEmitter<void> = new EventEmitter<void>();

  constructor(public api: AuthService) { }

  ngOnInit(): void {
  }

  closeModal() {
    this.api.hideModal();
    setTimeout(() => {
      jQuery('.fade').remove();
      jQuery('body').removeClass('modal-open').removeAttr('style');
    }, 100);
    // Notify parent to refresh data after closing
    this.closed.emit();
  }

  getWinnerTeam() {
    if (this.summaryData?.teamAWins >= 3) {
      return this.summaryData?.teamA;
    } else if (this.summaryData?.teamBWins >= 3) {
      return this.summaryData?.teamB;
    }
    return null;
  }

  /**
   * Get text direction for team name based on content
   */
  getTeamNameDirection(teamData: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamData) return 'auto';

    const teamName = teamData?.name;
    if (!teamName) {
      // Fallback: check if school has Arabic name
      const schoolInfo = teamData?.schoolInfo || teamData?.schoolId || teamData?.schoolDetail;
      const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    // Remove any leading/trailing whitespace
    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if team name contains ANY Arabic characters (not just first character)
    const hasArabicChars = /[\u0600-\u06FF]/.test(trimmedName);

    if (hasArabicChars) {
      return 'rtl';
    }

    // Check if first character is English/Latin
    const firstChar = trimmedName.charAt(0);
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    if (isLatinChar) {
      return 'ltr';
    }

    // Fallback: check if school has Arabic name
    const schoolInfo = teamData?.schoolInfo || teamData?.schoolId || teamData?.schoolDetail;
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
   * Get text direction for school name based on content
   */
  getSchoolNameDirection(schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!schoolInfo) return 'auto';

    const schoolName = this.api.currentLanguage === 'en' ? schoolInfo?.en : schoolInfo?.ar;
    if (!schoolName) return 'auto';

    const trimmedName = schoolName.trim();
    if (trimmedName.length === 0) return 'auto';

    // Check if school name contains ANY Arabic characters
    const hasArabicChars = /[\u0600-\u06FF]/.test(trimmedName);

    if (hasArabicChars) {
      return 'rtl';
    }

    // Check if first character is English/Latin
    const firstChar = trimmedName.charAt(0);
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    return isLatinChar ? 'ltr' : 'auto';
  }

  /**
   * Get full school name for tooltip
   */
  getFullSchoolName(schoolInfo: any): string {
    if (!schoolInfo) return '--';
    return this.api.currentLanguage === 'en' ? (schoolInfo?.en || '--') : (schoolInfo?.ar || '--');
  }
}

declare var jQuery: any;
