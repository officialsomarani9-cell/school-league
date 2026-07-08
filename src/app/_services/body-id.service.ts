// body-id.service.ts
import { Injectable } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class BodyIdService {

  constructor(private router: Router) {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(() => this.router.url.split('/').slice(1))
    ).subscribe((segments: string[]) => {
      const routeName = segments.join('-');
      let routeNameArr = routeName.split('-');
      this.updateBodyId(routeNameArr[0]);
    });
  }

  private updateBodyId(id: string): void {
    document.body.id = id;
  }
}
