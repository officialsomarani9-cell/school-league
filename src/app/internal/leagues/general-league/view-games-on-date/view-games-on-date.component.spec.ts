import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewGamesOnDateComponent } from './view-games-on-date.component';

describe('ViewGamesOnDateComponent', () => {
  let component: ViewGamesOnDateComponent;
  let fixture: ComponentFixture<ViewGamesOnDateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ViewGamesOnDateComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewGamesOnDateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
