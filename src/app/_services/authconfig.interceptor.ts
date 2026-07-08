/*import { Injectable } from "@angular/core";
import { HttpInterceptor, HttpRequest, HttpHandler } from "@angular/common/http";
import { AuthService } from "./auth.service";
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
    constructor(private authService: AuthService) { }
    intercept(req: HttpRequest<any>, next: HttpHandler) {
        const authToken = this.authService.getToken();
        req = req.clone({
            setHeaders: {
                Authorization: "Bearer " + authToken
            }
        });
        return next.handle(req);
    }
}

*/
import { Injectable } from "@angular/core";
//import { HttpInterceptor, HttpRequest, HttpHandler } from "@angular/common/http";
import { HttpRequest, HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuthService } from "./auth.service";
import { StorageService } from './storage.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
    constructor(private api: AuthService,
        private storageService: StorageService,) { }
    intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        //intercept(req: HttpRequest<any>, next: HttpHandler) {
        // Forcefully get token - ensure it's always retrieved, especially for individual players
        let authToken = this.api.getToken();

        // If token is undefined or null, try to get it directly from storage as fallback
        if (!authToken || authToken === 'undefined' || authToken === 'null') {
            const user = this.storageService.getUser();
            authToken = user?.accessToken || user?.token || null;

            // Log warning if still no token found (for debugging individual player issues)
            if (!authToken) {
                console.warn('AuthInterceptor: No token found for request', {
                    url: req.url,
                    userExists: !!user,
                    userKeys: user ? Object.keys(user) : []
                });
            }
        }

        // Only add Authorization header if token exists
        if (authToken && authToken !== 'undefined' && authToken !== 'null') {
            req = req.clone({
                setHeaders: {
                    Authorization: `Bearer ${authToken}`
                }
            });
        }
        /*if (req.url != 'https://mahd-apis.grintafy.com/player/v1/notificationsCount') {
            this.api.loaderOn(true);
        }*/
        return next.handle(req).pipe(tap((event: HttpEvent<any>) => {
            /*if (event instanceof HttpResponse) {
                this.api.loaderOn(false);
            }*/
            setTimeout(() => {
                this.api.loaderOn(false);
            }, 1500);
        },
            (err: any) => {
                this.api.loaderOn(false);
                if (err instanceof HttpErrorResponse) {
                    if (err.error.statusCode === 401) {
                        let obj: any = {};
                        //this.userService.userSignOut();
                        this.api.clearStorage();
                    } else {
                        // Skip showing toast for getGuestProfile endpoint - component handles it
                        // Skip showing toast for verifyOTP endpoint - component handles it to prevent duplicates
                        // Skip showing toast for individual/v1/player (add/edit player) - popup shows error once
                        const url = err.url || '';
                        const isGuestProfileEndpoint = url.includes('/guest/v1/getProfile') ||
                            url.includes('guest/v1/getProfile') ||
                            url.includes('getGuestProfile') ||
                            url.includes('getProfile') && url.includes('guest');
                        const isVerifyOTPEndpoint = url.includes('verifyOTP') || url.includes('/verifyOTP');
                        const isIndividualPlayerEndpoint = url.includes('individual/v1/player');

                        if (!isGuestProfileEndpoint && !isVerifyOTPEndpoint && !isIndividualPlayerEndpoint) {
                            if (this.api.currentLanguage == 'en') {
                                this.api.toastr.error(err.error.message.en || 'Something went wrong');
                            }
                            if (this.api.currentLanguage == 'ar') {
                                this.api.toastr.error(err.error.message.ar || 'Something went wrong');
                            }
                        }
                    }
                }
            }));
    }
}