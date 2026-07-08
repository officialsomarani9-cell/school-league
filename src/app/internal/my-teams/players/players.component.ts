import { Component, OnInit, ViewChild, TemplateRef, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
import { TableCommonModel } from '../../../shared/models/table.common.model';
import { getYrsOld } from '../../../app.helpers';

declare const jQuery: any;

@Component({
  selector: 'app-players',
  templateUrl: './players.component.html',
  styleUrls: ['./players.component.css'],
})
export class PlayersComponent implements OnInit {
  sportType: string = 'football';
  @ViewChild('teams', { static: true }) teams: TemplateRef<any>;
  role = 'add';
  myModel;
  data: any;
  teamName: any = '';
  user: any;
  playerId: any = null;
  playerTeamId: any;
  teamId: any = '';
  totalTeams: any;
  dataForDelete: any;
  itemToDelete: any;
  teamAndPlayerTemplet: any;
  text: any;
  label: any;
  public allTeamPlayerLimits: any;
  isFinalApprovedForLeague: any;
  playerLimit: any;
  eligibleInLeague: any;
  disableUserROle: any = false
  isRegEnabled: any;

  constructor(
    public api: AuthService,
    private router: Router,
    private activeRoute: ActivatedRoute,
    private storageService: StorageService
  ) {
    this.myModel = new TableCommonModel();
    const routeParams = this.activeRoute.snapshot.params;
    //this.teamName = routeParams ? routeParams['teamName'] : this.storageService.getItem('teamName');
    this.teamName = this.storageService.getItem('teamName') ? this.storageService.getItem('teamName') : '';
    this.teamId = routeParams ? routeParams['teamId'] : '';
    this.totalTeams = routeParams ? routeParams['totalTeams'] : '';
    const isFinalApprovedParam = routeParams ? routeParams['isFinalApprovedForLeague'] : '';
    const eligibleInLeague = routeParams ? routeParams['eligibleInLeague'] : '';
    this.eligibleInLeague = JSON.parse(eligibleInLeague);
    this.isFinalApprovedForLeague = isFinalApprovedParam === true || isFinalApprovedParam === 'true';
    this.user = this.storageService.getUser();
    if (this.user?.role !== 'team_manager') {
      this.api.navigate('/profile');
    }
  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
   // this.isRegEnabled = this.storageService.getItem('isRegEnabled');
   this.checkIsRegEnabled();
    this.getAllTeamPlayerLimits(); // Load limits first, then get team player list
  }

  checkIsRegEnabled() {
      const obj: any = {};
    this.api
      .getData(this.api.apiUrl.disableUserRole, obj)
      .subscribe((resp: any) => {
        const bothGender = resp.data.roles.filter((res: any) => {
         let authType = JSON.parse(this.storageService.getItem("auth-user"));
          return res.role == authType.role;
        });
          this.isRegEnabled =
          bothGender[0].isRegEnabled;
        //  this.storageService.setItem('isRegEnabled',this.isRegEnabled);
      });
  }

  getAllTeamPlayerLimits() {
    let obj: any = {};
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getAllTeamPlayerLimits, obj).subscribe(
      (res: any) => {
        if (res.status === 200) {
          this.allTeamPlayerLimits = res.data.limits;
          console.log('allTeamPlayerLimits', this.allTeamPlayerLimits)
          this.getTeamPlayerList(); // Now safely call this
        }
      },
      (error) => {
        console.error("Error loading team player limits", error);
      }
    );
  }

  getTeamPlayerList() {
    let obj: any = {
      teamId: this.teamId,
      pageNo: this.myModel.currentPage,
    };
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.teamsPlayers, obj).subscribe((res: any) => {
      if (res.status === 200) {
        let self = this;
        res.data.data.forEach((team: any) => {
          let checkEnable = self.checkEnabledPermissions(
            team.teamInfo[0].schoolLevel,
            team.teamInfo[0].teamSportType,
            team.teamInfo[0].gender
          );
          team.isPlayerCanEdit = false;
          team.isPlayerCanDelete = false;
          if (checkEnable) {
            team.isPlayerCanEdit = checkEnable.isPlayerCanEdit;
            team.isPlayerCanDelete = checkEnable.isPlayerCanDelete;
          }
        });
        this.myModel.allData = res.data.data;
        console.log('modeldata>>>', this.myModel.allData)
        this.myModel.totalItems = res.data.total;
      }
    });
  }

  checkEnabledPermissions(eduLevelId: any, sportType: any, gender: any) {
    if (!this.allTeamPlayerLimits) return null;
    this.playerLimit = this.allTeamPlayerLimits.find(
      (limit) =>
        limit?.educationLevel?._id === eduLevelId &&
        limit?.sportType === sportType &&
        limit?.gender === gender
    );
    console.log('playerLimit>>>', this.playerLimit)
    return this.allTeamPlayerLimits.find(
      (limit) =>
        limit?.educationLevel?._id === eduLevelId &&
        limit?.sportType === sportType &&
        limit?.gender === gender
    );
  }

  getYrsOldValue(dob: any) {
    return getYrsOld(dob);
  }

  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    this.getTeamPlayerList();
  }

  getResponse(res: any) {
    if (res.case === 'teamPlayerAdded') {
      this.getTeamPlayerList();
    }
  }

  openModelSide(template?: any, role?: any, id?: any, playerId?: any) {
    this.teamAndPlayerTemplet = template;
    this.teamId = '';
    this.playerId = '';
    this.role = role ? role : 'add';

    if (id && role === 'editTeam') {
      this.role = 'edit';
      this.teamId = id;
    }

    if (id && playerId && role === 'editPlayer') {
      this.role = 'editPlayer';
      this.playerId = playerId;
      this.teamId = id;
    }

    if (role === 'addNewPlayer') {
      this.teamId = id;
      this.playerId = null;
    }

    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class create_new_team').addClass('open-contractZoom');
    if (this.role === 'editPlayer' || this.role === 'addNewPlayer') {
      jQuery('.modalblock').addClass('playerReg');
    }
  }

  refreshPlayerListing(event: any) {
    if (event.action === 'addNewPlayer') {
      this.openModelSide(this.teams, 'addNewPlayer', this.teamId, null);
    } else {
      this.getTeamPlayerList();
    }
  }

  confirmToDelete(data: any, type: any, template: any) {
    this.dataForDelete = data;
    this.itemToDelete = type;
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  confirmYes() {
    if (this.itemToDelete === 'player') {
      this.deletePlayer(this.dataForDelete);
    }
  }

  deletePlayer(player) {
    this.api.loaderOn(true);
    this.api.deleteData(this.api.apiUrl.deleteTeamPlayer + `/${player._id}`).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage === 'en' ? res.message.en : res.message.ar);
        this.getTeamPlayerList();
        this.api.hideModal();
      }
    });
  }

  getExperienceDescriptionTitle(): string {
    return this.api.currentLanguage === 'en' ? 'Player Experience Description' : 'وصف خبرة اللاعب';
  }

  getReplaceReason(): string {
    return this.api.currentLanguage === 'en' ? 'Replace reason' : 'استبدال السبب';
  }

  openModal(data?: any, label?: any, template?: any) {
    this.text = data;
    this.label = label;
    this.api.showModal(template, 'dialog-centered');
  }

  ngOnDestroy() {
    this.storageService.removeItem('teamName');
  }
}
