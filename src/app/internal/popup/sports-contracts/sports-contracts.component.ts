import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';

@Component({
  selector: 'app-sports-contracts',
  templateUrl: './sports-contracts.component.html',
  styleUrls: ['./sports-contracts.component.css']
})
export class SportsContractsComponent implements OnInit {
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

  // Method to handle any actions within the popup
  onAction(actionType: string): void {
    this.action.emit(actionType);
  }
}
