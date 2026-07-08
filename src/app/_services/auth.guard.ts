import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, 
UrlTree, CanActivate, Router, CanDeactivate } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../_services/auth.service';
export interface CanComponentDeactivate {
    canDeactivate: () => Observable<boolean> | Promise<boolean> | boolean;
}
@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate, CanDeactivate<CanComponentDeactivate> {
  constructor(
    public api: AuthService,
    public router: Router
  ) { }
  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean> | Promise<boolean> | boolean {
    // Check if user is logged in with valid token
    if (this.api.isLoggedIn !== true) {
      //window.alert("Access not allowed!");
      // Navigate to login and prevent route activation
      this.router.navigate(['login']);
      return false; // CRITICAL: Return false to prevent route activation
    }

    const url = state?.url || '';
    const isIndividualPlayerRoute = url.includes('/individual-player');
    this.api.syncSportTypeFromUser();

    if (!isIndividualPlayerRoute && this.api.shouldUseIndividualPlayerApp()) {
      void this.router.navigate(this.api.resolveAuthenticatedHomeRoute());
      return false;
    }

    return true; // User is logged in, allow route activation
  }

  canDeactivate(component: CanComponentDeactivate) {
      //console.log(component);
      return component.canDeactivate ? component.canDeactivate() : true;
  }
}

