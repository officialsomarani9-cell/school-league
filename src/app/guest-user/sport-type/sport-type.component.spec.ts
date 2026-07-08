import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SportTypeComponent } from './sport-type.component';

describe('SportTypeComponent', () => {
  let component: SportTypeComponent;
  let fixture: ComponentFixture<SportTypeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SportTypeComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SportTypeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
