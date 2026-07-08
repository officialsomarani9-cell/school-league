import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MyActivitesComponent } from './my-activites.component';

describe('MyActivitesComponent', () => {
  let component: MyActivitesComponent;
  let fixture: ComponentFixture<MyActivitesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ MyActivitesComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MyActivitesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
