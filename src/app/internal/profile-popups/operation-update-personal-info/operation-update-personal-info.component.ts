import { Component, OnInit, OnDestroy, OnChanges, SimpleChanges, Input, Output, EventEmitter } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-operation-update-personal-info',
  templateUrl: './operation-update-personal-info.component.html',
  styleUrls: ['./operation-update-personal-info.component.css']
})
export class OperationUpdatePersonalInfoComponent implements OnInit, OnDestroy, OnChanges {
  @Input() showContractPopup: boolean = false; // If true, show contract popup instead of personal info popup
  @Input() showPlayGroundDetailsPopup: boolean = false; // If true, show play ground details popup
  @Output() closePopup = new EventEmitter<void>();
  @Output() updatePersonalInfo = new EventEmitter<void>();
  @Output() contractSubmit = new EventEmitter<any>();

  sportType: string = 'football';
  showPersonalInfoPopup: boolean = false;
  private originalHideModal: () => void;
  private isModalOverridden: boolean = false;

  constructor(
    public api: AuthService,
    private storageService: StorageService
  ) { }

  ngOnInit(): void {
    // Get sport type from storage
    this.sportType = this.storageService.getItem('type') || 'football';
    // Store original hideModal function only if not already stored
    if (!this.originalHideModal && this.api && this.api.hideModal) {
      this.originalHideModal = this.api.hideModal.bind(this.api);
    }

    // Initialize based on showContractPopup input
    this.setupPopup();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Handle input changes
    // Note: ngOnChanges runs before ngOnInit, so we need to ensure originalHideModal is set
    if (changes['showContractPopup'] || changes['showPlayGroundDetailsPopup']) {
      // If originalHideModal is not set yet, set it first
      if (!this.originalHideModal && this.api && this.api.hideModal) {
        this.originalHideModal = this.api.hideModal.bind(this.api);
      }
      this.setupPopup();
    }
  }

  setupPopup(): void {
    // Priority: showPlayGroundDetailsPopup > showContractPopup > personal info popup
    if (this.showPlayGroundDetailsPopup) {
      this.showPersonalInfoPopup = false;
      // Override hideModal for play ground details popup
      // Ensure originalHideModal is set before overriding
      if (!this.originalHideModal && this.api && this.api.hideModal) {
        this.originalHideModal = this.api.hideModal.bind(this.api);
      }
      setTimeout(() => {
        this.overrideHideModalForPlayGround();
      }, 100);
    } else if (this.showContractPopup) {
      this.showPersonalInfoPopup = false;
      // Override hideModal for contract popup
      // Ensure originalHideModal is set before overriding
      if (!this.originalHideModal && this.api && this.api.hideModal) {
        this.originalHideModal = this.api.hideModal.bind(this.api);
      }
      setTimeout(() => {
        this.overrideHideModalForContract();
      }, 100);
    } else {
      // Default: show personal info popup
      this.showPersonalInfoPopup = true;
      // Override hideModal for personal info popup
      // Ensure originalHideModal is set before overriding
      if (!this.originalHideModal && this.api && this.api.hideModal) {
        this.originalHideModal = this.api.hideModal.bind(this.api);
      }
      this.overrideHideModal();
    }
  }

  ngOnDestroy(): void {
    // Restore original hideModal when component is destroyed
    if (this.originalHideModal) {
      this.api.hideModal = this.originalHideModal;
    }
  }

  onClose(): void {
    this.restoreHideModal();
    this.closePopup.emit();
  }

  onUpdatePersonalInfo(): void {
    // Show personal information popup
    this.showPersonalInfoPopup = true;
    // Override hideModal to also close our wrapper
    this.overrideHideModal();
  }

  overrideHideModal(): void {
    // Don't override if already overridden
    if (this.isModalOverridden) {
      return;
    }

    // Ensure we have the original before overriding
    if (!this.originalHideModal && this.api && this.api.hideModal) {
      this.originalHideModal = this.api.hideModal.bind(this.api);
    }

    // Store reference to original before overriding
    const original = this.originalHideModal;
    const self = this;

    // Override api.hideModal to close both the modal (if any) and our wrapper
    this.api.hideModal = () => {
      // Check if there's an active Bootstrap modal (like confirmation popup)
      const activeModal = document.querySelector('.modal.show');

      if (activeModal) {
        // If there's an active Bootstrap modal, only close that modal
        // Call original hideModal to close the Bootstrap modal
        if (original) {
          original();
        }
        // Don't close the wrapper popup, just close the Bootstrap modal
      } else {
        // No active Bootstrap modal, so close the wrapper popup
        // Restore original function first to prevent recursion
        self.restoreHideModal();
        // Call original hideModal
        if (original) {
          original();
        }
        // Then close our wrapper popup
        self.showPersonalInfoPopup = false;
        self.closePopup.emit();
      }
    };

    this.isModalOverridden = true;
  }

  restoreHideModal(): void {
    // Restore original hideModal function
    if (this.originalHideModal) {
      this.api.hideModal = this.originalHideModal;
      this.isModalOverridden = false;
    }
  }

  afterPersonalInfoSubmit(event: any): void {
    // After personal info update, re-fetch profile and decide whether to show contract popup
    this.restoreHideModal();
    this.evaluateContractRequirementAfterUpdate();
  }

