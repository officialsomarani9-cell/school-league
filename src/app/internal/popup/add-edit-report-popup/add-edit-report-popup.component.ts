import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray, AbstractControl, ValidationErrors } from '@angular/forms';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
declare var jQuery: any;

@Component({
    selector: 'app-add-edit-report-popup',
    templateUrl: './add-edit-report-popup.component.html',
    styleUrls: ['./add-edit-report-popup.component.css']
})
export class AddEditReportPopupComponent {

    @Input() matchData: any;
    @Input() viewMode: boolean | null = null;
    @Output() matchPlayedChange: EventEmitter<boolean> = new EventEmitter<boolean>();
    @Output() submitNotPlayed: EventEmitter<{ reason: string }> = new EventEmitter<{ reason: string }>();
    @Output() openAddScorer: EventEmitter<'A' | 'B'> = new EventEmitter<'A' | 'B'>();
    @Output() openAddCard: EventEmitter<'A' | 'B'> = new EventEmitter<'A' | 'B'>();
    @Output() submitPlayedReport: EventEmitter<any> = new EventEmitter<any>();
    @Output() reportSubmitted: EventEmitter<{ roleType: 'sela_co' | 'technical_co' }> = new EventEmitter<{ roleType: 'sela_co' | 'technical_co' }>();
    @Output() reportDeleted: EventEmitter<{ roleType: 'sela_co' | 'technical_co' }> = new EventEmitter<{ roleType: 'sela_co' | 'technical_co' }>();
    addEditReportForm: FormGroup;
    addEditReportRCFormStep1: FormGroup;
    addEditReportRCFormStep2: FormGroup;
    addEditReportRCFormStep3: FormGroup;
    profileData: any;
    viewMatchReportResultData: any;
    playerAScoreSettings: any = {};
    playerBScoreSettings: any = {};
    playerACardSettings: any = {};
    playerBCardSettings: any = {};
    refereeDropdownSettings: any = {};
    // FTC-specific referee dropdown settings (separate to avoid impacting RC)
    refereeDropdownSettingsFtc: any = {};
    playerACardTypeSettings: any = {};
    playerBCardTypeSettings: any = {};
    cardTypeOptions: any[] = [];
    teamMatchDataSettings: any = {};
    teamMatchData: any[] = [];
    // Pending selections to resolve after async data loads
    private pendingMomId: string | null = null;
    private pendingPlayerIds: {
        aScorer: string | null;
        bScorer: string | null;
        aCard: string | null;
        bCard: string | null;
    } = { aScorer: null, bScorer: null, aCard: null, bCard: null };
    // When report contains referee IDs before options load, keep them here
    private pendingRcRefereeIds: string[] = [];
    private pendingFtcRefereeIds: string[] = [];
    userData: any;
    selectedPlayed: boolean | null = null;
    notPlayedReason: 'A' | 'B' | 'Both' | 'Other' | null = null;
    otherReasonText: string = '';
    // Yes-case state
    actualStartTime: string = '';
    teamAGoals: number | null = 0;
    teamBGoals: number | null = 0;
    referee1: string = '';
    referee2: string = '';
    referee3: string = '';
    manOfTheMatch: string = '';
    // Radio for filtering MOM dropdown
    selectedMomTeam: 'A' | 'B' | null = null;
    supplementaryReport: boolean | null = null;
    otherNotes: string = '';
    // Disable download button briefly after click
    isDownloadDisabled: boolean = false;
    // Disable submit buttons immediately on click (prevent double submit)
    isSubmittingFtc: boolean = false;
    isSubmittingNotPlayed: boolean = false;
    isSubmittingRc: boolean = false;
    // FTC (technical_co) specific collections
    refereesOptions: any[] = [];
    refreesCount: number = 0;
    teamAPlayers: any[] = [];
    teamBPlayers: any[] = [];
    // Scorers rows for dynamic goals count. First row is backed by reactive controls.
    // Additional rows use local model bindings (playerSel, jerseyNo, minute).
    teamAScorers: any[] = [];
    teamBScorers: any[] = [];
    teamACards: Array<{ playerId: string | null; jerseyNo?: string; type: 'Yellow' | 'Red' | null }> = [];
    teamBCards: Array<{ playerId: string | null; jerseyNo?: string; type: 'Yellow' | 'Red' | null }> = [];
    // RC (sela_co) specific multi-step state
    rcStep: 1 | 2 | 3 = 1;
    rcMatchResult: 'A' | 'B' | 'Draw' | null = null;
    // Step 2 - Field Readiness
    frOfficialBallUsed: boolean | null = null;
    frOfficialUniformUsed: boolean | null = null;
    frWaterAvailable: boolean | null = null;
    frBoardFlagsAvailable: boolean | null = null;
    frRefereesCommittedUniform: boolean | null = null;
    frMedicPresent: boolean | null = null;
    frMediaCoordinatorPresent: boolean | null = null;
    frScoutPresent: boolean | null = null;
    // Step 3 - Personnel & names
    prFieldCoordinatorPresent: boolean | null = null;
    prTechnicalCoordinatorPresent: boolean | null = null;
    prGuardPresent: boolean | null = null;
    prWorkerPresent: boolean | null = null;
    nameScout: string = '';
    nameMedic: string = '';
    nameReferee1: string = '';
    nameReferee2: string = '';
    nameReferee3: string = '';
    crowdCount: number | null = null;
    rcOtherNotes: string = '';
    educationAdmiId: any = null;

    // Validator: require at least one selection in multi-select controls
    atLeastOneSelected = (control: AbstractControl): ValidationErrors | null => {
        const value = control.value;
        if (Array.isArray(value) && value.length > 0) {
            return null;
        }
        return { required: true };
    };

    constructor(
        public api: AuthService,
        private storageService: StorageService,
        private fb: FormBuilder
    ) {
        // FormGroup for FTC scorers
        this.addEditReportForm = this.fb.group({
            // FOR FTC FORM IF WE SELECT YES
            actualStartTime: ['', Validators.required],
            teamId_a_goal_score: [0, Validators.required],
            teamId_a_goalMaker: [[], Validators.required],
            teamId_a_jersey_number: ['', Validators.required],
            teamId_a_goal_minute: ['', Validators.required],
            teamId_a_player_card: [''],
            teamId_a_jersey_number_card: [''],
            teamId_a_card_type: [''],
            teamId_a_cards_extra: this.fb.array([]),
            teamId_b_goal_score: [0, Validators.required],
            teamId_b_goalMaker: [[], Validators.required],
            teamId_b_jersey_number: ['', Validators.required],
            teamId_b_goal_minute: ['', Validators.required],
            teamId_b_player_card: [''],
            teamId_b_jersey_number_card: [''],
            teamId_b_card_type: [''],
            teamId_b_cards_extra: this.fb.array([]),
            referees: [[]],
            manOfTheMatch: [[], Validators.required],
            otherNotes: [''],
            supplementaryReport: [null, Validators.required],
            // FOR NOT PLAYED FORM IF WE SELECT NO
            notPlayedReason: [''],
            teamAWithdraw: [''],
            teamBWithdraw: [''],
            withdrawBoth: [''],
            other: [''],
            otherReason: ['', Validators.required],


        });
        this.addEditReportRCFormStep1 = this.fb.group({
            matchResultType: ['', Validators.required],
            teamA: ['', Validators.required],
            teamB: ['', Validators.required],
        });
        this.addEditReportRCFormStep2 = this.fb.group({
            officialBall: [''],
            officialUniform: [''],
            waterAvailable: [''],
            boardAndFlags: [''],
            refereesUniform: [''],
            medicPresent: [''],
            mediaCoordinatorPresent: [''],
            scoutPresent: [''],
        });
        this.addEditReportRCFormStep3 = this.fb.group({
            fieldCoordinator: ['', Validators.required],
            fieldTechnicalCoordinator: ['', Validators.required],
            guard: ['', Validators.required],
            worker: ['', Validators.required],
            scoutName: [''],
            medicName: ['', Validators.required],
            referees: [[], [this.atLeastOneSelected]],
            crowdCount: ['', Validators.required],
            otherNotes: ['', Validators.required],
        });

        this.userData = this.storageService.getUser();
        this.playerAScoreSettings = {
            singleSelection: true,
            idField: '_id',
            textField: this.api.currentLanguage == 'en' ? 'fullName' : 'arabicFullName',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
        };
        this.playerBScoreSettings = {
            singleSelection: true,
            idField: '_id',
            textField: this.api.currentLanguage == 'en' ? 'fullName' : 'arabicFullName',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
        };
        this.playerACardSettings = {
            singleSelection: true,
            idField: '_id',
            textField: this.api.currentLanguage == 'en' ? 'fullName' : 'arabicFullName',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
        };
        this.playerBCardSettings = {
            singleSelection: true,
            idField: '_id',
            textField: this.api.currentLanguage == 'en' ? 'fullName' : 'arabicFullName',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
        };
        this.refereeDropdownSettings = {
            singleSelection: false,
            idField: '_id',
            textField: this.api.currentLanguage == 'en' ? 'fullName' : 'fullNameArabic',
            // selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
            // unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
            selectAllText: false,
            unSelectAllText: false,
            enableCheckAll: false,
            itemsShowLimit: 2,
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
        };
        // // Initialize FTC-specific settings (defaults; will be refined in ngOnInit/onMatchPlayed)
        // this.initFtcRefereeSettings();
        this.playerACardTypeSettings = {
            singleSelection: true,
            idField: '_id',
            textField: 'name',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
        };
        this.playerBCardTypeSettings = {
            singleSelection: true,
            idField: '_id',
            textField: 'name',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
        };

        // FOR RC MATCH RESULT
        this.teamMatchDataSettings = {
            singleSelection: true,
            idField: '_id',
            textField: 'name',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
        };

        // Keep FTC referees selection within required bounds by sport
        this.addEditReportForm.get('referees')?.valueChanges.subscribe(() => {
            this.enforceFtcRefereeLimit();
        });

        this.addEditReportForm.get('manOfTheMatch')?.valueChanges.subscribe((arr: any[]) => {
            const sel = Array.isArray(arr) ? arr[0] : null;
            this.manOfTheMatch = this.extractPlayerLabel(sel);
        });
        // Mirror not played reason and other reason to existing fields used in submit
        this.addEditReportForm.get('notPlayedReason')?.valueChanges.subscribe((val: 'A' | 'B' | 'Both' | 'Other' | '') => {
            this.notPlayedReason = (val as any) || null;
        });
        this.addEditReportForm.get('otherReason')?.valueChanges.subscribe((val: string) => {
            this.otherReasonText = (val || '');
        });
        // Keep RC referees selection within required bounds by count/sport
        this.addEditReportRCFormStep3.get('referees')?.valueChanges.subscribe(() => {
            this.enforceRcRefereeLimit();
        });
    }
    profileGender: any[] = [];
    ngAfterViewInit() {
        // Profile data
        this.api.getData(this.api.apiUrl.profile, {}).subscribe((res: any) => {
            this.profileData = res.data;
            this.profileGender.push(this.profileData?.gender);
            // Re-evaluate view mode once profile/role is known
            this.updateViewModeAccordingToSubmitFlags();
            // Prepare FTC referee settings based on role/sport
            this.initFtcRefereeSettings();
            // Load referees options
            this.getRefreeData();
        })
    }

