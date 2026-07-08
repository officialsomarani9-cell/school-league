import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PersonalInformationIndividualPopupComponent } from './personal-information-individual-popup.component';
import { NO_ERRORS_SCHEMA } from '@angular/core';

describe('PersonalInformationIndividualPopupComponent', () => {
  let component: PersonalInformationIndividualPopupComponent;
  let fixture: ComponentFixture<PersonalInformationIndividualPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PersonalInformationIndividualPopupComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(PersonalInformationIndividualPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have isTaekwondoAthleticMode true', () => {
    expect(component.isTaekwondoAthleticMode).toBe(true);
  });
});