  onPersonalInfoClose(): void {
    // When personal info popup is closed, also close this popup
    this.restoreHideModal();
    this.showPersonalInfoPopup = false;
    this.closePopup.emit();
  }

  // Contract popup methods
  onContractSubmit(event: any): void {
    // Handle contract submission
    this.restoreHideModalForContract();
    this.showPersonalInfoPopup = false;
    // Close wrapper and emit event - home component will handle checking for play ground details
    this.closePopup.emit();
    this.contractSubmit.emit(event);
  }

  overrideHideModalForContract(): void {
    // Don't override if already overridden
    if (this.isModalOverridden) {
      return;
    }

    // Ensure we have the original before overriding
    if (!this.originalHideModal && this.api && this.api.hideModal) {
      this.originalHideModal = this.api.hideModal.bind(this.api);
    }

    // Store reference to original before overriding
    const original = this.originalHideModal;
    const self = this;

    // Override api.hideModal to close both the modal (if any) and our wrapper
    this.api.hideModal = () => {
      // Check if there's an active Bootstrap modal (like confirmation popup)
      const activeModal = document.querySelector('.modal.show');

      if (activeModal) {
        // If there's an active Bootstrap modal, only close that modal
        // Call original hideModal to close the Bootstrap modal
        if (original) {
          original();
        }
        // Don't close the wrapper popup, just close the Bootstrap modal
      } else {
        // No active Bootstrap modal, so close the wrapper popup
        // Restore original function first to prevent recursion
        self.restoreHideModalForContract();
        // Call original hideModal
        if (original) {
          original();
        }
        // Then close our wrapper popup
        self.showPersonalInfoPopup = false;
        self.closePopup.emit();
      }
    };

    this.isModalOverridden = true;
  }

  restoreHideModalForContract(): void {
    // Restore original hideModal function
    if (this.originalHideModal) {
      this.api.hideModal = this.originalHideModal;
      this.isModalOverridden = false;
    }
  }

  /**
   * Fetch latest profile and open contract popup if required for current sportType
   * Conditions:
   * - operationRquirement[0].allowToUpdateProfileAtHome === false
   * - contractStatus for current sportType has isAssignedContract === false
   */
  private evaluateContractRequirementAfterUpdate(): void {
    const sportType = this.sportType || this.storageService.getItem('type') || '';
    const obj: any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res?.status === 200 && res?.data) {
        const operationRequirement = Array.isArray(res.data.operationRquirement) && res.data.operationRquirement.length > 0
          ? res.data.operationRquirement[0]
          : null;

        const canUpdateAtHome = operationRequirement?.allowToUpdateProfileAtHome === true;

        if (!canUpdateAtHome) {
          const contractForCurrentSport = Array.isArray(res.data.contractStatus)
            ? res.data.contractStatus.find((c: any) => c && c.sportType === sportType)
            : null;

          const requiresContract = !!contractForCurrentSport && (contractForCurrentSport.isAssignedContract === false);

          if (requiresContract) {
            // Scouter: never show contract popup on home (same rule as home.component profile gate)
            if (res?.data?.role === 'scouter') {
              this.showPersonalInfoPopup = false;
              this.closePopup.emit();
              this.updatePersonalInfo.emit();
              return;
            }
            // Show contract popup inside wrapper
            this.showPersonalInfoPopup = false;
            this.showContractPopup = true;
            // Ensure hideModal behavior only closes the confirmation/modal, not wrapper
            this.overrideHideModalForContract();
            return;
          }
        }
      }

      // Default: close wrapper and notify update
      this.showPersonalInfoPopup = false;
      this.showContractPopup = false;
      this.closePopup.emit();
      this.updatePersonalInfo.emit();
    });
  }


  /**
   * Override hideModal for play ground details popup
   */
  overrideHideModalForPlayGround(): void {
    // Don't override if already overridden
    if (this.isModalOverridden) {
      return;
    }

    // Ensure we have the original before overriding
    if (!this.originalHideModal && this.api && this.api.hideModal) {
      this.originalHideModal = this.api.hideModal.bind(this.api);
    }

    // Store reference to original before overriding
    const original = this.originalHideModal;
    const self = this;

    // Override api.hideModal to close both the modal (if any) and our wrapper
    this.api.hideModal = () => {
      // Check if there's an active Bootstrap modal (like confirmation popup)
      const activeModal = document.querySelector('.modal.show');

      if (activeModal) {
        // If there's an active Bootstrap modal, only close that modal
        // Call original hideModal to close the Bootstrap modal
        if (original) {
          original();
        }
        // Don't close the wrapper popup, just close the Bootstrap modal
      } else {
        // No active Bootstrap modal, so close the wrapper popup
        // Restore original function first to prevent recursion
        self.restoreHideModalForPlayGround();
        // Call original hideModal
        if (original) {
          original();
        }
        // Then close our wrapper popup
        self.closePopup.emit();
        self.contractSubmit.emit({});
      }
    };

    this.isModalOverridden = true;
  }

  /**
   * Restore hideModal after play ground details
   */
  restoreHideModalForPlayGround(): void {
    // Restore original hideModal function
    if (this.originalHideModal) {
      this.api.hideModal = this.originalHideModal;
      this.isModalOverridden = false;
    }
  }

}

