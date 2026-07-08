import { Component } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';

@Component({
  selector: 'app-welcome',
  templateUrl: './welcome.component.html',
  styleUrls: ['./welcome.component.css']
})
export class WelcomeComponent {

  constructor(
    public api: AuthService,
    private storageService: StorageService
    ) {}

  ngOnInit()
  {
    setTimeout(() => {
      this.api.navigate('onboarding');
    }, 2000);
  }

}
