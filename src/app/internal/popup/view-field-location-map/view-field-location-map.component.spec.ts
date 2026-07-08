import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewFieldLocationMapComponent } from './view-field-location-map.component';

describe('ViewFieldLocationMapComponent', () => {
  let component: ViewFieldLocationMapComponent;
  let fixture: ComponentFixture<ViewFieldLocationMapComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ViewFieldLocationMapComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewFieldLocationMapComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
