import { Component } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';

@Component({
  selector: 'app-delete-my-account',
  templateUrl: './delete-my-account.component.html',
  styleUrls: ['./delete-my-account.component.css']
})
export class DeleteMyAccountComponent {
  constructor(
    public api: AuthService,){}
  openDeleteTypeModel(sportsPopup){
    this.api.showModal(sportsPopup,'dialog-centered',true)
  }

}