    // Configure FTC referee dropdown limits by role and sportType, and hide Select All
    private initFtcRefereeSettings(): void {
        const sport = (this.matchData?.sportType || this.matchData?.leagueInfo?.sportType || 'football')
            .toString()
            .toLowerCase();
        const countLimit = Number(this.refreesCount || 0);
        const base = {
            idField: '_id',
            textField: this.api.currentLanguage == 'en' ? 'fullName' : 'fullNameArabic',
            itemsShowLimit: 2,
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
            enableCheckAll: false
        } as any;
        if (this.isTechnicalCoRole) {
            if (countLimit > 0) {
                // Use dynamic count when available
                this.refereeDropdownSettingsFtc = { ...base, singleSelection: countLimit === 1, limitSelection: countLimit };
            } else {
                // Fallback to legacy sport-based behavior
                if (sport === 'football') {
                    // Football: only 1 referee selectable
                    this.refereeDropdownSettingsFtc = { ...base, singleSelection: true, limitSelection: 1 };
                } else {
                    // Other sports: up to 2 referees
                    this.refereeDropdownSettingsFtc = { ...base, singleSelection: false, limitSelection: 2 };
                }
            }
        } else {
            // Non-FTC usage fallback (keep multi without select all)
            this.refereeDropdownSettingsFtc = { ...base, singleSelection: false };
        }
    }
    // Configure RC referee dropdown limits by role and sportType, and hide Select All
    private initRcRefereeSettings(): void {
        const sport = (this.matchData?.sportType || this.matchData?.leagueInfo?.sportType || 'football')
            .toString()
            .toLowerCase();
        const countLimit = Number(this.refreesCount || 0);
        const base = {
            idField: '_id',
            textField: this.api.currentLanguage == 'en' ? 'fullName' : 'fullNameArabic',
            itemsShowLimit: 2,
            allowSearchFilter: true,
            disabledField: 'disabled',
            searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
            enableCheckAll: false
        } as any;
        if (this.isSelaCoRole) {
            if (countLimit > 0) {
                this.refereeDropdownSettings = { ...base, singleSelection: countLimit === 1, limitSelection: countLimit };
            } else {
                if (sport === 'football') {
                    this.refereeDropdownSettings = { ...base, singleSelection: true, limitSelection: 1 };
                } else {
                    this.refereeDropdownSettings = { ...base, singleSelection: false, limitSelection: 2 };
                }
            }
        } else {
            // Non-RC fallback: preserve multi without select all
            this.refereeDropdownSettings = { ...base, singleSelection: false };
        }
    }

    // When user reaches limit, disable all unselected options; re-enable otherwise
    private enforceFtcRefereeLimit(): void {
        try {
            if (!this.isTechnicalCoRole || !Array.isArray(this.refereesOptions)) return;
            const sport = (this.matchData?.sportType || this.matchData?.leagueInfo?.sportType || 'football')
                .toString()
                .toLowerCase();
            const dynamicLimit = Number(this.refreesCount || 0);
            const limit = dynamicLimit > 0 ? dynamicLimit : (sport === 'football' ? 1 : 2);
            const selectedIds = this.getSelectedIds(this.addEditReportForm.get('referees')?.value || []);
            const reached = selectedIds.length >= limit;
            // Only disable unselected when limit reached
            const updated = this.refereesOptions.map((r: any) => {
                const id = r?._id || r?.id;
                const isSelected = selectedIds.includes(id);
                return { ...r, disabled: reached ? !isSelected : false };
            });
            this.refereesOptions = updated;
        } catch { /* ignore */ }
    }
    // RC: When user reaches limit, disable all unselected options; re-enable otherwise
    private enforceRcRefereeLimit(): void {
        try {
            if (!this.isSelaCoRole || !Array.isArray(this.refereesOptions)) return;
            const sport = (this.matchData?.sportType || this.matchData?.leagueInfo?.sportType || 'football')
                .toString()
                .toLowerCase();
            const dynamicLimit = Number(this.refreesCount || 0);
            const limit = dynamicLimit > 0 ? dynamicLimit : (sport === 'football' ? 1 : 2);
            const selectedIds = this.getSelectedIds(this.addEditReportRCFormStep3.get('referees')?.value || []);
            const reached = selectedIds.length >= limit;
            const updated = this.refereesOptions.map((r: any) => {
                const id = r?._id || r?.id;
                const isSelected = selectedIds.includes(id);
                return { ...r, disabled: reached ? !isSelected : false };
            });
            this.refereesOptions = updated;
        } catch { /* ignore */ }
    }

    ngOnInit() {

        const authUserStr = localStorage.getItem('auth-user');
        this.educationAdmiId = JSON.parse(authUserStr || '{}').educationAdminId;
        // Initialize translated static dropdown options
        this.cardTypeOptions = [
            { _id: 'yellow', name: this.api.translate.instant('MATCH_REPORT.YELLOW') },
            { _id: 'red', name: this.api.translate.instant('MATCH_REPORT.RED') }
        ];
        this.teamMatchData = [
            // { _id: 'teamAWin', name: this.api.translate.instant('MATCH_REPORT.TEAM_A_WIN') },
            // { _id: 'teamBWin', name: this.api.translate.instant('MATCH_REPORT.TEAM_B_WIN') },
            { _id: 'teamAWin', name: this.matchData?.teamId_a_Info?.name + ' ' + this.api.translate.instant('MATCH_REPORT.WIN') },
            { _id: 'teamBWin', name: this.matchData?.teamId_b_Info?.name + ' ' + this.api.translate.instant('MATCH_REPORT.WIN') },
            { _id: 'draw', name: this.api.translate.instant('MATCH_REPORT.DRAW') }
        ];
        if (this.matchData?._id || this.matchData?.id) {
            this.getgetMatchReportResultDataById();
        }
        // Initialize view/edit state according to submit flags
        this.updateViewModeAccordingToSubmitFlags();
        // Ensure FTC referee settings reflect current context
        // this.initFtcRefereeSettings();

        this.addEditReportForm.get('teamId_a_goal_score')?.valueChanges.subscribe((val: any) => {
            this.onGoalsChanged(val, 'A');
        });
        this.addEditReportForm.get('teamId_b_goal_score')?.valueChanges.subscribe((val: any) => {
            this.onGoalsChanged(val, 'B');
        });


    }
    ngOnChanges() {
        this.updateViewModeAccordingToSubmitFlags();
    }

    // Configure FTC referee dropdown limits by role and sportType, and hide Select All
    // private initFtcRefereeSettings(): void {
    //     const isFtc = this.isTechnicalCoRole;
    //     const sport = (this.matchData?.sportType || '').toString().toLowerCase();
    //     const base = {
    //         idField: '_id',
    //         textField: this.api.currentLanguage == 'en' ? 'fullName' : 'fullNameArabic',
    //         itemsShowLimit: 2,
    //         allowSearchFilter: true,
    //         disabledField: 'disabled',
    //         searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
    //         enableCheckAll: false
    //     } as any;
    //     if (isFtc) {
    //         if (sport === 'football') {
    //             // Football: only 1 referee selectable
    //             this.refereeDropdownSettingsFtc = { ...base, singleSelection: true, limitSelection: 1 ,
    //                 idField: '_id',
    //         textField: this.api.currentLanguage == 'en' ? 'fullName' : 'fullNameArabic',
    //         allowSearchFilter: true,
    //         disabledField: 'disabled',
    //         searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
    //             };
    //         } else {
    //             // Other sports: up to 2 referees
    //             this.refereeDropdownSettingsFtc = { ...base, singleSelection: false, limitSelection: 2 ,
    //                 idField: '_id',
    //         textField: this.api.currentLanguage == 'en' ? 'fullName' : 'fullNameArabic',
    //         allowSearchFilter: true,
    //         disabledField: 'disabled',
    //         searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
    //             };
    //         }
    //     } else {
    //         // Non-FTC usage fallback (keep multi without select all)
    //         this.refereeDropdownSettingsFtc = { ...base, singleSelection: false,
    //             idField: '_id',
    //         textField: this.api.currentLanguage == 'en' ? 'fullName' : 'fullNameArabic',
    //         allowSearchFilter: true,
    //         disabledField: 'disabled',
    //         searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث'
    //          };
    //     }
    // }

    private emitSubmitAndFlag(roleType: 'sela_co' | 'technical_co') {
        // Optimistically update local flags so parent and list reflect immediately
        if (roleType === 'sela_co') {
            if (this.matchData) {
                this.matchData.sela_co_report_submit = true;
            }
        } else {
            if (this.matchData) {
                this.matchData.technical_co_report_submit = true;
            }
        }
        this.reportSubmitted.emit({ roleType });
    }

    // Build referee option objects from IDs using loaded options
    private buildRefereesFromIds(ids: string[]): any[] {
        if (!Array.isArray(ids) || !Array.isArray(this.refereesOptions)) return [];
        const byId = new Map<string, any>();
        for (const r of this.refereesOptions) {
            const key = r?._id || r?.id || r?.userId;
            if (key) byId.set(key, r);
        }
        return ids
            .map((id: any) => {
                const key = typeof id === 'string' ? id : (id?._id || id?.id);
                const found = key ? byId.get(key) : null;
                return found ? found : (key ? { _id: key } : null);
            })
            .filter((v: any) => !!v);
    }

    // Apply pending referee selections to the appropriate form once options are available
    private applyPendingReferees() {
        // FTC form
        if (this.pendingFtcRefereeIds.length) {
            const objs = this.buildRefereesFromIds(this.pendingFtcRefereeIds);
            this.addEditReportForm.get('referees')?.setValue(objs);
        }
        // RC step 3 form
        if (this.pendingRcRefereeIds.length) {
            const objs = this.buildRefereesFromIds(this.pendingRcRefereeIds);
            this.addEditReportRCFormStep3.get('referees')?.setValue(objs);
            this.enforceRcRefereeLimit();
        }
    }

    private msToTimeInput(ms: number): string {
        if (typeof ms !== 'number' || isNaN(ms) || ms < 0) return '';
        const totalMinutes = Math.floor(ms / 60000);
        const hours = Math.floor(totalMinutes / 60) % 24;
        const minutes = totalMinutes % 60;
        const hh = String(hours).padStart(2, '0');
        const mm = String(minutes).padStart(2, '0');
        return `${hh}:${mm}`;
    }

