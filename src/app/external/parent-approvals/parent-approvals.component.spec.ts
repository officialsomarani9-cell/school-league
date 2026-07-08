import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ParentApprovalsComponent } from './parent-approvals.component';

describe('ParentApprovalsComponent', () => {
  let component: ParentApprovalsComponent;
  let fixture: ComponentFixture<ParentApprovalsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ParentApprovalsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ParentApprovalsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
