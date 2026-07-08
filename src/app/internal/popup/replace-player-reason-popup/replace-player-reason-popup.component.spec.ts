import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReplacePlayerReasonPopupComponent } from './replace-player-reason-popup.component';

describe('ReplacePlayerReasonPopupComponent', () => {
  let component: ReplacePlayerReasonPopupComponent;
  let fixture: ComponentFixture<ReplacePlayerReasonPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ReplacePlayerReasonPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReplacePlayerReasonPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