    private hydratePlayedTechnicalReport(report: any) {
        const ftc = this.addEditReportForm;

        // Actual start time
        if (report?.actualStartTime != null) {
            if (typeof report.actualStartTime === 'number') {
                ftc.get('actualStartTime')?.setValue(this.msToTimeInput(report.actualStartTime));
            } else if (typeof report.actualStartTime === 'string') {
                ftc.get('actualStartTime')?.setValue(report.actualStartTime);
            }
        }

        // Goals and scorers (prefill first scorer fields for display)
        const aGoals = Number(report?.goals?.teamA?.totalGoals || 0);
        const bGoals = Number(report?.goals?.teamB?.totalGoals || 0);
        ftc.get('teamId_a_goal_score')?.setValue(aGoals);
        ftc.get('teamId_b_goal_score')?.setValue(bGoals);

        // Ensure scorer rows reflect saved totals for view/edit rendering
        this.teamAScorers = Array.from({ length: Math.max(0, aGoals) }).map(() => ({
            playerId: null,
            jerseyNo: '',
            minute: null
        }));
        this.teamBScorers = Array.from({ length: Math.max(0, bGoals) }).map(() => ({
            playerId: null,
            jerseyNo: '',
            minute: null
        }));

        const aFirstScorer = (report?.goals?.teamA?.scorers || [])[0];
        if (aFirstScorer) {
            ftc.get('teamId_a_goalMaker')?.setValue([{ _id: aFirstScorer.playerId }]);
            ftc.get('teamId_a_jersey_number')?.setValue(aFirstScorer.jerseyNumber ?? '');
            ftc.get('teamId_a_goal_minute')?.setValue(aFirstScorer.minute ?? '');
            this.pendingPlayerIds.aScorer = aFirstScorer.playerId || null;
        }
        const aRestScorers: any[] = (report?.goals?.teamA?.scorers || []).slice(1);
        if (Array.isArray(aRestScorers) && aRestScorers.length) {
            for (let i = 0; i < aRestScorers.length; i++) {
                const idx = i + 1;
                if (idx < this.teamAScorers.length) {
                    const s = aRestScorers[i] || {};
                    this.teamAScorers[idx] = {
                        ...this.teamAScorers[idx],
                        playerId: s.playerId || null,
                        jerseyNo: s.jerseyNumber ?? '',
                        minute: s.minute ?? null,
                        // Set a placeholder selection; will be enriched once players load
                        playerSel: s.playerId ? [{ _id: s.playerId }] : []
                    };
                }
            }
        }
        const bFirstScorer = (report?.goals?.teamB?.scorers || [])[0];
        if (bFirstScorer) {
            ftc.get('teamId_b_goalMaker')?.setValue([{ _id: bFirstScorer.playerId }]);
            ftc.get('teamId_b_jersey_number')?.setValue(bFirstScorer.jerseyNumber ?? '');
            ftc.get('teamId_b_goal_minute')?.setValue(bFirstScorer.minute ?? '');
            this.pendingPlayerIds.bScorer = bFirstScorer.playerId || null;
        }
        const bRestScorers: any[] = (report?.goals?.teamB?.scorers || []).slice(1);
        if (Array.isArray(bRestScorers) && bRestScorers.length) {
            for (let i = 0; i < bRestScorers.length; i++) {
                const idx = i + 1;
                if (idx < this.teamBScorers.length) {
                    const s = bRestScorers[i] || {};
                    this.teamBScorers[idx] = {
                        ...this.teamBScorers[idx],
                        playerId: s.playerId || null,
                        jerseyNo: s.jerseyNumber ?? '',
                        minute: s.minute ?? null,
                        playerSel: s.playerId ? [{ _id: s.playerId }] : []
                    };
                }
            }
        }

        // Cards
        const aCards: any[] = report?.cards?.teamA || [];
        const bCards: any[] = report?.cards?.teamB || [];

        // Prepare helper to build type object for dropdown
        const toTypeObj = (t: string) => {
            const id = (t || '').toLowerCase();
            return id ? { _id: id, name: this.capitalize(id) } : [];
        };

        // Clear existing extras
        while (this.teamAExtraCardsFA.length) this.teamAExtraCardsFA.removeAt(0);
        while (this.teamBExtraCardsFA.length) this.teamBExtraCardsFA.removeAt(0);

        // Team A cards
        this.teamACards = [];
        if (aCards.length > 0) {
            const first = aCards[0];
            ftc.get('teamId_a_player_card')?.setValue(first?.playerId ? [{ _id: first.playerId }] : []);
            ftc.get('teamId_a_jersey_number_card')?.setValue(first?.jerseyNumber ?? '');
            ftc.get('teamId_a_card_type')?.setValue(first?.cardType ? [toTypeObj(first.cardType)] : []);
            this.pendingPlayerIds.aCard = first?.playerId || null;
            // Extra rows
            for (let i = 1; i < aCards.length; i++) {
                const c = aCards[i];
                this.teamAExtraCardsFA.push(
                    this.fb.group({
                        player: [c?.playerId ? [{ _id: c.playerId }] : [], Validators.required],
                        jersey: [c?.jerseyNumber ?? '', Validators.required],
                        type: [c?.cardType ? [toTypeObj(c.cardType)] : [], Validators.required]
                    })
                );
            }
        } else {
            // Ensure first-row controls are empty
            ftc.get('teamId_a_player_card')?.setValue([]);
            ftc.get('teamId_a_jersey_number_card')?.setValue('');
            ftc.get('teamId_a_card_type')?.setValue([]);
        }
        // Mirror array length for UI rows (hide when viewing and no data)
        {
            const viewing = !!this.viewMode || this.isViewMode;
            const renderLen = viewing ? aCards.length : Math.max(1, aCards.length);
            this.teamACards = Array.from({ length: renderLen }).map(() => ({
                playerId: null,
                jerseyNo: '',
                type: null
            }));
        }

        // Team B cards
        this.teamBCards = [];
        if (bCards.length > 0) {
            const first = bCards[0];
            ftc.get('teamId_b_player_card')?.setValue(first?.playerId ? [{ _id: first.playerId }] : []);
            ftc.get('teamId_b_jersey_number_card')?.setValue(first?.jerseyNumber ?? '');
            ftc.get('teamId_b_card_type')?.setValue(first?.cardType ? [toTypeObj(first.cardType)] : []);
            this.pendingPlayerIds.bCard = first?.playerId || null;
            for (let i = 1; i < bCards.length; i++) {
                const c = bCards[i];
                this.teamBExtraCardsFA.push(
                    this.fb.group({
                        player: [c?.playerId ? [{ _id: c.playerId }] : [], Validators.required],
                        jersey: [c?.jerseyNumber ?? '', Validators.required],
                        type: [c?.cardType ? [toTypeObj(c.cardType)] : [], Validators.required]
                    })
                );
            }
        } else {
            ftc.get('teamId_b_player_card')?.setValue([]);
            ftc.get('teamId_b_jersey_number_card')?.setValue('');
            ftc.get('teamId_b_card_type')?.setValue([]);
        }
        {
            const viewing = !!this.viewMode || this.isViewMode;
            const renderLen = viewing ? bCards.length : Math.max(1, bCards.length);
            this.teamBCards = Array.from({ length: renderLen }).map(() => ({
                playerId: null,
                jerseyNo: '',
                type: null
            }));
        }

        // Referees (multi-select expects array)
        if (Array.isArray(report?.referees)) {
            this.pendingFtcRefereeIds = report.referees.slice();
            ftc.get('referees')?.setValue(this.buildRefereesFromIds(this.pendingFtcRefereeIds));
        }

        // Man of the Match (single-select array)
        if (Array.isArray(report?.manOfTheMatch) && report.manOfTheMatch.length) {
            const momId = report.manOfTheMatch[0];
            this.pendingMomId = momId;
            ftc.get('manOfTheMatch')?.setValue([{ _id: momId }]);
            this.tryResolveMomTeam();
        }

        // Supplementary and Notes
        if (typeof report?.hasSupplementaryReport === 'boolean') {
            this.supplementaryReport = report.hasSupplementaryReport;
            ftc.get('supplementaryReport')?.setValue(report.hasSupplementaryReport);
        }
        if (report?.otherNotes != null) {
            ftc.get('otherNotes')?.setValue(report.otherNotes);
        }
    }

    // Hydrate RC (sela_co) report into the multi-step RC forms
    private hydrateRcReport(report: any) {
        try {
            // Step 1: Match result and goals
            const resultId: string = (report?.matchResultType || '').toString();
            const option =
                this.teamMatchData.find((o: any) => (o?._id || '') === resultId) ||
                (resultId ? { _id: resultId, name: this.capitalize(resultId) } : null);
            this.addEditReportRCFormStep1.patchValue(
                {
                    matchResultType: option ? [option] : [],
                    teamA: Number(report?.goals?.teamA?.totalGoals || 0),
                    teamB: Number(report?.goals?.teamB?.totalGoals || 0)
                },
                { emitEvent: false }
            );

            // Step 2: Field readiness toggles (also mirror to UI booleans for active classes)
            this.frOfficialBallUsed = !!report?.officialBall;
            this.addEditReportRCFormStep2.get('officialBall')?.setValue(this.frOfficialBallUsed);

            this.frOfficialUniformUsed = !!report?.officialUniform;
            this.addEditReportRCFormStep2.get('officialUniform')?.setValue(this.frOfficialUniformUsed);

            this.frWaterAvailable = !!report?.waterAvailable;
            this.addEditReportRCFormStep2.get('waterAvailable')?.setValue(this.frWaterAvailable);

            this.frBoardFlagsAvailable = !!report?.boardAndFlags;
            this.addEditReportRCFormStep2.get('boardAndFlags')?.setValue(this.frBoardFlagsAvailable);

            this.frRefereesCommittedUniform = !!report?.refereesUniform;
            this.addEditReportRCFormStep2.get('refereesUniform')?.setValue(this.frRefereesCommittedUniform);

            this.frMedicPresent = !!report?.medicPresent;
            this.addEditReportRCFormStep2.get('medicPresent')?.setValue(this.frMedicPresent);

            this.frMediaCoordinatorPresent = !!report?.mediaCoordinatorPresent;
            this.addEditReportRCFormStep2.get('mediaCoordinatorPresent')?.setValue(this.frMediaCoordinatorPresent);

            this.frScoutPresent = !!report?.scoutPresent;
            this.addEditReportRCFormStep2.get('scoutPresent')?.setValue(this.frScoutPresent);

            // Step 3: Personnel, names, referees, crowd, notes
            this.prFieldCoordinatorPresent = !!report?.fieldCoordinator;
            this.addEditReportRCFormStep3.get('fieldCoordinator')?.setValue(this.prFieldCoordinatorPresent);

            this.prTechnicalCoordinatorPresent = !!report?.fieldTechnicalCoordinator;
            this.addEditReportRCFormStep3.get('fieldTechnicalCoordinator')?.setValue(this.prTechnicalCoordinatorPresent);

            this.prGuardPresent = !!report?.guard;
            this.addEditReportRCFormStep3.get('guard')?.setValue(this.prGuardPresent);

            this.prWorkerPresent = !!report?.worker;
            this.addEditReportRCFormStep3.get('worker')?.setValue(this.prWorkerPresent);

            this.addEditReportRCFormStep3.get('scoutName')?.setValue((report?.scoutName || '').toString());
            this.addEditReportRCFormStep3.get('medicName')?.setValue((report?.medicName || '').toString());

            const rcIds = Array.isArray(report?.referees) ? report.referees.slice() : [];
            this.pendingRcRefereeIds = rcIds;
            this.addEditReportRCFormStep3.get('referees')?.setValue(this.buildRefereesFromIds(rcIds));

            const crowd = Number(report?.crowdCount || 0);
            this.addEditReportRCFormStep3.get('crowdCount')?.setValue(isNaN(crowd) ? '' : crowd);

            this.addEditReportRCFormStep3.get('otherNotes')?.setValue((report?.otherNotes || '').toString());
        } catch {
            // ignore hydrate errors for RC
        }
    }

