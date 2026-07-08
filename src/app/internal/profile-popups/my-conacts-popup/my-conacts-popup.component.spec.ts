import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MyConactsPopupComponent } from './my-conacts-popup.component';

describe('MyConactsPopupComponent', () => {
  let component: MyConactsPopupComponent;
  let fixture: ComponentFixture<MyConactsPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ MyConactsPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MyConactsPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
