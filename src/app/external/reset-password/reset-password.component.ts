import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.css']
})
export class ResetPasswordComponent {
  sportType: string = 'football';
  form: FormGroup;
  passwordType = 'password';
  confPasswordType = 'password';
  lang: any = '';
  isLoggedIn = false;
  isLoginFailed = false;
  errorMessage = '';
  roles: string[] = [];
  type: string = '';
  userId: string = '';
  
  constructor( 
    public api: AuthService,
    private storageService: StorageService,
    private activeRoute: ActivatedRoute,
    private fb: FormBuilder,) {
    this.lang = this.api.currentLanguage;
    const routeParams = this.activeRoute.snapshot.params;
    this.userId = routeParams ? routeParams['userId'] : '';
    if(this.userId == '')
    {
      this.api.navigate('/login')
    } 
      this.form = this.fb.group({
        password: ['', [
          Validators.required,
          //Validators.pattern('^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$'),
          Validators.minLength(8)
        ]],
        confirmPassword: ['', Validators.required],
        }, { validator: this.checkPasswords }); 
    }

  ngOnInit(): void {
    this.type = this.storageService.getItem('type');
    this.sportType = this.storageService.getItem('type');
  }

  checkPasswords(group: FormGroup) {
      const pass = group.controls['password'].value;
      const confirmPass = group.controls['confirmPassword'].value;

      return pass === confirmPass ? null : { notSame: true };
  }

  onSubmit(): void {
    if (this.api.isFormValid(this.form)) {
      //console.log(this.form.value);
      let obj: any = {};
      obj.newPassword = this.form.controls['password'].value;
      obj.userId = this.userId;
      
      this.api.putData(this.api.apiUrl.resetPassword, obj).subscribe((res: any) => {
        if(res.status === 200)
        {
          this.api.navigate('/login');
          this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);  
        }
      },
      (error) => {
        //console.log('res err', error)
        //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
      });

    }
  }

  viewIconClick(field: any) {
    if(field == 'password') {
      this.passwordType = this.passwordType == 'password' ? 'text' : 'password';
    }
    if(field == 'confPassword') {
      this.confPasswordType = this.confPasswordType == 'password' ? 'text' : 'password';
    }
  }
}
