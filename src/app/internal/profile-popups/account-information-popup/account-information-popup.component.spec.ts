import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccountInformationPopupComponent } from './account-information-popup.component';

describe('AccountInformationPopupComponent', () => {
  let component: AccountInformationPopupComponent;
  let fixture: ComponentFixture<AccountInformationPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AccountInformationPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AccountInformationPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