    private findPlayerByIdInTeam(teamPlayers: any[], id: string | null): any | null {
        if (!id || !Array.isArray(teamPlayers)) return null;
        return teamPlayers.find((p: any) => (p?._id || p?.id) === id) || null;
    }

    private tryResolveMomTeam() {
        if (!this.pendingMomId) return;
        // If already resolved, skip
        if (this.selectedMomTeam) return;
        const inA = this.findPlayerByIdInTeam(this.teamAPlayers, this.pendingMomId);
        const inB = this.findPlayerByIdInTeam(this.teamBPlayers, this.pendingMomId);
        if (inA) {
            // Do not use onSelectMomTeam here to avoid clearing selection
            this.selectedMomTeam = 'A';
            this.addEditReportForm.get('manOfTheMatch')?.setValue([{ _id: this.pendingMomId, ...inA }]);
        } else if (inB) {
            this.selectedMomTeam = 'B';
            this.addEditReportForm.get('manOfTheMatch')?.setValue([{ _id: this.pendingMomId, ...inB }]);
        }
    }

    private tryResolvePlayerSelections() {
        // Resolve A scorer
        if (this.pendingPlayerIds.aScorer) {
            const pa = this.findPlayerByIdInTeam(this.teamAPlayers, this.pendingPlayerIds.aScorer);
            if (pa) {
                this.addEditReportForm.get('teamId_a_goalMaker')?.setValue([{ _id: this.pendingPlayerIds.aScorer, ...pa }]);
            }
        }
        // Resolve B scorer
        if (this.pendingPlayerIds.bScorer) {
            const pb = this.findPlayerByIdInTeam(this.teamBPlayers, this.pendingPlayerIds.bScorer);
            if (pb) {
                this.addEditReportForm.get('teamId_b_goalMaker')?.setValue([{ _id: this.pendingPlayerIds.bScorer, ...pb }]);
            }
        }
        // Resolve extra Team A scorer rows
        try {
            for (let i = 1; i < this.teamAScorers.length; i++) {
                const row = this.teamAScorers[i] || {};
                const id = this.getFirstSelectedId(row.playerSel || row.playerId || '');
                if (id) {
                    const player = this.findPlayerByIdInTeam(this.teamAPlayers, id);
                    if (player) {
                        this.teamAScorers[i].playerSel = [{ _id: id, ...player }];
                    }
                }
            }
        } catch { /* ignore */ }
        // Resolve extra Team B scorer rows
        try {
            for (let i = 1; i < this.teamBScorers.length; i++) {
                const row = this.teamBScorers[i] || {};
                const id = this.getFirstSelectedId(row.playerSel || row.playerId || '');
                if (id) {
                    const player = this.findPlayerByIdInTeam(this.teamBPlayers, id);
                    if (player) {
                        this.teamBScorers[i].playerSel = [{ _id: id, ...player }];
                    }
                }
            }
        } catch { /* ignore */ }
        // Resolve A first card player
        if (this.pendingPlayerIds.aCard) {
            const ca = this.findPlayerByIdInTeam(this.teamAPlayers, this.pendingPlayerIds.aCard);
            if (ca) {
                this.addEditReportForm.get('teamId_a_player_card')?.setValue([{ _id: this.pendingPlayerIds.aCard, ...ca }]);
            }
        }
        // Resolve B first card player
        if (this.pendingPlayerIds.bCard) {
            const cb = this.findPlayerByIdInTeam(this.teamBPlayers, this.pendingPlayerIds.bCard);
            if (cb) {
                this.addEditReportForm.get('teamId_b_player_card')?.setValue([{ _id: this.pendingPlayerIds.bCard, ...cb }]);
            }
        }
        // Resolve Team A extra card rows
        try {
            const extrasA = this.teamAExtraCardsFA;
            for (let i = 0; i < extrasA.length; i++) {
                const g = extrasA.at(i) as FormGroup;
                const sel = g.get('player')?.value || [];
                const id = Array.isArray(sel) && sel.length ? (sel[0]?._id || sel[0]?.id || sel[0]) : '';
                if (id) {
                    const player = this.findPlayerByIdInTeam(this.teamAPlayers, id);
                    if (player) {
                        g.get('player')?.setValue([{ _id: id, ...player }], { emitEvent: false });
                    }
                }
            }
        } catch { /* ignore */ }
        // Resolve Team B extra card rows
        try {
            const extrasB = this.teamBExtraCardsFA;
            for (let i = 0; i < extrasB.length; i++) {
                const g = extrasB.at(i) as FormGroup;
                const sel = g.get('player')?.value || [];
                const id = Array.isArray(sel) && sel.length ? (sel[0]?._id || sel[0]?.id || sel[0]) : '';
                if (id) {
                    const player = this.findPlayerByIdInTeam(this.teamBPlayers, id);
                    if (player) {
                        g.get('player')?.setValue([{ _id: id, ...player }], { emitEvent: false });
                    }
                }
            }
        } catch { /* ignore */ }
    }

    getRefreeData() {
        let obj: any = {
            role: 'referee',
            sportType: this.matchData?.sportType,
            gender: this.profileGender[0],
            educationAdminId: this.educationAdmiId?._id
        };
        const leagueTypeRaw =
            this.matchData?.leagueType ??
            this.matchData?.league_Info?.leagueType ??
            this.matchData?.leagueInfo?.leagueType;
        const leagueType = (leagueTypeRaw || '').toString().trim().toUpperCase();
        if (leagueType === 'REGIONAL') {
            obj.leagueType = 'REGIONAL';
            obj.educationAdminId = this.educationAdmiId?._id;
        }
        if (leagueType === 'ELITE') {
            obj.leagueType = 'ELITE';
        }

        this.api.getData(this.api.apiUrl.getFilteredUsers, obj).subscribe((res: any) => {

            this.refereesOptions = res?.data || [];
            this.refreesCount = res?.count || 0;
            // Once options are available, try to resolve any pending referee selections
            // Re-init settings with updated count and then apply selections and limits
            this.initFtcRefereeSettings();
            this.initRcRefereeSettings();
            this.applyPendingReferees();
            this.enforceFtcRefereeLimit();
            this.enforceRcRefereeLimit();

        });
    }

    getgetMatchReportResultDataById() {
        let obj: any = {
            matchId: this.matchData?._id || this.matchData?.id || '',
        };
        this.api.getData(this.api.apiUrl.getMatchReportResult, obj).subscribe((res: any) => {
            this.viewMatchReportResultData = res.data;
            try {
                // Choose report strictly by current role; fall back to generic only if missing
                const role = (this.userData?.role || this.profileData?.role || '').toString();
                let report: any = null;
                if (role === 'sela_co') {
                    report = res?.data?.sela_co_report || null;
                } else if (role === 'sela_reg_tech_co') {
                    // RTC views FTC report
                    report = res?.data?.technical_co_report || null;
                } else {
                    // Default to FTC for technical_co and other roles
                    report = res?.data?.technical_co_report || null;
                }
                if (!report) {
                    report = res?.data?.report || null;
                }

                if (report) {
                    // Set played/not played toggle first to ensure validators/UI align
                    if (typeof report.wasMatchPlayed === 'boolean') {
                        this.onMatchPlayed(report.wasMatchPlayed);
                    }

                    // Not played flow → patch reason and otherReason
                    if (report.wasMatchPlayed === false) {
                        const reason = report?.notPlayedReason || '';
                        const other = reason === 'other' ? (report?.otherReason || '') : '';
                        this.addEditReportForm.patchValue(
                            {
                                notPlayedReason: reason,
                                otherReason: other
                            },
                            { emitEvent: true }
                        );
                        // For RC, hydrate personnel fields as well for NO flow
                        if (this.isSelaCoRole) {
                            this.hydrateRcReport(report);
                        }
                    }

                    // Played flow (FTC/RC)
                    if (report.wasMatchPlayed === true) {
                        if (this.isSelaCoRole) {
                            this.hydrateRcReport(report);
                        } else {
                            this.hydratePlayedTechnicalReport(report);
                        }
                    }
                }
            } catch {
                // ignore patching errors but keep response
            }
            // After loading existing report data, re-evaluate view/edit state for RC view flow
            this.updateViewModeAccordingToSubmitFlags();
        });
    }

    private getFirstSelectedId(value: any): string {
        if (Array.isArray(value) && value.length) {
            const first = value[0];
            return first?._id || first?.id || first?.value || '';
        }
        if (value && (value._id || value.id)) {
            return value._id || value.id;
        }
        if (typeof value === 'string') return value;
        return '';
    }

    private getSelectedIds(value: any): string[] {
        if (!Array.isArray(value)) return [];
        return value
            .map((v: any) => v?._id || v?.id || v)
            .filter((v: any) => !!v);
    }
    private buildScorersArray(count: number, playerId: any, jersey: number, minute: number) {
        // Deprecated by buildScorersFromState; keep for compatibility if needed elsewhere
        const hasAny = !!(playerId || jersey || minute);
        if (!hasAny) return [];
        const total = Math.max(1, Number(count || 0));
        const normalizedPlayerId = typeof playerId === 'string' ? playerId : (playerId?._id || playerId?.id || playerId);
        return Array.from({ length: total }).map(() => ({
            playerId: normalizedPlayerId || '',
            jerseyNumber: Number(jersey || 0),
            minute: Number(minute || 0)
        }));
    }

