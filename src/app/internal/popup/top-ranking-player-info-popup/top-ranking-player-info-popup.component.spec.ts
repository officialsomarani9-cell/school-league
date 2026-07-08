import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TopRankingPlayerInfoPopupComponent } from './top-ranking-player-info-popup.component';

describe('TopRankingPlayerInfoPopupComponent', () => {
  let component: TopRankingPlayerInfoPopupComponent;
  let fixture: ComponentFixture<TopRankingPlayerInfoPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TopRankingPlayerInfoPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TopRankingPlayerInfoPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
