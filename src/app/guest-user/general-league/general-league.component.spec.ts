import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GuestGeneralLeagueComponent } from './general-league.component';

describe('GuestGeneralLeagueComponent', () => {
  let component: GuestGeneralLeagueComponent;
  let fixture: ComponentFixture<GuestGeneralLeagueComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ GuestGeneralLeagueComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuestGeneralLeagueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