    // Build scorers using first row from reactive form and subsequent rows from local state
    private buildScorersFromState(team: 'A' | 'B', total: number, firstPlayerId: any, firstJersey: number, firstMinute: number) {
        const out: any[] = [];
        const normalizedFirstId = this.getFirstSelectedId(firstPlayerId);
        const totalGoals = Math.max(0, Number(total || 0));
        if (totalGoals <= 0) return out;
        // First row - from reactive controls
        out.push({
            playerId: normalizedFirstId || '',
            jerseyNumber: Number(firstJersey || 0),
            minute: Number(firstMinute || 0)
        });
        // Remaining rows - from local arrays
        const rows = team === 'A' ? this.teamAScorers : this.teamBScorers;
        for (let i = 1; i < totalGoals; i++) {
            const row = rows[i] || {};
            const pid = this.getFirstSelectedId(row.playerSel || row.player || row.playerId || '');
            // Skip rows that do not have a selected player to avoid empty playerId errors
            if (pid) {
                out.push({
                    playerId: pid,
                    jerseyNumber: Number(row.jerseyNo || 0),
                    minute: Number(row.minute || 0)
                });
            }
        }
        return out;
    }
    private buildCardsFromForm(team: 'A' | 'B') {
        const out: any[] = [];
        if (team === 'A') {
            // First row (single controls)
            const player = this.getFirstSelectedId(this.addEditReportForm.get('teamId_a_player_card')?.value);
            const jersey = Number(this.addEditReportForm.get('teamId_a_jersey_number_card')?.value || 0);
            const type = (this.getFirstSelectedId(this.addEditReportForm.get('teamId_a_card_type')?.value) || '').toLowerCase();
            if (player || jersey || type) {
                out.push({ playerId: player, jerseyNumber: jersey, cardType: type });
            }
            // Extra rows
            const extras = (this.addEditReportForm.get('teamId_a_cards_extra') as FormArray);
            extras.controls.forEach((g: any) => {
                const cardValue = g.value || {};
                const cardPlayer = this.getFirstSelectedId(cardValue.player);
                const cardJersey = Number(cardValue.jersey || 0);
                const cardType = (this.getFirstSelectedId(cardValue.type) || '').toLowerCase();
                if (cardPlayer || cardJersey || cardType) out.push({ playerId: cardPlayer, jerseyNumber: cardJersey, cardType: cardType });
            });
        } else {
            const player = this.getFirstSelectedId(this.addEditReportForm.get('teamId_b_player_card')?.value);
            const jersey = Number(this.addEditReportForm.get('teamId_b_jersey_number_card')?.value || 0);
            const type = (this.getFirstSelectedId(this.addEditReportForm.get('teamId_b_card_type')?.value) || '').toLowerCase();
            if (player || jersey || type) {
                out.push({ playerId: player, jerseyNumber: jersey, cardType: type });
            }
            const extras = (this.addEditReportForm.get('teamId_b_cards_extra') as FormArray);
            extras.controls.forEach((g: any) => {
                const cardValue = g.value || {};
                const cardPlayer = this.getFirstSelectedId(cardValue.player);
                const cardJersey = Number(cardValue.jersey || 0);
                const cardType = (this.getFirstSelectedId(cardValue.type) || '').toLowerCase();
                if (cardPlayer || cardJersey || cardType) out.push({ playerId: cardPlayer, jerseyNumber: cardJersey, cardType: cardType });
            });
        }
        return out;
    }
    private convertTimeToMs(time: string): number {
        let [clock, period] = time.split(" ");
        let [hours, minutes] = clock.split(":").map(Number);

        if (period === "PM" && hours !== 12) hours += 12;
        if (period === "AM" && hours === 12) hours = 0;

        return (hours * 60 * 60 + minutes * 60) * 1000;
    }

    // Called when user switches Team A/B for MOM
    onSelectMomTeam(team: 'A' | 'B') {
        // Do not allow changing in view mode
        if (this.isViewMode) return;
        if (this.selectedMomTeam !== team) {
            this.selectedMomTeam = team;
            // Clear any previous selection and mirrored string value
            this.manOfTheMatch = '';
            this.addEditReportForm.get('manOfTheMatch')?.setValue([]);
        }
    }

    onMatchPlayed(val: boolean) {
        this.selectedPlayed = val;
        if (val === true) {
            // YES selected → reset NO case data + validators, enable YES validators
            this.resetNoCaseFields();
            this.disableNoCaseValidators();
            this.enableYesCaseValidators();
            // Optional: preload players/options for FTC
            // Load players for both FTC and RTC to resolve selections in view mode
            if (this.isTechnicalCoRole || this.isRtcRole) {
                this.loadPlayersForFTC();
                // Only FTC customizes referee options based on match payload;
                // RTC relies on global referee list loaded in ngAfterViewInit
                if (this.isTechnicalCoRole) {
                    // this.prepareRefereesOptions();
                }
                // Refresh FTC referee limits now that context is known
                // this.initFtcRefereeSettings();
            }
        } else {
            // NO selected → reset YES case data + validators, enable NO validators
            this.resetYesCaseFields();
            this.disableYesCaseValidators();
            this.enableNoCaseValidators();
        }
        this.matchPlayedChange.emit(val);
    }

    onClickAddScorer(team: 'A' | 'B') {
        this.openAddScorer.emit(team);
    }
    onClickAddCard(team: 'A' | 'B') {
        this.openAddCard.emit(team);
    }

    closeModal() {
        this.api.hideModal();
        setTimeout(() => {
            jQuery('.fade').remove();
            jQuery('body').removeClass('modal-open').removeAttr('style');
        }, 100);
    }

    private capitalize(value: string): string {
        if (!value) return value;
        return value.charAt(0).toUpperCase() + value.slice(1);
    }
    get teamAName(): string {
        return this.matchData?.teamId_a_Info?.name || this.matchData?.team_a_name || 'Team A';
    }
    get teamBName(): string {
        return this.matchData?.teamId_b_Info?.name || this.matchData?.team_b_name || 'Team B';
    }
    get reportHeading(): string {
        const role = this.userData?.role || '';
        return role === 'sela_co' ? 'RC Match Report' : 'FTC Match Report';
    }
    get isSelaCoRole(): boolean {
        return (this.userData?.role || '') === 'sela_co';
    }
    get isTechnicalCoRole(): boolean {
        return (this.userData?.role || '') === 'technical_co';
    }
    get isRtcRole(): boolean {
        return (this.userData?.role || '') === 'sela_reg_tech_co';
    }
    // Whether MOM field is required (FTC only) – used for UI asterisk as well
    get isMomRequired(): boolean {
        if (!this.isTechnicalCoRole) return false;
        const a = Math.max(0, Number(this.addEditReportForm?.get('teamId_a_goal_score')?.value || 0));
        const b = Math.max(0, Number(this.addEditReportForm?.get('teamId_b_goal_score')?.value || 0));
        return (a + b) > 0;
    }
    // Whether the FTC report contains a Man of the Match value (for view-only visibility)
    get isFtcMomPresent(): boolean {
        const mom = this.viewMatchReportResultData?.technical_co_report?.manOfTheMatch;
        return Array.isArray(mom) && mom.length > 0;
    }
    // Show MOM section: always in edit mode; in view mode only if FTC and MOM exists
    get showFtcMomSection(): boolean {
        if (!this.isViewMode) return true;
        if (!this.isTechnicalCoRole) return true;
        return this.isFtcMomPresent;
    }
    // RC view-mode visibility helpers
    private isEmptyRcValue(value: any): boolean {
        if (value === null || value === undefined) return true;
        if (typeof value === 'string') return value.trim().length === 0;
        if (Array.isArray(value)) return value.length === 0;
        return false;
    }
    showRc(value: any): boolean {
        // Editing: always show
        if (!this.isViewMode) return true;
        // RC view mode: always show fields to reflect saved booleans (including false)
        if (this.isSelaCoRole) return true;
        // Other roles in view mode: hide when empty
        return !this.isEmptyRcValue(value);
    }
    get showRcFieldReadinessSection(): boolean {
        // Always show during edit; and for RC in view mode show the section regardless,
        // so that explicit false values are visible.
        if (!this.isViewMode || this.isSelaCoRole) return true;
        const rc = this.viewMatchReportResultData?.sela_co_report || {};
        const vals = [
            rc?.officialBall,
            rc?.officialUniform,
            rc?.waterAvailable,
            rc?.boardAndFlags,
            rc?.refereesUniform,
            rc?.medicPresent,
            rc?.mediaCoordinatorPresent,
            rc?.scoutPresent
        ];
        // For other roles: show the section if at least one value is non-empty
        return !vals.every(v => this.isEmptyRcValue(v));
    }
    // Show Download button only when a report exists for current role (view mode)
    get canDownloadReport(): boolean {
        const data = this.viewMatchReportResultData;
        if (!data) return false;
        const role = (this.userData?.role || this.profileData?.role || '').toString();
        if (role === 'technical_co') return !!data?.technical_co_report;
        if (role === 'sela_co') return !!data?.sela_co_report;
        if (role === 'sela_reg_tech_co') return !!data?.technical_co_report;
        // fallback if generic report key is present
        return !!data?.report;
    }
    private mapReasonToText(reason: 'A' | 'B' | 'Both' | 'Other'): string {
        if (reason === 'A') return 'Team A Withdrawal';
        if (reason === 'B') return 'Team B Withdrawal';
        if (reason === 'Both') return 'Both Teams Withdrawal';
        return 'Other';
    }
    // Header helpers similar to My Activities
    getFullTeamName(name?: string): string {
        return name ? this.api.fixTeamName(name) : '--';
    }
    getTeamNameDirection(ctx?: { name?: string; school_a_Info?: any; school_b_Info?: any }): 'rtl' | 'ltr' {
        if (!ctx) return this.api?.currentLanguage === 'ar' ? 'rtl' : 'ltr';
        const nameText = ctx.name || '';
        const schoolText = this.api?.currentLanguage === 'ar'
            ? (ctx.school_a_Info?.ar || ctx.school_b_Info?.ar || '')
            : (ctx.school_a_Info?.en || ctx.school_b_Info?.en || '');
        const text = `${nameText} ${schoolText}`.trim();
        return /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';
    }
    // FTC helpers
    private extractPlayerLabel(p: any): string {
        if (!p) return '';
        return this.api.currentLanguage === 'en'
            ? (p?.fullName || p?.name || '')
            : (p?.arabicFullName || p?.fullNameArabic || p?.name || '');
    }
    private prepareRefereesOptions() {
        const refs = this.matchData?.referee_Id_Info;
        if (Array.isArray(refs)) {
            this.refereesOptions = refs
                .map((r: any) => ({
                    _id: r?._id || r?.id || r?.userId || '',
                    // IMPORTANT: match dropdown textField expected by refereeDropdownSettingsFtc
                    fullName: (r?.fullName || r?.name || '-'),
                    fullNameArabic: (r?.fullNameArabic || r?.arabicName || r?.name || '-')
                }))
                .filter((r: any) => !!r._id);
        } else {
            this.refereesOptions = [];
        }
    }
    private loadPlayersForFTC() {
        try {
            const matchId = this.matchData?._id || this.matchData?.id;
            const teamAId = this.matchData?.teamId_a || this.matchData?.teamIdA || this.matchData?.team_a_id;
            const teamBId = this.matchData?.teamId_b || this.matchData?.teamIdB || this.matchData?.team_b_id;
            if (teamAId) {
                this.api.getData(this.api.apiUrl.teamPlayers, { teamId: teamAId, matchId }).subscribe((resp: any) => {
                    this.teamAPlayers = resp?.data?.data || [];
                    this.tryResolveMomTeam();
                    this.tryResolvePlayerSelections();
                });
            }
            if (teamBId) {
                this.api.getData(this.api.apiUrl.teamPlayers, { teamId: teamBId, matchId }).subscribe((resp: any) => {
                    this.teamBPlayers = resp?.data?.data || [];
                    this.tryResolveMomTeam();
                    this.tryResolvePlayerSelections();
                });
            }
        } catch { /* ignore */ }
    }
    // View mode management
    private internalViewMode: boolean = false;
    get isViewMode(): boolean {
        return this.internalViewMode;
    }
    // Whether to show Edit/Download/Delete actions in view mode based on role and submit flags
    get showViewActions(): boolean {
        if (!this.internalViewMode) return false;
        const role = (this.userData?.role || this.profileData?.role || '').toString();
        if (role === 'technical_co') {
            return this.matchData?.technical_co_report_submit === true;
        }
        if (role === 'sela_co') {
            // Mirror FTC behavior: only show actions after RC report is submitted
            return this.matchData?.sela_co_report_submit === true;
        }
        // RTC can view FTC report; show actions (Download only, as Edit/Delete are hidden via template)
        if (role === 'sela_reg_tech_co') {
            return this.matchData?.technical_co_report_submit === true;
        }
        return false;
    }

