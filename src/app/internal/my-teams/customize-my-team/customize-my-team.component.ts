import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-customize-my-team',
  templateUrl: './customize-my-team.component.html',
  styleUrls: ['./customize-my-team.component.css']
})
export class CustomizeMyTeamComponent implements OnInit {
  orignalLength = 0
  type = 'suggestedPlayer'
  sportType: string = 'football';
  teamId: any;
  myTeam: any = [];
  suggestedList: any;
  selectedSugestedPlayerId: any;
  playerMoveToMyteam: any;
  selectedMyTeamPlayerId: any;
  playerMoveToSuggestedList: any;
  leaguetype: string;
  leagueId: any;
  updatedPlayerCount: number = 0
  myTeamSelectedPlayerArray: any = []
  selectedSuggestedPlayerArray: any = []
  toggleSwapButton = true
  totalSuggestedPlayers: any;
  currentPage: any = 1;
  searchValue: any;
  teamSchoolDetail: any;
  playType: any;
  constructor(public api: AuthService,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,) {
    const routeParams = this.activeRoute.snapshot.params;
    this.teamId = routeParams ? routeParams['teamID'] : '';
    this.leagueId = routeParams ? routeParams['leagueId'] : '';

    this.activeRoute.queryParams.subscribe(params => {
      this.leaguetype = params['leaguetype'];

    });
    this.playType = this.storageService.getItem('playType');
  }
  ngOnInit(): void {
    this.getTeamDetail()
    this.getSuggestedplayersList()
  }

  getTeamDetail() {
    let obj: any = {};
    obj.id = this.teamId;
     obj.leagueStage=this.leaguetype == 'regional' ? 'REGIONAL' : 'ELITE';
     let subLeagueType: any = '';
    if ((this.playType == 'general') && (this.leaguetype == 'generalLeague')) {
        subLeagueType = 'GROUPING_STAGE';
      }

      if ((this.playType == 'FINAL_KNOCKOUT') && (this.leaguetype == 'generalLeague')) {
        subLeagueType = 'FINAL_KNOCKOUT';
      }

      if ((this.playType == 'finalKnockout') && (this.leaguetype == 'generalLeague')) {
        subLeagueType = 'FINAL_KNOCKOUT';
      }

      if (this.leaguetype == 'regionalLeague') {
        subLeagueType = 'FINAL_KNOCKOUT';
      }

      if ((this.playType == 'general') && (this.leaguetype == 'eliteLeague')) {
        subLeagueType = 'GROUPING_STAGE';
      }
      if ((this.playType == 'FINAL_KNOCKOUT') && (this.leaguetype == 'eliteLeague')) {
        subLeagueType = 'FINAL_KNOCKOUT';
      }
    // obj.leagueStage = 'GENERAL'
    this.api.getData(this.api.apiUrl.teamDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.teamSchoolDetail = res.data.schoolDetail
        this.myTeam = res.data?.players;
        this.orignalLength = this.myTeam.length
        this.updatedPlayerCount = Math.floor(this.orignalLength / 2)

      }
    });
  }

  selectedSuggestedPlayer(id) {
    this.selectedSugestedPlayerId = id
  }


  selectedMyTeamPlayer(id) {
    this.selectedMyTeamPlayerId = id
  }

  fromSuggestedToMyteam() {


    const index = this.suggestedList.findIndex(item => item._id === this.selectedSugestedPlayerId);
    if (index !== -1) {
      this.playerMoveToMyteam = this.suggestedList.splice(index, 1)[0];
      this.myTeam = [...this.myTeam, this.playerMoveToMyteam]
      this.toggleSwapButton = !this.toggleSwapButton
      this.selectedSuggestedPlayerArray.push(this.selectedSugestedPlayerId)
      if (this.myTeamSelectedPlayerArray.length == this.selectedSuggestedPlayerArray.length) {
        this.updatedPlayerCount = --this.updatedPlayerCount

      }

    }
  }

  fromMyTeamToSuggested() {

    const index = this.myTeam.findIndex(item => item._id === this.selectedMyTeamPlayerId);
    if (index !== -1) {
      this.playerMoveToSuggestedList = this.myTeam.splice(index, 1)[0];
      this.suggestedList = [...this.suggestedList, this.playerMoveToSuggestedList]
      this.toggleSwapButton = !this.toggleSwapButton
      this.myTeamSelectedPlayerArray.push(this.selectedMyTeamPlayerId)
      if (this.myTeamSelectedPlayerArray.length == this.selectedSuggestedPlayerArray.length) {
        this.updatedPlayerCount = --this.updatedPlayerCount


      }
    }
  }

  showHideTopRankPlayerInfo(data, index) {
    this.suggestedList = this.suggestedList.map((obj, i) => {
      if (index != i) {
        obj.showMatchDetails = false;
      }

      return obj
    })
    this.suggestedList[index].showMatchDetails = this.suggestedList[index].showMatchDetails ? false : true;
    this.suggestedList = [...this.suggestedList]
  }
  getSuggestedplayersList() {
    let obj: any = {}
    obj.leagueStage = this.leaguetype == 'regional' ? 'REGIONAL' : 'ELITE'
    obj.pageNo = this.currentPage
    obj.leagueId = this.leagueId
    if (this.searchValue) {
      obj.search = this.searchValue
    }
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getSuggestedPlayer, obj).subscribe((resp) => {
      this.totalSuggestedPlayers = resp.data.total
      this.suggestedList = resp.data.players?.map((obj:any) => {
        obj.showMatchDetails = false
        return obj
      })


    })
  }
  confirmMyTeam() {
    let obj: any = {}
    obj.teamId = this.teamId
    obj.leagueStage = this.leaguetype == 'regional' ? 'REGIONAL' : 'ELITE'
    if(this.leaguetype == 'regional'){
      obj.subLeagueType = 'FINAL_KNOCKOUT';
    }
    if(obj.leagueStage == 'ELITE' && (this.playType == 'general')) {
      obj.subLeagueType = 'GROUPING_STAGE';
    }
    if(obj.leagueStage == 'ELITE' && (this.playType == 'FINAL_KNOCKOUT')) {
      obj.subLeagueType = 'FINAL_KNOCKOUT';
    }
    obj.addedPlayerId = this.selectedSuggestedPlayerArray
    obj.removedPlayerId = this.myTeamSelectedPlayerArray

    this.api.loaderOn(true);
    this.api.putData(this.api.apiUrl.putCustomizedTeam, obj).subscribe((resp) => {
      this.api.toastr.success(this.api.currentLanguage == 'en' ? resp.message.en : resp.message.ar);  
     })
  }

  pageChanged(event: any): void {
    this.currentPage = event.page;
    this.getSuggestedplayersList();
  }
  searchSuggestedPlayer(event) {

    this.searchValue = event.target.value
    this.getSuggestedplayersList()


  }
}
