import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeagueBannerComponent } from './league-banner.component';

describe('LeagueBannerComponent', () => {
  let component: LeagueBannerComponent;
  let fixture: ComponentFixture<LeagueBannerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ LeagueBannerComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LeagueBannerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
