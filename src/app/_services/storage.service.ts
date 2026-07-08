import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
const USER_KEY = 'auth-user';
const GUEST_SESSION_KEY = 'guest_user_session';
const COOKIE_EXPIRY_DAYS = 30; // Cookie expires in 30 days

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private storageSubject = new BehaviorSubject<any>(null);
  constructor() {}

  // Cookie utility methods
  private setCookie(name: string, value: string, days: number = COOKIE_EXPIRY_DAYS): void {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    const expires = `expires=${date.toUTCString()}`;
    document.cookie = `${name}=${value};${expires};path=/;SameSite=Lax`;
  }

  private getCookie(name: string): string | null {
    const nameEQ = `${name}=`;
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
  }

  private deleteCookie(name: string): void {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
  }

  public clean(): void { 
    window.localStorage.clear();
    // Clear all auth-related cookies
    this.deleteCookie(USER_KEY);
    this.deleteCookie(GUEST_SESSION_KEY);
  }

  public saveUser(user: any): void {
    const userString = JSON.stringify(user);
    window.localStorage.removeItem(USER_KEY);
    window.localStorage.setItem(USER_KEY, userString);
    // Also save to cookie for persistence across browser sessions
    this.setCookie(USER_KEY, userString, COOKIE_EXPIRY_DAYS);
  }

  public getUser(): any {
    let userString = this.getCookie(USER_KEY);
  
    // Validate cookie JSON before parsing
    if (userString) {
      try {
        // Ensure string starts with "{" and ends with "}"
        if (userString.trim().startsWith("{") && userString.trim().endsWith("}")) {
          const user = JSON.parse(userString);
  
          if (!window.localStorage.getItem(USER_KEY)) {
            window.localStorage.setItem(USER_KEY, userString);
          }
          return user;
        } else {
          // Invalid JSON → clear it
          this.deleteCookie(USER_KEY);
        }
      } catch (e) {
        console.error("Error parsing user from cookie:", e);
        this.deleteCookie(USER_KEY);  // 💥 Important
      }
    }
  
    // Fallback to localStorage
    const user = window.localStorage.getItem(USER_KEY);
    if (user) {
      try {
        const parsedUser = JSON.parse(user);
  
        if (!this.getCookie(USER_KEY)) {
          this.setCookie(USER_KEY, user, COOKIE_EXPIRY_DAYS);
        }
        return parsedUser;
      } catch (e) {
        console.error("Error parsing user from localStorage:", e);
        window.localStorage.removeItem(USER_KEY);
      }
    }
  
    return {};
  }
  

  public isLoggedIn(): boolean {
    // Check cookie first
    const cookieUser = this.getCookie(USER_KEY);
    if (cookieUser) {
      return true;
    }
    // Fallback to localStorage
    const user = window.localStorage.getItem(USER_KEY);
    if (user) {
      return true;
    }
    return false;
  }

  getItem(key: string): any {
      const item = window.localStorage.getItem(key);
      return item ? item : null;
  }

  setItem(key: string, value: string): void {
      try {
          window.localStorage.setItem(key, value);
      } catch (err) {
          //console.log(err);
      }
  }

  update(id: string, value: any): any {
        try {
            if (!value) {
                window.localStorage.removeItem(id);
            } else {
                window.localStorage.setItem(id, JSON.stringify(value));
            }
            return value;
        } catch (err) {
            //console.log(err);
        }
    }

    clear(): void {
        return window.localStorage.clear();
    }

    removeItem(id: string) {
        window.localStorage.removeItem(id);
        // Also remove from cookies if it's an auth-related key
        if (id === USER_KEY || id === GUEST_SESSION_KEY) {
          this.deleteCookie(id);
        }
    }

    // Guest session cookie methods - persist guest sessions across browser sessions
    public saveGuestSession(session: any): void {
      const sessionString = JSON.stringify(session);
      window.localStorage.setItem(GUEST_SESSION_KEY, sessionString);
      // Also save to cookie
      this.setCookie(GUEST_SESSION_KEY, sessionString, COOKIE_EXPIRY_DAYS);
    }

    public getGuestSession(): any {
      // First check cookie
      let sessionString = this.getCookie(GUEST_SESSION_KEY);
      if (sessionString) {
        try {
          const session = JSON.parse(sessionString);
          // Sync to localStorage if cookie exists but localStorage doesn't
          if (!window.localStorage.getItem(GUEST_SESSION_KEY)) {
            window.localStorage.setItem(GUEST_SESSION_KEY, sessionString);
          }
          return session;
        } catch (e) {
          console.error('Error parsing guest session from cookie:', e);
        }
      }

      // Fallback to localStorage
      const session = window.localStorage.getItem(GUEST_SESSION_KEY);
      if (session) {
        try {
          const parsedSession = JSON.parse(session);
          // Sync to cookie if localStorage exists but cookie doesn't
          if (!this.getCookie(GUEST_SESSION_KEY)) {
            this.setCookie(GUEST_SESSION_KEY, session, COOKIE_EXPIRY_DAYS);
          }
          return parsedSession;
        } catch (e) {
          console.error('Error parsing guest session from localStorage:', e);
        }
      }

      return null;
    }

    public removeGuestSession(): void {
      window.localStorage.removeItem(GUEST_SESSION_KEY);
      this.deleteCookie(GUEST_SESSION_KEY);
    }

    getValueObservable() {
      return this.storageSubject.asObservable();
    }

}