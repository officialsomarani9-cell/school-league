import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GuestGroupDetailComponent } from './group-detail.component';

describe('GuestGroupDetailComponent', () => {
  let component: GuestGroupDetailComponent;
  let fixture: ComponentFixture<GuestGroupDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GuestGroupDetailComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuestGroupDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
