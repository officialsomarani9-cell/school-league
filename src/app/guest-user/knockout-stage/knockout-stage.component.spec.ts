import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GuestKnockoutStageComponent } from './knockout-stage.component';

describe('GuestKnockoutStageComponent', () => {
  let component: GuestKnockoutStageComponent;
  let fixture: ComponentFixture<GuestKnockoutStageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GuestKnockoutStageComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuestKnockoutStageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
