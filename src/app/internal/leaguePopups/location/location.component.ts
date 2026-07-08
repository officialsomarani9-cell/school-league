import { Component } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
@Component({
  selector: 'app-location',
  templateUrl: './location.component.html',
  styleUrls: ['./location.component.css']
})
export class LocationComponent {
  constructor(
    public api: AuthService,
  ) {
  }
}
