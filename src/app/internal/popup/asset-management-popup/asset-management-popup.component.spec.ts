import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AssetManagementPopupComponent } from './asset-management-popup.component';

describe('AssetManagementPopupComponent', () => {
  let component: AssetManagementPopupComponent;
  let fixture: ComponentFixture<AssetManagementPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AssetManagementPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AssetManagementPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
