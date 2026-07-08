import { Component, Input } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-guest-round-match-winner-team-info',
  templateUrl: './round-match-winner-team-info.component.html',
  styleUrls: ['./round-match-winner-team-info.component.css']
})
export class GuestRoundMatchWinnerTeamInfoComponent {
  @Input() finalRoundId: any;
  @Input() sportType: any;
  leagueId: any;
  playType: any;
  newleagugeType: any;
  user: any;
  winTeam: any;
  selectedLang: any;
  exports: boolean = false;

  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute
  ) {
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.playType = this.storageService.getItem('playType');
    this.newleagugeType = this.storageService.getItem('newleagugeType');
    this.user = this.storageService.getUser();
  }

  ngOnInit() {
    this.getKnockoutWinners();
  }

  private buildWinnerLeagueContext(): { leagueType?: 'GENERAL' | 'REGIONAL' | 'ELITE'; subLeagueType?: string } {
    const leagueKey = String(this.newleagugeType || '').toLowerCase();
    const stage = String(this.playType || '').toUpperCase();
    const sport = String(this.sportType || '').toLowerCase();

    let leagueType: 'GENERAL' | 'REGIONAL' | 'ELITE' | undefined;
    if (leagueKey === 'generalleague') leagueType = 'GENERAL';
    if (leagueKey === 'regionalleague') leagueType = 'REGIONAL';
    if (leagueKey === 'eliteleague') leagueType = 'ELITE';
    if (!leagueType) return {};

    // Athletic guest knockout winners should use final qualifiers grouping stage.
    if (sport === 'athletic' && (leagueType === 'GENERAL' || leagueType === 'ELITE')) {
      return { leagueType, subLeagueType: 'FINAL_QUALIFIERS_GROUPING_STAGE' };
    }

    // Guest taekwondo general flow resolves knockout with KNOCKOUT.
    if (sport === 'taekwondo' && leagueType === 'GENERAL') {
      return { leagueType, subLeagueType: 'KNOCKOUT' };
    }

    if (leagueType === 'REGIONAL') {
      return { leagueType, subLeagueType: 'KNOCKOUT' };
    }

    if (leagueType === 'ELITE') {
      return {
        leagueType,
        subLeagueType: stage === 'GENERAL' || stage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'KNOCKOUT'
      };
    }

    return {
      leagueType,
      subLeagueType: stage === 'GENERAL' || stage === 'GROUPING_STAGE' ? 'GROUPING_STAGE' : 'FINAL_KNOCKOUT'
    };
  }

  getKnockoutWinners(checkExport?: any) {
    this.api.loaderOn(true);
    const obj: any = {};
    this.playType = this.storageService.getItem('playType');
    this.newleagugeType = this.storageService.getItem('newleagugeType');
    if (checkExport == 'share') {
      this.exports = true;
      obj.exports = true;
    }
    obj.lang = this.api.currentLanguage;
    obj['leagueId'] = this.leagueId;
    obj['sportType'] = this.sportType;
    obj['roundId'] = this.finalRoundId;
    // obj['gender'] = this.user?.gender ?? '';
    const stageContext = this.buildWinnerLeagueContext();
    if (stageContext.leagueType) {
      obj['leagueType'] = stageContext.leagueType;
    }
    if (stageContext.subLeagueType) {
      obj['subLeagueType'] = stageContext.subLeagueType;
    }
    this.api.getData(this.api.apiUrl.getKnockoutWinners, obj).subscribe((res: any) => {
      if (this.exports == false) {
        if (res.data?.length) {
          this.winTeam = res.data[0];
        }
      } else if (this.exports == true) {
        setTimeout(() => {
          window.open(res.data, '_blank');
        }, 1500);
      }
      this.exports == true ? (this.exports = false) : '';
    });
  }
}
