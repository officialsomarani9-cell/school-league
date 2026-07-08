import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatStepper } from '@angular/material/stepper';
import { AuthService } from '../../../_services/auth.service';

@Component({
  selector: 'app-individual-player-team-player-stepper',
  templateUrl: './team-player-stepper.component.html',
  styleUrls: ['./team-player-stepper.component.css'],
})
export class IndividualPlayerTeamPlayerStepperComponent {
  /** Role for inner add-player popup when used in step 2. Defaults to addNewPlayer. */
  @Input() role: string = 'addNewPlayer';
  /** Player id when editing – used to prefill both steps from getPlayerDetail. */
  @Input() recievedPlayerId: any = null;

  /** Bubble up events from inner add-player popup so parent list refresh stays unchanged. */
  @Output() playerAddedOrEdited = new EventEmitter<any>();
  @Output() finalSubmit = new EventEmitter<any>();

  /** Values selected in team step, passed down to player step header bar. */
  registrationSelections:
    | {
        sportType: string;
        sportTypeId?: string;
        educationLevel: string;
        educationLevelId?: string;
        educationLevelIcon?: string;
        teamName: string;
        weight?: string;
        sportName?: string;
      }
    | null = null;

  constructor(public api: AuthService) {}

  /**
   * Handler for team-registration "Continue to player registration".
   * Stores selections locally and advances the stepper to player step.
   */
  onContinueWithSelections(
    selections: {
      sportType: string;
      sportTypeId?: string;
      educationLevel: string;
      educationLevelId?: string;
      educationLevelIcon?: string;
      teamName: string;
      weight?: string;
      sportName?: string;
    },
    stepper: MatStepper
  ): void {
    if (!selections) return;
    this.registrationSelections = selections;
    // Move to player registration step without closing the modal.
    if (stepper) {
      stepper.next();
    }
  }

  /** Forward inner add-player event to parent. */
  onPlayerAddedOrEdited(event: any): void {
    this.playerAddedOrEdited.emit(event);
  }

  /** Forward final submit event to parent (for existing response handling). */
  onFinalSubmit(event: any): void {
    this.finalSubmit.emit(event);
  }

  /** Close entire popup from header if needed. */
  close(): void {
    this.api.hideModal();
  }
}

