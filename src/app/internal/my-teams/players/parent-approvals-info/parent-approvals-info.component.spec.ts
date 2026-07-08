import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ParentApprovalsInfoComponent } from './parent-approvals-info.component';

describe('ParentApprovalsInfoComponent', () => {
  let component: ParentApprovalsInfoComponent;
  let fixture: ComponentFixture<ParentApprovalsInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ParentApprovalsInfoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ParentApprovalsInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
