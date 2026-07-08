import { Component, Output, EventEmitter, AfterViewInit, Input, OnChanges, SimpleChanges } from '@angular/core';
import { StorageService } from '../../../../_services/storage.service';
import { AuthService } from 'src/app/_services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-round-info',
  templateUrl: './round-info.component.html',
  styleUrls: ['./round-info.component.css']
})
export class RoundInfoComponent implements AfterViewInit, OnChanges {
  @Output() updateIndex = new EventEmitter<any>()
  @Input() allData: any;
  /** When false, only round tabs are shown (e.g. on home page); the details card below is hidden. */
  @Input() showDetailsCard: boolean = true;
  isActiveTabId: any = '';
  sportType: string = 'football';
  leagueId: any;
  winners: string = '';
  leagueData: any;
  allinfo: any;
  play_type: string | null;
  round_id: any;
  private hasSetDefaultRound = false;

  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute) {
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';
    this.winners = routeParams ? routeParams['winners'] : '';
  }

  ngOnChanges(changes: SimpleChanges): void {
    const allDataChange = changes['allData'];
    if (allDataChange && allDataChange.currentValue?.length > 0 && !this.hasSetDefaultRound) {
      this.hasSetDefaultRound = true;
      const firstRound = this.allData[0];
      this.isActiveTabId = firstRound._id;
      this.storageService.setItem('round_id', firstRound._id);
      this.getroundDetail(firstRound._id, 0);
    }
  }

  ngOnInit() {
    this.play_type = localStorage.getItem('playType');
    this.sportType = this.storageService.getItem('type');
  }

  ngAfterViewInit(): void {
    if (this.allData?.length > 0 && !this.hasSetDefaultRound) {
      this.hasSetDefaultRound = true;
      const firstRound = this.allData[0];
      this.isActiveTabId = firstRound._id;
      this.storageService.setItem('round_id', firstRound._id);
      this.getroundDetail(firstRound._id, 0);
    }
  }

  roundDetail(id?:any) {
    this.api.loaderOn(true);
    let obj: any = {};
    if(id)
    {
      this.round_id = id;
    }else{
      this.round_id = this.round_id;
    }   
    if(this.round_id) {
    this.api.getData(this.api.apiUrl.round + '/'+this.round_id,{}).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.loaderOn(false);
        // res.data.leagueType = 'general';
        this.leagueData = res.data;
      }
    });
  }
  }

  /** Location from round `fields[0].cityInfo`; falls back to league city when absent. */
  getRoundLocationLabel(): string {
    const cityInfo =
      this.leagueData?.fields?.[0]?.cityInfo ??
      this.leagueData?.leagueData?.leagueId?.city;
    if (!cityInfo) {
      return '--';
    }
    return this.api.currentLanguage === 'en'
      ? (cityInfo.en || '--')
      : (cityInfo.ar || cityInfo.en || '--');
  }

  getroundDetail(roundId,i?:any){
    this.storageService.setItem('groupId',roundId)
    this.storageService.setItem('roundId',roundId)
    this.storageService.setItem('qualifiedindex',i+2);
    this.updateIndex.emit();
      if(roundId){
          this.roundDetail(roundId);
        }

   }

}