    // Respect server flag to disable edit when a report is not allowed to be edited
    get isEditDisabledByServer(): boolean {
        try {
            const data = this.viewMatchReportResultData || {};
            const role = (this.userData?.role || this.profileData?.role || '').toString();
            // Prefer role-specific report; fall back to generic report or top-level
            let report: any = null;
            if (role === 'sela_co') {
                report = data?.sela_co_report || null;
            } else if (role === 'sela_reg_tech_co') {
                report = data?.technical_co_report || null;
            } else {
                report = data?.technical_co_report || null;
            }
            if (!report) {
                report = data?.report || null;
            }
            const flag =
                report?.isFormMatchReportCanBeEdited ??
                data?.isFormMatchReportCanBeEdited ??
                data?.report?.isFormMatchReportCanBeEdited;
            return flag === false;
        } catch {
            return false;
        }
    }

    // Tooltip text shown when edit is disabled by the server (bilingual EN | AR)
    get editDisabledTooltip(): string {
        return this.api?.currentLanguage === 'en'
            ? 'Edit limit has exceeded'
            : 'تم تجاوز حد التعديل';
    }

    // Compute whether view-only should be applied based on incoming viewMode and submit flags
    private updateViewModeAccordingToSubmitFlags(): void {
        try {
            // If parent didn't request view mode, always enable edit
            if (!this.viewMode) {
                this.internalViewMode = false;
                this.applyViewMode(false);
                return;
            }
            const role = (this.userData?.role || this.profileData?.role || '').toString();
            let shouldDisable = false;
            if (role === 'technical_co') {
                shouldDisable = this.matchData?.technical_co_report_submit === true;
            } else if (role === 'sela_co') {
                // Mirror FTC behavior: become view-only only after RC report is submitted
                shouldDisable = this.matchData?.sela_co_report_submit === true;
            } else if (role === 'sela_reg_tech_co') {
                // RTC is always view-only: download-only access, no edit allowed
                shouldDisable = true;
            } else {
                shouldDisable = false;
            }
            this.internalViewMode = shouldDisable;
            this.applyViewMode(shouldDisable);
        } catch {
            // On any error, prefer enabled state to avoid blocking edits
            this.internalViewMode = false;
            this.applyViewMode(false);
        }
    }
    private applyViewMode(disabled: boolean) {
        try {
            if (disabled) {
                this.addEditReportForm.disable({ emitEvent: false });
                this.addEditReportRCFormStep1.disable({ emitEvent: false });
                this.addEditReportRCFormStep2.disable({ emitEvent: false });
                this.addEditReportRCFormStep3.disable({ emitEvent: false });
            } else {
                this.addEditReportForm.enable({ emitEvent: false });
                this.addEditReportRCFormStep1.enable({ emitEvent: false });
                this.addEditReportRCFormStep2.enable({ emitEvent: false });
                this.addEditReportRCFormStep3.enable({ emitEvent: false });
                if (this.selectedPlayed === true) {
                    this.enableYesCaseValidators();
                } else if (this.selectedPlayed === false) {
                    this.enableNoCaseValidators();
                }
            }
        } catch { }
    }
    enterEditMode() {
        this.internalViewMode = false;
        this.applyViewMode(false);
    }
    deleteCurrentReport() {
        try {
            const matchId = this.matchData?._id || this.matchData?.id;
            if (!matchId) {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Match ID missing' : 'معرّف المباراة مفقود');
                return;
            }
            const roleType = this.isSelaCoRole ? 'sela_co' : 'technical_co';
            const payload: any = {
                matchId,
                reportType: roleType,
                deleteReport: true
            };
            this.api.loaderOn(true);
            this.api.postData(this.api.apiUrl.addMatchReportResult, payload).subscribe((res: any) => {
                this.api.loaderOn(false);
                if (res?.status === 200) {
                    this.api.toastr.success(this.api.currentLanguage == 'en' ? (res?.message?.en || 'Deleted') : (res?.message?.ar || 'تم الحذف'));
                    if (roleType === 'technical_co' && this.matchData) {
                        this.matchData.technical_co_report_submit = false;
                    } else if (roleType === 'sela_co' && this.matchData) {
                        this.matchData.sela_co_report_submit = false;
                    }
                    this.closeModal();
                } else {
                    this.api.toastr.error(this.api.currentLanguage == 'en' ? (res?.message?.en || 'Failed') : (res?.message?.ar || 'فشل'));
                }
            }, () => {
                this.api.loaderOn(false);
                this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Request failed' : 'فشل الطلب');
            });
        } catch { }
    }
    onGoalsChanged(value: any, team: 'A' | 'B') {
        const num = Math.max(0, Number(value || 0));
        if (team === 'A') {
            while (this.teamAScorers.length < num) this.teamAScorers.push({ playerId: null, jerseyNo: '', minute: null });
            while (this.teamAScorers.length > num) this.teamAScorers.pop();
        } else {
            while (this.teamBScorers.length < num) this.teamBScorers.push({ playerId: null, jerseyNo: '', minute: null });
            while (this.teamBScorers.length > num) this.teamBScorers.pop();
        }
        // Re-evaluate scorer validators when goals change (FTC only)
        this.updateScorerValidators(team);
        // Re-evaluate MOM requirement when any team's goals change (FTC only)
        this.updateMomValidator();
    }
    addCardRow(team: 'A' | 'B') {
        const row = { playerId: null as string | null, jerseyNo: '', type: null as 'Yellow' | 'Red' | null };
        if (team === 'A') {
            this.teamACards.push(row);
            if (this.teamACards.length > 1) {
                (this.addEditReportForm.get('teamId_a_cards_extra') as FormArray).push(
                    this.fb.group({
                        player: [[]],
                        jersey: [''],
                        type: [[]]
                    })
                );
            }
        } else {
            this.teamBCards.push(row);
            if (this.teamBCards.length > 1) {
                (this.addEditReportForm.get('teamId_b_cards_extra') as FormArray).push(
                    this.fb.group({
                        player: [[]],
                        jersey: [''],
                        type: [[]]
                    })
                );
            }
        }
    }
    removeCardRow(team: 'A' | 'B', index: number) {
        if (team === 'A') {
            const extras = (this.addEditReportForm.get('teamId_a_cards_extra') as FormArray);
            if (index === 0) {
                // Removing first row: shift next extra into first-row controls if exists
                if (extras.length > 0) {
                    const g = extras.at(0) as FormGroup;
                    const v = g.value || {};
                    this.addEditReportForm.get('teamId_a_player_card')?.setValue(v.player || []);
                    this.addEditReportForm.get('teamId_a_jersey_number_card')?.setValue(v.jersey || '');
                    this.addEditReportForm.get('teamId_a_card_type')?.setValue(v.type || []);
                    extras.removeAt(0);
                } else {
                    // Clear first-row controls
                    this.addEditReportForm.get('teamId_a_player_card')?.setValue([]);
                    this.addEditReportForm.get('teamId_a_jersey_number_card')?.setValue('');
                    this.addEditReportForm.get('teamId_a_card_type')?.setValue([]);
                }
            } else {
                const extraIdx = index - 1;
                if (extraIdx >= 0 && extraIdx < extras.length) extras.removeAt(extraIdx);
            }
            this.teamACards.splice(index, 1);
        } else {
            const extras = (this.addEditReportForm.get('teamId_b_cards_extra') as FormArray);
            if (index === 0) {
                if (extras.length > 0) {
                    const g = extras.at(0) as FormGroup;
                    const v = g.value || {};
                    this.addEditReportForm.get('teamId_b_player_card')?.setValue(v.player || []);
                    this.addEditReportForm.get('teamId_b_jersey_number_card')?.setValue(v.jersey || '');
                    this.addEditReportForm.get('teamId_b_card_type')?.setValue(v.type || []);
                    extras.removeAt(0);
                } else {
                    this.addEditReportForm.get('teamId_b_player_card')?.setValue([]);
                    this.addEditReportForm.get('teamId_b_jersey_number_card')?.setValue('');
                    this.addEditReportForm.get('teamId_b_card_type')?.setValue([]);
                }
            } else {
                const extraIdx = index - 1;
                if (extraIdx >= 0 && extraIdx < extras.length) extras.removeAt(extraIdx);
            }
            this.teamBCards.splice(index, 1);
        }
    }
    // RC step helpers
    goNextRcStep() {
        // Allow RC (sela_co) to navigate steps while viewing an existing report.
        // In view mode, forms are disabled → Angular marks them DISABLED (valid === false),
        // so we bypass validation checks strictly for RC view flow.
        if (this.isViewMode && this.isSelaCoRole) {
            if (this.rcStep < 3) this.rcStep = (this.rcStep + 1) as 2 | 3;
            return;
        }
        if (this.rcStep === 1 && !this.addEditReportRCFormStep1.valid) return;
        // Step 2: allow proceeding without answering every field readiness question
        if (this.rcStep < 3) this.rcStep = (this.rcStep + 1) as 2 | 3;
    }
    goPrevRcStep() {
        if (this.rcStep > 1) this.rcStep = (this.rcStep - 1) as 1 | 2;
    }
    allFieldReadinessAnswered(): boolean {
        const vals = [
            this.frOfficialBallUsed,
            this.frOfficialUniformUsed,
            this.frWaterAvailable,
            this.frBoardFlagsAvailable,
            this.frRefereesCommittedUniform,
            this.frMedicPresent,
            this.frMediaCoordinatorPresent,
            this.frScoutPresent
        ];
        return vals.every(v => v !== null && v !== undefined);
    }

    // FTC Winning Card of Team A
    get teamAExtraCardsFA(): FormArray {
        return this.addEditReportForm.get('teamId_a_cards_extra') as FormArray;
    }
    getTeamAExtraCardGroup(index: number): FormGroup {
        return this.teamAExtraCardsFA.at(index) as FormGroup;
    }
    // FTC Winning Card of Team B
    get teamBExtraCardsFA(): FormArray {
        return this.addEditReportForm.get('teamId_b_cards_extra') as FormArray;
    }
    getTeamBExtraCardGroup(index: number): FormGroup {
        return this.teamBExtraCardsFA.at(index) as FormGroup;
    }

