import { Component } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
@Component({
  selector: 'app-view-detail',
  templateUrl: './view-detail.component.html',
  styleUrls: ['./view-detail.component.css']
})
export class ViewDetailComponent {
  constructor(
    public api: AuthService,
  ) {
  }
}
