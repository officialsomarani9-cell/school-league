import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GeneralLeagueComponent } from './general-league.component';

describe('GeneralLeagueComponent', () => {
  let component: GeneralLeagueComponent;
  let fixture: ComponentFixture<GeneralLeagueComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GeneralLeagueComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GeneralLeagueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
