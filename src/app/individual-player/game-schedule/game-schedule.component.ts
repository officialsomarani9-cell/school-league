import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-individual-player-game-schedule',
  templateUrl: './game-schedule.component.html',
  styleUrls: ['./game-schedule.component.css']
})
export class IndividualPlayerGameScheduleComponent implements OnInit, OnDestroy {
  sportType: string = 'athletic';
  leagueId: string = '';
  winners: string = '';
  /** Passed from individual general-league via query params (athletic only). */
  pageLeagueType: 'GENERAL' | 'ELITE' = 'GENERAL';
  /** Athletic: PRELIMINARY_QUALIFIERS_GROUPING_STAGE | FINAL_QUALIFIERS_GROUPING_STAGE */
  pageSubLeagueType: string | null = null;
  /** Athletic filters forwarded from Home -> General League -> Game Schedule. */
  routeSportName: string | null = null;
  routeSportCategoryName: string | null = null;
  allData: any[] = [];
  leagueData: any = null;
  isActiveTabId: string | null = null;
  leagueGender: string = '';
  isLoading: boolean = false;
  activeTab: string = 'groups'; // groups, games, winners, topranking
  apiMatches: any[] = [];
  apiOngoingMatches: any[] = [];
  apiUpcomingMatches: any[] = [];
  apiCompletedMatches: any[] = [];
  currentPage: number = 1;
  taekwondoRounds: any[] = [];
  selectedRoundId: string | null = null;
  taekwondoRoundMatches: any[] = [];
  taekwondoTimelineDates: Array<{ key: string; label: string; count: number }> = [];
  selectedTimelineDateKey: string | null = null;
  taekwondoCalendarEvents: any[] = [];
  /** When true, groups tab uses individual/v1/getMatchesByLeagueId (athletic preliminary grouping). */
  athleticGroupsFromApi: boolean = false;
  private didInitLoad: boolean = false;

  /** Frontend-only pagination for group cards/nav (athletic). */
  athleticGroupsPageSize: number = 6;
  athleticGroupsNavPage: number = 1; // 1-based
  /** Athletic getMatchesByLeagueId response location (city). */
  athleticApiLocation: { en?: string; ar?: string } | null = null;

  /** Frontend-only pagination for taekwondo match cards. */
  taekwondoMatchPageSize: number = 4;
  taekwondoOngoingPage: number = 1;
  taekwondoUpcomingPage: number = 1;
  taekwondoCompletedPage: number = 1;
  groupArrangementData: any = null;

