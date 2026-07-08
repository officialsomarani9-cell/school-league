import { Component, OnInit, ViewChild, EventEmitter, Output } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { IDropdownSettings } from 'ng-multiselect-dropdown';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { TranslateService } from '@ngx-translate/core';
import { NgbDate, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { DateType, DateFormatterService } from 'ngx-hijri-gregorian-datepicker';
import { TableCommonModel } from '../../../shared/models/table.common.model';
import { getYrsOld } from '../../../app.helpers';

declare const jQuery: any;

@Component({
  selector: 'app-participants-teams-popup',
  templateUrl: './participants-teams-popup.component.html',
  styleUrls: ['./participants-teams-popup.component.css']
})
export class ParticipantsTeamsPopupComponent {
  lang: any;
  form: FormGroup;
  myModel;
  myTeam: any;
  text: any = '';
  groupsManaged: boolean = false;
  playerIdToRemove: any = '';
  thumbnailUrl: any = '';
  originalUrl: any = '';
  thumbnailBgUrl: any = '';
  originalBgUrl: any = '';
  removeTeamConfirmationPopup: boolean = false;
  removePlayerConfirmationPopup: boolean = false;
  imgError: boolean = false;
  imgBgError: boolean = false;
  editTeam: boolean = true;
  editPlayers: boolean = false;
  playerInfo: boolean = false;
  disablePrevBtn: boolean = false;
  disableNextBtn: boolean = false;
  medicalDisc: boolean = false;
  teamId: any;
  leagueId: any;
  leagueDetail: any;
  playerDetail: any;
  imgType: any;
  @Output() finalSubmit: EventEmitter<any> = new EventEmitter();
  constructor(
    public api: AuthService,
    private fb: FormBuilder,
    private activeRoute: ActivatedRoute,
    private storageService: StorageService,
    private dateFormatterService: DateFormatterService,
    public translate: TranslateService
    ) {
      this.lang = this.api.currentLanguage;
      this.form = this.fb.group({
        logo: ['', Validators.required],
        background: ['', ],
        name: ['', Validators.required],
        noOfPlayers: ['', Validators.required]
      }); 

      this.myModel = new TableCommonModel();
      let playerDetail = this.storageService.getItem('viewPlayerInfo');
      if(playerDetail) {
        this.playerDetail = JSON.parse(playerDetail);
        this.teamId = this.playerDetail.teamId;
        this.playerDetail.leagueId ? this.leagueId = this.playerDetail.leagueId : '';
        if(this.playerDetail.viewPlayerInfo == true) {
          this.myModel.currentPage = this.playerDetail.pageNo;
          this.getTeamPlayers(this.teamId, 1);
          jQuery('.custom-participants-popup').addClass('viewPlayerInfo');
          this.playerInfo = true;
        }
        else {
          // get Team Info
          this.getTeam();
        }
       /* let selectPlayersTab = this.playerDetail.selectPlayersTab == true ? true : false;
        if(selectPlayersTab == true) {
          this.onTabClick('players');
        }*/
      }
  }

  ngOnInit() {
    let leagueDetail = this.storageService.getItem('leagueDetail');
    this.leagueDetail = JSON.parse(leagueDetail);
    this.leagueDetail._id ? this.getLeague(this.leagueDetail._id) : '';
  }

  getLeague(id: any) {
    let obj: any = {};
    obj.leagueId = id;
    obj.pageNo = 1;
    this.api.getData(this.api.apiUrl.league, obj).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.groupsManaged = res.data.leagues.length > 0 && res.data.leagues[0].groupsManaged == true ? true : false;
      }
    },
    (error) => {
    });
  }

  getResponse(res: any) {
    if(res.case == 'editTeamPlayerAdded') {
      this.onTabClick('players');
    }
    if(res.case == 'editPlayerFormClosed') {
      jQuery('.custom-participants-popup').addClass('viewPlayerInfo');
    }
    if(res.case == 'editTeamPlayerUpdated') {
      jQuery('.custom-participants-popup').addClass('viewPlayerInfo');
      this.playerInfo = true; 
      this.getTeamPlayers(this.teamId, 1);
    }
  }

  onTabClick(type: any) {
    if(type == 'team') {
      this.editPlayers = false;
      this.editTeam = true;
    }
    if(type == 'players') {
      this.editTeam = false;
      this.editPlayers = true;
      this.myModel.currentPage = 1;
      this.getTeamPlayers(this.teamId, 10);
    }
  }

  viewPlayerInfo(index: any, playerId: any) {
    this.playerInfo = true;
    this.myModel.currentPage = index; 
    jQuery('.custom-participants-popup').addClass('viewPlayerInfo');
    this.getTeamPlayers(this.teamId, 1);
  }

  closePlayerInfo() {
    this.api.hideModal();
    this.timeOutAction();
    this.playerInfo = false;
    jQuery('.custom-participants-popup').remove();
    let obj: any = {};
    obj.case = 'getTeamPlayersList';
    obj.teamId = this.teamId;
    this.finalSubmit.emit(obj);
  }

  backBtnClick() {
    this.timeOutAction();
    this.playerInfo = false;
    if(this.editPlayers == true) {
      this.myModel.currentPage = 1;
      this.getTeamPlayers(this.teamId, 10);
    }
  }

  timeOutAction() {
    //setTimeout(()=>{
      jQuery('.custom-participants-popup').removeClass('viewPlayerInfo');
    //}, 2000);
  }

  getTeam() {
    let obj: any = {};
    obj.teamId = this.teamId;
    //obj.pageNo = 1;
    this.api.getData(this.api.apiUrl.teams, obj).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.myTeam = res.data.data;
        this.form.controls['name'].patchValue(this.myTeam.name);
        this.form.controls['noOfPlayers'].patchValue(this.myTeam.noOfPlayers);
        this.thumbnailUrl = this.myTeam.logo.thumbnail ? this.myTeam.logo.thumbnail : '';
        this.originalUrl = this.myTeam.logo.original ?this.myTeam.logo.original : '';
        this.form.controls['logo'].patchValue(this.thumbnailUrl);
        this.thumbnailBgUrl = this.myTeam.background.thumbnail ? this.myTeam.background.thumbnail : '';
        this.originalBgUrl = this.myTeam.background.original ?this.myTeam.background.original : '';
        this.form.controls['background'].patchValue(this.thumbnailBgUrl);
      }
    },
    (error) => {
    });
  }

  editMyTeam() {
    if (this.api.isFormValid(this.form)) {
      let obj: any = {};
      obj.name = this.form.controls['name'].value;
      obj.noOfPlayers = this.form.controls['noOfPlayers'].value;
      if(this.originalUrl != '')
      {
        obj.logo = {'original': this.originalUrl, 'thumbnail': this.thumbnailUrl} 
      }
      if(this.originalBgUrl != '')
      {
        obj.background = {'original': this.originalBgUrl, 'thumbnail': this.thumbnailBgUrl} 
      }

      this.api.putData(this.api.apiUrl.leagueTeam+'/'+this.teamId, obj).subscribe((res: any) => {
        if(res.status === 200)
        {         
          //this.api.hideModal();
          jQuery('.fade').remove();
          let obj1: any = {};
          obj1.case = 'teamUpdated';
          obj1.teamData = res.data.data;
          this.finalSubmit.emit(obj1);
          this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
        }
      },
      (error) => {
      });
    }

  }

  cancelEditTeam() {
    jQuery('.fade').remove();
  }

  imgAction(template: any, type: any) {
    this.imgType = type;
    this.api.showModal(template, '');
    jQuery('.fade').addClass('custom-imgPopup-class');
  }

  removeImage() {
    if(this.imgType == 'logo')
    {
      this.form.controls['logo'].patchValue('');
      this.thumbnailUrl = '';
      this.originalUrl = '';
    }
    if(this.imgType == 'bg')
    {
      this.form.controls['background'].patchValue('');
      this.thumbnailBgUrl = '';
      this.originalBgUrl = '';
    }
    this.hideImgModal();
  }

  hideImgModal() {
    this.api.hideModal();
    //jQuery('.custom-imgPopup-class').remove();
    jQuery('.fade').removeClass('custom-imgPopup-class');
  }

  uploadImg(file: any) {
    if(this.imgType == 'logo')
    {
      this.thumbnailUrl = '';
      this.imgError = false;
    }    
    if(this.imgType == 'bg')
    {
      this.thumbnailBgUrl = '';
      this.imgBgError = false;
    }
    const files = file.target.files;
    if (files.length === 0)
        return;

    const mimeType = files[0].type;
    if (mimeType.match(/image\/*/) == null) {
      if(this.imgType == 'logo')
      {
        this.imgError = true;
      }    
      if(this.imgType == 'bg')
      {
        this.imgBgError = true;
      }
      return;
    }
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe((res: any) => {
      if(res.status == 200)
      {
        if(this.imgType == 'logo')
        {
          this.form.controls['logo'].patchValue(res.data.thumbnailUrl);
          this.thumbnailUrl = res.data.thumbnailUrl;
          this.originalUrl = res.data.originalUrl;
        }
        if(this.imgType == 'bg')
        {
          this.form.controls['background'].patchValue(res.data.thumbnailUrl);
          this.thumbnailBgUrl = res.data.thumbnailUrl;
          this.originalBgUrl = res.data.originalUrl;
        }
        this.hideImgModal();
      }
    },
    (error) => {
      //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
    });
  }

  getTeamPlayers(teamId: any, limit: any) {
    let obj: any = {};
    obj.teamId = teamId;
    this.teamId = teamId;
    this.leagueId ? obj.leagueId = this.leagueId : '';
    obj.pageNo = this.myModel.currentPage;
    obj.limit = limit;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.teamPlayers, obj).subscribe((res: any) => {
      if(res.status === 200)
      {
       this.myModel.totalItems = res.data.total;
       this.myModel.allData = res.data.players;
       // Update prev/next disabled state based on available pages
       const itemsPerPage = Math.max(1, Number(limit) || 1);
       const totalPages = Math.max(1, Math.ceil(this.myModel.totalItems / itemsPerPage));
       this.disablePrevBtn = this.myModel.currentPage <= 1;
       this.disableNextBtn = this.myModel.currentPage >= totalPages;
       this.playerDetail.players[this.myModel.currentPage-1].teamColor ? this.playerDetail.teamColor = this.playerDetail.players[this.myModel.currentPage-1].teamColor : '';
       this.playerDetail.players[this.myModel.currentPage-1].jerseyNumber ? this.playerDetail.jerseyNumber = this.playerDetail.players[this.myModel.currentPage-1].jerseyNumber : '';
       this.playerDetail.players[this.myModel.currentPage-1].jerseyNumber ? this.playerDetail.isPresent = this.playerDetail.players[this.myModel.currentPage-1].isPresent : '';
      }
    },
    (error) => {
    });
  }

  pageChangedCustom(event: any): void {
    if(event == 'next' && (this.myModel.currentPage < this.myModel.totalItems))
    {
      this.myModel.currentPage = this.myModel.currentPage + 1;
    }
    else if(event == 'prev' && (this.myModel.currentPage > 0))
    {
      this.myModel.currentPage = this.myModel.currentPage - 1;
    }
    if(this.myModel.currentPage) {
      if(this.myModel.currentPage == this.myModel.totalItems) {
        this.disablePrevBtn = false;
        this.disableNextBtn = true;
      }
      if(this.myModel.currentPage == 1) {
        this.disablePrevBtn = true;
        this.disableNextBtn = false;
      }
      
      this.getTeamPlayers(this.teamId, 1);
    }
  }

  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    this.getTeamPlayers(this.teamId, 10);
  }

  getYrsOldValue(dob: any) {
    return getYrsOld(dob);
  }

  viewInfo(info: any) {
    this.medicalDisc = true;
    this.text = info;
    //this.api.showModal(template, '');
  }

  hideMedicalDesc() {
    this.medicalDisc = false;
    this.text = '';
  }

  openTeamsDialog(template: any) {
   // this.storageService.setItem('leagueDetail', JSON.stringify(this.leagueData));
    /*this.checkAddPlayer = false;
    this.createNewTeam = false;*/
    //this.api.hideModal();
    setTimeout(()=>{
    this.api.showModal(template, '');
      jQuery('.fade').addClass('custom-team-class');
    }, 500);
  }

  hideModal() {
    this.storageService.removeItem('leagueDetail');
    /*this.checkAddPlayer = false;
    this.createNewTeam = false;*/
    this.api.hideModal();
    jQuery('.fade').removeClass('custom-team-class');
  }

  editPlayer(playerId: any, template: any) {
    let obj: any = {};
    obj.editPlayer = true;
    obj.teamId = this.teamId;
    obj.playerId = playerId;
    this.storageService.setItem('viewPlayerInfo', JSON.stringify(obj));
    this.openTeamsDialog(template);
    jQuery('.fade').removeClass('viewPlayerInfo');
    //jQuery('.fade').addClass('custom-participants-popup');
    //this.storageService.setItem('leagueDetail', JSON.stringify(this.leagueData));
    //jQuery('.custom-participants-popup').addClass('viewPlayerInfo');

  }

  removePlayerBtnClick(playerId: any) {
    this.playerIdToRemove = playerId;
    this.removePlayerConfirmationPopup = true;
    window.scrollTo(0,document.body.scrollHeight);
  }

  removePlayerCancel() {
    this.removePlayerConfirmationPopup = false;
  }

  removePlayerSubmit() {
    let obj: any = {};
    obj.case = 'playerRemoved';
    this.api.deleteData(this.api.apiUrl.addPlayer+'/'+this.playerIdToRemove).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.removePlayerConfirmationPopup = false;
        if(this.playerDetail.viewPlayerInfo == false)
        { // in case Edit popup was opened
          this.playerInfo = false;
          this.editTeam = false;
          this.editPlayers = true;
          this.myModel.currentPage = 1;
          this.getTeamPlayers(this.teamId, 10);
        }
        else {
          this.api.hideModal();
        }
        this.finalSubmit.emit(obj);
        jQuery('.fade').removeClass('viewPlayerInfo');
        this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
      }
    },
    (error) => {
    });
  }

  removeTeamBtnClick() {
    this.removeTeamConfirmationPopup = true;
  }

  removeTeamCancel() {
    this.removeTeamConfirmationPopup = false;
  }

  removeTeamSubmit() {
    let obj: any = {};
    obj.case = 'teamRemoved';
    this.api.deleteData(this.api.apiUrl.leagueTeam+'/'+this.teamId).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.removeTeamConfirmationPopup = false;
        this.finalSubmit.emit(obj);
        this.api.hideModal();
        this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
        if(this.playerDetail.viewPlayerPage == true) 
        {
          this.api.navigate('myTeams');
        }
      }
    },
    (error) => {
    });
  }


}
