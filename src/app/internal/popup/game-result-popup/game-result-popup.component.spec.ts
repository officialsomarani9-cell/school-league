import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameResultPopupComponent } from './game-result-popup.component';

describe('GameResultPopupComponent', () => {
  let component: GameResultPopupComponent;
  let fixture: ComponentFixture<GameResultPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GameResultPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GameResultPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
