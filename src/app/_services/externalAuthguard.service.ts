import {Injectable} from '@angular/core';
import {Router, CanActivate, CanDeactivate, ActivatedRoute, ActivatedRouteSnapshot, RouterStateSnapshot} from '@angular/router';
import {Observable, of} from 'rxjs';
import {map, catchError} from 'rxjs/operators';
import { AuthService } from '../_services/auth.service';
import { StorageService } from './storage.service';

export interface CanComponentDeactivate {
    canDeactivate: () => Observable<boolean> | Promise<boolean> | boolean;
}

@Injectable()
export class ExternalAuthguardService implements CanActivate, CanDeactivate<CanComponentDeactivate> {
    constructor(
        private api: AuthService,
        public router: Router,
        private storageService: StorageService
    ) {
    }

    canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<boolean> | boolean {
        // Check if this is the createPassword route and user is already logged in
        if (route.routeConfig?.path?.includes('createPassword') && this.storageService.isLoggedIn()) {
            // const message = this.api.currentLanguage == 'en' 
            //     ? 'A user is already logged in. Please logout first before creating a new password.' 
            //     : 'المستخدم مسجل الدخول بالفعل. يرجى تسجيل الخروج أولاً قبل إنشاء كلمة مرور جديدة.';
            // console.log(message);
            
            // Call logout API and clear storage, then allow navigation
            let obj: any = {};
            return this.api.getData(this.api.apiUrl.logout, obj).pipe(
                map((res: any) => {
                    // Clear storage manually (without navigation)
                    this.storageService.removeItem('auth-user');
                    // Allow navigation to proceed
                    return true;
                }),
                catchError((error) => {
                    // Even if logout API fails, clear storage and allow navigation
                    this.storageService.removeItem('auth-user');
                    return of(true);
                })
            );
        }
        
        if (!this.isAuthenticated()) {
            return true;
        }
        if (this.api.ensureAuthenticatedHomeRoute(state.url)) {
          return false;
        }
        const user = this.storageService.getUser();
        void this.router.navigate(this.api.resolveAuthenticatedHomeRoute(user), { replaceUrl: true });
        return false;
    }

    canDeactivate(component: CanComponentDeactivate) {
        return component.canDeactivate ? component.canDeactivate() : true;
    }

    isAuthenticated(): boolean {
        const token = this.api.getToken();
        return !!token;
    }
}
