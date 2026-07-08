import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { Subscription } from 'rxjs';
import { DatePipe } from '@angular/common';
import { TableCommonModel } from '../../shared/models/table.common.model';

@Component({
  selector: 'app-individual-general-league',
  templateUrl: './general-league.component.html',
  styleUrls: ['./general-league.component.css']
})
export class IndividualGeneralLeagueComponent implements OnInit, OnDestroy {
  leagueId: string = '';
  leagueData: any = null;
  participantsDetail: any[] = [];
  leagueParticipantsDetail: any[] = [];
  paginatedParticipants: any[] = [];
  playerMatches: any[] = []; // Matches from getPlayerDataByLeagueType API
  paginatedPlayerMatches: any[] = []; // Paginated matches for table display
  /** Flattened list for Participants table: one row per player (# | image | league | player name) */
  participantRows: { player: any; leagueName: string }[] = [];
  paginatedParticipantRows: { player: any; leagueName: string }[] = [];
  isLoading: boolean = false;
  activeTab: string = 'participants';
  apiMatches: any[] = [];
  apiOngoingMatches: any[] = [];
  apiUpcomingMatches: any[] = [];
  currentPage: number = 1;
  allGroups: any[] = [];
  selectedGroupIndex: number | null = null;
  allInfo: any = null;
  sportType: string = 'athletic';
  user: any = null;
  myModel: any;
  itemsPerPage: number = 10;
  private subscriptions: Subscription[] = [];
  disableWinnerButton: boolean = false;
  disableScheduleButton: boolean = false;
  /** Passed from home via query params for athletic flows. */
  pageLeagueType: 'GENERAL' | 'ELITE' = 'GENERAL';
  /** Athletic: PRELIMINARY_QUALIFIERS_GROUPING_STAGE | FINAL_QUALIFIERS_GROUPING_STAGE */
  pageSubLeagueType: string | null = null;
  private routeSportName: string | null = null;
  private routeSportCategoryName: string | null = null;
  private profileLoaded: boolean = false;
  private lastQueryParams: any = null;
  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    public api: AuthService,
    private storageService: StorageService,
    private datePipe: DatePipe
  ) {
    this.leagueId = this.activatedRoute.snapshot.params['leagueId'] || '';
    this.myModel = new TableCommonModel();
  }

  shouldShowByePlayerColumn(): boolean {
    if (String(this.sportType || '').toLowerCase() !== 'taekwondo') return false;
    const role = String(this.user?.role || '').toLowerCase();
    return role === 'team_manager' || role === 'individual_player';
  }

  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type') || 'athletic';
    this.user = this.storageService.getUser();
    // Only athletic needs profile refresh for leagueScopeSettings-driven stage buttons.
    if (String(this.sportType || '').toLowerCase() === 'athletic') {
      this.loadProfileForLeagueScope();
    } else {
      this.profileLoaded = true;
    }
    const qpSub = this.activatedRoute.queryParams.subscribe((params) => {
      this.lastQueryParams = params;
      // Wait for profile to load so leagueScopeSettings-based buttons are correct on first visit.
      if (this.profileLoaded) {
        this.applyAthleticLeagueQueryParams(params);
        if (this.leagueId) {
          this.loadLeagueDetail();
          this.loadLeagueDetailOne();
        }
      }
    });
    this.subscriptions.push(qpSub);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  private applyAthleticLeagueQueryParams(params: any): void {
    const lt = String(params?.leagueType || '').toUpperCase();
    const st = String(params?.subLeagueType || '').toUpperCase();
    this.pageLeagueType = lt === 'ELITE' ? 'ELITE' : 'GENERAL';
    this.pageSubLeagueType = st ? st : null;
    this.routeSportName = String(params?.sportName || '').trim() || null;
    this.routeSportCategoryName = String(params?.sportCategoryName || '').trim() || null;

    const sport = String(this.sportType || '').toLowerCase();
    // Requirement: Athletic should always use FINAL_QUALIFIERS_GROUPING_STAGE in URL/payload.
    if (sport === 'athletic') {
      this.pageSubLeagueType = 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }
    // Taekwondo: single bracket type for both General and Elite.
    if (sport === 'taekwondo') {
      this.pageSubLeagueType = 'KNOCKOUT';
    }
  }

  /** League scope helpers (profile.leagueScopeSettings) */
  private getLeagueScopeConfigForLeague(leagueName: string): any | null {
    if (!this.user || !this.sportType) {
      return null;
    }

    const settings = this.user.leagueScopeSettings;
    if (!Array.isArray(settings) || settings.length === 0) {
      return null;
    }

    const sportSettings = settings.find((ls: any) => String(ls?.sportType || '').toLowerCase() === String(this.sportType || '').toLowerCase());
    if (!sportSettings || !Array.isArray(sportSettings.leagueType)) {
      return null;
    }

    // Find league config even when isLeagueType=false (means league itself disabled for this sport).
    const leagueCfg = sportSettings.leagueType.find((lt: any) => lt?.league === leagueName);

    return leagueCfg || null;
  }

  private isStageEnabledInLeagueScope(leagueName: string, stageKey: string | null | undefined): boolean {
    if (!stageKey) return false;
    const leagueCfg = this.getLeagueScopeConfigForLeague(leagueName);
    // If no config is found, don't block UI – behave like old logic
    if (!leagueCfg) return true;
    // If league itself is disabled for this sport, disable all its stages.
    if (leagueCfg?.isLeagueType === false) return false;
    return leagueCfg[stageKey] === true;
  }

  /** Public wrapper for template visibility. */
  isStageEnabledForIndividualGeneralLeagueUI(leagueName: 'GENERAL' | 'ELITE', stageKey: string): boolean {
    return this.isStageEnabledInLeagueScope(leagueName, stageKey);
  }

  /**
   * Ensure leagueScopeSettings is available on first page visit.
   * Home page may not have been refreshed yet, so cached user can be missing leagueScopeSettings.
   */
  private loadProfileForLeagueScope(): void {
    const currentUser = this.storageService.getUser();
    const role = String(currentUser?.role || this.user?.role || '').toLowerCase();
    const profileUrl =
      role === 'individual_player' ? this.api.apiUrl.individualProfile : this.api.apiUrl.profile;

    const sub = this.api.getData(profileUrl, {}).subscribe((res: any) => {
      if (res?.status === 200 && res?.data) {
        // Preserve tokens if backend doesn't send them consistently
        const updatedUser = {
          ...res.data,
          accessToken: res.data.accessToken || currentUser?.accessToken,
          refreshToken: res.data.refreshToken || currentUser?.refreshToken,
          scope: res.data.scope || currentUser?.scope,
        };
        this.storageService.saveUser(updatedUser);
        this.user = updatedUser;
      }
      this.profileLoaded = true;

      // Now that we have leagueScopeSettings, apply params and load data once.
      if (this.lastQueryParams) {
        this.applyAthleticLeagueQueryParams(this.lastQueryParams);
        if (this.leagueId) {
          this.loadLeagueDetail();
          this.loadLeagueDetailOne();
        }
      }
    }, () => {
      // Even if profile fails, proceed with cached user to avoid blocking.
      this.profileLoaded = true;
      if (this.lastQueryParams) {
        this.applyAthleticLeagueQueryParams(this.lastQueryParams);
        if (this.leagueId) {
          this.loadLeagueDetail();
          this.loadLeagueDetailOne();
        }
      }
    });
    this.subscriptions.push(sub);
  }

  onAthleticStageSelect(stage: 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE' | 'FINAL_QUALIFIERS_GROUPING_STAGE'): void {
    if (!this.isAthleticSport()) return;
    if (this.pageLeagueType !== 'GENERAL') return;
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { subLeagueType: stage, leagueType: 'GENERAL' },
      queryParamsHandling: 'merge',
    });
  }

  isAthleticStageActive(stage: 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE' | 'FINAL_QUALIFIERS_GROUPING_STAGE'): boolean {
    const current = String(this.pageSubLeagueType || '').toUpperCase();
    return current === stage;
  }

  /** Athletic only: read selected sportName from Home filter cache. */
  private getAthleticSportNameForLeagueDetail(): string | null {
    // Highest priority: values carried from Home via query params.
    const routeName = String(this.routeSportName || '').trim();
    if (routeName) return routeName;
    try {
      const raw = localStorage.getItem('sportName');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const first = parsed[0];
        const v = String(first?._id || first?.id || first || '').trim();
        return v || null;
      }
      if (typeof parsed === 'string' || typeof parsed === 'number') {
        const v = String(parsed).trim();
        return v || null;
      }
      if (parsed && typeof parsed === 'object') {
        const v = String(parsed._id || parsed.id || parsed.name || '').trim();
        return v || null;
      }
    } catch {
      // ignore parse errors
    }
    // Fallback: use profile sportName first item when Home local cache is missing.
    const profileSport = Array.isArray(this.user?.sportName) ? this.user.sportName[0] : null;
    const profileVal = String(profileSport ?? '').trim();
    if (profileVal) return profileVal;
    return null;
  }

  /** Athletic only: read selected track category from Home filter cache. */
  private getAthleticSportCategoryNameForLeagueDetail(): string | null {
    // Highest priority: values carried from Home via query params.
    const routeCategory = String(this.routeSportCategoryName || '').trim();
    if (routeCategory) return routeCategory;
    try {
      const raw = localStorage.getItem('trackCategory');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const first = parsed[0];
          const v = String(first?._id || first?.id || first || '').trim();
          if (v) return v;
        } else if (typeof parsed === 'string' || typeof parsed === 'number') {
          const v = String(parsed).trim();
          if (v) return v;
        } else if (parsed && typeof parsed === 'object') {
          const v = String(parsed._id || parsed.id || parsed.value || '').trim();
          if (v) return v;
        }
      }
    } catch {
      // ignore parse errors
    }

    const profileTrack = Array.isArray(this.user?.trackCategory) ? this.user.trackCategory[0] : null;
    const v = String(profileTrack ?? '').trim();
    return v || null;
  }

  loadLeagueDetailOne(): void {
    if (!this.user) {
      // Load user data if not available
      this.user = this.storageService.getUser();
    }

    this.isLoading = true;
    let obj: any = {};

    // Add sportType
    if (this.sportType) {
      obj.sportType = this.sportType;
    }
    if (this.leagueId) {
      obj.id = this.leagueId;
    }
    const sportLc = String(this.sportType || '').toLowerCase();
    if (sportLc === 'athletic') {
      obj.leagueType = this.pageLeagueType;
      if (this.pageSubLeagueType) obj.subLeagueType = this.pageSubLeagueType;
      const athleticSportName = this.getAthleticSportNameForLeagueDetail();
      if (athleticSportName) obj.sportName = athleticSportName;
      if (String(athleticSportName || '').toLowerCase() === 'running') {
        const sportCategoryName = this.getAthleticSportCategoryNameForLeagueDetail();
        if (sportCategoryName) obj.sportCategoryName = sportCategoryName;
      }
    } else if (sportLc === 'taekwondo') {
      obj.leagueType = this.pageLeagueType;
      obj.subLeagueType = this.pageSubLeagueType || 'KNOCKOUT';
    }

    const sub = this.api.getData(this.api.apiUrl.individualGetLeagueDetail, obj).subscribe((res: any) => {
      this.isLoading = false;
      if (res.status === 200 && res.data) {
        // Handle array response - extract first item or use array directly
        let leagueDetailData: any = null;

        if (Array.isArray(res.data) && res.data.length > 0) {
          leagueDetailData = res.data[0];
        } else if (res.data && !Array.isArray(res.data)) {
          leagueDetailData = res.data;
        }

        if (leagueDetailData) {
          this.leagueData = leagueDetailData;
          this.leagueParticipantsDetail = Array.isArray(leagueDetailData?.participantsDetail)
            ? leagueDetailData.participantsDetail
            : [];
          this.disableWinnerButton = this.leagueData.disableWinnerButton;
          this.disableScheduleButton = this.leagueData.disableScheduleButton;

          // Keep participants table working for Athletic/other non-taekwondo sports.
          if (String(this.sportType || '').toLowerCase() !== 'taekwondo') {
            this.participantsDetail = this.leagueParticipantsDetail;
            this.myModel.totalItems = this.participantsDetail.length;
            this.myModel.currentPage = 1;
            this.updatePaginatedParticipants();
            this.organizeParticipantsIntoGroups();
          }
        }
      }
    }, (error) => {
      console.error('Error loading league detail:', error);
      this.isLoading = false;
    });

    this.subscriptions.push(sub);

  }

  loadLeagueDetail(): void {
    if (!this.user) {
      // Load user data if not available
      this.user = this.storageService.getUser();
    }

    this.isLoading = true;
    let obj: any = {};

    // Add sportType
    if (this.sportType) {
      obj.sportType = this.sportType;
    }

    // Always lock this page to the league from route param.
    if (this.leagueId) {
      obj.id = this.leagueId;
    }
    const sportMain = String(this.sportType || '').toLowerCase();
    if (sportMain === 'athletic') {
      obj.leagueType = this.pageLeagueType;
      if (this.pageSubLeagueType) obj.subLeagueType = this.pageSubLeagueType;
      const athleticSportName = this.getAthleticSportNameForLeagueDetail();
      if (athleticSportName) obj.sportName = athleticSportName;
      if (String(athleticSportName || '').toLowerCase() === 'running') {
        const sportCategoryName = this.getAthleticSportCategoryNameForLeagueDetail();
        if (sportCategoryName) obj.sportCategoryName = sportCategoryName;
      }
    } else if (sportMain === 'taekwondo') {
      obj.leagueType = this.pageLeagueType;
      obj.subLeagueType = this.pageSubLeagueType || 'KNOCKOUT';
    }

    // Add eduAdminId if available
    if (this.user?.educationAdminId) {
      obj.eduAdminId = typeof this.user.educationAdminId === 'string'
        ? this.user.educationAdminId
        : this.user.educationAdminId._id;
    }

    // Add subEduAdminId if available
    // if (this.user?.subEducationAdminId) {
    //   obj.subEduAdminId = typeof this.user.subEducationAdminId === 'string'
    //     ? this.user.subEducationAdminId
    //     : this.user.subEducationAdminId._id;
    // }

    // Add gender
    obj.gender = this.user?.gender || 'boy';

    const sub = this.api.getData(this.api.apiUrl.individualGetLeagueDetail, obj).subscribe((res: any) => {
      this.isLoading = false;
      if (res.status === 200 && res.data) {
        // Handle array response - extract first item or use array directly
        let leagueDetailData: any = null;

        if (Array.isArray(res.data) && res.data.length > 0) {
          leagueDetailData = res.data[0];
        } else if (res.data && !Array.isArray(res.data)) {
          leagueDetailData = res.data;
        }

        if (leagueDetailData) {
          this.leagueData = leagueDetailData;

          // Load player matches data for taekwondo
          if (this.sportType === 'taekwondo') {
            this.applyTaekwondoParticipantsFromLeagueDetail(leagueDetailData);
            // Match cards from getLeagueDetail roundsDetail (not getMatchesByLeagueDetail)
            this.applyTaekwondoMatchCardsFromLeagueDetail(leagueDetailData);
          }

          // Extract participantsDetail array (for non-taekwondo sports)
          if (this.sportType !== 'taekwondo' && leagueDetailData.participantsDetail && Array.isArray(leagueDetailData.participantsDetail)) {
            this.participantsDetail = leagueDetailData.participantsDetail;
            // Set pagination model
            this.myModel.totalItems = this.participantsDetail.length;
            this.myModel.currentPage = 1;
            // Update paginated participants
            this.updatePaginatedParticipants();
            // Organize participants into groups for display
            this.organizeParticipantsIntoGroups();
          }

          // Set allInfo for summary statistics (after groups are organized)
          this.allInfo = {
            partcipated_Players: leagueDetailData.participantsCount || this.participantsDetail.length,
            partcipated_Teams: this.allGroups.length,
            match_count: this.allGroups.length
          };

          // Load matches if schedule tab is active (athletic uses matches API; taekwondo uses league detail above)
          if (this.activeTab === 'schedule') {
            if (this.sportType === 'taekwondo') {
              this.applyTaekwondoMatchCardsFromLeagueDetail(this.leagueData);
            } else {
              this.loadMatchesByLeagueDetail();
            }
          }
        }
      }
    }, (error) => {
      console.error('Error loading league detail:', error);
      this.isLoading = false;
    });

    this.subscriptions.push(sub);
  }

  onTabChange(tab: string): void {
    if (tab === 'schedule') {
      // Navigate to gameSchedule page
      const qp: any = { leagueType: this.pageLeagueType };
      if (String(this.sportType || '').toLowerCase() === 'athletic' && this.pageSubLeagueType) {
        qp.subLeagueType = this.pageSubLeagueType;
        if (this.routeSportName) qp.sportName = this.routeSportName;
        // Send only for running (same payload rule as getLeagueDetail).
        if (String(this.routeSportName || '').toLowerCase() === 'running' && this.routeSportCategoryName) {
          qp.sportCategoryName = this.routeSportCategoryName;
        }
      }
      this.router.navigate(['/individual-player/gameSchedule', this.leagueId], { queryParams: qp });
    } else if (tab === 'winners') {
      // Navigate to winners page
      const qp: any = { leagueType: this.pageLeagueType };
      if (String(this.sportType || '').toLowerCase() === 'athletic' && this.pageSubLeagueType) {
        qp.subLeagueType = this.pageSubLeagueType;
        if (this.routeSportName) qp.sportName = this.routeSportName;
        if (String(this.routeSportName || '').toLowerCase() === 'running' && this.routeSportCategoryName) {
          qp.sportCategoryName = this.routeSportCategoryName;
        }
      }
      this.router.navigate(['/individual-player/gameSchedule', this.leagueId, 'winners'], { queryParams: qp });
    } else {
      this.activeTab = tab;
    }
  }

  /**
   * Taekwondo: ongoing/upcoming cards come from getLeagueDetail (roundsDetail), not getMatchesByLeagueDetail.
   */
  private applyTaekwondoMatchCardsFromLeagueDetail(leagueDetailData: any): void {
    if (!leagueDetailData || String(this.sportType || '').toLowerCase() !== 'taekwondo') {
      return;
    }
    const rounds = Array.isArray(leagueDetailData.roundsDetail) ? leagueDetailData.roundsDetail : [];
    const matches: any[] = [];
    rounds.forEach((roundEntry: any) => {
      this.extractTaekwondoRoundMatches(roundEntry).forEach((m: any) => {
        matches.push(this.normalizeTaekwondoMatchForCards(m, roundEntry));
      });
    });
    this.apiMatches = matches;
    this.processApiMatches();
  }

  /** Mirrors game-schedule taekwondo round parsing. */
  private extractTaekwondoRoundMatches(roundEntry: any): any[] {
    if (!roundEntry) return [];

    if (Array.isArray(roundEntry?.data)) return roundEntry.data;
    if (Array.isArray(roundEntry?.matches)) {
      const groupedMatches = roundEntry.matches;
      if (groupedMatches.some((bucket: any) => Array.isArray(bucket?.data))) {
        return groupedMatches.flatMap((bucket: any) => {
          if (!Array.isArray(bucket?.data)) return [];
          const bucketStatus = bucket?._id || '';
          return bucket.data.map((match: any) => ({
            ...match,
            _statusBucket: bucketStatus
          }));
        });
      }
      return groupedMatches;
    }
    if (Array.isArray(roundEntry?.teamMatches)) return roundEntry.teamMatches;
    if (Array.isArray(roundEntry?.roundMatches)) return roundEntry.roundMatches;

    return [];
  }

  private normalizeTaekwondoMatchForCards(match: any, roundEntry?: any): any {
    if (!match) return {};
    const normalizedStatus = match._statusBucket || match.status || match.matchstatus || 'Upcoming';
    return {
      ...match,
      sportType: 'taekwondo',
      status: normalizedStatus,
      matchstatus: normalizedStatus,
      startDateTimeMilli: match.startDateTimeMilli || match.startTime || null,
      endDateTimeMilli: match.endDateTimeMilli || match.endTime || null,
      playerADetail: match.playerADetail || {
        fullName: match.playerAfullName || '',
        arabicFullName: match.playerAarabicFullName || ''
      },
      playerBDetail: match.playerBDetail || {
        fullName: match.playerBfullName || '',
        arabicFullName: match.playerBarabicFullName || ''
      },
      roundName: match.roundName || roundEntry?.roundName || '',
      roundNumber: match.round || roundEntry?.roundNumber || null
    };
  }

  /**
   * Taekwondo: participants table comes from getLeagueDetail.participantsDetail,
   * not getPlayerDataByLeagueType.
   */
  private applyTaekwondoParticipantsFromLeagueDetail(leagueDetailData: any): void {
    if (!leagueDetailData || String(this.sportType || '').toLowerCase() !== 'taekwondo') return;

    const list = Array.isArray(leagueDetailData?.participantsDetail) ? leagueDetailData.participantsDetail : [];
    const leagueName =
      this.api.currentLanguage === 'en'
        ? (leagueDetailData?.name?.en || leagueDetailData?.name || '')
        : (leagueDetailData?.name?.ar || leagueDetailData?.name || '');

    // Clear match-based structures (we no longer call getPlayerDataByLeagueType for taekwondo).
    this.playerMatches = [];
    this.paginatedPlayerMatches = [];

    this.participantRows = list.map((p: any) => ({ player: p, leagueName }));
    this.myModel.totalItems = this.participantRows.length;
    this.myModel.currentPage = 1;
    this.updatePaginatedParticipantRows();
  }

  loadMatchesByLeagueDetail(): void {
    if (!this.leagueId) return;

    const sportLcMatches = String(this.sportType || '').toLowerCase();
    if (sportLcMatches === 'taekwondo') {
      this.applyTaekwondoMatchCardsFromLeagueDetail(this.leagueData);
      return;
    }

    let obj: any = {
      leagueId: this.leagueId,
      sportType: this.sportType || 'athletic',
      lang: this.api.currentLanguage || 'en',
      pageNo: this.currentPage
    };
    if (sportLcMatches === 'athletic') {
      obj.leagueType = this.pageLeagueType;
      if (this.pageSubLeagueType) obj.subLeagueType = this.pageSubLeagueType;
    }

    const sub = this.api.getData(this.api.apiUrl.individualGetMatchesByLeagueDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        let matches: any[] = [];

        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          res.data.forEach((sportGroup: any) => {
            if (sportGroup.data && Array.isArray(sportGroup.data)) {
              matches = matches.concat(sportGroup.data);
            }
          });
        } else if (res.data?.matches) {
          matches = res.data.matches;
        } else if (Array.isArray(res.data)) {
          matches = res.data;
        }

        this.apiMatches = matches;
        this.processApiMatches();
      }
    }, (error) => {
      console.error('Error loading matches by league detail:', error);
    });

    this.subscriptions.push(sub);
  }

  processApiMatches(): void {
    this.apiOngoingMatches = [];
    this.apiUpcomingMatches = [];

    this.apiMatches.forEach((match: any) => {
      const matchStatus = match.matchDetail?.matchstatus || match.status || 'upcoming';
      const sportType = match.sportType || match.matchDetail?.sportType || 'athletic';

      let matchDate: Date | null = null;
      let formattedTime = '';

      if (match.startDateTimeMilli) {
        matchDate = new Date(match.startDateTimeMilli);
      } else if (match.matchDetail?.startDateTimeMilli) {
        matchDate = new Date(match.matchDetail.startDateTimeMilli);
      } else if (match.startDate && match.startTime) {
        matchDate = new Date(`${match.startDate}T${match.startTime}`);
      } else if (match.startDate) {
        matchDate = new Date(match.startDate);
      }

      if (matchDate && !isNaN(matchDate.getTime())) {
        formattedTime = this.datePipe.transform(matchDate, 'EEEE, MMM d, y | h:mm a') || '';
      }

      // Ensure playerADetail and playerBDetail are preserved
      const playerADetail = match.playerADetail || null;
      const playerBDetail = match.playerBDetail || null;

      const processedMatch = {
        ...match,
        sportType: sportType,
        formattedStartTime: formattedTime,
        matchDate: matchDate,
        matchStatus: matchStatus,
        playerADetail: playerADetail,
        playerBDetail: playerBDetail
      };

      if (matchStatus === 'ongoing' || matchStatus === 'Ongoing' || matchStatus === 'live') {
        this.apiOngoingMatches.push(processedMatch);
      } else if (matchStatus === 'upcoming' || matchStatus === 'Upcoming' || !matchStatus) {
        this.apiUpcomingMatches.push(processedMatch);
      }
    });

    this.apiUpcomingMatches.sort((a, b) => {
      if (a.matchDate && b.matchDate) {
        return a.matchDate.getTime() - b.matchDate.getTime();
      }
      return 0;
    });
  }

  getPlayerName(match: any, side: 'A' | 'B'): string {
    if (!match) return '';

    const sportType = match.sportType || 'athletic';

    if (sportType === 'taekwondo' || sportType === 'athletic') {
      const playerDetail = side === 'A' ? match.playerADetail : match.playerBDetail;
      if (playerDetail) {
        const lang = this.api.currentLanguage || 'en';
        if (lang === 'ar' && playerDetail.arabicFullName) {
          return playerDetail.arabicFullName;
        }
        return playerDetail.fullName || '';
      }
      return side === 'A' ? 'TBD' : 'TBD';
    } else {
      const team = side === 'A' ? match.teamId_a : match.teamId_b;
      return team?.name ? this.api.fixTeamName(team.name) : '';
    }
  }

  getPlayerSchool(match: any, side: 'A' | 'B'): string {
    if (!match) return '';

    const sportType = match.sportType || 'athletic';

    if (sportType === 'taekwondo' || sportType === 'athletic') {
      const playerDetail = side === 'A' ? match.playerADetail : match.playerBDetail;
      if (playerDetail) {
        const lang = this.api.currentLanguage || 'en';
        if (match.subEducationAdminDetail) {
          return lang === 'en' ? match.subEducationAdminDetail.en : match.subEducationAdminDetail.ar;
        }
        if (match.educationAdminDetail) {
          return lang === 'en' ? match.educationAdminDetail.en : match.educationAdminDetail.ar;
        }
      }
      return '';
    } else {
      const team = side === 'A' ? match.teamId_a : match.teamId_b;
      const lang = this.api.currentLanguage || 'en';
      return lang === 'en' ? (team?.userId?.schoolId?.en || '') : (team?.userId?.schoolId?.ar || '');
    }
  }

  getStartDate(): Date | null {
    if (!this.leagueData) return null;

    try {
      if (this.leagueData.startDateTimeMilli) {
        const date = new Date(this.leagueData.startDateTimeMilli);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }

      if (this.leagueData.startDate && typeof this.leagueData.startDate === 'string') {
        const date = new Date(this.leagueData.startDate);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    } catch (error) {
      console.warn('Error getting start date:', error);
    }

    return null;
  }

  getEndDate(): Date | null {
    if (!this.leagueData) return null;

    try {
      if (this.leagueData.endDateTimeMilli) {
        const date = new Date(this.leagueData.endDateTimeMilli);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }

      if (this.leagueData.endDate && typeof this.leagueData.endDate === 'string') {
        const date = new Date(this.leagueData.endDate);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    } catch (error) {
      console.warn('Error getting end date:', error);
    }

    return null;
  }

  hasValidDates(): boolean {
    if (!this.leagueData) return false;
    return !!(this.getStartDate() || this.getEndDate());
  }

  organizeParticipantsIntoGroups(): void {
    if (!this.participantsDetail || this.participantsDetail.length === 0) {
      this.allGroups = [];
      return;
    }

    // Divide participants into groups (e.g., 10-15 participants per group)
    const participantsPerGroup = 12;
    this.allGroups = [];

    for (let i = 0; i < this.participantsDetail.length; i += participantsPerGroup) {
      const groupParticipants = this.participantsDetail.slice(i, i + participantsPerGroup);
      const groupNumber = Math.floor(i / participantsPerGroup) + 1;

      this.allGroups.push({
        _id: `group_${groupNumber}`,
        groupNumber: groupNumber,
        participants: groupParticipants,
        teams: groupParticipants.map((p: any, idx: number) => ({
          teamInfo: {
            _id: p.playerId,
            name: p.fullName || p.arabicFullName,
            isMyTeam: false
          },
          playerInfo: p
        }))
      });
    }

    // Set first group as active by default
    if (this.allGroups.length > 0) {
      this.selectedGroupIndex = 0;
    }
  }

  selectGroup(index: number | null): void {
    this.selectedGroupIndex = index;
  }

  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return teamName;
  }

  getTeamNameDirection(teamName: string | null | undefined): 'rtl' | 'ltr' | 'auto' {
    if (!teamName) return 'auto';
    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';
    const hasArabicChars = /[\u0600-\u06FF]/.test(trimmedName);
    return hasArabicChars ? 'rtl' : 'ltr';
  }

  goBack(): void {
    this.router.navigate(['/individual-player/home']);
  }

  /**
   * Update paginated participants based on current page
   */
  updatePaginatedParticipants(): void {
    const startIndex = (this.myModel.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.paginatedParticipants = this.participantsDetail.slice(startIndex, endIndex);
  }

  /**
   * Handle page change event from pagination component
   */
  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    if (this.sportType === 'taekwondo' && this.participantRows.length > 0) {
      this.updatePaginatedParticipantRows();
    } else {
      this.updatePaginatedParticipants();
    }
  }

  /**
   * Load player data by league type API
   */
  loadPlayerDataByLeagueType(): void {
    if (!this.leagueId) return;

    this.isLoading = true;
    const obj: any = {
      leagueId: this.leagueId,
      leagueType: this.pageLeagueType
    };
    const sportPl = String(this.sportType || '').toLowerCase();
    if (sportPl === 'athletic' && this.pageSubLeagueType) {
      obj.subLeagueType = this.pageSubLeagueType;
    } else if (sportPl === 'taekwondo') {
      obj.subLeagueType = this.pageSubLeagueType || 'KNOCKOUT';
    }

    const sub = this.api.getData(this.api.apiUrl.individualgetPlayerDataByLeagueType, obj).subscribe((res: any) => {
      this.isLoading = false;
      if (res.status === 200 && res.data) {
        // Extract all matches from the response
        this.playerMatches = [];

        if (Array.isArray(res.data)) {
          res.data.forEach((statusGroup: any) => {
            if (statusGroup.data && Array.isArray(statusGroup.data)) {
              // Process each match and add to playerMatches
              statusGroup.data.forEach((match: any) => {
                // Include rows even if only one side is available from API.
                // This keeps participant count aligned with API response.
                if (match.playerADetail || match.playerBDetail) {
                  this.playerMatches.push({
                    playerA: match.playerADetail || null,
                    playerB: match.playerBDetail || null,
                    matchDetail: match.matchDetail,
                    matchId: match._id
                  });
                }
              });
            }
          });
        }

        // Build flattened participant rows for table: # | profile image | league name | player name (one row per player)
        const leagueName = this.api.currentLanguage === 'en'
          ? (this.leagueData?.name?.en || this.leagueData?.name || '')
          : (this.leagueData?.name?.ar || this.leagueData?.name || '');
        this.participantRows = [];
        this.playerMatches.forEach((match: any) => {
          if (match.playerA) {
            const playerA = {
              ...match.playerA,
              // getPlayerDataByLeagueType may provide school/coach at match level.
              schoolInfo: match.playerA?.schoolInfo || match.schoolInfo || match.matchDetail?.schoolInfo || null,
              userInfo: match.playerA?.userInfo || match.userInfo || match.matchDetail?.userInfo || null,
            };
            this.participantRows.push({ player: playerA, leagueName });
          }
          if (match.playerB) {
            const playerB = {
              ...match.playerB,
              schoolInfo: match.playerB?.schoolInfo || match.schoolInfo || match.matchDetail?.schoolInfo || null,
              userInfo: match.playerB?.userInfo || match.userInfo || match.matchDetail?.userInfo || null,
            };
            this.participantRows.push({ player: playerB, leagueName });
          }
        });

        // Set pagination model for participant rows (same table on mobile and desktop)
        this.myModel.totalItems = this.participantRows.length;
        this.myModel.currentPage = 1;
        this.updatePaginatedParticipantRows();
        this.updatePaginatedPlayerMatches();
      }
    }, (error) => {
      console.error('Error loading player data by league type:', error);
      this.isLoading = false;
    });

    this.subscriptions.push(sub);
  }

  /**
   * Update paginated participant rows (Taekwondo: one row per player)
   */
  updatePaginatedParticipantRows(): void {
    const startIndex = (this.myModel.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.paginatedParticipantRows = this.participantRows.slice(startIndex, endIndex);
  }

  /**
   * Update paginated player matches based on current page
   */
  updatePaginatedPlayerMatches(): void {
    const startIndex = (this.myModel.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.paginatedPlayerMatches = this.playerMatches.slice(startIndex, endIndex);
  }

  /**
   * Get league display name for participants table (current language)
   */
  getLeagueDisplayName(): string {
    if (!this.leagueData) return '';
    return this.api.currentLanguage === 'en'
      ? (this.leagueData.name?.en || this.leagueData.name || '')
      : (this.leagueData.name?.ar || this.leagueData.name || '');
  }

  /**
   * Get participant profile image URL for tabl (thumbnail or gender placeholder)
   */
  getParticipantImageSrc(player: any): string {
    if (player?.profileImage?.thumbnail) {
      return player.profileImage.thumbnail;
    }
    return (player?.gender === 'girl' ? this.api.femalePlaceholder : this.api.malePlaceholder) || '';
  }

  /**
   * Get player display name based on language (for table display)
   */
  getPlayerDisplayName(player: any): string {
    if (!player) return '';
    const lang = this.api.currentLanguage || 'en';
    if (lang === 'ar' && player.arabicFullName) {
      return player.arabicFullName;
    }
    return player.fullName || '';
  }

  getParticipantSchoolName(player: any) {
    if (!player) return '--';
    const lang = this.api.currentLanguage || 'en';

    // Taekwondo: prioritize getLeagueDetail participantsDetail.sportName
    // if (this.isTaekwondoSport()) {
    const participantDetail = this.getParticipantDetailByPlayer(player);
    const fromParticipantsDetail = participantDetail?.schoolName;
    if (fromParticipantsDetail) return fromParticipantsDetail;
    // }

  }

  getParticipantCoachName(player: any) {
    if (!player) return '--';
    const lang = this.api.currentLanguage || 'en';

    // Taekwondo: prioritize getLeagueDetail participantsDetail.coachName
    //  if (this.isTaekwondoSport()) {
    const participantDetail = this.getParticipantDetailByPlayer(player);
    const fromParticipantsDetail = lang === 'ar'
      ? (participantDetail?.coachNameAr || participantDetail?.coachName)
      : (participantDetail?.coachName || participantDetail?.coachNameAr);
    if (fromParticipantsDetail) return fromParticipantsDetail;
    //   }
  }

  private getParticipantDetailByPlayer(player: any): any | null {
    if (!player || !Array.isArray(this.leagueParticipantsDetail) || this.leagueParticipantsDetail.length === 0) {
      return null;
    }

    const playerIds = [
      player?._id,
      player?.id,
      player?.playerId,
      player?.userId,
      player?.playerDetail?._id,
    ].filter(Boolean).map((id: any) => String(id));

    const playerNames = [
      player?.fullName,
      player?.arabicFullName,
      player?.name,
    ]
      .filter(Boolean)
      .map((name: any) => String(name).trim().toLowerCase());

    return this.leagueParticipantsDetail.find((participant: any) => {
      const participantIds = [
        participant?._id,
        participant?.id,
        participant?.playerId,
        participant?.userId,
        participant?.playerDetail?._id,
      ].filter(Boolean).map((id: any) => String(id));

      if (playerIds.length && participantIds.some((id: string) => playerIds.includes(id))) {
        return true;
      }

      const participantNames = [
        participant?.fullName,
        participant?.arabicFullName,
        participant?.playerName,
        participant?.name,
      ]
        .filter(Boolean)
        .map((name: any) => String(name).trim().toLowerCase());

      return playerNames.length > 0 && participantNames.some((name: string) => playerNames.includes(name));
    }) || null;
  }

  shouldHighlightAssignedCoachPlayer(player: any): boolean {
    const sport = String(this.sportType || '').toLowerCase();
    if (sport !== 'taekwondo' && sport !== 'athletic') return false;
    if (!this.isCoachAccount()) return false;
    const participantDetail = this.getParticipantDetailByPlayer(player);
    const raw = participantDetail?.isMyPlayer;
    return raw === true || String(raw || '').toLowerCase() === 'true';
  }

  /** Helpers: current sport type checks (used only for UI text/visibility). */
  isAthleticSport(): boolean {
    return (this.sportType || '').toLowerCase() === 'athletic';
  }

  isTaekwondoSport(): boolean {
    return (this.sportType || '').toLowerCase() === 'taekwondo';
  }

  /** Coach accounts only (team_manager / coach). */
  isCoachAccount(): boolean {
    const role = String(this.user?.role || '').toLowerCase();
    return role === 'team_manager' || role === 'coach';
  }

  /** Taekwondo participants table: legacy first-row highlight helper (kept for compatibility). */
  shouldHighlightFirstTaekwondoPlayer(pageIndex: number): boolean {
    if (!this.isTaekwondoSport() || !this.isCoachAccount()) return false;
    const currentPage = Number(this.myModel?.currentPage || 1);
    const absoluteIndex = (currentPage - 1) * this.itemsPerPage + Number(pageIndex || 0);
    return absoluteIndex === 0;
  }

  shouldDisableScheduleButton(): boolean {
    // Athletic and Taekwondo always need schedule access in individual-player flow.
    if (this.isAthleticSport() || this.isTaekwondoSport()) {
      return false;
    }
    return this.disableScheduleButton === true;
  }
}

