import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GuestEliteKnockoutAssignedRolesComponent } from './elite-knockout-assigned-roles.component';

describe('GuestEliteKnockoutAssignedRolesComponent', () => {
  let component: GuestEliteKnockoutAssignedRolesComponent;
  let fixture: ComponentFixture<GuestEliteKnockoutAssignedRolesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GuestEliteKnockoutAssignedRolesComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuestEliteKnockoutAssignedRolesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
