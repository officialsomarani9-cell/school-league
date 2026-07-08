import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoundMatchWinnerTeamInfoComponent } from './round-match-winner-team-info.component';

describe('RoundMatchWinnerTeamInfoComponent', () => {
  let component: RoundMatchWinnerTeamInfoComponent;
  let fixture: ComponentFixture<RoundMatchWinnerTeamInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RoundMatchWinnerTeamInfoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RoundMatchWinnerTeamInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
