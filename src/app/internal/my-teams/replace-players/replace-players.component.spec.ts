import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReplacePlayersComponent } from './replace-players.component';

describe('ReplacePlayersComponent', () => {
  let component: ReplacePlayersComponent;
  let fixture: ComponentFixture<ReplacePlayersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ReplacePlayersComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReplacePlayersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
