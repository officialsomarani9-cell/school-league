import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SportTypePopupComponent } from './sport-type-popup.component';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

describe('SportTypePopupComponent', () => {
  let component: SportTypePopupComponent;
  let fixture: ComponentFixture<SportTypePopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SportTypePopupComponent ],
      providers: [
        { provide: AuthService, useValue: { currentLanguage: 'en', constants: {}, getData: () => ({ subscribe: () => {} }) } },
        { provide: StorageService, useValue: { getUser: () => ({ officeId: { _id: 'oid' }, subEducationAdminId: null }) } }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SportTypePopupComponent);
    component = fixture.componentInstance;
    component.userData = {};
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('showBallSports', () => {
    it('should be true when sportType is football (ball sports + taekwondo/athletic show)', () => {
      component.userData = { sportType: ['football'] };
      expect(component.showBallSports).toBe(true);
    });

    it('should be true when sportType includes handball, basketball, or volleyball', () => {
      component.userData = { sportType: ['handball'] };
      expect(component.showBallSports).toBe(true);
      component.userData = { sportType: ['basketball'] };
      expect(component.showBallSports).toBe(true);
      component.userData = { sportType: ['volleyball'] };
      expect(component.showBallSports).toBe(true);
    });

    it('should be false when sportType is only taekwondo or athletic', () => {
      component.userData = { sportType: ['taekwondo'] };
      expect(component.showBallSports).toBe(false);
      component.userData = { sportType: ['athletic'] };
      expect(component.showBallSports).toBe(false);
    });

    it('should be true when sportType is empty (new user)', () => {
      component.userData = { sportType: [] };
      expect(component.showBallSports).toBe(true);
    });
  });

  describe('showIndividualSports', () => {
    it('should be true when sportType is football (taekwondo and athletic also show)', () => {
      component.userData = { sportType: ['football'] };
      expect(component.showIndividualSports).toBe(true);
    });

    it('should be true when sportType is taekwondo or athletic', () => {
      component.userData = { sportType: ['taekwondo'] };
      expect(component.showIndividualSports).toBe(true);
      component.userData = { sportType: ['athletic'] };
      expect(component.showIndividualSports).toBe(true);
    });

    it('should be false when sportType is empty', () => {
      component.userData = { sportType: [] };
      expect(component.showIndividualSports).toBe(false);
    });
  });
});