  private subscriptions: Subscription[] = [];

  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activatedRoute: ActivatedRoute
  ) {
    const routeParams = this.activatedRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.winners = routeParams ? routeParams['winners'] : '';
    this.leagueGender = this.storageService.getItem('leagueGender') || '';
  }

  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type') || 'athletic';
    this.storageService.removeItem('groupId');
    const qpSub = this.activatedRoute.queryParams.subscribe((params) => {
      this.applyAthleticLeagueQueryParams(params);
      // Ensure stage changes (preliminary/final/elite) re-fetch groups.
      if (this.didInitLoad) {
        this.getGameschedule();
      }
    });
    this.subscriptions.push(qpSub);
    if (this.winners === 'winners') {
      this.activeTab = 'winners';
    } else if (this.isTaekwondoSport()) {
      this.activeTab = 'games';
    }
    this.getGameschedule();
    this.didInitLoad = true;
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  private applyAthleticLeagueQueryParams(params: any): void {
    const fromUrlLeagueType = String(params?.leagueType || '').toUpperCase();
    const fromUrlSub = String(params?.subLeagueType || '').toUpperCase();
    this.routeSportName = String(params?.sportName || '').trim() || null;
    this.routeSportCategoryName = String(params?.sportCategoryName || '').trim() || null;

    const storedLeagueType = String(this.storageService.getItem('individual_leagueType') || '').toUpperCase();
    const storedSub = String(this.storageService.getItem('individual_subLeagueType') || '').toUpperCase();

    const resolvedLeagueType = (fromUrlLeagueType || storedLeagueType) === 'ELITE' ? 'ELITE' : 'GENERAL';
    const resolvedSub = fromUrlSub || storedSub || '';

    this.pageLeagueType = resolvedLeagueType;
    this.pageSubLeagueType = resolvedSub ? resolvedSub : null;

    // Requirement: Athletic has only one qualifier stage now.
    // Always force FINAL_QUALIFIERS_GROUPING_STAGE for athletic regardless of leagueType/subLeagueType.
    if (this.isAthleticSport()) {
      this.pageSubLeagueType = 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }

    // Persist for back/forward and deep links.
    this.storageService.setItem('individual_leagueType', this.pageLeagueType);
    if (this.pageSubLeagueType) {
      this.storageService.setItem('individual_subLeagueType', this.pageSubLeagueType);
    }
  }

  getGameschedule(): void {
    this.isLoading = true;
    this.storageService.removeItem('groups');

    const obj: any = {
      id: this.leagueId,
      lang: this.api.currentLanguage || 'en',
      pageNo: 1,
      sportType: this.sportType
    };
    if (this.isAthleticSport()) {
      obj.leagueType = this.pageLeagueType;
      if (this.pageSubLeagueType) obj.subLeagueType = this.pageSubLeagueType;
      // Forward Home filters to getLeagueDetail when available from route.
      if (this.routeSportName) obj.sportName = this.routeSportName;
      if (
        this.routeSportName &&
        String(this.routeSportName || '').toLowerCase() === 'running' &&
        this.routeSportCategoryName
      ) {
        obj.sportCategoryName = this.routeSportCategoryName;
      }
    }

    const sub = this.api.getData(this.api.apiUrl.individualGetLeagueDetail, obj).subscribe((res: any) => {
      this.isLoading = false;
      if (res.status === 200 && res.data) {
        let leagueDetailData: any = null;

        if (Array.isArray(res.data) && res.data.length > 0) {
          leagueDetailData = res.data[0];
        } else if (res.data && !Array.isArray(res.data)) {
          leagueDetailData = res.data;
        }

        if (leagueDetailData) {
          this.leagueData = leagueDetailData;

          // Athletic groups should come from getMatchesByLeagueId.
          if (this.isAthleticSport()) {
            this.loadAthleticGroupingGroups(leagueDetailData);
          } else if (
            !this.isTaekwondoSport() &&
            leagueDetailData.participantsDetail &&
            Array.isArray(leagueDetailData.participantsDetail)
          ) {
            this.organizeParticipantsIntoGroups(leagueDetailData.participantsDetail);
          }

          // Taekwondo:
          // 1) round tabs come from getLeagueDetail.roundsDetail
          // 2) game cards come from getMatchesByRounds with selected roundId
          if (this.isTaekwondoSport()) {
            this.initializeTaekwondoRoundsFromLeagueDetail(leagueDetailData);
            this.loadTaekwondoRoundsMatches(this.selectedRoundId);
          }
        }
      }
    }, (error) => {
      console.error('Error loading game schedule:', error);
      this.isLoading = false;
    });

    this.subscriptions.push(sub);
  }

  initializeTaekwondoRoundsFromLeagueDetail(leagueDetailData: any): void {
    const rounds = leagueDetailData?.roundsDetail;
    if (!Array.isArray(rounds) || rounds.length === 0) {
      this.taekwondoRounds = [];
      this.selectedRoundId = null;
      return;
    }

    const lang = this.api.currentLanguage || 'en';
    this.taekwondoRounds = rounds.map((round: any, index: number) => {
      const id = round?._id || round?.roundId || round?.round_id || `round_${index + 1}`;
      const roundName =
        round?.name?.[lang] ||
        round?.name?.en ||
        round?.roundName?.[lang] ||
        round?.roundName?.en ||
        round?.roundName ||
        round?.name ||
        `${this.api.translate.instant('LEAGUE.ROUND')} ${index + 1}`;

      return {
        _id: id,
        roundName,
        name: roundName,
        roundNumber: round?.roundNumber || index + 1,
        matches: []
      };
    });

    // default first roundId
    this.selectedRoundId = this.taekwondoRounds[0]?._id || null;
  }

  isAthleticSport(): boolean {
    return (this.sportType || '').toLowerCase() === 'athletic';
  }

  /** Athletic groups should use getMatchesByLeagueId for both qualifiers stages and elite final stage. */
  private shouldUseAthleticGroupsApi(): boolean {
    if (!this.isAthleticSport()) return false;
    const lt = String(this.pageLeagueType || '').toUpperCase();
    const st = String(this.pageSubLeagueType || '').toUpperCase();
    if (lt === 'GENERAL') {
      return st === 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE' || st === 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }
    if (lt === 'ELITE') {
      return st === 'FINAL_QUALIFIERS_GROUPING_STAGE';
    }
    return false;
  }

  useAthleticApiGroups(): boolean {
    // For the athletic preliminary grouping stage we must show groups only from
    // getMatchesByLeagueId. When the API returns an empty array, we still treat it as
    // an "API response completed" and prevent fallback rendering.
    return this.isAthleticSport() && this.athleticGroupsFromApi;
  }

  private loadAthleticGroupingGroups(leagueDetailData: any): void {
    this.athleticGroupsFromApi = false;
    this.athleticApiLocation = null;
    // Use getMatchesByLeagueId for athletic qualifiers + elite final stage.
    if (!this.shouldUseAthleticGroupsApi()) return;
    if (!this.leagueId) {
      // No leagueId means we can't call the grouping API. For this stage, do not fallback.
      this.allData = [];
      this.athleticGroupsFromApi = true;
      return;
    }

    const obj: any = {
      leagueId: this.leagueId,
      leagueType: this.pageLeagueType,
      subLeagueType: this.pageSubLeagueType || (this.pageLeagueType === 'ELITE'
        ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
        : 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE')
    };

    const sub = this.api.getData(this.api.apiUrl.individualGetMatchesByLeagueId, obj).subscribe(
      (res: any) => {
        const apiData = res?.data;
        if (res.status === 200 && Array.isArray(apiData)) {
          // API returns [{ _id: <cityId>, city, city_ar, data: [...] }, ...]
          const firstCity = apiData?.[0];
          if (firstCity && (firstCity.city || firstCity.city_ar)) {
            this.athleticApiLocation = { en: firstCity.city || '', ar: firstCity.city_ar || '' };
          }
          if (apiData.length > 0) {
            this.mapAthleticApiGroupsToAllData(apiData);
            this.storageService.setItem('groups', JSON.stringify(this.allData));
          } else {
            // API returned empty array => show no groups and do not fallback.
            this.allData = [];
          }
          this.athleticGroupsFromApi = true;
          return;
        }

        // Non-200 or unexpected response => no fallback for this stage.
        this.allData = [];
        this.athleticGroupsFromApi = true;
      },
      () => {
        // API error => no fallback for this stage.
        this.allData = [];
        this.athleticGroupsFromApi = true;
      }
    );

    this.subscriptions.push(sub);
  }

  /** Header Location: athletic uses getMatchesByLeagueId.city; others keep existing admin labels. */
  getLeagueHeaderLocation(): string {
    const lang = this.api.currentLanguage || 'en';
    if (this.isAthleticSport() && this.athleticApiLocation) {
      const val =
        lang === 'ar'
          ? (this.athleticApiLocation.ar || this.athleticApiLocation.en)
          : (this.athleticApiLocation.en || this.athleticApiLocation.ar);
      return val || '';
    }
    return lang === 'en'
      ? (this.leagueData?.subEducationAdminDetail?.en || this.leagueData?.educationAdminDetail?.en || '')
      : (this.leagueData?.subEducationAdminDetail?.ar || this.leagueData?.educationAdminDetail?.ar || '');
  }

  private fallbackAthleticGroupsFromParticipants(leagueDetailData: any): void {
    this.athleticGroupsFromApi = false;
    const participants = leagueDetailData?.participantsDetail;
    if (Array.isArray(participants) && participants.length > 0) {
      this.organizeParticipantsIntoGroups(participants);
    } else {
      this.allData = [];
    }
  }

  private mapAthleticApiGroupsToAllData(apiGroups: any[]): void {
    this.allData = (apiGroups || []).map((g: any) => {
      const rows = Array.isArray(g?.data) ? g.data : [];
      // For click/detail APIs we must send the backend group id from row._id.
      const resolvedGroupId = rows[0]?._id != null ? String(rows[0]._id) : '';
      return {
        _id: `athletic_group_${g._id}`,
        groupNumber: g._id,
        groupId: resolvedGroupId,
        teams: rows.map((p: any) => ({
          teamInfo: {
            _id: p.playerId,
            name: this.getAthleticPlayerDisplayName(p),
            isMyTeam: false
          },
          playerInfo: { ...p, groupId: resolvedGroupId },
          schoolInfo: p.playerSchool,
          isWinner: p.iswin === true || Number(p.rank) === 1
        }))
      };
    });
  }

  getAthleticPlayerDisplayName(p: any): string {
    if (!p) return '--';
    const lang = this.api.currentLanguage || 'en';
    const ar = (p.playerarabicFullName || '').trim();
    const en = (p.playerfullName || '').trim();
    if (lang === 'ar' && ar) return ar;
    return en || ar || '--';
  }

  getAthleticCoachDisplayName(team: any): string {
    const p = team?.playerInfo;
    if (!p) return '';
    const lang = this.api.currentLanguage || 'en';
    const ar = (p.coachfullNameArabic || '').trim();
    const en = (p.coachfullName || '').trim();
    if (lang === 'ar' && ar) return ar;
    return en || ar || '';
  }

  getAthleticGroupsNavOffset(): number {
    return (this.athleticGroupsNavPage - 1) * this.athleticGroupsPageSize;
  }

  getAthleticGroupsNavTotalPages(): number {
    const total = this.allData?.length || 0;
    if (total <= 0) return 1;
    return Math.max(1, Math.ceil(total / this.athleticGroupsPageSize));
  }

  getAthleticGroupsNavToDisplay(): any[] {
    const list = this.allData || [];
    if (list.length === 0) return [];
    const offset = this.getAthleticGroupsNavOffset();
    return list.slice(offset, offset + this.athleticGroupsPageSize);
  }

  goAthleticGroupsNavPrev(): void {
    this.athleticGroupsNavPage = Math.max(1, this.athleticGroupsNavNavPageSafe());
    // If user paginates, go back to All view.
    this.isActiveTabId = null;
  }

  goAthleticGroupsNavNext(): void {
    this.athleticGroupsNavPage = Math.min(
      this.getAthleticGroupsNavTotalPages(),
      this.athleticGroupsNavPage + 1
    );
    // If user paginates, go back to All view.
    this.isActiveTabId = null;
  }

  onAthleticGroupsPageChanged(event: { page: number }): void {
    this.athleticGroupsNavPage = event.page;
    // When paging, go back to All view so pagination matches the grid.
    this.isActiveTabId = null;
  }

  private athleticGroupsNavNavPageSafe(): number {
    // Helper to avoid negative/NaN due to any unexpected state.
    if (!this.athleticGroupsNavPage || this.athleticGroupsNavPage < 1) return 1;
    return this.athleticGroupsNavPage - 1;
  }

  /** Groups to show in grid: all, or single group when a tab is selected. */
  getAthleticGroupsToDisplay(): any[] {
    const list = this.allData || [];
    if (list.length === 0) return [];
    if (this.isActiveTabId == null) {
      const offset = this.getAthleticGroupsNavOffset();
      return list.slice(offset, offset + this.athleticGroupsPageSize);
    }
    return list.filter((g: any) => g._id === this.isActiveTabId);
  }

  getAthleticUniqueSchoolsCount(): number {
    const ids = new Set<string>();
    (this.allData || []).forEach((g: any) => {
      (g.teams || []).forEach((t: any) => {
        const sid = t?.playerInfo?.schoolId;
        if (sid != null && sid !== '') ids.add(String(sid));
      });
    });
    return ids.size;
  }

  organizeParticipantsIntoGroups(participants: any[]): void {
    if (!participants || participants.length === 0) {
      this.allData = [];
      return;
    }

    // Divide participants into groups (e.g., 12 participants per group)
    const participantsPerGroup = 12;
    this.allData = [];

    for (let i = 0; i < participants.length; i += participantsPerGroup) {
      const groupParticipants = participants.slice(i, i + participantsPerGroup);
      const groupNumber = Math.floor(i / participantsPerGroup) + 1;

      this.allData.push({
        _id: `group_${groupNumber}`,
        groupNumber: groupNumber,
        participants: groupParticipants,
        teams: groupParticipants.map((p: any, idx: number) => ({
          teamInfo: {
            _id: p.playerId || p._id,
            name: p.fullName || p.arabicFullName,
            isMyTeam: false
          },
          playerInfo: p,
          schoolInfo: p.schoolDetail || p.subEducationAdminDetail || p.educationAdminDetail
        }))
      });
    }

    this.storageService.setItem('groups', JSON.stringify(this.allData));
  }

  private organizeAthleticMatchGroups(leagueDetailData: any): void {
    const matchDetail = Array.isArray(leagueDetailData?.matchDetail) ? leagueDetailData.matchDetail : [];
    if (matchDetail.length === 0) {
      this.allData = [];
      this.storageService.setItem('groups', JSON.stringify(this.allData));
      return;
    }

    const participants = Array.isArray(leagueDetailData?.participantsDetail) ? leagueDetailData.participantsDetail : [];
    const participantByPlayerId = new Map<string, any>();
    participants.forEach((p: any) => {
      const pid = p?.playerId;
      if (pid != null && !participantByPlayerId.has(String(pid))) {
        participantByPlayerId.set(String(pid), p);
      }
    });

    this.allData = matchDetail.map((m: any) => {
      const gid = m?.groupId != null ? String(m.groupId) : '';
      const teams = (m?.players || []).map((pl: any) => {
        const pid = pl?.playerId != null ? String(pl.playerId) : '';
        const participant = pid ? participantByPlayerId.get(pid) : null;
        const mergedPlayerInfo = { ...(participant || {}), ...(pl || {}), groupId: gid };
        return {
          teamInfo: {
            _id: pid || participant?._id,
            name: participant?.fullName || participant?.arabicFullName || '--',
            isMyTeam: false,
          },
          playerInfo: mergedPlayerInfo,
          schoolInfo: participant?.schoolName || pl?.schoolId || '',
          isWinner: pl?.iswin === true || Number(pl?.rank) === 1,
        };
      });

      return {
        _id: `athletic_group_${gid}`,
        groupNumber: gid,
        groupId: gid,
        matchId: m?._id,
        sportName: m?.sportName,
        trackCategory: m?.trackCategory,
        teams,
      };
    });

    this.storageService.setItem('groups', JSON.stringify(this.allData));
  }

  /** Index in full `allData` for athletic cards (grid may show a paged slice). */
  getAthleticGroupGlobalIndex(group: any): number {
    if (!group || !Array.isArray(this.allData) || this.allData.length === 0) return 0;
    const id = group._id;
    if (id != null && id !== '') {
      const byId = this.allData.findIndex((g: any) => g?._id === id);
      if (byId >= 0) return byId;
    }
    const gn = group.groupNumber;
    if (gn != null) {
      const byNum = this.allData.findIndex((g: any) => g?.groupNumber === gn);
      if (byNum >= 0) return byNum;
    }
    return 0;
  }

  getGroupDetail(i: number, group: any): void {
    localStorage.setItem('currentindex', i.toString());
    // Athletic group details/standings must use matchDetail.groupId.
    const rawGroupId = group?.groupId || group?.groupNumber || group?._id;
    const normalizedGroupId =
      rawGroupId != null && String(rawGroupId).startsWith('athletic_group_')
        ? String(rawGroupId).replace(/^athletic_group_/, '')
        : rawGroupId;
    const apiGroupId =
      normalizedGroupId ||
      group?.teams?.[0]?.playerInfo?.groupId ||
      group?.teams?.[0]?.playerInfo?._id ||
      group?.teams?.[0]?.playerInfo?.playerDataId ||
      group?._id;
    localStorage.setItem('groupId', apiGroupId);
    if (this.winners === 'winners') {
      this.router.navigate(['/individual-player/groupDetail', this.leagueId, apiGroupId, 'winners']);
    } else {
      this.router.navigate(['/individual-player/groupDetail', this.leagueId, apiGroupId]);
    }
  }

  getTeamNameDirection(teamName: string | null | undefined, schoolInfo: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamName) {
      const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    const trimmedName = teamName.trim();
    if (trimmedName.length === 0) return 'auto';

    const hasArabicChars = /[\u0600-\u06FF]/.test(trimmedName);

    if (hasArabicChars) {
      return 'rtl';
    }

    const firstChar = trimmedName.charAt(0);
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    if (isLatinChar) {
      return 'ltr';
    }

    const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return teamName;
  }

  onTabChange(tab: string): void {
    this.activeTab = tab;
    if (tab === 'games' && this.leagueId && (!this.apiMatches || this.apiMatches.length === 0)) {
      this.loadMatchesByLeagueDetail();
    }
    if (tab === 'winners' && this.isTaekwondoSport() && this.selectedRoundId) {
      // Ensure latest winners data for selected round/date (uses getMatchesByRounds).
      this.loadTaekwondoRoundsMatches(this.selectedRoundId);
    }
  }

  loadMatchesByLeagueDetail(): void {
    if (!this.leagueId) return;

    if (this.isTaekwondoSport()) {
      // For taekwondo, matches should be loaded with an explicit selected roundId.
      if (this.selectedRoundId) {
        this.loadTaekwondoRoundsMatches(this.selectedRoundId);
      }
      return;
    }

    let obj: any = {
      id: this.leagueId,
      sportType: this.sportType || 'athletic',
      lang: this.api.currentLanguage || 'en',
      pageNo: this.currentPage
    };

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

  loadTaekwondoRoundsMatches(roundId?: string | null): void {
    if (!this.leagueId) return;

    const obj: any = {
      leagueId: this.leagueId
    };
    if (roundId) {
      obj.roundId = roundId;
    }
    // Only send `matchTime` when the user picks a date on this page's calendar.
    // Deep links (e.g. General League → Winners) have no calendar context — do not invent a default date.
    if (this.selectedTimelineDateKey) {
      obj.matchTime = this.selectedTimelineDateKey;
    }

    const sub = this.api.getData(this.api.apiUrl.individualGetMatchesByRounds, obj).subscribe((res: any) => {
      if (res.status !== 200) {
        return;
      }
      this.processTaekwondoRoundsResponse(res.data);
    }, (error) => {
      console.error('Error loading taekwondo matches by rounds:', error);
      this.taekwondoRounds = [];
      this.apiMatches = [];
      this.processApiMatches();
    });

    this.subscriptions.push(sub);
  }

  processTaekwondoRoundsResponse(data: any): void {
    const entries = Array.isArray(data) ? data : [];
    const roundBucketsMap: { [id: string]: any } = {};

    // Keep round tabs from roundsDetail, clear old matches.
    (this.taekwondoRounds || []).forEach((round) => {
      if (!round?._id) return;
      roundBucketsMap[round._id] = {
        ...round,
        matches: []
      };
    });

    entries.forEach((entry: any, index: number) => {
      const roundId =
        entry?._id ||
        entry?.roundId ||
        entry?.roundDetail?._id ||
        `round_${index + 1}`;
      const roundName =
        entry?.roundName ||
        entry?.roundDetail?.name?.[this.api.currentLanguage] ||
        entry?.roundDetail?.name?.en ||
        entry?.name?.[this.api.currentLanguage] ||
        entry?.name?.en ||
        `${this.api.translate.instant('LEAGUE.ROUND')} ${index + 1}`;
      const roundMatches = this.extractRoundMatches(entry).map((match: any) =>
        this.normalizeTaekwondoMatch(match, entry)
      );

      if (!roundBucketsMap[roundId]) {
        roundBucketsMap[roundId] = {
          _id: roundId,
          roundName: roundName,
          name: roundName,
          roundNumber: entry?.roundNumber || index + 1,
          matches: []
        };
      }
      roundBucketsMap[roundId].matches = roundMatches;
    });

    this.taekwondoRounds = Object.values(roundBucketsMap).filter((round: any) => Array.isArray(round.matches));
    if (!this.selectedRoundId && this.taekwondoRounds.length > 0) {
      this.selectedRoundId = this.taekwondoRounds[0]._id;
    } else if (
      this.selectedRoundId &&
      !this.taekwondoRounds.some((round: any) => round?._id === this.selectedRoundId)
    ) {
      this.selectedRoundId = this.taekwondoRounds[0]?._id || null;
    }
    this.applySelectedTaekwondoRoundMatches();
  }

  extractRoundMatches(roundEntry: any): any[] {
    if (!roundEntry) return [];

    if (Array.isArray(roundEntry?.data)) return roundEntry.data;
    if (Array.isArray(roundEntry?.matches)) {
      const groupedMatches = roundEntry.matches;
      // New taekwondo API shape: matches: [{ _id: 'Ongoing', data: [...] }]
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

  normalizeTaekwondoMatch(match: any, roundEntry?: any): any {
    if (!match) return {};
    const normalizedStatus = match._statusBucket || match.status || match.matchstatus || 'Upcoming';
    return {
      ...match,
      // API provides matchstatus at root; keep a normalized status for existing filters.
      status: normalizedStatus,
      matchstatus: normalizedStatus,
      // API uses startTime/endTime as millis.
      startDateTimeMilli: match.startDateTimeMilli || match.startTime || null,
      endDateTimeMilli: match.endDateTimeMilli || match.endTime || null,
      // Keep player details available for current card render helpers.
      playerADetail: match.playerADetail || {
        fullName: match.playerAfullName || '',
        arabicFullName: match.playerAarabicFullName || ''
      },
      playerBDetail: match.playerBDetail || {
        fullName: match.playerBfullName || '',
        arabicFullName: match.playerBarabicFullName || ''
      },
      playerASchool: match.playerASchool || '',
      playerBSchool: match.playerBSchool || '',
      // round metadata
      roundName: match.roundName || roundEntry?.roundName || '',
      roundNumber: match.round || roundEntry?.roundNumber || null
    };
  }

  selectTaekwondoRound(roundId: string): void {
    this.selectedRoundId = roundId;
    this.selectedTimelineDateKey = null;
    this.loadTaekwondoRoundsMatches(roundId);
  }

  onTaekwondoRoundChanged(event: { roundId: string; index: number }): void {
    if (!event?.roundId) return;
    this.selectTaekwondoRound(event.roundId);
  }

  applySelectedTaekwondoRoundMatches(): void {
    const selectedRound = this.taekwondoRounds.find((round) => round._id === this.selectedRoundId);
    this.taekwondoRoundMatches = selectedRound?.matches || [];
    this.loadTaekwondoScheduleCalendarEvents();
    this.buildTaekwondoTimeline(this.taekwondoRoundMatches);
    // By default show all cards for selected roundId. Date filter applies only when user clicks a date.
    this.apiMatches = this.filterTaekwondoMatchesBySelectedDate(this.taekwondoRoundMatches);
    this.processApiMatches();
  }

  private loadTaekwondoScheduleCalendarEvents(): void {
    if (!this.leagueId) {
      this.taekwondoCalendarEvents = this.buildTaekwondoCalendarEvents(this.taekwondoRoundMatches);
      return;
    }

    const obj: any = { leagueId: this.leagueId };
    const sub = this.api.getData(this.api.apiUrl.individualscheduleMatchesDates, obj).subscribe(
      (res: any) => {
        if (res?.status === 200 && Array.isArray(res?.data)) {
          this.taekwondoCalendarEvents = res.data.map((item: any) => ({
            title: item?.count ?? 0,
            start: new Date(item?.startDate),
            className: item?.status,
            color:
              item?.status === 'past'
                ? 'gray'
                : item?.status === 'upcomming'
                  ? 'green'
                  : 'blue',
          }));
          return;
        }
        this.taekwondoCalendarEvents = this.buildTaekwondoCalendarEvents(this.taekwondoRoundMatches);
      },
      () => {
        this.taekwondoCalendarEvents = this.buildTaekwondoCalendarEvents(this.taekwondoRoundMatches);
      },
    );
    this.subscriptions.push(sub);
  }

  selectTaekwondoTimelineDate(dateKey: string): void {
    this.selectedTimelineDateKey = dateKey;
    this.apiMatches = this.filterTaekwondoMatchesBySelectedDate(this.taekwondoRoundMatches);
    this.processApiMatches();
  }

  buildTaekwondoTimeline(matches: any[]): void {
    const map = new Map<string, { key: string; label: string; count: number; date: Date }>();

    matches.forEach((match) => {
      const date = this.resolveMatchDate(match);
      if (!date) {
        return;
      }
      const key = this.toDateKey(date);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          key,
          label: this.formatTaekwondoTimelineLabel(date),
          count: 1,
          date
        });
      }
    });

    this.taekwondoTimelineDates = Array.from(map.values())
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map(({ key, label, count }) => ({ key, label, count }));
  }

  filterTaekwondoMatchesBySelectedDate(matches: any[]): any[] {
    if (!this.selectedTimelineDateKey) {
      return [...matches];
    }
    return matches.filter((match) => {
      const date = this.resolveMatchDate(match);
      return date ? this.toDateKey(date) === this.selectedTimelineDateKey : false;
    });
  }

  resolveMatchDate(match: any): Date | null {
    if (!match) return null;
    if (match.startDateTimeMilli) {
      const d = new Date(match.startDateTimeMilli);
      if (!isNaN(d.getTime())) return d;
    }
    if (match.matchDetail?.startDateTimeMilli) {
      const d = new Date(match.matchDetail.startDateTimeMilli);
      if (!isNaN(d.getTime())) return d;
    }
    if (match.startDate && match.startTime) {
      const d = new Date(`${match.startDate}T${match.startTime}`);
      if (!isNaN(d.getTime())) return d;
    }
    if (match.startDate) {
      const d = new Date(match.startDate);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  }

  toDateKey(date: Date): string {
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  formatTaekwondoTimelineLabel(date: Date): string {
    return date.toLocaleDateString(this.api.currentLanguage === 'ar' ? 'ar-SA' : 'en-US', {
      day: 'numeric',
      month: 'short'
    });
  }

  buildTaekwondoCalendarEvents(matches: any[]): any[] {
    const byDate = new Map<string, { date: Date; count: number; statuses: string[] }>();

    matches.forEach((match) => {
      const date = this.resolveMatchDate(match);
      if (!date) return;
      const key = this.toDateKey(date);
      const status = `${match.matchstatus || match.status || 'Upcoming'}`.toLowerCase();
      const existing = byDate.get(key);
      if (existing) {
        existing.count += 1;
        existing.statuses.push(status);
      } else {
        byDate.set(key, { date, count: 1, statuses: [status] });
      }
    });

    return Array.from(byDate.values())
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((item) => ({
        title: item.count,
        start: item.date,
        className: item.statuses.some((s) => s === 'ongoing' || s === 'live')
          ? 'current'
          : item.statuses.every((s) => s === 'completed')
            ? 'past'
            : 'upcomming'
      }));
  }

  onTaekwondoDateClick(event: any): void {
    if (!event?.start) return;
    const date = new Date(event.start);
    if (isNaN(date.getTime())) return;
    this.selectedTimelineDateKey = this.toDateKey(date);
    // Re-fetch matches for selected date so backend applies matchTime filter.
    this.loadTaekwondoRoundsMatches(this.selectedRoundId);
  }

  processApiMatches(): void {
    this.apiOngoingMatches = [];
    this.apiUpcomingMatches = [];
    this.apiCompletedMatches = [];

    this.apiMatches.forEach((match: any) => {
      // Prefer normalized status from root. For taekwondo API payloads,
      // `matchstatus` can be "Upcoming" while root `status` is "Ongoing".
      const matchStatus = match.status || match.matchstatus || match.matchDetail?.matchstatus || 'upcoming';
      const statusNorm = `${matchStatus}`.toLowerCase();
      const sportType = match.sportType || match.matchDetail?.sportType || 'athletic';

      let matchDate: Date | null = null;
      let formattedTime = '';

      if (match.startDateTimeMilli) {
        matchDate = new Date(match.startDateTimeMilli);
      } else if (match.startTime) {
        matchDate = new Date(match.startTime);
      } else if (match.matchDetail?.startDateTimeMilli) {
        matchDate = new Date(match.matchDetail.startDateTimeMilli);
      } else if (match.startDate && match.startTime) {
        matchDate = new Date(`${match.startDate}T${match.startTime}`);
      } else if (match.startDate) {
        matchDate = new Date(match.startDate);
      }

      if (matchDate && !isNaN(matchDate.getTime())) {
        // Format date manually or use template pipe
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const dayName = days[matchDate.getDay()];
        const month = months[matchDate.getMonth()];
        const day = matchDate.getDate();
        const year = matchDate.getFullYear();
        let hours = matchDate.getHours();
        const minutes = matchDate.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        const minutesStr = minutes < 10 ? '0' + minutes : minutes;
        formattedTime = `${dayName}, ${month} ${day}, ${year} | ${hours}:${minutesStr} ${ampm}`;
      }

      const processedMatch = {
        ...match,
        sportType: sportType,
        formattedStartTime: formattedTime,
        matchDate: matchDate,
        matchStatus: matchStatus
      };

      if (statusNorm === 'ongoing' || statusNorm === 'live') {
        this.apiOngoingMatches.push(processedMatch);
      } else if (statusNorm === 'completed' || statusNorm === 'finished' || statusNorm === 'past') {
        this.apiCompletedMatches.push(processedMatch);
      } else {
        this.apiUpcomingMatches.push(processedMatch);
      }
    });

    this.apiUpcomingMatches.sort((a, b) => {
      if (a.matchDate && b.matchDate) {
        return a.matchDate.getTime() - b.matchDate.getTime();
      }
      return 0;
    });

    this.apiCompletedMatches.sort((a, b) => {
      if (a.matchDate && b.matchDate) {
        return b.matchDate.getTime() - a.matchDate.getTime();
      }
      return 0;
    });

    // Reset pagination when matches get rebuilt (round change / date click / initial load).
    if (this.isTaekwondoSport()) {
      this.taekwondoOngoingPage = 1;
      this.taekwondoUpcomingPage = 1;
      this.taekwondoCompletedPage = 1;
    }
  }

  /**
   * Get sport info / athletic category for a match (e.g. "Running - 100m").
   * Used for individual sports like athletic in upcoming/ongoing game lists.
   */
  getSportInfo(match: any): string {
    if (!match) {
      return '--';
    }

    const detail = match.matchDetail || match;
    if (!detail) {
      return '--';
    }

    const sportName = detail.sportName || '';
    const trackCategory = detail.trackCategory || '';

    if (sportName && trackCategory) {
      return `${sportName} - ${trackCategory}m`;
    }

    if (sportName) {
      return sportName;
    }

    return '--';
  }

  getPlayerName(match: any, side: 'A' | 'B'): string {
    if (!match) return '';

    const sportType = match.sportType || 'athletic';

    if (sportType === 'taekwondo' || sportType === 'athletic') {
      if (sportType === 'taekwondo') {
        const lang = this.api.currentLanguage || 'en';
        if (
          side === 'B' &&
          `${match?.winType || ''}`.toLowerCase() === 'bye' &&
          !match?.playerBfullName &&
          !match?.playerBarabicFullName &&
          !match?.playerBDetail?.fullName &&
          !match?.playerBDetail?.arabicFullName
        ) {
          return 'BYE';
        }
        if (side === 'A') {
          return lang === 'ar'
            ? (match.playerAarabicFullName || match.playerADetail?.arabicFullName || match.playerAfullName || match.playerADetail?.fullName || 'TBD')
            : (match.playerAfullName || match.playerADetail?.fullName || match.playerAarabicFullName || match.playerADetail?.arabicFullName || 'TBD');
        }
        return lang === 'ar'
          ? (match.playerBarabicFullName || match.playerBDetail?.arabicFullName || match.playerBfullName || match.playerBDetail?.fullName || 'TBD')
          : (match.playerBfullName || match.playerBDetail?.fullName || match.playerBarabicFullName || match.playerBDetail?.arabicFullName || 'TBD');
      }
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
      if (sportType === 'taekwondo') {
        return side === 'A' ? (match.playerASchool || '') : (match.playerBSchool || '');
      }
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

  getMatchLocation(match: any): string {
    if (!match) return '--';
    const lang = this.api.currentLanguage || 'en';
    const city = match?.cityInfo || match?.matchDetail?.cityInfo;
    if (city) {
      return lang === 'ar' ? (city.ar || city.en || '--') : (city.en || city.ar || '--');
    }
    if (match?.subEducationAdminDetail) {
      return lang === 'en' ? (match.subEducationAdminDetail.en || '--') : (match.subEducationAdminDetail.ar || '--');
    }
    if (match?.educationAdminDetail) {
      return lang === 'en' ? (match.educationAdminDetail.en || '--') : (match.educationAdminDetail.ar || '--');
    }
    return lang === 'en' ? 'Riyadh' : 'الرياض';
  }

  getMatchFieldDisplay(match: any): string {
    if (!match) return '';
    const field = match?.fieldInfo || match?.field_Info || match?.matchDetail?.fieldInfo || match?.matchDetail?.field_Info;
    if (!field) return '';
    if (typeof field === 'string') return field;
    const lang = this.api.currentLanguage || 'en';
    return lang === 'ar' ? (field?.ar || field?.en || '') : (field?.en || field?.ar || '');
  }

  getHomeTaekwondoDurationDisplay(match: any): string | null {
    const raw = Number(match?.duration || match?.matchDetail?.duration || 0);
    if (!Number.isFinite(raw) || raw <= 0) return null;

    // API may send duration as milliseconds OR as minutes (sometimes float like 6.5).
    // Heuristic: small numbers (and/or non-integers) are minutes; large integers are milliseconds.
    const isMinutesValue = raw < 10000;
    const totalMinutes = isMinutesValue ? raw : raw / 60000;
    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return null;

    const hours = Math.floor(totalMinutes / 60);
    const minsFloat = totalMinutes % 60;
    const minsInt = Math.floor(minsFloat);
    const hasFraction = Math.abs(minsFloat - minsInt) > 0.0001;
    const minsDisplay = hasFraction ? minsFloat.toFixed(1).replace(/\.0$/, '') : String(minsInt);
    return `${hours}:${minsDisplay}`;
  }

  private fullNameByLang(person: any): string {
    if (!person) return '';
    const lang = this.api.currentLanguage || 'en';
    if (lang === 'ar') return person?.fullNameArabic || person?.fullName || '';
    return person?.fullName || person?.fullNameArabic || '';
  }

  private namesFromList(list: any[]): string {
    if (!Array.isArray(list) || list.length === 0) return this.api.translate.instant('GAME.NO_ROLE');
    const uniqueNames: string[] = [];
    const seen = new Set<string>();
    list
      .map((p: any) => this.fullNameByLang(p))
      .filter(Boolean)
      .forEach((name: string) => {
        const key = name.trim().toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          uniqueNames.push(name);
        }
      });
    return uniqueNames.join(', ') || this.api.translate.instant('GAME.NO_ROLE');
  }

  getAllRefereeNames(list: any[]): string { return this.namesFromList(list); }
  getAllSelaCoNames(list: any[]): string { return this.namesFromList(list); }
  getAllSelaMediaCoNames(list: any[]): string { return this.namesFromList(list); }
  getAllTechnicalCoNames(list: any[]): string { return this.namesFromList(list); }
  getAllPlayGroundCoNames(list: any[]): string { return this.namesFromList(list); }
  getAllScouterNames(list: any[]): string { return this.namesFromList(list); }

  openViewMapLocation(template: any, data: any): void {
    this.groupArrangementData = data || '';
    this.api.showModal(template, 'xl playerteam_pop  dialog-centered', true);
  }

  /** Taekwondo-only pagination: slice ongoing matches (4 per page). */
  getPaginatedTaekwondoOngoingMatches(): any[] {
    const list = this.apiOngoingMatches || [];
    const start = (this.taekwondoOngoingPage - 1) * this.taekwondoMatchPageSize;
    return list.slice(start, start + this.taekwondoMatchPageSize);
  }

  getTaekwondoMatchesToRenderOngoing(): any[] {
    return this.isTaekwondoSport() ? this.getPaginatedTaekwondoOngoingMatches() : (this.apiOngoingMatches || []);
  }

  onTaekwondoOngoingPageChange(event: { page: number }): void {
    this.taekwondoOngoingPage = event.page;
  }

  /** Taekwondo-only pagination: slice upcoming matches (4 per page). */
  getPaginatedTaekwondoUpcomingMatches(): any[] {
    const list = this.apiUpcomingMatches || [];
    const start = (this.taekwondoUpcomingPage - 1) * this.taekwondoMatchPageSize;
    return list.slice(start, start + this.taekwondoMatchPageSize);
  }

  getTaekwondoMatchesToRenderUpcoming(): any[] {
    return this.isTaekwondoSport() ? this.getPaginatedTaekwondoUpcomingMatches() : (this.apiUpcomingMatches || []);
  }

  onTaekwondoUpcomingPageChange(event: { page: number }): void {
    this.taekwondoUpcomingPage = event.page;
  }

  getPaginatedTaekwondoCompletedMatches(): any[] {
    const list = this.apiCompletedMatches || [];
    const start = (this.taekwondoCompletedPage - 1) * this.taekwondoMatchPageSize;
    return list.slice(start, start + this.taekwondoMatchPageSize);
  }

  getTaekwondoMatchesToRenderCompleted(): any[] {
    return this.isTaekwondoSport() ? this.getPaginatedTaekwondoCompletedMatches() : (this.apiCompletedMatches || []);
  }

  onTaekwondoCompletedPageChange(event: { page: number }): void {
    this.taekwondoCompletedPage = event.page;
  }

  private isTaekwondoWinnerResultApproved(match: any): boolean {
    const status = String(match?.resultStatus ?? match?.matchDetail?.resultStatus ?? '').trim().toLowerCase();
    return status === 'approved';
  }

  private getTaekwondoLeadId(match: any): string {
    return String(match?.lead ?? match?.matchDetail?.lead ?? '').trim();
  }

  private getTaekwondoPlayerAId(match: any): string {
    return String(match?.playerAId ?? match?.matchDetail?.playerId_a ?? match?.matchDetail?.playerAId ?? '').trim();
  }

  private getTaekwondoPlayerBId(match: any): string {
    return String(match?.playerBId ?? match?.matchDetail?.playerId_b ?? match?.matchDetail?.playerBId ?? '').trim();
  }

  getTaekwondoWinnerSide(match: any): 'A' | 'B' | null {
    if (!match) return null;
    if (!this.isTaekwondoWinnerResultApproved(match)) return null;
    const lead = this.getTaekwondoLeadId(match);
    if (!lead) return null;
    const aId = this.getTaekwondoPlayerAId(match);
    const bId = this.getTaekwondoPlayerBId(match);
    if (aId && lead === aId) return 'A';
    if (bId && lead === bId) return 'B';
    return null;
  }

  isTaekwondoWinnerSide(match: any, side: 'A' | 'B'): boolean {
    return this.getTaekwondoWinnerSide(match) === side;
  }

  getTaekwondoWinnersMatches(): any[] {
    const list = this.apiMatches || [];
    const winnersOnly = list.filter((m: any) => this.getTaekwondoWinnerSide(m) !== null);
    winnersOnly.sort((a: any, b: any) => {
      const ta = Number(a?.startDateTimeMilli || a?.startTime || 0) || 0;
      const tb = Number(b?.startDateTimeMilli || b?.startTime || 0) || 0;
      return ta - tb;
    });
    return winnersOnly;
  }

  getTaekwondoWinnerMatchTimeRange(match: any): string {
    if (!match) return '--';
    const loc = this.getMatchLocation(match) || '--';
    const startMs =
      Number(
        match?.startDateTimeMilli ||
        match?.startTime ||
        match?.matchDetail?.startDateTimeMilli ||
        match?.matchDetail?.startTime ||
        0,
      ) || 0;
    const endMs =
      Number(
        match?.endDateTimeMilli ||
        match?.endTime ||
        match?.matchDetail?.endDateTimeMilli ||
        match?.matchDetail?.endTime ||
        0,
      ) || 0;

    const start = startMs ? new Date(startMs) : null;
    const end = endMs ? new Date(endMs) : null;
    const lang = (this.api.currentLanguage || 'en') === 'ar' ? 'ar-SA' : 'en-US';

    const dateLabel = ((): string => {
      if (!start || isNaN(start.getTime())) return '--';
      const weekday = start.toLocaleDateString(lang, { weekday: 'short' });
      const month = start.toLocaleDateString(lang, { month: 'short' });
      const day = start.toLocaleDateString(lang, { day: 'numeric' });
      const year = start.toLocaleDateString(lang, { year: 'numeric' });
      return `${weekday}, ${month} ${day} ${year}`;
    })();

    const timeLabel = (d: Date | null): string => {
      if (!d || isNaN(d.getTime())) return '--';
      return d.toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' });
    };

    const startTime = timeLabel(start);
    const endTime = end && !isNaN(end.getTime()) ? timeLabel(end) : null;
    const range = endTime ? `${startTime} - ${endTime}` : startTime;

    // Desired format: "Riyadh | Sun, May 3 2026 | 6:30 PM - 6:36 PM"
    return `${loc} | ${dateLabel} | ${range}`;
  }

  getTaekwondoWinnerPlayersSorted(match: any): Array<{ rank: number; side: 'A' | 'B'; name: string; school: string; isWinner: boolean }> {
    const winnerSide = this.getTaekwondoWinnerSide(match);
    const a = {
      rank: 2,
      side: 'A' as const,
      name: this.getPlayerName(match, 'A') || '--',
      school: this.getPlayerSchool(match, 'A') || '',
      isWinner: winnerSide === 'A',
    };
    const b = {
      rank: 2,
      side: 'B' as const,
      name: this.getPlayerName(match, 'B') || '--',
      school: this.getPlayerSchool(match, 'B') || '',
      isWinner: winnerSide === 'B',
    };
    const ordered = winnerSide === 'B' ? [b, a] : [a, b];
    return ordered.map((p, idx) => ({ ...p, rank: idx + 1 }));
  }

  /**
   * Taekwondo winner card helpers.
   * Mirror logic from `individual-player/home`:
   * - If `lead` is not available, show `--` (grey crown).
   * - If `lead` equals A or B playerId, show winner name/school.
   * - If `resultStatus` is not Approved, show grey crown.
   */
  getWinnerName(match: any): string {
    if (!match) return '--';
    if (!this.isTaekwondoWinnerResultApproved(match)) return '--';
    const winnerId = this.getTaekwondoLeadId(match);
    if (!winnerId) return '--';

    const playerAId = this.getTaekwondoPlayerAId(match);
    const playerBId = this.getTaekwondoPlayerBId(match);
    const isArabic = (this.api.currentLanguage || 'en') === 'ar';

    if (playerAId && winnerId === playerAId) {
      return (
        (isArabic
          ? match.playerAarabicFullName || match.playerAfullName || '--'
          : match.playerAfullName || match.playerAarabicFullName || '--')
      );
    }

    if (playerBId && winnerId === playerBId) {
      return (
        (isArabic
          ? match.playerBarabicFullName || match.playerBfullName || '--'
          : match.playerBfullName || match.playerBarabicFullName || '--')
      );
    }

    // Fallback: if IDs don't match, keep card grey.
    return '--';
  }

  getWinnerSchool(match: any): string {
    if (!match) return '--';
    if (!this.isTaekwondoWinnerResultApproved(match)) return '--';
    const winnerId = this.getTaekwondoLeadId(match);
    if (!winnerId) return '--';

    const aId = this.getTaekwondoPlayerAId(match);
    const bId = this.getTaekwondoPlayerBId(match);
    if (aId && winnerId === aId) {
      return match.playerASchool || '--';
    }

    if (bId && winnerId === bId) {
      return match.playerBSchool || '--';
    }

    return '--';
  }

  getTotalTaekwondoMatches(): number {
    return (this.taekwondoRounds || []).reduce((acc, round) => {
      const count = Array.isArray(round?.matches) ? round.matches.length : 0;
      return acc + count;
    }, 0);
  }

  getTaekwondoParticipatedTeams(): number {
    const directCount =
      this.leagueData?.participatedTeamsCount ||
      this.leagueData?.partcipated_Teams ||
      this.leagueData?.teamsCount;
    if (typeof directCount === 'number' && directCount > 0) {
      return directCount;
    }

    const schools = new Set<string>();
    (this.taekwondoRoundMatches || []).forEach((match: any) => {
      if (match?.playerASchool) schools.add(match.playerASchool);
      if (match?.playerBSchool) schools.add(match.playerBSchool);
    });
    return schools.size;
  }

  goBack(): void {
    const qp: any = { leagueType: this.pageLeagueType };
    if (this.isAthleticSport() && this.pageSubLeagueType) {
      qp.subLeagueType = this.pageSubLeagueType;
      if (this.routeSportName) qp.sportName = this.routeSportName;
      if (String(this.routeSportName || '').toLowerCase() === 'running' && this.routeSportCategoryName) {
        qp.sportCategoryName = this.routeSportCategoryName;
      }
    }
    this.router.navigate(['/individual-player/generalLeague', this.leagueId], { queryParams: qp });
  }

  isTaekwondoSport(): boolean {
    return (this.sportType || '').toLowerCase() === 'taekwondo';
  }
}


