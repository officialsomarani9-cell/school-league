import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';

@Component({
  selector: 'app-individual-player-sports-contracts',
  templateUrl: './sports-contracts.component.html',
  styleUrls: ['./sports-contracts.component.css']
})
export class IndividualPlayerSportsContractsComponent implements OnInit {
  @Output() closePopup = new EventEmitter<void>();
  @Output() action = new EventEmitter<string>();

  constructor(
    public api: AuthService
  ) { }

  ngOnInit(): void {
    // Component initialization
  }

  onClose(): void {
    this.closePopup.emit();
  }

  onAction(actionType: string): void {
    this.action.emit(actionType);
  }
}

