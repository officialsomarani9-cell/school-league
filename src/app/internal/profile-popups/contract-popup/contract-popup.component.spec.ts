import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContractPopupComponent } from './contract-popup.component';

describe('ContractPopupComponent', () => {
  let component: ContractPopupComponent;
  let fixture: ComponentFixture<ContractPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ContractPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ContractPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
