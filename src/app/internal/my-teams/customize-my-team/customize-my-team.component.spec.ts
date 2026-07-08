import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CustomizeMyTeamComponent } from './customize-my-team.component';

describe('CustomizeMyTeamComponent', () => {
  let component: CustomizeMyTeamComponent;
  let fixture: ComponentFixture<CustomizeMyTeamComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CustomizeMyTeamComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CustomizeMyTeamComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
