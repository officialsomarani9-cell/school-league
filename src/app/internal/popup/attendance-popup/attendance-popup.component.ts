import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, EventEmitter, Input, Output } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
import { MapsAPILoader } from '@agm/core';

@Component({
  selector: 'app-attendance-popup',
  templateUrl: './attendance-popup.component.html',
  styleUrls: ['./attendance-popup.component.css']
})
export class AttendancePopupComponent implements AfterViewInit {
  @Input() teamMatchesId: any
  popUpData: any;
  currentDate = new Date()
  @Input() location: any = [];
  @Input() fieldInfo: any;
  @Output() onSuccess: EventEmitter<any> = new EventEmitter()
  public iconUrl = "assets/images/logo1.svg";

  /** Map marker icon: use default (football) logo for all sports. */
  getMapMarkerIconUrl(): string {
    return this.iconUrl;
  }
  title: string = 'AGM project';
  zoom: number = 8;
  address: string = '';
  geoCoder;
  lat: any;
  lng: any;
  constructor(public api: AuthService, private datePipe: DatePipe, private mapsAPILoader: MapsAPILoader, private storageService: StorageService) {
  }
  ngAfterViewInit(): void {
    this.mapsAPILoader.load().then(() => {
     this.setCurrentLocation();
      this.geoCoder = new google.maps.Geocoder();
      
    });
    console.log('fielInfo->',this.fieldInfo);
    
    this.getRolAttendence()
  }
  getRolAttendence() {
    this.api.getData(this.api.apiUrl.userRoleAttendence, { teamMatchesId: this.teamMatchesId }).subscribe((resp) => {
      console.log("resp==>", resp);
      this.popUpData = Object.keys(resp.data).length != 0 ? resp.data : null

    })
  }
  private setCurrentLocation() {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
         //this.destinationLocationLat = 28.679079;
    //this.destinationLocationLong = 77.069710;
    this.lat = this.fieldInfo.latitude;
    this.lng = this.fieldInfo.longitude;
        this.zoom = 1;
      });
    }
    else { }
  }
  checkIn() {
    
    if (this.location.length > 0) {
      let obj: any = {}
      obj.attendanceIn = new Date().getTime()
      obj.teamMatchesId = this.teamMatchesId
      obj.fieldId = this.fieldInfo._id
      obj.location = {
        "latitude": this.location[0].toString(),
        "longitude": this.location[1].toString()
      },
      this.api.loaderOn(true)
        this.api.postData(this.api.apiUrl.userRoleAttendence, obj).subscribe((resp) => {
          if (resp.status == 200) {
            this.api.toastr.success(this.api.currentLanguage == 'en' ? resp.message.en : resp.message.ar);
            this.api.hideModal()
            this.onSuccess.emit("success")
          }
        })
    }
  }

  checkOut() {
    if (this.location.length > 0) {
      let obj: any = {}
      obj.attendanceOut = new Date().getTime()
      obj.teamMatchesId = this.teamMatchesId
      obj.fieldId = this.fieldInfo._id
      obj.location = {
        "latitude": this.location[0].toString(),
        "longitude": this.location[1].toString()
      },
      this.api.loaderOn(true)
        this.api.postData(this.api.apiUrl.userRoleAttendence, obj).subscribe((resp) => {
          if (resp.status == 200) {
            this.onSuccess.emit("success")
            this.api.toastr.success(this.api.currentLanguage == 'en' ? resp.message.en : resp.message.ar);
            this.api.hideModal()
          }
        })
    }
  }
}
