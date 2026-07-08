import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ParticipantsTeamsPopupComponent } from './participants-teams-popup.component';

describe('ParticipantsTeamsPopupComponent', () => {
  let component: ParticipantsTeamsPopupComponent;
  let fixture: ComponentFixture<ParticipantsTeamsPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ParticipantsTeamsPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ParticipantsTeamsPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
