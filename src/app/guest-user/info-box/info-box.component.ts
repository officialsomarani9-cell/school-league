import { Component, Output, EventEmitter, Input } from '@angular/core';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from 'src/app/_services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
    selector: 'app-guest-info-box',
    templateUrl: './info-box.component.html',
    styleUrls: ['./info-box.component.css']
})
export class InfoBoxComponent {
    @Output() updateIndex = new EventEmitter<any>()
    @Input() allData: any = null;
    @Input() routeParams: any = null;
    @Input() allGroups: any = [];
    isActiveTabId: any = '';
    sportType: string = 'football';
    leagueId: any;
    winners: string = '';
    leagueData: any;
    allinfo: any;
    play_type: string | null;
    LeagueType: string | null;
    getwinner: string | null;
    constructor(
        public api: AuthService,
        private router: Router,
        private storageService: StorageService,
        private activeRoute: ActivatedRoute) {
        const routeParams = this.activeRoute.snapshot.params;
        this.leagueId = routeParams ? routeParams['leagueId'] : '';
        this.winners = routeParams ? routeParams['winners'] : '';

        this.getwinner = localStorage.getItem('winners')

    }


    ngOnInit() {
        this.play_type = localStorage.getItem('playType');
        this.allData = this.allGroups?.length > 0 ? this.allGroups : JSON.parse(this.storageService.getItem('groups'));
        this.sportType = this.storageService.getItem('type');
        if (this.routeParams != 'home') {
            // For non-home pages, use stored groupId
            this.isActiveTabId = this.storageService.getItem('groupId');
            this.leagueDetail();
            if (!this.isActiveTabId) {

            } else if (this.isActiveTabId) {
                this.getGroupDetail(this.isActiveTabId)
            }
        } else {
            // For home page: always default to Group 1 on page load/refresh
            // Ignore any stored groupId and always show Group 1
            if (this.allData && this.allData.length > 0) {
                const firstGroupId = this.allData[0]._id;
                this.isActiveTabId = firstGroupId;
                this.storageService.setItem('groupId', firstGroupId);
                this.storageService.setItem('currentindex', '0');
            }
        }
    }

    ngAfterViewInit() {

    }

    /** Guest: show U15/U18-style labels for Taekwondo and Athletic (general + elite). */
    private isGuestTaekwondoOrAthleticSport(): boolean {
        const s = String(this.sportType || '').trim().toLowerCase();
        return s === 'taekwondo' || s === 'athletic';
    }

    private getGenderEducationLevelInfo(): any {
        if (!this.leagueData) {
            return null;
        }
        const source = Array.isArray(this.leagueData) ? this.leagueData?.[0] : this.leagueData;
        const league = source?.leagueId || source?.leagueData?.leagueId || source;
        const gender = String(league?.gender || source?.gender || '').toLowerCase();

        const maleCandidates = [
            league?.educationLevelMaleInfo,
            league?.educationLevelMale,
            league?.educationLevelInfo,
            source?.educationLevelMaleInfo,
            source?.educationLevelMale,
            source?.educationLevelInfo
        ];
        const femaleCandidates = [
            league?.educationLevelFemaleInfo,
            league?.educationLevelFemale,
            league?.educationLevelInfo,
            source?.educationLevelFemaleInfo,
            source?.educationLevelFemale,
            source?.educationLevelInfo
        ];
        const orderedCandidates = gender === 'boy'
            ? [...maleCandidates, ...femaleCandidates]
            : [...femaleCandidates, ...maleCandidates];

        for (const level of orderedCandidates) {
            if (
                level &&
                typeof level === 'object' &&
                (level?.en || level?.ar || level?.en_year || level?.ar_year || level?.admin_en || level?.admin_ar)
            ) {
                return level;
            }
        }
        return null;
    }


    getAgeGroupDisplayText(): string {
        const levelInfo = this.getGenderEducationLevelInfo();
        if (!levelInfo) {
            return '--';
        }

        this.LeagueType = this.storageService.getItem('newleagugeType');

        const isEn = this.api.currentLanguage === 'en';
        if (this.isGuestTaekwondoOrAthleticSport()) {
            return isEn
                ? (levelInfo?.en || '--')
                : (levelInfo?.ar || '--');
        }
        if (this.LeagueType == 'eliteLeague') {
            return isEn
                ? (levelInfo?.en || '--')
                : (levelInfo?.ar || '--');
        } else {
            return isEn
                ? (levelInfo?.en_year || levelInfo?.en || levelInfo?.admin_en || '--')
                : (levelInfo?.ar_year || levelInfo?.ar || levelInfo?.admin_ar || '--');
        }
    }

    getLocationDisplayText(): string {
        const source = Array.isArray(this.leagueData) ? this.leagueData?.[0] : this.leagueData;
        const league = source?.leagueId || source?.leagueData?.leagueId || source;
        const cityInfo = league?.cityInfo || source?.cityInfo;
        const isEn = this.api.currentLanguage === 'en';

        if (typeof cityInfo === 'string' && cityInfo) {
            return cityInfo;
        }
        if (cityInfo && typeof cityInfo === 'object') {
            return isEn
                ? (cityInfo?.en || cityInfo?.name || '--')
                : (cityInfo?.ar || cityInfo?.name || '--');
        }
        return '--';
    }

