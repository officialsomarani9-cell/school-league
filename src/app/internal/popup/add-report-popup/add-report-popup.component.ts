import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { FormControl } from '@angular/forms';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

declare var jQuery: any;

@Component({
    selector: 'app-add-report-popup',
    templateUrl: './add-report-popup.component.html',
    styleUrls: ['./add-report-popup.component.css']
})
export class AddReportPopupComponent implements OnInit, OnChanges {
    @Input() matchData: any;
    @Input() input: any;
    @Output() uploadReport: EventEmitter<File> = new EventEmitter<File>();
    @Output() uploadScoutReport: EventEmitter<File> = new EventEmitter<File>();
    @Output() reportSubmitted: EventEmitter<void> = new EventEmitter<void>();
    @Output() openMatchReport: EventEmitter<void> = new EventEmitter<void>();
    @ViewChild('reportFileInput') reportFileInput!: ElementRef;
    @ViewChild('scoutReportFileInput') scoutReportFileInput!: ElementRef;
    @ViewChild('selaReportFileInput') selaReportFileInput!: ElementRef;
    todayDate: string = new Date().toISOString().split('T')[0];

    thumbnailUrlReport: any;
    originalUrlReport: any;
    thumbnailUrlScout: any;
    originalUrlScout: any;
    thumbnailUrlSela: any;
    originalUrlSela: any;
    fileTypeReport: any;
    fileTypeScout: any;
    fileTypeSela: any;
    userData: any;
    showScoutForm: boolean = false;
    isScoutEditMode: boolean = true;
    submittingScoutForm: boolean = false;
    scoutFormReportMeta: any = null;
    scoutForm: any = {
        teamId: '',
        playerId: '',
        schoolId: '',
        schoolName: '',
        playerNumber: '',
        date: '',
        ageCategory: '',
        position: '',
        preferredFoot: '',
        technicalRating: 1,
        technicalNotes: '',
        tacticalRating: 1,
        tacticalNotes: '',
        physicalRating: 1,
        physicalNotes: '',
        mentalRating: 1,
        mentalNotes: '',
        nationality: '',
        dob: '',
        generalNotes: ''
    };
    scouterMatchTeams: Array<{ _id: string; name: string }> = [];
    scouterTeamPlayers: any[] = [];
    loadingScouterPlayers = false;
    /** Scouter elite football: one section per player in the same match report. */
    scoutFormEntries: any[] = [];
    private scouterEntryIdCounter = 1;
    /** Scouter football: show required markers and invalid highlights after submit attempt. */
    scouterScoutFormSubmitted = false;
    /** Scouter elite football: editable match result (team A / team B scores). */
    scouterMatchResultA = '';
    scouterMatchResultB = '';
    /** From getFormScoutReport — max player report sections allowed in this match. */
    scouterMaximumPlayerAllow: number | null = null;
    /** View mode: per-player accordion expand/collapse (index → expanded). */
    scouterViewExpandedEntries: Record<number, boolean> = {};
    /** While focused, rating input shows digits only; on blur shows e.g. 5/10. */
    private scouterRatingEditing: Record<string, boolean> = {};
    nationality:any;

    constructor(
        public api: AuthService,
        private storageService: StorageService,
    ) {
        this.userData = this.storageService.getUser();
    }

    onOpenMatchReport() {
        // Close current modal and ask parent to open Match Report drawer
        this.api.hideModal();
        setTimeout(() => {
            try {
                jQuery('.fade').remove();
                jQuery('body').removeClass('modal-open').removeAttr('style');
            } catch (e) { }
            this.openMatchReport.emit();
        }, 100);
    }

    ngOnInit() {
        const authUser=localStorage.getItem('auth-user');
        if (authUser) {
            this.userData = JSON.parse(authUser);
            this.nationality=this.userData.iqamaNationality[0];
        }
        console.log('userData', this.userData);
        this.initScouterTeamPlayerDropdowns();
        this.initializeReports();
        this.resetScoutForm();
        this.prefetchScouterScoutReportMetaIfNeeded();
    }

