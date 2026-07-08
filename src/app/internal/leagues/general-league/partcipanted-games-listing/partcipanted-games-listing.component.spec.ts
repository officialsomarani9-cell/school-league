import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PartcipantedGamesListingComponent } from './partcipanted-games-listing.component';

describe('PartcipantedGamesListingComponent', () => {
  let component: PartcipantedGamesListingComponent;
  let fixture: ComponentFixture<PartcipantedGamesListingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PartcipantedGamesListingComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PartcipantedGamesListingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
