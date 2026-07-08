import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GuestRoundMatchWinnerTeamInfoComponent } from './round-match-winner-team-info.component';

describe('GuestRoundMatchWinnerTeamInfoComponent', () => {
  let component: GuestRoundMatchWinnerTeamInfoComponent;
  let fixture: ComponentFixture<GuestRoundMatchWinnerTeamInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GuestRoundMatchWinnerTeamInfoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuestRoundMatchWinnerTeamInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