    // ---- Validators & Reset helpers for Yes/No toggles ----
    private yesRequiredControls: string[] = [
        'actualStartTime',
        'teamId_a_goal_score',
        'teamId_b_goal_score',
        'referees',
        'otherNotes',
        'supplementaryReport',
        // first-row card fields (extra rows have validators inside groups)
        // 'teamId_a_player_card',
        // 'teamId_a_jersey_number_card',
        // 'teamId_a_card_type',
        // 'teamId_b_player_card',
        // 'teamId_b_jersey_number_card',
        // 'teamId_b_card_type'
    ];

    private enableYesCaseValidators() {
        this.yesRequiredControls.forEach(name => {
            const c = this.addEditReportForm.get(name);
            if (c) {
                c.setValidators(Validators.required as any);
                c.updateValueAndValidity({ emitEvent: false });
            }
        });
        // For FTC (technical_co), scorer fields are required only when goals > 0
        this.updateScorerValidators('A');
        this.updateScorerValidators('B');
        // For FTC, MOM required only if any team scored > 0
        this.updateMomValidator();
    }
    private disableYesCaseValidators() {
        this.yesRequiredControls.forEach(name => {
            const c = this.addEditReportForm.get(name);
            if (c) {
                c.clearValidators();
                c.updateValueAndValidity({ emitEvent: false });
            }
        });
        // Also clear validators for extra card rows
        this.teamAExtraCardsFA.controls.forEach((g: any) => g.clearValidators?.());
        this.teamBExtraCardsFA.controls.forEach((g: any) => g.clearValidators?.());
        // MOM is not required when match not played or yes-case disabled
        this.addEditReportForm.get('manOfTheMatch')?.clearValidators();
        this.addEditReportForm.get('manOfTheMatch')?.updateValueAndValidity({ emitEvent: false });
    }
    // Conditionally require scorer fields for a team based on goals count (FTC only)
    private updateScorerValidators(team: 'A' | 'B') {
        if (!this.isTechnicalCoRole) return;
        const scoreControlName = team === 'A' ? 'teamId_a_goal_score' : 'teamId_b_goal_score';
        const goals = Math.max(0, Number(this.addEditReportForm.get(scoreControlName)?.value || 0));
        const fieldNames =
            team === 'A'
                ? ['teamId_a_goalMaker', 'teamId_a_jersey_number', 'teamId_a_goal_minute']
                : ['teamId_b_goalMaker', 'teamId_b_jersey_number', 'teamId_b_goal_minute'];
        fieldNames.forEach((name) => {
            const c = this.addEditReportForm.get(name);
            if (!c) return;
            if (goals > 0) {
                c.setValidators(Validators.required as any);
            } else {
                c.clearValidators();
            }
            c.updateValueAndValidity({ emitEvent: false });
        });
    }
    // MOM required only for FTC when any team has goals > 0
    private updateMomValidator() {
        const ctrl = this.addEditReportForm.get('manOfTheMatch');
        if (!ctrl) return;
        if (!this.isTechnicalCoRole) {
            // RC does not enforce MOM
            ctrl.clearValidators();
            ctrl.updateValueAndValidity({ emitEvent: false });
            return;
        }
        const aGoals = Math.max(0, Number(this.addEditReportForm.get('teamId_a_goal_score')?.value || 0));
        const bGoals = Math.max(0, Number(this.addEditReportForm.get('teamId_b_goal_score')?.value || 0));
        const requireMom = (aGoals + bGoals) > 0;
        if (requireMom) {
            ctrl.setValidators(Validators.required as any);
        } else {
            ctrl.clearValidators();
        }
        ctrl.updateValueAndValidity({ emitEvent: false });
    }
    private enableNoCaseValidators() {
        // Only 'notPlayedReason' is required; 'otherReason' required only when reason === 'other'
        const reason = this.addEditReportForm.get('notPlayedReason');
        reason?.setValidators(Validators.required as any);
        reason?.updateValueAndValidity({ emitEvent: false });
        this.updateOtherReasonValidator();
        // When notPlayedReason changes, keep otherReason validator in sync
        this.addEditReportForm.get('notPlayedReason')?.valueChanges.subscribe(() => {
            this.updateOtherReasonValidator();
        });
    }

    private disableNoCaseValidators() {
        const reason = this.addEditReportForm.get('notPlayedReason');
        const other = this.addEditReportForm.get('otherReason');
        reason?.clearValidators();
        other?.clearValidators();
        reason?.updateValueAndValidity({ emitEvent: false });
        other?.updateValueAndValidity({ emitEvent: false });
    }

    private updateOtherReasonValidator() {
        const notPlayedVal = this.addEditReportForm.get('notPlayedReason')?.value;
        const other = this.addEditReportForm.get('otherReason');
        if (notPlayedVal === 'other') {
            other?.setValidators(Validators.required as any);
        } else {
            other?.clearValidators();
        }
        other?.updateValueAndValidity({ emitEvent: false });
    }

    private resetYesCaseFields() {
        const ftc = this.addEditReportForm;
        // Reset scalar/multi-select controls
        ftc.get('actualStartTime')?.setValue('');
        ftc.get('teamId_a_goal_score')?.setValue(0);
        ftc.get('teamId_a_goalMaker')?.setValue([]);
        ftc.get('teamId_a_jersey_number')?.setValue('');
        ftc.get('teamId_a_goal_minute')?.setValue('');
        ftc.get('teamId_b_goal_score')?.setValue(0);
        ftc.get('teamId_b_goalMaker')?.setValue([]);
        ftc.get('teamId_b_jersey_number')?.setValue('');
        ftc.get('teamId_b_goal_minute')?.setValue('');
        ftc.get('teamId_a_player_card')?.setValue([]);
        ftc.get('teamId_a_jersey_number_card')?.setValue('');
        ftc.get('teamId_a_card_type')?.setValue([]);
        ftc.get('teamId_b_player_card')?.setValue([]);
        ftc.get('teamId_b_jersey_number_card')?.setValue('');
        ftc.get('teamId_b_card_type')?.setValue([]);
        ftc.get('referees')?.setValue([]);
        ftc.get('manOfTheMatch')?.setValue([]);
        ftc.get('otherNotes')?.setValue('');
        ftc.get('supplementaryReport')?.setValue(null);
        this.supplementaryReport = null;
        // Clear extra card rows
        while (this.teamAExtraCardsFA.length) this.teamAExtraCardsFA.removeAt(0);
        while (this.teamBExtraCardsFA.length) this.teamBExtraCardsFA.removeAt(0);
        // Clear runtime arrays backing UI
        this.teamAScorers = [];
        this.teamBScorers = [];
        this.teamACards = [];
        this.teamBCards = [];
    }

    private resetNoCaseFields() {
        const ftc = this.addEditReportForm;
        ftc.get('notPlayedReason')?.setValue('');
        ftc.get('otherReason')?.setValue('');
        this.notPlayedReason = null;
        this.otherReasonText = '';
    }


    onSelectSupplementary(val: boolean) {
        // Prevent changes while in view mode (e.g., when FTC is viewing submitted report)
        if (this.isViewMode) return;
        this.supplementaryReport = val;
        // Keep reactive form in sync for validation state
        this.addEditReportForm.get('supplementaryReport')?.setValue(val);
        this.addEditReportForm.get('supplementaryReport')?.updateValueAndValidity({ emitEvent: false });
    }

