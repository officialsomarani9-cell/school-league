import { Component, OnInit, TemplateRef, ViewChild, ChangeDetectionStrategy, ChangeDetectorRef, } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { AuthService } from '../../_services/auth.service';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../_services/storage.service';
import { getYrsOld } from '../../app.helpers';
import { CountryISO, PhoneNumberFormat, SearchCountryField } from 'ngx-intl-tel-input';
import { DateFormatterService, DateType } from 'ngx-hijri-gregorian-datepicker';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { TableCommonModel } from 'src/app/shared/models/table.common.model';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AddPlayerReportPopupComponent } from '../popup/add-player-report-popup/add-player-report-popup.component';
declare var jQuery: any
@Component({
  selector: 'app-my-profile',
  templateUrl: './my-profile.component.html',
  styleUrls: ['./my-profile.component.css']
})
export class MyProfileComponent implements OnInit {
  myModel;
  sportType: string = 'football';
  @ViewChild('teamAndPlayer', { static: true }) teamAndPlayer: TemplateRef<any>;
  @ViewChild('bankDetails', { static: true }) bankDetails: TemplateRef<any>;
  @ViewChild('coodinatorTeam', { static: true }) coodinatorTeam: TemplateRef<any>;
  @ViewChild('signContract', { static: true }) signContract: TemplateRef<any>;
  isBodyClickEnable = false
  showingTeamtable = true
  role = 'add'
  teamId = null;
  memberId = null;
  dataForDelete: any;
  itemToDelete: any;
  reg_steps: any;
  minGreg: any = {};
  minHijri: any = {};
  maxHijri: any = {};
  maxGreg: any = {};
  convertedDOB: any;
  hijeriDOB: boolean = false;
  gorginaDOB: boolean = false;
  customDatePkr: any = 'customDatePkr';
  selectedDateType = DateType.Gregorian;
  selectedDate: NgbDateStruct;
  preferredCountries: CountryISO[] = [CountryISO.UnitedStates, CountryISO.UnitedKingdom];
  SearchCountryField = SearchCountryField;
  selectedTab: string = 'personalInfo';
  public educationAdminIdSearch: FormControl = new FormControl();
  public officeIdSearch: FormControl = new FormControl();
  public bankNameSearch: FormControl = new FormControl();
  public schoolIdSearch: FormControl = new FormControl();
  public playerReportData: any;
  eduArray: any = [
    { '_id': 1, 'en': 'option 1', 'ar': 'option 1' },
    { '_id': 2, 'en': 'option 2', 'ar': 'option 2' }
  ];
  thumbnailUrl: any = '';
  thumbnailIdImgUrl: any = '';
  public nationalitySearch: FormControl = new FormControl();
  selectedLang: any = '';
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  separateDialCode = true;
  originalUrl: any = '';
  nationalitiesArray = [];
  user: any = [];
  dataModel: any;
  text: any = '';
  title: any = '';
  imgError = false;
  form: FormGroup;
  editDescField = false;
  lang: any = '';
  selectedChoiceValue: any = 'id';
  personalInformation = this.fb.group({
    educationAdminId: ['', Validators.required],
    officeId: ['', Validators.required],
    schoolId: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    middleName: ['', Validators.required],
    saudiId: ['', [Validators.required,
    Validators.pattern(this.api.constants.START_WITH_ONE)]],
    //iqamaId:['',Validators.compose([Validators.pattern(this.api.constants.START_WITH_TWO)])],
    iqamaId: ['', [
      Validators.pattern(this.api.constants.START_WITH_TWO)]],
    iqamaNationality: ['',],
    dob: ['', Validators.required],
    phone: ['', Validators.required],
  })
  dropdownSettings: { singleSelection: boolean; idField: string; textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean; };
  teamsList: any;
  totalTeam: any;
  membersList: any;
  totalMembers: any;
  playerList: any;
  totalPlayer: any;
  playerId: any = null
  playerTeamId: any;
  finanaceDetails: any;
  total: any;
  totalItems: any;
  selectedSportsType: any = {};
  assetToUpdate: any;
  matchId: any;
  teamIdData: any;
  // Track expanded team names
  expandedTeamNames: Set<string> = new Set();
  perCalculatedMethod: string = "";
  fixedAmount: number = 0;
  excludedRoles = [
    'referee',
    'sela_media_co',
    'sela_reg_tech_co',
    'technical_co',
    'sela_co',
    'sela_reg_co',
    'scouter'
  ];
  constructor(
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    public translate: TranslateService,
    private dateFormatterService: DateFormatterService,
    private changeDetection: ChangeDetectorRef,
    private router: Router,
    private dialog: MatDialog
  ) {
    this.lang = this.api.currentLanguage;
    this.form = this.fb.group({
      medicalSituationDesc: [''],
    });
    this.myModel = new TableCommonModel();
  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    let filteredSportsTypeList = this.api.sportsTypeList
    const preselectedItem = filteredSportsTypeList.filter(item => item._id === this.sportType
    );

    if (preselectedItem) {
      this.selectedSportsType = preselectedItem[0];
    }
    this.api.loaderOn(true);
    this.getProfile();

  }