    getEducationLevelDisplayText(): string {
        const levelInfo = this.getGenderEducationLevelInfo();
        if (!levelInfo) {
            return '--';
        }
        const isEn = this.api.currentLanguage === 'en';
        return isEn
            ? (levelInfo?.admin_en || levelInfo?.en_year || levelInfo?.en || '--')
            : (levelInfo?.admin_ar || levelInfo?.ar_year || levelInfo?.ar || '--');
    }

    getParticipatedPlayersCount(): any {
        if (this.allinfo?.partcipated_Players !== undefined && this.allinfo?.partcipated_Players !== null) {
            return this.allinfo.partcipated_Players;
        }
        const source = Array.isArray(this.leagueData) ? this.leagueData?.[0] : this.leagueData;
        const league = source?.leagueId || source?.leagueData?.leagueId || source;
        return source?.noOfPlayers ?? league?.noOfPlayers ?? '--';
    }

    getParticipatedTeamsCount(): any {
        if (this.allinfo?.partcipated_Teams !== undefined && this.allinfo?.partcipated_Teams !== null) {
            return this.allinfo.partcipated_Teams;
        }
        const source = Array.isArray(this.leagueData) ? this.leagueData?.[0] : this.leagueData;
        const league = source?.leagueId || source?.leagueData?.leagueId || source;
        return source?.noOfJoinedTeams ?? league?.noOfJoinedTeams ?? '--';
    }

    leagueDetail() {
        let loggedInUser = this.storageService.getUser();
        let obj: any = {};
        obj.leagueId = this.leagueId;
        obj.sportType = this.sportType;
        if (this.api.constants.version == 'v2') {
            obj.system = this.api.constants.system;
            obj.subEducationAdminId = loggedInUser.subEducationAdminId._id
        }
        this.LeagueType = this.storageService.getItem('newleagugeType');
        if ((this.play_type == 'general') && (this.LeagueType == 'generalLeague')) {
            obj.leagueType = 'GENERAL',
                obj.subLeagueType = 'GROUPING_STAGE'
        }

        if ((this.play_type == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
            obj.leagueType = 'GENERAL',
                obj.subLeagueType = 'FINAL_KNOCKOUT'
        }

        if ((this.play_type == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
            obj.leagueType = 'GENERAL',
                obj.subLeagueType = 'FINAL_KNOCKOUT'
        }

        if ((this.play_type == 'FINAL_KNOCKOUT') && (this.LeagueType == 'regionalLeague')) {
            obj.leagueType = 'REGIONAL',
                obj.subLeagueType = 'FINAL_KNOCKOUT'
        }

        if ((this.play_type == 'general') && (this.LeagueType == 'eliteLeague')) {
            obj.leagueType = 'ELITE',
                obj.subLeagueType = 'GROUPING_STAGE'
        }
        if ((this.play_type == 'FINAL_KNOCKOUT') && (this.LeagueType == 'eliteLeague')) {
            obj.leagueType = 'ELITE',
                obj.subLeagueType = 'FINAL_KNOCKOUT'
        }

        // Guest taekwondo general league should resolve via KNOCKOUT, not FINAL_KNOCKOUT.
        if (
            String(this.sportType || '').toLowerCase() === 'taekwondo' &&
            this.LeagueType == 'generalLeague'
        ) {
            obj.leagueType = 'GENERAL';
            obj.subLeagueType = 'KNOCKOUT';
        }

        // Guest athletic general flow:
        // - GROUPING_STAGE -> PRELIMINARY_QUALIFIERS_GROUPING_STAGE
        // - FINAL_KNOCKOUT / KNOCKOUT -> FINAL_QUALIFIERS_GROUPING_STAGE
        if (
            String(this.sportType || '').toLowerCase() === 'athletic' &&
            this.LeagueType == 'generalLeague'
        ) {
            obj.leagueType = 'GENERAL';
            const stage = String(this.play_type || '').toUpperCase();
            obj.subLeagueType =
                stage === 'FINAL_KNOCKOUT' || stage === 'FINALKNOCKOUT' || stage === 'KNOCKOUT'
                    ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
                    : 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
        }
        this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe((res: any) => {
            if (res.status === 200) {
                res.data.leagueType = 'general';
                this.leagueData = res.data;
            }
        });
    }

    getGroupDetail(groupId, i?: any) {

        if (!groupId) {
            this.leagueDetail();
        } else {
            if (i) {

            }
            this.isActiveTabId = groupId;
            this.storageService.setItem('groupId', groupId);
            let indexOfGroup = this.allData.findIndex(x => x._id == groupId);
            this.storageService.setItem('currentindex', indexOfGroup);
            this.api.getData(this.api.apiUrl.group + '/' + groupId, {}).subscribe((res: any) => {
                if (res.status === 200) {
                    this.allinfo = res.data;
                    let obj: any = {};
                    obj.idx = indexOfGroup;
                    this.updateIndex.emit(obj);
                    if (this.winners == 'winners') {
                        if (this.winners) {
                            localStorage.setItem('winners', this.winners)
                        }
                        this.router.navigate(['/guestUser/groupDetail', this.leagueId, groupId, 'winners']);
                    }
                    else {
                        this.router.navigate(['/guestUser/groupDetail', this.leagueId, groupId]);
                    }


                }
            });


        }

    }

}
