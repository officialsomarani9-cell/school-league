import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';

@Component({
  selector: 'app-info-box',
  templateUrl: './info-box.component.html',
  styleUrls: ['./info-box.component.css'],
})
export class IndividualPlayerInfoBoxComponent implements OnInit {
  @Output() updateIndex = new EventEmitter<any>();
  @Input() allGroups: any[] = [];
  @Input() routeParams: any = null;

  allData: any[] = [];
  isActiveTabId: string | null = null;
  sportType: string = 'football';
  leagueId = '';
  winners = '';
  leagueData: any;
  allinfo: any;
  play_type: string | null;
  LeagueType: string | null;
  getwinner: string | null;
  pageLeagueType: 'GENERAL' | 'ELITE' = 'GENERAL';
  pageSubLeagueType: string | null = null;

  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,
  ) {
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.winners = routeParams ? routeParams['winners'] : '';
    this.getwinner = localStorage.getItem('winners');
  }

  ngOnInit(): void {
    this.play_type = localStorage.getItem('playType');
    const qp = this.activeRoute.snapshot.queryParams || {};
    const lt = String(qp['leagueType'] || this.storageService.getItem('individual_leagueType') || '').toUpperCase();
    const st = String(qp['subLeagueType'] || this.storageService.getItem('individual_subLeagueType') || '').toUpperCase();
    this.pageLeagueType = lt === 'ELITE' ? 'ELITE' : 'GENERAL';
    this.pageSubLeagueType = st ? st : null;
    const raw = this.storageService.getItem('groups');
    let parsed: any[] = [];
    try {
      parsed = raw ? JSON.parse(raw) : [];
    } catch {
      parsed = [];
    }
    this.allData = this.allGroups?.length > 0 ? this.allGroups : Array.isArray(parsed) ? parsed : [];
    this.sportType = this.storageService.getItem('type') || 'football';
    if (this.routeParams != 'home') {
      this.isActiveTabId = this.storageService.getItem('groupId');
      this.leagueDetail();
      if (this.isActiveTabId) {
        this.getGroupDetailByStoredId(this.isActiveTabId);
      }
    } else {
      if (this.allData && this.allData.length > 0) {
        const firstId = this.resolveApiGroupId(this.allData[0]);
        this.isActiveTabId = firstId;
        if (firstId) {
          this.storageService.setItem('groupId', firstId);
          this.storageService.setItem('currentindex', '0');
        }
      }
    }
  }

  private isAthleticOrTaekwondo(): boolean {
    const s = String(this.sportType || '').toLowerCase();
    return s === 'athletic' || s === 'taekwondo';
  }

  private getSelectedGroup(): any | null {
    if (!this.isActiveTabId) return null;
    const id = String(this.isActiveTabId);
    return this.allData.find((g: any) => this.resolveApiGroupId(g) === id) || null;
  }

  getParticipatedPlayersCount(): number {
    if (this.isAthleticOrTaekwondo()) {
      const g = this.getSelectedGroup();
      if (g?.teams && Array.isArray(g.teams)) return g.teams.length;
      if (!this.isActiveTabId) return this.allData.reduce((sum: number, gr: any) => sum + (Array.isArray(gr?.teams) ? gr.teams.length : 0), 0);
    }
    const v = this.allinfo?.partcipated_Players ?? this.leagueData?.noOfPlayers ?? 0;
    return Number(v) || 0;
  }

  getCreatedGroupsCount(): number {
    if (this.isAthleticOrTaekwondo()) {
      return this.isActiveTabId ? 1 : (Array.isArray(this.allData) ? this.allData.length : 0);
    }
    const v = this.allinfo?.match_count ?? this.leagueData?.participatedGroups ?? 0;
    return Number(v) || 0;
  }

  /** Match athletic / grouping IDs used for schedule APIs (see individual game-schedule.getGroupDetail). */
  resolveApiGroupId(group: any): string {
    const rawGroupId = group?.groupId || group?.groupNumber || group?._id;
    const normalizedGroupId =
      rawGroupId != null && String(rawGroupId).startsWith('athletic_group_')
        ? String(rawGroupId).replace(/^athletic_group_/, '')
        : rawGroupId;
    const id =
      normalizedGroupId ||
      group?.teams?.[0]?.playerInfo?.groupId ||
      group?.teams?.[0]?.playerInfo?._id ||
      group?.teams?.[0]?.playerInfo?.playerDataId ||
      group?._id;
    return id != null && id !== '' ? String(id) : '';
  }

  leagueDetail(): void {
    if (!this.leagueId) return;
    const obj: any = {
      id: this.leagueId,
      lang: this.api.currentLanguage || 'en',
      pageNo: 1,
      sportType: this.sportType,
    };
    this.api.getData(this.api.apiUrl.individualGetLeagueDetail, obj).subscribe((res: any) => {
      if (res.status === 200 && res.data) {
        this.leagueData = Array.isArray(res.data) ? res.data[0] : res.data;
      }
    });
  }

  /** Initial fetch when groupId already in storage (refresh / deep link). */
  getGroupDetailByStoredId(storedGroupId: string): void {
    const idx = this.allData.findIndex((g: any) => this.resolveApiGroupId(g) === storedGroupId);
    const indexOfGroup =
      idx >= 0 ? idx : Number.parseInt(this.storageService.getItem('currentindex') || '0', 10) || 0;
    this.fetchGroupMetaAndEmit(storedGroupId, indexOfGroup);
  }

  getGroupDetail(group: any, i: number): void {
    const apiGroupId = this.resolveApiGroupId(group);
    if (!apiGroupId) {
      this.leagueDetail();
      return;
    }
    this.isActiveTabId = apiGroupId;
    this.storageService.setItem('groupId', apiGroupId);
    this.storageService.setItem('currentindex', String(i));
    this.fetchGroupMetaAndEmit(apiGroupId, i);
  }

  private fetchGroupMetaAndEmit(apiGroupId: string, indexOfGroup: number): void {
    this.api.getData(this.api.apiUrl.group + '/' + apiGroupId, {}).subscribe((res: any) => {
      if (res.status === 200) {
        this.allinfo = res.data;
        this.updateIndex.emit({ idx: indexOfGroup, groupId: apiGroupId });
        if (this.winners === 'winners') {
          localStorage.setItem('winners', this.winners);
          this.router.navigate(['/individual-player/groupDetail', this.leagueId, apiGroupId, 'winners']);
        } else {
          this.router.navigate(['/individual-player/groupDetail', this.leagueId, apiGroupId]);
        }
      }
    });
  }

  isGroupTabActive(group: any): boolean {
    const id = this.resolveApiGroupId(group);
    return !!id && id === this.isActiveTabId;
  }

  gameScheduleAllLink(): any[] {
    if (this.getwinner) {
      return ['/individual-player/gameSchedule', this.leagueId, this.getwinner];
    }
    return ['/individual-player/gameSchedule', this.leagueId];
  }

  /**
   * Individual flows often store `GROUPING_STAGE` / `groupingStage` instead of `general`.
   * Internal info-box only checks `general`; this matches school "All" + grouping tabs UX.
   */
  showAllTab(): boolean {
    if (this.routeParams === 'home') return false;
    if ((this.sportType || '').toLowerCase() === 'athletic' && this.allData.length > 0) {
      return true;
    }
    const p = this.play_type;
    return p === 'general' || p === 'GROUPING_STAGE' || p === 'groupingStage';
  }
}
