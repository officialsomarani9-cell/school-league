import { Component } from '@angular/core';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { Options } from '@angular-slider/ngx-slider';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent {
  user: any;
  fullName: string = '';
  userImg: string = '';
  email: string = '';
  labelStatus: any = 'Upcoming';
  status: any = 'Joined,Qualified';
  days: any = [];
  data: any = [];
  upcoming: any = [];
  totalUpcoming = 0;
  totalPlayed = 0;
  past: any = [];
  slideConfig = {
    "slidesToShow": 3,
    "slidesToScroll": 3,
    "dots": true,
    "infinite": false,
    "responsive": [
      {
        breakpoint: 1300,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 1,
          infinite: true,
          dots: true
        }
      },
      {
        breakpoint: 991,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1,
          "dots": false,
        }
      }
    ]
  };

  slickInit(e: any) {
    //console.log('slick initialized');
  }
  breakpoint(e: any) {
    //console.log('breakpoint');
  }
  afterChange(e: any) {
    //console.log('afterChange');
  }
  beforeChange(e: any) {
    //console.log('beforeChange');
  }

  constructor(
    private storageService: StorageService,
    public api: AuthService,
  ) {
  }

  value: number = 5;
  options: Options = {
    floor: 0,
    ceil: 24,
  };

  ngOnInit(): void {
    this.api.loaderOn(true);
    this.getUpcoming();
    this.getPlayed();
    if(this.api.currentLanguage == 'en')
    {
      this.days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    }
    else if(this.api.currentLanguage == 'ar') {
      this.days = ['الاحد', 'الاثنين', 'الثلاثاء', 'الاربعاء', 'الخميس', 'الجمعة', 'السبت'];
    }
  }
  
  getUpcoming() {
    this.labelStatus = 'Upcoming';
    let obj: any = {};
    obj.labelStatus = this.labelStatus;
    obj.status = this.status;
    //obj.pageNo = 1;
    obj.dashboard = true;
    this.api.getData(this.api.apiUrl.dashboard, obj).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.data = res.data.joinedTryouts;
        this.totalUpcoming = res.data.total; 
        if(this.data.length > 0) {
          let self = this;
          this.data.forEach(function(item: any, key: any) {
           // for(let i=0; i<=6; i++){
              var d = new Date(item.startDate);
              var dayName = self.days[d.getDay()];
              item.dayName = dayName;
              let options: any = {};
              options.floor = 0;
              options.ceil = item.playersRequired;
              options.disabled= true;
              item.options = options;
              self.upcoming.push(item);
              //}
          });
        }
      }
    },
    (error) => {
    });
  }
  
  getPlayed() {
    this.labelStatus = 'Past';
    let obj: any = {};
    obj.labelStatus = this.labelStatus;
    obj.status = this.status;
    //obj.pageNo = 1;
    obj.dashboard = true;
    this.api.getData(this.api.apiUrl.dashboard, obj).subscribe((res: any) => {
      if(res.status === 200)
      {
        this.data = res.data.joinedTryouts;
        this.totalPlayed = res.data.total;
        if(this.data.length > 0) {
          let self = this;
          this.data.forEach(function(item: any, key: any) {
           // for(let i=1; i<=5; i++){
              var d = new Date(item.startDate);
              var dayName = self.days[d.getDay()];
              item.dayName = dayName;
              let options: any = {};
              options.floor = 0;
              options.ceil = item.playersRequired;
              options.disabled= true;
              item.options = options;
              self.past.push(item);
            //}
          });
        }
        //console.log('this.past', this.past)
      }
    },
    (error) => {
    });
  }
}
