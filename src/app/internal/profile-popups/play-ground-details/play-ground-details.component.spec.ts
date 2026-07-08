import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlayGroundDetailsComponent } from './play-ground-details.component';

describe('PlayGroundDetailsComponent', () => {
  let component: PlayGroundDetailsComponent;
  let fixture: ComponentFixture<PlayGroundDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PlayGroundDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlayGroundDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
