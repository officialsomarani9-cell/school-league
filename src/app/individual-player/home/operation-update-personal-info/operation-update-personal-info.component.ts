import { Component, OnInit, OnDestroy, OnChanges, SimpleChanges, Input, Output, EventEmitter } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';

@Component({
  selector: 'app-individual-player-operation-update-personal-info',
  templateUrl: './operation-update-personal-info.component.html',
  styleUrls: ['./operation-update-personal-info.component.css']
})
export class IndividualPlayerOperationUpdatePersonalInfoComponent implements OnInit, OnDestroy, OnChanges {
  @Input() showContractPopup: boolean = false;
  @Input() showPlayGroundDetailsPopup: boolean = false;
  @Output() closePopup = new EventEmitter<void>();
  @Output() updatePersonalInfo = new EventEmitter<void>();
  @Output() contractSubmit = new EventEmitter<any>();

  /** Current sport type from storage (e.g. football, handball, basketball, volleyball, athletic, taekwondo). */
  sportType: string = 'football';
  showPersonalInfoPopup: boolean = false;
  private originalHideModal: () => void;
  private isModalOverridden: boolean = false;

  /** Athletics/Taekwondo use personal-information-individual-popup; regular sports use personal-information-popup. */
  isAthleticOrTaekwondo(): boolean {
    const st = (this.sportType || '').toLowerCase();
    return st === 'athletic' || st === 'taekwondo';
  }

  constructor(
    public api: AuthService,
    private storageService: StorageService
  ) { }

  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type') || 'football';
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Handle changes if needed
  }

  ngOnDestroy(): void {
    this.restoreHideModal();
  }

  onClose(): void {
    this.restoreHideModal();
    this.closePopup.emit();
  }

  onUpdatePersonalInfo(): void {
    this.showPersonalInfoPopup = true;
    this.overrideHideModal();
  }

  overrideHideModal(): void {
    if (this.isModalOverridden) {
      return;
    }

    if (this.api && typeof this.api.hideModal === 'function') {
      this.originalHideModal = this.api.hideModal.bind(this.api);
      this.api.hideModal = () => {
        this.showPersonalInfoPopup = false;
        this.restoreHideModal();
        if (this.originalHideModal) {
          this.originalHideModal();
        }
      };
      this.isModalOverridden = true;
    }
  }

  restoreHideModal(): void {
    if (this.isModalOverridden && this.originalHideModal && this.api) {
      this.api.hideModal = this.originalHideModal;
      this.isModalOverridden = false;
    }
  }

  afterPersonalInfoSubmit(event: any): void {
    this.showPersonalInfoPopup = false;
    this.restoreHideModal();
    this.updatePersonalInfo.emit();
  }

  onContractSubmit(event: any): void {
    this.contractSubmit.emit(event);
  }
}

