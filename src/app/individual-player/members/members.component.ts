import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { TableCommonModel } from '../../shared/models/table.common.model';
import { FormControl } from '@angular/forms';

declare const jQuery: any;
@Component({
  selector: 'app-individual-player-members',
  templateUrl: './members.component.html',
  styleUrls: ['./members.component.css']
})
export class IndividualPlayerMembersComponent {
  public sportTypes: FormControl = new FormControl();
  sportType: string = 'football';
  role: any = 'add';
  memberId: any;
  myModel;
  data: any;
  user: any;
  isBodyClickEnable = false
  showingTeamtable = true
  dataForDelete: any;
  itemToDelete: any;
  sportTypearr: { _id: string; ar: string; en: string; }[];
  filtersportType: any;
  selectedRoleTab: any = 'all';
  public disableKeeperRole: any;
  public disableWorkerRole: any;
  public shownIsRegEnabled: boolean = false;
  public shownIsHide: boolean = false;
  actionType: any;
  role_type: any;
  userRole: any;

  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService) {
    this.myModel = new TableCommonModel();
    this.user = this.storageService.getUser();
  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    this.sportTypearr = this.getFilteredSportTypes();
    this.getMembers();
    this.getDisableUserRoleData();
  }

  private getFilteredSportTypes(): { _id: string; ar: string; en: string; }[] {
    const profileSports = this.extractProfileSports();
    if (profileSports.length === 0) {
      return this.api.sportsTypeList;
    }

    const filtered = this.api.sportsTypeList.filter((sport) =>
      profileSports.includes(sport._id)
    );

    return filtered.length > 0 ? filtered : this.api.sportsTypeList;
  }

  private extractProfileSports(): string[] {
    const sportValue = this.user?.sportType;

    if (!sportValue) {
      return [];
    }

    if (Array.isArray(sportValue)) {
      return sportValue
        .map((item) => (typeof item === 'string' ? item : item?._id))
        .filter((id): id is string => !!id);
    }

    if (typeof sportValue === 'string') {
      return [sportValue];
    }

    if (typeof sportValue === 'object' && sportValue._id) {
      return [sportValue._id];
    }

    return [];
  }

  selectTab(tab: any) {
    this.selectedRoleTab = tab;
    this.getMembers();
  }

  onCheckboxChange(event: any, idx: any, memberId: any) {
    this.api.putData(this.api.apiUrl.markMemberAsMain + `?userId=${memberId}`, {}).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getMembers();
      }
    },
      (error) => {
        event.source.checked = false; // Uncheck the checkbox
      });
  }

  getMembers() {
    let obj: any = {};
    if (this.filtersportType && this.filtersportType != 'all') {
      obj.sportType = this.filtersportType;
    }
    this.selectedRoleTab && this.selectedRoleTab != 'all' ? obj.role = this.selectedRoleTab : '';
    obj.pageNo = this.myModel.currentPage;
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.users, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.myModel.allData = res.data.data;
        this.myModel.totalItems = res.data.total;
      }
    });
  }

  openModelcenter(template?: any, role?: any, id?: any, playerId?: any) {

    this.role = role
    if (id && role == 'editMember') {
      this.memberId = id
    }
    if (role == 'addMemeber') {
      this.memberId = null;

    }
    this.api.showModal(template, 'dialog-centered ', true);
    jQuery('.fade').addClass('custom-team-class open-contractZoom worker_keeper_block');
    this.role == 'addMemeber' || this.role == 'editMember' ? jQuery('.modalblock').addClass('memberReg') : '';

  }

  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    this.getMembers();
  }

  confirmToDelete(data: any, type: any, template: any) {
    this.actionType = '';
    this.dataForDelete = data;
    this.itemToDelete = type;
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  approveRejectStatusChange(data: any, type: any, template: any) {
    this.itemToDelete = '';
    this.actionType = type;
    this.memberId = data;
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  confirmYes() {
    if (this.itemToDelete == 'member') {
      this.deleteMember(this.dataForDelete);
    }
    if (this.actionType == 'inActive' || this.actionType == 'active') {
      let isActive = this.actionType == 'active' ? true : this.actionType == 'inActive' ? false : '';
      this.api.loaderOn(true);
      this.api.putData(this.api.apiUrl.user + `/${this.memberId}`, { 'personalInformation': { isActive: isActive } }).subscribe((res: any) => {
        if (res.status === 200) {
          this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
          this.getMembers();
          this.api.hideModal();
        }
      });
    }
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

  getSportType(type: any) {
    let typeInfo = this.api.sportsTypeList.find(x => x._id === type);
    return typeInfo;
  }

  onChangeSport(event) {
    this.filtersportType = event.value;
    this.getMembers();
  }


  getDisableUserRoleData = (): void => {
    const getAuthData: any = JSON.parse(localStorage.getItem('auth-user') || '{}');
    const getData: any = {};
    getData['gender'] = getAuthData?.gender;
    getData['isWorkerKeeper'] = true;
    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
    console.log(this.userRole);
    console.log(this.role_type);

    this.api.getData(this.api.apiUrl.getDisableUserRole, getData).subscribe((res) => {
      let filteredData = res?.data.roles.filter(
        (item) => getAuthData?.sportType.includes(item.sportType)
      );

      const disableKeeperRole = filteredData.filter((res) => res.role == 'keeper');
      const disableWorkerRole = filteredData.filter((res) => res.role == 'worker');
      this.disableWorkerRole = disableWorkerRole;

      // 🔹 Priority based logic
      const keeperHide = disableKeeperRole.some(item => item.isRegHide === true);
      const workerHide = disableWorkerRole.some(item => item.isRegHide === true);


      if (!keeperHide && !workerHide) {
        this.shownIsHide = false;
      } else {
        this.shownIsHide = true;
      }
      if ((keeperHide && workerHide) || keeperHide || workerHide) {
        let isEnable = disableKeeperRole.some(item => item.isRegEnabled) || disableWorkerRole.some(item => item.isRegEnabled);
        this.shownIsRegEnabled = isEnable;
      }
    });
  };


}

