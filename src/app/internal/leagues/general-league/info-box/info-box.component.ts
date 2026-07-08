import { Component, Output, EventEmitter, Input } from '@angular/core';
import { StorageService } from '../../../../_services/storage.service';
import { AuthService } from 'src/app/_services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { parse } from 'date-fns';
import { N } from '@fullcalendar/core/internal-common';
@Component({
  selector: 'app-info-box',
  templateUrl: './info-box.component.html',
  styleUrls: ['./info-box.component.css']
})

export class InfoBoxComponent {
  @Output() updateIndex = new EventEmitter<any>()
  @Input() allData: any = null;
  @Input() routeParams: any = null;
  @Input() allGroups: any = [];
  isActiveTabId: any = '';
  sportType: string = 'football';
  leagueId: any;
  winners: string = '';
  leagueData: any;
  allinfo: any;
  play_type: string | null;
  LeagueType: string | null;
  getwinner: string | null;
  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute) {
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.winners = routeParams ? routeParams['winners'] : '';

    this.getwinner = localStorage.getItem('winners')

  }


  ngOnInit() {
    this.play_type = localStorage.getItem('playType');
    this.allData = this.allGroups?.length > 0 ? this.allGroups : JSON.parse(this.storageService.getItem('groups'));
    this.sportType = this.storageService.getItem('type');
    if (this.routeParams != 'home') {
      // For non-home pages, use stored groupId
      this.isActiveTabId = this.storageService.getItem('groupId');
      this.leagueDetail();
      if (!this.isActiveTabId) {

      } else if (this.isActiveTabId) {
        this.getGroupDetail(this.isActiveTabId)
      }
    } else {
      // For home page: always default to Group 1 on page load/refresh
      // Ignore any stored groupId and always show Group 1
      if (this.allData && this.allData.length > 0) {
        const firstGroupId = this.allData[0]._id;
        this.isActiveTabId = firstGroupId;
        this.storageService.setItem('groupId', firstGroupId);
        this.storageService.setItem('currentindex', '0');
      }
    }
  }

  ngAfterViewInit() {
    
  }

  leagueDetail() {
    let loggedInUser = this.storageService.getUser();
    let obj: any = {};
    obj.leagueId = this.leagueId;
    obj.sportType = this.sportType;
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.subEduLevelId = loggedInUser.subEducationAdminId._id
    }
    this.LeagueType = this.storageService.getItem('newleagugeType');
    if ((this.play_type == 'general') && (this.LeagueType == 'generalLeague')) {
      obj.leagueType = 'GENERAL',
        obj.subLeagueType = 'GROUPING_STAGE'
    }

    if ((this.play_type == 'FINAL_KNOCKOUT') && (this.LeagueType == 'generalLeague')) {
      obj.leagueType = 'GENERAL',
        obj.subLeagueType = 'FINAL_KNOCKOUT'
    }

    if ((this.play_type == 'finalKnockout') && (this.LeagueType == 'generalLeague')) {
      obj.leagueType = 'GENERAL',
        obj.subLeagueType = 'FINAL_KNOCKOUT'
    }

    if ((this.play_type == 'FINAL_KNOCKOUT') && (this.LeagueType == 'regionalLeague')) {
      obj.leagueType = 'REGIONAL',
        obj.subLeagueType = 'FINAL_KNOCKOUT'
    }

    if ((this.play_type == 'general') && (this.LeagueType == 'eliteLeague')) {
      obj.leagueType = 'ELITE',
        obj.subLeagueType = 'GROUPING_STAGE'
    }
    if ((this.play_type == 'FINAL_KNOCKOUT') && (this.LeagueType == 'eliteLeague')) {
      obj.leagueType = 'ELITE',
        obj.subLeagueType = 'FINAL_KNOCKOUT'
    }
    this.api.getData(this.api.apiUrl.leagueDetail, obj).subscribe((res: any) => {
      if (res.status === 200) {
        res.data.leagueType = 'general';
        this.leagueData = res.data;
      }
    });
  }

  getGroupDetail(groupId, i?: any) {

    if (!groupId) {
      this.leagueDetail();
    } else {
      if (i) {

      }
      this.isActiveTabId = groupId;
      this.storageService.setItem('groupId', groupId);
      let indexOfGroup = this.allData.findIndex(x => x._id == groupId);
      this.storageService.setItem('currentindex', indexOfGroup);
      this.api.getData(this.api.apiUrl.group + '/' + groupId, {}).subscribe((res: any) => {
        if (res.status === 200) {
          this.allinfo = res.data;
          let obj: any = {};
          obj.idx = indexOfGroup;
          this.updateIndex.emit(obj);
          if (this.winners == 'winners') {
            if (this.winners) {
              localStorage.setItem('winners', this.winners)
            }
            this.router.navigate(['/groupDetail', this.leagueId, groupId, 'winners']);
          }
          else {
            this.router.navigate(['/groupDetail', this.leagueId, groupId]);
          }


        }
      });


    }

  }

}
