import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddEditReportPopupComponent } from './add-edit-report-popup.component';

describe('AddEditReportPopupComponent', () => {
  let component: AddEditReportPopupComponent;
  let fixture: ComponentFixture<AddEditReportPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AddEditReportPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddEditReportPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