    /** True when subLeagueType is KNOCKOUT or FINAL_KNOCKOUT – use addMatchResultKnockoutOperation for all sport types. */
    private shouldUseKnockoutOperationApi(): boolean {
        const sub = this.matchData?.subLeagueType;
        return sub === 'FINAL_KNOCKOUT' || sub === 'FINAL_KNOCKOUT';
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['matchData'] && changes['matchData'].currentValue) {
            this.scouterMaximumPlayerAllow = null;
            this.initializeReports();
            this.resetScoutForm();
            this.prefetchScouterScoutReportMetaIfNeeded();
        }
    }

    private prefetchScouterScoutReportMetaIfNeeded(): void {
        if (this.isScouterEliteFootballMatchContext()) {
            this.fetchScouterFormScoutReport();
            return;
        }
        if (!this.shouldShowScouterScoutDownloadDelete() || this.scoutFormReportMeta) {
            return;
        }
        const matchId = this.getScoutMatchId();
        if (!matchId) {
            return;
        }
        this.api.getData(this.api.apiUrl.getFormScoutReport, { matchId }).subscribe((res: any) => {
            if (res?.status === 200) {
                const apiData = Array.isArray(res?.data) ? (res.data[0] || {}) : (res?.data || {});
                this.applyScouterFormScoutReportMeta(apiData);
            }
        });
    }

    private applyScouterFormScoutReportMeta(apiData: any): void {
        this.scoutFormReportMeta = apiData || {};
        const raw =
            this.scoutFormReportMeta?.maximumPlayerAllow ??
            this.scoutFormReportMeta?.maximumPlayersAllow ??
            this.scoutFormReportMeta?.maxPlayerAllow;
        const parsed = Number(raw);
        this.scouterMaximumPlayerAllow =
            Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
    }

    /**
     * getFormScoutReport for scouter elite football (popup open, add, and view flows).
     */
    private fetchScouterFormScoutReport(
        onComplete?: (apiData: any | null) => void
    ): void {
        if (!this.isScouterEliteFootballMatchContext()) {
            onComplete?.(null);
            return;
        }
        const matchId = this.getScoutMatchId();
        if (!matchId) {
            onComplete?.(null);
            return;
        }
        this.api.getData(this.api.apiUrl.getFormScoutReport, { matchId }).subscribe(
            (res: any) => {
                if (res?.status === 200) {
                    const apiData = Array.isArray(res?.data) ? (res.data[0] || {}) : (res?.data || {});
                    this.applyScouterFormScoutReportMeta(apiData);
                    onComplete?.(apiData);
                    return;
                }
                onComplete?.(null);
            },
            () => onComplete?.(null)
        );
    }

    getScouterMaximumPlayerAllow(): number {
        if (this.scouterMaximumPlayerAllow != null && this.scouterMaximumPlayerAllow > 0) {
            return this.scouterMaximumPlayerAllow;
        }
        return 1;
    }

    canAddScoutFormEntry(): boolean {
        if (!this.isScouterEliteFootballMatchContext() || !this.isScoutEditMode) {
            return false;
        }
        return this.scoutFormEntries.length < this.getScouterMaximumPlayerAllow();
    }

    private notifyScouterMaxPlayersReached(): void {
        const max = this.getScouterMaximumPlayerAllow();
        this.api.toastr.info(
            this.api.currentLanguage === 'en'
                ? `You can add up to ${max} player report${max === 1 ? '' : 's'} for this match.`
                : `يمكنك إضافة ما يصل إلى ${max} تقرير${max === 1 ? '' : 'ات'} لاعب لهذه المباراة.`
        );
    }

    initializeReports() {
        console.log("this initializeReports>>>>>>>>>>>>",this.matchData);
        // Initialize Report and Scout from technical_co_result_doc
        if (this.matchData && this.matchData.technical_co_result_doc && Array.isArray(this.matchData.technical_co_result_doc)) {
            // Check for Report type
            const reportDoc = this.matchData.technical_co_result_doc.find((doc: any) => doc.type === 'Report');
            if (reportDoc && reportDoc.url) {
                this.originalUrlReport = reportDoc.url;
                this.thumbnailUrlReport = reportDoc.url; // You can use thumbnail if available
            }

            // Check for Scout type (FTC and RTC see same reports: Report + Scout)
            const scoutDoc = this.matchData.technical_co_result_doc.find((doc: any) => doc.type === 'Scout');
            if (scoutDoc && scoutDoc.url) {
                this.originalUrlScout = scoutDoc.url;
                this.thumbnailUrlScout = scoutDoc.url; // You can use thumbnail if available
            }
        }

        // Initialize Sela from sela_co_result_doc (for sela_co role)
        if (this.isSelaCoRole() && this.matchData && this.matchData.sela_co_result_doc && Array.isArray(this.matchData.sela_co_result_doc)) {
            // Check for Sela type
            const selaDoc = this.matchData.sela_co_result_doc.find((doc: any) => doc.type === 'Sela');
            if (selaDoc && selaDoc.url) {
                this.originalUrlSela = selaDoc.url;
                this.thumbnailUrlSela = selaDoc.url; // You can use thumbnail if available
            }
        }
    }
    hasReportType(type: 'Report' | 'Scout' | 'Sela'): boolean {
        if (type === 'Scout' && !this.isScoutReportSportAllowed()) {
            return false;
        }
        if (type === 'Sela' && this.isSelaCoRole()) {
            // For Sela report with sela_co role, check sela_co_result_doc
            if (!this.matchData || !this.matchData.sela_co_result_doc || !Array.isArray(this.matchData.sela_co_result_doc)) {
                return false;
            }
            return this.matchData.sela_co_result_doc.some((doc: any) => doc.type === type);
        } else {
            // For Report and Scout, check technical_co_result_doc
            if (!this.matchData || !this.matchData.technical_co_result_doc || !Array.isArray(this.matchData.technical_co_result_doc)) {
                return false;
            }
            // RTC (sela_reg_tech_co) sees same reports as FTC: Report and Scout
            return this.matchData.technical_co_result_doc.some((doc: any) => doc.type === type);
        }
    }

    shouldShowUploadButton(type: 'Report' | 'Scout' | 'Sela'): boolean {
        // For sela_reg_tech_co role and basketball sport, don't show upload buttons (only download)
        if (this.shouldShowOnlyDownload()) {
            return false;
        }
        // For sela_reg_tech_co role in view-only mode, don't show upload buttons
        if (this.isViewOnlyMode()) {
            return false;
        }
        // For FTC (technical_co), disable Scout upload if editing is not allowed
        if (type === 'Scout' && this.userData?.role === 'technical_co' && this.isScoutReportCanBeEdited && typeof this.isScoutReportCanBeEdited === 'function' && !this.isScoutReportCanBeEdited()) {
            return false;
        }
        if (type === 'Report') {
            return !this.thumbnailUrlReport && !this.hasReportType('Report');
        } else if (type === 'Scout') {
            if (!this.isScoutReportSportAllowed()) {
                return false;
            }
            if (this.isScouterEliteFootballMatchContext()) {
                return !this.shouldShowOnlyDownload();
            }
            return !this.thumbnailUrlScout && !this.hasReportType('Scout');
        } else if (type === 'Sela') {
            return !this.thumbnailUrlSela && !this.hasReportType('Sela');
        }
        return false;
    }

    shouldShowDownloadDelete(type: 'Report' | 'Scout' | 'Sela'): boolean {
        if (type === 'Report') {
            return !!(this.thumbnailUrlReport || this.hasReportType('Report'));
        } else if (type === 'Scout') {
            if (!this.isScoutReportSportAllowed()) {
                return false;
            }
            if (this.isScouterEliteFootballMatchContext()) {
                return false;
            }
            return !!(this.thumbnailUrlScout || this.hasReportType('Scout'));
        } else if (type === 'Sela') {
            return !!(this.thumbnailUrlSela || this.hasReportType('Sela'));
        }
        return false;
    }

    isSelaCoRole(): boolean {
        return this.userData?.role === 'sela_co';
    }

    isSelaRegTechCoRole(): boolean {
        return this.userData?.role === 'sela_reg_tech_co';
    }

    isTechnicalCoRole(): boolean {
        return this.userData?.role === 'technical_co';
    }

    isScouterRole(): boolean {
        return this.userData?.role === 'scouter';
    }

    /** Match sport from card data, with activities storage fallback when omitted on the card. */
    private getMatchSportType(): string {
        const fromMatch = (this.matchData?.sportType || '').toString().toLowerCase();
        if (fromMatch) {
            return fromMatch;
        }
        return (this.storageService.getItem('type') || '').toString().toLowerCase();
    }

    /** Scout report UI and APIs are football-only. */
    isScoutReportSportAllowed(): boolean {
        return this.getMatchSportType() === 'football';
    }

    /** Align with My Activities league stage normalization (match card only). */
    private normalizeMatchLeagueStage(value: any): 'GENERAL' | 'REGIONAL' | 'ELITE' | null {
        const raw = String(value || '').trim();
        if (!raw) return null;
        const upper = raw.toUpperCase();
        if (upper === 'GENERAL' || upper === 'REGIONAL' || upper === 'ELITE') return upper;
        const lower = raw.toLowerCase();
        if (lower === 'generalleague') return 'GENERAL';
        if (lower === 'regionalleague') return 'REGIONAL';
        if (lower === 'eliteleague') return 'ELITE';
        return null;
    }

    /**
     * Scouter + football + ELITE; My Activities passes `_activitiesLeagueTab` + merged `sportType`.
     * When league fields are missing on the card, ELITE tab still enables the form-scout-only menu.
     */
    /** Scouter elite football form in Arabic (RTL layout). */
    isScouterFootballRtlForm(): boolean {
        return this.isScouterEliteFootballMatchContext() && this.api.currentLanguage === 'ar';
    }

    getScouterNationalityDisplay(): string {
        if (!this.nationality) {
            return '';
        }
        return this.api.currentLanguage === 'en'
            ? String(this.nationality?.name || '').trim()
            : String(this.nationality?.name_ar || this.nationality?.name || '').trim();
    }

    /** Player name, nationality, school: always readonly in scouter elite football. */
    isScouterElitePrefilledReadonly(): boolean {
        return this.isScouterEliteFootballMatchContext();
    }

    isScouterEntryPlayerSelected(entry: any): boolean {
        return !!this.resolveEntityId(entry?.playerId);
    }

    /** Clears submit validation highlights after team/player dropdown changes (scouter elite football only). */
    private resetScouterScoutFormValidation(): void {
        if (this.isScouterEliteFootballMatchContext()) {
            this.scouterScoutFormSubmitted = false;
        }
    }

    /** Scouter elite: editable only in edit mode after team + player are chosen. */
    canEditScouterEntryFields(entry: any): boolean {
        if (!this.isScouterEliteFootballMatchContext()) {
            return this.isScoutEditMode;
        }
        if (!this.isScoutEditMode) {
            return false;
        }
        return this.isScouterEntryPlayerSelected(entry);
    }

    isScouterEntryDobReadonly(entry: any): boolean {
        if (!this.isScouterEliteFootballMatchContext()) {
            return !this.isScoutEditMode;
        }
        if (!this.canEditScouterEntryFields(entry)) {
            return true;
        }
        return !!entry?.dobFromApi;
    }

    isScouterEntryPlayerNumberReadonly(entry: any): boolean {
        if (!this.isScouterEliteFootballMatchContext()) {
            return !this.isScoutEditMode;
        }
        if (!this.canEditScouterEntryFields(entry)) {
            return true;
        }
        return !!entry?.playerNumberFromApi;
    }

    isScouterEliteFootballMatchContext(): boolean {
        if (!this.isScouterRole()) return false;
        if (!this.isScoutReportSportAllowed()) return false;
        const tab = this.normalizeMatchLeagueStage(this.matchData?._activitiesLeagueTab);
        const rawLeague =
            this.matchData?.leagueType ??
            this.matchData?.leagueInfo?.leagueType ??
            this.matchData?.leagueStage ??
            (this.matchData as any)?.league?.leagueType;
        const matchLeague = this.normalizeMatchLeagueStage(rawLeague);
        if (tab === 'ELITE') {
            if (matchLeague === 'ELITE') return true;
            if (matchLeague === null && (rawLeague === undefined || rawLeague === null || String(rawLeague).trim() === '')) {
                return true;
            }
            return false;
        }
        if (tab == null) {
            return matchLeague === 'ELITE';
        }
        return false;
    }

    // FTC (technical_co): Whether scout report can be edited.
    // Defaults to true if flag is missing to avoid breaking existing flows.
    isScoutReportCanBeEdited(): boolean {
        if (!this.isTechnicalCoRole()) {
            return true;
        }
        const flag = this.matchData?.isScoutReportCanBeEdited;
        return typeof flag === 'boolean' ? flag : true;
    }

    // Check if in view-only mode (for sela_reg_tech_co role when viewing reports)
    isViewOnlyMode(): boolean {
        if (!this.isSelaRegTechCoRole()) {
            return false;
        }
        // If there's any report available, it's view-only mode
        return this.hasReportType('Report') || (this.isScoutReportSportAllowed() && this.hasReportType('Scout'));
    }

    // Check if should show only download (for sela_reg_tech_co role and basketball sport)
    shouldShowOnlyDownload(): boolean {
        // RTC (sela_reg_tech_co) must never see upload actions, across all sports
        return this.isSelaRegTechCoRole();
    }

    closeModal() {
        this.api.hideModal();
        setTimeout(() => {
            jQuery('.fade').remove();
            jQuery('body').removeClass('modal-open').removeAttr('style');
        }, 100);
    }

    onUploadReport() {
        this.reportFileInput.nativeElement.click();
    }

    onUploadScoutReport() {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        if (this.shouldShowScoutForm()) {
            this.openScoutForm();
            return;
        }
        this.scoutReportFileInput.nativeElement.click();
    }

    shouldShowScoutForm(): boolean {
        if (!this.isScoutReportSportAllowed()) {
            return false;
        }
        if (this.isScouterEliteFootballMatchContext()) {
            return true;
        }
        return this.isTechnicalCoRole();
    }

    private getExistingScoutSource(): any {
        return this.matchData?.scoutReportForm
            || this.matchData?.scoutReport
            || this.matchData?.scout_report
            || this.matchData?.scoutReportData
            || this.matchData?.formScoutReport
            || this.matchData;
    }

    private hasExistingScoutFormData(): boolean {
        const src = this.getExistingScoutSource();
        return this.hasSavedScoutFormReport(src);
    }

    /** True when getFormScoutReport (or cached meta) already has a submitted scout form / PDF. */
    private hasSavedScoutFormReport(src: any): boolean {
        if (!src || (typeof src === 'object' && !Array.isArray(src) && Object.keys(src).length === 0)) {
            return false;
        }
        if (src?.pdf_en || src?.pdf_ar) {
            return true;
        }
        if (Array.isArray(src?.reportData) && src.reportData.length > 0) {
            return src.reportData.some((item: any) => this.entryHasSavedScoutData(item));
        }
        const data = this.normalizeScoutReportSource(src);
        if (data?.pdf_en || data?.pdf_ar) {
            return true;
        }
        return this.entryHasSavedScoutData(data);
    }

    canEditScouterScoutDropdowns(): boolean {
        return this.isScoutEditMode;
    }

    isScouterOngoingOrCompletedMatch(): boolean {
        const status = String(this.matchData?.status || '').trim();
        return status === 'Ongoing' || status === 'Completed';
    }

    /** Scouter football: saved report on match (activities API `scouterReportSubmit` or form data). */
    hasScouterSavedReportOnMatch(): boolean {
        if (!this.isScouterEliteFootballMatchContext()) {
            return false;
        }
        const data = this.matchData;
        if (!data) {
            return false;
        }
        if (this.isScouterOngoingOrCompletedMatch() && data?.scouterReportSubmit === true) {
            return true;
        }
        return this.hasSavedScoutFormReport(this.getExistingScoutSource());
    }

    /** Download/Delete on menu when scouter submitted form report (ongoing/completed). */
    shouldShowScouterScoutDownloadDelete(): boolean {
        return this.isScouterEliteFootballMatchContext()
            && this.isScouterOngoingOrCompletedMatch()
            && this.hasScouterSavedReportOnMatch();
    }

    shouldShowViewScoutReport(): boolean {
        if (!this.isScoutReportSportAllowed()) {
            return false;
        }
        if (this.isScouterEliteFootballMatchContext()) {
            return this.hasScouterSavedReportOnMatch() || this.input === 'view';
        }
        return false;
    }

    onScouterScoutReportMenuClick(): void {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        if (this.shouldShowViewScoutReport()) {
            this.fetchAndOpenScoutForm();
            return;
        }
        this.openScoutForm();
    }

    onScouterMenuDownloadScoutReport(event: Event): void {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        event?.stopPropagation();
        if (this.scoutFormReportMeta?.pdf_en || this.scoutFormReportMeta?.pdf_ar) {
            this.onDownloadScoutFormReport();
            return;
        }
        const matchId = this.getScoutMatchId();
        if (!matchId) {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Match ID missing' : 'معرّف المباراة مفقود');
            return;
        }
        this.api.loaderOn(true);
        this.api.getData(this.api.apiUrl.getFormScoutReport, { matchId }).subscribe((res: any) => {
            this.api.loaderOn(false);
            if (res?.status === 200) {
                this.scoutFormReportMeta = Array.isArray(res?.data) ? (res.data[0] || {}) : (res?.data || {});
                this.onDownloadScoutFormReport();
                return;
            }
            this.api.toastr.info(this.api.currentLanguage == 'en' ? 'No scout report file available to download' : 'لا يوجد ملف تقرير كشاف متاح للتنزيل');
        }, () => {
            this.api.loaderOn(false);
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Request failed' : 'فشل الطلب');
        });
    }

    onDeleteScouterScoutFormReport(event: Event): void {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        event?.stopPropagation();
        const matchId = this.getScoutMatchId();
        if (!matchId) {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Match ID missing' : 'معرّف المباراة مفقود');
            return;
        }
        this.api.loaderOn(true);
        this.api.postData(this.api.apiUrl.addFormScoutReport, { matchId, deleteReport: true }).subscribe((res: any) => {
            this.api.loaderOn(false);
            if (res?.status === 200) {
                this.scoutFormReportMeta = null;
                this.scoutFormEntries = [];
                if (this.matchData) {
                    this.matchData.scouterReportSubmit = false;
                    this.matchData.scoutReportForm = null;
                    if (Array.isArray(this.matchData.technical_co_result_doc)) {
                        this.matchData.technical_co_result_doc = this.matchData.technical_co_result_doc.filter(
                            (doc: any) => String(doc?.type || '') !== 'Scout'
                        );
                    }
                }
                this.thumbnailUrlScout = null;
                this.originalUrlScout = null;
                this.api.toastr.success(this.api.currentLanguage == 'en' ? (res?.message?.en || 'Scout report deleted') : (res?.message?.ar || 'تم حذف تقرير الكشاف'));
                try { this.reportSubmitted.emit(); } catch (e) { }
            } else {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? (res?.message?.en || 'Failed to delete scout report') : (res?.message?.ar || 'فشل حذف تقرير الكشاف'));
            }
        }, () => {
            this.api.loaderOn(false);
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Request failed' : 'فشل الطلب');
        });
    }

    onScoutReportTileClick() {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        if (this.isScouterEliteFootballMatchContext()) {
            this.onScouterScoutReportMenuClick();
            return;
        }
        if (this.shouldShowViewScoutReport()) {
            this.fetchAndOpenScoutForm();
            return;
        }
        if (this.shouldShowScoutForm()) {
            this.openScoutForm();
            return;
        }
        this.onUploadScoutReport();
    }

    private normalizeScoutReportSource(src: any): any {
        if (!src) {
            return src;
        }
        if (Array.isArray(src?.reportData) && src.reportData.length > 0) {
            return { ...src, ...src.reportData[0] };
        }
        return src;
    }

    private mapScoutFormFromSource(src: any): any {
        const data = this.normalizeScoutReportSource(src);
        return this.mapScoutEntryFieldsFromData(data);
    }

    /** Normalize API ids (string | { _id } | ObjectId) for select ngModel binding. */
    resolveEntityId(value: any): string {
        if (value == null || value === '') {
            return '';
        }
        if (typeof value === 'object') {
            return String(value._id ?? value.id ?? '').trim();
        }
        return String(value).trim();
    }

    compareScoutSelectValues = (a: any, b: any): boolean => {
        return this.resolveEntityId(a) === this.resolveEntityId(b);
    };

    private mapScoutEntryFieldsFromData(data: any): any {
        const forScouterElite = this.isScouterEliteFootballMatchContext();
        const rating = (key: string) => {
            const parsed = this.parseRating(data?.[key]);
            if (forScouterElite) {
                return parsed ?? '';
            }
            return parsed ?? 1;
        };
        return {
            teamId: this.resolveEntityId(data?.teamId),
            playerId: this.resolveEntityId(data?.playerId),
            schoolId: this.resolveEntityId(data?.schoolId),
            schoolName: data?.schoolName || '',
            playerNumber: data?.playerNumber || '',
            date: this.formatDateForInput(data?.date || this.matchData?.date || this.matchData?.matchDate || this.matchData?.matchStartDate),
            ageCategory: data?.ageCategory || this.getAgeCategory(),
            position: data?.position || '',
            preferredFoot: data?.preferredFoot || '',
            technicalRating: rating('technicalRating'),
            technicalNotes: data?.technicalNotes || '',
            tacticalRating: rating('tacticalRating'),
            tacticalNotes: data?.tacticalNotes || '',
            physicalRating: rating('physicalRating'),
            physicalNotes: data?.physicalNotes || '',
            mentalRating: rating('mentalRating'),
            mentalNotes: data?.mentalNotes || '',
            nationality: data?.nationality || '',
            dob: this.formatDateForInput(data?.dob),
            dobFromApi: !!data?.dob,
            playerNumberFromApi: !!data?.playerNumber,
            generalNotes: data?.generalNotes || '',
            playerDisplayNameEn: this.resolveScouterSavedPlayerDisplayName(data, 'en'),
            playerDisplayNameAr: this.resolveScouterSavedPlayerDisplayName(data, 'ar'),
        };
    }

    private resolveScouterSavedPlayerDisplayName(data: any, lang: 'en' | 'ar'): string {
        if (!data) {
            return '';
        }
        const playerInfo = data?.playerInfo || data?.playerDetails || data?.player;
        const source = playerInfo && typeof playerInfo === 'object' ? playerInfo : data;
        if (lang === 'ar') {
            return (
                data?.playerDisplayNameAr ||
                this.buildScouterPlayerNameFromParts(source, 'ar') ||
                source?.arabicFullName ||
                source?.fullNameArabic ||
                ''
            ).trim();
        }
        return (
            data?.playerDisplayNameEn ||
            this.buildScouterPlayerNameFromParts(source, 'en') ||
            source?.fullName ||
            ''
        ).trim();
    }

    private buildScouterPlayerNameFromParts(player: any, lang: 'en' | 'ar'): string {
        if (!player) {
            return '';
        }
        if (lang === 'ar') {
            const parts = [
                player.firstNameArabic,
                player.middleNameArabic,
                player.lastNameArabic,
            ].filter((part: any) => String(part || '').trim());
            return parts.join(' ').trim();
        }
        const parts = [
            player.firstName,
            player.middleName,
            player.lastName,
        ].filter((part: any) => String(part || '').trim());
        return parts.join(' ').trim();
    }

    private getScouterPlayerDisplayNameForLang(player: any, lang: 'en' | 'ar'): string {
        if (!player) {
            return '';
        }
        const fromParts = this.buildScouterPlayerNameFromParts(player, lang);
        if (fromParts) {
            return fromParts;
        }
        if (lang === 'ar') {
            return String(player.arabicFullName || player.fullNameArabic || player.fullName || '').trim();
        }
        return String(player.fullName || player.arabicFullName || player.fullNameArabic || '').trim();
    }

    private wrapScoutEntry(fields: any): any {
        return {
            ...fields,
            _entryId: this.scouterEntryIdCounter++,
            teamPlayers: [],
            playerIdSearch: new FormControl(''),
            loadingPlayers: false,
        };
    }

    private parseScouterTeamPlayersResponse(resp: any): any[] {
        const payload = resp?.data;
        if (Array.isArray(payload)) {
            return payload;
        }
        if (Array.isArray(payload?.data)) {
            return payload.data;
        }
        if (Array.isArray(resp?.data?.data)) {
            return resp.data.data;
        }
        return [];
    }

    private decorateScouterTeamPlayers(players: any[]): any[] {
        if (!Array.isArray(players)) {
            return [];
        }
        return players.map((player) => ({
            ...player,
            _id: this.resolveEntityId(player?._id ?? player?.id),
            scouterSelectLabel: this.getScouterPlayerDisplayName(player),
        }));
    }

    private ensureScouterEntryPlayerInDropdownList(entry: any): void {
        const playerId = this.resolveEntityId(entry?.playerId);
        if (!playerId) {
            return;
        }
        const players = Array.isArray(entry?.teamPlayers) ? entry.teamPlayers : [];
        const exists = players.some(
            (p: any) => this.resolveEntityId(p?._id ?? p?.id) === playerId
        );
        if (exists) {
            return;
        }
        const label = this.getScouterPlayerDisplayName({ _id: playerId }) || 'Player';
        entry.teamPlayers = [
            {
                _id: playerId,
                scouterSelectLabel: label,
            },
            ...players,
        ];
    }

    getScouterFilteredTeamPlayers(entry: any, entryIndex?: number): any[] {
        const players = Array.isArray(entry?.teamPlayers) ? entry.teamPlayers : [];
        const usedElsewhere = this.getScouterPlayerIdsUsedInOtherEntries(entryIndex);
        const available = players.filter((player: any) => {
            const id = this.resolveEntityId(player?._id ?? player?.id);
            return !id || !usedElsewhere.has(id);
        });
        const query = (entry?.playerIdSearch?.value || '').toString().trim().toLowerCase();
        if (!query) {
            return available;
        }
        return available.filter((player: any) => {
            const label = (
                player?.scouterSelectLabel ||
                this.getScouterPlayerDisplayName(player) ||
                ''
            ).toLowerCase();
            return label.includes(query);
        });
    }

    private getScouterPlayerIdsUsedInOtherEntries(excludeEntryIndex?: number): Set<string> {
        const used = new Set<string>();
        this.scoutFormEntries.forEach((entry, index) => {
            if (excludeEntryIndex !== undefined && excludeEntryIndex !== null && index === excludeEntryIndex) {
                return;
            }
            const playerId = this.resolveEntityId(entry?.playerId);
            if (playerId) {
                used.add(playerId);
            }
        });
        return used;
    }

    isScouterPlayerDuplicateInReport(entryIndex: number, playerId?: string): boolean {
        if (!this.isScouterEliteFootballMatchContext()) {
            return false;
        }
        const normalizedId = this.resolveEntityId(
            playerId ?? this.scoutFormEntries[entryIndex]?.playerId
        );
        if (!normalizedId) {
            return false;
        }
        return this.scoutFormEntries.some((entry, index) => {
            if (index === entryIndex) {
                return false;
            }
            return this.resolveEntityId(entry?.playerId) === normalizedId;
        });
    }

    hasDuplicateScouterPlayersInReport(): boolean {
        if (!this.isScouterEliteFootballMatchContext()) {
            return false;
        }
        const seen = new Set<string>();
        for (const entry of this.scoutFormEntries) {
            const playerId = this.resolveEntityId(entry?.playerId);
            if (!playerId) {
                continue;
            }
            if (seen.has(playerId)) {
                return true;
            }
            seen.add(playerId);
        }
        return false;
    }

    private notifyScouterDuplicatePlayer(): void {
        this.api.toastr.error(
            this.api.currentLanguage === 'en'
                ? 'Each player can only be included once in this report'
                : 'لا يمكن إضافة نفس اللاعب أكثر من مرة في هذا التقرير'
        );
    }

    private resetScouterEntryPlayerSearch(entry: any): void {
        if (entry?.playerIdSearch?.setValue) {
            entry.playerIdSearch.setValue('', { emitEvent: false });
        }
    }

    private createEmptyScoutEntry(): any {
        return this.wrapScoutEntry(this.mapScoutEntryFieldsFromData({}));
    }

    private buildScoutFormEntriesFromSource(src: any): any[] {
        this.scouterEntryIdCounter = 1;
        if (!src) {
            return [this.createEmptyScoutEntry()];
        }
        const reportData = Array.isArray(src.reportData) ? src.reportData : null;
        if (reportData && reportData.length > 0) {
            const entries = reportData.map((item: any) => this.wrapScoutEntry(this.mapScoutEntryFieldsFromData(item)));
            this.normalizeScouterEntriesSharedMatchDate(entries);
            return entries;
        }
        if (this.entryHasSavedScoutData(src)) {
            const normalized = this.normalizeScoutReportSource(src);
            const entries = [this.wrapScoutEntry(this.mapScoutEntryFieldsFromData(normalized))];
            this.normalizeScouterEntriesSharedMatchDate(entries);
            return entries;
        }
        return [this.createEmptyScoutEntry()];
    }

    private entryHasSavedScoutData(item: any): boolean {
        if (!item) {
            return false;
        }
        return !!(
            item.playerId ||
            item.technicalNotes ||
            item.tacticalNotes ||
            item.physicalNotes ||
            item.mentalNotes ||
            item.generalNotes
        );
    }

    trackScoutFormEntry(_index: number, entry: any): number {
        return entry?._entryId ?? _index;
    }

    getScouterSharedMatchDate(): string {
        return this.scoutFormEntries?.[0]?.date || '';
    }

    private syncScouterMatchDateToAllEntries(matchDate?: string): void {
        if (!this.isScouterEliteFootballMatchContext() || !this.scoutFormEntries?.length) {
            return;
        }
        const shared = matchDate !== undefined ? matchDate : this.getScouterSharedMatchDate();
        this.scoutFormEntries.forEach((entry, index) => {
            if (index > 0) {
                entry.date = shared;
            }
        });
    }

    onScouterMatchDateChange(matchDate: string): void {
        if (!this.isScouterEliteFootballMatchContext()) {
            return;
        }
        const normalized = matchDate || '';
        if (this.scoutFormEntries[0]) {
            this.scoutFormEntries[0].date = normalized;
        }
        this.syncScouterMatchDateToAllEntries(normalized);
    }

    private normalizeScouterEntriesSharedMatchDate(entries: any[]): void {
        if (!this.isScouterEliteFootballMatchContext() || !entries?.length) {
            return;
        }
        const shared =
            entries[0]?.date ||
            this.formatDateForInput(
                this.matchData?.date || this.matchData?.matchDate || this.matchData?.matchStartDate
            ) ||
            '';
        entries.forEach((entry) => {
            entry.date = shared;
        });
    }

    addScoutFormEntry(): void {
        if (!this.isScouterEliteFootballMatchContext() || !this.isScoutEditMode) {
            return;
        }
        if (!this.canAddScoutFormEntry()) {
            this.notifyScouterMaxPlayersReached();
            return;
        }
        const newEntry = this.createEmptyScoutEntry();
        const sharedDate = this.getScouterSharedMatchDate();
        if (sharedDate) {
            newEntry.date = sharedDate;
        }
        this.scoutFormEntries = [...this.scoutFormEntries, newEntry];
    }

    removeScoutFormEntry(index: number): void {
        if (!this.isScouterEliteFootballMatchContext() || !this.isScoutEditMode || this.scoutFormEntries.length <= 1) {
            return;
        }
        this.scoutFormEntries = this.scoutFormEntries.filter((_, i) => i !== index);
    }

    canRemoveScoutFormEntry(): boolean {
        return this.isScouterEliteFootballMatchContext() && this.isScoutEditMode && this.scoutFormEntries.length > 1;
    }

    private fetchAndOpenScoutForm() {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        const matchId = this.getScoutMatchId();
        if (!matchId) {
            this.openScoutForm();
            return;
        }
        this.api.loaderOn(true);
        this.fetchScouterFormScoutReport((apiData) => {
            this.api.loaderOn(false);
            if (apiData) {
                const hasSaved = this.hasSavedScoutFormReport(apiData);
                if (this.isScouterEliteFootballMatchContext()) {
                    this.scoutFormEntries = this.buildScoutFormEntriesFromSource(apiData);
                    this.initScouterMatchLevelFieldsFromSource(apiData);
                    this.scouterScoutFormSubmitted = false;
                    this.isScoutEditMode = this.input === 'view' ? false : !hasSaved;
                } else {
                    this.scoutForm = this.mapScoutFormFromSource(apiData);
                    this.isScoutEditMode = false;
                }
                this.showScoutForm = true;
                this.initScouterTeamPlayerDropdowns();
                if (this.isScouterEliteFootballViewMode()) {
                    this.initScouterViewExpandedState();
                }
                return;
            }
            this.openScoutForm();
        });
    }

    openScoutForm() {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        const openForm = () => {
            this.resetScoutForm();
            this.isScoutEditMode = true;
            this.scouterScoutFormSubmitted = false;
            this.scoutFormReportMeta = this.scoutFormReportMeta || null;
            if (this.isScouterEliteFootballMatchContext() && this.scoutFormEntries.length === 0) {
                this.scoutFormEntries = [this.createEmptyScoutEntry()];
            }
            this.initScouterMatchLevelFieldsFromSource(this.scoutFormReportMeta || this.getExistingScoutSource());
            this.showScoutForm = true;
            this.initScouterTeamPlayerDropdowns();
        };
        if (this.isScouterEliteFootballMatchContext() && this.scouterMaximumPlayerAllow == null) {
            this.api.loaderOn(true);
            this.fetchScouterFormScoutReport(() => {
                this.api.loaderOn(false);
                openForm();
            });
            return;
        }
        openForm();
    }

    closeScoutForm() {
        this.showScoutForm = false;
        this.isScoutEditMode = true;
        this.scouterTeamPlayers = [];
        this.scoutFormEntries = [];
        this.scouterScoutFormSubmitted = false;
        this.scouterRatingEditing = {};
        this.scouterViewExpandedEntries = {};
    }

    shouldShowScouterTeamPlayerDropdowns(): boolean {
        return this.isScouterEliteFootballMatchContext();
    }

    private getScouterMatchTeamDisplayName(side: 'a' | 'b'): string {
        const rawName = side === 'a' ? this.getTeamADisplayName() : this.getTeamBDisplayName();
        const fixed = this.api.fixTeamName(rawName);
        return fixed === '--' ? '' : fixed;
    }

    private buildScouterMatchTeams(): Array<{ _id: string; name: string }> {
        const teams: Array<{ _id: string; name: string }> = [];
        const teamAId = this.matchData?.teamId_a?._id || this.matchData?.teamId_a || this.matchData?.teamId_a_Info?._id;
        const teamBId = this.matchData?.teamId_b?._id || this.matchData?.teamId_b || this.matchData?.teamId_b_Info?._id;
        const teamAName = this.getScouterMatchTeamDisplayName('a');
        const teamBName = this.getScouterMatchTeamDisplayName('b');
        const normalizedA = this.resolveEntityId(teamAId);
        const normalizedB = this.resolveEntityId(teamBId);
        if (normalizedA) {
            teams.push({ _id: normalizedA, name: teamAName || '-' });
        }
        if (normalizedB && normalizedB !== normalizedA) {
            teams.push({ _id: normalizedB, name: teamBName || '-' });
        }
        return teams;
    }

    initScouterTeamPlayerDropdowns(): void {
        if (!this.shouldShowScouterTeamPlayerDropdowns()) {
            this.scouterMatchTeams = [];
            this.scouterTeamPlayers = [];
            return;
        }
        this.scouterMatchTeams = this.buildScouterMatchTeams();
        if (this.isScouterEliteFootballMatchContext()) {
            this.initScouterEntriesPlayers();
            return;
        }
        const teamId = this.scoutForm?.teamId;
        if (teamId) {
            this.loadScouterTeamPlayers(teamId, this.scoutForm?.playerId);
        } else {
            this.scouterTeamPlayers = [];
        }
    }

    private initScouterEntriesPlayers(): void {
        this.scoutFormEntries.forEach((entry, index) => {
            if (entry?.teamId) {
                this.loadScouterTeamPlayersForEntry(index, entry.teamId, entry.playerId);
            } else {
                entry.teamPlayers = [];
            }
        });
    }

    onScouterTeamChange(entryIndex: number, teamId: string): void {
        if (this.isScouterEliteFootballMatchContext()) {
            const entry = this.scoutFormEntries[entryIndex];
            if (!entry) {
                return;
            }
            const newTeamId = this.resolveEntityId(teamId);
            // Read previous value before assignment ([ngModel] one-way — not updated yet on ngModelChange).
            const prevTeamId = this.resolveEntityId(entry.teamId);
            // Ignore spurious empty change when select is re-enabled (view → edit).
            if (!newTeamId && prevTeamId) {
                return;
            }
            if (newTeamId === prevTeamId) {
                return;
            }
            this.resetScouterScoutFormValidation();
            entry.teamId = newTeamId;
            entry.playerId = '';
            entry.schoolId = '';
            entry.schoolName = '';
            entry.dob = '';
            entry.dobFromApi = false;
            entry.playerNumber = '';
            entry.playerNumberFromApi = false;
            entry.teamPlayers = [];
            this.resetScouterEntryPlayerSearch(entry);
            if (!newTeamId) {
                return;
            }
            this.loadScouterTeamPlayersForEntry(entryIndex, newTeamId);
            return;
        }
        this.scoutForm.teamId = this.resolveEntityId(teamId);
        this.scoutForm.playerId = '';
        this.scoutForm.schoolId = '';
        this.scouterTeamPlayers = [];
        if (!teamId) {
            return;
        }
        this.loadScouterTeamPlayers(teamId);
    }

    onScouterPlayerChange(entryIndex: number, playerId: string): void {

        if (this.isScouterEliteFootballMatchContext()) {
            const entry = this.scoutFormEntries[entryIndex];
            if (!entry) {
                return;
            }
            const newPlayerId = this.resolveEntityId(playerId);
            const prevPlayerId = this.resolveEntityId(entry.playerId);
            if (!newPlayerId && prevPlayerId) {
                return;
            }
            if (newPlayerId !== prevPlayerId) {
                this.resetScouterScoutFormValidation();
            }
            if (newPlayerId && this.isScouterPlayerDuplicateInReport(entryIndex, newPlayerId)) {
                entry.playerId = prevPlayerId;
                this.scouterScoutFormSubmitted = true;
                this.notifyScouterDuplicatePlayer();
                return;
            }
            entry.playerId = newPlayerId;
            if (!newPlayerId) {
                entry.schoolId = '';
                entry.schoolName = '';
                entry.dob = '';
                entry.dobFromApi = false;
                entry.playerNumber = '';
                entry.playerNumberFromApi = false;
                return;
            }
            const player = (entry.teamPlayers || []).find(
                (p: any) => this.resolveEntityId(p?._id) === newPlayerId
            );
            if (player) {
                this.applyScouterPlayerSelectionToEntry(entry, player);
            } else if (newPlayerId === prevPlayerId && this.resolveEntityId(entry.schoolId)) {
                entry.schoolName = this.getScouterEntrySchoolDisplayName(entry);
            }
            return;
        }
        this.scoutForm.playerId = this.resolveEntityId(playerId);
        if (!playerId) {
            this.scoutForm.schoolId = '';
            return;
        }
        const player = this.scouterTeamPlayers.find((p: any) => p?._id === playerId);
        if (player) {
            this.applyScouterPlayerSelection(player);
        }
    }

    private loadScouterTeamPlayersForEntry(entryIndex: number, teamId: string, selectedPlayerId?: string): void {
        const entry = this.scoutFormEntries[entryIndex];
        if (entry && !entry.playerIdSearch) {
            entry.playerIdSearch = new FormControl('');
        }
        const matchId = this.getScoutMatchId();
        const normalizedTeamId = this.resolveEntityId(teamId);
        const normalizedPlayerId = this.resolveEntityId(selectedPlayerId);
        if (!entry || !normalizedTeamId || !matchId) {
            if (entry) {
                entry.teamPlayers = [];
            }
            return;
        }
        entry.teamId = normalizedTeamId;
        if (normalizedPlayerId) {
            entry.playerId = normalizedPlayerId;
        }
        entry.loadingPlayers = true;
        this.api.getData(this.api.apiUrl.teamPlayers, { teamId: normalizedTeamId, matchId }).subscribe((resp: any) => {
            entry.loadingPlayers = false;
            entry.teamPlayers = this.decorateScouterTeamPlayers(this.parseScouterTeamPlayersResponse(resp));
            if (normalizedPlayerId) {
                const player = entry.teamPlayers.find(
                    (p: any) => this.resolveEntityId(p?._id ?? p?.id) === normalizedPlayerId
                );
                if (player) {
                    this.applyScouterPlayerSelectionToEntry(entry, player);
                }
            }
            this.ensureScouterEntryPlayerInDropdownList(entry);
        }, () => {
            entry.loadingPlayers = false;
            entry.teamPlayers = [];
            this.resetScouterEntryPlayerSearch(entry);
        });
    }

    private loadScouterTeamPlayers(teamId: string, selectedPlayerId?: string): void {
        const matchId = this.getScoutMatchId();
        if (!teamId || !matchId) {
            this.scouterTeamPlayers = [];
            return;
        }
        this.loadingScouterPlayers = true;
        this.api.getData(this.api.apiUrl.teamPlayers, { teamId, matchId }).subscribe((resp: any) => {
            this.loadingScouterPlayers = false;
            const players = resp?.data?.data;
            this.scouterTeamPlayers = Array.isArray(players) ? players : [];
            if (selectedPlayerId) {
                const player = this.scouterTeamPlayers.find((p: any) => p?._id === selectedPlayerId);
                if (player) {
                    this.applyScouterPlayerSelection(player);
                }
            }
        }, () => {
            this.loadingScouterPlayers = false;
            this.scouterTeamPlayers = [];
        });
    }

    getScouterPlayerDisplayName(player: any): string {
        const lang: 'en' | 'ar' = this.api.currentLanguage === 'ar' ? 'ar' : 'en';
        return this.getScouterPlayerDisplayNameForLang(player, lang);
    }

    getScouterEntryPlayerViewName(entry: any): string {
        if (!entry) {
            return '';
        }
        const lang: 'en' | 'ar' = this.api.currentLanguage === 'ar' ? 'ar' : 'en';
        const fromList = this.getSelectedPlayerName(entry, lang);
        if (fromList) {
            return fromList;
        }
        const stored = lang === 'ar' ? entry.playerDisplayNameAr : entry.playerDisplayNameEn;
        if (stored) {
            return String(stored).trim();
        }
        return String(entry.playerDisplayNameEn || entry.playerDisplayNameAr || '').trim();
    }

    getSelectedPlayerName(entry: any, lang?: 'en' | 'ar'): string {
        if (!entry?.playerId) {
            return '';
        }
        const resolvedLang: 'en' | 'ar' = lang || (this.api.currentLanguage === 'ar' ? 'ar' : 'en');
        if (Array.isArray(entry.teamPlayers) && entry.teamPlayers.length > 0) {
            const selectedPlayer = entry.teamPlayers.find(
                (player: any) => this.resolveEntityId(player?._id ?? player?.id) === this.resolveEntityId(entry.playerId)
            );
            if (selectedPlayer) {
                return this.getScouterPlayerDisplayNameForLang(selectedPlayer, resolvedLang);
            }
        }
        const stored = resolvedLang === 'ar' ? entry.playerDisplayNameAr : entry.playerDisplayNameEn;
        return stored ? String(stored).trim() : '';
    }

    private getSchoolInfoFromPlayer(player: any): any {
        const schoolInfo = player?.schoolInfo;
        if (Array.isArray(schoolInfo) && schoolInfo.length > 0) {
            return schoolInfo[0];
        }
        if (schoolInfo && typeof schoolInfo === 'object') {
            return schoolInfo;
        }
        return null;
    }

    getScouterEntrySchoolDisplayName(entry: any): string {
        if (!entry) {
            return '';
        }
        if (entry.schoolName) {
            return entry.schoolName;
        }
        const schoolId = this.resolveEntityId(entry.schoolId);
        if (!schoolId) {
            return '';
        }
        const schoolAInfo = this.matchData?.school_a_Info || this.matchData?.schoolAInfo;
        const schoolBInfo = this.matchData?.school_b_Info || this.matchData?.schoolBInfo;
        if (this.resolveEntityId(schoolAInfo?._id || schoolAInfo) === schoolId) {
            return this.getSchoolName(schoolAInfo);
        }
        if (this.resolveEntityId(schoolBInfo?._id || schoolBInfo) === schoolId) {
            return this.getSchoolName(schoolBInfo);
        }
        return '';
    }

    private patchScouterPlayerDerivedFields(target: any, player: any): void {
        if (!target || !player) {
            return;
        }
        const school = this.getSchoolInfoFromPlayer(player);
        target.schoolId = this.resolveEntityId(school?._id || school);
        target.schoolName = this.getSchoolName(school);
        const dobFromApi = this.formatConvertedDobForInput(player.convertedDOB);
        if (dobFromApi) {
            target.dob = dobFromApi;
            target.dobFromApi = true;
        } else {
            target.dobFromApi = false;
        }
        const playerNum = player.playerNumber ?? player.jerseyNumber ?? player.jerseyNo ?? player.shirtNumber;
        if (playerNum !== undefined && playerNum !== null && String(playerNum).trim() !== '') {
            target.playerNumber = String(playerNum).replace(/\D/g, '');
            target.playerNumberFromApi = true;
        } else {
            target.playerNumberFromApi = false;
        }
        target.playerDisplayNameEn = this.getScouterPlayerDisplayNameForLang(player, 'en');
        target.playerDisplayNameAr = this.getScouterPlayerDisplayNameForLang(player, 'ar');
    }

    private applyScouterPlayerSelection(player: any): void {
        this.patchScouterPlayerDerivedFields(this.scoutForm, player);
    }

    private applyScouterPlayerSelectionToEntry(entry: any, player: any): void {
        this.patchScouterPlayerDerivedFields(entry, player);
    }

    private ensureScouterEntriesDropdownData(): void {
        if (!this.shouldShowScouterTeamPlayerDropdowns()) {
            return;
        }
        this.scouterMatchTeams = this.buildScouterMatchTeams();
        this.scoutFormEntries.forEach((entry, index) => {
            entry.teamId = this.resolveEntityId(entry.teamId);
            entry.playerId = this.resolveEntityId(entry.playerId);
            entry.schoolId = this.resolveEntityId(entry.schoolId);
            if (Array.isArray(entry.teamPlayers) && entry.teamPlayers.length > 0) {
                entry.teamPlayers = this.decorateScouterTeamPlayers(entry.teamPlayers);
                this.ensureScouterEntryPlayerInDropdownList(entry);
            }
            if (entry.teamId && (!Array.isArray(entry.teamPlayers) || entry.teamPlayers.length === 0)) {
                this.loadScouterTeamPlayersForEntry(index, entry.teamId, entry.playerId);
            } else if (entry.schoolId && !entry.schoolName) {
                entry.schoolName = this.getScouterEntrySchoolDisplayName(entry);
            }
        });
    }

    enableScoutEditMode() {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        this.isScoutEditMode = true;
        this.ensureScouterEntriesDropdownData();
    }

    onDownloadScoutFormReport() {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        const langKey = this.api.currentLanguage === 'ar' ? 'pdf_ar' : 'pdf_en';
        const fallbackKey = this.api.currentLanguage === 'ar' ? 'pdf_en' : 'pdf_ar';
        const pdfUrl = this.scoutFormReportMeta?.[langKey] || this.scoutFormReportMeta?.[fallbackKey];
        if (pdfUrl) {
            this.downloadFile(pdfUrl, 'scout-report.pdf');
            return;
        }
        // Fallback: preserve old behavior for existing scout file.
        if (this.originalUrlScout || this.hasReportType('Scout')) {
            this.onDownloadReport('Scout');
            return;
        }
        this.api.toastr.info(this.api.currentLanguage == 'en' ? 'No scout report file available to download' : 'لا يوجد ملف تقرير كشاف متاح للتنزيل');
    }

    private formatDateForInput(dateValue: any): string {
        if (!dateValue) {
            return '';
        }
        const date = new Date(dateValue);
        if (Number.isNaN(date.getTime())) {
            return '';
        }
        return date.toISOString().slice(0, 10);
    }

    /** Map teamPlayers API `convertedDOB` { year, month, day } to HTML date input (yyyy-MM-dd). */
    private formatConvertedDobForInput(convertedDOB: any): string {
        if (!convertedDOB || typeof convertedDOB !== 'object') {
            return '';
        }
        const year = Number(convertedDOB.year);
        const month = Number(convertedDOB.month);
        const day = Number(convertedDOB.day);
        if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
            return '';
        }
        if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
            return '';
        }
        const mm = String(month).padStart(2, '0');
        const dd = String(day).padStart(2, '0');
        return `${year}-${mm}-${dd}`;
    }

    getScouterScoutName(): string {
        const u = this.userData;
        if (!u) {
            return '';
        }
        if (u.fullName) {
            return String(u.fullName).trim();
        }
        const parts = [u.firstName, u.middleName, u.lastName].filter((p: any) => String(p || '').trim());
        return parts.join(' ').trim() || String(u.name || '').trim();
    }

    isScouterEliteFootballViewMode(): boolean {
        return this.isScouterEliteFootballMatchContext() && this.showScoutForm && !this.isScoutEditMode;
    }

    /** Download/delete on read-only view only; hidden while adding/editing the scout form. */
    shouldShowScouterViewFormDownloadDelete(): boolean {
        return this.isScouterEliteFootballViewMode();
    }

    formatScouterViewDate(dateValue: any): string {
        if (!dateValue) {
            return '-';
        }
        const date = new Date(dateValue);
        if (Number.isNaN(date.getTime())) {
            return '-';
        }
        const dd = String(date.getDate()).padStart(2, '0');
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const yyyy = date.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
    }

    getScouterViewDisplayText(value: any): string {
        const text = String(value ?? '').trim();
        return text || '-';
    }

    getScouterViewMatchDate(): string {
        const first = this.scoutFormEntries?.[0];
        return this.formatScouterViewDate(first?.date);
    }

    getScouterRatingViewValue(
        entry: any,
        field: 'technicalRating' | 'tacticalRating' | 'physicalRating' | 'mentalRating'
    ): string {
        const n = this.parseRating(entry?.[field]);
        return n === null ? '-' : String(n);
    }

    getScouterPreferredFootViewLabel(entry: any): string {
        if (entry?.preferredFoot === 'left') {
            return this.api.currentLanguage === 'en' ? 'Left' : 'اليسار';
        }
        if (entry?.preferredFoot === 'right') {
            return this.api.currentLanguage === 'en' ? 'Right' : 'اليمين';
        }
        return '-';
    }

    getScouterViewNationality(): string {
        return this.getScouterViewDisplayText(this.getScouterNationalityDisplay());
    }

    private initScouterViewExpandedState(): void {
        this.scouterViewExpandedEntries = {};
        (this.scoutFormEntries || []).forEach((_, index) => {
            this.scouterViewExpandedEntries[index] = false;
        });
    }

    toggleScouterViewPlayerSection(index: number): void {
        if (!this.isScouterEliteFootballViewMode()) {
            return;
        }
        this.scouterViewExpandedEntries[index] = !this.scouterViewExpandedEntries[index];
    }

    isScouterViewPlayerExpanded(index: number): boolean {
        return !!this.scouterViewExpandedEntries[index];
    }

    private initScouterMatchLevelFieldsFromSource(src?: any): void {
        if (!this.isScouterEliteFootballMatchContext()) {
            return;
        }
        const first = Array.isArray(src?.reportData) ? src.reportData[0] : src;
        const savedA = first?.teamAScore;
        const savedB = first?.teamBScore;
        this.scouterMatchResultA =
            savedA !== undefined && savedA !== null && savedA !== ''
                ? String(savedA)
                : '';
        this.scouterMatchResultB =
            savedB !== undefined && savedB !== null && savedB !== ''
                ? String(savedB)
                : '';
    }

    private scouterRatingEditKey(entryIndex: number, field: string): string {
        return `${entryIndex}__${field}`;
    }

    private isScouterRatingFieldFocused(entryIndex: number, field: string): boolean {
        return !!this.scouterRatingEditing[this.scouterRatingEditKey(entryIndex, field)];
    }

    onScouterRatingFocus(
        field: 'technicalRating' | 'tacticalRating' | 'physicalRating' | 'mentalRating',
        entryIndex: number
    ): void {
        if (!this.isScouterEliteFootballMatchContext()) {
            return;
        }
        const entry = this.scoutFormEntries[entryIndex];
        if (!entry || !this.canEditScouterEntryFields(entry)) {
            return;
        }
        this.scouterRatingEditing[this.scouterRatingEditKey(entryIndex, field)] = true;
    }

    onScouterRatingBlur(
        field: 'technicalRating' | 'tacticalRating' | 'physicalRating' | 'mentalRating',
        entryIndex: number,
        event?: Event
    ): void {
        if (!this.isScouterEliteFootballMatchContext()) {
            return;
        }
        delete this.scouterRatingEditing[this.scouterRatingEditKey(entryIndex, field)];
        const target = this.scoutFormEntries[entryIndex];
        if (!target) {
            return;
        }
        const n = this.parseRating(target[field]);
        if (n === null) {
            target[field] = '';
        }
        if (event?.target) {
            (event.target as HTMLInputElement).value = this.formatScouterRatingInputDisplay(target[field]);
        }
    }

    /** Scouter elite: empty → placeholder; valid 1–10 → "n/10". */
    private formatScouterRatingInputDisplay(value: any): string {
        const n = this.parseRating(value);
        return n === null ? '' : `${n}/10`;
    }

    getScouterRatingDisplayValue(
        entry: any,
        field: 'technicalRating' | 'tacticalRating' | 'physicalRating' | 'mentalRating',
        entryIndex: number
    ): string {
        if (!entry) {
            return '';
        }
        if (this.isScouterRatingFieldFocused(entryIndex, field)) {
            const n = this.parseRating(entry[field]);
            return n === null ? '' : String(n);
        }
        return this.formatScouterRatingInputDisplay(entry[field]);
    }

    onScouterRatingInputChange(
        field: 'technicalRating' | 'tacticalRating' | 'physicalRating' | 'mentalRating',
        entryIndex: number,
        event: Event
    ): void {
        if (!this.isScouterEliteFootballMatchContext()) {
            return;
        }
        const input = event.target as HTMLInputElement;
        const target = this.scoutFormEntries[entryIndex];
        if (!target || !this.canEditScouterEntryFields(target)) {
            return;
        }
        const raw = input.value.replace(/\/10/gi, '').replace(/\D/g, '');
        if (!raw) {
            target[field] = '';
            input.value = '';
            return;
        }
        let num = parseInt(raw.slice(0, 2), 10);
        if (!Number.isFinite(num)) {
            target[field] = '';
            input.value = '';
            return;
        }
        if (num < 1) {
            num = 1;
        }
        if (num > 10) {
            num = 10;
        }
        target[field] = num;
        delete this.scouterRatingEditing[this.scouterRatingEditKey(entryIndex, field)];
        input.value = `${num}/10`;
    }

    // sanitizeScouterMatchResultInput(side: 'A' | 'B'): void {
    //     if (!this.isScouterEliteFootballMatchContext()) {
    //         return;
    //     }
    //     const firstEntry = this.scoutFormEntries[0];
    //     if (!firstEntry || !this.canEditScouterEntryFields(firstEntry)) {
    //         return;
    //     }
    //     const digits = String(side === 'A' ? this.scouterMatchResultA : this.scouterMatchResultB).replace(/\D/g, '');
    //     const value = digits === '' ? '0' : digits;
    //     if (side === 'A') {
    //         this.scouterMatchResultA = value;
    //     } else {
    //         this.scouterMatchResultB = value;
    //     }
    // }
    sanitizeScouterMatchResultInput(side: 'A' | 'B'): void {
        if (!this.isScouterEliteFootballMatchContext()) {
            return;
        }
    
        const firstEntry = this.scoutFormEntries[0];
    
        if (!firstEntry || !this.canEditScouterEntryFields(firstEntry)) {
            return;
        }
    
        const digits = String(
            side === 'A' ? this.scouterMatchResultA : this.scouterMatchResultB
        )
            .replace(/\D/g, '')
            .slice(0, 3); // allow only 3 digits
    
        const value = digits === '' ? '0' : digits;
    
        if (side === 'A') {
            this.scouterMatchResultA = value;
        } else {
            this.scouterMatchResultB = value;
        }
    }

    onScouterMatchResultBlur(side: 'A' | 'B'): void {
        if (!this.isScouterEliteFootballMatchContext()) {
            return;
        }
        const current = side === 'A' ? this.scouterMatchResultA : this.scouterMatchResultB;
        if (!String(current ?? '').trim()) {
            if (side === 'A') {
                this.scouterMatchResultA = '0';
            } else {
                this.scouterMatchResultB = '0';
            }
        }
    }

    isScouterMatchResultInvalid(): boolean {
        if (!this.isScouterEliteFootballMatchContext()) {
            return false;
        }
        return !/^\d+$/.test(String(this.scouterMatchResultA ?? '').trim())
            || !/^\d+$/.test(String(this.scouterMatchResultB ?? '').trim());
    }

    private toTimestamp(dateValue: string): number | null {
        if (!dateValue) {
            return null;
        }
        const date = new Date(dateValue);
        return Number.isNaN(date.getTime()) ? null : date.getTime();
    }

    private getLocalizedValue(value: any): string {
        if (!value) {
            return '';
        }
        if (typeof value === 'string') {
            return value;
        }
        if (typeof value === 'object') {
            return this.api.currentLanguage === 'en'
                ? (value.en || value.ar || '')
                : (value.ar || value.en || '');
        }
        return '';
    }

    private getTeamName(teamObj: any): string {
        if (!teamObj) {
            return '';
        }
        return this.getLocalizedValue(teamObj.name || teamObj.teamName || teamObj.title);
    }

    private getSchoolName(schoolObj: any): string {
        return this.getLocalizedValue(schoolObj);
    }

    getTeamADisplaySchool(): string {
        return this.getSchoolName(this.matchData?.school_a_Info || this.matchData?.schoolAInfo || this.matchData?.school_a_name);
    }

    getTeamBDisplaySchool(): string {
        return this.getSchoolName(this.matchData?.school_b_Info || this.matchData?.schoolBInfo || this.matchData?.school_b_name);
    }

    getTeamADisplayName(): string {
        return this.getTeamName(this.matchData?.teamId_a_Info || this.matchData?.teamA || this.matchData?.teamAInfo);
    }

    getTeamBDisplayName(): string {
        return this.getTeamName(this.matchData?.teamId_b_Info || this.matchData?.teamB || this.matchData?.teamBInfo);
    }

    getMatchTitleA(): string {
        const directTitle = this.matchData?.matchTitle
            || this.matchData?.title
            || this.matchData?.team_match_title
            || this.matchData?.matchName
            || this.matchData?.match_number;
        if (directTitle) {
            return this.getLocalizedValue(directTitle);
        }

        const teamA = this.getTeamName(this.matchData?.teamId_a_Info || this.matchData?.teamA || this.matchData?.teamAInfo);
        // const teamB = this.getTeamName(this.matchData?.teamId_b_Info || this.matchData?.teamB || this.matchData?.teamBInfo);
        if (teamA) {
            return `${teamA || '-'}`;
        }
        return '';
    }

    getMatchTitleB(): string {
        const directTitle = this.matchData?.matchTitle
            || this.matchData?.title
            || this.matchData?.team_match_title
            || this.matchData?.matchName
            || this.matchData?.match_number;
        if (directTitle) {
            return this.getLocalizedValue(directTitle);
        }

        // const teamA = this.getTeamName(this.matchData?.teamId_a_Info || this.matchData?.teamA || this.matchData?.teamAInfo);
        const teamB = this.getTeamName(this.matchData?.teamId_b_Info || this.matchData?.teamB || this.matchData?.teamBInfo);
        if ( teamB) {
            return `${teamB || '-'}`;
        }
        return '';
    }

    getAgeCategory(): string {
        const age = this.matchData?.education_level
            || this.matchData?.educationLevel
            || this.matchData?.ageCategory
            || this.matchData?.educationLevelName
            || this.matchData?.educationLevelObj
            || this.matchData?.education_level_name
            || this.matchData?.educationLevelInfo
            || this.matchData?.category
            || this.matchData?.categoryName;
        const parsedAge = this.getLocalizedValue(age);
        if (parsedAge) {
            return parsedAge;
        }

        // Fallback: derive age category from title text such as U18/U-18.
        const title = this.getMatchTitleA() || this.getMatchTitleB();
        const match = title ? title.match(/U[-_\s]?\d+/i) : null;
        return match ? match[0].replace(/[_\s]/g, '-') : '';
    }

    getTeamAScore(): number {
        return Number(this.matchData?.teamId_a_count ?? this.matchData?.teamAScore ?? 0);
    }

    getTeamBScore(): number {
        return Number(this.matchData?.teamId_b_count ?? this.matchData?.teamBScore ?? 0);
    }

    private getScoutMatchId(): string {
        return this.matchData?._id || this.matchData?.matchId || '';
    }

    private parseRating(value: any): number | null {
        const num = Number(value);
        if (!Number.isInteger(num) || num < 1 || num > 10) {
            return null;
        }
        return num;
    }

    enforceRatingRange(field: 'technicalRating' | 'tacticalRating' | 'physicalRating' | 'mentalRating') {
        const rawValue = this.scoutForm[field];
        let num = Number(rawValue);
        if (!Number.isFinite(num)) {
            this.scoutForm[field] = 1;
            return;
        }
        num = Math.trunc(num);
        if (num < 1) {
            num = 1;
        }
        if (num > 10) {
            num = 10;
        }
        this.scoutForm[field] = num;
    }

    sanitizeRatingInput(field: 'technicalRating' | 'tacticalRating' | 'physicalRating' | 'mentalRating', entryIndex?: number) {
        const target = this.getScoutRatingTarget(entryIndex);
        if (!target) {
            return;
        }
        if (this.isScouterEliteFootballMatchContext() && entryIndex !== undefined && entryIndex !== null) {
            return;
        }
        const rawValue = String(target[field] ?? '').replace(/\/10/gi, '');
        const digits = rawValue.replace(/\D/g, '');
        if (!digits) {
            target[field] = '';
            return;
        }
        let num = parseInt(digits.slice(0, 2), 10);
        if (num < 1) {
            num = 1;
        }
        if (num > 10) {
            num = 10;
        }
        target[field] = num;
    }

    onRatingBlur(field: 'technicalRating' | 'tacticalRating' | 'physicalRating' | 'mentalRating', entryIndex?: number) {
        const target = this.getScoutRatingTarget(entryIndex);
        if (!target) {
            return;
        }
        if (this.parseRating(target[field]) === null) {
            target[field] = 1;
        }
    }

    private getScoutRatingTarget(entryIndex?: number): any {
        if (this.isScouterEliteFootballMatchContext() && entryIndex !== undefined && entryIndex !== null) {
            return this.scoutFormEntries[entryIndex];
        }
        return this.scoutForm;
    }

    sanitizePlayerNumberInput(entryIndex?: number): void {
        const target = this.getScoutRatingTarget(entryIndex);
        if (!target) {
            return;
        }
        if (this.isScouterEliteFootballMatchContext() && !this.canEditScouterEntryFields(target)) {
            return;
        }
        const digits = String(target.playerNumber ?? '').replace(/\D/g, '');
        target.playerNumber = digits;
    }

    resetScoutForm() {
        const src = this.getExistingScoutSource();
        if (this.isScouterEliteFootballMatchContext()) {
            this.scoutFormEntries = this.buildScoutFormEntriesFromSource(src);
            this.scouterMatchTeams = this.buildScouterMatchTeams();
            this.initScouterMatchLevelFieldsFromSource(src);
            return;
        }
        this.scoutForm = this.mapScoutFormFromSource(src);
        if (this.shouldShowScouterTeamPlayerDropdowns()) {
            this.scouterMatchTeams = this.buildScouterMatchTeams();
            this.scouterTeamPlayers = [];
        }
    }

    private isScoutEntryFieldInvalid(entry: any, field: string): boolean {
        if (!entry) {
            return true;
        }
        switch (field) {
            case 'schoolId':
                return !this.resolveEntityId(entry.schoolId);
            case 'teamId':
                return !this.resolveEntityId(entry.teamId);
            case 'playerId':
                return !this.resolveEntityId(entry.playerId);
            case 'playerNumber':
                return !/^\d+$/.test(String(entry.playerNumber ?? '').trim());
            case 'date':
                return !entry.date;
            case 'position':
                return !String(entry.position ?? '').trim();
            case 'preferredFoot':
                return !entry.preferredFoot;
            case 'technicalRating':
                return this.parseRating(entry.technicalRating) === null;
            case 'technicalNotes':
                return !String(entry.technicalNotes ?? '').trim();
            case 'tacticalRating':
                return this.parseRating(entry.tacticalRating) === null;
            case 'tacticalNotes':
                return !String(entry.tacticalNotes ?? '').trim();
            case 'physicalRating':
                return this.parseRating(entry.physicalRating) === null;
            case 'physicalNotes':
                return !String(entry.physicalNotes ?? '').trim();
            case 'mentalRating':
                return this.parseRating(entry.mentalRating) === null;
            case 'mentalNotes':
                return !String(entry.mentalNotes ?? '').trim();
            case 'nationality':
                return !String(this.api.currentLanguage === 'en'
            ? this.nationality?.name
            : this.nationality?.name_ar ?? '').trim();
            case 'dob':
                return !entry.dob;
            case 'generalNotes':
                return !String(entry.generalNotes ?? '').trim();
            default:
                return false;
        }
    }

    /**
     * Scouter elite football: only team/player dropdowns are enabled before a player is chosen.
     * Performance notes are optional; ratings and other enabled fields are required when active.
     */
    isScouterScoutFieldEnabledForValidation(entry: any, field: string): boolean {
        if (!this.isScouterEliteFootballMatchContext()) {
            return true;
        }
        if (field === 'teamId' || field === 'playerId') {
            return this.canEditScouterScoutDropdowns();
        }
        if (field === 'matchResult') {
            return this.canEditScouterEntryFields(entry);
        }
        if (['technicalNotes', 'tacticalNotes', 'physicalNotes', 'mentalNotes', 'generalNotes'].includes(field)) {
            return false;
        }
        return this.canEditScouterEntryFields(entry);
    }

    private getScouterEliteRequiredFields(): string[] {
        return [
            'teamId', 'playerId', 'schoolId', 'playerNumber', 'date', 'position', 'preferredFoot',
            'technicalRating', 'tacticalRating', 'physicalRating', 'mentalRating',
            'nationality', 'dob',
        ];
    }

    isScouterScoutFieldInvalid(entryIndex: number, field: string): boolean {
        if (!this.isScouterEliteFootballMatchContext() || !this.scouterScoutFormSubmitted) {
            return false;
        }
        const entry = this.scoutFormEntries[entryIndex];
        if (field === 'matchResult' && entryIndex === 0) {
            if (!this.isScouterScoutFieldEnabledForValidation(entry, 'matchResult')) {
                return false;
            }
            return this.isScouterMatchResultInvalid();
        }
        if (field === 'date' && entryIndex > 0) {
            return false;
        }
        if (!this.isScouterScoutFieldEnabledForValidation(entry, field)) {
            return false;
        }
        if (field === 'playerId' && this.isScouterPlayerDuplicateInReport(entryIndex)) {
            return true;
        }
        return this.isScoutEntryFieldInvalid(entry, field);
    }

    private isScoutEntryValid(entry: any): boolean {
        if (!entry) {
            return false;
        }
        if (this.isScouterEliteFootballMatchContext()) {
            const entryIndex = this.scoutFormEntries.indexOf(entry);
            return this.getScouterEliteRequiredFields().every((field) => {
                if (field === 'date' && entryIndex > 0) {
                    return true;
                }
                if (!this.isScouterScoutFieldEnabledForValidation(entry, field)) {
                    return true;
                }
                if (field === 'playerId' && entryIndex >= 0 && this.isScouterPlayerDuplicateInReport(entryIndex)) {
                    return false;
                }
                return !this.isScoutEntryFieldInvalid(entry, field);
            });
        }
        const requiredFields = [
            'teamId', 'playerId', 'schoolId', 'playerNumber', 'date', 'position', 'preferredFoot',
            'technicalRating', 'technicalNotes', 'tacticalRating', 'tacticalNotes',
            'physicalRating', 'physicalNotes', 'mentalRating', 'mentalNotes',
            'nationality', 'dob', 'generalNotes'
        ];
        if (this.shouldShowScouterTeamPlayerDropdowns()) {
            return requiredFields.every((field) => !this.isScoutEntryFieldInvalid(entry, field));
        }
        const playerNumberValid = !this.isScoutEntryFieldInvalid(entry, 'playerNumber');
        const otherFields = requiredFields.filter((f) => f !== 'teamId' && f !== 'playerId');
        return playerNumberValid && otherFields.every((field) => !this.isScoutEntryFieldInvalid(entry, field));
    }

    isScoutFormValid(): boolean {
        if (this.isScouterEliteFootballMatchContext()) {
            const entriesValid =
                this.scoutFormEntries.length > 0 &&
                this.scoutFormEntries.every((entry) => this.isScoutEntryValid(entry));
            const firstEntry = this.scoutFormEntries[0];
            const matchResultValid =
                !firstEntry ||
                !this.isScouterScoutFieldEnabledForValidation(firstEntry, 'matchResult') ||
                !this.isScouterMatchResultInvalid();
            return entriesValid && matchResultValid && !this.hasDuplicateScouterPlayersInReport();
        }
        return this.isScoutEntryValid(this.scoutForm);
    }

    private buildReportEntryFromForm(entry: any): any | null {
        const matchDateValue = this.isScouterEliteFootballMatchContext()
            ? this.getScouterSharedMatchDate()
            : entry.date;
        const matchDate = this.toTimestamp(matchDateValue);
        const dob = this.toTimestamp(entry.dob);
        const technicalRating = this.parseRating(entry.technicalRating);
        const tacticalRating = this.parseRating(entry.tacticalRating);
        const physicalRating = this.parseRating(entry.physicalRating);
        const mentalRating = this.parseRating(entry.mentalRating);
        if (!matchDate || !dob || technicalRating === null || tacticalRating === null || physicalRating === null || mentalRating === null) {
            return null;
        }
        const reportEntry: any = {
            playerNumber: entry.playerNumber,
            nationality: this.api.currentLanguage === 'en'
            ? this.nationality?.name
            : this.nationality?.name_ar,
            dob: dob,
            date: matchDate,
            teamAScore: this.isScouterEliteFootballMatchContext()
                ? Number(this.scouterMatchResultA)
                : this.getTeamAScore(),
            teamBScore: this.isScouterEliteFootballMatchContext()
                ? Number(this.scouterMatchResultB)
                : this.getTeamBScore(),
            ageCategory: entry.ageCategory || this.getAgeCategory(),
            position: entry.position,
            preferredFoot: entry.preferredFoot,
            technicalRating: technicalRating,
            technicalNotes: entry.technicalNotes,
            tacticalRating: tacticalRating,
            tacticalNotes: entry.tacticalNotes,
            physicalRating: physicalRating,
            physicalNotes: entry.physicalNotes,
            mentalRating: mentalRating,
            mentalNotes: entry.mentalNotes,
            generalNotes: entry.generalNotes
        };
        if (this.shouldShowScouterTeamPlayerDropdowns()) {
            reportEntry.schoolId = entry.schoolId;
            reportEntry.playerId = entry.playerId;
            reportEntry.teamId = entry.teamId;
        }
        return reportEntry;
    }

    submitScoutForm() {
        if (!this.isScoutReportSportAllowed()) {
            return;
        }
        if (this.isScouterEliteFootballMatchContext()) {
            this.syncScouterMatchDateToAllEntries();
            this.scouterScoutFormSubmitted = true;
            if (this.scoutFormEntries.length > this.getScouterMaximumPlayerAllow()) {
                this.notifyScouterMaxPlayersReached();
                return;
            }
        }
        if (!this.isScoutFormValid()) {
            if (this.isScouterEliteFootballMatchContext() && this.hasDuplicateScouterPlayersInReport()) {
                this.notifyScouterDuplicatePlayer();
            } else {
                this.api.toastr.error(
                    this.api.currentLanguage == 'en'
                        ? 'Please fill all required fields'
                        : 'يرجى تعبئة جميع الحقول المطلوبة'
                );
            }
            return;
        }
        this.scouterScoutFormSubmitted = false;

        const matchId = this.getScoutMatchId();
        const entries = this.isScouterEliteFootballMatchContext() ? this.scoutFormEntries : [this.scoutForm];
        const reportData: any[] = [];
        for (const entry of entries) {
            const reportEntry = this.buildReportEntryFromForm(entry);
            if (!reportEntry) {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Invalid scout report data' : 'بيانات تقرير الكشاف غير صالحة');
                return;
            }
            reportData.push(reportEntry);
        }
        if (!matchId || reportData.length === 0) {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Invalid scout report data' : 'بيانات تقرير الكشاف غير صالحة');
            return;
        }

        const payload: any = {
            matchId: matchId,
            reportData: reportData
        };

        this.submittingScoutForm = true;
        this.api.loaderOn(true);
        this.api.postData(this.api.apiUrl.addFormScoutReport, payload).subscribe((res: any) => {
            this.submittingScoutForm = false;
            this.api.loaderOn(false);
            if (res?.status === 200) {
                this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message?.en || 'Scout report added successfully' : res.message?.ar || 'تمت إضافة تقرير الكشاف بنجاح');
                // Keep latest saved scout form in matchData for basketball FTC and elite football scouter "View Scout Report" flow.
                if (this.isScouterEliteFootballMatchContext() || (this.isTechnicalCoRole() && this.isScoutReportSportAllowed())) {
                    this.matchData.scoutReportForm = { ...payload };
                }
                this.showScoutForm = false;
                try { this.reportSubmitted.emit(); } catch (e) { }
                this.closeModal();
            } else {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? (res?.message?.en || 'Failed to submit scout report') : (res?.message?.ar || 'فشل إرسال تقرير الكشاف'));
            }
        }, () => {
            this.submittingScoutForm = false;
            this.api.loaderOn(false);
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Request failed' : 'فشل الطلب');
        });
    }

    onUploadSelaReport() {
        this.selaReportFileInput.nativeElement.click();
    }


    onReportFileSelected(file: any, reportType: any) {
        if (reportType === 'Scout' && !this.isScoutReportSportAllowed()) {
            file.target.value = '';
            return;
        }
        const files = file.target.files;
        if (files.length === 0) return;

        const mimeType = files[0].type;
        const fileName = files[0].name;
        const formData = new FormData();
        formData.append('file', file.target.files[0]);
        this.api.loaderOn(true);
        this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe(
            (res: any) => {
                if (res.status == 200) {
                    if (reportType == 'Report') {
                        this.thumbnailUrlReport = res.data.thumbnailUrl;
                        this.originalUrlReport = res.data.originalUrl;
                        this.fileTypeReport = res.data.fileType || (mimeType === 'application/pdf' ? 'pdf' : 'image');
                        this.saveUploadedReport(reportType, this.originalUrlReport);
                    } else if (reportType == 'Scout') {
                        this.thumbnailUrlScout = res.data.thumbnailUrl;
                        this.originalUrlScout = res.data.originalUrl;
                        this.fileTypeScout = res.data.fileType || (mimeType === 'application/pdf' ? 'pdf' : 'image');
                        this.saveUploadedReport(reportType, this.originalUrlScout);
                    } else if (reportType == 'Sela') {
                        this.thumbnailUrlSela = res.data.thumbnailUrl;
                        this.originalUrlSela = res.data.originalUrl;
                        this.fileTypeSela = res.data.fileType || (mimeType === 'application/pdf' ? 'pdf' : 'image');
                        this.saveUploadedReport(reportType, this.originalUrlSela);
                    }
                    this.api.loaderOn(false);
                }
            },
            (error) => {
                this.api.loaderOn(false);
            });
        // Reset input so same file can be selected again
        file.target.value = '';
    }

    downloadFile(url: string, fileName?: string) {
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.download = fileName || 'report';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    onDownloadReport(reportType: 'Report' | 'Scout' | 'Sela') {
        if (reportType === 'Scout' && !this.isScoutReportSportAllowed()) {
            return;
        }
        let urlToDownload: string | null = null;

        if (reportType === 'Report') {
            if (this.originalUrlReport) {
                urlToDownload = this.originalUrlReport;
            } else if (this.matchData?.technical_co_result_doc) {
                const reportDoc = this.matchData.technical_co_result_doc.find((doc: any) => doc.type === 'Report');
                if (reportDoc && reportDoc.url) {
                    urlToDownload = reportDoc.url;
                }
            }
        } else if (reportType === 'Scout') {
            if (this.originalUrlScout) {
                urlToDownload = this.originalUrlScout;
            } else if (this.matchData?.technical_co_result_doc) {
                const scoutDoc = this.matchData.technical_co_result_doc.find((doc: any) => doc.type === 'Scout');
                if (scoutDoc && scoutDoc.url) {
                    urlToDownload = scoutDoc.url;
                }
            }
        } else if (reportType === 'Sela') {
            if (this.originalUrlSela) {
                urlToDownload = this.originalUrlSela;
            } else if (this.isSelaCoRole() && this.matchData?.sela_co_result_doc) {
                // For sela_co role, check sela_co_result_doc
                const selaDoc = this.matchData.sela_co_result_doc.find((doc: any) => doc.type === 'Sela');
                if (selaDoc && selaDoc.url) {
                    urlToDownload = selaDoc.url;
                }
            }
        }

        if (urlToDownload) {
            this.downloadFile(urlToDownload);
        }
    }

    onDeleteReport(reportType: 'Report' | 'Scout' | 'Sela') {
        if (reportType === 'Scout' && !this.isScoutReportSportAllowed()) {
            return;
        }
        if (reportType === 'Report') {
            this.thumbnailUrlReport = null;
            this.originalUrlReport = null;
            this.fileTypeReport = null;
        } else if (reportType === 'Scout') {
            this.thumbnailUrlScout = null;
            this.originalUrlScout = null;
            this.fileTypeScout = null;
        } else if (reportType === 'Sela') {
            this.thumbnailUrlSela = null;
            this.originalUrlSela = null;
            this.fileTypeSela = null;
        }

        // Remove from appropriate array based on role and report type
        if (reportType === 'Sela' && this.isSelaCoRole()) {
            // For Sela report with sela_co role, remove from sela_co_result_doc
            if (this.matchData && this.matchData.sela_co_result_doc && Array.isArray(this.matchData.sela_co_result_doc)) {
                this.matchData.sela_co_result_doc = this.matchData.sela_co_result_doc.filter((doc: any) => doc.type !== reportType);
                // Save the updated array
                this.saveDeletedReport(reportType);
            }
        } else {
            // For Report and Scout, remove from technical_co_result_doc
            if (this.matchData && this.matchData.technical_co_result_doc && Array.isArray(this.matchData.technical_co_result_doc)) {
                this.matchData.technical_co_result_doc = this.matchData.technical_co_result_doc.filter((doc: any) => doc.type !== reportType);
                // Save the updated array
                this.saveDeletedReport(reportType);
            }
        }
    }

    saveDeletedReport(reportType: 'Report' | 'Scout' | 'Sela') {
        const obj: any = {};
        obj.reportType = 'delete';

        // Handle Sela report deletion for sela_co role
        if (reportType === 'Sela' && this.isSelaCoRole()) {
            // Get updated sela_co_result_doc array (without deleted report)
            let selaCoResultDoc: any[] = [];
            if (this.matchData.sela_co_result_doc && Array.isArray(this.matchData.sela_co_result_doc)) {
                selaCoResultDoc = [...this.matchData.sela_co_result_doc];
            }

            obj.sela_co_result_doc = selaCoResultDoc;
            obj.sportType = this.matchData.sportType;
            obj.resultType = 'report';
            obj.isEdit = true;
            // obj.isResultAdded = true;
            // Set addReport based on whether any reports remain after deletion
            obj.addReport = true;
        } else {
            // Get updated technical_co_result_doc array (without deleted report)
            let technicalCoResultDoc: any[] = [];
            if (this.matchData.technical_co_result_doc && Array.isArray(this.matchData.technical_co_result_doc)) {
                technicalCoResultDoc = [...this.matchData.technical_co_result_doc];
            }

            obj.technical_co_result_doc = technicalCoResultDoc;
            obj.sportType = this.matchData.sportType;
            obj.resultType = 'report';
            obj.isEdit = true;
            // obj.isResultAdded = true;
            // Set addReport based on whether any reports remain after deletion
            // obj.addReport = technicalCoResultDoc && technicalCoResultDoc.length > 0 ? true : false;
            obj.addReport = true;
        }
        obj.leagueId = this.matchData.leagueId;
        obj.leagueType = this.matchData.leagueType;
        obj.subLeagueType = this.matchData.subLeagueType;
        obj.teamId = this.matchData.teamId;
        obj.teamId_a = this.matchData.teamId_a;
        obj.teamId_a_count = this.matchData.teamId_a_count;
        obj.teamId_b = this.matchData.teamId_b;
        obj.teamId_b_count = this.matchData.teamId_b_count;
        obj.lead = this.matchData.lead;
        obj.teamId_a_bestSetter = this.matchData.teamId_a_bestSetter;
        obj.teamId_b_bestSetter = this.matchData.teamId_b_bestSetter;
        obj.teamId_a_goalMaker = this.matchData.teamId_a_goalMaker;
        obj.teamId_a_yellowCard = this.matchData.teamId_a_yellowCard;
        obj.teamId_a_redCard = this.matchData.teamId_a_redCard;
        obj.teamId_a_topPlayer = this.matchData.teamId_a_topPlayer;
        obj.teamId_a_goalKeeper = this.matchData.teamId_a_goalKeeper;
        obj.teamId_a_manOfMatch = this.matchData.teamId_a_manOfMatch;
        obj.teamId_a_mostGoalMaker = this.matchData.teamId_a_mostGoalMaker;
        obj.teamId_b_goalMaker = this.matchData.teamId_b_goalMaker;
        obj.teamId_b_yellowCard = this.matchData.teamId_b_yellowCard;
        obj.teamId_b_redCard = this.matchData.teamId_b_redCard;
        obj.teamId_b_topPlayer = this.matchData.teamId_b_topPlayer;
        obj.teamId_b_goalKeeper = this.matchData.teamId_b_goalKeeper;
        obj.teamId_b_manOfMatch = this.matchData.teamId_b_manOfMatch;
        obj.teamId_b_mostGoalMaker = this.matchData.teamId_b_mostGoalMaker;

        const reportApiUrl = this.shouldUseKnockoutOperationApi()
            ? this.api.apiUrl.addMatchResultKnockoutOperation + '/' + this.matchData._id
            : this.api.apiUrl.addMatchResult + '/' + this.matchData._id;
        this.api.putData(reportApiUrl, obj).subscribe((res: any) => {
            if (res.status === 200) {
                this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
                // Update matchData with updated result_doc
                if (reportType === 'Sela' && this.isSelaCoRole()) {
                    if (res.data && res.data.sela_co_result_doc) {
                        this.matchData.sela_co_result_doc = res.data.sela_co_result_doc;
                    } else {
                        this.matchData.sela_co_result_doc = obj.sela_co_result_doc;
                    }
                } else {
                    if (res.data && res.data.technical_co_result_doc) {
                        this.matchData.technical_co_result_doc = res.data.technical_co_result_doc;
                    } else {
                        this.matchData.technical_co_result_doc = obj.technical_co_result_doc;
                    }
                }
            }
        });
    }

    saveUploadedReport(reportType: 'Report' | 'Scout' | 'Sela', originalUrl: any) {
        const obj: any = {};

        // Handle Sela report upload for sela_co role
        if (reportType === 'Sela' && this.isSelaCoRole()) {
            // Check if sela_co_result_doc exists and has data
            let selaCoResultDoc: any[] = [];
            if (this.matchData.sela_co_result_doc && Array.isArray(this.matchData.sela_co_result_doc) && this.matchData.sela_co_result_doc.length > 0) {
                // If exists, merge with existing data
                selaCoResultDoc = [...this.matchData.sela_co_result_doc];

                // Check if report with same type already exists, update it
                const existingIndex = selaCoResultDoc.findIndex((doc: any) => doc.type === reportType);
                const newReport = {
                    'url': originalUrl,
                    'type': reportType,
                };

                if (existingIndex !== -1) {
                    // Update existing report of same type
                    selaCoResultDoc[existingIndex] = newReport;
                } else {
                    // Add new report to array
                    selaCoResultDoc.push(newReport);
                }
            } else {
                // If empty or doesn't exist, create new array with current report
                selaCoResultDoc = [{
                    'url': originalUrl,
                    'type': reportType,
                }];
            }

            obj.sela_co_result_doc = selaCoResultDoc;
        } else {
            // Check if technical_co_result_doc exists and has data
            let technicalCoResultDoc: any[] = [];
            if (this.matchData.technical_co_result_doc && Array.isArray(this.matchData.technical_co_result_doc) && this.matchData.technical_co_result_doc.length > 0) {
                // If exists, merge with existing data
                technicalCoResultDoc = [...this.matchData.technical_co_result_doc];

                // Check if report with same type already exists, update it
                const existingIndex = technicalCoResultDoc.findIndex((doc: any) => doc.type === reportType);
                const newReport = {
                    'url': originalUrl,
                    'type': reportType,
                };

                if (existingIndex !== -1) {
                    // Update existing report of same type
                    technicalCoResultDoc[existingIndex] = newReport;
                } else {
                    // Add new report to array
                    technicalCoResultDoc.push(newReport);
                }
            } else {
                // If empty or doesn't exist, create new array with current report
                technicalCoResultDoc = [{
                    'url': originalUrl,
                    'type': reportType,
                }];
            }

            obj.technical_co_result_doc = technicalCoResultDoc;
            obj.reportType = reportType.toLowerCase();
        }
        obj.sportType = this.matchData.sportType;
        obj.resultType = 'report';
        obj.isEdit = true;
        // obj.isResultAdded = true;
        obj.addReport = true; // Set addReport to true when report is uploaded
        obj.leagueId = this.matchData.leagueId;
        obj.leagueType = this.matchData.leagueType;
        obj.subLeagueType = this.matchData.subLeagueType;
        obj.teamId = this.matchData.teamId;
        obj.teamId_a = this.matchData.teamId_a;
        obj.teamId_a_count = this.matchData.teamId_a_count;
        obj.teamId_b = this.matchData.teamId_b;
        obj.teamId_b_count = this.matchData.teamId_b_count;
        obj.lead = this.matchData.lead;
        obj.teamId_a_bestSetter = this.matchData.teamId_a_bestSetter;
        obj.teamId_b_bestSetter = this.matchData.teamId_b_bestSetter;
        obj.teamId_a_goalMaker = this.matchData.teamId_a_goalMaker;
        obj.teamId_a_yellowCard = this.matchData.teamId_a_yellowCard;
        obj.teamId_a_redCard = this.matchData.teamId_a_redCard;
        obj.teamId_a_topPlayer = this.matchData.teamId_a_topPlayer;
        obj.teamId_a_goalKeeper = this.matchData.teamId_a_goalKeeper;
        obj.teamId_a_manOfMatch = this.matchData.teamId_a_manOfMatch;
        obj.teamId_a_mostGoalMaker = this.matchData.teamId_a_mostGoalMaker;
        obj.teamId_b_goalMaker = this.matchData.teamId_b_goalMaker;
        obj.teamId_b_yellowCard = this.matchData.teamId_b_yellowCard;
        obj.teamId_b_redCard = this.matchData.teamId_b_redCard;
        obj.teamId_b_topPlayer = this.matchData.teamId_b_topPlayer;
        obj.teamId_b_goalKeeper = this.matchData.teamId_b_goalKeeper;
        obj.teamId_b_manOfMatch = this.matchData.teamId_b_manOfMatch;
        obj.teamId_b_mostGoalMaker = this.matchData.teamId_b_mostGoalMaker;
        obj.scoutReportEditCount=true;

        const reportApiUrl = this.shouldUseKnockoutOperationApi()
            ? this.api.apiUrl.addMatchResultKnockoutOperation + '/' + this.matchData._id
            : this.api.apiUrl.addMatchResult + '/' + this.matchData._id;
        this.api.putData(reportApiUrl, obj).subscribe((res: any) => {
            // console.log("this.matchData>>>>>>>>>>>>",this.matchData);
            // console.log("res>>>>>>>>>>>>",res);
            if (res.status === 200) {
                this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
                // Update matchData with new result_doc
                if (reportType === 'Sela' && this.isSelaCoRole()) {
                    if (res.data && res.data.sela_co_result_doc) {
                        this.matchData.sela_co_result_doc = res.data.sela_co_result_doc;
                    } else {
                        this.matchData.sela_co_result_doc = obj.sela_co_result_doc;
                    }
                } else {
                    
                    if (res.data && res.data.technical_co_result_doc) {
                        this.matchData.technical_co_result_doc = res.data.technical_co_result_doc;
                    } else {
                        this.matchData.technical_co_result_doc = obj.technical_co_result_doc;
                    }
                }
                // Notify parent (My Activities) to refresh lists
                try { this.reportSubmitted.emit(); } catch (e) { }
                // Close the popup after successful submit
                this.closeModal();
            }
        });

    }

    deleteReport(reportType: 'Report' | 'Scout' | 'Sela') {
        // Only applicable for full match report deletion for FTC/RC
        const matchId = this.matchData?._id || this.matchData?.id;
        if (!matchId) {
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Match ID missing' : 'معرّف المباراة مفقود');
            return;
        }
        // Map UI type to backend reportType
        const roleType = reportType === 'Sela' ? 'sela_co' : 'technical_co';
        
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
            } else {
                this.api.toastr.error(this.api.currentLanguage == 'en' ? (res?.message?.en || 'Failed') : (res?.message?.ar || 'فشل'));
            }
        }, () => {
            this.api.loaderOn(false);
            this.api.toastr.error(this.api.currentLanguage == 'en' ? 'Request failed' : 'فشل الطلب');
        });
    }
    
}



