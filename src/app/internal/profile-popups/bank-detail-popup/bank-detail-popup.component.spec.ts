import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BankDetailPopupComponent } from './bank-detail-popup.component';

describe('BankDetailPopupComponent', () => {
  let component: BankDetailPopupComponent;
  let fixture: ComponentFixture<BankDetailPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ BankDetailPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BankDetailPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
