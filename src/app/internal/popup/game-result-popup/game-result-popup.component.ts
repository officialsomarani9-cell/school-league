import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from 'src/app/_services/auth.service';
import { TranslateService } from '@ngx-translate/core';
declare var jQuery;
@Component({
  selector: 'app-game-result-popup',
  templateUrl: './game-result-popup.component.html',
  styleUrls: ['./game-result-popup.component.css']
})
export class GameResultPopupComponent implements OnInit, AfterViewInit {
  
  @Input() resultDetail: any
  @Input() resultType: any
  playerSettings: { singleSelection: boolean; idField: string; textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean; };
  team_A_Player: any;
  team_B_Player: any;
  resultForm: FormGroup
  goal_Maker_A_Setting: { singleSelection: boolean; idField: string; textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean; limitSelection: number };
  goal_Maker_B_Setting: { singleSelection: boolean; idField: string; textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean; limitSelection: number };
  isResultAdded: any = false;
  leagueId: any;
  editDetail: any;
  matchTime: any;
  sportType: any;
  constructor(public api: AuthService, private fb: FormBuilder, private activeRoute: ActivatedRoute, private datePipe: DatePipe, private translate: TranslateService) {
   
    
    const routeParams = this.activeRoute.snapshot.params;
    this.leagueId = routeParams ? routeParams['leagueId'] : '';

  }
  ngAfterViewInit(): void {

  }
  ngOnInit(): void {
    this.sportType = this.resultDetail.leagueInfo.sportType;
    this.isResultAdded = this.resultDetail?.isResultAdded
    let teamId_a = this.resultDetail?.teamId_a
    let teamId_b = this.resultDetail?.teamId_b
    let obj: any = {}
    obj.teamId = teamId_a
    this.api.getData(this.api.apiUrl.players, obj).subscribe((resp: any) => {
      this.team_A_Player = resp.data

    })
    this.api.getData(this.api.apiUrl.players, { teamId: teamId_b }).subscribe((resp: any) => {
      this.team_B_Player = resp.data

    })
   

  }
  

 
  getGroupsArrangement() {
    let obj = {};
    obj['groupId'] = this.resultDetail?.groupId
    obj['matchTime'] = this.matchTime;
    this.api.loaderOn(true)
    this.api.getData(this.api.apiUrl.teamMatchesOfGroup, obj).subscribe((res: any) => {
      this.editDetail = res.data.find((obj: any) => obj._id == this.resultDetail?._id)
      this.resultForm.patchValue(this.editDetail)
      this.resultForm.get('teamId_a_goalMaker')?.patchValue(this.editDetail?.teamId_a_goalMaker_Info ? this.editDetail?.teamId_a_goalMaker_Info : [])
      this.resultForm.get('teamId_a_yellowCard')?.patchValue(this.editDetail?.teamId_a_yellowCard_Info ? this.editDetail?.teamId_a_yellowCard_Info : [])
      this.resultForm.get('teamId_a_redCard')?.patchValue(this.editDetail?.teamId_a_redCard_Info ? this.editDetail?.teamId_a_redCard_Info : [])
      this.resultForm.get('teamId_a_topPlayer')?.patchValue(this.editDetail?.teamId_a_topPlayer_Info ? this.editDetail?.teamId_a_topPlayer_Info : [])
      this.resultForm.get('teamId_a_goalKeeper')?.patchValue(this.editDetail?.teamId_a_goalKeeper_Info ? this.editDetail?.teamId_a_goalKeeper_Info : [])
      this.resultForm.get('teamId_a_manOfMatch')?.patchValue(this.editDetail?.teamId_a_manOfMatch_Info ? this.editDetail?.teamId_a_manOfMatch_Info : [])
      this.resultForm.get('teamId_a_mostGoalMaker')?.patchValue(this.editDetail?.teamId_a_mostGoalMaker_Info ? this.editDetail?.teamId_a_mostGoalMaker_Info : [])
      this.resultForm.get('teamId_b_goalMaker')?.patchValue(this.editDetail?.teamId_b_goalMaker_Info ? this.editDetail?.teamId_b_goalMaker_Info : [])
      this.resultForm.get('teamId_b_yellowCard')?.patchValue(this.editDetail?.teamId_b_yellowCard_Info ? this.editDetail?.teamId_b_yellowCard_Info : [])
      this.resultForm.get('teamId_b_redCard')?.patchValue(this.editDetail?.teamId_b_redCard_Info ? this.editDetail?.teamId_b_redCard_Info : [])
      this.resultForm.get('teamId_b_topPlayer')?.patchValue(this.editDetail?.teamId_b_topPlayer_Info ? this.editDetail?.teamId_b_topPlayer_Info : [])
      this.resultForm.get('teamId_b_goalKeeper')?.patchValue(this.editDetail?.teamId_b_goalKeeper_Info ? this.editDetail?.teamId_b_goalKeeper_Info : [])
      this.resultForm.get('teamId_b_manOfMatch')?.patchValue(this.editDetail?.teamId_b_manOfMatch_Info ? this.editDetail?.teamId_b_manOfMatch_Info : [])
      this.resultForm.get('teamId_b_mostGoalMaker')?.patchValue(this.editDetail?.teamId_b_mostGoalMaker_Info ? this.editDetail?.teamId_b_mostGoalMaker_Info : [])


    })

  }

 
  toggle() {
    this.isResultAdded = false

  }

  formatDate(timestamp: number): any { 
    const date = new Date(timestamp);
    return this.datePipe.transform(date, 'EEEE, MMM dd, yyyy | h:mm a');
  }


}
