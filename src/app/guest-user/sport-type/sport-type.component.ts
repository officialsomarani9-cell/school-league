import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from 'src/app/_services/auth.service';
import { LeagueScopeService } from 'src/app/_services/league-scope.service';
import { StorageService } from 'src/app/_services/storage.service';
declare var jQuery: any;
@Component({
  selector: 'app-sport-type',
  templateUrl: './sport-type.component.html',
  styleUrls: ['./sport-type.component.css']
})
export class SportTypeComponent {
  page: any = '';
  sportType: string = 'football';
  hoveredCard: string | null = null;


  constructor(public api: AuthService,

    private storageService: StorageService,

    ) {

  
  }

  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type');
  }

  refreshLeagueScopeData(): void {
  }

  goTo(page: any, sportType: any) {
    // this.api.navigate(page, sportType);
    jQuery('body').attr('sport', sportType);
    this.storageService.setItem('type', sportType);
    this.sportType = sportType;
    this.api.navigate('/guestUser')
  }

  // Helper method to check if a sport type is enabled
  isSportTypeEnabled(sportType: string) {

  }
}
