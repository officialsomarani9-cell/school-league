import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';

@Component({
  selector: 'app-individual-player',
  templateUrl: './individual-player.component.html',
  styleUrls: ['./individual-player.component.css']
})
export class IndividualPlayerComponent implements OnInit {
  loading: false;
  subscription: Subscription;
  
  constructor( 
    private cdref: ChangeDetectorRef,
    public api: AuthService,
    private storageService: StorageService
  ) {
    
  }

  ngOnInit(): void {
    if (this.api.isLoggedIn) {
      this.api.syncSportTypeFromUser(this.storageService.getUser());
    }
  }

  ngAfterContentChecked() {
    this.subscription = this.api.loaderStatus.subscribe(status => {
        this.loading = status;
      });
    this.cdref.detectChanges();
  }

}

