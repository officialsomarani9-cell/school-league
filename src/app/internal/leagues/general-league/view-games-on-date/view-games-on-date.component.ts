import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';

@Component({
  selector: 'app-view-games-on-date',
  templateUrl: './view-games-on-date.component.html',
  styleUrls: ['./view-games-on-date.component.css']
})
export class ViewGamesOnDateComponent {
  @Input() inputFromparent: any;
  @Input() sportType: any;
  @Input() scheduleDates: any;
  @Input() left: number = 0;
  @Input() top: number = 0;
  @Output() closeDateInfo=new EventEmitter<any>()
  upcomingMatches: any[] =[];
  pendingMatches: any [] = [];
  ongoingMatches: any[]=[];
  completedMatches: any[]=[];
  closePopup() {
    let obj: any = {};
    this.closeDateInfo.emit(obj);
  }
  constructor(public api:AuthService,private datePipe: DatePipe,) {
   
    setTimeout(() => {
      console.log('alljacksparrow',this.inputFromparent);
      if(this.inputFromparent){
        const pendingMatchId = "Pending";
        const upcomingMatchId = "Upcoming";
        const ongoingMatchId = "Ongoing";
        const completedMatchId = "Completed"
        // const status = this.scheduleDates[0].status;
        this.pendingMatches = this.inputFromparent.matches.filter(teamMatch => (teamMatch._id) === pendingMatchId);
        this.upcomingMatches = this.inputFromparent.matches.filter(teamMatch => (teamMatch._id) === upcomingMatchId);
        this.ongoingMatches = this.inputFromparent.matches.filter(teamMatch => (teamMatch._id) === ongoingMatchId);
        this.completedMatches = this.inputFromparent.matches.filter(teamMatch => (teamMatch._id) === completedMatchId);
      //   this.scheduleDates.forEach(schedule => {
      //     const status = schedule.status.toLowerCase();
      //     console.log('ss',status)
      //     const filteredMatches = this.inputFromparent.matches.filter(teamMatch => teamMatch._id.toLowerCase() === status);
      //     if (schedule.status === 'upcoming') {
      //         this.upcomingMatches.push(...filteredMatches);
      //     } else if (schedule.status === 'ongoing') {
      //         this.ongoingMatches.push(...filteredMatches);
      //     } else if (schedule.status === 'completed') {
      //         this.completedMatches.push(...filteredMatches);
      //     }
      // });
      if(this.pendingMatches.length>0){
        this.pendingMatches = this.pendingMatches[0].teamMatches.map(ele => ({
          ...ele,
          formattedStartTime: this.formatDate(ele.startTime)
        }));
      }
        if(this.upcomingMatches.length>0){
          this.upcomingMatches = this.upcomingMatches[0].teamMatches.map(ele => ({
            ...ele,
            formattedStartTime: this.formatDate(ele.startTime)
          }));
        }
          if(this.ongoingMatches.length>0){
          this.ongoingMatches = this.ongoingMatches[0].teamMatches.map(ele => ({
            ...ele,
            formattedStartTime: this.formatDate(ele.startTime)
          }));
        }
         if(this.completedMatches.length>0){
          this.completedMatches = this.completedMatches[0].teamMatches.map(ele => ({
            ...ele,
            formattedStartTime: this.formatDate(ele.startTime)
          }));
        }
        
        console.log('upcoming',this.upcomingMatches);
    }
    }, 1000);
  }

  formatDate(timestamp: number | null | undefined): string {
    if (timestamp == null || timestamp === undefined || (typeof timestamp === 'number' && (isNaN(timestamp) || timestamp <= 0))) {
      return '--';
    }
    const date = new Date(timestamp);
    return this.datePipe.transform(date, 'EEEE, MMM dd, yyyy | h:mm a') ?? '--';
  }

  /** True when more than one of Ongoing, Upcoming, Completed has matches (same date). */
  get hasMultipleStatuses(): boolean {
    const n = (this.ongoingMatches?.length > 0 ? 1 : 0) +
      (this.upcomingMatches?.length > 0 ? 1 : 0) +
      (this.completedMatches?.length > 0 ? 1 : 0);
    return n >= 2;
  }

}
