 import { AfterViewInit, Component, EventEmitter, Input, Output } from '@angular/core';  import { AuthService } from '../../../../_services/auth.service';
  import { StorageService } from 'src/app/_services/storage.service';
  import { ActivatedRoute, Router } from '@angular/router';
  declare var jQuery: any;
  
  @Component({
    selector: 'app-round-match-winner-team-info',
    templateUrl: './round-match-winner-team-info.component.html',
    styleUrls: ['./round-match-winner-team-info.component.css']
  })
  export class RoundMatchWinnerTeamInfoComponent {
     @Input() finalRoundId: any;
     @Input() sportType: any;
     leagueId: any;
     playType: any;
     newleagugeType: any;
     user: any;
     winTeam: any;
    selectedLang: any;
    exports: boolean = false;
    constructor(public api: AuthService,
      private router: Router,
      private storageService: StorageService,
      private activeRoute: ActivatedRoute,
    ) {
      const routeParams = this.activeRoute.snapshot.params;
      this.leagueId = routeParams ? routeParams['leagueId'] : '';
      this.playType = this.storageService.getItem('playType');
      this.newleagugeType = this.storageService.getItem('newleagugeType');
      this.user = this.storageService.getUser();
    }
    ngOnInit() {
      console.log(this.user.gender)
      this.getKnockoutWinners();
    }

    getKnockoutWinners(checkExport?:any) {
      this.api.loaderOn(true);
      let obj: any = {};
      if(checkExport == 'share'){
        this.exports = true;
        obj.exports = true;
      }
      obj.lang = this.api.currentLanguage;
      obj['leagueId'] = this.leagueId;
      obj['sportType'] = this.sportType;
      obj['roundId'] = this.finalRoundId;
      obj['gender'] = this.user.gender;
      if(this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'generalLeague'){
        obj['leagueType'] = 'GENERAL';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
       }else if(this.playType == 'finalKnockout'  && this.newleagugeType == 'generalLeague'){
         obj['leagueType'] = 'GENERAL';
         obj['subLeagueType'] = 'FINAL_KNOCKOUT';
       }
       else if(this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'regionalLeague'){
        obj['leagueType'] = 'REGIONAL';
        obj['subLeagueType'] = 'FINAL_KNOCKOUT';
       }
       else if(this.playType == 'KNOCKOUT' && this.newleagugeType == 'regionalLeague'){
        obj['leagueType'] = 'REGIONAL';
        obj['subLeagueType'] = 'KNOCKOUT';
       }
       else if(this.playType == 'FINAL_KNOCKOUT' && this.newleagugeType == 'eliteLeague'){
      obj['leagueType'] = 'ELITE';
      obj['subLeagueType'] = 'FINAL_KNOCKOUT';
     }
     this.api
      .getData(this.api.apiUrl.getKnockoutWinners, obj)
      .subscribe((res: any) => {
        if (this.exports == false) {
        if(res.data.length){
          this.winTeam = res.data[0]
        }
        console.log('res win', this.winTeam)
      }    else if (this.exports == true) {
        // window.location.href = res.data;
        setTimeout(()=>{
          window.open(res.data,'_blank');
        },1500)
        
      }
      this.exports == true ? (this.exports = false) : '';
    });
    
      
    }
  
  }
  
