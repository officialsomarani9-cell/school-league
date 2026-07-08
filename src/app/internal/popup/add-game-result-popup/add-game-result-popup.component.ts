import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild, TemplateRef, ChangeDetectorRef, DoCheck } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray, FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'src/app/_services/auth.service';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from 'src/app/_services/storage.service';
declare var jQuery;
@Component({
  selector: 'app-add-game-result-popup',
  templateUrl: './add-game-result-popup.component.html',
  styleUrls: ['./add-game-result-popup.component.css']
})
export class AddGameResultPopupComponent implements OnInit, AfterViewInit, OnDestroy, DoCheck {
  @Output() submitEvent: EventEmitter<any> = new EventEmitter();
  @Input() resultDetail: any
  @Input() resultType: any;
  @Input() userRole: any;
  @Input() actionType: any;
  @ViewChild('summaryTemplate') summaryTemplate: TemplateRef<any>;
  @ViewChild('confirmation') confirmation: TemplateRef<any>;
  goalMakerDropdownA: any;
  goalMakerDropdownB: any;
  playerSettings: any = {};
  manofMatchSettings: any = {};
  team_A_Player: any;
  team_B_Player: any;
  team_A_Player_Volleyball: any = [];
  team_B_Player_Volleyball: any = [];
  resultForm: FormGroup
  goal_Maker_A_Setting: any = {};
  goal_Maker_B_Setting: any = {};
  isResultAdded: any = false;
  hideEditBtn: any = false;
  isEditResult: any = false;
  // Track async data readiness to properly patch form in edit mode
  private teamAPlayersLoaded: boolean = false;
  private teamBPlayersLoaded: boolean = false;
  private matchDetailLoaded: boolean = false;
  leagueId: any;
  editDetail: any;
  matchTime: any;
  pageType: string | null;
  sportType: any;
  playground_co: any;
  scouter_Id_Info: any;
  isDropdownDisabled: boolean = false;
  isDropdownDisabled1: boolean;
  isDropdownDisabled2: boolean;
  stage_type: string;
  stage: string;
  isBtnDisabled: boolean = false;
  isEditBtnDisbaled: boolean = true;
  showGoalMakerCountError: boolean = false; // Flag to show error message after submit attempt
  currentSet: number = 1; // For volleyball: current set number
  totalSets: number = 3; // For volleyball: default 3, can increase up to 5
  volleyballSetsData: any[] = [{}, {}, {}]; // Store data for sets
  isNextButtonDisabled: boolean = false; // Flag to disable Next button after click until new set loads
  teamAWins: number = 0; // Track wins for team A
  teamBWins: number = 0; // Track wins for team B
  currentSetTimelineData: any = {}; // Store current set's timeline data for view mode
  // Volleyball: after set 1 with 25-0/0-25 and Regular Win, hide reason on set 2 and avoid zero_case_match there
  volleyballSkipReasonAfterSet1RegularWin: boolean = false;
  reasonSettings: any = {}; // Settings for Select Reason dropdown
  selectWinnerSettings: any = {}; // Settings for Select Winner dropdown
  // Track the last zero_case_match we sent/received to show accurate status in summary popup
  lastZeroCaseMatch: string | null = null;
  persistentManOfMatch: any = { teamA: null, teamB: null }; // Track man of match across sets for volleyball
  teamAGoalMakerCounts: Map<string, number> = new Map(); // Track goal counts per player for team A (playerId -> count)
  teamBGoalMakerCounts: Map<string, number> = new Map(); // Track goal counts per player for team B (playerId -> count)
  // Per-team tracking for a selected player that has no goal count yet
  selectedPlayerWithoutCountA: string | null = null; // playerId for team A
  selectedPlayerWithoutCountB: string | null = null; // playerId for team B
  previousTeamAGoalMakerSelection: any[] = []; // Track previous selection for team A
  previousTeamBGoalMakerSelection: any[] = []; // Track previous selection for team B
  private injectInputFieldsTimeout: any = null; // Debounce timer for input field injection
  private isInjectingInputFields: boolean = false; // Flag to prevent multiple simultaneous injections
  private updateDisabledStateTimeout: any = null; // Debounce timer for updatePlayersDisabledState calls
  forVolleyballDisable: boolean = true;
  forVolleyballDisableB: boolean = true;
  mostGoalDisable: boolean = false;
  mostGoalDisableB: boolean = false;
  // Track last shown error toast to avoid rapid duplicates
  private lastErrorToastMessage: string | null = null;
  private lastErrorToastAtMs: number = 0;
  disableYes: boolean = false;
  disableNo: boolean = false;
  // Team name expansion functionality
  expandedTeamNames: Set<string> = new Set();
  // Listeners/observers to prevent duplicates and allow cleanup
  private mutationObserver?: MutationObserver;
  private dropdownClickListener?: (e: any) => void;
  private dropdownListenersInitialized: boolean = false;
  private showErrorOnce(errorMethod: () => void): void {
    // Clear any existing error messages before showing new one
    this.api.toastr.clear();

    // Small delay to ensure previous toast is cleared before showing new one
    setTimeout(() => {
      errorMethod();
    }, 50);
  }

  // Ensure form selections are patched only after players and match details are loaded in edit/view
  private tryPatchFormWithLoadedData() {
    if (!this.matchDetailLoaded) return;
    if (!(this.teamAPlayersLoaded && this.teamBPlayersLoaded)) return;
    if (!(this.isResultAdded || this.isEditResult)) return;
    // Re-patch to ensure dropdowns reflect selections after items are loaded
    this.patchEditFormData();
    // View/Edit: ensure knockoutResult is patched (handball FINAL_KNOCKOUT; football KNOCKOUT/FINAL_KNOCKOUT) so it shows in view too
    this.patchKnockoutResultFromEditDetail();
  }

  // Show an error toast but suppress rapid duplicates of the same message
  private showErrorToastOnce(message: string, suppressWindowMs: number = 1500): void {
    const now = Date.now();
    if (this.lastErrorToastMessage === message && (now - this.lastErrorToastAtMs) < suppressWindowMs) {
      return;
    }
    this.lastErrorToastMessage = message;
    this.lastErrorToastAtMs = now;
    this.api.toastr.error(message);
  }

  // Get timeline data source - use currentSetTimelineData for volleyball view mode, otherwise use editDetail
  getTimelineData(field: string): any[] {
    try {
      if (this.sportType === 'volleyball' && this.isResultAdded && !this.isEditResult && this.currentSetTimelineData) {
        const data = this.currentSetTimelineData[field];
        return Array.isArray(data) ? data : [];
      }
      const data = this.editDetail?.[field];
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('Error in getTimelineData:', error);
      return [];
    }
  }

  // Get winner team name - returns winner team name or null
  getWinnerTeamName(): string | null {
    if ((!this.isResultAdded && !this.isEditResult) || !this.editDetail) {
      return null;
    }

    if (this.sportType === 'volleyball') {
      // For volleyball, determine winner based on sets won
      if (this.editDetail?.volleyball_results) {
        let teamAWins = 0;
        let teamBWins = 0;

        const setMap = [
          { key: 'result_a', setNumber: 1 },
          { key: 'result_b', setNumber: 2 },
          { key: 'result_c', setNumber: 3 },
          { key: 'result_d', setNumber: 4 },
          { key: 'result_e', setNumber: 5 }
        ];

        for (const setInfo of setMap) {
          const resultData = this.editDetail.volleyball_results[setInfo.key];
          if (resultData && resultData.isResultAdded === true) {
            const teamA_count = +resultData.teamId_a_count || 0;
            const teamB_count = +resultData.teamId_b_count || 0;
            if (teamA_count > teamB_count) {
              teamAWins++;
            } else if (teamB_count > teamA_count) {
              teamBWins++;
            }
          }
        }

        // Only show winner if match is complete (a team has won 3 sets)
        if (teamAWins >= 3 || teamBWins >= 3) {
          if (teamAWins > teamBWins) {
            return this.resultDetail?.teamId_a_Info?.name || null;
          } else if (teamBWins > teamAWins) {
            return this.resultDetail?.teamId_b_Info?.name || null;
          }
        }
      }
      return null;
    } else {
      // For other sports, determine winner based on score
      const teamA_count = +this.editDetail?.teamId_a_count || 0;
      const teamB_count = +this.editDetail?.teamId_b_count || 0;

      if (teamA_count > teamB_count) {
        return this.resultDetail?.teamId_a_Info?.name || null;
      } else if (teamB_count > teamA_count) {
        return this.resultDetail?.teamId_b_Info?.name || null;
      }
      return null;
    }
  }

  // Check if score is 20-0 (show reason field)
  isScoreTwentyZero(): boolean {
    const teamA_count = this.resultForm.get('teamId_a_count')?.value;
    const teamB_count = this.resultForm.get('teamId_b_count')?.value;

    // Both values must be present and valid
    if (teamA_count === null || teamA_count === undefined || teamA_count === '' ||
      teamB_count === null || teamB_count === undefined || teamB_count === '') {
      return false;
    }

    const teamA = +teamA_count || 0;
    const teamB = +teamB_count || 0;
    return (teamA === 20 && teamB === 0) || (teamA === 0 && teamB === 20);
  }
  // Check if score is 20-0 (show reason field)
  isScoreZero(): boolean {
    const teamA_count = this.resultForm.get('teamId_a_count')?.value;
    const teamB_count = this.resultForm.get('teamId_b_count')?.value;

    // Both values must be present and valid
    if (teamA_count === null || teamA_count === undefined || teamA_count === '' ||
      teamB_count === null || teamB_count === undefined || teamB_count === '') {
      return false;
    }

    const teamA = +teamA_count || 0;
    const teamB = +teamB_count || 0;
    return (teamA === 0 && teamB === 0) || (teamA === 0 && teamB === 0);
  }
  // Disable submit only when both scores are blank or placeholder hyphens
  areScoresBlank(): boolean {
    const a = this.resultForm.get('teamId_a_count')?.value;
    const b = this.resultForm.get('teamId_b_count')?.value;
    const isBlank = (v: any) => v === null || v === undefined || v === '' || v === '-';
    return isBlank(a) && isBlank(b);
  }
  // Check if score is 3-0 or 0-3 (show reason field)
  isScoreThreeZero(): boolean {
    const teamA_count = this.resultForm.get('teamId_a_count')?.value;
    const teamB_count = this.resultForm.get('teamId_b_count')?.value;

    // Both values must be present and valid
    if (teamA_count === null || teamA_count === undefined || teamA_count === '' ||
      teamB_count === null || teamB_count === undefined || teamB_count === '') {
      return false;
    }

    const teamA = +teamA_count || 0;
    const teamB = +teamB_count || 0;
    return (teamA === 3 && teamB === 0) || (teamA === 0 && teamB === 3);
  }

  // Check if score is 25-0 or 0-25 (volleyball only)
  isScoreTwentyFiveZero(): boolean {
    // Only applicable for volleyball
    if (this.sportType !== 'volleyball') return false;
    // Show reason only for set 1
    if (this.currentSet !== 1) return false;
    const teamA_count = this.resultForm.get('teamId_a_count')?.value;
    const teamB_count = this.resultForm.get('teamId_b_count')?.value;
    if (teamA_count === null || teamA_count === undefined || teamA_count === '' ||
      teamB_count === null || teamB_count === undefined || teamB_count === '') {
      return false;
    }
    const teamA = +teamA_count || 0;
    const teamB = +teamB_count || 0;
    return (teamA === 25 && teamB === 0) || (teamA === 0 && teamB === 25);
  }

  // Volleyball special: set 1, 0-0 means both teams withdrawal
  private isVolleyballBothTeamsWithdrawCase(): boolean {
    if (this.sportType !== 'volleyball') return false;
    if (this.currentSet !== 1) return false;
    return this.isScoreZero();
  }

  // Check if score is 10-0 or 0-10 (handball only)
  isScoreTenZero(): boolean {
    const teamA_count = this.resultForm.get('teamId_a_count')?.value;
    const teamB_count = this.resultForm.get('teamId_b_count')?.value;
    if (teamA_count === null || teamA_count === undefined || teamA_count === '' ||
      teamB_count === null || teamB_count === undefined || teamB_count === '') {
      return false;
    }
    const teamA = +teamA_count || 0;
    const teamB = +teamB_count || 0;
    return (teamA === 10 && teamB === 0) || (teamA === 0 && teamB === 10);
  }

  // --- Sub-league knockout stage (KNOCKOUT/FINAL_KNOCKOUT) for football/handball: Select Winner for 0-0 or tie ---
  private isKnockoutSubLeagueType(sub: any): boolean {
    const s = String(sub || '').toUpperCase();
    return s === 'KNOCKOUT' || s === 'FINAL_KNOCKOUT';
  }

  isFINAL_KNOCKOUTFootballHandball(): boolean {
    const st = (this.sportType === 'football' || this.sportType === 'handball');
    const sub = this.isKnockoutSubLeagueType(this.resultDetail?.subLeagueType) || this.isKnockoutSubLeagueType(this.editDetail?.subLeagueType);
    return !!(st && sub);
  }
  /** True when subLeagueType is KNOCKOUT or FINAL_KNOCKOUT – use addMatchResultKnockoutOperation for all sport types. Used only for API URL choice. */
  shouldUseKnockoutOperationApi(): boolean {
    const sub = this.isKnockoutSubLeagueType(this.resultDetail?.subLeagueType) || this.isKnockoutSubLeagueType(this.editDetail?.subLeagueType);
    return !!sub;
  }
  isScoreTie(): boolean {
    const a = +(this.resultForm.get('teamId_a_count')?.value ?? 0);
    const b = +(this.resultForm.get('teamId_b_count')?.value ?? 0);
    return a > 0 && b > 0 && a === b;
  }
  showKnockoutSelectWinnerDropdown(): boolean {
    return this.isFINAL_KNOCKOUTFootballHandball() && (this.isScoreZero() || this.isScoreTie());
  }
  getKnockoutSelectWinnerOptions(): any[] {
    const lang = this.api.currentLanguage === 'en' ? 'en' : 'ar';
    const teamAName = this.resultDetail?.teamId_a_Info?.name || this.resultDetail?.team_a?.team_info?.name || (lang === 'en' ? 'Team A' : 'الفريق أ');
    const teamBName = this.resultDetail?.teamId_b_Info?.name || this.resultDetail?.team_b?.team_info?.name || (lang === 'en' ? 'Team B' : 'الفريق ب');
    const options: any[] = [
      { _id: 'teamAWin', en: teamAName, ar: teamAName, isDisabled: false },
      { _id: 'teamBWin', en: teamBName, ar: teamBName, isDisabled: false }
    ];
    if (this.isScoreZero()) {
      options.push({ _id: 'WithdrawBoth', en: 'Both Team Withdraw', ar: 'انسحاب كلا الفريقين', isDisabled: false });
    }
    return options;
  }
  knockoutSelectWinnerOptions: any[] = [];
  /** True when view should show knockout result label: handball FINAL_KNOCKOUT; football FINAL_KNOCKOUT or KNOCKOUT. */
  shouldShowKnockoutResultInView(): boolean {
    if (!this.editDetail || (this.sportType !== 'football' && this.sportType !== 'handball')) return false;
    const sub = this.editDetail?.subLeagueType || this.resultDetail?.subLeagueType;
    return this.isKnockoutSubLeagueType(sub);
  }
  /** Label for view mode when knockoutResult is set (football/handball FINAL_KNOCKOUT or football KNOCKOUT). */
  getKnockoutResultViewLabel(): string {
    const kr = this.editDetail?.knockoutResult;
    if (!kr || (kr !== 'WithdrawBoth' && kr !== 'teamAWin' && kr !== 'teamBWin')) return '';
    const lang = this.api.currentLanguage === 'en' ? 'en' : 'ar';
    if (kr === 'WithdrawBoth') return lang === 'en' ? 'Both Team Withdraw' : 'انسحاب كلا الفريقين';
    const teamAName = this.resultDetail?.teamId_a_Info?.name || this.resultDetail?.team_a?.team_info?.name || (lang === 'en' ? 'Team A' : 'الفريق أ');
    const teamBName = this.resultDetail?.teamId_b_Info?.name || this.resultDetail?.team_b?.team_info?.name || (lang === 'en' ? 'Team B' : 'الفريق ب');
    return kr === 'teamAWin' ? teamAName : teamBName;
  }
  updateKnockoutSelectWinnerOptions(): void {
    const newOpts = this.getKnockoutSelectWinnerOptions();
    const val = this.resultForm.get('knockoutSelectWinner')?.value;
    const selectedId = Array.isArray(val) && val[0] != null ? (val[0] as any)._id : null;
    this.knockoutSelectWinnerOptions = newOpts;
    if (selectedId) {
      const found = newOpts.find((o: any) => o._id === selectedId);
      if (found) this.resultForm.get('knockoutSelectWinner')?.patchValue([found], { emitEvent: false });
    }
  }
  hasKnockoutSelectWinnerValue(): boolean {
    const v = this.resultForm.get('knockoutSelectWinner')?.value;
    return Array.isArray(v) && v.length > 0 && v[0] != null;
  }
  /** Show zero_case_match badge: always for non-knockout; for football/handball knockout show only when 3-0/0-3 or 10-0/0-10 reason case has a value. */
  shouldShowZeroCaseMatchBadge(): boolean {
    if (!this.isFINAL_KNOCKOUTFootballHandball()) return true;
    const isReasonCase = (this.sportType === 'football' && this.isScoreThreeZero()) || (this.sportType === 'handball' && this.isScoreTenZero());
    return !!((isReasonCase && this.editDetail?.zero_case_match));
  }
  /** True when FINAL_KNOCKOUT and user selected "Both Team Withdraw" – used to disable both teams’ fields. */
  isKnockoutWithdrawBothSelected(): boolean {
    if (!this.isFINAL_KNOCKOUTFootballHandball()) return false;
    const v = this.resultForm.get('knockoutSelectWinner')?.value;
    const id = Array.isArray(v) && v[0] != null ? (v[0] as any)._id : null;
    return id === 'WithdrawBoth';
  }
  /** When FINAL_KNOCKOUT: disable both teams’ fields if WithdrawBoth selected; otherwise re-enable and sync with scores. */
  applyKnockoutWithdrawBothTeamFieldsState(): void {
    if (!this.isFINAL_KNOCKOUTFootballHandball()) return;
    const isWithdrawBoth = this.isKnockoutWithdrawBothSelected();
    const teamA = this.resultForm.get('teamId_a_count');
    const teamB = this.resultForm.get('teamId_b_count');
    const controls = [
      'teamId_a_goalMaker', 'teamId_a_yellowCard', 'teamId_a_redCard', 'teamId_a_topPlayer',
      'teamId_a_goalKeeper', 'teamId_a_manOfMatch', 'teamId_a_mostGoalMaker',
      'teamId_b_goalMaker', 'teamId_b_yellowCard', 'teamId_b_redCard', 'teamId_b_topPlayer',
      'teamId_b_goalKeeper', 'teamId_b_manOfMatch', 'teamId_b_mostGoalMaker'
    ];
    if (isWithdrawBoth) {
      teamA?.disable({ emitEvent: false });
      teamB?.disable({ emitEvent: false });
      controls.forEach(c => this.resultForm.get(c)?.disable({ emitEvent: false }));
      this.clearAllPlayerFields();
      this.teamAGoalMakerCounts.clear();
      this.teamBGoalMakerCounts.clear();
      this.cdr.detectChanges();
    } else {
      // In view mode keep main score fields disabled until Edit is clicked; only enable when editing
      if (this.isEditResult) {
        teamA?.enable({ emitEvent: false });
        teamB?.enable({ emitEvent: false });
        controls.forEach(c => this.resultForm.get(c)?.enable({ emitEvent: false }));
      }
      const a = +(this.resultForm.get('teamId_a_count')?.value ?? 0);
      const b = +(this.resultForm.get('teamId_b_count')?.value ?? 0);
      this.enableDisableTeamsCounts(a, b);
      this.cdr.detectChanges();
    }
  }

  /** Patches knockoutSelectWinner from editDetail knockoutResult. Handball: FINAL_KNOCKOUT; Football: FINAL_KNOCKOUT or KNOCKOUT. Call after load or when entering edit. */
  patchKnockoutResultFromEditDetail(): void {
    if (!this.editDetail || (this.sportType !== 'football' && this.sportType !== 'handball')) return;
    const sub = this.editDetail?.subLeagueType || this.resultDetail?.subLeagueType;
    const shouldPatch = this.isKnockoutSubLeagueType(sub);
    if (!shouldPatch) return;
    this.updateKnockoutSelectWinnerOptions();
    const opts = this.knockoutSelectWinnerOptions;
    const knockoutResult = this.editDetail.knockoutResult;
    if (knockoutResult === 'WithdrawBoth' || knockoutResult === 'teamAWin' || knockoutResult === 'teamBWin') {
      const o = opts.find((x: any) => x._id === knockoutResult);
      if (o) this.resultForm.get('knockoutSelectWinner')?.patchValue([o], { emitEvent: false });
    }
    this.applyKnockoutWithdrawBothTeamFieldsState();
    this.cdr.detectChanges();
  }

  // Check if reason is "Withdraw"
  isReasonWithdraw(): boolean {
    if (!this.isScoreTwentyZero() || this.sportType !== 'basketball') {
      return false;
    }
    const selectedReason = this.resultForm.get('selectReason')?.value;
    if (!selectedReason || !Array.isArray(selectedReason) || selectedReason.length === 0) {
      return false;
    }
    return selectedReason[0]?._id === 1 || selectedReason[0]?.en === 'Withdraw';
  }

  // Check if reason is "Loss"
  isReasonLoss(): boolean {
    if (!this.isScoreTwentyZero() || this.sportType !== 'basketball') {
      return false;
    }
    const selectedReason = this.resultForm.get('selectReason')?.value;
    if (!selectedReason || !Array.isArray(selectedReason) || selectedReason.length === 0) {
      return false;
    }
    return selectedReason[0]?._id === 2 || selectedReason[0]?.en === 'Loss';
  }

  // Check if Team A is the winning team (for Loss reason)
  isTeamAWinner(): boolean {
    const teamA_count = this.resultForm.get('teamId_a_count')?.value;
    const teamB_count = this.resultForm.get('teamId_b_count')?.value;
    const teamA = +teamA_count || 0;
    const teamB = +teamB_count || 0;
    return teamA > teamB;
  }

  // Check if Team A player fields should be shown
  shouldShowTeamAPlayerFields(): boolean {
    // If reason is Withdraw, hide all fields
    if (this.isReasonWithdraw()) {
      return false;
    }
    // If reason is Loss (basketball 20-0), keep player fields visible for both teams
    if (this.isReasonLoss()) {
      return true;
    }
    // Otherwise, show all fields (normal case)
    return true;
  }

  // Check if Team B player fields should be shown
  shouldShowTeamBPlayerFields(): boolean {
    // If reason is Withdraw, hide all fields
    if (this.isReasonWithdraw()) {
      return false;
    }
    // If reason is Loss (basketball 20-0), keep player fields visible for both teams
    if (this.isReasonLoss()) {
      return true;
    }
    // Otherwise, show all fields (normal case)
    return true;
  }

  // Returns true if any reason selection corresponds to a withdrawal
  // Covers all score contexts (0-0, 3-0/0-3, 20-0) and both labels "Withdraw" and "Withdrawal"
  isWithdrawalSelected(): boolean {
    const selectedReason = this.resultForm.get('selectReason')?.value;
    if (!selectedReason || !Array.isArray(selectedReason) || selectedReason.length === 0) {
      return false;
    }
    const firstReason = selectedReason[0];
    const label = (firstReason?.en || firstReason?.ar || '').toString().toLowerCase();
    // Commonly, _id 2 is Withdraw in 0-0/3-0/10-0/25-0 contexts (non-basketball)
    return (firstReason && firstReason._id === 2) || label.includes('withdraw') || label.includes('انسحاب');
  }
  // Only for 0-0 and Withdraw selected -> WithdrawBoth
  isWithdrawalZero_ZeroSelected(): boolean {
    const selectedReason = this.resultForm.get('selectReason')?.value;
    if (!selectedReason || !Array.isArray(selectedReason) || selectedReason.length === 0) {
      return false;
    }
    const firstReason = selectedReason[0];
    const label = (firstReason?.en || firstReason?.ar || '').toString().toLowerCase();
    return this.isScoreZero() && ((firstReason && firstReason._id === 2) || label.includes('withdraw') || label.includes('انسحاب'));
  }
  // Returns true if reason selection corresponds to a draw
  isDrawSelected(): boolean {
    const selectedReason = this.resultForm.get('selectReason')?.value;
    if (!selectedReason || !Array.isArray(selectedReason) || selectedReason.length === 0) {
      return false;
    }
    const firstReason = selectedReason[0];
    const label = (firstReason?.en || firstReason?.ar || '').toString().toLowerCase();
    // In 0-0 contexts: _id 1 is usually Draw
    return (firstReason && firstReason._id === 1) || label.includes('draw') || label.includes('تعادل');
  }

  // Patch selectReason control from existing zero_case_match for all supported sports
  private patchReasonFromZeroCaseMatch(): void {
    // Handball FINAL_KNOCKOUT & football KNOCKOUT/FINAL_KNOCKOUT: only skip patching for 0-0/tie (knockout winner); allow for 3-0/0-3 and 10-0/0-10
    if (this.isFINAL_KNOCKOUTFootballHandball()) {
      const isReasonCase = (this.sportType === 'football' && this.isScoreThreeZero()) || (this.sportType === 'handball' && this.isScoreTenZero());
      if (!isReasonCase) return;
    }
    const zeroCase = this.editDetail?.zero_case_match;
    if (!zeroCase) return;
    // Basketball: Withdraw or Loss
    if (this.sportType === 'basketball') {
      const reasonData = [
        { _id: 1, en: 'Withdraw', ar: 'انسحاب' },
        { _id: 2, en: 'Loss', ar: 'خسارة' }
      ];
      const selectedReason = reasonData.find(r => r.en === zeroCase);
      console.log("selectedReason>>>>", selectedReason);
      if (selectedReason) {
        this.resultForm.get('selectReason')?.patchValue([selectedReason], { emitEvent: false });
        console.log("vasketball form>>>>", this.resultForm);
        this.cdr.detectChanges();
      }
      return;
    }
    // Volleyball: Withdrawal / RegularWin / WithdrawBoth
    if (this.sportType === 'volleyball') {
      const withdraw = { _id: 2, en: 'Withdraw', ar: 'انسحاب' };
      const regularWin = { _id: 1, en: 'Regular Win', ar: 'فوز عادي' };
      if (zeroCase === 'Withdraw' || zeroCase === 'WithdrawBoth') {
        this.resultForm.get('selectReason')?.patchValue([withdraw], { emitEvent: false });
        this.cdr.detectChanges();
      } else if (zeroCase === 'RegularWin') {
        this.resultForm.get('selectReason')?.patchValue([regularWin], { emitEvent: false });
        this.cdr.detectChanges();
      }
      return;
    }
    // Football/Handball: Draw or Withdrawal/WithdrawBoth
    if (this.sportType === 'football' || this.sportType === 'handball') {
      const draw = { _id: 1, en: 'Draw', ar: 'تعادل عادي' };
      const regularWin = { _id: 1, en: 'Regular Win', ar: 'فوز عادي' };
      const withdraw = { _id: 2, en: 'Withdraw', ar: 'انسحاب' };
      if (zeroCase === 'Draw') {
        this.resultForm.get('selectReason')?.patchValue([draw], { emitEvent: false });
        this.cdr.detectChanges();
      }
      else if (zeroCase === 'Withdraw' || zeroCase === 'WithdrawBoth') {
        console.log("withdraw>>>>", withdraw);
        this.resultForm.get('selectReason')?.patchValue([withdraw], { emitEvent: false });
        this.cdr.detectChanges();
      }
      else if (zeroCase === 'RegularWin') {
        console.log("regularWin>>>>", regularWin);
        this.resultForm.get('selectReason')?.patchValue([regularWin], { emitEvent: false });
        console.log("regularWin>>>>", this.resultForm);
        this.cdr.detectChanges();
      }
    }
  }

  // Clear the selected reason if any is currently selected
  resetSelectReason(): void {
    const control = this.resultForm.get('selectReason');
    const currentValue = control?.value;
    if (Array.isArray(currentValue) && currentValue.length > 0) {
      control?.patchValue([], { emitEvent: true });
      this.cdr.detectChanges();
    }
  }

  // Returns true when there is already a selected reason in the control
  private hasReasonSelected(): boolean {
    const selected = this.resultForm.get('selectReason')?.value;
    return Array.isArray(selected) && selected.length > 0;
  }

  // Handle score change to apply default reason for 0-0 in basketball/volleyball
  handleScoreChanged(): void {
    if (this.isFINAL_KNOCKOUTFootballHandball()) {
      this.resultForm.get('knockoutSelectWinner')?.patchValue([], { emitEvent: false });
      this.updateKnockoutSelectWinnerOptions();
    }
    const isZero = this.isScoreZero();

    // For 0-0 cases
    if (isZero) {
      // Basketball/Volleyball: default to Withdrawal only if nothing selected yet
      if (this.sportType === 'basketball' || this.sportType === 'volleyball') {
        if (!this.hasReasonSelected()) {
          const withdraw = [{ _id: 2, en: 'Withdraw', ar: 'انسحاب' }];
          this.resultForm.get('selectReason')?.patchValue(withdraw, { emitEvent: true });
          this.cdr.detectChanges();
        }
        return;
      }
      // Football/Handball: keep existing selection (Draw/Withdrawal) if any, do not clear
      return;
    }

    // Volleyball: when 25-0 or 0-25, keep existing reason (Regular Win/Withdrawal) - don't clear
    if (this.sportType === 'volleyball' && this.isScoreTwentyFiveZero()) {
      return;
    }
    // Basketball: when 20-0 or 0-20, keep existing reason (Withdraw/Loss) - don't clear
    if (this.sportType === 'basketball' && this.isScoreTwentyZero()) {
      return;
    }
    // Football: when 3-0 or 0-3, keep existing reason (Regular Win/Withdraw) - don't clear
    if (this.sportType === 'football' && this.isScoreThreeZero()) {
      return;
    }
    // Handball: when 10-0 or 0-10, keep existing reason (Regular Win/Withdraw) - don't clear
    if (this.sportType === 'handball' && this.isScoreTenZero()) {
      return;
    }

    // Non 0-0: clear any previously selected reason
    this.resetSelectReason();
  }

  // Require Select Reason when special score rules apply
  private isReasonSelectionRequiredForCurrentForm(): boolean {
    if (this.sportType === 'football' && this.isScoreThreeZero()) return true;
    // Football: also require reason selection for 0-0 (Draw/Withdraw)
    if (this.sportType === 'football' && this.isScoreZero()) return true;
    if (this.sportType === 'handball' && this.isScoreTenZero()) return true;
    // Handball: also require reason selection for 0-0 (Draw/Withdraw)
    if (this.sportType === 'handball' && this.isScoreZero()) return true;
    if (this.sportType === 'basketball' && this.isScoreTwentyZero()) return true;
    if (this.sportType === 'volleyball' && this.isScoreTwentyFiveZero()) return true; // set 1 only
    return false;
  }

  private showReasonRequiredError(): void {
    const msgEn = 'Please select a reason before submitting this result.';
    const msgAr = 'يرجى اختيار السبب قبل إرسال النتيجة.';
    this.api.toastr.error(this.api.currentLanguage == 'en' ? msgEn : msgAr);
  }

  // For volleyball set validation using set data (used in submitVolleyballSet/nextSet)
  private isReasonRequiredForVolleyballSet(setNumber: number, setData: any): boolean {
    if (this.sportType !== 'volleyball') return false;
    if (setNumber !== 1) return false;
    const a = +setData?.teamId_a_count || 0;
    const b = +setData?.teamId_b_count || 0;
    return (a === 25 && b === 0) || (a === 0 && b === 25);
  }

  pendingSetData: any; // Store set data before confirmation
  summaryData: any; // Store summary data for popup
  hasEmittedRefreshAfterSubmit: boolean = false; // Ensure we only refresh once per completion
  winnerOptions: any[] = [];

