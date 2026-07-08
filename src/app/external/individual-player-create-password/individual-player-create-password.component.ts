import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../_services/auth.service';
import { Router, ActivatedRoute } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { ToastrService } from 'ngx-toastr';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-individual-player-create-password',
  templateUrl: './individual-player-create-password.component.html',
  styleUrls: ['./individual-player-create-password.component.css']
})
export class IndividualPlayerCreatePasswordComponent implements OnInit {
  idNumber: string = '';
  passwordForm!: FormGroup;
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;
  isCreatingPassword: boolean = false;

  constructor(
    public api: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    public translate: TranslateService,
    private toastr: ToastrService,
    private fb: FormBuilder, private storageService: StorageService,
  ) {
    this.initPasswordForm();
  }

  ngOnInit(): void {
    // Get ID from route query params
    this.route.queryParams.subscribe(params => {
      if (params['id']) {
        this.idNumber = params['id'];
      } else {
        // If no ID, redirect back to register
        this.toastr.error(
          this.api.currentLanguage === 'en'
            ? 'ID is required'
            : 'معرف مطلوب'
        );
        this.router.navigate(['/register']);
      }
    });
  }

  initPasswordForm(): void {
    this.passwordForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(10)]],
      confirmPassword: ['', [Validators.required]]
    }, {
      validators: (formGroup: FormGroup): { [key: string]: any } | null => {
        const password = formGroup.get('password')?.value;
        const confirmPassword = formGroup.get('confirmPassword')?.value;
        return password === confirmPassword ? null : { passwordMismatch: true };
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  createPassword(): void {
    if (!this.passwordForm.valid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    if (this.passwordForm.hasError('passwordMismatch')) {
      this.toastr.error(
        this.api.currentLanguage === 'en'
          ? 'Passwords do not match'
          : 'كلمات المرور غير متطابقة'
      );
      return;
    }

    this.isCreatingPassword = true;

    const obj = {
      id: this.idNumber,
      password: this.passwordForm.value.password,
      confirmPassword: this.passwordForm.value.confirmPassword
    };

    this.api.postData(this.api.apiUrl.individualCreatePassword, obj).subscribe({
      next: (res: any) => {
        this.isCreatingPassword = false;
        if (res.status === 200) {
          this.toastr.success(
            this.api.currentLanguage === 'en' ? res.message?.en : res.message?.ar || 'Password created successfully'
          );

          // Redirect to existing login page with ID and type as query params
          setTimeout(() => {
            this.router.navigate(['/login'], {
              queryParams: {
                id: this.idNumber,
                type: this.storageService.getItem('sportType')
              }
            });
          }, 500);
        } else {
          this.toastr.error(
            this.api.currentLanguage === 'en' ? res.message?.en : res.message?.ar || 'Password creation failed'
          );
        }
      },
      error: (err: any) => {
        this.isCreatingPassword = false;
        const errorMsg = err?.error?.message;
        if (errorMsg) {
          const msg = typeof errorMsg === 'object'
            ? (this.api.currentLanguage === 'en' ? errorMsg.en : errorMsg.ar)
            : errorMsg;
          this.toastr.error(msg || 'Password creation failed');
        } else {
          this.toastr.error(
            this.api.currentLanguage === 'en'
              ? 'Password creation failed. Please try again.'
              : 'فشل إنشاء كلمة المرور. يرجى المحاولة مرة أخرى.'
          );
        }
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/register']);
  }
}

