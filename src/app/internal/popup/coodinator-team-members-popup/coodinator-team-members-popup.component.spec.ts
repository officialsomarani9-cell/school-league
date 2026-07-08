import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CoodinatorTeamMembersPopupComponent } from './coodinator-team-members-popup.component';

describe('CoodinatorTeamMembersPopupComponent', () => {
  let component: CoodinatorTeamMembersPopupComponent;
  let fixture: ComponentFixture<CoodinatorTeamMembersPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CoodinatorTeamMembersPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CoodinatorTeamMembersPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