  tabClickEvent(event: any) {
    this.showingTeamtable = true
    this.playerId = null
    this.selectedTab = event;
    if (event == 'membersDetails') {
      this.getMembers();
    }
    if (event == 'teamsPlayers') {
      this.getTeams();
    }
    if (event == 'financialDetails') {
      this.getfinacialDetails();
    }
    if (event == 'assetManagement') {
      this.getLeagueAssets();
    }
    if (event == 'participatedGame') {
      // this.getLeagueAssets();
    }
  }

  getfinacialDetails() {
    let obj = {};
    obj['sportType'] = this.sportType;
    obj['pageNo'] = this.myModel.currentPage;
    obj['lang'] = 'en';
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getFinancialsDetails, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.loaderOn(false);
        this.myModel.allData = res.data[0].data;
        this.myModel.totalItems = res.data[0].count;
      }
    });
  }

  getLeagueAssets() {
    let obj = {};
    obj['sportType'] = this.sportType;
    obj['pageNo'] = this.myModel.currentPage;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getLeagueAssets, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.loaderOn(false);
        this.myModel.allData = res.data.data;
        this.myModel.totalItems = res.data.totalRecords;
      }
    });
  }

  downloadAsset(id: any) {
    let obj = {};
    obj['sportType'] = this.sportType;
    obj['id'] = id;
    obj['isPdf'] = true;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getLeagueAssets, obj).subscribe((res: any) => {
      if (res.status === 200) {
        window.open(res.data, '_blank');
      }
    });
  }

  pageChanged(event: any, type): void {
    this.myModel.currentPage = event.page;
    // this.getfinacialDetails();

    if (type == 'financialDetails') {
      this.getfinacialDetails();
    }
    if (type == 'assetManagement') {
      this.getLeagueAssets();
    }
  }

  getYrsOldValue(dob: any) {
    return getYrsOld(dob);
  }

  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      console.log("res>>>>>>>", res);
      if (res.status === 200) {
        this.storageService.saveUser(res.data);
        this.user = res.data;
        this.isBodyClickEnable = this.user.oneTimePopup
        this.thumbnailUrl = this.user.profileImage.original ? this.user.profileImage.original : this.api.academyLogo;
        // if ((this.user.role == 'team_manager' || this.user.role == 'referee') &&  this.user.oneTimePopup) {
        //   this.openModelcenter(this.teamAndPlayer, 'add');
        // }
        // if (this.user.role == 'play_ground_co' &&  this.user.oneTimePopup) {
        //   this.openModelcenter(this.coodinatorTeam);
        // }
        if ((this.user.role == 'worker' || this.user.role == 'keeper') && this.user.isContractSigned == false) {
          //this.openModelcenter(this.signContract);
          this.api.showModal(this.signContract, 'lg dialog-centered ', true);
          jQuery('.fade').addClass('open-contractZoom modalblock');
          jQuery('body').addClass('disable');
        }
        this.getUserRoleGamesData();
        this.onRowCalcMethodChange();
      }
    });
  }


  onRowCalcMethodChange() {
    // Teach manager (coach)
    if (this.user?.role == 'technical_co') {
      this.perCalculatedMethod = "Game";
      this.fixedAmount = 75;
    }
    //Referee
    if (this.user?.role == 'referee') {
      this.perCalculatedMethod = "Game";
      this.fixedAmount = 100;
    }
    // Field Coordinator
    if (this.user?.role == 'field_co') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 200;
    }
    // field technical coordinator
    if (this.user?.role == 'field_tech_co') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 130;
    }
    // Worker
    if (this.user?.role == 'worker') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 75;
    }
    // Keeper
    if (this.user?.role == 'keeper') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 75;
    }
    // Reporting coordinator
    if (this.user?.role == 'sela_co') {
      this.perCalculatedMethod = "Day";
      this.fixedAmount = 130;
    }
    // Media coordinator
    if (this.user?.role == 'sela_reg_tech_co') {
      this.perCalculatedMethod = "Game";
      this.fixedAmount = 350;
    }
    // Regional technical coordinate
    if (this.user?.role == 'sela_reg_co') {
      this.perCalculatedMethod = "Month";
      this.fixedAmount = 2500;
    }
    // regional coordinate
    if (this.user?.role == 'sela_reg_co') {
      this.perCalculatedMethod = "Month";
      this.fixedAmount = 2500;
    }
    //Regional technical coordinate
    if (this.user?.role == 'scouter') {
      this.perCalculatedMethod = "Month";
      this.fixedAmount = 2500;
    }
  }



  addDesc(template: any) { // open add desc. popup when there was not added any desc. before
    this.editDescField = true;
    this.api.showModal(template, '');
  }

  viewInfo(template: any, info: any) {
    this.text = info;
    this.api.showModal(template, '');
  }

  editProfile(playerId: any) {
    this.api.navigate('editProfile', playerId);
  }

  editDesc() {
    this.editDescField = true;
    this.form.controls['medicalSituationDesc'].patchValue(this.text);
  }

  saveDesc() {
    let obj: any = {};
    obj.medicalSituationDesc = this.form.controls['medicalSituationDesc'].value ? this.form.controls['medicalSituationDesc'].value : '';
    obj.isMedicalllyFit = this.form.controls['medicalSituationDesc'].value != '' ? true : false;
    this.api.putData(this.api.apiUrl.update, obj).subscribe((res: any) => {
      if (res.status === 200) {
        //this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);         
        this.getProfile();
        this.closeDesc();
      }
    },
      (error) => {

      });
  }

  cancelDesc() {
    this.editDescField = false;
  }

  closeDesc() {
    this.editDescField = false;
    this.api.hideModal();
  }

  viewInfo1(template: any, title: any, info: any) {
    this.title = title;
    this.text = info;
    this.api.showModal(template, '');
  }

  openModelcenter(template?: any, role?: any, id?: any, playerId?: any) {

    this.role = role
    if (id && role == 'editTeam') {
      this.role = 'edit';
      this.teamId = id
    }
    if (id && playerId && role == 'editPlayer') {
      this.role = 'editPlayer';
      this.playerId = playerId;
      this.teamId = id
    }
    if (id && role == 'editMember') {
      this.memberId = id
    }
    if (role == 'addMemeber') {
      this.memberId = null;

    }
    if (role == 'addNewPlayer') {
      this.teamId = id
      this.playerId = null
    }
    this.api.showModal(template, 'lg dialog-centered ', this.isBodyClickEnable);
    // jQuery('.fade').addClass('modalblock');
    jQuery('.fade').addClass('open-contractZoom modalblock');
    this.role == 'editPlayer' || this.role == 'addNewPlayer' ? jQuery('.modalblock').addClass('playerReg') : '';
    this.role == 'addMemeber' || this.role == 'editMember' ? jQuery('.modalblock').addClass('memberReg') : '';

  }
  openModelSide(template?: any) {
    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class').addClass('open-contractZoom');

  }

  openModelSideForAsset(template: any, data: any) {
    this.assetToUpdate = data;
    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class').addClass('open-contractZoom');
  }

  getTeams() {
    this.api.loaderOn(true);
    let obj: any = {};
    this.api.getData(this.api.apiUrl.teams, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.teamsList = res.data.data;
        this.totalTeam = res.data.total;
      }
    });
  }

  getMembers() {
    this.api.loaderOn(true);
    let obj: any = {};
    this.api.getData(this.api.apiUrl.users, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.membersList = res.data.data;
        this.totalMembers = res.data.total;

      }
    });
  }

  confirmToDelete(data: any, type: any, template: any) {
    this.dataForDelete = data;
    this.itemToDelete = type;
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  confirmYes() {
    if (this.itemToDelete == 'team') {
      this.deleteTeam(this.dataForDelete);
    }
    if (this.itemToDelete == 'player') {
      this.deletePlayer(this.dataForDelete);
    }
    if (this.itemToDelete == 'member') {
      this.deleteMember(this.dataForDelete);
    }
  }

  deleteTeam(teamId: any) {
    this.api.loaderOn(true);
    this.api.deleteData(this.api.apiUrl.team + `/${teamId}`,).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getTeams();
        this.api.hideModal();
      }
    });
  }

  deletePlayer(player) {
    this.api.deleteData(this.api.apiUrl.deleteTeamPlayer + `/${player._id}`).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getTeamPlayerList(player.teamId)
        this.api.hideModal();
      }
    });
  }

  deleteMember(memberId: any) {
    this.api.loaderOn(true);
    this.api.putData(this.api.apiUrl.user + `/${memberId}`, { 'isDeleted': true }).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getMembers();
        this.api.hideModal();
      }
    });
  }

  getResponse(event: any) {
    //this.api.hideModal(this.signContract);
    this.api.toastr.success(this.api.currentLanguage == 'en' ? 'Your account has been activated successfully' : 'تم تفعيل الحساب بنجاح ');
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  }

  afterAssetUpdate(event) {
    if (event) {
      this.getLeagueAssets()
    }
  }

  afterProfileUpdate(event) {
    if (event) {
      this.getProfile()
    }
  }
  getTeamPlayerList(teamId) {
    let obj: any = {};
    obj.teamId = teamId
    this.playerTeamId = teamId
    this.api.getData(this.api.apiUrl.teamsPlayers, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.playerList = res.data.data;
        this.totalPlayer = res.data.total;
        this.showingTeamtable = false
      }
    });
  }

  refreshPlayerListing(teamid) {
    this.getTeamPlayerList(teamid)
  }
  openModal() {
    this.isBodyClickEnable = true
    this.openModelcenter(this.teamAndPlayer, 'add');
  }
  openSportsTypeModel(sportsPopup) {
    this.api.showModal(sportsPopup, 'dialog-centered', true)
  }

  openDeleteTypeModel(sportsPopup) {
    this.api.showModal(sportsPopup, 'dialog-centered', true)
  }

  showGames(data) {
    this.router.navigate(['/participantedgames', data.leagueId]);

  }

  gotoLeague(data) {
    this.router.navigate(['/generalLeague', data.leagueId]);
  }

  getUserRoleGamesData = (): void => {
    let obj: any = {};
    this.api.getData(this.api.apiUrl.getUserRoleGames, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.loaderOn(false);
        this.myModel.allData = res.data.data;
        this.myModel.totalItems = res.data.count;
      }
    });
  }

  // Player Add Report Popup
  openCenterModal = (template: any, id?: any, data?: any): void => {
    this.getTeamDetail(template, id, data);
  }

  getTeamDetail(template, teamID, data) {
    const obj: any = {};
    obj['matchId'] = data.matchId;
    obj['teamId'] = teamID;
    this.api.getData(this.api.apiUrl.getPlayerListReport, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.matchId = data.matchId
        this.teamIdData = teamID
        this.playerReportData = res.data;
        this.api.showModal(template, 'dialog-centered modal-xl', true);
        jQuery('.modal.fade').addClass(
          'open-contractZoom locationfield viewDetailprofile'
        );
      }
    });
  }

  getFullTeamName(teamName: string | null | undefined): string {
    if (!teamName) return '--';
    return this.api.fixTeamName(teamName);
  }

  /**
   * Extract team name from either a string or an object with a name property
   */
  getTeamNameValue(teamData: any): string | null | undefined {
    if (!teamData) return null;
    if (typeof teamData === 'string') {
      return teamData;
    }
    return teamData?.name || null;
  }

  /**
 * Get team name direction based on whether team name starts with Arabic school name
 * If team name starts with Arabic characters, use RTL
 * Otherwise, use LTR
 */
  getTeamNameDirection(teamData: any): 'rtl' | 'ltr' | 'auto' {
    if (!teamData) return 'auto';

    // teamData may be an object with a `name` property or a plain string
    let name: string | undefined;
    if (typeof teamData === 'string') {
      name = teamData;
    } else if (teamData && typeof teamData.name === 'string') {
      name = teamData.name;
    }

    // If there's no usable name, fall back to school's Arabic name if available
    if (!name || name.trim().length === 0) {
      const schoolAr = teamData?.userId?.schoolId?.ar;
      const hasArabicSchoolName = typeof schoolAr === 'string' && schoolAr.trim().length > 0;
      return hasArabicSchoolName ? 'rtl' : 'ltr';
    }

    const trimmedName = name.trim();

    // Use Unicode property escapes to detect any Arabic script characters (covers all Arabic ranges)
    // Note: requires the `u` flag
    const containsArabic = /\p{Script=Arabic}/u.test(trimmedName);
    if (containsArabic) return 'rtl';

    // Determine the first letter/number (strong directional character)
    const firstStrong = trimmedName.match(/\p{L}|\p{N}/u)?.[0];
    if (firstStrong && /[A-Za-z0-9]/.test(firstStrong)) return 'ltr';

    // Final fallback: check school's Arabic name
    const schoolAr = teamData?.userId?.schoolId?.ar;
    const hasArabicSchoolName = typeof schoolAr === 'string' && schoolAr.trim().length > 0;
    return hasArabicSchoolName ? 'rtl' : 'ltr';
  }

  /**
   * Get unique key for team name expansion (combines match index and team position)
   */
  getTeamExpansionKey(matchIndex: number, teamPosition: 'a' | 'b'): string {
    return `${matchIndex}_team_${teamPosition}`;
  }

  /**
   * Get team name display with truncation and expandable ellipsis
   */
  getTeamNameDisplay(matchIndex: number, teamPosition: 'a' | 'b', teamName: string | null | undefined, maxLength: number = 40): string {
    if (!teamName) return '--';

    const fullName = this.getFullTeamName(teamName);
    const expansionKey = this.getTeamExpansionKey(matchIndex, teamPosition);
    const isExpanded = this.expandedTeamNames.has(expansionKey);

    if (isExpanded || fullName.length <= maxLength) {
      return fullName;
    }

    const truncated = fullName.substring(0, maxLength);
    return truncated + '<span class="expand-ellipsis" style="color: rgba(0,0,0,0.5); cursor: pointer; text-decoration: underline; display: inline-block;">...</span>';
  }

  /**
   * Toggle team name expansion
   */
  toggleTeamNameExpansion(matchIndex: number, teamPosition: 'a' | 'b', event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const expansionKey = this.getTeamExpansionKey(matchIndex, teamPosition);

    if (this.expandedTeamNames.has(expansionKey)) {
      this.expandedTeamNames.delete(expansionKey);
    } else {
      this.expandedTeamNames.add(expansionKey);
    }
    this.changeDetection.detectChanges();
  }

  /**
   * Check if team name is expanded
   */
  isTeamNameExpanded(matchIndex: number, teamPosition: 'a' | 'b'): boolean {
    const expansionKey = this.getTeamExpansionKey(matchIndex, teamPosition);
    return this.expandedTeamNames.has(expansionKey);
  }

}
