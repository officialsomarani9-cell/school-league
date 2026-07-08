import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeamPlayersPopupComponent } from './team-players-popup.component';

describe('TeamPlayersPopupComponent', () => {
  let component: TeamPlayersPopupComponent;
  let fixture: ComponentFixture<TeamPlayersPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TeamPlayersPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TeamPlayersPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
