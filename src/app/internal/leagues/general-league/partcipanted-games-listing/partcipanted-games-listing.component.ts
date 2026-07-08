import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
import { TableCommonModel } from 'src/app/shared/models/table.common.model';

@Component({
  selector: 'app-partcipanted-games-listing',
  templateUrl: './partcipanted-games-listing.component.html',
  styleUrls: ['./partcipanted-games-listing.component.css']
})
export class PartcipantedGamesListingComponent {
  myModel;
  total: any;
  leagueId: any;
  sportType: string = 'football';
  constructor( public api: AuthService,private activeRoute: ActivatedRoute, private storageService: StorageService,private router: Router,){
    this.myModel = new TableCommonModel();
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['id'] : '';
    console.log('hjj',routeParams);
  }
  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    this.getparticipantedgamesList();
  }

  getparticipantedgamesList(){
    this.api.loaderOn(true);
    let obj={};
    obj['leagueId'] = this.leagueId;
    obj['sportType'] =this.sportType;
    obj['pageNo'] = this.myModel.currentPage;
    obj['lang'] = 'en';
    
    this.api.getData(this.api.apiUrl.getFinancialsParticipatedGamesDetails, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.loaderOn(false);
        this.myModel.allData = res.data[0].data;
        this.myModel.totalItems = res.data[0].count[0].count;       
      }
    });
  }

  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    this.getparticipantedgamesList();
  }

  gotoLeague(data){
    this.router.navigate(['/generalLeague',data.leagueId]);
  }
}
