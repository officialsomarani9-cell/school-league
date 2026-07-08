import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GuestRoundInfoComponent } from './guest-round-info.component';

describe('GuestRoundInfoComponent', () => {
  let component: GuestRoundInfoComponent;
  let fixture: ComponentFixture<GuestRoundInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GuestRoundInfoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuestRoundInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
