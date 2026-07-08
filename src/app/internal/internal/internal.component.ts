import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-internal',
  templateUrl: './internal.component.html',
  styleUrls: ['./internal.component.css']
})
export class InternalComponent implements OnInit {
  loading: false;
  subscription: Subscription;
  constructor( 
    private cdref: ChangeDetectorRef,
    public api: AuthService,
    private storageService: StorageService,
    private router: Router
  ) {
    
  }

  ngOnInit(): void {
    // Check if team_manager with athletic or taekwondo should use individual player components
    const currentUser = this.storageService.getUser();
    const currentSportType = this.storageService.getItem('type') || 
      (currentUser?.currentSportType) ||
      (currentUser?.sportType && Array.isArray(currentUser?.sportType) && currentUser?.sportType.length > 0 
        ? currentUser?.sportType[0] 
        : currentUser?.sportType) ||
      'football';
    
    // Regular sports that should ALWAYS use regular home page (never individual-player)
    const regularSports = ['football', 'volleyball', 'handball', 'basketball'];
    const isRegularSport = regularSports.includes(currentSportType?.toLowerCase());
    
    // For regular sports, never redirect to individual-player (stay on regular internal routes)
    if (isRegularSport) {
      return;
    }
    
    // Only check individual-player routes for athletic/taekwondo
    if (currentUser?.role === 'team_manager') {
      const individualSportTypes = ['athletic', 'taekwondo'];
      if (individualSportTypes.includes(currentSportType?.toLowerCase())) {
        // Redirect to individual player home page
        this.router.navigate(['/individual-player/home']);
        return;
      }
    }
  }

  ngAfterContentChecked() {
    this.subscription = this.api.loaderStatus.subscribe(status => {
        this.loading = status;
      });
    this.cdref.detectChanges();
 }

}
