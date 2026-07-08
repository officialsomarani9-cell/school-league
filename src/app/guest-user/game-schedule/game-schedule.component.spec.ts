import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GuestGameScheduleComponent } from './game-schedule.component';

describe('GuestGameScheduleComponent', () => {
  let component: GuestGameScheduleComponent;
  let fixture: ComponentFixture<GuestGameScheduleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GuestGameScheduleComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuestGameScheduleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
