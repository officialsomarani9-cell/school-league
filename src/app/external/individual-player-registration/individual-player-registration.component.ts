import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { Router } from '@angular/router';
import { StorageService } from '../../_services/storage.service';
import { TranslateService } from '@ngx-translate/core';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-individual-player-registration',
  templateUrl: './individual-player-registration.component.html',
  styleUrls: ['./individual-player-registration.component.css']
})
export class IndividualPlayerRegistrationComponent implements OnInit {
  idNumber: string = '';
  isVerifying: boolean = false;
  validMessage: boolean = false;
  verifiedData: any = null;
  // Track error messages already shown while this modal is open
  private shownErrorMessages: { [message: string]: boolean } = {};

  constructor(
    public api: AuthService,
    private router: Router,
    private storageService: StorageService,
    public translate: TranslateService,
    private toastr: ToastrService
  ) {
  }

  ngOnInit(): void {
  }


  onIdInputChange(): void {
    this.validMessage = false;
    this.verifiedData = null;
  }

  /**
   * Show an error toast only once per unique message
   * to avoid flooding the UI with duplicate errors,
   * especially when the player ID does not exist.
   */
  private showErrorOnce(message: string): void {
    const trimmedMessage = (message || '').trim();
    if (!trimmedMessage) {
      return;
    }

    if (this.shownErrorMessages[trimmedMessage]) {
      // Message already shown during this modal session – skip duplicates
      return;
    }

    this.shownErrorMessages[trimmedMessage] = true;
    this.toastr.error(trimmedMessage);
  }

  verifyId(): void {
    if (!this.idNumber || this.idNumber.length !== 10) {
      return;
    }

    // Clear any previous toasts so multiple Verify clicks show only one message
    this.toastr.clear();

    this.isVerifying = true;
    this.validMessage = false;

    // Get type and sportType from reg_steps and store in localStorage
    const storedSteps = this.storageService.getItem('reg_steps');
    if (storedSteps) {
      try {
        const regSteps = JSON.parse(storedSteps);
        // For individual players, prioritize sports_type (athletic/taekwondo) over userType
        if (regSteps.sports_type) {
          // Set both 'type' and 'sportType' to ensure consistency
          this.storageService.setItem('type', regSteps.sports_type);
          this.storageService.setItem('sportType', regSteps.sports_type);
        } else if (regSteps.userType) {
          // Fallback to userType if sports_type not available
          this.storageService.setItem('type', regSteps.userType);
        }
      } catch (e) {
        console.error('Error parsing reg_steps:', e);
      }
    }

    const obj = {
      id: this.idNumber,
      // language: this.api.currentLanguage
    };

    this.api.getData(this.api.apiUrl.individualVerifyId, obj).subscribe({
      next: (res: any) => {
        this.isVerifying = false;
        if (res.status === 200) {
          this.validMessage = true;
          this.verifiedData = res.data || null;
          
          // Check if goToLogin is true - redirect to login page instead of create password
          if (res.data?.goToLogin === true) {
            this.toastr.success(
              this.api.currentLanguage === 'en' ? res.message?.en : res.message?.ar || 'ID verified successfully'
            );
            // Redirect to login page with sport type (athletic or taekwondo)
            this.redirectToLogin();
          } else {
            this.toastr.success(
              this.api.currentLanguage === 'en' ? res.message?.en : res.message?.ar || 'ID verified successfully'
            );
            // Proceed to create password page for new registrations
            this.proceedToCreatePassword();
          }
        } else {
          // Mark as invalid but avoid showing an extra toast here.
          // Global HTTP error handling already surfaces the error message,
          // and we only want a single toast on screen.
          this.validMessage = false;
        }
      },
      error: (err: any) => {
        this.isVerifying = false;
        this.validMessage = false;
        // Do not trigger an additional toast here; rely on centralized
        // HTTP error handling so only one error message is shown.
      }
    });
  }

  proceedToCreatePassword(): void {
    // Close modal and navigate to create password page
    this.closeModal();
    setTimeout(() => {
      this.router.navigate(['/individual-player/create-password'], {
        queryParams: { id: this.idNumber }
      });
    }, 300);
  }

  redirectToLogin(): void {
    // Close modal and navigate to login page with sport type
    this.closeModal();
    
    // Get sport type from storage (athletic or taekwondo)
    const sportType = this.storageService.getItem('sportType') || this.storageService.getItem('type') || 'athletic';
    
    setTimeout(() => {
      this.router.navigate(['/login'], {
        queryParams: { type: sportType }
      });
    }, 300);
  }

  closeModal(): void {
    this.api.hideModal();
  }
}