  constructor(
    public api: AuthService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private translate: TranslateService,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {
    this.playerSettings = {
      singleSelection: false,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'fullName' : 'arabicFullName',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 1,
      allowSearchFilter: true,
      disabledField: 'disabled',
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
      enableCheckAll: true
    }

    this.manofMatchSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'fullName' : 'arabicFullName',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 1,
      allowSearchFilter: true,
      disabledField: 'disabled',
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'

    }
    this.goal_Maker_A_Setting = {
      singleSelection: false,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'fullName' : 'arabicFullName',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 1,
      allowSearchFilter: true,
      disabledField: 'disabled', // Enable in add mode
      limitSelection: 0,
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
      enableCheckAll: true
    }
    this.goal_Maker_B_Setting = {
      singleSelection: false,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'fullName' : 'arabicFullName',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 1,
      allowSearchFilter: true,
      disabledField: 'disabled', // Enable in add mode
      limitSelection: 0,
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
      enableCheckAll: true
    }

    this.reasonSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 1,
      allowSearchFilter: false,
      disabledField: 'disabled',
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
    }
    this.selectWinnerSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 1,
      allowSearchFilter: false,
      disabledField: 'isDisabled',
      closeDropDownOnSelection: false,
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
    }

    this.resultForm = this.fb.group({
      "leagueId": "",
      "groupId": "",
      "lead": "",
      "leagueType": "",
      "subLeagueType": "",
      "teamId_a": "",
      "teamId_a_count": ["", Validators.required],
      "teamId_a_goalMaker": [""],
      "teamId_a_goalMaker_count": this.fb.array([]), // FormArray to store goal counts as [{_id, goalCount}]
      "teamId_a_yellowCard": [""],
      "teamId_a_redCard": [""],
      "teamId_a_topPlayer": [""],
      "teamId_a_goalKeeper": [""],
      "teamId_a_manOfMatch": [""],
      "teamId_a_mostGoalMaker": [""],
      "teamId_b": "",
      "teamId_b_count": ["", Validators.required],
      "teamId_b_goalMaker": [""],
      "teamId_b_goalMaker_count": this.fb.array([]), // FormArray to store goal counts as [{_id, goalCount}]
      "teamId_b_yellowCard": [""],
      "teamId_b_redCard": [""],
      "teamId_b_topPlayer": [""],
      "teamId_b_goalKeeper": [""],
      "teamId_b_manOfMatch": [""],
      "teamId_b_mostGoalMaker": [""],
      "teamId_a_bestSetter": [""],
      "teamId_b_bestSetter": [""],
      "selectReason": [""],
      "knockoutSelectWinner": [[]]
    })
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.stage_type = routeParams ? routeParams['type'] : '';
    this.stage = routeParams ? routeParams['stage'] : '';
    this.pageType = this.storageService.getItem('pageType');

  }

  ngAfterViewInit(): void {
    this.winnerOptions = [
      {
        _id: 'teamAWin',
        en: this.resultDetail?.teamId_a_Info?.name,
        ar: this.resultDetail?.teamId_a_Info?.name
      },
      {
        _id: 'teamBWin',
        en: this.resultDetail?.teamId_b_Info?.name,
        ar: this.resultDetail?.teamId_b_Info?.name
      },
      {
        _id: 'WithdrawBoth',
        en: 'Both Team Withdraw',
        ar: 'انسحاب كلا الفريقين'
      }
    ];;
    console.log("winnerOptions>>>>>>>>>", this.winnerOptions);
    this.playground_co = this.pageType == 'groupingStage' ? this.resultDetail.play_ground_co_Id_Info ? this.resultDetail.play_ground_co_Id_Info[0] : '' : this.resultDetail.play_ground_co_details;
    this.scouter_Id_Info = this.pageType == 'groupingStage' ? this.resultDetail.scouter_Id_Info ? this.resultDetail.scouter_Id_Info : '' : this.resultDetail.scouter_Id_details;

    // Prevent backdrop clicks from closing the modal
    setTimeout(() => {
      const backdrop = document.querySelector('.modal-backdrop');
      if (backdrop) {
        backdrop.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          return false;
        }, true);
      }

      // Setup goal maker dropdown input injection
      this.setupGoalMakerDropdownInputs();
    }, 100);
  }
  // get winnerOptions() {
  //   return 
  // }



  ngOnInit(): void {
    this.sportType = this.resultDetail.league_Info.sportType ? this.resultDetail.league_Info.sportType : this.resultDetail.sportType;
    // Initialize volleyball sets
    if (this.sportType === 'volleyball') {
      this.currentSet = 1;
      this.totalSets = 3;
      this.volleyballSetsData = [{}, {}, {}];
      this.teamAWins = 0;
      this.teamBWins = 0;
      this.persistentManOfMatch = { teamA: null, teamB: null }; // Initialize persistent man of match

      // If resultDetail already has volleyball_results, initialize from it
      if (this.resultDetail?.volleyball_results) {
        this.initializeVolleyballSetsFromData(this.resultDetail.volleyball_results);
      }
    }
    if (this.sportType == 'football' || this.sportType == 'handball') {
      //this.resultForm.controls['teamId_a_goalKeeper'].setValidators([Validators.required]);
      //this.resultForm.controls['teamId_b_goalKeeper'].setValidators([Validators.required]);
      this.resultForm.controls['teamId_a_bestSetter'].setValidators([]);
      this.resultForm.controls['teamId_b_bestSetter'].setValidators([]);
    } else if (this.sportType == 'volleyball' || this.sportType == 'basketball') {
      //this.resultForm.controls['teamId_a_goalKeeper'].setValidators([]);
      //this.resultForm.controls['teamId_b_goalKeeper'].setValidators([]);
      this.resultForm.controls['teamId_a_bestSetter'].setValidators([]);
      this.resultForm.controls['teamId_b_bestSetter'].setValidators([]);
    }
    //this.resultForm.controls['teamId_a_goalKeeper'].updateValueAndValidity();
    //this.resultForm.controls['teamId_b_goalKeeper'].updateValueAndValidity();
    this.resultForm.controls['teamId_a_bestSetter'].updateValueAndValidity();
    this.resultForm.controls['teamId_b_bestSetter'].updateValueAndValidity();

    this.isResultAdded = this.resultDetail?.isResultAdded
    this.hideEditBtn = this.resultDetail?.hideEditBtn
    this.pageType = this.stage_type
    // this.pageType == null ? this.pageType = this.stage_type : '';
    this.pageType == 'general' ? this.pageType = 'groupingStage' : '';

    // Disable count inputs in view mode initially
    if (this.isResultAdded && !this.isEditResult) {
      this.resultForm.get('teamId_a_count')?.disable();
      this.resultForm.get('teamId_b_count')?.disable();
    }

    // Disable most goal maker for volleyball sportType (same as basketball)
    if (this.sportType === 'volleyball') {
      this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
      this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
    }

    // Set disabledField based on initial edit mode state
    this.updateDropdownDisabledField();

    this.getTeamMatchById()
    // if (this.pageType == 'FINAL_KNOCKOUT' || this.pageType == 'finalKnockout') this.getGroupsArrangement()
    // if (this.pageType == 'groupingStage') this.getscheduleDates()
    let teamId_a = this.resultDetail?.teamId_a
    let teamId_b = this.resultDetail?.teamId_b
    let obj: any = {}
    obj.teamId = teamId_a
    obj.matchId = this.resultDetail._id;
    this.api.getData(this.api.apiUrl.teamPlayers, obj).subscribe((resp: any) => {
      this.team_A_Player = resp.data.data;
      this.team_A_Player_Volleyball = resp.data.data
      this.teamAPlayersLoaded = true;
      this.tryPatchFormWithLoadedData();
    })
    this.api.getData(this.api.apiUrl.teamPlayers, { teamId: teamId_b, matchId: this.resultDetail._id }).subscribe((resp: any) => {
      this.team_B_Player = resp.data.data;
      this.team_B_Player_Volleyball = resp.data.data
      this.teamBPlayersLoaded = true;
      this.tryPatchFormWithLoadedData();
    })

    // Setup man of match mutual exclusivity - only one team can have man of match selected
    this.setupManOfMatchMutualExclusivity();

    // Setup reason field subscription to clear player fields when reason changes
    this.setupReasonFieldSubscription();

    // FINAL_KNOCKOUT: disable both teams’ fields when "Both Team Withdraw" is selected
    this.resultForm.get('knockoutSelectWinner')?.valueChanges.subscribe(() => {
      this.applyKnockoutWithdrawBothTeamFieldsState();
    });

    // Setup goal maker change subscriptions
    this.resultForm.get('teamId_a_goalMaker')?.valueChanges.subscribe((value: any) => {
      this.onGoalMakerAChange(value || []);
    });

    this.resultForm.get('teamId_b_goalMaker')?.valueChanges.subscribe((value: any) => {
      this.onGoalMakerBChange(value || []);
    });

    // Listen to score changes to update disabled state in real-time
    this.resultForm.get('teamId_a_count')?.valueChanges.subscribe(() => {
      // Apply default/clear reason based on score
      this.handleScoreChanged();
      // Edit mode: handball FINAL_KNOCKOUT / football KNOCKOUT – when team A score changes from loaded value, reset that team's fields
      if (this.shouldResetTeamFieldsOnScoreChangeInEdit()) {
        const newA = +(this.resultForm.get('teamId_a_count')?.value ?? 0);
        const loadedA = +(this.editDetail?.teamId_a_count ?? 0);
        if (newA !== loadedA) {
          this.resetTeamAFieldsForKnockoutEdit();
        }
      }
      // Update disabled state when score changes
      this.debouncedUpdatePlayersDisabledState('A', undefined, true);
    });

    this.resultForm.get('teamId_b_count')?.valueChanges.subscribe(() => {
      // Apply default/clear reason based on score
      this.handleScoreChanged();
      // Edit mode: handball FINAL_KNOCKOUT / football KNOCKOUT – when team B score changes from loaded value, reset that team's fields
      if (this.shouldResetTeamFieldsOnScoreChangeInEdit()) {
        const newB = +(this.resultForm.get('teamId_b_count')?.value ?? 0);
        const loadedB = +(this.editDetail?.teamId_b_count ?? 0);
        if (newB !== loadedB) {
          this.resetTeamBFieldsForKnockoutEdit();
        }
      }
      // Update disabled state when score changes
      this.debouncedUpdatePlayersDisabledState('B', undefined, true);
    });

  }

  // Setup input fields inside dropdown list
  setupGoalMakerDropdownInputs() {
    // Ensure we initialize listeners only once to avoid duplicate handlers and blinking
    if (this.dropdownListenersInitialized) {
      return;
    }
    this.dropdownListenersInitialized = true;

    // Debounced injection function to prevent blinking
    const debouncedInject = () => {
      // Check if user is interacting with any input - if so, don't run
      const activeElement = document.activeElement;
      const isInputFocused = activeElement && activeElement.classList && activeElement.classList.contains('goal-count-input-inline');
      if (isInputFocused) {
        return; // User is typing, don't run
      }

      if (this.injectInputFieldsTimeout) {
        clearTimeout(this.injectInputFieldsTimeout);
      }
      this.injectInputFieldsTimeout = setTimeout(() => {
        // Double-check before running
        const currentActiveElement = document.activeElement;
        const stillFocused = currentActiveElement && currentActiveElement.classList && currentActiveElement.classList.contains('goal-count-input-inline');
        if (stillFocused) {
          return; // Still focused, don't run
        }

        if (!this.isInjectingInputFields) {
          this.isInjectingInputFields = true;
          // Use rAF to batch DOM updates for smoother UI and less blinking
          requestAnimationFrame(() => {
            this.injectInputFieldsIntoDropdown();
            setTimeout(() => {
              this.isInjectingInputFields = false;
            }, 60);
          });
        }
      }, 180); // Debounce delay
    };

    // Initial injection - single call with delay (only if no input is focused)
    setTimeout(() => {
      const activeElement = document.activeElement;
      const isInputFocused = activeElement && activeElement.classList && activeElement.classList.contains('goal-count-input-inline');
      if (!isInputFocused) {
        this.injectInputFieldsIntoDropdown();
      }
    }, 500);

    // Watch for checkbox changes directly - more reliable than click events
    const setupCheckboxWatchers = () => {
      const goalMakerDropdowns = document.querySelectorAll('.goal-maker-with-count .multiselect-dropdown');
      goalMakerDropdowns.forEach((dropdown: any) => {
        const dropdownList = dropdown.querySelector('.dropdown-list');
        if (!dropdownList) return;

        // Watch for checkbox changes in this dropdown
        const checkboxes = dropdownList.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach((checkbox: any) => {
          // Remove existing listeners if any
          if (checkbox._goalMakerChangeHandler) {
            checkbox.removeEventListener('change', checkbox._goalMakerChangeHandler);
          }
          if (checkbox._goalMakerMouseDownHandler) {
            checkbox.removeEventListener('mousedown', checkbox._goalMakerMouseDownHandler);
          }

          // Add mousedown handler to catch clicks even earlier
          checkbox._goalMakerMouseDownHandler = (e: MouseEvent) => {
            const target = e.target as HTMLInputElement;
            if (!target || target.type !== 'checkbox') return;

            // Skip if user is typing in input field
            const activeElement = document.activeElement;
            const isInputFocused = activeElement && activeElement.classList && activeElement.classList.contains('goal-count-input-inline');
            if (isInputFocused) {
              return;
            }

            // If checkbox will be checked (currently unchecked), prepare for immediate input creation
            if (!target.checked) {
              // Will be checked after this event - create input immediately after checkbox state changes
              setTimeout(() => {
                if (target.checked) {
                  const item = target.closest('.multiselect-item-checkbox');
                  if (item && !item.querySelector('.goal-count-input-inline-container')) {
                    // Trigger the change handler which will create the input
                    // The change event should fire after mousedown, but we ensure it here
                    const changeEvent = new Event('change', { bubbles: true });
                    target.dispatchEvent(changeEvent);

                    // Also directly inject as backup
                    requestAnimationFrame(() => {
                      this.injectInputFieldsIntoDropdown();
                    });
                  }
                }
              }, 1);
            }
          };

          checkbox.addEventListener('mousedown', checkbox._goalMakerMouseDownHandler, true);

          // Create new change handler - inject IMMEDIATELY based on checkbox state
          checkbox._goalMakerChangeHandler = (e: Event) => {
            const target = e.target as HTMLInputElement;
            if (!target) return;

            // Skip if user is typing in input field
            const activeElement = document.activeElement;
            const isInputFocused = activeElement && activeElement.classList && activeElement.classList.contains('goal-count-input-inline');
            if (isInputFocused) {
              return;
            }

            // Clear any pending injections
            if (this.injectInputFieldsTimeout) {
              clearTimeout(this.injectInputFieldsTimeout);
            }

            const item = target.closest('.multiselect-item-checkbox');
            if (!item) return;

            // If checkbox is checked, create input field IMMEDIATELY for this specific item
            if (target.checked) {
              // Check if input already exists
              const existingContainer = item.querySelector('.goal-count-input-inline-container');
              if (existingContainer && existingContainer instanceof HTMLElement) {
                // Already exists, just ensure it's visible
                existingContainer.style.display = 'flex';
                // For specific roles, ensure input is enabled
                const existingInput = existingContainer.querySelector('.goal-count-input-inline') as HTMLInputElement;
                if (existingInput && ['sela_reg_tech_co', 'technical_co', 'sela_co'].includes(this.userRole?.role)) {
                  existingInput.disabled = false;
                  existingInput.removeAttribute('disabled');
                  existingInput.readOnly = false;
                  existingInput.removeAttribute('readonly');
                }
                return;
              }

              // Create input field directly for this item - don't wait for form or injection
              const createInputForItem = () => {
                // Find player info - try multiple methods
                let itemText = item.textContent?.trim() || '';
                // If itemText is empty, try to get from child elements
                if (!itemText) {
                  const textNode = item.querySelector('.multiselect-item-text') || item.querySelector('span') || item.querySelector('label');
                  itemText = textNode ? (textNode.textContent?.trim() || '') : '';
                }

                const parentContainer = dropdown.closest('.goal-maker-with-count');
                let isTeamA = false;

                if (parentContainer) {
                  const formControlA = parentContainer.querySelector('[formcontrolname="teamId_a_goalMaker"]');
                  const formControlB = parentContainer.querySelector('[formcontrolname="teamId_b_goalMaker"]');
                  if (formControlA) {
                    isTeamA = true;
                  } else if (formControlB) {
                    isTeamA = false;
                  }
                }

                // Find player - try both teams if needed
                let player = this.findPlayerByName(itemText, isTeamA);
                if (!player) {
                  player = this.findPlayerByName(itemText, !isTeamA);
                }

                // If still not found, try to get player ID from form value or checkbox data
                if (!player) {
                  // Try to find player from form value
                  const selectedPlayers = isTeamA
                    ? this.resultForm.get('teamId_a_goalMaker')?.value || []
                    : this.resultForm.get('teamId_b_goalMaker')?.value || [];

                  // Try to match by partial name
                  for (const selectedPlayer of selectedPlayers) {
                    const playerName = this.api.currentLanguage === 'en'
                      ? selectedPlayer.fullName
                      : selectedPlayer.arabicFullName;
                    if (playerName && itemText && (playerName.includes(itemText) || itemText.includes(playerName))) {
                      player = selectedPlayer;
                      break;
                    }
                  }
                }

                if (!player) {
                  // Last resort: try to inject anyway using checkbox state
                  // This ensures input appears even if player lookup fails
                  console.warn('Player not found for item:', itemText);
                  return;
                }

                const playerId = player._id || player;

                // Create input container
                const inputContainer = document.createElement('div');
                inputContainer.className = 'goal-count-input-inline-container';
                inputContainer.style.cssText = 'display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-left: 30px; padding-right: 10px;';

                // Get or create FormControl
                const goalCountControl = this.getOrCreateGoalMakerCountFormControl(playerId, isTeamA);
                const mapValue = isTeamA
                  ? this.getGoalCountA(playerId)
                  : this.getGoalCountB(playerId);

                // Create input field
                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'form-control form-control-sm goal-count-input-inline';
                input.setAttribute('appAllonumberwsonly', '');
                input.disabled = false;
                input.readOnly = false;
                input.style.cssText = 'width: 70px; height: 28px; padding: 2px 6px; font-size: 12px; background: #fff; border: 1px solid #7f7f7f5c; border-radius: 4px; color: #1C1C1C; pointer-events: auto; cursor: text;';
                input.setAttribute('tabindex', '0');
                input.value = String(mapValue || 0);
                input.placeholder = '0';

                // Store reference to input
                (input as any)._isUserInteracting = false;
                (input as any)._playerId = playerId;
                (input as any)._isTeamA = isTeamA;

                // Add all necessary event handlers
                input.addEventListener('click', (e: MouseEvent) => {
                  if (e.target === input) {
                    e.stopPropagation();
                    (input as HTMLInputElement).disabled = false;
                    input.removeAttribute('disabled');
                    (input as HTMLInputElement).focus();
                    e.preventDefault();
                  }
                }, true);

                input.addEventListener('mousedown', (e: MouseEvent) => {
                  if (e.target === input) {
                    e.stopPropagation();
                    (input as HTMLInputElement).disabled = false;
                    input.removeAttribute('disabled');
                  }
                }, true);

                input.addEventListener('focus', () => {
                  (input as any)._isUserInteracting = true;
                  (input as any)._doNotUpdate = true;
                }, true);

                input.addEventListener('blur', (e: FocusEvent) => {
                  const currentValue = (e.target as HTMLInputElement).value;
                  const numValue = currentValue ? +currentValue : 0;
                  if (isTeamA) {
                    this.updateGoalCountA(playerId, numValue);
                  } else {
                    this.updateGoalCountB(playerId, numValue);
                  }
                  this.updateGoalMakerCountFormControl(playerId, numValue, isTeamA);
                  setTimeout(() => {
                    (input as any)._isUserInteracting = false;
                    (input as any)._doNotUpdate = false;
                  }, 300);
                }, true);

                let isUpdating = false;
                input.addEventListener('input', (e: any) => {
                  if (isUpdating) return;
                  const target = e.target as HTMLInputElement;
                  let value = target.value || '';
                  const numericValue = value.replace(/[^0-9]/g, '');
                  const maxAllowed = isTeamA
                    ? this.getMaxAllowedGoalCountA(playerId)
                    : this.getMaxAllowedGoalCountB(playerId);
                  let finalValue = numericValue;
                  if (maxAllowed > 0 && numericValue && +numericValue > maxAllowed) {
                    finalValue = String(maxAllowed);
                  }
                  if (target.value !== finalValue) {
                    isUpdating = true;
                    const cursorPos = target.selectionStart || 0;
                    target.value = finalValue;
                    requestAnimationFrame(() => {
                      const newPos = Math.min(cursorPos, finalValue.length);
                      target.setSelectionRange(newPos, newPos);
                      isUpdating = false;
                    });
                  }
                  const numValue = finalValue ? +finalValue : 0;
                  if (isTeamA) {
                    this.updateGoalCountA(playerId, numValue);
                  } else {
                    this.updateGoalCountB(playerId, numValue);
                  }
                  this.updateGoalMakerCountFormControl(playerId, numValue, isTeamA);
                  setTimeout(() => {
                    const remainingText = inputContainer.querySelector('.remaining-goals-inline');
                    if (remainingText) {
                      remainingText.textContent = `(${this.api.currentLanguage == 'en' ? 'Remaining' : 'المتبقي'}: ${isTeamA ? this.getRemainingGoalCountA() : this.getRemainingGoalCountB()})`;
                    }
                  }, 0);
                });

                input.addEventListener('keydown', (e: KeyboardEvent) => {
                  if ([46, 8, 9, 27, 13, 110, 190].indexOf(e.keyCode) !== -1 ||
                    (e.keyCode === 65 && e.ctrlKey === true) ||
                    (e.keyCode === 67 && e.ctrlKey === true) ||
                    (e.keyCode === 86 && e.ctrlKey === true) ||
                    (e.keyCode === 88 && e.ctrlKey === true) ||
                    (e.keyCode === 90 && e.ctrlKey === true) ||
                    (e.keyCode >= 35 && e.keyCode <= 40) ||
                    (e.keyCode >= 48 && e.keyCode <= 57) ||
                    (e.keyCode >= 96 && e.keyCode <= 105)) {
                    return;
                  }
                  if (!e.ctrlKey && !e.altKey && !e.metaKey) {
                    e.preventDefault();
                  }
                });

                // Create remaining text
                const remainingText = document.createElement('span');
                remainingText.className = 'remaining-goals-inline';
                remainingText.style.cssText = 'color: #fff; font-size: 11px; opacity: 0.9; white-space: nowrap;';
                remainingText.textContent = `(${this.api.currentLanguage == 'en' ? 'Remaining' : 'المتبقي'}: ${isTeamA ? this.getRemainingGoalCountA() : this.getRemainingGoalCountB()})`;

                inputContainer.appendChild(input);
                inputContainer.appendChild(remainingText);
                item.appendChild(inputContainer);

                // Also trigger the full injection to sync everything
                setTimeout(() => {
                  this.injectInputFieldsIntoDropdown();
                }, 50);
              };

              // Create immediately - SYNCHRONOUSLY to ensure it happens before dropdown closes
              try {
                createInputForItem();
              } catch (error) {
                console.error('Error creating input field:', error);
              }

              // For specific roles (sela_reg_tech_co, technical_co, sela_co), ensure injection happens
              // with multiple retries to guarantee input field appears
              const rolesToForceInject = ['sela_reg_tech_co', 'technical_co', 'sela_co'];
              if (rolesToForceInject.includes(this.userRole?.role)) {
                // Verify input was created, if not, retry
                const verifyAndRetry = () => {
                  const checkContainer = item.querySelector('.goal-count-input-inline-container');
                  if (!checkContainer) {
                    // Input not created, try again
                    try {
                      createInputForItem();
                    } catch (error) {
                      console.error('Error retrying input creation:', error);
                    }
                    // Also trigger full injection
                    this.injectInputFieldsIntoDropdown();
                  }
                };

                // Immediate verification
                verifyAndRetry();

                // Multiple retries with increasing delays
                setTimeout(verifyAndRetry, 5);
                setTimeout(verifyAndRetry, 20);
                setTimeout(verifyAndRetry, 50);
                setTimeout(verifyAndRetry, 100);
                setTimeout(verifyAndRetry, 200);

                // Also trigger full injection multiple times
                requestAnimationFrame(() => {
                  this.injectInputFieldsIntoDropdown();
                });
                setTimeout(() => this.injectInputFieldsIntoDropdown(), 10);
                setTimeout(() => this.injectInputFieldsIntoDropdown(), 50);
                setTimeout(() => this.injectInputFieldsIntoDropdown(), 100);
              } else {
                // Also trigger general injection as backup for other roles
                requestAnimationFrame(() => {
                  this.injectInputFieldsIntoDropdown();
                });
              }
            } else {
              // Checkbox unchecked - remove input field
              const inputContainer = item.querySelector('.goal-count-input-inline-container');
              if (inputContainer) {
                inputContainer.remove();
              }
            }
          };

          checkbox.addEventListener('change', checkbox._goalMakerChangeHandler);
        });
      });
    };

    // Setup checkbox watchers initially - do it immediately and repeatedly
    setupCheckboxWatchers();
    setTimeout(() => setupCheckboxWatchers(), 200);
    setTimeout(() => setupCheckboxWatchers(), 500);

    // Watch for dropdown open/close - specifically for goal maker dropdowns
    this.dropdownClickListener = (e: any) => {
      const clickedElement = e.target;
      // Check if click is on a goal maker dropdown or its child (including checkbox)
      const goalMakerDropdown = clickedElement.closest('.goal-maker-with-count .multiselect-dropdown');
      if (goalMakerDropdown) {
        // Re-setup checkbox watchers IMMEDIATELY when dropdown is opened
        setupCheckboxWatchers();
        setTimeout(() => setupCheckboxWatchers(), 50);
        setTimeout(() => setupCheckboxWatchers(), 100);

        // For specific roles, ensure injection happens when dropdown opens
        const rolesToForceInject = ['sela_reg_tech_co', 'technical_co', 'sela_co'];
        if (rolesToForceInject.includes(this.userRole?.role)) {
          // Immediate injection when dropdown is clicked/opened - multiple attempts
          requestAnimationFrame(() => {
            this.injectInputFieldsIntoDropdown();
          });
          // Multiple retries to ensure all selected players get input fields
          setTimeout(() => this.injectInputFieldsIntoDropdown(), 5);
          setTimeout(() => this.injectInputFieldsIntoDropdown(), 10);
          setTimeout(() => this.injectInputFieldsIntoDropdown(), 20);
          setTimeout(() => this.injectInputFieldsIntoDropdown(), 50);
          setTimeout(() => this.injectInputFieldsIntoDropdown(), 100);
        }

        // Check if it's a checkbox click - if so, inject immediately with shorter delay
        const isCheckboxClick = clickedElement.type === 'checkbox' ||
          clickedElement.closest('.multiselect-item-checkbox') ||
          clickedElement.closest('input[type="checkbox"]');

        if (isCheckboxClick) {
          // For checkbox clicks, inject IMMEDIATELY without delay
          const checkbox = clickedElement.type === 'checkbox' ? clickedElement : clickedElement.querySelector('input[type="checkbox"]') || clickedElement.closest('input[type="checkbox"]');

          if (checkbox && checkbox.checked) {
            // Checkbox is checked - inject immediately
            if (!this.isInjectingInputFields) {
              this.isInjectingInputFields = true;

              // Immediate injection
              requestAnimationFrame(() => {
                this.injectInputFieldsIntoDropdown();

                // Verify and retry if needed
                setTimeout(() => {
                  const item = checkbox.closest('.multiselect-item-checkbox');
                  if (item) {
                    const inputContainer = item.querySelector('.goal-count-input-inline-container');
                    if (!inputContainer) {
                      // Not created yet, try again
                      this.injectInputFieldsIntoDropdown();
                    }
                  }
                  this.isInjectingInputFields = false;
                }, 20);
              });

              // Backup injection
              setTimeout(() => {
                const item = checkbox.closest('.multiselect-item-checkbox');
                if (item) {
                  const inputContainer = item.querySelector('.goal-count-input-inline-container');
                  if (!inputContainer && !this.isInjectingInputFields) {
                    this.isInjectingInputFields = true;
                    this.injectInputFieldsIntoDropdown();
                    setTimeout(() => {
                      this.isInjectingInputFields = false;
                    }, 20);
                  }
                }
              }, 30);
            }
          }
        } else {
          // For other clicks, use normal debounced injection
          debouncedInject();
        }
      }
    };
    document.addEventListener('click', this.dropdownClickListener as any, true);

    // Also watch for form value changes for both teams - trigger immediate injection
    this.resultForm.get('teamId_a_goalMaker')?.valueChanges.subscribe(() => {
      // Setup watchers immediately when form changes
      setupCheckboxWatchers();
      // Also trigger injection
      if (!this.isInjectingInputFields) {
        this.isInjectingInputFields = true;
        requestAnimationFrame(() => {
          this.injectInputFieldsIntoDropdown();
          setTimeout(() => {
            this.isInjectingInputFields = false;
          }, 20);
        });
      }
      debouncedInject();
    });
    this.resultForm.get('teamId_b_goalMaker')?.valueChanges.subscribe(() => {
      // Setup watchers immediately when form changes
      setupCheckboxWatchers();
      // Also trigger injection
      if (!this.isInjectingInputFields) {
        this.isInjectingInputFields = true;
        requestAnimationFrame(() => {
          this.injectInputFieldsIntoDropdown();
          setTimeout(() => {
            this.isInjectingInputFields = false;
          }, 20);
        });
      }
      debouncedInject();
    });

    // Watch for dropdown list visibility changes and new items - with debounce
    this.mutationObserver = new MutationObserver((mutations) => {
      // Check if new items were added or visibility changed
      let hasNewItems = false;
      let visibilityChanged = false;
      let dropdownBecameVisible = false;
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          hasNewItems = true;
        }
        if (mutation.type === 'attributes' && (mutation.attributeName === 'style' || mutation.attributeName === 'class')) {
          visibilityChanged = true;
          // Check if dropdown became visible
          const target = mutation.target as HTMLElement;
          if (target && target.classList && target.classList.contains('dropdown-list')) {
            const style = window.getComputedStyle(target);
            if (style.display !== 'none' && style.visibility !== 'hidden') {
              dropdownBecameVisible = true;
            }
          }
        }
      });

      // If new items were added or visibility changed, setup checkbox watchers immediately
      if (hasNewItems || visibilityChanged) {
        setupCheckboxWatchers();
        setTimeout(() => setupCheckboxWatchers(), 20);
        setTimeout(() => setupCheckboxWatchers(), 50);
      }

      // For specific roles, inject immediately when dropdown becomes visible
      const rolesToForceInject = ['sela_reg_tech_co', 'technical_co', 'sela_co'];
      if (dropdownBecameVisible && rolesToForceInject.includes(this.userRole?.role)) {
        // Immediate injection when dropdown opens - multiple attempts to ensure it works
        requestAnimationFrame(() => {
          this.injectInputFieldsIntoDropdown();
          // For FTC role in edit mode, ensure inputs are enabled
          if (this.userRole?.role === 'technical_co' && this.isEditResult) {
            this.enableGoalCountInputsForFTC();
          }
        });
        // Multiple retries with different delays
        setTimeout(() => {
          this.injectInputFieldsIntoDropdown();
          if (this.userRole?.role === 'technical_co' && this.isEditResult) {
            this.enableGoalCountInputsForFTC();
          }
        }, 5);
        setTimeout(() => {
          this.injectInputFieldsIntoDropdown();
          if (this.userRole?.role === 'technical_co' && this.isEditResult) {
            this.enableGoalCountInputsForFTC();
          }
        }, 10);
        setTimeout(() => {
          this.injectInputFieldsIntoDropdown();
          if (this.userRole?.role === 'technical_co' && this.isEditResult) {
            this.enableGoalCountInputsForFTC();
          }
        }, 20);
        setTimeout(() => {
          this.injectInputFieldsIntoDropdown();
          if (this.userRole?.role === 'technical_co' && this.isEditResult) {
            this.enableGoalCountInputsForFTC();
          }
        }, 50);
        setTimeout(() => {
          this.injectInputFieldsIntoDropdown();
          if (this.userRole?.role === 'technical_co' && this.isEditResult) {
            this.enableGoalCountInputsForFTC();
          }
        }, 100);

        // Also setup checkbox watchers again when dropdown opens
        setupCheckboxWatchers();
        setTimeout(() => setupCheckboxWatchers(), 20);
        setTimeout(() => setupCheckboxWatchers(), 50);
      }

      debouncedInject();
    });

    // Observe all goal maker dropdowns
    setTimeout(() => {
      const goalMakerDropdowns = document.querySelectorAll('.goal-maker-with-count .multiselect-dropdown');
      goalMakerDropdowns.forEach((dropdown: any) => {
        const dropdownList = dropdown.querySelector('.dropdown-list');
        if (dropdownList) {
          this.mutationObserver?.observe(dropdownList, {
            attributes: true,
            attributeFilter: ['style', 'class'],
            childList: true, // Watch for new items being added
            subtree: true // Watch subtree to catch nested changes
          });
        }
      });
    }, 500);
  }

  // Inject input fields into dropdown list items
  injectInputFieldsIntoDropdown() {
    // CRITICAL: Check if any input is currently focused - if so, completely skip this function
    // This prevents focus loss when user is typing
    const activeElement = document.activeElement;
    if (activeElement && activeElement.classList && activeElement.classList.contains('goal-count-input-inline')) {
      // User is actively typing in an input field - don't run any updates
      return;
    }

    // Also check if any input has the interaction flag set
    const allInputs = document.querySelectorAll('.goal-count-input-inline');
    for (let i = 0; i < allInputs.length; i++) {
      const input = allInputs[i] as HTMLInputElement;
      if ((input as any)._isUserInteracting === true) {
        // User is interacting with this input - skip updates
        return;
      }
    }

    // Find all goal maker dropdowns
    const goalMakerDropdowns = document.querySelectorAll('.goal-maker-with-count .multiselect-dropdown');

    goalMakerDropdowns.forEach((multiselectDropdown: any) => {
      const dropdownList = multiselectDropdown.querySelector('.dropdown-list');
      if (!dropdownList) return;

      // Check if dropdown list is actually visible and has items
      const listStyle = window.getComputedStyle(dropdownList);
      const isVisible = listStyle.display !== 'none' && listStyle.visibility !== 'hidden';

      // For specific roles (sela_reg_tech_co, technical_co, sela_co), always inject for selected players
      // even if dropdown is not visible (it will be visible when opened again)
      const shouldForceInject = ['sela_reg_tech_co', 'technical_co', 'sela_co'].includes(this.userRole?.role);

      // Get list items to check if dropdown has content
      const listItems = dropdownList.querySelectorAll('.multiselect-item-checkbox');

      if (!isVisible && !shouldForceInject) {
        // Dropdown is not visible, but still try to inject if items exist (for cases where it's about to open)
        if (listItems.length === 0) {
          return; // No items yet, skip this dropdown
        }
      }

      // For specific roles, always proceed even if dropdown is not visible, as long as items exist
      if (shouldForceInject && listItems.length === 0) {
        // No items yet, but we'll retry when items are available
        return;
      }

      // Determine which team - try multiple ways to find the form control
      let formControl: any = null;
      let isTeamA = false;

      // First, try finding by traversing up the DOM tree to parent container (most reliable)
      const parentContainer = multiselectDropdown.closest('.goal-maker-with-count');
      if (parentContainer) {
        formControl = parentContainer.querySelector('[formcontrolname="teamId_a_goalMaker"]');
        if (formControl) {
          isTeamA = true;
        } else {
          formControl = parentContainer.querySelector('[formcontrolname="teamId_b_goalMaker"]');
          if (formControl) {
            isTeamA = false;
          }
        }
      }

      // If not found, try to find within the closest form
      if (!formControl) {
        const closestForm = multiselectDropdown.closest('form');
        if (closestForm) {
          formControl = closestForm.querySelector('[formcontrolname="teamId_a_goalMaker"]');
          if (formControl) {
            isTeamA = true;
          } else {
            formControl = closestForm.querySelector('[formcontrolname="teamId_b_goalMaker"]');
            if (formControl) {
              isTeamA = false;
            }
          }
        }
      }

      // If still not found, try finding by checking all goal maker form controls in the document
      if (!formControl) {
        const allGoalMakerControls = document.querySelectorAll('[formcontrolname="teamId_a_goalMaker"], [formcontrolname="teamId_b_goalMaker"]');
        allGoalMakerControls.forEach((control: any) => {
          // Check if this control's dropdown contains our multiselectDropdown
          const controlDropdown = control.closest('.goal-maker-with-count')?.querySelector('.multiselect-dropdown');
          if (controlDropdown === multiselectDropdown) {
            formControl = control;
            isTeamA = control.getAttribute('formcontrolname') === 'teamId_a_goalMaker';
          }
        });
      }

      // Last resort: check if the multiselect-dropdown itself has the formControlName attribute
      if (!formControl) {
        const formControlName = multiselectDropdown.getAttribute('formcontrolname') ||
          multiselectDropdown.getAttribute('ng-reflect-form-control-name');
        if (formControlName === 'teamId_a_goalMaker') {
          isTeamA = true;
          formControl = multiselectDropdown;
        } else if (formControlName === 'teamId_b_goalMaker') {
          isTeamA = false;
          formControl = multiselectDropdown;
        }
      }

      // If still not found, try to determine by checking which team's players are in the dropdown
      if (!formControl) {
        // Check the first list item to see if we can determine the team
        const firstItem = dropdownList.querySelector('.multiselect-item-checkbox');
        if (firstItem) {
          const itemText = firstItem.textContent?.trim() || '';
          // Try to find player in both teams
          const playerInTeamA = this.findPlayerByName(itemText, true);
          const playerInTeamB = this.findPlayerByName(itemText, false);

          if (playerInTeamA && !playerInTeamB) {
            isTeamA = true;
            formControl = document.querySelector('[formcontrolname="teamId_a_goalMaker"]');
          } else if (playerInTeamB && !playerInTeamA) {
            isTeamA = false;
            formControl = document.querySelector('[formcontrolname="teamId_b_goalMaker"]');
          }
        }
      }

      if (!formControl) {
        // If still not found, skip this dropdown
        return;
      }

      // Get all list items (already fetched above, reuse)
      const selectedPlayers = isTeamA
        ? this.resultForm.get('teamId_a_goalMaker')?.value || []
        : this.resultForm.get('teamId_b_goalMaker')?.value || [];
      const selectedPlayerIds = new Set(selectedPlayers.map((p: any) => p._id || p));

      // For specific roles, also check checkbox states directly (more reliable for immediate clicks)
      const rolesToForceInject = ['sela_reg_tech_co', 'technical_co', 'sela_co'];
      const shouldCheckCheckboxes = rolesToForceInject.includes(this.userRole?.role);

      listItems.forEach((item: any, index: number) => {
        // Find player from item first to check if it's selected
        const itemText = item.textContent?.trim() || '';
        // Try both teams to find the player
        let player = this.findPlayerByName(itemText, isTeamA);
        if (!player) {
          player = this.findPlayerByName(itemText, !isTeamA);
        }
        if (!player) {
          // Remove input if player not found
          const existingContainer = item.querySelector('.goal-count-input-inline-container');
          if (existingContainer) {
            existingContainer.remove();
          }
          return;
        }

        const playerId = player._id || player;

        // Check both form value AND checkbox state (checkbox state is more reliable for immediate clicks)
        const checkbox = item.querySelector('input[type="checkbox"]');
        const checkboxChecked = checkbox ? checkbox.checked : false;
        const isSelectedInForm = selectedPlayerIds.has(playerId);

        // Use checkbox state if form hasn't updated yet (common on first click)
        // For specific roles, prioritize checkbox state for immediate feedback
        const isSelected = shouldCheckCheckboxes
          ? (checkboxChecked || isSelectedInForm)  // Checkbox first for these roles
          : (isSelectedInForm || checkboxChecked); // Form first for others

        // If player is not selected, remove input field if it exists
        if (!isSelected) {
          const existingContainer = item.querySelector('.goal-count-input-inline-container');
          if (existingContainer) {
            existingContainer.remove();
          }
          return;
        }

        // Check if input already exists (only for selected players)
        const existingContainer = item.querySelector('.goal-count-input-inline-container');
        if (existingContainer) {
          // Input already exists - NEVER recreate it, just ensure it's visible and enabled
          existingContainer.style.display = 'flex'; // Ensure container is always visible
          const existingInput = item.querySelector('.goal-count-input-inline') as HTMLInputElement;
          const existingRemaining = item.querySelector('.remaining-goals-inline');
          if (existingInput && existingRemaining) {
            // CRITICAL: Check if this input is currently focused or user is interacting
            const isCurrentlyFocused = document.activeElement === existingInput;
            const isUserInteracting = (existingInput as any)._isUserInteracting === true;

            // If input is focused or user is interacting, DON'T TOUCH IT AT ALL
            if (isCurrentlyFocused || isUserInteracting) {
              // Completely skip all updates - don't modify anything
              return; // Exit early to preserve focus and user interaction
            }

            // Input exists and is not focused - safe to update non-critical properties
            // For FTC role (technical_co) in edit mode, always ensure input is enabled
            const isFTCInEditMode = this.userRole?.role === 'technical_co' && this.isEditResult;
            existingInput.disabled = false;
            existingInput.removeAttribute('disabled');
            existingInput.readOnly = false;
            existingInput.removeAttribute('readonly');

            // For FTC role in edit mode, force enable and make it editable
            if (isFTCInEditMode) {
              existingInput.disabled = false;
              existingInput.removeAttribute('disabled');
              existingInput.readOnly = false;
              existingInput.removeAttribute('readonly');
              existingInput.style.pointerEvents = 'auto';
              existingInput.style.cursor = 'text';
              existingInput.style.backgroundColor = '#fff';
              existingInput.style.color = '#1C1C1C';
            }

            // CRITICAL: Get current input value first - it might have been changed by user
            const currentInputValue = existingInput.value.trim();
            const currentInputNum = currentInputValue ? +currentInputValue : 0;

            // Get value from Map
            const mapValue = isTeamA
              ? this.getGoalCountA(playerId)
              : this.getGoalCountB(playerId);

            // PRIORITY: If input has ANY value (even if Map is 0), preserve it
            // This prevents losing user-entered values when clicking elsewhere
            if (currentInputValue !== '' && currentInputNum >= 0) {
              // Input has a value - always preserve it and sync to Map
              if (currentInputNum !== mapValue) {
                // Value is different from Map - save it to Map
                if (isTeamA) {
                  this.updateGoalCountA(playerId, currentInputNum);
                } else {
                  this.updateGoalCountB(playerId, currentInputNum);
                }
                this.updateGoalMakerCountFormControl(playerId, currentInputNum, isTeamA);
              }
              // NEVER overwrite the input value if it has content - keep what user entered
            } else {
              // Input is empty - use Map value
              const newValue = String(mapValue || 0);
              if (existingInput.value !== newValue) {
                existingInput.value = newValue;
              }
            }

            // Update max (safe - doesn't affect focus)
            existingInput.max = isTeamA
              ? String(this.getMaxAllowedGoalCountA(playerId))
              : String(this.getMaxAllowedGoalCountB(playerId));

            // Update remaining text (safe - doesn't affect focus)
            existingRemaining.textContent = `(${this.api.currentLanguage == 'en' ? 'Remaining' : 'المتبقي'}: ${isTeamA ? this.getRemainingGoalCountA() : this.getRemainingGoalCountB()})`;

            // Sync FormControl (safe - doesn't affect DOM)
            this.updateGoalMakerCountFormControl(playerId, mapValue || 0, isTeamA);
          }
          // CRITICAL: Always return here - never recreate the input if it exists
          return;
        }

        // Create input field container
        const inputContainer = document.createElement('div');
        inputContainer.className = 'goal-count-input-inline-container';
        inputContainer.style.cssText = 'display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-left: 30px; padding-right: 10px;';
        // Don't add click handler to container - let clicks pass through to allow checkbox selection
        // The input field itself will handle its own clicks

        // Get or create FormControl for this player's goal count
        const goalCountControl = this.getOrCreateGoalMakerCountFormControl(playerId, isTeamA);
        const mapValue = isTeamA
          ? this.getGoalCountA(playerId)
          : this.getGoalCountB(playerId);

        // Sync FormControl with Map value
        const currentFormValue = goalCountControl.value?.goalCount || 0;
        if (mapValue !== currentFormValue) {
          this.updateGoalMakerCountFormControl(playerId, mapValue || 0, isTeamA);
        }

        // Create input field
        const input = document.createElement('input');
        input.type = 'text'; // Set explicit type
        input.className = 'form-control form-control-sm goal-count-input-inline';
        input.setAttribute('appAllonumberwsonly', ''); // Add directive attribute
        input.disabled = false; // Always keep input field enabled for selected players
        input.readOnly = false; // Ensure it's not readonly

        // For FTC role (technical_co) in edit mode, ensure input is always enabled and editable
        const isFTCInEditMode = this.userRole?.role === 'technical_co' && this.isEditResult;
        if (isFTCInEditMode) {
          input.disabled = false;
          input.readOnly = false;
          input.style.cssText = 'width: 70px; height: 28px; padding: 2px 6px; font-size: 12px; background: #fff; border: 1px solid #7f7f7f5c; border-radius: 4px; color: #1C1C1C; pointer-events: auto; cursor: text;';
        } else {
          input.style.cssText = 'width: 70px; height: 28px; padding: 2px 6px; font-size: 12px; background: #fff; border: 1px solid #7f7f7f5c; border-radius: 4px; color: #1C1C1C; pointer-events: auto; cursor: text;';
        }

        input.setAttribute('tabindex', '0');
        input.removeAttribute('disabled');
        input.removeAttribute('readonly');
        // Do not cache max allowed permanently; it depends on score and other players' counts.
        // We'll recompute it on every input event.

        // Set initial value from Map (which is the source of truth)
        input.value = String(mapValue || 0);
        input.placeholder = '0';

        // Click handler - stop propagation and ensure focus
        input.addEventListener('click', (e: MouseEvent) => {
          if (e.target === input) {
            e.stopPropagation(); // Prevent dropdown from closing
            // Ensure input is enabled and focused
            (input as HTMLInputElement).disabled = false;
            input.removeAttribute('disabled');
            // Focus immediately - this fixes the multiple click issue
            (input as HTMLInputElement).focus();
            // Prevent any blur events that might be triggered
            e.preventDefault();
          }
        }, true); // Use capture phase

        // Mousedown handler - stop propagation and prepare for focus
        input.addEventListener('mousedown', (e: MouseEvent) => {
          if (e.target === input) {
            e.stopPropagation(); // Prevent dropdown from closing
            // Ensure input is enabled
            (input as HTMLInputElement).disabled = false;
            input.removeAttribute('disabled');
            // Don't prevent default - let browser handle focus naturally
          }
        }, true); // Use capture phase

        // Store reference to input to prevent it from being recreated
        (input as any)._isUserInteracting = false;
        (input as any)._playerId = playerId; // Store player ID for reference
        (input as any)._isTeamA = isTeamA; // Store team for reference

        // Track when user is interacting with input - set flag immediately
        input.addEventListener('focus', () => {
          (input as any)._isUserInteracting = true;
          // Also mark the input as "do not touch" when focused
          (input as any)._doNotUpdate = true;
        }, true); // Use capture phase

        input.addEventListener('blur', (e: FocusEvent) => {
          // CRITICAL: Save the current input value to Map immediately on blur
          // This prevents the value from being reset to 0 when injectInputFieldsIntoDropdown runs
          const currentValue = (e.target as HTMLInputElement).value;
          const numValue = currentValue ? +currentValue : 0;

          // Save to Map immediately
          if (isTeamA) {
            this.updateGoalCountA(playerId, numValue);
          } else {
            this.updateGoalCountB(playerId, numValue);
          }

          // Update FormControl
          this.updateGoalMakerCountFormControl(playerId, numValue, isTeamA);

          // Longer delay before marking as not interacting to prevent rapid re-focus issues
          setTimeout(() => {
            (input as any)._isUserInteracting = false;
            (input as any)._doNotUpdate = false;
          }, 300); // Increased delay to prevent rapid updates
        }, true); // Use capture phase

        // Also track mousedown to set flag early
        input.addEventListener('mousedown', () => {
          (input as any)._isUserInteracting = true;
          (input as any)._doNotUpdate = true;
        }, true);

        // Add input event with validation (directive logic)
        let isUpdating = false; // Flag to prevent infinite loops
        input.addEventListener('input', (e: any) => {
          if (isUpdating) return; // Prevent recursive calls

          const target = e.target as HTMLInputElement;
          let value = target.value || '';

          // Apply directive logic: Allow only numbers (directive should handle this, but backup)
          const numericValue = value.replace(/[^0-9]/g, '');

          // Recompute max allowed dynamically based on latest state
          const maxAllowed = isTeamA
            ? this.getMaxAllowedGoalCountA(playerId)
            : this.getMaxAllowedGoalCountB(playerId);
          // Limit to max allowed (only if maxAllowed is valid and greater than 0)
          let finalValue = numericValue;
          if (maxAllowed > 0 && numericValue && +numericValue > maxAllowed) {
            finalValue = String(maxAllowed);
          }

          // Only update if value changed - use requestAnimationFrame to avoid blocking input
          if (target.value !== finalValue) {
            isUpdating = true;
            const cursorPos = target.selectionStart || 0;
            target.value = finalValue;
            // Restore cursor position or move to end
            requestAnimationFrame(() => {
              const newPos = Math.min(cursorPos, finalValue.length);
              target.setSelectionRange(newPos, newPos);
              isUpdating = false;
            });
          }

          // Update the goal count
          const numValue = finalValue ? +finalValue : 0;

          // Update the Map (source of truth)
          if (isTeamA) {
            this.updateGoalCountA(playerId, numValue);
          } else {
            this.updateGoalCountB(playerId, numValue);
          }

          // Update FormControl value
          this.updateGoalMakerCountFormControl(playerId, numValue, isTeamA);

          // Always update disabled state when goal count changes
          // This ensures that when goals = score, other options are immediately disabled
          // Use immediate update for real-time feedback, mutation approach prevents blinking
          this.debouncedUpdatePlayersDisabledState(isTeamA ? 'A' : 'B', undefined, true);

          // Update remaining text
          setTimeout(() => {
            const remainingText = inputContainer.querySelector('.remaining-goals-inline');
            if (remainingText) {
              remainingText.textContent = `(${this.api.currentLanguage == 'en' ? 'Remaining' : 'المتبقي'}: ${isTeamA ? this.getRemainingGoalCountA() : this.getRemainingGoalCountB()})`;
            }
          }, 0);
        });

        // Handle keydown to prevent non-numeric keys (but allow all navigation and editing keys)
        input.addEventListener('keydown', (e: KeyboardEvent) => {
          // Allow: backspace, delete, tab, escape, enter, period, and numbers
          if ([46, 8, 9, 27, 13, 110, 190].indexOf(e.keyCode) !== -1 ||
            // Allow: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Z
            (e.keyCode === 65 && e.ctrlKey === true) ||
            (e.keyCode === 67 && e.ctrlKey === true) ||
            (e.keyCode === 86 && e.ctrlKey === true) ||
            (e.keyCode === 88 && e.ctrlKey === true) ||
            (e.keyCode === 90 && e.ctrlKey === true) ||
            // Allow: home, end, left, right, down, up
            (e.keyCode >= 35 && e.keyCode <= 40) ||
            // Allow: numbers on main keyboard (48-57) and numpad (96-105)
            (e.keyCode >= 48 && e.keyCode <= 57) ||
            (e.keyCode >= 96 && e.keyCode <= 105)) {
            return; // Allow these keys
          }
          // Block all other keys (letters, symbols, etc.) - but be careful not to block important keys
          // Only prevent if it's clearly not a navigation or editing key
          if (!e.ctrlKey && !e.altKey && !e.metaKey) {
            e.preventDefault();
          }
        });

        // Create remaining text
        const remainingText = document.createElement('span');
        remainingText.className = 'remaining-goals-inline';
        remainingText.style.cssText = 'color: #fff; font-size: 11px; opacity: 0.9; white-space: nowrap;';
        remainingText.textContent = `(${this.api.currentLanguage == 'en' ? 'Remaining' : 'المتبقي'}: ${isTeamA ? this.getRemainingGoalCountA() : this.getRemainingGoalCountB()})`;

        inputContainer.appendChild(input);
        inputContainer.appendChild(remainingText);
        item.appendChild(inputContainer);

        // Ensure input is immediately interactive after being added to DOM
        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
          input.disabled = false;
          input.readOnly = false;
          input.removeAttribute('disabled');
          input.removeAttribute('readonly');
          input.style.pointerEvents = 'auto';
          input.style.cursor = 'text';

          // Re-apply directive attribute to ensure Angular processes it
          if (!input.hasAttribute('appAllonumberwsonly')) {
            input.setAttribute('appAllonumberwsonly', '');
          }
        });
      });
    });
  }

  // Helper to find player by name
  findPlayerByName(name: string, isTeamA: boolean): any {
    // Use volleyball lists only for volleyball; otherwise use normal player lists
    const players = isTeamA
      ? (this.sportType === 'volleyball' ? this.team_A_Player_Volleyball : this.team_A_Player)
      : (this.sportType === 'volleyball' ? this.team_B_Player_Volleyball : this.team_B_Player);
    if (!players || !Array.isArray(players)) return null;

    // Try to match by full name or Arabic name
    return players.find((p: any) => {
      if (!p) return false;
      const fullName = p.fullName || '';
      const arabicName = p.arabicFullName || '';
      const searchName = name.toLowerCase().trim();
      return fullName.toLowerCase().includes(searchName) ||
        arabicName.toLowerCase().includes(searchName) ||
        searchName.includes(fullName.toLowerCase()) ||
        searchName.includes(arabicName.toLowerCase());
    });
  }


  // Submit the result
  onSubmit() {
    if (this.api.isFormValid(this.resultForm)) {
      // Disable Yes to prevent repeated confirmations during submit
      this.disableYes = true;
      // Enforce reason selection for special score rules (skip when FINAL_KNOCKOUT Select Winner is shown)
      if (this.isReasonSelectionRequiredForCurrentForm() && !this.hasReasonSelected() && !this.showKnockoutSelectWinnerDropdown()) {
        this.showReasonRequiredError();
        this.disableYes = false;
        return;
      }
      // For volleyball: Handle set 3 submission
      if (this.sportType === 'volleyball' && this.currentSet === 3) {
        const teamA_count = this.resultForm.get('teamId_a_count')?.value;
        const teamB_count = this.resultForm.get('teamId_b_count')?.value;

        // Check for tie in set 3 (including 0-0)
        if (teamA_count == teamB_count && teamA_count != '' && teamB_count != '') {
          this.api.toastr.error(this.api.currentLanguage == 'en' ? "Can't allow to add same results for the two teams in a set" : "لا يسمح بإدخال نتيجة متعادلة للفريقين في المجموعة");
          this.disableYes = false;
          return;
        }

        // Check for ties in previous sets
        const set1ScoreA = this.volleyballSetsData[0]?.teamId_a_count || 0;
        const set1ScoreB = this.volleyballSetsData[0]?.teamId_b_count || 0;
        const set2ScoreA = this.volleyballSetsData[1]?.teamId_a_count || 0;
        const set2ScoreB = this.volleyballSetsData[1]?.teamId_b_count || 0;

        if ((set1ScoreA == set1ScoreB && set1ScoreA != '' && set1ScoreA != 0) ||
          (set2ScoreA == set2ScoreB && set2ScoreA != '' && set2ScoreA != 0)) {
          this.api.toastr.error(this.api.currentLanguage == 'en' ? "Can't allow to add same results for the two teams in a set" : "لا يسمح بإدخال نتيجة متعادلة للفريقين في المجموعة");
          this.disableYes = false;
          return;
        }

        // Prepare set 3 data - convert FormArray to required format
        const teamAGoalMakerCountsArray: any[] = [];
        this.teamAGoalMakerCounts.forEach((count, playerId) => {
          teamAGoalMakerCountsArray.push({ _id: playerId, goalCount: count });
        });
        const teamBGoalMakerCountsArray: any[] = [];
        this.teamBGoalMakerCounts.forEach((count, playerId) => {
          teamBGoalMakerCountsArray.push({ _id: playerId, goalCount: count });
        });
        const set3Data = {
          teamId_a_count: teamA_count,
          teamId_b_count: teamB_count,
          teamId_a_goalMaker: this.resultForm.get('teamId_a_goalMaker')?.value || [],
          teamId_b_goalMaker: this.resultForm.get('teamId_b_goalMaker')?.value || [],
          teamId_a_goalMaker_count: teamAGoalMakerCountsArray,
          teamId_b_goalMaker_count: teamBGoalMakerCountsArray,
          teamId_a_topPlayer: this.resultForm.get('teamId_a_topPlayer')?.value || [],
          teamId_b_topPlayer: this.resultForm.get('teamId_b_topPlayer')?.value || [],
          teamId_a_manOfMatch: this.resultForm.get('teamId_a_manOfMatch')?.value || [],
          teamId_b_manOfMatch: this.resultForm.get('teamId_b_manOfMatch')?.value || [],
          teamId_a_mostGoalMaker: this.resultForm.get('teamId_a_mostGoalMaker')?.value || [],
          teamId_b_mostGoalMaker: this.resultForm.get('teamId_b_mostGoalMaker')?.value || [],
          teamId_a_bestSetter: this.resultForm.get('teamId_a_bestSetter')?.value || [],
          teamId_b_bestSetter: this.resultForm.get('teamId_b_bestSetter')?.value || []
        };

        // Save set 3 data locally
        this.volleyballSetsData[2] = set3Data;

        // Submit final set via API
        this.submitVolleyballSet(3, set3Data, true);
        return;
      }

      // For non-volleyball sports, continue with original logic
      this.isBtnDisabled = true;
      this.api.loaderOn(true);

      let obj: any = {}
      obj['sportType'] = this.sportType;
      this.isEditResult == true && this.sportType == 'volleyball' ? obj['resultType'] = this.resultType : '';
      obj['isEdit'] = this.isEditResult == true ? true : false;
      obj.isResultAdded = true
      obj.leagueId = this.resultDetail?.leagueId
      this.resultDetail?.subLeagueType != 'GROUPING_STAGE' ? obj.roundId = this.resultDetail?.roundId : ''
      obj.leagueType = this.resultDetail?.leagueType
      obj.subLeagueType = this.resultDetail?.subLeagueType
      obj.addReport = false;

      // For volleyball: Combine scores from all 3 sets (format: "set1_score-set2_score-set3_score")
      if (this.sportType === 'volleyball' && this.currentSet === 3) {
        const set1ScoreA = this.volleyballSetsData[0]?.teamId_a_count || 0;
        const set1ScoreB = this.volleyballSetsData[0]?.teamId_b_count || 0;
        const set2ScoreA = this.volleyballSetsData[1]?.teamId_a_count || 0;
        const set2ScoreB = this.volleyballSetsData[1]?.teamId_b_count || 0;
        const set3ScoreA = this.volleyballSetsData[2]?.teamId_a_count || 0;
        const set3ScoreB = this.volleyballSetsData[2]?.teamId_b_count || 0;

        obj.teamId_a_count = `${set1ScoreA}-${set2ScoreA}-${set3ScoreA}`;
        obj.teamId_b_count = `${set1ScoreB}-${set2ScoreB}-${set3ScoreB}`;

        // Calculate winner based on sets won (best of 3)
        let teamAWins = 0;
        let teamBWins = 0;
        if (+set1ScoreA > +set1ScoreB) teamAWins++; else if (+set1ScoreB > +set1ScoreA) teamBWins++;
        if (+set2ScoreA > +set2ScoreB) teamAWins++; else if (+set2ScoreB > +set2ScoreA) teamBWins++;
        if (+set3ScoreA > +set3ScoreB) teamAWins++; else if (+set3ScoreB > +set3ScoreA) teamBWins++;

        obj.lead = teamAWins > teamBWins ? this.resultDetail?.teamId_a : this.resultDetail?.teamId_b;

        // Combine all players from all 3 sets (remove duplicates)
        const combinePlayers = (sets: any[], field: string) => {
          const allPlayers: any[] = [];
          const playerIds = new Set();
          sets.forEach(set => {
            if (set[field] && Array.isArray(set[field])) {
              set[field].forEach((player: any) => {
                const playerId = player._id || player;
                if (!playerIds.has(playerId)) {
                  playerIds.add(playerId);
                  allPlayers.push(player);
                }
              });
            }
          });
          return allPlayers;
        };

        obj.teamId_a_goalMaker = combinePlayers(this.volleyballSetsData, 'teamId_a_goalMaker').map((p: any) => p._id || p);
        obj.teamId_b_goalMaker = combinePlayers(this.volleyballSetsData, 'teamId_b_goalMaker').map((p: any) => p._id || p);
        obj.teamId_a_topPlayer = combinePlayers(this.volleyballSetsData, 'teamId_a_topPlayer').map((p: any) => p._id || p);
        obj.teamId_b_topPlayer = combinePlayers(this.volleyballSetsData, 'teamId_b_topPlayer').map((p: any) => p._id || p);
        obj.teamId_a_manOfMatch = combinePlayers(this.volleyballSetsData, 'teamId_a_manOfMatch').map((p: any) => p._id || p);
        obj.teamId_b_manOfMatch = combinePlayers(this.volleyballSetsData, 'teamId_b_manOfMatch').map((p: any) => p._id || p);
        obj.teamId_a_mostGoalMaker = combinePlayers(this.volleyballSetsData, 'teamId_a_mostGoalMaker').map((p: any) => p._id || p);
        obj.teamId_b_mostGoalMaker = combinePlayers(this.volleyballSetsData, 'teamId_b_mostGoalMaker').map((p: any) => p._id || p);
        obj.teamId_a_bestSetter = combinePlayers(this.volleyballSetsData, 'teamId_a_bestSetter').map((p: any) => p._id || p);
        obj.teamId_b_bestSetter = combinePlayers(this.volleyballSetsData, 'teamId_b_bestSetter').map((p: any) => p._id || p);
      } else {
        // For non-volleyball or if not on 3rd set yet
        obj.teamId_a_count = (this.resultDetail.subLeagueType == 'FINAL_KNOCKOUT' || this.resultDetail.subLeagueType == 'FINAL_KNOCKOUT' )? (this.resultForm.get('teamId_a_count')?.value + '') : this.resultForm.get('teamId_a_count')?.value
        obj.teamId_b_count = (this.resultDetail.subLeagueType == 'FINAL_KNOCKOUT' || this.resultDetail.subLeagueType == 'FINAL_KNOCKOUT' )? (this.resultForm.get('teamId_b_count')?.value + '') : this.resultForm.get('teamId_b_count')?.value
        obj.teamId_a_count = obj.teamId_a_count != '' ? obj.teamId_a_count.toString() : 0
        obj.teamId_b_count = obj.teamId_b_count != '' ? obj.teamId_b_count.toString() : 0
        if (this.isFINAL_KNOCKOUTFootballHandball() && (this.isScoreZero() || this.isScoreTie())) {
          const sel = this.resultForm.get('knockoutSelectWinner')?.value;
          const id = Array.isArray(sel) && sel[0] != null ? (sel[0] as any)._id : null;
          if (id === 'WithdrawBoth') {
            obj.lead = null;
            // obj.winnerType = 'WithdrawBoth';
            obj.knockoutResult = 'WithdrawBoth';
          } else if (id === 'teamAWin') {
            obj.lead = this.resultDetail?.teamId_a;
            // obj.winnerType = 'teamAWin';
            obj.knockoutResult = 'teamAWin';
          } else if (id === 'teamBWin') {
            obj.lead = this.resultDetail?.teamId_b;
            // obj.winnerType = 'teamBWin';
            obj.knockoutResult = 'teamBWin';
          } else {
            obj.lead = +obj.teamId_a_count > +obj.teamId_b_count ? this.resultDetail?.teamId_a : this.resultDetail?.teamId_b;
            obj.knockoutResult = +obj.teamId_a_count > +obj.teamId_b_count ? 'teamAWin' : 'teamBWin';
          }
        } else {
          obj.lead = +obj.teamId_a_count > +obj.teamId_b_count ? this.resultDetail?.teamId_a : this.resultDetail?.teamId_b
        }
        obj.teamId_a_bestSetter = this.resultForm.get('teamId_a_bestSetter')?.value ? this.resultForm.get('teamId_a_bestSetter')?.value.map((obj) => obj._id) : []
        obj.teamId_b_bestSetter = this.resultForm.get('teamId_b_bestSetter')?.value ? this.resultForm.get('teamId_b_bestSetter')?.value.map((obj) => obj._id) : []
        obj.teamId_a_goalMaker = this.resultForm.get('teamId_a_goalMaker')?.value ? this.resultForm.get('teamId_a_goalMaker')?.value.map((obj) => obj._id) : []
        // Add goal maker counts for team A - convert to required format
        const teamAGoalMakerCountsArray: any[] = [];
        this.teamAGoalMakerCounts.forEach((count, playerId) => {
          teamAGoalMakerCountsArray.push({ _id: playerId, goalCount: count });
        });
        obj.teamId_a_goalMaker_count = teamAGoalMakerCountsArray;
        obj.teamId_a_yellowCard = this.resultForm.get('teamId_a_yellowCard')?.value ? this.resultForm.get('teamId_a_yellowCard')?.value.map((obj) => obj._id) : []
        obj.teamId_a_redCard = this.resultForm.get('teamId_a_redCard')?.value ? this.resultForm.get('teamId_a_redCard')?.value.map((obj) => obj._id) : []
        obj.teamId_a_topPlayer = this.resultForm.get('teamId_a_topPlayer')?.value ? this.resultForm.get('teamId_a_topPlayer')?.value.map((obj) => obj._id) : []
        obj.teamId_a_goalKeeper = this.resultForm.get('teamId_a_goalKeeper')?.value ? this.resultForm.get('teamId_a_goalKeeper')?.value.map((obj) => obj._id) : []
        obj.teamId_a_manOfMatch = this.resultForm.get('teamId_a_manOfMatch')?.value ? this.resultForm.get('teamId_a_manOfMatch')?.value.map((obj) => obj._id) : []
        obj.teamId_a_mostGoalMaker = this.resultForm.get('teamId_a_mostGoalMaker')?.value ? this.resultForm.get('teamId_a_mostGoalMaker')?.value.map((obj) => obj._id) : []
        obj.teamId_b_goalMaker = this.resultForm.get('teamId_b_goalMaker')?.value ? this.resultForm.get('teamId_b_goalMaker')?.value.map((obj) => obj._id) : []
        // Add goal maker counts for team B
        // Add goal maker counts for team B - convert to required format
        const teamBGoalMakerCountsArray: any[] = [];
        this.teamBGoalMakerCounts.forEach((count, playerId) => {
          teamBGoalMakerCountsArray.push({ _id: playerId, goalCount: count });
        });
        obj.teamId_b_goalMaker_count = teamBGoalMakerCountsArray;
        obj.teamId_b_yellowCard = this.resultForm.get('teamId_b_yellowCard')?.value ? this.resultForm.get('teamId_b_yellowCard')?.value.map((obj) => obj._id) : []
        obj.teamId_b_redCard = this.resultForm.get('teamId_b_redCard')?.value ? this.resultForm.get('teamId_b_redCard')?.value.map((obj) => obj._id) : []
        obj.teamId_b_topPlayer = this.resultForm.get('teamId_b_topPlayer')?.value ? this.resultForm.get('teamId_b_topPlayer')?.value.map((obj) => obj._id) : []
        obj.teamId_b_goalKeeper = this.resultForm.get('teamId_b_goalKeeper')?.value ? this.resultForm.get('teamId_b_goalKeeper')?.value.map((obj) => obj._id) : []
        obj.teamId_b_manOfMatch = this.resultForm.get('teamId_b_manOfMatch')?.value ? this.resultForm.get('teamId_b_manOfMatch')?.value.map((obj) => obj._id) : []
        obj.teamId_b_mostGoalMaker = this.resultForm.get('teamId_b_mostGoalMaker')?.value ? this.resultForm.get('teamId_b_mostGoalMaker')?.value.map((obj) => obj._id) : []
      }

      // For volleyball on 3rd set, check if all sets have valid scores (no ties in individual sets)
      if (this.sportType === 'volleyball' && this.currentSet === 3) {
        const set1ScoreA = this.volleyballSetsData[0]?.teamId_a_count || 0;
        const set1ScoreB = this.volleyballSetsData[0]?.teamId_b_count || 0;
        const set2ScoreA = this.volleyballSetsData[1]?.teamId_a_count || 0;
        const set2ScoreB = this.volleyballSetsData[1]?.teamId_b_count || 0;
        const set3ScoreA = this.volleyballSetsData[2]?.teamId_a_count || 0;
        const set3ScoreB = this.volleyballSetsData[2]?.teamId_b_count || 0;

        // Check for ties in individual sets
        if ((set1ScoreA == set1ScoreB && set1ScoreA != '' && set1ScoreA != 0) ||
          (set2ScoreA == set2ScoreB && set2ScoreA != '' && set2ScoreA != 0) ||
          (set3ScoreA == set3ScoreB && set3ScoreA != '' && set3ScoreA != 0)) {
          this.api.toastr.error(this.api.currentLanguage == 'en' ? "Can't allow to add same results for the two teams in a set" : "لا يسمح بإدخال نتيجة متعادلة للفريقين في المجموعة")
          this.api.loaderOn(false);
          this.isBtnDisabled = false;
          this.disableYes = false;
          return;
        }
      }
      else if (((this.pageType == 'FINAL_KNOCKOUT' || this.pageType == 'finalKnockout') || this.sportType == 'basketball') && this.sportType !== 'volleyball') {
        // For non-volleyball sports, check for tie
        if (obj.teamId_a_count == obj.teamId_b_count) {
          const teamAZero = (+this.resultForm.get('teamId_a_count')?.value || 0) === 0;
          const teamBZero = (+this.resultForm.get('teamId_b_count')?.value || 0) === 0;
          const isZeroZero = teamAZero && teamBZero;
          // FINAL_KNOCKOUT football/handball: allow 0-0 or tie when Select Winner is chosen
          if (this.isFINAL_KNOCKOUTFootballHandball() && this.hasKnockoutSelectWinnerValue()) {
            // allow
          } else if (isZeroZero && (this.isWithdrawalSelected() || this.isDrawSelected())) {
            // Allow 0-0 when Withdraw/Draw selected from reason
          } else {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? "Can't allow to add same results for the two teams" : "لا يسمح بإدخال نتيجة متعادلة للفريقين")
            this.api.loaderOn(false);
            this.isBtnDisabled = false;
            this.disableYes = false;
            return;
          }
        }
      }

      // FINAL_KNOCKOUT football/handball: require Select Winner when score is 0-0 or tie
      if (this.showKnockoutSelectWinnerDropdown() && !this.hasKnockoutSelectWinnerValue()) {
        this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Please select winner.' : 'اختر الفريق الفائز.');
        this.api.loaderOn(false);
        this.isBtnDisabled = false;
        this.disableYes = false;
        return;
      }

      obj.teamId_a = this.resultDetail?.teamId_a
      obj.teamId_b = this.resultDetail?.teamId_b
      // Keep zero_case_match explicit: null unless user selects a valid reason.
      obj.zero_case_match = null;

      // Handball FINAL_KNOCKOUT & football KNOCKOUT/FINAL_KNOCKOUT: add zero_case_match only for 3-0/0-3 (football) or 10-0/0-10 (handball) reason case; 0-0/tie use knockoutResult only
      if (!this.isFINAL_KNOCKOUTFootballHandball()) {
        const knockoutId = (this.resultForm.get('knockoutSelectWinner')?.value as any[])?.[0]?._id;
        if (this.isWithdrawalZero_ZeroSelected()) {
          obj.zero_case_match = 'WithdrawBoth';
        } else if (this.isWithdrawalSelected()) {
          obj.zero_case_match = 'Withdraw';
        } else if (this.isScoreZero() && this.isDrawSelected()) {
          obj.zero_case_match = 'Draw';
        } else if (this.sportType === 'football' && this.isScoreThreeZero()) {
          const selectedReason = this.resultForm.get('selectReason')?.value;
          const firstReason = Array.isArray(selectedReason) && selectedReason.length > 0 ? selectedReason[0] : null;
          const reasonLabel = (firstReason?.en || firstReason?.ar || '').toString().toLowerCase();
          if (firstReason) {
            obj.zero_case_match = (firstReason && firstReason._id === 2) || reasonLabel.includes('withdraw') ? 'Withdraw' : 'RegularWin';
          }
        } else if (this.sportType === 'handball' && this.isScoreTenZero()) {
          const selectedReason = this.resultForm.get('selectReason')?.value;
          const firstReason = Array.isArray(selectedReason) && selectedReason.length > 0 ? selectedReason[0] : null;
          const reasonLabel = (firstReason?.en || firstReason?.ar || '').toString().toLowerCase();
          if (firstReason) {
            obj.zero_case_match = (firstReason && firstReason._id === 2) || reasonLabel.includes('withdraw') ? 'Withdraw' : 'RegularWin';
          }
        } else {
          if (this.sportType === 'basketball' && this.isScoreTwentyZero()) {
            const selectedReason = this.resultForm.get('selectReason')?.value;
            if (selectedReason && selectedReason.length > 0) {
              obj.zero_case_match = selectedReason[0]?.en || selectedReason[0];
            }
          } else if (this.sportType === 'basketball' && !this.isScoreTwentyZero()) {
            obj.zero_case_match = null;
          }
        }
        if (!this.isScoreZero() && (this.isEditResult || this.resultDetail?.isResultAdded) && this.editDetail?.zero_case_match === 'WithdrawBoth' && !this.isWithdrawalSelected()) {
          obj.zero_case_match = null;
        }
      } else {
        // Football/Handball knockout: add zero_case_match when 3-0/0-3 (football) or 10-0/0-10 (handball) and user selected reason
        if (this.sportType === 'football' && this.isScoreThreeZero()) {
          const selectedReason = this.resultForm.get('selectReason')?.value;
          const firstReason = Array.isArray(selectedReason) && selectedReason.length > 0 ? selectedReason[0] : null;
          const reasonLabel = (firstReason?.en || firstReason?.ar || '').toString().toLowerCase();
          if (firstReason) {
            obj.zero_case_match = (firstReason && firstReason._id === 2) || reasonLabel.includes('withdraw') ? 'Withdraw' : 'RegularWin';
          }
        } else if (this.sportType === 'handball' && this.isScoreTenZero()) {
          const selectedReason = this.resultForm.get('selectReason')?.value;
          const firstReason = Array.isArray(selectedReason) && selectedReason.length > 0 ? selectedReason[0] : null;
          const reasonLabel = (firstReason?.en || firstReason?.ar || '').toString().toLowerCase();
          if (firstReason) {
            obj.zero_case_match = (firstReason && firstReason._id === 2) || reasonLabel.includes('withdraw') ? 'Withdraw' : 'RegularWin';
          }
        }
      }

      // API call: KNOCKOUT/FINAL_KNOCKOUT (any sport) use addMatchResultKnockoutOperation; others use addMatchResult
      const submitUrl = this.shouldUseKnockoutOperationApi()
        ? this.api.apiUrl.addMatchResultKnockoutOperation + '/' + this.resultDetail?._id
        : this.api.apiUrl.addMatchResult + '/' + this.resultDetail?._id;
      // Keep zero_case_match in payload (null by default) so Edit can clear old values when no reason is selected.
      const payload = obj;
      this.api.putData(submitUrl, payload).subscribe((res: any) => {
          // For non-volleyball sports, always close (it's final submission)
          this.disableNo = true;
          this.api.hideModal();
          setTimeout(() => {
            jQuery('.fade').remove();
            jQuery('body').removeClass('modal-open').removeAttr('style');
            this.api.toastr.clear();
            this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
            this.submitEvent.emit("submit")
          }, 1000)
        }, (error: any) => {
          // On error, allow retry
          this.disableYes = false;
        });

    }

  }

  confirmedYes() {
    // Disable Yes button immediately to prevent repeated clicks while submitting
    this.disableYes = true;
    // For volleyball, handle set submission when team has 3 wins
    if (this.sportType === 'volleyball' && this.pendingSetData) {
      // Save current set data locally
      this.volleyballSetsData[this.currentSet - 1] = this.pendingSetData;

      // Calculate which team won this set
      const teamAWin = +this.pendingSetData.teamId_a_count > +this.pendingSetData.teamId_b_count;
      if (teamAWin) {
        this.teamAWins++;
      } else {
        this.teamBWins++;
      }

      // Submit the set via API - when lead has value, show summary
      this.submitVolleyballSet(this.currentSet, this.pendingSetData, false, (response: any) => {
        if (response.status == 200) {
          this.disableYes = true;
        }
        // After successful API call, check if lead has value in response
        if (response && response.data && response.data.lead) {
          // this.onSubmit();
          this.submitEvent.emit("submit");
          // Lead has value, show summary popup
          setTimeout(() => {
            this.showSummaryPopup();
          }, 1000);

        } else {
          // Lead is null, poll until it has value
          this.checkLeadAndShowSummary();
        }
      });
      this.pendingSetData = null;
    } else {
      // For non-volleyball, use original onSubmit
      this.onSubmit();
    }
  }
  cancelConfirmed() {
    this.api.hideModal();
  }

  confirmed(template: any) {
    if (this.api.isFormValid(this.resultForm)) {
      // Sync Maps from FormArray before validation (ensures edit mode data is properly checked)
      this.syncGoalMakerCountsFromFormArray();

      // Check if all selected players have goal count > 0
      // Only validate if players are selected - if no players selected, validation passes
      const allTeamAPlayersHaveCount = this.allSelectedPlayersHaveGoalCount(true);
      const allTeamBPlayersHaveCount = this.allSelectedPlayersHaveGoalCount(false);

      // Check if any players are selected in each team
      const teamASelectedPlayers = this.resultForm.get('teamId_a_goalMaker')?.value || [];
      const teamBSelectedPlayers = this.resultForm.get('teamId_b_goalMaker')?.value || [];
      const hasTeamASelections = Array.isArray(teamASelectedPlayers) && teamASelectedPlayers.length > 0;
      const hasTeamBSelections = Array.isArray(teamBSelectedPlayers) && teamBSelectedPlayers.length > 0;

      // Only validate if players are selected
      // If no players selected, no error should be shown
      if (hasTeamASelections && !allTeamAPlayersHaveCount) {
        this.showGoalMakerCountError = true;
        const errorMessage = this.api.currentLanguage == 'en'
          ? 'Please enter the goal count for all selected players.'
          : 'يرجى إدخال عدد الأهداف لجميع اللاعبين المحددين.';

        this.showErrorOnce(() => this.api.toastr.error(errorMessage));
        return;

        // this.api.toastr.error(errorMessage);
        // return;
      }

      if (hasTeamBSelections && !allTeamBPlayersHaveCount) {
        this.showGoalMakerCountError = true;
        const errorMessage = this.api.currentLanguage == 'en'
          ? 'Please enter the goal count for all selected players.'
          : 'يرجى إدخال عدد الأهداف لجميع اللاعبين المحددين.';
        this.showErrorOnce(() => this.api.toastr.error(errorMessage));
        return;
        // this.api.toastr.error(errorMessage);
        // return;
      }

      // Reset error flag if validation passes
      this.showGoalMakerCountError = false;
      this.isBtnDisabled = false;
      // Ensure confirmation buttons are enabled each time dialog opens
      this.disableNo = false;
      this.disableYes = false;
      this.api.showModal(template, 'dialog-centered')

    } else {
      this.api.toastr.error(
        this.translate.instant('REGISTER.ENTER_REQ_FIELDS')
      );
    }
  }


  /** Normalize main score so 0 shows as "0" (not "00" or "000") for all sport types. */
  normalizeMainScoreValue(val: any): string {
    if (val === undefined || val === null || val === '') return '';
    const n = Number(val);
    if (isNaN(n)) return '';
    if (n === 0) return '0';
    return String(n);
  }

  limitSelectionA(event) {
    const input = event.target as HTMLInputElement;
    const mainScoreMaxDigits = ['football', 'volleyball', 'handball', 'basketball'].includes(this.sportType) ? 3 : 2;
    if (input.value.length > mainScoreMaxDigits) {
      const value = input.value.slice(0, mainScoreMaxDigits);
      const validValue = value.match(/^(0|[1-9]\d*)$/)?.[0] ?? '';
      const normalized = this.normalizeMainScoreValue(validValue);
      this.resultForm.get('teamId_a_count')?.setValue(normalized, { emitEvent: false });
      input.value = normalized;
    } else {
      const normalized = this.normalizeMainScoreValue(input.value);
      if (normalized !== input.value) {
        this.resultForm.get('teamId_a_count')?.setValue(normalized, { emitEvent: false });
        input.value = normalized;
      }
    }

    const scoreA = this.resultForm.get('teamId_a_count')?.value;
    if (scoreA === '0' || scoreA == '') {
      this.isDropdownDisabled1 = true;
      this.resultForm.get('teamId_a_goalMaker')?.disable();
      this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
    } else {
      this.isDropdownDisabled1 = false;
      this.resultForm.get('teamId_a_goalMaker')?.enable();
      // Disable most goal maker for basketball only
      if (this.sportType !== 'basketball') {
        this.resultForm.get('teamId_a_mostGoalMaker')?.enable();
      } else {
        this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
      }
    }

    // In edit mode, do NOT reset selected dropdown values or counts.
    // Only adjust limits/disabled states so user doesn't need to re-select.
    if (!this.isEditResult) {
      // Reset goal maker counts when score changes (add mode behavior)
      this.teamAGoalMakerCounts.clear();
      this.selectedPlayerWithoutCountA = null;
      this.previousTeamAGoalMakerSelection = []; // Reset previous selection

      // Clear FormControls for goal maker counts
      const goalMakerCountFormArray = this.resultForm.get('teamId_a_goalMaker_count') as FormArray;
      if (goalMakerCountFormArray) {
        while (goalMakerCountFormArray.length !== 0) {
          goalMakerCountFormArray.removeAt(0);
        }
      }

      // Reset all team A fields when count changes
      // For volleyball: preserve man of match value when score changes
      const preserveManOfMatchA = this.sportType === 'volleyball' && this.persistentManOfMatch?.teamA;
      const currentManOfMatchA = this.resultForm.get('teamId_a_manOfMatch')?.value;
      this.resultForm.get('teamId_a_goalMaker')?.patchValue([])
      this.resultForm.get('teamId_a_yellowCard')?.patchValue([])
      this.resultForm.get('teamId_a_redCard')?.patchValue([])
      this.resultForm.get('teamId_a_topPlayer')?.patchValue([])
      this.resultForm.get('teamId_a_goalKeeper')?.patchValue([])
      if (!preserveManOfMatchA) {
        this.resultForm.get('teamId_a_manOfMatch')?.patchValue([])
      } else if (preserveManOfMatchA && (!currentManOfMatchA || (Array.isArray(currentManOfMatchA) && currentManOfMatchA.length === 0))) {
        // Restore persistent value if form doesn't have it
        this.resultForm.get('teamId_a_manOfMatch')?.patchValue(this.persistentManOfMatch.teamA, { emitEvent: false });
      }
      this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue([])
      this.resultForm.get('teamId_a_bestSetter')?.patchValue([]);
    }

    // Update man of match disable state after preserving value
    if (this.sportType === 'volleyball') {
      this.updateManOfMatchDisableState();
    }

    this.goal_Maker_A_Setting = {
      ...this.goal_Maker_A_Setting,
      limitSelection: this.resultForm.get('teamId_a_count')?.value
    }

    // Update disabled state when score changes
    setTimeout(() => {
      this.updatePlayersDisabledState('A');
    }, 0);
  }

  limitSelectionB(event) {

    const input = event.target as HTMLInputElement;
    const mainScoreMaxDigits = ['football', 'volleyball', 'handball', 'basketball'].includes(this.sportType) ? 3 : 2;
    if (input.value.length > mainScoreMaxDigits) {
      const value = input.value.slice(0, mainScoreMaxDigits);
      const validValue = value.match(/^(0|[1-9]\d*)$/)?.[0] ?? '';
      const normalized = this.normalizeMainScoreValue(validValue);
      this.resultForm.get('teamId_b_count')?.setValue(normalized, { emitEvent: false });
      input.value = normalized;
    } else {
      const normalized = this.normalizeMainScoreValue(input.value);
      if (normalized !== input.value) {
        this.resultForm.get('teamId_b_count')?.setValue(normalized, { emitEvent: false });
        input.value = normalized;
      }
    }

    const scoreB = this.resultForm.get('teamId_b_count')?.value;
    if (scoreB === '0' || scoreB == '') {
      this.isDropdownDisabled2 = true;
      this.resultForm.get('teamId_b_goalMaker')?.disable()
      this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
    } else {
      this.isDropdownDisabled2 = false;
      this.resultForm.get('teamId_b_goalMaker')?.enable();
      // Disable most goal maker for basketball only
      if (this.sportType !== 'basketball') {
        this.resultForm.get('teamId_b_mostGoalMaker')?.enable();
      } else {
        this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
      }
    }

    // In edit mode, do NOT reset selected dropdown values or counts.
    if (!this.isEditResult) {
      // Reset goal maker counts when score changes (add mode behavior)
      this.teamBGoalMakerCounts.clear();
      this.selectedPlayerWithoutCountB = null;

      // Clear FormControls for goal maker counts
      const goalMakerCountFormArray = this.resultForm.get('teamId_b_goalMaker_count') as FormArray;
      if (goalMakerCountFormArray) {
        while (goalMakerCountFormArray.length !== 0) {
          goalMakerCountFormArray.removeAt(0);
        }
      }

      // Reset all team B fields when count changes
      // For volleyball: preserve man of match value when score changes
      const preserveManOfMatchB = this.sportType === 'volleyball' && this.persistentManOfMatch?.teamB;
      const currentManOfMatchB = this.resultForm.get('teamId_b_manOfMatch')?.value;
      this.resultForm.get('teamId_b_goalMaker')?.patchValue([])
      this.resultForm.get('teamId_b_yellowCard')?.patchValue([])
      this.resultForm.get('teamId_b_redCard')?.patchValue([])
      this.resultForm.get('teamId_b_topPlayer')?.patchValue([])
      this.resultForm.get('teamId_b_goalKeeper')?.patchValue([])
      if (!preserveManOfMatchB) {
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue([])
      } else if (preserveManOfMatchB && (!currentManOfMatchB || (Array.isArray(currentManOfMatchB) && currentManOfMatchB.length === 0))) {
        // Restore persistent value if form doesn't have it
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue(this.persistentManOfMatch.teamB, { emitEvent: false });
      }
      this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue([])
      this.resultForm.get('teamId_b_bestSetter')?.patchValue([]);
    }

    // Update man of match disable state after preserving value
    if (this.sportType === 'volleyball') {
      this.updateManOfMatchDisableState();
    }

    this.goal_Maker_B_Setting = {
      ...this.goal_Maker_B_Setting,
      limitSelection: this.resultForm.get('teamId_b_count')?.value
    }

    // Update disabled state when score changes
    setTimeout(() => {
      this.updatePlayersDisabledState('B');
    }, 0);
  }

  enableDisableTeamsCounts(teamId_a_count: any, teamId_b_count: any) {
    if (teamId_a_count === 0) {
      this.isDropdownDisabled1 = true;
      this.resultForm.get('teamId_a_goalMaker')?.disable();
      this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
    } else {
      this.isDropdownDisabled1 = false;
      this.resultForm.get('teamId_a_goalMaker')?.enable();
      // Disable most goal maker for basketball only
      if (this.sportType !== 'basketball') {
        this.resultForm.get('teamId_a_mostGoalMaker')?.enable();
      } else {
        this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
      }
    }

    if (teamId_b_count === 0) {
      this.isDropdownDisabled2 = true;
      this.resultForm.get('teamId_b_goalMaker')?.disable();
      this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
    } else {
      this.isDropdownDisabled2 = false;
      this.resultForm.get('teamId_b_goalMaker')?.enable();
      // Disable most goal maker for basketball only
      if (this.sportType !== 'basketball') {
        this.resultForm.get('teamId_b_mostGoalMaker')?.enable();
      } else {
        this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
      }
    }
  }

  getTeamMatchById() {
    this.api.loaderOn(true)
    let obj = {};
    obj['matchId'] = this.resultDetail._id;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getTeamMatchById, obj).subscribe((res: any) => {
      const data = res?.data;
      this.editDetail = Array.isArray(data)
        ? (data.find((o: any) => o._id == this.resultDetail?._id) || null)
        : (data && data._id == this.resultDetail?._id ? data : null);
      // Football (and others): when API returns no match for view/edit, use resultDetail so form patches (e.g. KNOCKOUT different response shape)
      if (!this.editDetail && (this.resultDetail?.isResultAdded || this.isEditResult) && this.resultDetail) {
        this.editDetail = { ...this.resultDetail };
      }
      const isApproved = this.resultDetail?.resultStatus === 'Approved' || this.editDetail?.resultStatus === 'Approved';
      const isBasketballWithZeroCase = this.sportType === 'basketball' && this.editDetail?.zero_case_match;
      this.hideEditBtn = (this.editDetail?.isResultCanBeEdited == true && !isApproved) || isBasketballWithZeroCase ? false : true;
      if (this.sportType != 'volleyball') {
        if (this.resultDetail?.isResultAdded || this.isEditResult) {
          if (this.editDetail) {
            this.resultForm.patchValue(this.editDetail);
          }
          this.patchEditFormData();
          // View/Edit: patch Select Winner from knockoutResult (handball FINAL_KNOCKOUT; football FINAL_KNOCKOUT or KNOCKOUT)
          this.patchKnockoutResultFromEditDetail();
        } else {
          // Add mode: do not patch any existing data
          this.enableDisableTeamsCounts(0, 0);
          this.resultForm.get('teamId_a_count')?.patchValue('');
          this.resultForm.get('teamId_b_count')?.patchValue('');
        }
      }
      // For volleyball: Check completed sets and initialize currentSet
      if (this.sportType === 'volleyball' && this.editDetail?.volleyball_results) {
        this.patchEditFormData();
        this.initializeVolleyballSetsFromData(this.editDetail.volleyball_results);
      }
      // Mark match details as loaded and attempt to re-patch once players arrive
      this.matchDetailLoaded = true;
      this.tryPatchFormWithLoadedData();
    })
  }

  patchEditFormData() {
    if (this.sportType === 'volleyball' && this.resultDetail.isResultAdded == true && this.editDetail?.volleyball_results) {
      // Get the first set's data (result_a) for view mode
      const firstSetData = this.editDetail.volleyball_results.result_a;
      if (firstSetData && firstSetData.isResultAdded === true) {
        // Patch counts from first set (result_a) for view mode
        const teamACount = firstSetData.teamId_a_count !== undefined && firstSetData.teamId_a_count !== null
          ? this.normalizeMainScoreValue(firstSetData.teamId_a_count)
          : '';
        const teamBCount = firstSetData.teamId_b_count !== undefined && firstSetData.teamId_b_count !== null
          ? this.normalizeMainScoreValue(firstSetData.teamId_b_count)
          : '';
        this.resultForm.get('teamId_a_count')?.patchValue(teamACount);
        this.resultForm.get('teamId_b_count')?.patchValue(teamBCount);
        this.enableDisableTeamsCounts(firstSetData.teamId_a_count || 0, firstSetData.teamId_b_count || 0);

        // If historical data shows set 1 was 25-0/0-25 and zero_case_match was RegularWin,
        // then suppress reasons for later sets in edit/view
        const wasSetOneTwentyFiveZero = ((+firstSetData.teamId_a_count || 0) === 25 && (+firstSetData.teamId_b_count || 0) === 0) ||
          ((+firstSetData.teamId_a_count || 0) === 0 && (+firstSetData.teamId_b_count || 0) === 25);
        if (wasSetOneTwentyFiveZero && this.editDetail?.zero_case_match === 'RegularWin') {
          this.volleyballSkipReasonAfterSet1RegularWin = true;
        }

        // Load goal maker counts for volleyball from first set data (same as football/handball/basketball)
        if (firstSetData.teamId_a_goalMaker_count && Array.isArray(firstSetData.teamId_a_goalMaker_count)) {
          this.loadGoalMakerCountsFromData(firstSetData.teamId_a_goalMaker_count, true);
        }
        if (firstSetData.teamId_b_goalMaker_count && Array.isArray(firstSetData.teamId_b_goalMaker_count)) {
          this.loadGoalMakerCountsFromData(firstSetData.teamId_b_goalMaker_count, false);
        }

        // Set currentSet to 1 for view mode to show first set as active
        this.currentSet = 1;
        const getPlayerData = (playerField: string): any[] => {
          try {
            if (!firstSetData || !firstSetData[playerField] || !Array.isArray(firstSetData[playerField])) {
              return [];
            }
            const playerIds = firstSetData[playerField];
            if (!playerIds || playerIds.length === 0) {
              return [];
            }

            // Determine which team's players to use based on field name
            const isTeamA = playerField.startsWith('teamId_a_');
            const teamPlayers = isTeamA ? this.team_A_Player : this.team_B_Player;

            if (!teamPlayers || !Array.isArray(teamPlayers) || teamPlayers.length === 0) {
              // Team players not loaded yet, return empty array
              return [];
            }

            // Match player IDs with full player objects from team players
            const matchedPlayers = playerIds.map((id: string) => {
              if (!id) return null;
              return teamPlayers.find((player: any) => player && player._id === id);
            }).filter((player: any) => player !== null && player !== undefined);

            return matchedPlayers;
          } catch (error) {
            console.error('Error in getPlayerData:', error);
            return [];
          }
        };

        // Helper function to update goalCount on player objects from goalMaker_count array
        const updatePlayerGoalCounts = (players: any[], goalMakerCountArray: any[]): any[] => {
          if (!players || !goalMakerCountArray || !Array.isArray(goalMakerCountArray)) {
            return players || [];
          }
          return players.map(player => {
            if (!player || !player._id) return player;
            const goalCountData = goalMakerCountArray.find((item: any) => item._id === player._id);
            if (goalCountData && goalCountData.goalCount !== undefined) {
              return { ...player, goalCount: goalCountData.goalCount };
            }
            return { ...player, goalCount: 0 };
          });
        };

        const teamAGoalMakerPlayers = getPlayerData('teamId_a_goalMaker');
        const teamBGoalMakerPlayers = getPlayerData('teamId_b_goalMaker');

        // Update goalCount on player objects from volleyball_results
        const teamAGoalMakerWithCounts = updatePlayerGoalCounts(teamAGoalMakerPlayers, firstSetData.teamId_a_goalMaker_count);
        const teamBGoalMakerWithCounts = updatePlayerGoalCounts(teamBGoalMakerPlayers, firstSetData.teamId_b_goalMaker_count);

        this.currentSetTimelineData = {
          teamId_a_goalMaker_Info: teamAGoalMakerWithCounts,
          teamId_b_goalMaker_Info: teamBGoalMakerWithCounts,
          teamId_a_topPlayer_Info: getPlayerData('teamId_a_topPlayer'),
          teamId_b_topPlayer_Info: getPlayerData('teamId_b_topPlayer'),
          teamId_a_manOfMatch_Info: getPlayerData('teamId_a_manOfMatch'),
          teamId_b_manOfMatch_Info: getPlayerData('teamId_b_manOfMatch'),
          teamId_a_mostGoalMaker_Info: getPlayerData('teamId_a_mostGoalMaker'),
          teamId_b_mostGoalMaker_Info: getPlayerData('teamId_b_mostGoalMaker'),
          teamId_a_bestSetter_Info: getPlayerData('teamId_a_bestSetter'),
          teamId_b_bestSetter_Info: getPlayerData('teamId_b_bestSetter')
        };
      } else {
        this.resultForm.get('teamId_a_count')?.patchValue('')
        this.resultForm.get('teamId_b_count')?.patchValue('')
        this.enableDisableTeamsCounts(0, 0);
        this.currentSet = 1;
        this.currentSetTimelineData = {};
      }
    } else {
      this.enableDisableTeamsCounts(this.editDetail?.teamId_a_count, this.editDetail?.teamId_b_count);
      // Patch counts in both view and edit modes when server has values
      if (this.resultDetail.isResultAdded == true || this.isResultAdded || this.isEditResult) {
        this.resultForm.get('teamId_a_count')?.patchValue(this.normalizeMainScoreValue(this.editDetail?.teamId_a_count))
        this.resultForm.get('teamId_b_count')?.patchValue(this.normalizeMainScoreValue(this.editDetail?.teamId_b_count))
      } else {
        this.resultForm.get('teamId_a_count')?.patchValue('')
        this.resultForm.get('teamId_b_count')?.patchValue('')
      }

      // Ensure goal maker dropdowns are immediately editable in Edit mode
      // Sync limitSelection with current scores so user need not touch score fields
      const currentTeamAScore = +this.resultForm.get('teamId_a_count')?.value || 0;
      const currentTeamBScore = +this.resultForm.get('teamId_b_count')?.value || 0;
      this.goal_Maker_A_Setting = {
        ...this.goal_Maker_A_Setting,
        limitSelection: currentTeamAScore
      };
      this.goal_Maker_B_Setting = {
        ...this.goal_Maker_B_Setting,
        limitSelection: currentTeamBScore
      };
      // Refresh disabled states based on existing selections and scores
      setTimeout(() => {
        this.updatePlayersDisabledState('A');
        this.updatePlayersDisabledState('B');
      }, 0);
    }

    if (this.sportType !== 'volleyball' && (this.isResultAdded || this.isEditResult)) {
      if (this.editDetail?.teamId_a_goalMaker_count) {
        this.loadGoalMakerCountsFromData(this.editDetail.teamId_a_goalMaker_count, true);
      } else if (this.editDetail?.teamId_a_goalMaker_Info && Array.isArray(this.editDetail.teamId_a_goalMaker_Info)) {
        // Extract goal counts from goalMaker_Info array
        const goalCountsData: any[] = [];
        this.editDetail.teamId_a_goalMaker_Info.forEach((player: any) => {
          if (player?._id && player?.goalCount !== undefined && player?.goalCount !== null) {
            goalCountsData.push({ _id: player._id, goalCount: player.goalCount });
          }
        });
        if (goalCountsData.length > 0) {
          this.loadGoalMakerCountsFromData(goalCountsData, true);
        }
      }
    }

    if (this.isResultAdded || this.isEditResult) {
      // for A team
      this.resultForm.get('teamId_a_yellowCard')?.patchValue(this.editDetail?.teamId_a_yellowCard_Info ? this.editDetail?.teamId_a_yellowCard_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_a_redCard')?.patchValue(this.editDetail?.teamId_a_redCard_Info ? this.editDetail?.teamId_a_redCard_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_a_topPlayer')?.patchValue(this.editDetail?.teamId_a_topPlayer_Info ? this.editDetail?.teamId_a_topPlayer_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_a_goalKeeper')?.patchValue(this.editDetail?.teamId_a_goalKeeper_Info ? this.editDetail?.teamId_a_goalKeeper_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_a_manOfMatch')?.patchValue(this.editDetail?.teamId_a_manOfMatch_Info ? this.editDetail?.teamId_a_manOfMatch_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue(this.editDetail?.teamId_a_mostGoalMaker_Info ? this.editDetail?.teamId_a_mostGoalMaker_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_a_goalMaker')?.patchValue(this.editDetail?.teamId_a_goalMaker_Info ? this.editDetail?.teamId_a_goalMaker_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_b_goalMaker')?.patchValue(this.editDetail?.teamId_b_goalMaker_Info ? this.editDetail?.teamId_b_goalMaker_Info : [], { emitEvent: false })
      // for B team
      this.resultForm.get('teamId_b_yellowCard')?.patchValue(this.editDetail?.teamId_b_yellowCard_Info ? this.editDetail?.teamId_b_yellowCard_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_b_redCard')?.patchValue(this.editDetail?.teamId_b_redCard_Info ? this.editDetail?.teamId_b_redCard_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_b_topPlayer')?.patchValue(this.editDetail?.teamId_b_topPlayer_Info ? this.editDetail?.teamId_b_topPlayer_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_b_goalKeeper')?.patchValue(this.editDetail?.teamId_b_goalKeeper_Info ? this.editDetail?.teamId_b_goalKeeper_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_b_manOfMatch')?.patchValue(this.editDetail?.teamId_b_manOfMatch_Info ? this.editDetail?.teamId_b_manOfMatch_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue(this.editDetail?.teamId_b_mostGoalMaker_Info ? this.editDetail?.teamId_b_mostGoalMaker_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_a_bestSetter')?.patchValue(this.editDetail?.teamId_a_bestSetter_Info ? this.editDetail?.teamId_a_bestSetter_Info : [], { emitEvent: false })
      this.resultForm.get('teamId_b_bestSetter')?.patchValue(this.editDetail?.teamId_b_bestSetter_Info ? this.editDetail?.teamId_b_bestSetter_Info : [], { emitEvent: false })
      // Initialize previous selection snapshots to prevent clearing by valueChanges handlers
      this.previousTeamAGoalMakerSelection = this.resultForm.get('teamId_a_goalMaker')?.value || [];
      this.previousTeamBGoalMakerSelection = this.resultForm.get('teamId_b_goalMaker')?.value || [];
    }

    // For handball WithdrawBoth, ensure goalkeepers remain empty in view/edit mode
    if (this.sportType === 'handball' && this.editDetail?.zero_case_match === 'WithdrawBoth') {
      this.resultForm.get('teamId_a_goalKeeper')?.patchValue([], { emitEvent: false });
      this.resultForm.get('teamId_b_goalKeeper')?.patchValue([], { emitEvent: false });
    }

    if (this.sportType !== 'volleyball' && (this.isResultAdded || this.isEditResult)) {
      if (this.editDetail?.teamId_b_goalMaker_count) {
        this.loadGoalMakerCountsFromData(this.editDetail.teamId_b_goalMaker_count, false);
      } else if (this.editDetail?.teamId_b_goalMaker_Info && Array.isArray(this.editDetail.teamId_b_goalMaker_Info)) {
        // Extract goal counts from goalMaker_Info array
        const goalCountsData: any[] = [];
        this.editDetail.teamId_b_goalMaker_Info.forEach((player: any) => {
          if (player?._id && player?.goalCount !== undefined && player?.goalCount !== null) {
            goalCountsData.push({ _id: player._id, goalCount: player.goalCount });
          }
        });
        if (goalCountsData.length > 0) {
          this.loadGoalMakerCountsFromData(goalCountsData, false);
        }
      }
    }


    // Inject input fields after loading goal counts in edit mode
    if (this.sportType !== 'volleyball') {
      setTimeout(() => {
        this.injectInputFieldsIntoDropdown();
        // Ensure Maps are synced with FormArray after loading in edit mode
        this.syncGoalMakerCountsFromFormArray();

        // For FTC role (technical_co) in edit mode, ensure all goal count inputs are enabled
        if (this.userRole?.role === 'technical_co' && this.isEditResult) {
          this.enableGoalCountInputsForFTC();
        }
      }, 500);
    }

    // Patch selectReason from zero_case_match for all sports
    this.patchReasonFromZeroCaseMatch();

    this.isEditBtnDisbaled = false;

    // Disable count inputs in view mode, enable in add/edit mode
    if (this.isResultAdded && !this.isEditResult) {
      // View mode - disable count inputs
      this.resultForm.get('teamId_a_count')?.disable();
      this.resultForm.get('teamId_b_count')?.disable();
    } else {
      // Add/Edit mode - enable count inputs
      this.resultForm.get('teamId_a_count')?.enable();
      this.resultForm.get('teamId_b_count')?.enable();
    }

    // Handle man of match mutual exclusivity: if both teams have selection, clear team B
    if (this.shouldApplyManOfMatchMutualExclusivity() && this.isSportTypeForManOfMatchExclusivity()) {
      const teamAManOfMatch = this.resultForm.get('teamId_a_manOfMatch')?.value;
      const teamBManOfMatch = this.resultForm.get('teamId_b_manOfMatch')?.value;
      const teamAHasSelection = teamAManOfMatch && Array.isArray(teamAManOfMatch) && teamAManOfMatch.length > 0;
      const teamBHasSelection = teamBManOfMatch && Array.isArray(teamBManOfMatch) && teamBManOfMatch.length > 0;

      // If both have selections, clear team B (prioritize team A)
      if (teamAHasSelection && teamBHasSelection) {
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue([], { emitEvent: false });
      }
    }

    // Update man of match mutual exclusivity state after patching data
    this.updateManOfMatchDisableState();
  }

  toggle() {
    this.isResultAdded = false;
    this.isEditResult = true;

    // Enable all form fields when entering edit mode
    this.enableAllFormFields();

    // Ensure reason is patched from stored zero_case_match when switching to edit
    this.patchReasonFromZeroCaseMatch();

    // Knockout (handball FINAL_KNOCKOUT; football KNOCKOUT/FINAL_KNOCKOUT): re-patch Select Winner when entering edit (next tick so form is in DOM)
    setTimeout(() => this.patchKnockoutResultFromEditDetail(), 0);

    // For volleyball: Initialize sets from volleyball_results when entering edit mode
    if (this.sportType === 'volleyball' && this.editDetail?.volleyball_results) {
      // Preserve currently selected set when switching to edit mode
      const setToPreserve = this.currentSet && this.currentSet >= 1 ? this.currentSet : 1;
      // Re-initialize volleyball sets from data but preserve currentSet selection
      this.initializeVolleyballSetsFromData(this.editDetail.volleyball_results, true, setToPreserve);

      // Keep the user on the same set tab; if that set has data, load it, otherwise fall back to first available with data
      this.currentSet = setToPreserve;
      const preserveIndex = this.currentSet - 1;
      if (this.volleyballSetsData[preserveIndex] && this.volleyballSetsData[preserveIndex].teamId_a_count !== undefined) {
        this.loadSetDataIntoForm(this.currentSet);
      } else {
        // If preserved set doesn't have data, find the first set that has data
        for (let i = 0; i < this.volleyballSetsData.length; i++) {
          if (this.volleyballSetsData[i] && this.volleyballSetsData[i].teamId_a_count !== undefined) {
            this.currentSet = i + 1;
            this.loadSetDataIntoForm(this.currentSet);
            break;
          }
        }
      }
    } else {
      // For non-volleyball sports, ensure all fields are enabled
      this.enableAllFormFields();
    }
  }

  // Update disabledField in dropdown settings based on edit mode
  updateDropdownDisabledField() {
    if (this.isEditResult) {
      // In edit mode: remove disabledField so OTHER dropdowns
      // (yellow/red card, top player, goalkeeper, etc.) are not
      // restricted by goal‑scorer logic. Goal‑scorer limits are
      // handled separately via Maps and counts.
      delete this.goal_Maker_A_Setting.disabledField;
      delete this.goal_Maker_B_Setting.disabledField;
      delete this.playerSettings.disabledField;

      // For FTC (technical_co) and RTC (sela_reg_tech_co) in edit mode, allow selecting/editing Man of Match
      if (['technical_co', 'sela_reg_tech_co'].includes(this.userRole?.role)) {
        delete this.manofMatchSettings.disabledField;
      }
    } else {
      // In non‑edit modes: respect backend/derived disabled flags
      // on all dropdowns.
      this.goal_Maker_A_Setting = {
        ...this.goal_Maker_A_Setting,
        disabledField: 'disabled'
      };
      this.goal_Maker_B_Setting = {
        ...this.goal_Maker_B_Setting,
        disabledField: 'disabled'
      };
      this.playerSettings = {
        ...this.playerSettings,
        disabledField: 'disabled'
      };
      // Restore disabledField for man of match in non-edit mode
      this.manofMatchSettings = {
        ...this.manofMatchSettings,
        disabledField: 'disabled'
      };
    }
  }

  // Enable all form fields for editing
  enableAllFormFields() {
    // Enable count fields
    this.resultForm.get('teamId_a_count')?.enable();
    this.resultForm.get('teamId_b_count')?.enable();

    // Enable all player selection fields
    this.resultForm.get('teamId_a_goalMaker')?.enable();
    this.resultForm.get('teamId_b_goalMaker')?.enable();
    this.resultForm.get('teamId_a_topPlayer')?.enable();
    this.resultForm.get('teamId_b_topPlayer')?.enable();
    this.resultForm.get('teamId_a_manOfMatch')?.enable();
    this.resultForm.get('teamId_b_manOfMatch')?.enable();
    // Disable most goal maker for basketball only
    if (this.sportType !== 'basketball') {
      this.resultForm.get('teamId_a_mostGoalMaker')?.enable();
      this.resultForm.get('teamId_b_mostGoalMaker')?.enable();
    } else {
      this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
      this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
    }
    this.resultForm.get('teamId_a_bestSetter')?.enable();
    this.resultForm.get('teamId_b_bestSetter')?.enable();
    this.resultForm.get('teamId_a_yellowCard')?.enable();
    this.resultForm.get('teamId_b_yellowCard')?.enable();
    this.resultForm.get('teamId_a_redCard')?.enable();
    this.resultForm.get('teamId_b_redCard')?.enable();
    this.resultForm.get('teamId_a_goalKeeper')?.enable();
    this.resultForm.get('teamId_b_goalKeeper')?.enable();

    // Reset dropdown disabled flags
    this.isDropdownDisabled1 = false;
    this.isDropdownDisabled2 = false;

    // Remove disabledField in edit mode to allow all player selections
    this.updateDropdownDisabledField();

    // For FTC role (technical_co) in edit mode, ensure goal count inputs are enabled
    if (this.userRole?.role === 'technical_co') {
      setTimeout(() => {
        this.enableGoalCountInputsForFTC();
        // Also trigger injection to ensure inputs are created and enabled
        this.injectInputFieldsIntoDropdown();
      }, 100);
      setTimeout(() => {
        this.enableGoalCountInputsForFTC();
      }, 500);
    }

    // Also align goal maker dropdown limits with current scores when entering edit mode
    const teamAScoreForLimit = +this.resultForm.get('teamId_a_count')?.value || 0;
    const teamBScoreForLimit = +this.resultForm.get('teamId_b_count')?.value || 0;
    this.goal_Maker_A_Setting = {
      ...this.goal_Maker_A_Setting,
      limitSelection: teamAScoreForLimit
    };
    this.goal_Maker_B_Setting = {
      ...this.goal_Maker_B_Setting,
      limitSelection: teamBScoreForLimit
    };
    // And recompute disabled states so user can edit immediately
    setTimeout(() => {
      this.updatePlayersDisabledState('A');
      this.updatePlayersDisabledState('B');
    }, 0);

    // Update man of match mutual exclusivity state
    this.updateManOfMatchDisableState();
  }

  // Check if a set is available (has isResultAdded === true in API response)
  isSetAvailable(setNumber: number): boolean {
    if (this.sportType !== 'volleyball' || !this.editDetail?.volleyball_results) {
      return false;
    }

    const setMap: any = {
      1: 'result_a',
      2: 'result_b',
      3: 'result_c',
      4: 'result_d',
      5: 'result_e'
    };

    const resultKey = setMap[setNumber];
    if (!resultKey) return false;

    const resultData = this.editDetail.volleyball_results[resultKey];
    return resultData && resultData.isResultAdded === true;
  }

  // Switch to a specific set when clicking tab buttons
  switchToSet(setNumber: number) {
    if (this.sportType === 'volleyball' && this.isSetAvailable(setNumber)) {
      this.currentSet = setNumber;

      // If in view mode (isResultAdded) and not in edit mode, load data from editDetail.volleyball_results
      if (this.isResultAdded && !this.isEditResult && this.editDetail?.volleyball_results) {
        const setMap: any = {
          1: 'result_a',
          2: 'result_b',
          3: 'result_c',
          4: 'result_d',
          5: 'result_e'
        };

        const resultKey = setMap[setNumber];
        if (resultKey) {
          const resultData = this.editDetail.volleyball_results[resultKey];
          if (resultData && resultData.isResultAdded === true) {
            // Patch counts from the selected set
            const teamACount = resultData.teamId_a_count !== undefined && resultData.teamId_a_count !== null
              ? this.normalizeMainScoreValue(resultData.teamId_a_count)
              : '';
            const teamBCount = resultData.teamId_b_count !== undefined && resultData.teamId_b_count !== null
              ? this.normalizeMainScoreValue(resultData.teamId_b_count)
              : '';
            this.resultForm.get('teamId_a_count')?.patchValue(teamACount);
            this.resultForm.get('teamId_b_count')?.patchValue(teamBCount);
            this.enableDisableTeamsCounts(resultData.teamId_a_count || 0, resultData.teamId_b_count || 0);

            // Load goal maker counts for volleyball from current set data (same as football/handball/basketball)
            if (resultData.teamId_a_goalMaker_count && Array.isArray(resultData.teamId_a_goalMaker_count)) {
              this.loadGoalMakerCountsFromData(resultData.teamId_a_goalMaker_count, true);
            }
            if (resultData.teamId_b_goalMaker_count && Array.isArray(resultData.teamId_b_goalMaker_count)) {
              this.loadGoalMakerCountsFromData(resultData.teamId_b_goalMaker_count, false);
            }

            // Helper function to get player data by matching IDs with team players
            const getPlayerData = (playerField: string): any[] => {
              try {
                // Try to get player IDs from resultData (check both _Info and regular field)
                const playerIds = resultData[playerField] || resultData[playerField.replace('_Info', '')];
                if (!playerIds || !Array.isArray(playerIds) || playerIds.length === 0) {
                  return [];
                }

                // Determine which team's players to use based on field name
                const isTeamA = playerField.startsWith('teamId_a_');
                const teamPlayers = isTeamA ? this.team_A_Player : this.team_B_Player;

                if (!teamPlayers || !Array.isArray(teamPlayers) || teamPlayers.length === 0) {
                  // Team players not loaded yet, return empty array
                  return [];
                }

                // Match player IDs with full player objects from team players
                const matchedPlayers = playerIds.map((id: string) => {
                  if (!id) return null;
                  return teamPlayers.find((player: any) => player && player._id === id);
                }).filter((player: any) => player !== null && player !== undefined);

                return matchedPlayers;
              } catch (error) {
                console.error('Error in getPlayerData (switchToSet):', error);
                return [];
              }
            };

            // Helper function to update goalCount on player objects from goalMaker_count array
            const updatePlayerGoalCounts = (players: any[], goalMakerCountArray: any[]): any[] => {
              if (!players || !goalMakerCountArray || !Array.isArray(goalMakerCountArray)) {
                return players || [];
              }
              return players.map(player => {
                if (!player || !player._id) return player;
                const goalCountData = goalMakerCountArray.find((item: any) => item._id === player._id);
                if (goalCountData && goalCountData.goalCount !== undefined) {
                  return { ...player, goalCount: goalCountData.goalCount };
                }
                return { ...player, goalCount: 0 };
              });
            };

            // Get player data by matching IDs with team players
            const teamAGoalMaker = getPlayerData('teamId_a_goalMaker');
            const teamBGoalMaker = getPlayerData('teamId_b_goalMaker');
            const teamATopPlayer = getPlayerData('teamId_a_topPlayer');
            const teamBTopPlayer = getPlayerData('teamId_b_topPlayer');
            const teamAManOfMatch = getPlayerData('teamId_a_manOfMatch');
            const teamBManOfMatch = getPlayerData('teamId_b_manOfMatch');
            const teamAMostGoalMaker = getPlayerData('teamId_a_mostGoalMaker');
            const teamBMostGoalMaker = getPlayerData('teamId_b_mostGoalMaker');
            const teamABestSetter = getPlayerData('teamId_a_bestSetter');
            const teamBBestSetter = getPlayerData('teamId_b_bestSetter');

            // Update goalCount on goal maker player objects from volleyball_results
            const teamAGoalMakerWithCounts = updatePlayerGoalCounts(teamAGoalMaker, resultData.teamId_a_goalMaker_count);
            const teamBGoalMakerWithCounts = updatePlayerGoalCounts(teamBGoalMaker, resultData.teamId_b_goalMaker_count);

            // Patch player data from the selected set
            this.resultForm.get('teamId_a_goalMaker')?.patchValue(teamAGoalMakerWithCounts);
            this.resultForm.get('teamId_b_goalMaker')?.patchValue(teamBGoalMakerWithCounts);
            this.resultForm.get('teamId_a_topPlayer')?.patchValue(teamATopPlayer);
            this.resultForm.get('teamId_b_topPlayer')?.patchValue(teamBTopPlayer);
            this.resultForm.get('teamId_a_manOfMatch')?.patchValue(teamAManOfMatch);
            this.resultForm.get('teamId_b_manOfMatch')?.patchValue(teamBManOfMatch);
            this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue(teamAMostGoalMaker);
            this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue(teamBMostGoalMaker);
            this.resultForm.get('teamId_a_bestSetter')?.patchValue(teamABestSetter);
            this.resultForm.get('teamId_b_bestSetter')?.patchValue(teamBBestSetter);

            // Update timeline data for current set (for view mode display)
            this.currentSetTimelineData = {
              teamId_a_goalMaker_Info: teamAGoalMakerWithCounts,
              teamId_b_goalMaker_Info: teamBGoalMakerWithCounts,
              teamId_a_topPlayer_Info: teamATopPlayer,
              teamId_b_topPlayer_Info: teamBTopPlayer,
              teamId_a_manOfMatch_Info: teamAManOfMatch,
              teamId_b_manOfMatch_Info: teamBManOfMatch,
              teamId_a_mostGoalMaker_Info: teamAMostGoalMaker,
              teamId_b_mostGoalMaker_Info: teamBMostGoalMaker,
              teamId_a_bestSetter_Info: teamABestSetter,
              teamId_b_bestSetter_Info: teamBBestSetter
            };
          } else {
            this.resultForm.get('teamId_a_count')?.patchValue('')
            this.resultForm.get('teamId_b_count')?.patchValue('')
            this.enableDisableTeamsCounts(0, 0);
            // Clear goal counts when set data is not available
            this.teamAGoalMakerCounts.clear();
            this.teamBGoalMakerCounts.clear();
            const teamAFormArray = this.resultForm.get('teamId_a_goalMaker_count') as FormArray;
            const teamBFormArray = this.resultForm.get('teamId_b_goalMaker_count') as FormArray;
            while (teamAFormArray.length !== 0) {
              teamAFormArray.removeAt(0);
            }
            while (teamBFormArray.length !== 0) {
              teamBFormArray.removeAt(0);
            }
          }
        }
      } else {
        // In edit mode, use loadSetDataIntoForm
        this.loadSetDataIntoForm(setNumber);
      }
    }
  }

  // Load specific set data into form for editing
  loadSetDataIntoForm(setNumber: number) {
    const setIndex = setNumber - 1;
    const setData = this.volleyballSetsData[setIndex];

    if (setData) {
      // Patch form with this set's data
      const patchACount = setData.teamId_a_count !== undefined && setData.teamId_a_count !== null
        ? this.normalizeMainScoreValue(setData.teamId_a_count)
        : '';
      const patchBCount = setData.teamId_b_count !== undefined && setData.teamId_b_count !== null
        ? this.normalizeMainScoreValue(setData.teamId_b_count)
        : '';
      this.resultForm.get('teamId_a_count')?.patchValue(patchACount);
      this.resultForm.get('teamId_b_count')?.patchValue(patchBCount);

      // Helper function to update goalCount on player objects from goalMaker_count array
      const updatePlayerGoalCounts = (players: any[], goalMakerCountArray: any[]): any[] => {
        if (!players || !goalMakerCountArray || !Array.isArray(goalMakerCountArray)) {
          return players || [];
        }
        return players.map(player => {
          if (!player || !player._id) return player;
          const goalCountData = goalMakerCountArray.find((item: any) => item._id === player._id);
          if (goalCountData && goalCountData.goalCount !== undefined) {
            return { ...player, goalCount: goalCountData.goalCount };
          }
          return { ...player, goalCount: 0 };
        });
      };

      // Update goalCount on player objects before patching
      const teamAGoalMakerWithCounts = updatePlayerGoalCounts(setData.teamId_a_goalMaker || [], setData.teamId_a_goalMaker_count || []);
      const teamBGoalMakerWithCounts = updatePlayerGoalCounts(setData.teamId_b_goalMaker || [], setData.teamId_b_goalMaker_count || []);

      // Patch goal makers with updated goalCount values
      this.resultForm.get('teamId_a_goalMaker')?.patchValue(teamAGoalMakerWithCounts);
      this.resultForm.get('teamId_b_goalMaker')?.patchValue(teamBGoalMakerWithCounts);

      // Load goal counts from setData into Maps and FormArrays
      this.teamAGoalMakerCounts.clear();
      this.teamBGoalMakerCounts.clear();
      if (setData.teamId_a_goalMaker_count) {
        this.loadGoalMakerCountsFromData(setData.teamId_a_goalMaker_count, true);
      }
      if (setData.teamId_b_goalMaker_count) {
        this.loadGoalMakerCountsFromData(setData.teamId_b_goalMaker_count, false);
      }
      this.selectedPlayerWithoutCountA = null;
      this.resultForm.get('teamId_a_topPlayer')?.patchValue(setData.teamId_a_topPlayer || []);
      this.resultForm.get('teamId_b_topPlayer')?.patchValue(setData.teamId_b_topPlayer || []);
      // For volleyball: Load man of match - convert IDs to player objects if needed
      if (this.sportType === 'volleyball') {
        // Helper function to convert IDs to player objects
        const convertIdsToPlayers = (idsOrPlayers: any[], isTeamA: boolean): any[] => {
          if (!idsOrPlayers || !Array.isArray(idsOrPlayers) || idsOrPlayers.length === 0) {
            return [];
          }

          // Check if first item is a string (ID) or object (player)
          const isIdArray = typeof idsOrPlayers[0] === 'string';

          if (!isIdArray) {
            // Already player objects, return as is
            return idsOrPlayers;
          }

          // Convert IDs to player objects
          const teamPlayers = isTeamA ? this.team_A_Player : this.team_B_Player;
          if (!teamPlayers || !Array.isArray(teamPlayers) || teamPlayers.length === 0) {
            // Team players not loaded yet, return empty array
            return [];
          }

          return idsOrPlayers.map((id: string) => {
            if (!id) return null;
            return teamPlayers.find((player: any) => player && player._id === id);
          }).filter((player: any) => player !== null && player !== undefined);
        };

        // Always prioritize persistentManOfMatch if it exists (user has changed it in any set)
        // If persistentManOfMatch doesn't exist, initialize it from set data
        let finalTeamAManOfMatch: any[] = [];
        let finalTeamBManOfMatch: any[] = [];

        if (this.persistentManOfMatch.teamA && Array.isArray(this.persistentManOfMatch.teamA) && this.persistentManOfMatch.teamA.length > 0) {
          // Use persistentManOfMatch - convert IDs to player objects if needed
          finalTeamAManOfMatch = convertIdsToPlayers(this.persistentManOfMatch.teamA, true);
          finalTeamBManOfMatch = [];
        } else if (this.persistentManOfMatch.teamB && Array.isArray(this.persistentManOfMatch.teamB) && this.persistentManOfMatch.teamB.length > 0) {
          // Use persistentManOfMatch - convert IDs to player objects if needed
          finalTeamBManOfMatch = convertIdsToPlayers(this.persistentManOfMatch.teamB, false);
          finalTeamAManOfMatch = [];
        } else {
          // persistentManOfMatch doesn't exist, initialize from set data
          let teamAManOfMatch = setData.teamId_a_manOfMatch || [];
          let teamBManOfMatch = setData.teamId_b_manOfMatch || [];

          // Convert IDs to player objects if needed
          teamAManOfMatch = convertIdsToPlayers(teamAManOfMatch, true);
          teamBManOfMatch = convertIdsToPlayers(teamBManOfMatch, false);

          // Initialize persistentManOfMatch from set data
          if (teamAManOfMatch && teamAManOfMatch.length > 0) {
            this.persistentManOfMatch.teamA = teamAManOfMatch;
            this.persistentManOfMatch.teamB = null;
            finalTeamAManOfMatch = teamAManOfMatch;
            finalTeamBManOfMatch = [];
          } else if (teamBManOfMatch && teamBManOfMatch.length > 0) {
            this.persistentManOfMatch.teamB = teamBManOfMatch;
            this.persistentManOfMatch.teamA = null;
            finalTeamBManOfMatch = teamBManOfMatch;
            finalTeamAManOfMatch = [];
          }
        }

        // Update persistentManOfMatch with converted player objects (for consistency)
        if (finalTeamAManOfMatch && finalTeamAManOfMatch.length > 0) {
          this.persistentManOfMatch.teamA = finalTeamAManOfMatch;
          this.persistentManOfMatch.teamB = null;
        } else if (finalTeamBManOfMatch && finalTeamBManOfMatch.length > 0) {
          this.persistentManOfMatch.teamB = finalTeamBManOfMatch;
          this.persistentManOfMatch.teamA = null;
        }

        // Load the final man of match value into the form (always use persistentManOfMatch)
        this.resultForm.get('teamId_a_manOfMatch')?.patchValue(finalTeamAManOfMatch, { emitEvent: false });
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue(finalTeamBManOfMatch, { emitEvent: false });
      } else {
        this.resultForm.get('teamId_a_manOfMatch')?.patchValue(setData.teamId_a_manOfMatch || []);
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue(setData.teamId_b_manOfMatch || []);
      }

      this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue(setData.teamId_a_mostGoalMaker || []);
      this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue(setData.teamId_b_mostGoalMaker || []);
      this.resultForm.get('teamId_a_bestSetter')?.patchValue(setData.teamId_a_bestSetter || []);
      this.resultForm.get('teamId_b_bestSetter')?.patchValue(setData.teamId_b_bestSetter || []);

      // Enable/disable dropdowns based on counts
      this.enableDisableTeamsCounts(setData.teamId_a_count || 0, setData.teamId_b_count || 0);

      // Update man of match mutual exclusivity state after loading set data
      this.updateManOfMatchDisableState();

      // Re-enable Next button after set data is loaded (for edit mode)
      if (this.sportType === 'volleyball' && this.isEditResult) {
        this.isNextButtonDisabled = false;
      }
    } else {
      // Set doesn't exist yet, reset form
      this.resetFormForNextSet();
    }
  }

  // Update volleyballSetsData from API response (convert IDs to player objects)
  updateVolleyballSetsDataFromResponse(volleyballResults: any, setNumber: number) {
    if (!volleyballResults || this.sportType !== 'volleyball') return;

    const setMap: any = {
      1: 'result_a',
      2: 'result_b',
      3: 'result_c',
      4: 'result_d',
      5: 'result_e'
    };

    const resultKey = setMap[setNumber];
    if (!resultKey) return;

    const resultData = volleyballResults[resultKey];
    if (!resultData || !resultData.isResultAdded) return;

    const setIndex = setNumber - 1;

    // Helper function to convert IDs to player objects
    const getPlayerData = (playerField: string): any[] => {
      try {
        const playerIds = resultData[playerField];
        if (!playerIds || !Array.isArray(playerIds) || playerIds.length === 0) {
          return [];
        }

        // Check if it's already player objects (has _id property on objects)
        if (playerIds.length > 0 && typeof playerIds[0] === 'object' && playerIds[0]._id) {
          return playerIds; // Already player objects
        }

        // Convert IDs to player objects
        const isTeamA = playerField.startsWith('teamId_a_');
        const teamPlayers = isTeamA ? this.team_A_Player : this.team_B_Player;

        if (!teamPlayers || !Array.isArray(teamPlayers) || teamPlayers.length === 0) {
          return [];
        }

        return playerIds.map((id: string) => {
          if (!id) return null;
          return teamPlayers.find((player: any) => player && player._id === id);
        }).filter((player: any) => player !== null && player !== undefined);
      } catch (error) {
        console.error('Error in getPlayerData (updateVolleyballSetsDataFromResponse):', error);
        return [];
      }
    };

    // Update the set data with converted player objects
    if (!this.volleyballSetsData[setIndex]) {
      this.volleyballSetsData[setIndex] = {};
    }

    // Update man of match with player objects (not IDs)
    const teamAManOfMatch = getPlayerData('teamId_a_manOfMatch');
    const teamBManOfMatch = getPlayerData('teamId_b_manOfMatch');

    this.volleyballSetsData[setIndex].teamId_a_manOfMatch = teamAManOfMatch;
    this.volleyballSetsData[setIndex].teamId_b_manOfMatch = teamBManOfMatch;

    // Update persistentManOfMatch from API response (so it's available for next sets)
    if (teamAManOfMatch && teamAManOfMatch.length > 0) {
      this.persistentManOfMatch.teamA = teamAManOfMatch;
      this.persistentManOfMatch.teamB = null;
    } else if (teamBManOfMatch && teamBManOfMatch.length > 0) {
      this.persistentManOfMatch.teamB = teamBManOfMatch;
      this.persistentManOfMatch.teamA = null;
    }

    // Also update other fields if needed
    if (resultData.teamId_a_count !== undefined) {
      this.volleyballSetsData[setIndex].teamId_a_count = resultData.teamId_a_count;
    }
    if (resultData.teamId_b_count !== undefined) {
      this.volleyballSetsData[setIndex].teamId_b_count = resultData.teamId_b_count;
    }
  }

  formatDate(timestamp: number): any {
    const date = new Date(timestamp);
    return this.datePipe.transform(date, 'EEEE, MMM dd, yyyy | h:mm a');
  }

  // Top arrows: enable/disable logic
  isPrevDisabled(): boolean {
    if (this.sportType !== 'volleyball') return true;
    // In add mode
    if (!this.isResultAdded && !this.isEditResult) {
      return this.currentSet <= 1;
    }
    // In view mode
    if (this.isResultAdded && !this.isEditResult) {
      for (let i = this.currentSet - 1; i >= 1; i--) {
        if (this.isSetAvailable(i)) return false;
      }
      return true;
    }
    // In edit mode - restrict navigation to avoid unintended edits
    return this.currentSet <= 1;
  }

  isNextDisabled(): boolean {
    if (this.sportType !== 'volleyball') return true;
    // In add mode - always allow Next; validation is inside nextSet()
    if (!this.isResultAdded && !this.isEditResult) {
      return false;
    }
    // In view mode, allow if there is a next available set
    if (this.isResultAdded && !this.isEditResult) {
      for (let i = this.currentSet + 1; i <= this.totalSets; i++) {
        if (this.isSetAvailable(i)) return false;
      }
      return true;
    }
    // In edit mode - allow moving to later sets if any exist in local data
    return this.currentSet >= this.totalSets;
  }

  // Top arrows: handlers
  onPrevSetTop(): void {
    if (this.sportType !== 'volleyball') return;
    // Add mode: move back and load previous set data if present
    if (!this.isResultAdded && !this.isEditResult) {
      if (this.currentSet > 1) {
        this.currentSet -= 1;
        this.loadSetDataIntoForm(this.currentSet);
      }
      return;
    }
    // View mode: go to previous available set
    if (this.isResultAdded && !this.isEditResult) {
      for (let i = this.currentSet - 1; i >= 1; i--) {
        if (this.isSetAvailable(i)) {
          this.switchToSet(i);
          break;
        }
      }
      return;
    }
    // Edit mode: allow navigating locally without saving
    if (this.isEditResult && this.currentSet > 1) {
      this.currentSet -= 1;
      this.loadSetDataIntoForm(this.currentSet);
    }
  }

  onNextSetTop(): void {
    if (this.sportType !== 'volleyball') return;
    // Add mode: same as existing Next button (performs validation and save)
    if (!this.isResultAdded && !this.isEditResult) {
      this.nextSet();
      return;
    }
    // View mode: go to next available set
    if (this.isResultAdded && !this.isEditResult) {
      for (let i = this.currentSet + 1; i <= this.totalSets; i++) {
        if (this.isSetAvailable(i)) {
          this.switchToSet(i);
          break;
        }
      }
      return;
    }
    // Edit mode: navigate locally without saving
    if (this.isEditResult && this.currentSet < this.totalSets) {
      this.currentSet += 1;
      this.loadSetDataIntoForm(this.currentSet);
    }
  }

  // Theme color used in Add Result form (currently aligned with volleyball UI teal)
  get sportThemeColor(): string {
    // If future sports need distinct colors, extend this mapping
    if (this.sportType === 'volleyball') {
      return '#17a2b8';
    }
    return '#17a2b8';
  }

  closeModal() {
    this.api.hideModal();
    // Restore disabledField for add mode when closing modal
    if (!this.isEditResult) {
      this.updateDropdownDisabledField();
    }
    setTimeout(() => {
      jQuery('.fade').remove();
      jQuery('body').removeClass('modal-open').removeAttr('style');
    }, 100);
  }

  // Check lead value and show summary popup
  checkLeadAndShowSummary(maxAttempts: number = 10, attempt: number = 0) {
    if (attempt >= maxAttempts) {
      // Max attempts reached, show summary anyway
      this.showSummaryPopup();
      return;
    }
    // Poll the API to check if lead is set
    let obj = {};
    obj['matchId'] = this.resultDetail._id;
    this.api.getData(this.api.apiUrl.getTeamMatchById, obj).subscribe((res: any) => {
      const matchData = res.data.find((obj: any) => obj._id == this.resultDetail?._id);

      if (matchData && matchData.lead) {
        // Lead is now set, show summary popup
        this.showSummaryPopup();
      } else {
        // Lead is still null, wait and try again
        setTimeout(() => {
          this.checkLeadAndShowSummary(maxAttempts, attempt + 1);
        }, 1000); // Wait 1 second before next attempt
      }
    }, (error: any) => {
      // On error, show summary anyway
      this.showSummaryPopup();
    });
  }

  // Show summary popup with all sets data
  showSummaryPopup() {
    // Prepare summary data
    // Build sets list; if none recorded (e.g., volleyball 0-0 WithdrawBoth), fallback to current form values
    const builtSets = this.volleyballSetsData
      .filter(set => typeof set.teamId_a_count !== 'undefined')
      .map((setData, index) => ({
        setNumber: index + 1,
        setLetter: String.fromCharCode(96 + index + 1), // a, b, c, d, e
        teamA_count: setData.teamId_a_count || 0,
        teamB_count: setData.teamId_b_count || 0
      }));
    if (builtSets.length === 0 && this.sportType === 'volleyball') {
      const fa = +this.resultForm.get('teamId_a_count')?.value || 0;
      const fb = +this.resultForm.get('teamId_b_count')?.value || 0;
      builtSets.push({
        setNumber: 1,
        setLetter: 'a',
        teamA_count: fa,
        teamB_count: fb
      });
    }

    this.summaryData = {
      teamA: {
        name: this.resultDetail?.teamId_a_Info?.name,
        schoolInfo: this.resultDetail?.school_a_Info || {}
      },
      teamB: {
        name: this.resultDetail?.teamId_b_Info?.name,
        schoolInfo: this.resultDetail?.school_b_Info || {}
      },
      teamAWins: this.teamAWins,
      teamBWins: this.teamBWins,
      // Include zero_case_match so the summary can display match status (WithdrawBoth/Withdraw/RegularWin/Draw/Loss)
      zero_case_match: (() => {
        // Prefer the most recent one we sent/received
        let zc = this.lastZeroCaseMatch || this.editDetail?.zero_case_match || null;
        // As a fallback for volleyball: infer WithdrawBoth if first set is 0-0
        if (!zc && this.sportType === 'volleyball' && this.volleyballSetsData?.length > 0) {
          const first = this.volleyballSetsData[0];
          const a = +first?.teamId_a_count || 0;
          const b = +first?.teamId_b_count || 0;
          if (a === 0 && b === 0) {
            zc = 'WithdrawBoth';
          }
        }
        return zc;
      })(),
      sets: builtSets
    };

    // Close current modal first
    this.api.hideModal();
    setTimeout(() => {
      jQuery('.fade').remove();
      jQuery('body').removeClass('modal-open').removeAttr('style');

      // Show summary popup using template
      if (this.summaryTemplate) {
        this.api.showModal(this.summaryTemplate, 'lg dialog-centered');
      }
    }, 500);
  }
  // Called when summary popup closes; refresh parent lists immediately
  onSummaryClosed(): void {
    // Notify parent to re-fetch data so page shows updated results without manual refresh
    if (!this.hasEmittedRefreshAfterSubmit) {
      this.submitEvent.emit("submit");
    }
    // Reset for next use
    this.hasEmittedRefreshAfterSubmit = false;
  }

  // For volleyball: Submit a single set's data via API
  submitVolleyballSet(setNumber: number, setData: any, isFinalSet: boolean = false, onSuccessCallback?: (response?: any) => void, silentToast: boolean = false) {
    this.isBtnDisabled = true;
    this.api.loaderOn(true);

    // Enforce reason selection for volleyball set 1 when score is 25-0/0-25
    if (this.isReasonRequiredForVolleyballSet(setNumber, setData) && !this.hasReasonSelected()) {
      this.api.loaderOn(false);
      this.isBtnDisabled = false;
      this.showReasonRequiredError();
      return;
    }

    let obj: any = {}
    obj['sportType'] = this.sportType;
    // Convert set number to letter: 1 -> 'a', 2 -> 'b', 3 -> 'c', 4 -> 'd', 5 -> 'e'
    obj['resultType'] = String.fromCharCode(96 + setNumber); // 'a', 'b', 'c', 'd', or 'e'
    obj['isEdit'] = this.isEditResult == true ? true : false;
    obj.isResultAdded = isFinalSet ? true : false; // Only mark as complete on final set
    obj.leagueId = this.resultDetail?.leagueId
    this.resultDetail?.subLeagueType != 'GROUPING_STAGE' ? obj.roundId = this.resultDetail?.roundId : ''
    obj.leagueType = this.resultDetail?.leagueType
    obj.subLeagueType = this.resultDetail?.subLeagueType

    // For all sets (1, 2, or 3), send only current set's input value
    obj.teamId_a_count = setData.teamId_a_count || 0;
    obj.teamId_b_count = setData.teamId_b_count || 0;
    obj.lead = +obj.teamId_a_count > +obj.teamId_b_count ? this.resultDetail?.teamId_a : this.resultDetail?.teamId_b;
    obj.teamId_a_goalMaker = setData.teamId_a_goalMaker ? setData.teamId_a_goalMaker.map((p: any) => p._id || p) : [];
    // Add goal maker counts for team A in volleyball set (from setData)
    obj.teamId_a_goalMaker_count = setData.teamId_a_goalMaker_count || [];
    obj.teamId_b_goalMaker = setData.teamId_b_goalMaker ? setData.teamId_b_goalMaker.map((p: any) => p._id || p) : [];
    // Add goal maker counts for team B in volleyball set (from setData)
    obj.teamId_b_goalMaker_count = setData.teamId_b_goalMaker_count || [];
    obj.teamId_a_topPlayer = setData.teamId_a_topPlayer ? setData.teamId_a_topPlayer.map((p: any) => p._id || p) : [];
    obj.teamId_b_topPlayer = setData.teamId_b_topPlayer ? setData.teamId_b_topPlayer.map((p: any) => p._id || p) : [];
    obj.teamId_a_manOfMatch = setData.teamId_a_manOfMatch ? setData.teamId_a_manOfMatch.map((p: any) => p._id || p) : [];
    obj.teamId_b_manOfMatch = setData.teamId_b_manOfMatch ? setData.teamId_b_manOfMatch.map((p: any) => p._id || p) : [];
    obj.teamId_a_mostGoalMaker = setData.teamId_a_mostGoalMaker ? setData.teamId_a_mostGoalMaker.map((p: any) => p._id || p) : [];
    obj.teamId_b_mostGoalMaker = setData.teamId_b_mostGoalMaker ? setData.teamId_b_mostGoalMaker.map((p: any) => p._id || p) : [];
    obj.teamId_a_bestSetter = setData.teamId_a_bestSetter ? setData.teamId_a_bestSetter.map((p: any) => p._id || p) : [];
    obj.teamId_b_bestSetter = setData.teamId_b_bestSetter ? setData.teamId_b_bestSetter.map((p: any) => p._id || p) : [];

    obj.teamId_a = this.resultDetail?.teamId_a
    obj.teamId_b = this.resultDetail?.teamId_b
    obj.addReport = false;

    // Add zero_case_match if score is 20-0 and sport type is basketball
    if (this.sportType === 'basketball' && this.isScoreTwentyZero()) {
      const selectedReason = this.resultForm.get('selectReason')?.value;
      if (selectedReason && selectedReason.length > 0) {
        obj.zero_case_match = selectedReason[0]?.en || selectedReason[0];
      }
    }

    // Volleyball set 1 with 0-0: Withdrawal - Both Teams (end match immediately)
    if (this.sportType === 'volleyball' && setNumber === 1 && (+setData.teamId_a_count || 0) === 0 && (+setData.teamId_b_count || 0) === 0) {
      obj.zero_case_match = 'WithdrawBoth';
      obj.isResultAdded = true; // end match
      obj.lead = null; // no winner
      // Ensure no player stats are recorded
      obj.teamId_a_goalMaker = [];
      obj.teamId_b_goalMaker = [];
      obj.teamId_a_goalMaker_count = [];
      obj.teamId_b_goalMaker_count = [];
      obj.teamId_a_topPlayer = [];
      obj.teamId_b_topPlayer = [];
      obj.teamId_a_manOfMatch = [];
      obj.teamId_b_manOfMatch = [];
      obj.teamId_a_mostGoalMaker = [];
      obj.teamId_b_mostGoalMaker = [];
      obj.teamId_a_bestSetter = [];
      obj.teamId_b_bestSetter = [];
    }

    // Volleyball: propagate set-1 reason to all subsequent sets via zero_case_match.
    if (this.sportType === 'volleyball') {
      const selectedReason = this.resultForm.get('selectReason')?.value;
      const firstReason = Array.isArray(selectedReason) && selectedReason.length > 0 ? selectedReason[0] : null;
      const label = (firstReason?.en || firstReason?.ar || firstReason || '').toString();
      // For volleyball reasons: _id 1 -> Regular Win, _id 2 -> Withdraw
      const isWithdrawalSelected = !!firstReason && (firstReason._id === 2 || /withdraw/i.test(label) || /انسحاب/.test(label));
      const isRegularWinSelected = !!firstReason && (firstReason._id === 1 || /regular\s*win/i.test(label) || /فوز\s*عادي/.test(label));
      const isZeroZeroScore = ((+setData.teamId_a_count || 0) === 0) && ((+setData.teamId_b_count || 0) === 0);
      const isTwentyFiveZeroScore = (((+setData.teamId_a_count || 0) === 25) && ((+setData.teamId_b_count || 0) === 0)) ||
        (((+setData.teamId_a_count || 0) === 0) && ((+setData.teamId_b_count || 0) === 25));
      // Persist rule trigger if set 1 was 25-0/0-25 with Regular Win
      if (setNumber === 1 && isTwentyFiveZeroScore && isRegularWinSelected) {
        this.volleyballSkipReasonAfterSet1RegularWin = true;
      }
      // Set 1 decides the reason source; same value is sent for all remaining sets.
      const allowReasonForThisSet = (setNumber === 1) && isTwentyFiveZeroScore;
      if (allowReasonForThisSet) {
        if (isWithdrawalSelected && !isZeroZeroScore) {
          obj.zero_case_match = 'Withdraw';
        } else if (isRegularWinSelected) {
          obj.zero_case_match = 'RegularWin';
        } else {
          // If reason is not selected in set-1 reason case, clear stale value.
          obj.zero_case_match = null;
          this.lastZeroCaseMatch = null;
        }
      } else if (setNumber > 1 && this.lastZeroCaseMatch) {
        // Keep set-1 selected reason in every subsequent set payload.
        obj.zero_case_match = this.lastZeroCaseMatch;
      } else {
        // If no allowed reason context or nothing selected, ensure zero_case_match is not sent
        if (typeof obj.zero_case_match === 'undefined') {
          obj.zero_case_match = null;
        }
      }
    }

    // Remember what we are about to send so the summary popup can reflect it immediately
    this.lastZeroCaseMatch = (typeof obj.zero_case_match !== 'undefined') ? (obj.zero_case_match as any) : null;

    // Call API: volleyball FINAL_KNOCKOUT/KNOCKOUT use addMatchResultKnockoutOperation; otherwise addMatchResult
    const apiUrl = this.resultDetail.subLeagueType == 'FINAL_KNOCKOUT' || this.resultDetail.subLeagueType == 'FINAL_KNOCKOUT'
      ? this.api.apiUrl.addMatchResultKnockoutOperation + '/' + this.resultDetail._id
      : this.api.apiUrl.addMatchResult + '/' + this.resultDetail?._id;

    // console.log("submitVolleyballSet obj>>>", obj)
    // return;

    return this.api.putData(apiUrl, obj).subscribe((res: any) => {
      this.api.loaderOn(false);
      this.isBtnDisabled = false;
      this.disableNo = true;

      // Update from API response if backend returns zero_case_match
      if (res?.data && typeof res.data.zero_case_match !== 'undefined') {
        this.lastZeroCaseMatch = res.data.zero_case_match;
      }
      if (this.sportType === 'volleyball' && this.editDetail && typeof obj.zero_case_match !== 'undefined') {
        this.editDetail.zero_case_match = obj.zero_case_match;
      }

      // Show success message (suppress for chained auto-submits)
      if (!silentToast) {
        this.api.toastr.clear();
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
      }

      // Handle edit mode
      if (this.isEditResult) {
        // Update volleyballSetsData from API response if available
        if (res?.data?.volleyball_results) {
          this.updateVolleyballSetsDataFromResponse(res.data.volleyball_results, setNumber);
        }

        if (isFinalSet) {
          // Final set in edit mode - close modal and emit submit event
          this.api.hideModal();
          setTimeout(() => {
            jQuery('.fade').remove();
            jQuery('body').removeClass('modal-open').removeAttr('style');
            this.submitEvent.emit("submit");
          }, 100);
        } else {
          // Not final set in edit mode - keep popup open and call callback to move to next set
          if (onSuccessCallback) {
            onSuccessCallback(res);
          }
        }
      } else {
        // Add mode
        if (isFinalSet) {
          // Immediately notify parent so item moves to Completed list
          this.submitEvent.emit("submit");
          this.hasEmittedRefreshAfterSubmit = true;
          // Then show summary popup
          this.showSummaryPopup();
        } else {
          // Call success callback if provided, pass response (for later steps)
          if (onSuccessCallback) {
            onSuccessCallback(res);
          }
        }
      }
    }, (error: any) => {
      this.api.loaderOn(false);
      this.isBtnDisabled = false;
      // On error, re-enable Yes so user can retry
      this.disableYes = false;
      this.disableNo = false;
      // this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Error submitting set data' : 'خطأ في إرسال بيانات المجموعة');
      // Don't call callback on error - stay on current set
    });
  }

  // For volleyball: Move to next set and save current set data
  nextSet() {
    if (this.sportType === 'volleyball' && this.currentSet <= this.totalSets) {
      // Disable Next button immediately when clicked
      this.isNextButtonDisabled = true;

      if (this.api.isFormValid(this.resultForm)) {
        // Require reason in volleyball set 1 when score is 25-0/0-25
        if (this.currentSet === 1 && this.isScoreTwentyFiveZero() && !this.hasReasonSelected()) {
          this.showReasonRequiredError();
          // Re-enable Next button since validation failed
          this.isNextButtonDisabled = false;
          return;
        }
        const teamA_count = this.resultForm.get('teamId_a_count')?.value;
        const teamB_count = this.resultForm.get('teamId_b_count')?.value;

        // Special case: Set 1 at 25-0 / 0-25 with Withdrawal selected -> auto-fill sets 2 & 3 and finalize
        if (this.sportType === 'volleyball' && this.currentSet === 1 && this.isScoreTwentyFiveZero() && this.isWithdrawalSelected()) {
          const aWinsSet = (+teamA_count || 0) > (+teamB_count || 0);
          const makeSet = (aWins: boolean) => ({
            teamId_a_count: aWins ? 25 : 0,
            teamId_b_count: aWins ? 0 : 25,
            teamId_a_goalMaker: [],
            teamId_b_goalMaker: [],
            teamId_a_goalMaker_count: [],
            teamId_b_goalMaker_count: [],
            teamId_a_topPlayer: [],
            teamId_b_topPlayer: [],
            teamId_a_manOfMatch: [],
            teamId_b_manOfMatch: [],
            teamId_a_mostGoalMaker: [],
            teamId_b_mostGoalMaker: [],
            teamId_a_bestSetter: [],
            teamId_b_bestSetter: [],
            isResultAdded: true
          });

          // Save locally
          this.volleyballSetsData[0] = makeSet(aWinsSet);
          this.volleyballSetsData[1] = makeSet(aWinsSet);
          this.volleyballSetsData[2] = makeSet(aWinsSet);
          this.teamAWins = aWinsSet ? 3 : 0;
          this.teamBWins = aWinsSet ? 0 : 3;

          // Submit only once (final) for Set 1 Withdraw flow.
          const set1 = this.volleyballSetsData[0];
          this.submitVolleyballSet(1, set1, true);
          return;
        }

        // If set 1 is 25-0/0-25 with Regular Win selected, suppress reasons for later sets
        if (this.sportType === 'volleyball' && this.currentSet === 1 && this.isScoreTwentyFiveZero()) {
          const selectedReason = this.resultForm.get('selectReason')?.value;
          const firstReason = Array.isArray(selectedReason) && selectedReason.length > 0 ? selectedReason[0] : null;
          const label = (firstReason?.en || firstReason?.ar || firstReason || '').toString();
          const isRegularWinSelected = !!firstReason && (firstReason._id === 1 || /regular\s*win/i.test(label) || /فوز\s*عادي/.test(label));
          this.volleyballSkipReasonAfterSet1RegularWin = !!isRegularWinSelected;
        }

        // Special case: Set 1 at 0-0 → Withdrawal - Both Teams → end match immediately
        if (this.isVolleyballBothTeamsWithdrawCase()) {
          // Prepare minimal set data and finalize
          this.pendingSetData = {
            teamId_a_count: 0,
            teamId_b_count: 0,
            teamId_a_goalMaker: [],
            teamId_b_goalMaker: [],
            teamId_a_goalMaker_count: {},
            teamId_b_goalMaker_count: {},
            teamId_a_topPlayer: [],
            teamId_b_topPlayer: [],
            teamId_a_manOfMatch: [],
            teamId_b_manOfMatch: [],
            teamId_a_mostGoalMaker: [],
            teamId_b_mostGoalMaker: [],
            teamId_a_bestSetter: [],
            teamId_b_bestSetter: []
          };
          // Submit as final with WithdrawBoth
          this.submitVolleyballSet(1, this.pendingSetData, true);
          return;
        }

        // Check for tie in current set (including 0-0 for sets > 1)
        if (teamA_count == teamB_count && teamA_count != '' && teamB_count != '') {
          this.api.toastr.error(this.api.currentLanguage == 'en' ? "Can't allow to add same results for the two teams in a set" : "لا يسمح بإدخال نتيجة متعادلة للفريقين في المجموعة");
          // Re-enable Next button since validation failed
          this.isNextButtonDisabled = false;
          return;
        }

        // Prepare current set data
        // Convert goal maker counts to required format
        const teamAGoalMakerCountsArray: any[] = [];
        this.teamAGoalMakerCounts.forEach((count, playerId) => {
          teamAGoalMakerCountsArray.push({ _id: playerId, goalCount: count });
        });
        const teamBGoalMakerCountsArray: any[] = [];
        this.teamBGoalMakerCounts.forEach((count, playerId) => {
          teamBGoalMakerCountsArray.push({ _id: playerId, goalCount: count });
        });
        this.pendingSetData = {
          teamId_a_count: teamA_count,
          teamId_b_count: teamB_count,
          teamId_a_goalMaker: this.resultForm.get('teamId_a_goalMaker')?.value || [],
          teamId_b_goalMaker: this.resultForm.get('teamId_b_goalMaker')?.value || [],
          teamId_a_goalMaker_count: teamAGoalMakerCountsArray,
          teamId_b_goalMaker_count: teamBGoalMakerCountsArray,
          teamId_a_topPlayer: this.resultForm.get('teamId_a_topPlayer')?.value || [],
          teamId_b_topPlayer: this.resultForm.get('teamId_b_topPlayer')?.value || [],
          teamId_a_manOfMatch: this.resultForm.get('teamId_a_manOfMatch')?.value || [],
          teamId_b_manOfMatch: this.resultForm.get('teamId_b_manOfMatch')?.value || [],
          teamId_a_mostGoalMaker: this.resultForm.get('teamId_a_mostGoalMaker')?.value || [],
          teamId_b_mostGoalMaker: this.resultForm.get('teamId_b_mostGoalMaker')?.value || [],
          teamId_a_bestSetter: this.resultForm.get('teamId_a_bestSetter')?.value || [],
          teamId_b_bestSetter: this.resultForm.get('teamId_b_bestSetter')?.value || []
        };

        // In edit mode, save and move to next set
        if (this.isEditResult) {
          this.saveCurrentSetAndMoveNext();
        } else {
          // For new result mode
          // Calculate which team won this set
          const teamAWin = +teamA_count > +teamB_count;
          const tempTeamAWins = teamAWin ? this.teamAWins + 1 : this.teamAWins;
          const tempTeamBWins = teamAWin ? this.teamBWins : this.teamBWins + 1;

          // Check if any team will have 3 wins after this set
          if (tempTeamAWins >= 3 || tempTeamBWins >= 3) {
            // A team will have 3 wins, show confirmation popup
            if (this.confirmation) {
              this.confirmed(this.confirmation);
            }
          } else {
            // No team has 3 wins yet, submit directly
            this.submitVolleyballSetDirectly();
          }
        }
      } else {
        // Form validation failed, re-enable Next button
        this.isNextButtonDisabled = false;
        this.api.toastr.error(
          this.translate.instant('REGISTER.ENTER_REQ_FIELDS')
        );
      }
    }
  }

  // Save current set and move to next set in edit mode
  saveCurrentSetAndMoveNext() {
    if (!this.pendingSetData) return;

    // Save current set data locally
    this.volleyballSetsData[this.currentSet - 1] = this.pendingSetData;

    // Submit current set via API
    this.submitVolleyballSet(this.currentSet, this.pendingSetData, false, (response: any) => {
      // Check lead value from API response or fetch it
      this.checkLeadAndNavigate(response);
    });

    this.pendingSetData = null;
  }

  // Check lead value and navigate accordingly in edit mode
  // Always check the response from PUT API, don't call getTeamMatchById
  checkLeadAndNavigate(apiResponse?: any) {
    // Volleyball edit requirement: do not keep action buttons disabled while waiting for lead.
    this.isNextButtonDisabled = false;
    this.disableYes = false;

    // Check lead value from PUT API response
    const lead = apiResponse?.data?.lead;

    // Check if lead has a value (not null, not undefined, and not empty string)
    if (lead !== null && lead !== undefined && lead !== '') {
      // Lead has a value in edit mode - recalculate wins and show summary popup
      // Recalculate wins from volleyballSetsData
      this.teamAWins = 0;
      this.teamBWins = 0;
      for (let i = 0; i < this.volleyballSetsData.length; i++) {
        const setData = this.volleyballSetsData[i];
        if (setData && setData.teamId_a_count !== undefined) {
          const teamA_count = +setData.teamId_a_count || 0;
          const teamB_count = +setData.teamId_b_count || 0;
          if (teamA_count > teamB_count) {
            this.teamAWins++;
          } else if (teamB_count > teamA_count) {
            this.teamBWins++;
          }
        }
      }

      // Show summary popup (winner popup) like in add mode
      this.submitEvent.emit("submit");
      setTimeout(() => {
        this.showSummaryPopup();
      }, 1000);
      return;
    }

    // Lead is null or empty - navigate to next set
    // If we're on set 3 and lead is still null, open set 4 and set 5
    if (this.currentSet === 3 && this.totalSets === 3) {
      // Increase totalSets to 5 to allow set 4 and set 5
      this.totalSets = 5;
      // Ensure volleyballSetsData array has enough slots for sets 4 and 5
      while (this.volleyballSetsData.length < 5) {
        this.volleyballSetsData.push({});
      }
    }

    // Find next available set (one that has isResultAdded === true)
    let nextSet: number | null = null;
    for (let i = this.currentSet; i < this.totalSets; i++) {
      if (this.isSetAvailable(i + 1)) {
        nextSet = i + 1;
        break;
      }
    }

    // If next available set found, move to it
    if (nextSet !== null) {
      this.currentSet = nextSet;
      // Load the set data
      this.loadSetDataIntoForm(this.currentSet);
    } else {
      // No more sets available, move to next set number (set 4 or set 5 if totalSets was increased)
      if (this.currentSet < this.totalSets) {
        this.currentSet++;
        // Reset form for next set
        this.resetFormForNextSet();
      }
    }
  }

  // Submit volleyball set directly (when no team has 3 wins)
  submitVolleyballSetDirectly() {
    if (!this.pendingSetData) return;

    // Save current set data locally
    this.volleyballSetsData[this.currentSet - 1] = this.pendingSetData;

    // Calculate which team won this set
    const teamAWin = +this.pendingSetData.teamId_a_count > +this.pendingSetData.teamId_b_count;
    if (teamAWin) {
      this.teamAWins++;
    } else {
      this.teamBWins++;
    }

    // Submit current set via API
    this.submitVolleyballSet(this.currentSet, this.pendingSetData, false, (response: any) => {
      // In edit mode, don't create new sets - only edit existing ones
      if (this.isEditResult) {
        // In edit mode, just move to next existing set if available
        if (this.currentSet < this.totalSets) {
          this.currentSet++;
          // Load next set data if it exists
          this.loadSetDataIntoForm(this.currentSet);
          // Re-enable Next button after set is loaded (loadSetDataIntoForm will handle it)
        } else {
          // Last set, re-enable button
          this.isNextButtonDisabled = false;
        }
      } else {
        // Only in new result mode, check for adding more sets after completing all 3 sets
        // If we just completed set 3 and no team has 3 wins, add 4th set
        if (this.currentSet === 3 && this.teamAWins < 3 && this.teamBWins < 3 && this.totalSets < 5) {
          this.totalSets++;
          this.volleyballSetsData.push({}); // Add storage for new set
        }
        // If we just completed set 4 and no team has 3 wins, add 5th set
        else if (this.currentSet === 4 && this.teamAWins < 3 && this.teamBWins < 3 && this.totalSets < 5) {
          this.totalSets++;
          this.volleyballSetsData.push({}); // Add storage for new set
        }

        // Move to next set if we haven't reached the last set
        if (this.currentSet < this.totalSets) {
          this.currentSet++;
          // Reset form fields for next set
          this.resetFormForNextSet();
          // Re-enable Next button after new set is loaded
          this.isNextButtonDisabled = false;
        } else {
          // Last set completed, re-enable button
          this.isNextButtonDisabled = false;
        }
      }
    });

    this.pendingSetData = null;
  }

  // Reset form fields for next set
  resetFormForNextSet() {
    // If in edit mode and current set has data, load it; otherwise reset
    if (this.isEditResult && this.sportType === 'volleyball' && this.currentSet <= this.totalSets) {
      const setIndex = this.currentSet - 1;
      const setData = this.volleyballSetsData[setIndex];

      if (setData && setData.teamId_a_count !== undefined) {
        // Load existing set data
        this.loadSetDataIntoForm(this.currentSet);
        // Load goal counts from setData if available
        if (setData.teamId_a_goalMaker_count) {
          this.loadGoalMakerCountsFromData(setData.teamId_a_goalMaker_count, true);
        }
        if (setData.teamId_b_goalMaker_count) {
          this.loadGoalMakerCountsFromData(setData.teamId_b_goalMaker_count, false);
        }
        // Re-enable Next button after set data is loaded (for edit mode)
        this.isNextButtonDisabled = false;
        return;
      }
    }

    // Otherwise, reset form for new set
    // Reset goal counts for new set
    this.teamAGoalMakerCounts.clear();
    this.teamBGoalMakerCounts.clear();
    this.selectedPlayerWithoutCountA = null;
    this.selectedPlayerWithoutCountB = null;
    this.resultForm.get('teamId_a_count')?.patchValue('');
    this.resultForm.get('teamId_b_count')?.patchValue('');
    // Clear selectReason when moving to later sets in volleyball after set1 Regular Win
    if (this.sportType === 'volleyball' && this.volleyballSkipReasonAfterSet1RegularWin) {
      this.resultForm.get('selectReason')?.patchValue([], { emitEvent: false });
    } else {
      // Otherwise clear by default to avoid leaking previous set's reason
      this.resultForm.get('selectReason')?.patchValue([], { emitEvent: false });
    }
    this.resultForm.get('teamId_a_goalMaker')?.patchValue([]);
    this.resultForm.get('teamId_b_goalMaker')?.patchValue([]);
    this.resultForm.get('teamId_a_topPlayer')?.patchValue([]);
    this.resultForm.get('teamId_b_topPlayer')?.patchValue([]);

    // For volleyball: preserve man of match from previous set if exists
    if (this.sportType === 'volleyball') {
      if (this.persistentManOfMatch.teamA) {
        this.resultForm.get('teamId_a_manOfMatch')?.patchValue(this.persistentManOfMatch.teamA, { emitEvent: false });
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue([], { emitEvent: false });
      } else if (this.persistentManOfMatch.teamB) {
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue(this.persistentManOfMatch.teamB, { emitEvent: false });
        this.resultForm.get('teamId_a_manOfMatch')?.patchValue([], { emitEvent: false });
      } else {
        this.resultForm.get('teamId_a_manOfMatch')?.patchValue([]);
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue([]);
      }
    } else {
      this.resultForm.get('teamId_a_manOfMatch')?.patchValue([]);
      this.resultForm.get('teamId_b_manOfMatch')?.patchValue([]);
    }

    this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue([]);
    this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue([]);
    this.resultForm.get('teamId_a_bestSetter')?.patchValue([]);
    this.resultForm.get('teamId_b_bestSetter')?.patchValue([]);

    // Reset form validation state
    this.resultForm.get('teamId_a_count')?.markAsUntouched();
    this.resultForm.get('teamId_b_count')?.markAsUntouched();

    // Reset dropdown disabled states
    this.isDropdownDisabled1 = false;
    this.isDropdownDisabled2 = false;
    this.resultForm.get('teamId_a_goalMaker')?.enable();
    this.resultForm.get('teamId_b_goalMaker')?.enable();
    // Disable most goal maker for basketball only
    if (this.sportType !== 'basketball') {
      this.resultForm.get('teamId_a_mostGoalMaker')?.enable();
      this.resultForm.get('teamId_b_mostGoalMaker')?.enable();
    } else {
      this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
      this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
    }

    // Update man of match disable state after preserving values
    if (this.sportType === 'volleyball') {
      this.updateManOfMatchDisableState();
    }

    // Re-enable Next button after form is reset for new set (for add mode)
    if (this.sportType === 'volleyball' && !this.isEditResult) {
      this.isNextButtonDisabled = false;
    }
  }

  // Check if man of match mutual exclusivity should be applied
  shouldApplyManOfMatchMutualExclusivity(): boolean {
    const isViewMode = this.isResultAdded && !this.isEditResult;

    // Don't apply in view mode
    if (isViewMode) {
      return false;
    }

    // Apply mutual exclusivity for all users in add and edit modes
    return true;
  }

  // Check if sport type requires man of match mutual exclusivity
  isSportTypeForManOfMatchExclusivity(): boolean {
    return this.sportType === 'football' ||
      this.sportType === 'handball' ||
      this.sportType === 'basketball' ||
      this.sportType === 'volleyball';
  }

  // Setup man of match mutual exclusivity
  setupManOfMatchMutualExclusivity() {
    if (!this.shouldApplyManOfMatchMutualExclusivity() || !this.isSportTypeForManOfMatchExclusivity()) {
      return;
    }

    // Subscribe to team A man of match changes
    this.resultForm.get('teamId_a_manOfMatch')?.valueChanges.subscribe((value: any) => {
      // For volleyball: track persistent man of match value across sets
      if (this.sportType === 'volleyball') {
        if (value && Array.isArray(value) && value.length > 0) {
          this.persistentManOfMatch.teamA = value;
          this.persistentManOfMatch.teamB = null; // Clear team B when team A is selected
        } else {
          this.persistentManOfMatch.teamA = null; // Reset when unselected
        }
      }
      this.updateManOfMatchDisableState();
    });

    // Subscribe to team B man of match changes
    this.resultForm.get('teamId_b_manOfMatch')?.valueChanges.subscribe((value: any) => {
      // For volleyball: track persistent man of match value across sets
      if (this.sportType === 'volleyball') {
        if (value && Array.isArray(value) && value.length > 0) {
          this.persistentManOfMatch.teamB = value;
          this.persistentManOfMatch.teamA = null; // Clear team A when team B is selected
        } else {
          this.persistentManOfMatch.teamB = null; // Reset when unselected
        }
      }
      this.updateManOfMatchDisableState();
    });

    // Initial state update
    this.updateManOfMatchDisableState();
  }

  // Update disable state for man of match dropdowns
  updateManOfMatchDisableState() {
    if (!this.shouldApplyManOfMatchMutualExclusivity() || !this.isSportTypeForManOfMatchExclusivity()) {
      return;
    }

    const teamAManOfMatch = this.resultForm.get('teamId_a_manOfMatch')?.value;
    const teamBManOfMatch = this.resultForm.get('teamId_b_manOfMatch')?.value;

    const teamAHasSelection = teamAManOfMatch && Array.isArray(teamAManOfMatch) && teamAManOfMatch.length > 0;
    const teamBHasSelection = teamBManOfMatch && Array.isArray(teamBManOfMatch) && teamBManOfMatch.length > 0;

    // If team A has selection, disable and clear team B
    if (teamAHasSelection) {
      this.resultForm.get('teamId_b_manOfMatch')?.disable({ emitEvent: false });
      if (teamBHasSelection) {
        this.resultForm.get('teamId_b_manOfMatch')?.patchValue([], { emitEvent: false });
      }
      // Ensure team A is enabled
      this.resultForm.get('teamId_a_manOfMatch')?.enable({ emitEvent: false });
    }
    // If team B has selection, disable and clear team A
    else if (teamBHasSelection) {
      this.resultForm.get('teamId_a_manOfMatch')?.disable({ emitEvent: false });
      if (teamAHasSelection) {
        this.resultForm.get('teamId_a_manOfMatch')?.patchValue([], { emitEvent: false });
      }
      // Ensure team B is enabled
      this.resultForm.get('teamId_b_manOfMatch')?.enable({ emitEvent: false });
    }
    // If neither has selection, enable both
    else {
      this.resultForm.get('teamId_a_manOfMatch')?.enable({ emitEvent: false });
      this.resultForm.get('teamId_b_manOfMatch')?.enable({ emitEvent: false });
    }
  }

  // Check if team A man of match should be disabled
  isTeamAManOfMatchDisabled(): boolean {
    if (!this.shouldApplyManOfMatchMutualExclusivity() || !this.isSportTypeForManOfMatchExclusivity()) {
      return false;
    }
    const teamBManOfMatch = this.resultForm.get('teamId_b_manOfMatch')?.value;
    return teamBManOfMatch && Array.isArray(teamBManOfMatch) && teamBManOfMatch.length > 0;
  }

  // Check if team B man of match should be disabled
  isTeamBManOfMatchDisabled(): boolean {
    if (!this.shouldApplyManOfMatchMutualExclusivity() || !this.isSportTypeForManOfMatchExclusivity()) {
      return false;
    }
    const teamAManOfMatch = this.resultForm.get('teamId_a_manOfMatch')?.value;
    return teamAManOfMatch && Array.isArray(teamAManOfMatch) && teamAManOfMatch.length > 0;
  }

  // Check if dropdown should be disabled for sela_co role (except Goal Maker and Top Scorer)
  isDropdownDisabledForSelaCo(): boolean {
    return this.userRole?.role === 'sela_co';
  }

  // Enable goal count input fields for FTC role in edit mode
  enableGoalCountInputsForFTC(): void {
    if (this.userRole?.role !== 'technical_co' || !this.isEditResult) {
      return;
    }

    // Find all goal count input fields
    const allInputs = document.querySelectorAll('.goal-count-input-inline');
    allInputs.forEach((inputElement: any) => {
      const input = inputElement as HTMLInputElement;
      if (input) {
        // Force enable the input
        input.disabled = false;
        input.removeAttribute('disabled');
        input.readOnly = false;
        input.removeAttribute('readonly');
        input.style.pointerEvents = 'auto';
        input.style.cursor = 'text';
        input.style.backgroundColor = '#fff';
        input.style.color = '#1C1C1C';
        input.style.opacity = '1';
      }
    });
  }

  // Setup subscription for reason field to clear player fields when reason changes
  setupReasonFieldSubscription() {
    const reasonControl = this.resultForm.get('selectReason');
    if (!reasonControl) return;

    reasonControl.valueChanges.subscribe((value: any) => {
      if (!value || !Array.isArray(value) || value.length === 0) {
        return;
      }

      const selectedReason = value[0];
      const reasonEn = (selectedReason?.en || '').toString();

      // Clear all players whenever "Withdraw/Withdrawal" is selected on supported sports
      if (/withdraw/i.test(reasonEn)) {
        this.clearAllPlayerFields();
        // For volleyball, do NOT auto-jump sets on reason change.
        // Auto-fill and submit will be handled on Next button for the specific 25-0/0-25 case.
      }
    });
  }

  // Clear all player fields for both teams
  clearAllPlayerFields() {
    this.clearTeamAPlayerFields();
    this.clearTeamBPlayerFields();
  }

  // Clear all player fields for Team A
  clearTeamAPlayerFields() {
    this.resultForm.get('teamId_a_goalMaker')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_a_yellowCard')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_a_redCard')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_a_topPlayer')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_a_goalKeeper')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_a_manOfMatch')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_a_bestSetter')?.patchValue([], { emitEvent: false });
  }

  // Clear all player fields for Team B
  clearTeamBPlayerFields() {
    this.resultForm.get('teamId_b_goalMaker')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_b_yellowCard')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_b_redCard')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_b_topPlayer')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_b_goalKeeper')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_b_manOfMatch')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue([], { emitEvent: false });
    this.resultForm.get('teamId_b_bestSetter')?.patchValue([], { emitEvent: false });
  }

  /** True when in edit mode and football/handball sub-league knockout stage – score change resets that team's fields. */
  shouldResetTeamFieldsOnScoreChangeInEdit(): boolean {
    if (!this.isEditResult || (this.sportType !== 'handball' && this.sportType !== 'football')) return false;
    const sub = this.resultDetail?.subLeagueType || this.editDetail?.subLeagueType;
    if (this.sportType === 'handball') return this.isKnockoutSubLeagueType(sub);
    if (this.sportType === 'football') return this.isKnockoutSubLeagueType(sub);
    return false;
  }

  /** Reset Team A player fields and goal-maker data (edit mode: handball FINAL_KNOCKOUT / football KNOCKOUT when score changed). */
  resetTeamAFieldsForKnockoutEdit(): void {
    this.teamAGoalMakerCounts.clear();
    this.selectedPlayerWithoutCountA = null;
    this.previousTeamAGoalMakerSelection = [];
    const goalMakerCountFormArray = this.resultForm.get('teamId_a_goalMaker_count') as FormArray;
    if (goalMakerCountFormArray) {
      while (goalMakerCountFormArray.length !== 0) {
        goalMakerCountFormArray.removeAt(0);
      }
    }
    this.clearTeamAPlayerFields();
    const a = +(this.resultForm.get('teamId_a_count')?.value ?? 0);
    const b = +(this.resultForm.get('teamId_b_count')?.value ?? 0);
    this.enableDisableTeamsCounts(a, b);
    this.cdr.detectChanges();
  }

  /** Reset Team B player fields and goal-maker data (edit mode: handball FINAL_KNOCKOUT / football KNOCKOUT when score changed). */
  resetTeamBFieldsForKnockoutEdit(): void {
    this.teamBGoalMakerCounts.clear();
    this.selectedPlayerWithoutCountB = null;
    this.previousTeamBGoalMakerSelection = [];
    const goalMakerCountFormArray = this.resultForm.get('teamId_b_goalMaker_count') as FormArray;
    if (goalMakerCountFormArray) {
      while (goalMakerCountFormArray.length !== 0) {
        goalMakerCountFormArray.removeAt(0);
      }
    }
    this.clearTeamBPlayerFields();
    const a = +(this.resultForm.get('teamId_a_count')?.value ?? 0);
    const b = +(this.resultForm.get('teamId_b_count')?.value ?? 0);
    this.enableDisableTeamsCounts(a, b);
    this.cdr.detectChanges();
  }

  // Initialize volleyball sets from existing data
  initializeVolleyballSetsFromData(volleyballResults: any, preserveCurrentSet: boolean = false, setToPreserve: number = 1) {
    if (!volleyballResults) return;

    // Map of result types to set numbers: 'a' -> 1, 'b' -> 2, 'c' -> 3, 'd' -> 4, 'e' -> 5
    const setMap = [
      { key: 'result_a', setNumber: 1 },
      { key: 'result_b', setNumber: 2 },
      { key: 'result_c', setNumber: 3 },
      { key: 'result_d', setNumber: 4 },
      { key: 'result_e', setNumber: 5 }
    ];

    let lastCompletedSet = 0;
    this.teamAWins = 0;
    this.teamBWins = 0;

    // Check each set and load completed ones
    for (const setInfo of setMap) {
      const resultData = volleyballResults[setInfo.key];
      if (resultData && resultData.isResultAdded === true) {
        // This set is completed
        lastCompletedSet = setInfo.setNumber;

        // Load set data into volleyballSetsData
        const setIndex = setInfo.setNumber - 1;
        if (setIndex >= this.volleyballSetsData.length) {
          // Expand array if needed
          while (this.volleyballSetsData.length <= setIndex) {
            this.volleyballSetsData.push({});
          }
        }
        // Helper function to get player data by matching IDs with team players
        const getPlayerData = (playerField: string): any[] => {
          try {
            // Try to get player IDs from resultData (check both _Info and regular field)
            const playerIds = resultData[playerField] || resultData[playerField.replace('_Info', '')];
            if (!playerIds || !Array.isArray(playerIds) || playerIds.length === 0) {
              return [];
            }

            // Determine which team's players to use based on field name
            const isTeamA = playerField.startsWith('teamId_a_');
            const teamPlayers = isTeamA ? this.team_A_Player : this.team_B_Player;

            if (!teamPlayers || !Array.isArray(teamPlayers) || teamPlayers.length === 0) {
              // Team players not loaded yet, return empty array
              return [];
            }

            // Match player IDs with full player objects from team players
            const matchedPlayers = playerIds.map((id: string) => {
              if (!id) return null;
              return teamPlayers.find((player: any) => player && player._id === id);
            }).filter((player: any) => player !== null && player !== undefined);

            return matchedPlayers;
          } catch (error) {
            console.error('Error in getPlayerData (initializeVolleyballSetsFromData):', error, playerField);
            return [];
          }
        };

        // Store player data by matching IDs with team players
        // Also store goal maker counts from volleyball_results for edit mode
        this.volleyballSetsData[setIndex] = {
          teamId_a_count: resultData.teamId_a_count || 0,
          teamId_b_count: resultData.teamId_b_count || 0,
          teamId_a_goalMaker: getPlayerData('teamId_a_goalMaker'),
          teamId_b_goalMaker: getPlayerData('teamId_b_goalMaker'),
          teamId_a_goalMaker_count: resultData.teamId_a_goalMaker_count || [],
          teamId_b_goalMaker_count: resultData.teamId_b_goalMaker_count || [],
          teamId_a_topPlayer: getPlayerData('teamId_a_topPlayer'),
          teamId_b_topPlayer: getPlayerData('teamId_b_topPlayer'),
          teamId_a_manOfMatch: getPlayerData('teamId_a_manOfMatch'),
          teamId_b_manOfMatch: getPlayerData('teamId_b_manOfMatch'),
          teamId_a_mostGoalMaker: getPlayerData('teamId_a_mostGoalMaker'),
          teamId_b_mostGoalMaker: getPlayerData('teamId_b_mostGoalMaker'),
          teamId_a_bestSetter: getPlayerData('teamId_a_bestSetter'),
          teamId_b_bestSetter: getPlayerData('teamId_b_bestSetter')
        };
        // Calculate wins
        const teamA_count = +resultData.teamId_a_count || 0;
        const teamB_count = +resultData.teamId_b_count || 0;
        if (teamA_count > teamB_count) {
          this.teamAWins++;
        } else if (teamB_count > teamA_count) {
          this.teamBWins++;
        }
      }
    }

    // Update totalSets - should always be 3 for volleyball (or 5 if match goes to 5 sets)
    // Check if match has gone to 4th or 5th set (result_d or result_e have isResultAdded === true)
    const hasSet4 = volleyballResults.result_d && volleyballResults.result_d.isResultAdded === true;
    const hasSet5 = volleyballResults.result_e && volleyballResults.result_e.isResultAdded === true;

    // If set 5 is completed, totalSets should be 5
    // If set 4 is completed, totalSets should be 5 (match can go to 5 sets)
    // Otherwise, default to 3 sets
    if (hasSet5) {
      this.totalSets = 5;
    } else if (hasSet4) {
      this.totalSets = 5; // Match can go to 5 sets if set 4 exists
    } else {
      this.totalSets = 3; // Default to 3 sets for volleyball
    }

    // Ensure volleyballSetsData array has enough slots for totalSets
    while (this.volleyballSetsData.length < this.totalSets) {
      this.volleyballSetsData.push({});
    }

    // Check if match is complete (a team has won 3 sets)
    const matchComplete = this.teamAWins >= 3 || this.teamBWins >= 3;

    // If preserveCurrentSet is true (when entering edit mode), don't change currentSet here
    // It will be set in the toggle() method
    if (preserveCurrentSet) {
      // Don't change currentSet, it will be preserved in toggle() method
      return;
    }

    // For view mode (when match is complete and not editing), set currentSet to 1 (first tab active)
    // For add/edit mode (when match is still incomplete), set to next incomplete set
    if (matchComplete && this.isResultAdded && !this.isEditResult) {
      this.currentSet = 1; // First tab active by default in view mode
    } else {
      // Set currentSet to the next incomplete set for add/edit mode
      // If lastCompletedSet is 0, start with set 1; otherwise, go to next set
      this.currentSet = lastCompletedSet + 1;
      if (this.currentSet > this.totalSets) {
        this.currentSet = this.totalSets;
      }
      // Reset form for the current set (next incomplete set)
      this.resetFormForNextSet();
    }
  }

  // Get total goal count for team A
  getTotalGoalCountA(): number {
    let total = 0;
    this.teamAGoalMakerCounts.forEach((count) => {
      total += count || 0;
    });
    return total;
  }

  // Get total goal count for team B
  getTotalGoalCountB(): number {
    let total = 0;
    this.teamBGoalMakerCounts.forEach((count) => {
      total += count || 0;
    });
    return total;
  }

  // Get remaining goal count available for team A
  getRemainingGoalCountA(): number {
    const teamAScore = +this.resultForm.get('teamId_a_count')?.value || 0;
    return Math.max(0, teamAScore - this.getTotalGoalCountA());
  }

  // Get remaining goal count available for team B
  getRemainingGoalCountB(): number {
    const teamBScore = +this.resultForm.get('teamId_b_count')?.value || 0;
    return Math.max(0, teamBScore - this.getTotalGoalCountB());
  }

  // Check if all selected players in team A have goal count > 0
  private allSelectedPlayersHaveGoalCount(isTeamA: boolean): boolean {
    const fieldsShown = isTeamA ? this.shouldShowTeamAPlayerFields() : this.shouldShowTeamBPlayerFields();
    if (!fieldsShown) {
      return true; // No goal maker fields shown, so validation passes
    }

    const goalMakerControl = isTeamA ? 'teamId_a_goalMaker' : 'teamId_b_goalMaker';
    const goalMakerCounts = isTeamA ? this.teamAGoalMakerCounts : this.teamBGoalMakerCounts;
    const selectedPlayers = this.resultForm.get(goalMakerControl)?.value || [];

    if (!Array.isArray(selectedPlayers) || selectedPlayers.length === 0) {
      return true; // No players selected, validation passes
    }

    // Check if all selected players have goal count > 0
    for (const player of selectedPlayers) {
      const playerId = player._id || player;
      const goalCount = goalMakerCounts.get(playerId) || 0;
      if (goalCount === 0) {
        return false; // At least one selected player doesn't have goal count
      }
    }

    return true; // All selected players have goal count > 0
  }

  // Check if team A has at least one goal maker with count > 0
  get hasTeamAGoalMakerWithCount(): boolean {
    const teamAFieldsShown = this.shouldShowTeamAPlayerFields();
    if (!teamAFieldsShown) {
      return true; // No goal maker fields shown, so validation passes
    }

    // Check Map first (most efficient)
    for (const count of this.teamAGoalMakerCounts.values()) {
      if (count > 0) {
        return true;
      }
    }

    // Fallback: Check FormArray if Map is empty (for edit mode edge cases)
    const goalMakerCountFormArray = this.resultForm.get('teamId_a_goalMaker_count') as FormArray;
    if (goalMakerCountFormArray && goalMakerCountFormArray.length > 0) {
      for (const control of goalMakerCountFormArray.controls) {
        const value = control.value;
        const goalCount = value?.goalCount || value?.count || 0;
        if (goalCount > 0) {
          return true;
        }
      }
    }

    return false;
  }

  // Check if team B has at least one goal maker with count > 0
  get hasTeamBGoalMakerWithCount(): boolean {
    const teamBFieldsShown = this.shouldShowTeamBPlayerFields();
    if (!teamBFieldsShown) {
      return true; // No goal maker fields shown, so validation passes
    }

    // Check Map first (most efficient)
    for (const count of this.teamBGoalMakerCounts.values()) {
      if (count > 0) {
        return true;
      }
    }

    // Fallback: Check FormArray if Map is empty (for edit mode edge cases)
    const goalMakerCountFormArray = this.resultForm.get('teamId_b_goalMaker_count') as FormArray;
    if (goalMakerCountFormArray && goalMakerCountFormArray.length > 0) {
      for (const control of goalMakerCountFormArray.controls) {
        const value = control.value;
        const goalCount = value?.goalCount || value?.count || 0;
        if (goalCount > 0) {
          return true;
        }
      }
    }

    return false;
  }

  // Check if at least one goal maker has a count > 0 in either team_a or team_b
  // This validation only applies when goal maker fields are shown
  get hasAtLeastOneGoalMakerWithCount(): boolean {
    return this.hasTeamAGoalMakerWithCount && this.hasTeamBGoalMakerWithCount;
  }

  // Get goal count for a specific player in team A
  getGoalCountA(playerId: string): number {
    return this.teamAGoalMakerCounts.get(playerId) || 0;
  }

  // Get goal count for a specific player in team B
  getGoalCountB(playerId: string): number {
    return this.teamBGoalMakerCounts.get(playerId) || 0;
  }

  // Helper method to get or create FormArray item for goal maker count
  getOrCreateGoalMakerCountFormControl(playerId: string, isTeamA: boolean): FormControl {
    const goalMakerCountFormArray = isTeamA
      ? this.resultForm.get('teamId_a_goalMaker_count') as FormArray
      : this.resultForm.get('teamId_b_goalMaker_count') as FormArray;

    // Find existing control
    const existingIndex = goalMakerCountFormArray.controls.findIndex((control: any) => {
      const value = control.value;
      return value && (value._id === playerId || value.playerId === playerId);
    });

    if (existingIndex >= 0) {
      return goalMakerCountFormArray.at(existingIndex) as FormControl;
    }

    // Create new control
    const currentCount = isTeamA
      ? this.getGoalCountA(playerId)
      : this.getGoalCountB(playerId);
    const newControl = this.fb.control({
      _id: playerId,
      goalCount: currentCount || 0
    });
    goalMakerCountFormArray.push(newControl);
    return newControl;
  }

  // Helper method to update FormArray item for goal maker count
  updateGoalMakerCountFormControl(playerId: string, count: number, isTeamA: boolean): void {
    const goalMakerCountFormArray = isTeamA
      ? this.resultForm.get('teamId_a_goalMaker_count') as FormArray
      : this.resultForm.get('teamId_b_goalMaker_count') as FormArray;

    // Find existing control
    const existingIndex = goalMakerCountFormArray.controls.findIndex((control: any) => {
      const value = control.value;
      return value && (value._id === playerId || value.playerId === playerId);
    });

    if (existingIndex >= 0) {
      const control = goalMakerCountFormArray.at(existingIndex) as FormControl;
      control.patchValue({ _id: playerId, goalCount: count }, { emitEvent: false });
    } else {
      // Create new control if doesn't exist
      const newControl = this.fb.control({
        _id: playerId,
        goalCount: count
      });
      goalMakerCountFormArray.push(newControl);
    }
  }

  // Helper method to remove FormArray item for goal maker count
  removeGoalMakerCountFormControl(playerId: string, isTeamA: boolean): void {
    const goalMakerCountFormArray = isTeamA
      ? this.resultForm.get('teamId_a_goalMaker_count') as FormArray
      : this.resultForm.get('teamId_b_goalMaker_count') as FormArray;

    const existingIndex = goalMakerCountFormArray.controls.findIndex((control: any) => {
      const value = control.value;
      return value && (value._id === playerId || value.playerId === playerId);
    });

    if (existingIndex >= 0) {
      goalMakerCountFormArray.removeAt(existingIndex);
    }
  }

  // Helper method to load goal maker counts from data (handles both object and array formats)
  loadGoalMakerCountsFromData(data: any, isTeamA: boolean): void {
    if (!data) return;

    const goalMakerCounts = isTeamA ? this.teamAGoalMakerCounts : this.teamBGoalMakerCounts;
    const goalMakerCountFormArray = isTeamA
      ? this.resultForm.get('teamId_a_goalMaker_count') as FormArray
      : this.resultForm.get('teamId_b_goalMaker_count') as FormArray;

    goalMakerCounts.clear();

    // Clear FormArray
    while (goalMakerCountFormArray.length !== 0) {
      goalMakerCountFormArray.removeAt(0);
    }

    // Check if data is array format (new format)
    if (Array.isArray(data)) {
      data.forEach((item: any) => {
        const playerId = item._id || item.playerId;
        const goalCount = item.goalCount || item.count || 0;
        if (playerId && goalCount > 0) {
          goalMakerCounts.set(playerId, goalCount);
          // Add to FormArray
          const control = this.fb.control({ _id: playerId, goalCount: goalCount });
          goalMakerCountFormArray.push(control);
        }
      });
    } else {
      // Old object format: {playerId: count}
      Object.keys(data).forEach(playerId => {
        const goalCount = data[playerId] || 0;
        if (goalCount > 0) {
          goalMakerCounts.set(playerId, goalCount);
          // Add to FormArray
          const control = this.fb.control({ _id: playerId, goalCount: goalCount });
          goalMakerCountFormArray.push(control);
        }
      });
    }
  }

  // Sync goal maker counts Maps from FormArray (useful for edit mode)
  syncGoalMakerCountsFromFormArray(): void {
    // Sync Team A
    const teamAFormArray = this.resultForm.get('teamId_a_goalMaker_count') as FormArray;
    if (teamAFormArray && teamAFormArray.length > 0) {
      teamAFormArray.controls.forEach((control: any) => {
        const value = control.value;
        const playerId = value?._id || value?.playerId;
        const goalCount = value?.goalCount || value?.count || 0;
        if (playerId && goalCount > 0) {
          this.teamAGoalMakerCounts.set(playerId, goalCount);
        }
      });
    }

    // Sync Team B
    const teamBFormArray = this.resultForm.get('teamId_b_goalMaker_count') as FormArray;
    if (teamBFormArray && teamBFormArray.length > 0) {
      teamBFormArray.controls.forEach((control: any) => {
        const value = control.value;
        const playerId = value?._id || value?.playerId;
        const goalCount = value?.goalCount || value?.count || 0;
        if (playerId && goalCount > 0) {
          this.teamBGoalMakerCounts.set(playerId, goalCount);
        }
      });
    }
  }

  // Update goal count for a player in team A
  updateGoalCountA(playerId: string, count: number) {
    const teamAScore = +this.resultForm.get('teamId_a_count')?.value || 0;
    const currentTotal = this.getTotalGoalCountA();
    const currentPlayerCount = this.teamAGoalMakerCounts.get(playerId) || 0;
    const newTotal = currentTotal - currentPlayerCount + count;

    if (count < 0) {
      count = 0;
    }

    if (newTotal > teamAScore) {
      // Limit to remaining available
      const remaining = teamAScore - (currentTotal - currentPlayerCount);
      count = Math.max(0, remaining);
    }

    if (count > 0) {
      this.teamAGoalMakerCounts.set(playerId, count);
      // Clear the selected player without count flag if this player was selected
      if (this.selectedPlayerWithoutCountA && this.selectedPlayerWithoutCountA === playerId) {
        this.selectedPlayerWithoutCountA = null;
      }
      // Reset error flag if validation now passes (both teams must have goal counts)
      if (this.showGoalMakerCountError && this.hasTeamAGoalMakerWithCount && this.hasTeamBGoalMakerWithCount) {
        this.showGoalMakerCountError = false;
      }
    } else {
      this.teamAGoalMakerCounts.delete(playerId);
    }

    // Update previous selection when goal count changes (if goals now equal score)
    const currentTeamAScore = +this.resultForm.get('teamId_a_count')?.value || 0;
    const newTotalGoals = this.getTotalGoalCountA();

    // Always update disabled state when goal count changes
    // This ensures proper disable/enable based on current total goals
    // Use immediate update for real-time feedback, mutation approach prevents blinking
    this.debouncedUpdatePlayersDisabledState('A', () => {
      // If goals now equal score, update previous selection to lock current selection
      if (currentTeamAScore > 0 && newTotalGoals === currentTeamAScore) {
        const currentSelection = this.resultForm.get('teamId_a_goalMaker')?.value || [];
        this.previousTeamAGoalMakerSelection = [...currentSelection];
      }
      // Update most goal maker based on updated goal counts
      this.updateMostGoalMakerFromGoalMaker('A');
      // Ensure most goal maker is disabled for basketball only
      if (this.sportType === 'basketball') {
        this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
      }
    }, true); // true = immediate update for real-time feedback
  }

  // Update goal count for a player in team B
  updateGoalCountB(playerId: string, count: number) {
    const teamBScore = +this.resultForm.get('teamId_b_count')?.value || 0;
    const currentTotal = this.getTotalGoalCountB();
    const currentPlayerCount = this.teamBGoalMakerCounts.get(playerId) || 0;
    const newTotal = currentTotal - currentPlayerCount + count;

    if (count < 0) {
      count = 0;
    }

    if (newTotal > teamBScore) {
      // Limit to remaining available
      const remaining = teamBScore - (currentTotal - currentPlayerCount);
      count = Math.max(0, remaining);
    }

    if (count > 0) {
      this.teamBGoalMakerCounts.set(playerId, count);
      // Clear the selected player without count flag if this player was selected
      if (this.selectedPlayerWithoutCountB && this.selectedPlayerWithoutCountB === playerId) {
        this.selectedPlayerWithoutCountB = null;
      }
      // Reset error flag if validation now passes (both teams must have goal counts)
      if (this.showGoalMakerCountError && this.hasTeamAGoalMakerWithCount && this.hasTeamBGoalMakerWithCount) {
        this.showGoalMakerCountError = false;
      }
    } else {
      this.teamBGoalMakerCounts.delete(playerId);
    }

    // Update previous selection when goal count changes (if goals now equal score)
    const currentTeamBScore = +this.resultForm.get('teamId_b_count')?.value || 0;
    const newTotalGoals = this.getTotalGoalCountB();

    // Always update disabled state when goal count changes
    // This ensures proper disable/enable based on current total goals
    // Use immediate update for real-time feedback, mutation approach prevents blinking
    this.debouncedUpdatePlayersDisabledState('B', () => {
      // If goals now equal score, update previous selection to lock current selection
      if (currentTeamBScore > 0 && newTotalGoals === currentTeamBScore) {
        const currentSelection = this.resultForm.get('teamId_b_goalMaker')?.value || [];
        this.previousTeamBGoalMakerSelection = [...currentSelection];
      }
      // Update most goal maker based on updated goal counts
      this.updateMostGoalMakerFromGoalMaker('B');
      // Ensure most goal maker is disabled for basketball only
      if (this.sportType === 'basketball') {
        this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
      }
    }, true); // true = immediate update for real-time feedback
  }

  // Get max allowed goal count for a player in team A
  getMaxAllowedGoalCountA(playerId: string): number {
    const currentPlayerCount = this.teamAGoalMakerCounts.get(playerId) || 0;
    const remaining = this.getRemainingGoalCountA();
    return remaining + currentPlayerCount;
  }

  // Get max allowed goal count for a player in team B
  getMaxAllowedGoalCountB(playerId: string): number {
    const currentPlayerCount = this.teamBGoalMakerCounts.get(playerId) || 0;
    const remaining = this.getRemainingGoalCountB();
    return remaining + currentPlayerCount;
  }

  // Handle goal maker selection change for team A
  onGoalMakerAChange(selectedPlayers: any[]) {
    if (!Array.isArray(selectedPlayers)) {
      selectedPlayers = [];
    }

    // Use stored previous selection instead of form value (which might already be updated)
    const previousSelection = this.previousTeamAGoalMakerSelection || [];
    const previousPlayerIds = new Set(previousSelection.map((p: any) => p._id || p));
    // const currentPlayerIds = new Set(selectedPlayers.map((p: any) => p._id || p));

    // Check if total goal count equals team score - prevent selecting new players
    const teamAScore = +this.resultForm.get('teamId_a_count')?.value || 0;
    const currentTotalGoals = this.getTotalGoalCountA();
    if (teamAScore == 0 || teamAScore > 0 && currentTotalGoals === teamAScore) {
      // Total goals exactly equal team score - prevent new selections
      const newlySelectedPlayers = selectedPlayers.filter((p: any) => {
        const playerId = p._id || p;
        const wasInPrevious = previousPlayerIds.has(playerId);
        return !wasInPrevious;
      });

      if (newlySelectedPlayers.length > 0) {
        // Remove newly selected players - restore to previous selection
        // Use setTimeout to ensure form value is properly reset
        setTimeout(() => {
          this.resultForm.get('teamId_a_goalMaker')?.patchValue([...previousSelection], { emitEvent: false });
          // Update disabled state after restoring selection
          this.updatePlayersDisabledState('A');
        }, 1000);
        // No error message - just disable options in dropdown
        return;
      }
    }

    // Update stored previous selection for next time (only if validation passed)
    this.previousTeamAGoalMakerSelection = [...selectedPlayers];

    // Check if there's a player selected without goal count
    if (this.selectedPlayerWithoutCountA) {
      const selectedPlayerId = this.selectedPlayerWithoutCountA;
      // Check if the player without count is still selected
      const stillSelected = selectedPlayers.find((p: any) => {
        const playerId = p._id || p;
        return playerId === selectedPlayerId;
      });

      if (!stillSelected) {
        // Player was deselected, clear the flag
        this.selectedPlayerWithoutCountA = null;
      } else {
        // Player is still selected but no count
        // Check if there are other players WITHOUT values (not players with values)
        const otherPlayersWithoutValue = selectedPlayers.filter((p: any) => {
          const playerId = p._id || p;
          if (playerId === selectedPlayerId) return false; // Skip the selected player without count

          // Check if this other player has a value
          const playerGoalCount = this.teamAGoalMakerCounts.get(playerId) || 0;
          return playerGoalCount === 0; // Only filter players without values
        });

        if (otherPlayersWithoutValue.length > 0) {
          // Remove only players without values, keep players with values
          const playersToKeep = selectedPlayers.filter((p: any) => {
            const playerId = p._id || p;
            if (playerId === selectedPlayerId) return true; // Keep the selected player without count
            // Keep players that have values
            const playerGoalCount = this.teamAGoalMakerCounts.get(playerId) || 0;
            return playerGoalCount > 0; // Keep players with values
          });

          this.resultForm.get('teamId_a_goalMaker')?.patchValue(playersToKeep, { emitEvent: false });
          this.showGoalMakerCountError = true;
          const errorMessage = this.api.currentLanguage == 'en'
            ? 'Please enter the goal count for all selected players.'
            : 'يرجى إدخال عدد الأهداف لجميع اللاعبين المحددين.';
          this.showErrorOnce(() => this.api.toastr.error(errorMessage));
          return;
          // this.showErrorToastOnce(this.api.currentLanguage == 'en'
          //   ? 'Please enter goal count for selected player before selecting another player'
          //   : 'يرجى إدخال عدد الأهداف للاعب المحدد قبل تحديد لاعب آخر');
          //   this.showErrorOnce(() =>  this.api.toastr.error(errorMessage));
          //   return;
          // // return;
        }
      }
    }

    // Check for newly selected players without goal count
    // Only set selectedPlayerWithoutCount if there's exactly one selected player without count
    const playersWithoutCount = selectedPlayers.filter((player: any) => {
      const playerId = player._id || player;
      return !this.teamAGoalMakerCounts.has(playerId) || this.teamAGoalMakerCounts.get(playerId) === 0;
    });

    if (playersWithoutCount.length === 1) {
      // Only one player selected without count - set the flag
      const playerId = playersWithoutCount[0]._id || playersWithoutCount[0];
      this.selectedPlayerWithoutCountA = playerId;
    } else if (playersWithoutCount.length === 0) {
      // All selected players have counts - clear the flag
      this.selectedPlayerWithoutCountA = null;
    } else {
      // Multiple players without count - clear flag to allow selection
      this.selectedPlayerWithoutCountA = null;
    }

    // Remove players from count map if they're deselected
    const selectedPlayerIds = new Set(selectedPlayers.map((p: any) => p._id || p));
    const playersToRemove: string[] = [];
    this.teamAGoalMakerCounts.forEach((count, playerId) => {
      if (!selectedPlayerIds.has(playerId)) {
        playersToRemove.push(playerId);
      }
    });
    playersToRemove.forEach(playerId => {
      this.teamAGoalMakerCounts.delete(playerId);
      // Remove FormControl for deselected player
      this.removeGoalMakerCountFormControl(playerId, true);
    });

    // Initialize previous selection if not set (only if validation passed and we didn't return early)
    if (this.previousTeamAGoalMakerSelection.length === 0 && selectedPlayers.length > 0) {
      this.previousTeamAGoalMakerSelection = [...selectedPlayers];
    }

    // Mirror Goal Maker selections into Most Goal Maker
    this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue([...selectedPlayers], { emitEvent: false });

    // Immediately update most goal maker when goal maker selection changes
    // For sela_co role, always sync; for others, only sync for non-basketball
    if (this.userRole?.role === 'sela_co' || this.sportType !== 'basketball') {
      // Update most goal maker based on current goal counts (or mirror exactly for sela_co)
      this.updateMostGoalMakerFromGoalMaker('A');
    }

    // For specific roles, ensure input fields are injected immediately when selection changes
    const rolesToForceInject = ['sela_reg_tech_co', 'technical_co', 'sela_co'];
    if (rolesToForceInject.includes(this.userRole?.role)) {
      // Immediate injection for these roles
      requestAnimationFrame(() => {
        this.injectInputFieldsIntoDropdown();
      });
      setTimeout(() => {
        this.injectInputFieldsIntoDropdown();
      }, 10);
    }

    // Re-inject input fields to update DOM (add for selected, remove for deselected)
    // First inject input fields, then update disabled state
    // Use debounce to prevent blinking AND check if user is interacting with inputs
    // CRITICAL: Don't run if user is typing in any input field
    const activeElement = document.activeElement;
    const isInputFocused = activeElement && activeElement.classList && activeElement.classList.contains('goal-count-input-inline');

    if (isInputFocused) {
      // User is typing - don't run injection at all
      return;
    }

    if (this.injectInputFieldsTimeout) {
      clearTimeout(this.injectInputFieldsTimeout);
    }

    // Use a more reliable injection mechanism that ensures dropdown is ready
    const injectWithRetry = (retryCount = 0) => {
      // Double-check before running
      const currentActiveElement = document.activeElement;
      const stillFocused = currentActiveElement && currentActiveElement.classList && currentActiveElement.classList.contains('goal-count-input-inline');
      if (stillFocused) {
        return; // Still focused, don't run
      }

      if (!this.isInjectingInputFields) {
        this.isInjectingInputFields = true;

        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
          // Check if dropdown list is visible/ready
          const goalMakerDropdowns = document.querySelectorAll('.goal-maker-with-count .multiselect-dropdown');
          let hasVisibleDropdown = false;

          goalMakerDropdowns.forEach((dropdown: any) => {
            const dropdownList = dropdown.querySelector('.dropdown-list');
            if (dropdownList) {
              const style = window.getComputedStyle(dropdownList);
              if (style.display !== 'none' && style.visibility !== 'hidden') {
                hasVisibleDropdown = true;
              }
            }
          });

          // If dropdown is not visible yet and we haven't retried too many times, retry
          if (!hasVisibleDropdown && retryCount < 3) {
            this.isInjectingInputFields = false;
            setTimeout(() => injectWithRetry(retryCount + 1), 50);
            return;
          }

          // Inject input fields
          this.injectInputFieldsIntoDropdown();

          // If still no input fields appeared and dropdown is visible, try one more time
          setTimeout(() => {
            const hasInputFields = document.querySelectorAll('.goal-count-input-inline-container').length > 0;
            if (!hasInputFields && hasVisibleDropdown && retryCount < 2) {
              this.injectInputFieldsIntoDropdown();
            }

            this.isInjectingInputFields = false;
            // Update disabled state after input fields are injected
            this.updatePlayersDisabledState('A');
            // Update most goal maker based on goal counts (again after input fields are injected)
            this.updateMostGoalMakerFromGoalMaker('A');
            // Ensure most goal maker is disabled for basketball only
            if (this.sportType === 'basketball') {
              this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
            }
          }, 100);
        });
      }
    };

    // Start with immediate injection attempt, then use retry mechanism
    // Use multiple attempts to ensure it works
    requestAnimationFrame(() => {
      injectWithRetry(0);
    });

    // Also try after a short delay as backup
    this.injectInputFieldsTimeout = setTimeout(() => {
      injectWithRetry(0);
    }, 30);
  }

  // Handle goal maker selection change for team B
  onGoalMakerBChange(selectedPlayers: any[]) {
    if (!Array.isArray(selectedPlayers)) {
      selectedPlayers = [];
    }

    // Note: specific de-select handling (reset counts and enable options)
    // is also wired via onGoalMakerDeSelect() which is triggered by the
    // multiselect (onDeSelect) output for immediate UX response.

    // Use stored previous selection instead of form value (which might already be updated)
    const previousSelection = this.previousTeamBGoalMakerSelection || [];
    const previousPlayerIds = new Set(previousSelection.map((p: any) => p._id || p));
    const currentPlayerIds = new Set(selectedPlayers.map((p: any) => p._id || p));

    // Check if total goal count equals team score - prevent selecting new players
    const teamBScore = +this.resultForm.get('teamId_b_count')?.value || 0;
    const currentTotalGoals = this.getTotalGoalCountB();

    if (teamBScore == 0 || teamBScore > 0 && currentTotalGoals === teamBScore) {
      // Total goals exactly equal team score - prevent new selections
      const newlySelectedPlayers = selectedPlayers.filter((p: any) => {
        const playerId = p._id || p;
        return !previousPlayerIds.has(playerId);
      });

      if (newlySelectedPlayers.length > 0) {
        // Remove newly selected players - restore to previous selection
        // Use setTimeout to ensure form value is properly reset
        setTimeout(() => {
          this.resultForm.get('teamId_b_goalMaker')?.patchValue([...previousSelection], { emitEvent: false });
          // Update disabled state after restoring selection
          this.updatePlayersDisabledState('B');
        }, 0);
        // No error message - just disable options in dropdown
        return;
      }
    }

    // Update stored previous selection for next time (only if validation passed)
    this.previousTeamBGoalMakerSelection = [...selectedPlayers];

    // Mirror Goal Maker selections into Most Goal Maker
    this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue([...selectedPlayers], { emitEvent: false });

    // For sela_co role, immediately sync Goal Maker to Top Scorer
    if (this.userRole?.role === 'sela_co') {
      this.updateMostGoalMakerFromGoalMaker('B');
    }

    // For specific roles, ensure input fields are injected immediately when selection changes
    const rolesToForceInject = ['sela_reg_tech_co', 'technical_co', 'sela_co'];
    if (rolesToForceInject.includes(this.userRole?.role)) {
      // Immediate injection for these roles
      requestAnimationFrame(() => {
        this.injectInputFieldsIntoDropdown();
      });
      setTimeout(() => {
        this.injectInputFieldsIntoDropdown();
      }, 10);
    }

    // Check if there's a player selected without goal count
    if (this.selectedPlayerWithoutCountB) {
      const selectedPlayerId = this.selectedPlayerWithoutCountB;
      // Check if the player without count is still selected
      const stillSelected = selectedPlayers.find((p: any) => {
        const playerId = p._id || p;
        return playerId === selectedPlayerId;
      });

      if (!stillSelected) {
        // Player was deselected, clear the flag
        this.selectedPlayerWithoutCountB = null;
      } else {
        // Player is still selected but no count
        // Check if there are other players WITHOUT values (not players with values)
        const otherPlayersWithoutValue = selectedPlayers.filter((p: any) => {
          const playerId = p._id || p;
          if (playerId === selectedPlayerId) return false; // Skip the selected player without count

          // Check if this other player has a value
          const playerGoalCount = this.teamBGoalMakerCounts.get(playerId) || 0;
          return playerGoalCount === 0; // Only filter players without values
        });

        if (otherPlayersWithoutValue.length > 0) {
          // Remove only players without values, keep players with values
          const playersToKeep = selectedPlayers.filter((p: any) => {
            const playerId = p._id || p;
            if (playerId === selectedPlayerId) return true; // Keep the selected player without count
            // Keep players that have values
            const playerGoalCount = this.teamBGoalMakerCounts.get(playerId) || 0;
            return playerGoalCount > 0; // Keep players with values
          });

          this.resultForm.get('teamId_b_goalMaker')?.patchValue(playersToKeep, { emitEvent: false });
          this.showGoalMakerCountError = true;
          const errorMessage = this.api.currentLanguage == 'en'
            ? 'Please enter the goal count for all selected players.'
            : 'يرجى إدخال عدد الأهداف لجميع اللاعبين المحددين.';
          this.showErrorOnce(() => this.api.toastr.error(errorMessage));
          return;
        }
      }
    }

    // Check for newly selected players without goal count
    // Only set selectedPlayerWithoutCount if there's exactly one selected player without count
    const playersWithoutCount = selectedPlayers.filter((player: any) => {
      const playerId = player._id || player;
      return !this.teamBGoalMakerCounts.has(playerId) || this.teamBGoalMakerCounts.get(playerId) === 0;
    });

    if (playersWithoutCount.length === 1) {
      // Only one player selected without count - set the flag
      const playerId = playersWithoutCount[0]._id || playersWithoutCount[0];
      this.selectedPlayerWithoutCountB = playerId;
    } else if (playersWithoutCount.length === 0) {
      // All selected players have counts - clear the flag
      this.selectedPlayerWithoutCountB = null;
    } else {
      // Multiple players without count - clear flag to allow selection
      this.selectedPlayerWithoutCountB = null;
    }

    // Remove players from count map if they're deselected
    const selectedPlayerIds = new Set(selectedPlayers.map((p: any) => p._id || p));
    const playersToRemove: string[] = [];
    this.teamBGoalMakerCounts.forEach((count, playerId) => {
      if (!selectedPlayerIds.has(playerId)) {
        playersToRemove.push(playerId);
      }
    });
    playersToRemove.forEach(playerId => {
      this.teamBGoalMakerCounts.delete(playerId);
      // Remove FormControl for deselected player
      this.removeGoalMakerCountFormControl(playerId, false);
    });

    // Initialize previous selection if not set
    if (this.previousTeamBGoalMakerSelection.length === 0 && selectedPlayers.length > 0) {
      this.previousTeamBGoalMakerSelection = [...selectedPlayers];
    }

    // Immediately update most goal maker when goal maker selection changes
    // For sela_co role, always sync; for others, only sync for non-basketball
    if (this.userRole?.role === 'sela_co' || this.sportType !== 'basketball') {
      // Update most goal maker based on current goal counts (or mirror exactly for sela_co)
      this.updateMostGoalMakerFromGoalMaker('B');
    }

    // Re-inject input fields to update DOM (add for selected, remove for deselected)
    // First inject input fields, then update disabled state
    // Use debounce to prevent blinking AND check if user is interacting with inputs
    // CRITICAL: Don't run if user is typing in any input field
    const activeElement = document.activeElement;
    const isInputFocused = activeElement && activeElement.classList && activeElement.classList.contains('goal-count-input-inline');

    if (isInputFocused) {
      // User is typing - don't run injection at all
      return;
    }

    if (this.injectInputFieldsTimeout) {
      clearTimeout(this.injectInputFieldsTimeout);
    }

    // Use a more reliable injection mechanism that ensures dropdown is ready
    const injectWithRetry = (retryCount = 0) => {
      // Double-check before running
      const currentActiveElement = document.activeElement;
      const stillFocused = currentActiveElement && currentActiveElement.classList && currentActiveElement.classList.contains('goal-count-input-inline');
      if (stillFocused) {
        return; // Still focused, don't run
      }

      if (!this.isInjectingInputFields) {
        this.isInjectingInputFields = true;

        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
          // Check if dropdown list is visible/ready
          const goalMakerDropdowns = document.querySelectorAll('.goal-maker-with-count .multiselect-dropdown');
          let hasVisibleDropdown = false;

          goalMakerDropdowns.forEach((dropdown: any) => {
            const dropdownList = dropdown.querySelector('.dropdown-list');
            if (dropdownList) {
              const style = window.getComputedStyle(dropdownList);
              if (style.display !== 'none' && style.visibility !== 'hidden') {
                hasVisibleDropdown = true;
              }
            }
          });

          // If dropdown is not visible yet and we haven't retried too many times, retry
          if (!hasVisibleDropdown && retryCount < 3) {
            this.isInjectingInputFields = false;
            setTimeout(() => injectWithRetry(retryCount + 1), 50);
            return;
          }

          // Inject input fields
          this.injectInputFieldsIntoDropdown();

          // If still no input fields appeared and dropdown is visible, try one more time
          setTimeout(() => {
            const hasInputFields = document.querySelectorAll('.goal-count-input-inline-container').length > 0;
            if (!hasInputFields && hasVisibleDropdown && retryCount < 2) {
              this.injectInputFieldsIntoDropdown();
            }

            this.isInjectingInputFields = false;
            // Update disabled state after input fields are injected
            this.updatePlayersDisabledState('B');
            // Update most goal maker based on goal counts (again after input fields are injected)
            this.updateMostGoalMakerFromGoalMaker('B');
            // Ensure most goal maker is disabled for basketball only
            if (this.sportType === 'basketball') {
              this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
            }
          }, 100);
        });
      }
    };

    // Start with immediate injection attempt, then use retry mechanism
    // Use multiple attempts to ensure it works
    requestAnimationFrame(() => {
      injectWithRetry(0);
    });

    // Also try after a short delay as backup
    this.injectInputFieldsTimeout = setTimeout(() => {
      injectWithRetry(0);
    }, 30);
  }

  // Explicitly handle deselection from Goal Maker dropdowns:
  // - reset/remove the player's goal count
  // - re-enable other options until totals match the score
  // - keep Most Goal Maker in sync
  onGoalMakerDeSelect(team: 'A' | 'B', deselectedItem: any) {
    if (!deselectedItem) return;
    const playerId = deselectedItem?._id || deselectedItem?.playerId || deselectedItem?.id;
    if (!playerId) return;

    if (team === 'A') {
      // Reset count for deselected player
      this.teamAGoalMakerCounts.delete(playerId);
      this.removeGoalMakerCountFormControl(playerId, true);
      if (this.selectedPlayerWithoutCountA === playerId) {
        this.selectedPlayerWithoutCountA = null;
      }
      // Update previous selection snapshot
      const currentSelection = this.resultForm.get('teamId_a_goalMaker')?.value || [];
      this.previousTeamAGoalMakerSelection = [...currentSelection];
      // Mirror into Most Goal Maker immediately
      this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue([...currentSelection], { emitEvent: false });
      // Refresh disabled/enabled state and dependent fields
      // Use immediate update for deselection to ensure checkboxes are enabled right away
      // Pass the deselected playerId to exclude it from calculations for real-time effect
      // The optimized mutation approach prevents blinking even with immediate updates
      this.debouncedUpdatePlayersDisabledState('A', () => {
        this.updateMostGoalMakerFromGoalMaker('A');
        if (this.sportType === 'basketball') {
          this.resultForm.get('teamId_a_mostGoalMaker')?.disable();
        }
      }, true, playerId); // true = immediate update, playerId = exclude from calculation
    } else {
      // Team B
      this.teamBGoalMakerCounts.delete(playerId);
      this.removeGoalMakerCountFormControl(playerId, false);
      if (this.selectedPlayerWithoutCountB === playerId) {
        this.selectedPlayerWithoutCountB = null;
      }
      const currentSelection = this.resultForm.get('teamId_b_goalMaker')?.value || [];
      this.previousTeamBGoalMakerSelection = [...currentSelection];
      // Mirror into Most Goal Maker immediately
      this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue([...currentSelection], { emitEvent: false });
      // Use immediate update for deselection to ensure checkboxes are enabled right away
      // Pass the deselected playerId to exclude it from calculations for real-time effect
      // The optimized mutation approach prevents blinking even with immediate updates
      this.debouncedUpdatePlayersDisabledState('B', () => {
        this.updateMostGoalMakerFromGoalMaker('B');
        if (this.sportType === 'basketball') {
          this.resultForm.get('teamId_b_mostGoalMaker')?.disable();
        }
      }, true, playerId); // true = immediate update, playerId = exclude from calculation
    }
  }

  // Update most goal maker based on goal maker selections and goal counts
  updateMostGoalMakerFromGoalMaker(team: 'A' | 'B') {
    // For sela_co role, always mirror Goal Scorer selections exactly to Top Scorer
    if (this.userRole?.role === 'sela_co') {
      const goalMakerField = team === 'A' ? 'teamId_a_goalMaker' : 'teamId_b_goalMaker';
      const mostGoalMakerField = team === 'A' ? 'teamId_a_mostGoalMaker' : 'teamId_b_mostGoalMaker';
      const selectedGoalMakers = this.resultForm.get(goalMakerField)?.value || [];
      this.resultForm.get(mostGoalMakerField)?.patchValue([...selectedGoalMakers], { emitEvent: false });
      return;
    }
    // For basketball, keep control disabled but mirror goal maker selections for display
    if (this.sportType === 'basketball') {
      const goalMakerField = team === 'A' ? 'teamId_a_goalMaker' : 'teamId_b_goalMaker';
      const mostGoalMakerField = team === 'A' ? 'teamId_a_mostGoalMaker' : 'teamId_b_mostGoalMaker';
      const selectedGoalMakers = this.resultForm.get(goalMakerField)?.value || [];
      this.resultForm.get(mostGoalMakerField)?.disable();
      this.resultForm.get(mostGoalMakerField)?.patchValue([...selectedGoalMakers], { emitEvent: false });
      return;
    }
    // For handball, requirement: Top Scorer should exactly mirror Goal Scorer selections
    if (this.sportType === 'handball') {
      const goalMakerField = team === 'A' ? 'teamId_a_goalMaker' : 'teamId_b_goalMaker';
      const mostGoalMakerField = team === 'A' ? 'teamId_a_mostGoalMaker' : 'teamId_b_mostGoalMaker';
      const selectedGoalMakers = this.resultForm.get(goalMakerField)?.value || [];
      this.resultForm.get(mostGoalMakerField)?.patchValue([...selectedGoalMakers], { emitEvent: false });
      return;
    }

    const goalMakerField = team === 'A' ? 'teamId_a_goalMaker' : 'teamId_b_goalMaker';
    const mostGoalMakerField = team === 'A' ? 'teamId_a_mostGoalMaker' : 'teamId_b_mostGoalMaker';
    const goalMakerCounts = team === 'A' ? this.teamAGoalMakerCounts : this.teamBGoalMakerCounts;

    const selectedGoalMakers = this.resultForm.get(goalMakerField)?.value || [];
    if (!Array.isArray(selectedGoalMakers) || selectedGoalMakers.length === 0) {
      // No goal makers selected, clear most goal maker
      this.resultForm.get(mostGoalMakerField)?.patchValue([], { emitEvent: false });
      return;
    }

    // Get goal counts for all selected goal makers
    const playersWithCounts = selectedGoalMakers
      .map((player: any) => {
        const playerId = player._id || player;
        const goalCount = goalMakerCounts.get(playerId) || 0;
        return { player, playerId, goalCount };
      })
      .filter((item: any) => item.goalCount > 0); // Only consider players with goal count > 0

    if (playersWithCounts.length === 0) {
      // No players with counts yet: reflect current selection in Top Scorer
      // This keeps UI intuitive during data entry; once counts are provided,
      // the below logic will override with true highest scorers.
      this.resultForm.get(mostGoalMakerField)?.patchValue([...selectedGoalMakers], { emitEvent: false });
      return;
    }

    // Find the highest goal count
    const maxGoalCount = Math.max(...playersWithCounts.map((item: any) => item.goalCount));

    // Get all players with the highest goal count
    const mostGoalMakers = playersWithCounts
      .filter((item: any) => item.goalCount === maxGoalCount)
      .map((item: any) => item.player);

    // Update most goal maker with players having highest goal count
    this.resultForm.get(mostGoalMakerField)?.patchValue(mostGoalMakers, { emitEvent: false });
  }

  // Debounced wrapper for updatePlayersDisabledState to prevent blinking
  private debouncedUpdatePlayersDisabledState(team: 'A' | 'B', callback?: () => void, immediate: boolean = false, excludedPlayerId?: string) {
    // Clear any existing timeout
    if (this.updateDisabledStateTimeout) {
      clearTimeout(this.updateDisabledStateTimeout);
    }

    // For immediate updates (like deselection), use requestAnimationFrame with small delay
    // to ensure form values have updated, but still prevent blinking
    // For batched updates (like input changes), use setTimeout to batch rapid updates
    if (immediate) {
      // Use requestAnimationFrame to ensure DOM/form has updated, then update disabled state
      requestAnimationFrame(() => {
        setTimeout(() => {
          this.updatePlayersDisabledState(team, excludedPlayerId);
          if (callback) {
            callback();
          }
        }, 10); // Small delay to ensure form value has updated
      });
    } else {
      // Set new timeout with short delay to batch rapid updates
      this.updateDisabledStateTimeout = setTimeout(() => {
        this.updatePlayersDisabledState(team, excludedPlayerId);
        if (callback) {
          callback();
        }
        this.updateDisabledStateTimeout = null;
      }, 100); // Short delay to batch updates without noticeable lag
    }
  }

  // Update disabled state of players in dropdown based on total goals
  updatePlayersDisabledState(team: 'A' | 'B', excludedPlayerId?: string) {
    const teamScore = team === 'A'
      ? +this.resultForm.get('teamId_a_count')?.value || 0
      : +this.resultForm.get('teamId_b_count')?.value || 0;
    const currentTotalGoals = team === 'A'
      ? this.getTotalGoalCountA()
      : this.getTotalGoalCountB();
    let selectedPlayers = team === 'A'
      ? this.resultForm.get('teamId_a_goalMaker')?.value || []
      : this.resultForm.get('teamId_b_goalMaker')?.value || [];

    // If a player was just deselected, exclude them from the selected players list
    // This ensures real-time updates even if form value hasn't propagated yet
    if (excludedPlayerId) {
      selectedPlayers = selectedPlayers.filter((p: any) => {
        const pid = p._id || p;
        return pid !== excludedPlayerId;
      });
    }

    const selectedPlayerIds = new Set(selectedPlayers.map((p: any) => p._id || p));
    const players = team === 'A'
      ? (this.sportType === 'volleyball' ? this.team_A_Player_Volleyball : this.team_A_Player)
      : (this.sportType === 'volleyball' ? this.team_B_Player_Volleyball : this.team_B_Player);

    if (!players || !Array.isArray(players)) return;

    // Check if goals exactly equal score - disable ALL unselected options
    const goalsEqualScore = teamScore > 0 && currentTotalGoals === teamScore;

    let disabledStateChanged = false;

    // Mutate objects in place instead of creating new ones to prevent re-renders
    // This avoids creating new array/object references which cause Angular to re-render the entire dropdown
    players.forEach((player: any) => {
      if (!player) return;
      const playerId = player._id || player;
      const isSelected = selectedPlayerIds.has(playerId);
      const previousDisabled = player.disabled;

      // Priority 1: If goals equal score, disable all unselected players
      // This is the highest priority - when goals equal score, unselected players must be disabled
      if (goalsEqualScore) {
        // If goals equal score, only selected players should be enabled
        player.disabled = !isSelected;
      }
      // Priority 2: Check for selectedPlayerWithoutCount rule (prevent multiple selections without count)
      // Only apply this if goals are less than score
      else if (team === 'A' && this.selectedPlayerWithoutCountA) {
        // Only disable other players if the selected player without count is still selected
        const selectedPlayerWithoutCountStillSelected = selectedPlayerIds.has(this.selectedPlayerWithoutCountA);
        if (selectedPlayerWithoutCountStillSelected && selectedPlayers.length > 0) {
          // Check if this player already has a value (goal count > 0)
          const playerGoalCount = this.teamAGoalMakerCounts.get(playerId) || 0;
          const hasValue = playerGoalCount > 0;

          // Only disable if:
          // 1. This is not the selected player without count
          // 2. This player doesn't have a value (goal count = 0)
          // Players with values should remain enabled
          if (playerId === this.selectedPlayerWithoutCountA) {
            // The selected player without count should be enabled
            player.disabled = false;
          } else if (hasValue) {
            // Player has a value, keep it enabled
            player.disabled = false;
          } else {
            // Player doesn't have a value, disable it
            player.disabled = true;
          }
        } else {
          // Selected player was deselected or no players selected, clear the flag and enable all
          if (!selectedPlayerWithoutCountStillSelected) {
            this.selectedPlayerWithoutCountA = null;
          }
          player.disabled = false;
        }
      } else if (team === 'B' && this.selectedPlayerWithoutCountB) {
        // Only disable other players if the selected player without count is still selected
        const selectedPlayerWithoutCountStillSelected = selectedPlayerIds.has(this.selectedPlayerWithoutCountB);
        if (selectedPlayerWithoutCountStillSelected && selectedPlayers.length > 0) {
          // Check if this player already has a value (goal count > 0)
          const playerGoalCount = this.teamBGoalMakerCounts.get(playerId) || 0;
          const hasValue = playerGoalCount > 0;

          // Only disable if:
          // 1. This is not the selected player without count
          // 2. This player doesn't have a value (goal count = 0)
          // Players with values should remain enabled
          if (playerId === this.selectedPlayerWithoutCountB) {
            // The selected player without count should be enabled
            player.disabled = false;
          } else if (hasValue) {
            // Player has a value, keep it enabled
            player.disabled = false;
          } else {
            // Player doesn't have a value, disable it
            player.disabled = true;
          }
        } else {
          // Selected player was deselected or no players selected, clear the flag and enable all
          if (!selectedPlayerWithoutCountStillSelected) {
            this.selectedPlayerWithoutCountB = null;
          }
          player.disabled = false;
        }
      }
      // Priority 3: Enable all players if goals are less than score and no other restrictions
      else {
        player.disabled = false;
      }

      // Track if any disabled state actually changed
      if (previousDisabled !== player.disabled) {
        disabledStateChanged = true;
      }
    });

    // Only trigger change detection if disabled state actually changed
    // Use markForCheck instead of detectChanges to prevent blinking
    // This marks the component for check without immediately triggering change detection
    if (disabledStateChanged) {
      // Use requestAnimationFrame to batch the change detection with the next render cycle
      // This prevents the dropdown from blinking
      requestAnimationFrame(() => {
        this.cdr.markForCheck();

        // Re-inject input fields after updating to ensure they don't get lost
        // Use debounce to prevent blinking
        if (this.injectInputFieldsTimeout) {
          clearTimeout(this.injectInputFieldsTimeout);
        }
        this.injectInputFieldsTimeout = setTimeout(() => {
          if (!this.isInjectingInputFields) {
            this.isInjectingInputFields = true;
            requestAnimationFrame(() => {
              this.injectInputFieldsIntoDropdown();
              setTimeout(() => {
                this.isInjectingInputFields = false;
              }, 60);
            });
          }
        }, 150);
      });
    }

    // Ensure all input fields for selected players remain enabled and visible
    // Also apply cursor styles to disabled items
    setTimeout(() => {
      const goalMakerDropdowns = document.querySelectorAll(`.goal-maker-with-count .multiselect-dropdown`);
      goalMakerDropdowns.forEach((multiselectDropdown: any) => {
        // Improved form control detection - same logic as injectInputFieldsIntoDropdown
        let formControl: any = null;
        const targetFormControlName = `teamId_${team.toLowerCase()}_goalMaker`;

        // Try multiple ways to find the form control
        const closestForm = multiselectDropdown.closest('form');
        if (closestForm) {
          formControl = closestForm.querySelector(`[formcontrolname="${targetFormControlName}"]`);
        }

        if (!formControl) {
          const parentContainer = multiselectDropdown.closest('.goal-maker-with-count');
          if (parentContainer) {
            formControl = parentContainer.querySelector(`[formcontrolname="${targetFormControlName}"]`);
          }
        }

        if (!formControl) {
          // Try direct query
          formControl = document.querySelector(`[formcontrolname="${targetFormControlName}"]`);
          // Verify it's the right dropdown
          if (formControl) {
            const controlDropdown = formControl.closest('.goal-maker-with-count')?.querySelector('.multiselect-dropdown');
            if (controlDropdown !== multiselectDropdown) {
              formControl = null;
            }
          }
        }

        if (!formControl) return;

        const dropdownList = multiselectDropdown.querySelector('.dropdown-list');
        if (!dropdownList) return;

        // Update input fields
        const inputFields = dropdownList.querySelectorAll('.goal-count-input-inline');
        inputFields.forEach((input: any) => {
          if (input) {
            input.disabled = false; // Always keep input fields enabled
            // Ensure input field container is visible
            const container = input.closest('.goal-count-input-inline-container');
            if (container) {
              container.style.display = 'flex'; // Ensure container is visible
            }
          }
        });

        // Apply cursor styles to disabled items based on player disabled state
        const listItems = dropdownList.querySelectorAll('.multiselect-item-checkbox');
        const currentPlayers = team === 'A'
          ? (this.sportType === 'volleyball' ? this.team_A_Player_Volleyball : this.team_A_Player)
          : (this.sportType === 'volleyball' ? this.team_B_Player_Volleyball : this.team_B_Player);

        listItems.forEach((item: any) => {
          const checkbox = item.querySelector('input[type="checkbox"]');
          if (!checkbox) return;

          // Find the player for this item
          // Try to get player ID from checkbox value or data attribute
          let player: any = null;
          const checkboxValue = checkbox.value || checkbox.getAttribute('value');
          if (checkboxValue) {
            player = currentPlayers?.find((p: any) => {
              const playerId = p._id || p;
              return String(playerId) === String(checkboxValue);
            });
          }

          // If not found by value, try matching by text (excluding input field text)
          if (!player) {
            const labelElement = item.querySelector('div') || item;
            const labelText = labelElement.textContent?.trim() || '';
            // Remove input field value from text if present
            const cleanText = labelText.replace(/\d+/g, '').trim();
            player = this.findPlayerByName(cleanText, team === 'A');
          }

          // Check if player is disabled from the data model
          const isPlayerDisabled = player && player.disabled === true;

          // Always reset checkbox state first, then apply disabled state if needed
          // This ensures checkboxes are properly enabled when player.disabled changes
          if (isPlayerDisabled) {
            // Apply not-allowed cursor to disabled items
            item.style.cursor = 'not-allowed';
            item.style.pointerEvents = 'none';
            item.style.opacity = '0.6';
            item.classList.add('disabled-item');
            if (checkbox.parentElement) {
              checkbox.parentElement.style.cursor = 'not-allowed';
              checkbox.parentElement.style.pointerEvents = 'none';
            }
            // Ensure checkbox is disabled
            checkbox.disabled = true;
            checkbox.style.pointerEvents = 'none';

            // Prevent click events on disabled items - use a unique identifier for the handler
            // Store the handler on the element so we can remove it later
            if (!item._preventClickHandler) {
              item._preventClickHandler = (e: any) => {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                return false;
              };
            }

            // Remove old listeners first (in case they exist)
            item.removeEventListener('click', item._preventClickHandler, true);
            checkbox.removeEventListener('click', item._preventClickHandler, true);
            item.removeEventListener('mousedown', item._preventClickHandler, true);
            checkbox.removeEventListener('mousedown', item._preventClickHandler, true);

            // Add new listeners
            item.addEventListener('click', item._preventClickHandler, true);
            checkbox.addEventListener('click', item._preventClickHandler, true);
            item.addEventListener('mousedown', item._preventClickHandler, true);
            checkbox.addEventListener('mousedown', item._preventClickHandler, true);

            // Also set onclick as backup
            item.onclick = item._preventClickHandler;
            checkbox.onclick = item._preventClickHandler;
          } else {
            // Reset styles for enabled items - CRITICAL: Always enable when player.disabled is false
            item.style.cursor = 'pointer';
            item.style.pointerEvents = 'auto';
            item.style.opacity = '1';
            item.classList.remove('disabled-item');
            if (checkbox.parentElement) {
              checkbox.parentElement.style.cursor = 'pointer';
              checkbox.parentElement.style.pointerEvents = 'auto';
            }

            // CRITICAL: Always enable checkbox when player is not disabled
            checkbox.disabled = false;
            checkbox.style.pointerEvents = 'auto';
            checkbox.removeAttribute('disabled'); // Remove disabled attribute completely

            // Remove click prevention - use stored handler if it exists
            if (item._preventClickHandler) {
              item.removeEventListener('click', item._preventClickHandler, true);
              checkbox.removeEventListener('click', item._preventClickHandler, true);
              item.removeEventListener('mousedown', item._preventClickHandler, true);
              checkbox.removeEventListener('mousedown', item._preventClickHandler, true);
              delete item._preventClickHandler;
            }

            // Clear onclick handlers
            item.onclick = null;
            checkbox.onclick = null;

            // Force enable by removing disabled attribute and ensuring pointer events work
            checkbox.setAttribute('aria-disabled', 'false');
          }
        });
      });
    }, 0);
  }

  // Check if a player in team A dropdown should be disabled
  isPlayerDisabledA(player: any): boolean {
    const playerId = player?._id || player;

    if (this.selectedPlayerWithoutCountA) {
      // Check if this player already has a value (goal count > 0)
      const playerGoalCount = this.teamAGoalMakerCounts.get(playerId) || 0;
      const hasValue = playerGoalCount > 0;

      // Only disable if:
      // 1. This is not the selected player without count
      // 2. This player doesn't have a value (goal count = 0)
      // Players with values should remain enabled
      if (playerId === this.selectedPlayerWithoutCountA) {
        return false; // The selected player without count should be enabled
      } else if (hasValue) {
        return false; // Player has a value, keep it enabled
      } else {
        return true; // Player doesn't have a value, disable it
      }
    }

    // Check if total goals equal team score - disable unselected players
    const teamAScore = +this.resultForm.get('teamId_a_count')?.value || 0;
    const currentTotalGoals = this.getTotalGoalCountA();
    if (teamAScore > 0 && currentTotalGoals === teamAScore) {
      const selectedPlayers = this.resultForm.get('teamId_a_goalMaker')?.value || [];
      const selectedPlayerIds = new Set(selectedPlayers.map((p: any) => p._id || p));
      // Disable if player is not selected
      return !selectedPlayerIds.has(playerId);
    }

    return false;
  }

  // Check if a player in team B dropdown should be disabled
  isPlayerDisabledB(player: any): boolean {
    const playerId = player?._id || player;

    if (this.selectedPlayerWithoutCountB) {
      // Check if this player already has a value (goal count > 0)
      const playerGoalCount = this.teamBGoalMakerCounts.get(playerId) || 0;
      const hasValue = playerGoalCount > 0;

      // Only disable if:
      // 1. This is not the selected player without count
      // 2. This player doesn't have a value (goal count = 0)
      // Players with values should remain enabled
      if (playerId === this.selectedPlayerWithoutCountB) {
        return false; // The selected player without count should be enabled
      } else if (hasValue) {
        return false; // Player has a value, keep it enabled
      } else {
        return true; // Player doesn't have a value, disable it
      }
    }

    // Check if total goals equal team score - disable unselected players
    const teamBScore = +this.resultForm.get('teamId_b_count')?.value || 0;
    const currentTotalGoals = this.getTotalGoalCountB();
    if (teamBScore > 0 && currentTotalGoals === teamBScore) {
      const selectedPlayers = this.resultForm.get('teamId_b_goalMaker')?.value || [];
      const selectedPlayerIds = new Set(selectedPlayers.map((p: any) => p._id || p));
      // Disable if player is not selected
      return !selectedPlayerIds.has(playerId);
    }

    return false;
  }




  onTeamAMostGoalMakerSelect(event: any) {
    if (event) {
      this.forVolleyballDisable = false;
      this.mostGoalDisable = true
    }
  }

  onTeamBMostGoalMakerSelect(event: any) {
    if (event) {
      this.forVolleyballDisableB = false;
      this.mostGoalDisableB = true;
    }
  }

  /**
   * Get text direction for team name based on content
   */
  getTeamNameDirection(teamData: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamData) return 'auto';

    const teamName = teamData?.name;
    if (!teamName) {
      // Fallback: check if school has Arabic name
      const schoolInfo = teamData?.school_a_Info || teamData?.school_b_Info || teamData?.schoolId || teamData?.schoolDetail;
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
    const schoolInfo = teamData?.school_a_Info || teamData?.school_b_Info || teamData?.schoolId || teamData?.schoolDetail;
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
   * Get team expansion key (unique identifier for each team name instance)
   */
  getTeamExpansionKey(teamId: string, teamPosition: 'a' | 'b' | 'winner'): string {
    return `${teamId}_${teamPosition}`;
  }

  /**
   * Get team name display with truncation and expandable ellipsis
   */
  getTeamNameDisplay(teamId: string, teamPosition: 'a' | 'b' | 'winner', teamName: string | null | undefined, maxLength: number = 40): string {
    if (!teamName) return '--';

    const fullName = this.api.fixTeamName(teamName);
    const expansionKey = this.getTeamExpansionKey(teamId || 'default', teamPosition);
    const isExpanded = this.expandedTeamNames.has(expansionKey);

    if (isExpanded || fullName.length <= maxLength) {
      return fullName;
    }

    // Show first part of name and put ellipsis at the end (left side for RTL)
    const truncated = fullName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(255,255,255,0.7); cursor: pointer; text-decoration: underline; display: inline-block;">...</span>';
  }

  /**
   * Toggle team name expansion
   */
  toggleTeamNameExpansion(teamId: string, teamPosition: 'a' | 'b' | 'winner', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getTeamExpansionKey(teamId || 'default', teamPosition);

    if (this.expandedTeamNames.has(expansionKey)) {
      this.expandedTeamNames.delete(expansionKey);
    } else {
      this.expandedTeamNames.add(expansionKey);
    }
    this.cdr.detectChanges();
  }

  /**
   * Check if team name is expanded
   */
  isTeamNameExpanded(teamId: string, teamPosition: 'a' | 'b' | 'winner'): boolean {
    const expansionKey = this.getTeamExpansionKey(teamId || 'default', teamPosition);
    return this.expandedTeamNames.has(expansionKey);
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


  ngDoCheck(): void {
    if (this.showKnockoutSelectWinnerDropdown()) {
      const wantLen = this.getKnockoutSelectWinnerOptions().length;
      if (this.knockoutSelectWinnerOptions.length !== wantLen) {
        this.updateKnockoutSelectWinnerOptions();
      }
    }
  }

  ngOnDestroy(): void {
    // Clean up listeners/observers/timeouts to avoid leaks and repeated triggers
    if (this.dropdownClickListener) {
      document.removeEventListener('click', this.dropdownClickListener as any, true);
      this.dropdownClickListener = undefined;
    }
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = undefined;
    }
    if (this.injectInputFieldsTimeout) {
      clearTimeout(this.injectInputFieldsTimeout);
      this.injectInputFieldsTimeout = null;
    }
  }

}