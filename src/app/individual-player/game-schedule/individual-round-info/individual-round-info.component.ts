import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { StorageService } from '../../../_services/storage.service';

@Component({
  selector: 'app-individual-round-info',
  templateUrl: './individual-round-info.component.html',
  styleUrls: ['./individual-round-info.component.css']
})
export class IndividualRoundInfoComponent implements OnInit, OnChanges {
  @Input() allData: any[] = [];
  @Input() activeRoundId: string | null = null;
  @Output() roundChanged = new EventEmitter<{ roundId: string; index: number }>();

  isActiveTabId: string | null = null;
  constructor(private storageService: StorageService) {}

  ngOnInit(): void {
    this.isActiveTabId = this.activeRoundId;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['activeRoundId']) {
      this.isActiveTabId = this.activeRoundId;
    }

    const allDataChange = changes['allData'];
    if (allDataChange && this.allData?.length > 0) {
      const firstRound = this.allData[0];
      const effectiveRoundId = this.activeRoundId || firstRound?._id || null;
      this.isActiveTabId = effectiveRoundId;
      if (effectiveRoundId) {
        this.storageService.setItem('round_id', effectiveRoundId);
        this.storageService.setItem('groupId', effectiveRoundId);
        this.storageService.setItem('roundId', effectiveRoundId);
      }
    }
  }

  getroundDetail(roundId: string, index: number): void {
    this.isActiveTabId = roundId;
    this.storageService.setItem('round_id', roundId);
    this.storageService.setItem('groupId', roundId);
    this.storageService.setItem('roundId', roundId);
    this.storageService.setItem('qualifiedindex', `${index + 2}`);
    this.roundChanged.emit({ roundId, index });
  }

  get totalRounds(): number {
    return Array.isArray(this.allData) ? this.allData.length : 0;
  }

  getRoundDisplayName(round: any, index: number): string {
    const raw = String(round?.roundName || round?.name || '').trim();
    const upper = raw.toUpperCase();

    // Map common API labels to existing LEAGUE translation keys.
    if (upper === 'QUARTER FINAL' || upper === 'QUARTERFINAL' || upper === 'Q_FINAL') return 'LEAGUE.Q_FINAL';
    if (upper === 'SEMI FINAL' || upper === 'SEMIFINAL' || upper === 'S_FINAL') return 'LEAGUE.S_FINAL';
    if (upper === 'FINAL') return 'LEAGUE.FINAL';

    if (raw) return raw;
    // Let template fall back to "LEAGUE.ROUND {n}" translation.
    return '';
  }
}