    onSubmitYesPlayedFTC() {
        if (this.isSubmittingFtc) return;
        this.isSubmittingFtc = true;
        if (!this.addEditReportForm.valid) {
            this.api.toastr.error('Please fill all the required fields');
            this.isSubmittingFtc = false;
            return;
        }

        const aGoals = Number(this.addEditReportForm.get('teamId_a_goal_score')?.value || 0);
        const bGoals = Number(this.addEditReportForm.get('teamId_b_goal_score')?.value || 0);

        const aScorerId = this.getFirstSelectedId(this.addEditReportForm.get('teamId_a_goalMaker')?.value);
        const aJersey = Number(this.addEditReportForm.get('teamId_a_jersey_number')?.value || 0);
        const aMinute = Number(this.addEditReportForm.get('teamId_a_goal_minute')?.value || 0);

        const bScorerId = this.getFirstSelectedId(this.addEditReportForm.get('teamId_b_goalMaker')?.value);
        const bJersey = Number(this.addEditReportForm.get('teamId_b_jersey_number')?.value || 0);
        const bMinute = Number(this.addEditReportForm.get('teamId_b_goal_minute')?.value || 0);

        const refereeIds = this.getSelectedIds(this.addEditReportForm.get('referees')?.value);
        const momId = this.getFirstSelectedId(this.addEditReportForm.get('manOfTheMatch')?.value);
        const otherNotesVal = (this.addEditReportForm.get('otherNotes')?.value || '').toString().trim();

        const actualStartTs = this.convertTimeToMs(this.addEditReportForm.get('actualStartTime')?.value || '');
        const payload: any = {
            matchId: this.matchData?._id || this.matchData?.id || '',
            reportType: this.profileData?.role || 'technical_co',
            // technical_co_report_submit: true,
            technical_co_report: {
                wasMatchPlayed: this.selectedPlayed === true,
                actualStartTime: actualStartTs,
                goals: {
                    teamA: {
                        totalGoals: aGoals,
                        scorers: this.buildScorersFromState('A', aGoals, aScorerId, aJersey, aMinute)
                    },
                    teamB: {
                        totalGoals: bGoals,
                        scorers: this.buildScorersFromState('B', bGoals, bScorerId, bJersey, bMinute)
                    }
                },
                cards: {
                    teamA: this.buildCardsFromForm('A'),
                    teamB: this.buildCardsFromForm('B')
                },
                referees: refereeIds,
                manOfTheMatch: momId ? [momId] : [],
                hasSupplementaryReport: this.supplementaryReport === true,
                otherNotes: otherNotesVal
            }
        };
        if (otherNotesVal) {
            payload.technical_co_report.otherNotes = otherNotesVal
        } else {
            delete payload.technical_co_report.otherNotes
        }

        // Include not-played reason fields if present in the form (keeps parity with provided example)
        const notPlayedVal = this.addEditReportForm.get('notPlayedReason')?.value;
        if (notPlayedVal && payload.technical_co_report) {
            payload.technical_co_report.notPlayedReason = notPlayedVal;
            if (notPlayedVal === 'other') {
                payload.technical_co_report.otherReason = this.addEditReportForm.get('otherReason')?.value || '';
            }
        }
        this.api.postData(this.api.apiUrl.addMatchReportResult, payload).subscribe((res: any) => {
            if (res.status === 200) {
                this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
                this.emitSubmitAndFlag('technical_co');
                this.closeModal();
            } else {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
            }
        }, (error: any) => {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? error.message.en : error.message.ar);
            this.api.hideModal();
        })
    }


    onSubmitNotPlayed() {
        if (this.isSubmittingNotPlayed) return;
        this.isSubmittingNotPlayed = true;
        const payload: any = {};
        payload.matchId = this.matchData?._id || this.matchData?.id || '';
        payload.reportType = this.profileData?.role || '';

        // technical_co_report 
        if (this.profileData?.role == 'technical_co') {
            // payload.technical_co_report_submit = true;
            payload.technical_co_report = {
                wasMatchPlayed: this.selectedPlayed === true ? true : false,
                notPlayedReason: this.addEditReportForm.get('notPlayedReason')?.value || '',
            };
            if (this.addEditReportForm.get('notPlayedReason')?.value === 'other') {
                payload.technical_co_report.otherReason = this.addEditReportForm.get('otherReason')?.value || '';
            } else {
                delete payload.technical_co_report.otherReason;
            }
        }
        // sela_co_report
        else {
            // payload.sela_co_report = true;
            payload.sela_co_report = {
                wasMatchPlayed: this.selectedPlayed === true ? true : false,
                notPlayedReason: this.addEditReportForm.get('notPlayedReason')?.value || '',
            };
            if (this.addEditReportForm.get('notPlayedReason')?.value === 'other') {
                payload.sela_co_report.otherReason = this.addEditReportForm.get('otherReason')?.value || '';
            } else {
                delete payload.sela_co_report.otherReason;
            }
            // Include optional RC personnel details when available (No-flow)
            const step3 = this.addEditReportRCFormStep3.value || {};
            if (step3.fieldCoordinator !== '' && step3.fieldCoordinator !== null && step3.fieldCoordinator !== undefined) {
                payload.sela_co_report.fieldCoordinator = !!step3.fieldCoordinator;
            }
            if (step3.fieldTechnicalCoordinator !== '' && step3.fieldTechnicalCoordinator !== null && step3.fieldTechnicalCoordinator !== undefined) {
                payload.sela_co_report.fieldTechnicalCoordinator = !!step3.fieldTechnicalCoordinator;
            }
            if (step3.guard !== '' && step3.guard !== null && step3.guard !== undefined) {
                payload.sela_co_report.guard = !!step3.guard;
            }
            if (step3.worker !== '' && step3.worker !== null && step3.worker !== undefined) {
                payload.sela_co_report.worker = !!step3.worker;
            }
            if ((step3.scoutName || '').toString().trim()) {
                payload.sela_co_report.scoutName = (step3.scoutName || '').toString().trim();
            }
            if ((step3.medicName || '').toString().trim()) {
                payload.sela_co_report.medicName = (step3.medicName || '').toString().trim();
            }
            const rcRefIds = this.getSelectedIds(step3.referees || []);
            if (Array.isArray(rcRefIds) && rcRefIds.length) {
                payload.sela_co_report.referees = rcRefIds;
            }
            const crowdNo = Number(step3.crowdCount);
            if (!isNaN(crowdNo) && crowdNo > 0) {
                payload.sela_co_report.crowdCount = crowdNo;
            }
            const otherNotesVal = (step3.otherNotes || '').toString().trim();
            if (otherNotesVal) {
                payload.sela_co_report.otherNotes = otherNotesVal;
            }
        }

        this.api.postData(this.api.apiUrl.addMatchReportResult, payload).subscribe((res: any) => {
            if (res.status === 200) {
                this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
                // Set flag based on role
                if ((this.profileData?.role || '') === 'technical_co') {
                    this.emitSubmitAndFlag('technical_co');
                } else {
                    this.emitSubmitAndFlag('sela_co');
                }
                this.closeModal();
            } else {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
            }
        }, (error: any) => {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? error.message.en : error.message.ar);
            this.api.hideModal();
        })
    }


    // Submit Yes Report RC
    submitYesReportRC() {
        if (this.isSubmittingRc) return;
        this.isSubmittingRc = true;
        if (!this.addEditReportRCFormStep1.valid || !this.addEditReportRCFormStep2.valid || !this.addEditReportRCFormStep3.valid) {
            this.api.toastr.error('Please fill all the required fields');
            this.isSubmittingRc = false;
            return;
        }
        // Collect values from RC forms
        const step1 = this.addEditReportRCFormStep1.value || {};
        const step2 = this.addEditReportRCFormStep2.value || {};
        const step3 = this.addEditReportRCFormStep3.value || {};
        const matchResultType = this.getFirstSelectedId(step1.matchResultType);
        const teamAGoals = Number(step1.teamA || 0);
        const teamBGoals = Number(step1.teamB || 0);
        const refereeIds = this.getSelectedIds(step3.referees);
        const crowdCountVal = Number(step3.crowdCount || 0);
        const otherNotesVal = (step3.otherNotes || '').toString().trim();

        const payload: any = {
            matchId: this.matchData?._id || this.matchData?.id || '',
            reportType: this.profileData?.role || 'sela_co',
            // sela_co_report_submit: true,
            sela_co_report: {
                wasMatchPlayed: this.selectedPlayed === true,
                notPlayedReason: 'other',
                otherReason: 'no',
                matchResultType: matchResultType || '',
                goals: {
                    teamA: { totalGoals: teamAGoals },
                    teamB: { totalGoals: teamBGoals }
                },
                fieldCoordinator: !!step3.fieldCoordinator,
                fieldTechnicalCoordinator: !!step3.fieldTechnicalCoordinator,
                guard: !!step3.guard,
                worker: !!step3.worker,
            }

        }
        if (this.addEditReportRCFormStep3.get('scoutName')?.value) {
            payload.sela_co_report.scoutName = (step3.scoutName || '').toString().trim();
        } else {
            delete payload.sela_co_report.scoutName;
        }
        if (this.addEditReportRCFormStep3.get('medicName')?.value) {
            payload.sela_co_report.medicName = (step3.medicName || '').toString().trim();
        } else {
            delete payload.sela_co_report.medicName;
        }
        if (otherNotesVal) {
            payload.sela_co_report.otherNotes = otherNotesVal
        } else {
            delete payload.sela_co_report.otherNotes
        }
        // referees: refereeIds,
        // crowdCount: isNaN(crowdCountVal) ? 0 : crowdCountVal,
        // otherNotes: otherNotesVal
        if (refereeIds) {
            payload.sela_co_report.referees = refereeIds;
        } else {
            delete payload.sela_co_report.referees;
        }
        if (isNaN(crowdCountVal) ? 0 : crowdCountVal) {
            payload.sela_co_report.crowdCount = isNaN(crowdCountVal) ? 0 : crowdCountVal;
        } else {
            delete payload.sela_co_report.crowdCount;
        }
        if (otherNotesVal) {
            payload.sela_co_report.otherNotes = otherNotesVal;
        } else {
            delete payload.sela_co_report.otherNotes;
        }
        // Persist explicit boolean values so view mode reflects true/false correctly
        payload.sela_co_report.officialBall = !!step2.officialBall;
        payload.sela_co_report.officialUniform = !!step2.officialUniform;
        payload.sela_co_report.waterAvailable = !!step2.waterAvailable;
        payload.sela_co_report.boardAndFlags = !!step2.boardAndFlags;
        payload.sela_co_report.scoutPresent = !!step2.scoutPresent;
        payload.sela_co_report.mediaCoordinatorPresent = !!step2.mediaCoordinatorPresent;
        payload.sela_co_report.medicPresent = !!step2.medicPresent;
        payload.sela_co_report.refereesUniform = !!step2.refereesUniform;


        this.api.postData(this.api.apiUrl.addMatchReportResult, payload).subscribe((res: any) => {
            if (res.status === 200) {
                this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
                this.emitSubmitAndFlag('sela_co');
                this.closeModal();
            } else {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
            }
        }, (error: any) => {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? error.message.en : error.message.ar);
            this.api.hideModal();
        })
    }

    downloadReport() {
        if (this.isDownloadDisabled) return;
        let url = '';
        const role = (this.profileData?.role || this.userData?.role || '').toString();
        if (role == 'technical_co') {
            url = this.api.currentLanguage == 'en'
                ? this.viewMatchReportResultData?.technical_co_report?.pdf_en
                : this.viewMatchReportResultData?.technical_co_report?.pdf_ar;
        } else if (role == 'sela_co') {
            url = this.api.currentLanguage == 'en'
                ? this.viewMatchReportResultData?.sela_co_report?.pdf_en
                : this.viewMatchReportResultData?.sela_co_report?.pdf_ar;
        } else if (role == 'sela_reg_tech_co') {
            // RTC downloads FTC report
            url = this.api.currentLanguage == 'en'
                ? this.viewMatchReportResultData?.technical_co_report?.pdf_en
                : this.viewMatchReportResultData?.technical_co_report?.pdf_ar;
        } else {
            url = this.api.currentLanguage == 'en'
                ? this.viewMatchReportResultData?.report?.pdf_en
                : this.viewMatchReportResultData?.report?.pdf_ar;
        }
        if (url) {
            window.open(url, '_blank');
            this.api.toastr.success(this.api.currentLanguage == 'en'
                ? 'Download started successfully'
                : 'تم بدء التنزيل بنجاح');
            this.isDownloadDisabled = true;
            setTimeout(() => {
                this.isDownloadDisabled = false;
            }, 5000);
        } else {
            this.api.toastr.error(this.api.currentLanguage == 'en'
                ? 'Report not available'
                : 'التقرير غير متوفر');
        }
    }

    deleteReport(roleOrType: any) {
        // Accepts either role ('technical_co' | 'sela_co') or type labels ('Report'|'Scout'|'Sela')
        // Only applicable for full match report deletion for FTC/RC
        const matchId = this.matchData?._id || this.matchData?.id;
        if (!matchId) {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Match ID missing' : 'معرّف المباراة مفقود');
            return;
        }
        // Normalize to backend reportType
        const normalized = (roleOrType || '').toString().toLowerCase();
        const roleType: 'technical_co' | 'sela_co' =
            normalized === 'sela_co' || normalized === 'sela' ? 'sela_co' : 'technical_co';

        const payload: any = {
            matchId,
            reportType: roleType,
            deleteReport: true
        };
        this.api.loaderOn(true);
        this.api.postData(this.api.apiUrl.addMatchReportResult, payload).subscribe((res: any) => {
            this.api.loaderOn(false);
            if (res?.status === 200) {
                this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message?.en || 'Deleted' : res.message?.ar || 'تم الحذف');
                // Optimistically update local flags so the UI switches from "View Match Report" to "Match Report"
                if (roleType === 'technical_co') {
                    this.matchData.technical_co_report_submit = false;
                } else if (roleType === 'sela_co') {
                    this.matchData.sela_co_report_submit = false;
                }
                // Notify parent so lists can refresh dynamically
                this.reportDeleted.emit({ roleType });
                // Close the modal after delete
                this.closeModal();
            } else {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? (res?.message?.en || 'Failed') : (res?.message?.ar || 'فشل'));
            }
        }, () => {
            this.api.loaderOn(false);
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Request failed' : 'فشل الطلب');
        });
    }



}
