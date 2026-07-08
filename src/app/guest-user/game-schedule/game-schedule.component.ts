import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';

@Component({
  selector: 'app-guest-game-schedule',
  templateUrl: './game-schedule.component.html',
  styleUrls: ['./game-schedule.component.css']
})
export class GuestGameScheduleComponent {
  sportType: string = 'football';
  leagueId: any;
  winners: string = '';
  allData: any;
  leagueData: any;
  authuserData: any;
  authuserData_id: any;
  schoolId: any;
  isActiveTabId: any = '';
  newleagugeType: any;
  leagueGender: any = '';
  playType: any;
  private athleticGroupsFromMatches: any[] = [];
  private athleticParticipantsById: Map<string, any> = new Map<string, any>();

  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute
  ) {
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.winners = routeParams ? routeParams['winners'] : '';
    this.leagueGender = this.storageService.getItem('leagueGender');
  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    this.storageService.removeItem('groupId');
    this.authuserData = this.storageService.getItem('auth-user');
    if (this.authuserData) {
      this.authuserData = JSON.parse(this.authuserData);
    }
    this.newleagugeType = this.storageService.getItem('newleagugeType');
    this.playType = this.storageService.getItem('playType');
    this.getGameschedule();
  }

  getGameschedule() {
    this.storageService.removeItem('groups');

    if (this.isGuestAthleticSport()) {
      this.loadAthleticGroupsFromLeagueDetail();
      return;
    }

    const obj: any = {};
    obj['leagueId'] = this.leagueId;
    obj.sportType = this.sportType;
    if (this.newleagugeType === 'generalLeague') {
      obj['leagueType'] = 'GENERAL';
    } else if (this.newleagugeType === 'eliteLeague') {
      obj['leagueType'] = 'ELITE';
    } else if (this.newleagugeType === 'regionalLeague') {
      obj['leagueType'] = 'REGIONAL';
    }

    // Athletic guest general flow must send qualifier sub league type.
    if (String(this.sportType || '').toLowerCase() === 'athletic' && obj['leagueType'] === 'GENERAL') {
      const stage = String(this.playType || '').toUpperCase();
      obj['subLeagueType'] =
        stage === 'FINAL_KNOCKOUT' || stage === 'FINALKNOCKOUT' || stage === 'KNOCKOUT'
          ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
          : 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
    }

    // Football guest: leagueGroupss should not send leagueType/subLeagueType.
    if (String(this.sportType || '').toLowerCase() === 'football') {
      delete obj['leagueType'];
      delete obj['subLeagueType'];
    }

    this.api.getData(this.api.apiUrl.leagueGroups, obj).subscribe((res: any) => {
      this.allData = res.data;
      console.log('all groups data', this.allData);
      this.storageService.setItem('groups', JSON.stringify(this.allData));
    });
  }

  private isGuestAthleticSport(): boolean {
    return String(this.sportType || '').toLowerCase() === 'athletic';
  }

  private loadAthleticGroupsFromLeagueDetail(): void {
    const detailObj = this.buildAthleticLeagueDetailRequestObj();
    this.api.getData(this.api.apiUrl.leagueDetail, detailObj).subscribe({
      next: (detailRes: any) => {
        const detail = Array.isArray(detailRes?.data) ? (detailRes.data[0] || null) : detailRes?.data;
        const participants = Array.isArray(detail?.participantsDetail) ? detail.participantsDetail : [];
        this.athleticParticipantsById.clear();
        participants.forEach((p: any) => {
          const id = String(p?.playerId || p?._id || p?.playerDetail?._id || '').trim();
          if (id) {
            this.athleticParticipantsById.set(id, p);
          }
        });
        this.loadAthleticGroupsFromMatchesApi();
      },
      error: () => {
        this.athleticParticipantsById.clear();
        this.loadAthleticGroupsFromMatchesApi();
      }
    });
  }

  private buildAthleticLeagueDetailRequestObj(): any {
    const obj: any = {
      leagueId: this.leagueId,
      sportType: this.sportType || 'athletic',
    };
    if (this.newleagugeType === 'generalLeague') {
      obj.leagueType = 'GENERAL';
    } else if (this.newleagugeType === 'eliteLeague') {
      obj.leagueType = 'ELITE';
    } else if (this.newleagugeType === 'regionalLeague') {
      obj.leagueType = 'REGIONAL';
    }
    if (obj.leagueType === 'GENERAL') {
      const stage = String(this.playType || '').toUpperCase();
      obj.subLeagueType =
        stage === 'FINAL_KNOCKOUT' || stage === 'FINALKNOCKOUT' || stage === 'KNOCKOUT'
          ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
          : 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
    }
    return obj;
  }

  private loadAthleticGroupsFromMatchesApi(): void {
    const requestObj = this.buildAthleticMatchesByLeagueIdRequestObj();
    this.api.getData(this.api.apiUrl.individualGetMatchesByLeagueId, requestObj).subscribe({
      next: (res: any) => {
        const buckets = Array.isArray(res?.data) ? res.data : [];
        const rows = buckets.reduce((acc: any[], bucket: any) => {
          if (Array.isArray(bucket?.data)) {
            acc.push(...bucket.data);
          }
          return acc;
        }, []);

        const groupMap = new Map<string, any>();
        rows.forEach((row: any) => {
          const match = row?.matchDetail || {};
          const groupId = String(match?.groupId || row?.groupId || match?._id || row?._id || '');
          if (!groupId) return;

          if (!groupMap.has(groupId)) {
            groupMap.set(groupId, {
              _id: groupId,
              teams: [],
              winnerTeamInfo: { winnerTeam: [] },
              _seenTeamIds: new Set<string>(),
            });
          }

          const group = groupMap.get(groupId);
          const players = Array.isArray(row?.players) ? row.players : [];
          if (players.length > 0) {
            players.forEach((player: any) => {
              const teamId = String(player?.playerId || player?.playerDetail?._id || player?._id || '');
              if (!teamId || group._seenTeamIds.has(teamId)) return;
              group._seenTeamIds.add(teamId);
              const participant = this.athleticParticipantsById.get(teamId);
              group.teams.push({
                teamInfo: {
                  _id: teamId,
                  name: player?.playerDetail?.fullName || player?.playerDetail?.arabicFullName || '--',
                  isMyTeam: false,
                },
                schoolInfo: participant?.schoolName || player?.schoolDetail || null,
                coachName: participant?.coachName || null,
              });
            });
            return;
          }

          // getMatchesByLeagueId may return flattened player rows without `players[]`.
          const rowPlayerId = String(row?.playerId || row?.playerDetail?._id || row?._id || '').trim();
          if (!rowPlayerId || group._seenTeamIds.has(rowPlayerId)) {
            return;
          }
          group._seenTeamIds.add(rowPlayerId);
          const participant = this.athleticParticipantsById.get(rowPlayerId);
          const rowPlayerName = this.api.currentLanguage === 'en'
            ? (row?.playerfullName || row?.playerarabicFullName)
            : (row?.playerarabicFullName || row?.playerfullName);
          const rowCoachName = this.api.currentLanguage === 'en'
            ? (row?.coachfullName || row?.coachfullNameArabic)
            : (row?.coachfullNameArabic || row?.coachfullName);

          group.teams.push({
            teamInfo: {
              _id: rowPlayerId,
              name: rowPlayerName || '--',
              isMyTeam: false,
            },
            schoolInfo: participant?.schoolName || row?.playerSchool || row?.schoolInfo || null,
            coachName: participant?.coachName || rowCoachName || null,
          });
        });

        this.athleticGroupsFromMatches = Array.from(groupMap.values()).map((group: any) => {
          const { _seenTeamIds, ...clean } = group;
          return clean;
        });
        this.allData = this.athleticGroupsFromMatches;
        this.storageService.setItem('groups', JSON.stringify(this.allData));
      },
      error: () => {
        this.athleticGroupsFromMatches = [];
        this.allData = [];
        this.storageService.setItem('groups', JSON.stringify([]));
      }
    });
  }

  private buildAthleticMatchesByLeagueIdRequestObj(): any {
    const obj: any = {
      leagueId: this.leagueId,
    };

    if (this.newleagugeType === 'generalLeague') {
      obj.leagueType = 'GENERAL';
    } else if (this.newleagugeType === 'eliteLeague') {
      obj.leagueType = 'ELITE';
    } else if (this.newleagugeType === 'regionalLeague') {
      obj.leagueType = 'REGIONAL';
    }

    // Athletic qualifiers use PRELIMINARY/FINAL_QUALIFIERS_GROUPING_STAGE
    // (instead of generic GROUPING_STAGE/FINAL_KNOCKOUT labels).
    if (obj.leagueType === 'GENERAL' || obj.leagueType === 'ELITE') {
      const stage = String(this.playType || '').toUpperCase();
      obj.subLeagueType =
        stage === 'FINAL_KNOCKOUT' || stage === 'FINALKNOCKOUT' || stage === 'KNOCKOUT'
          ? 'FINAL_QUALIFIERS_GROUPING_STAGE'
          : 'PRELIMINARY_QUALIFIERS_GROUPING_STAGE';
    }

    return obj;
  }

  getGroupDetail(i: number, group: any) {
    localStorage.setItem('currentindex', String(i));
    localStorage.setItem('groupId', group._id);
    if (this.winners == 'winners') {
      this.router.navigate(['/guestUser/groupDetail', this.leagueId, group._id, 'winners']);
    } else {
      this.router.navigate(['/guestUser/groupDetail', this.leagueId, group._id]);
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
    if (hasArabicChars) return 'rtl';
    const firstChar = trimmedName.charAt(0);
    const isLatinChar = /[A-Za-z0-9]/.test(firstChar);
    if (isLatinChar) return 'ltr';
    const hasArabicSchoolName = schoolInfo?.ar && schoolInfo?.ar.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
  }

  getTeamSchoolName(team: any): string {
    const school =
      team?.schoolName ||
      team?.schoolInfo ||
      team?.teamInfo?.schoolId ||
      team?.teamInfo?.userId?.schoolId;
    if (!school) return '--';
    if (typeof school === 'string') return school;
    return this.api.currentLanguage === 'en'
      ? (school?.en || school?.ar || '--')
      : (school?.ar || school?.en || '--');
  }

  getTeamCoachName(team: any): string {
    const coach =
      team?.coachName ||
      team?.coachInfo ||
      team?.teamInfo?.coachInfo ||
      team?.teamInfo?.coachId ||
      team?.teamInfo?.coach ||
      team?.teamInfo?.userId;
    if (!coach) return '--';
    if (typeof coach === 'string') return coach;
    return (
      coach?.fullName ||
      coach?.arabicFullName ||
      coach?.name ||
      coach?.en ||
      coach?.ar ||
      '--'
    );
  }
}
