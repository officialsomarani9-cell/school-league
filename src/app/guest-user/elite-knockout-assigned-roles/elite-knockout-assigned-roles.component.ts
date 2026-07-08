import { Component, Input } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';

@Component({
  selector: 'app-guest-elite-knockout-assigned-roles',
  templateUrl: './elite-knockout-assigned-roles.component.html',
  styleUrls: ['./elite-knockout-assigned-roles.component.css']
})
export class GuestEliteKnockoutAssignedRolesComponent {
  @Input() infoData: any = [];
  otherRoles: any;
  matchComm: any;
  @Input() page: any;
  user: any;

  constructor(
    public api: AuthService,
    public storageService: StorageService
  ) {
    this.user = this.storageService.getUser();
  }

  ngOnInit() {
    this.otherRoles = this.infoData?.match_commissioner_referee;
    this.matchComm = this.infoData;
  }
}
