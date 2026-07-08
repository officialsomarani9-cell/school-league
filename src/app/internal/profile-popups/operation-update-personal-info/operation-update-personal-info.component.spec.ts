import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OperationUpdatePersonalInfoComponent } from './operation-update-personal-info.component';

describe('OperationUpdatePersonalInfoComponent', () => {
  let component: OperationUpdatePersonalInfoComponent;
  let fixture: ComponentFixture<OperationUpdatePersonalInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ OperationUpdatePersonalInfoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OperationUpdatePersonalInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

