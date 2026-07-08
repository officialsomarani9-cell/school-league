import { Component, EventEmitter, Output } from '@angular/core';

/**
 * Taekwondo/athletic personal information popup for profile display and edit.
 * Wraps PersonalInformationPopupComponent with isTaekwondoAthleticMode=true so all
 * taekwondo/athletic-specific logic (education levels by gender, sub edu hidden, etc.)
 * runs. Regular process continues to use app-personal-information-popup directly.
 */
@Component({
  selector: 'app-personal-information-individual-popup',
  templateUrl: './personal-information-individual-popup.component.html',
  styleUrls: ['./personal-information-individual-popup.component.css'],
})
export class PersonalInformationIndividualPopupComponent {
  @Output() afterSubmit = new EventEmitter<any>();

  /** Force taekwondo/athletic mode in the underlying popup (lists API educationLevel, gender-based, etc.) */
  readonly isTaekwondoAthleticMode = true;

  onAfterSubmit(event: any): void {
    this.afterSubmit.emit(event);
  }
}
