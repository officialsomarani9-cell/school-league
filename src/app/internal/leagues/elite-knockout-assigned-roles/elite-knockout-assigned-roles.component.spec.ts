import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EliteKnockoutAssignedRolesComponent } from './elite-knockout-assigned-roles.component';

describe('EliteKnockoutAssignedRolesComponent', () => {
  let component: EliteKnockoutAssignedRolesComponent;
  let fixture: ComponentFixture<EliteKnockoutAssignedRolesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EliteKnockoutAssignedRolesComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EliteKnockoutAssignedRolesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
