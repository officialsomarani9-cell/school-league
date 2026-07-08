import { Component, OnInit, ViewChild } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-thank-you',
  templateUrl: './thank-you.component.html',
  styleUrls: ['./thank-you.component.css']
})
export class ThankYouComponent {
  sportType: string = 'football';
  uid: any;
  constructor(
    public api: AuthService,
    private storageService: StorageService,
    public translate: TranslateService
    ) {
    /*let regID = this.storageService.getItem('regID');
    this.uid = regID != null ? regID : '';*/
  }
  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type');
  }
  nextClick() {
    //this.storageService.removeItem('regID');
    this.api.navigate('/login');
  }
}
