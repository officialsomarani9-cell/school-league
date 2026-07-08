import { StorageService } from './../../_services/storage.service';
import { Component, Input, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent implements OnInit {

  @Input() sportType?: string;   // optional input

  constructor(
    public activatedRoute: ActivatedRoute,
    private storageService: StorageService
  ) { }

  ngOnInit() {

    // 1️⃣ Parent Input takes highest priority
    if (!this.sportType) {
      // 2️⃣ Next priority: Route param
      const routeType = this.activatedRoute.snapshot.params['type'];
      if (routeType) {
        this.sportType = routeType;
      } else {
        // 3️⃣ Lowest priority: Storage
        const storedType = this.storageService.getItem('type');
        if (storedType) {
          this.sportType = storedType;
        }
      }
    }
  }

}
