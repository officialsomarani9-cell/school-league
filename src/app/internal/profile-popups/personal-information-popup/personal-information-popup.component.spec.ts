import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PersonalInformationPopupComponent } from './personal-information-popup.component';

describe('PersonalInformationPopupComponent', () => {
  let component: PersonalInformationPopupComponent;
  let fixture: ComponentFixture<PersonalInformationPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PersonalInformationPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PersonalInformationPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
