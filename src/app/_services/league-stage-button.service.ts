import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';


export interface LeagueScopeSetting {
  _id: string;
  sportType: string;
  allowedScopes?: string;
  isSportTypeEnabled?: boolean;
  leagueType?: Array<{
    league: string;
    GROUPING_STAGE: boolean;
    KNOCKOUT?: boolean;
    FINAL_KNOCKOUT: boolean;
    isLeagueType?: boolean;
    [key: string]: any;
  }>;
  [key: string]: any;
}

/**
 * Visibility flags for league stage sub-buttons (GROUPING_STAGE, KNOCKOUT, FINAL_KNOCKOUT).
 */
export interface LeagueStageVisibility {
  showGroupingStage: boolean;
  showKnockout: boolean;
  showFinalKnockout: boolean;
}

export type LeagueTypeScope = 'GENERAL' | 'REGIONAL' | 'ELITE';

/**
 * Service used only by MyTeamsComponent for league stage button visibility.
 */
@Injectable({
  providedIn: 'root'
})
export class LeagueStageButtonService {

  private settingsSubject = new BehaviorSubject<LeagueScopeSetting[]>([]);
  public leagueScopeSettings$ = this.settingsSubject.asObservable();

  constructor() { }

  setLeagueScopeSettings(settings: LeagueScopeSetting[]): void {
    this.settingsSubject.next(settings || []);
  }

  getLeagueScopeSettings(): LeagueScopeSetting[] {
    return this.settingsSubject.value;
  }

  private getBySportType(sportType: string): LeagueScopeSetting | null {
    const list = this.settingsSubject.value;
    return list.find(s => (s.sportType || '').toLowerCase() === (sportType || '').toLowerCase()) || null;
  }

  getVisibility(sportType: string, leagueType: LeagueTypeScope): LeagueStageVisibility {
    const defaults: LeagueStageVisibility = {
      showGroupingStage: true,
      showKnockout: true,
      showFinalKnockout: true
    };

    const sportSettings = this.getBySportType(sportType);
    if (!sportSettings?.leagueType?.length) return defaults;

    const leagueTypeSettings = sportSettings.leagueType.find((lt: any) => lt.league === leagueType);
    if (!leagueTypeSettings) return defaults;

    const showKnockout = !!(
      leagueTypeSettings.KNOCKOUT === true ||
      (leagueTypeSettings as any).KNOCKOUT === true
    );

    return {
      showGroupingStage: !!leagueTypeSettings.GROUPING_STAGE,
      showKnockout,
      showFinalKnockout: !!leagueTypeSettings.FINAL_KNOCKOUT
    };
  }

  toLeagueTypeScope(leagueType: string): LeagueTypeScope | null {
    if (leagueType === 'generalLeague') return 'GENERAL';
    if (leagueType === 'regionalLeague' || leagueType === 'regional') return 'REGIONAL';
    if (leagueType === 'eliteLeague' || leagueType === 'elite') return 'ELITE';
    return null;
  }
}
