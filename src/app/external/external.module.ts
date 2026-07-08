import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ForgetPasswordComponent } from './forget-password/forget-password.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { EnterOTPComponent } from './enter-otp/enter-otp.component';
import { ThankYouComponent } from './thank-you/thank-you.component';
import { WelcomeComponent } from './welcome/welcome.component';
import { PrivacyPolicyComponent } from './privacy-policy/privacy-policy.component';
import { FooterComponent } from './footer/footer.component';
import { SharedModule } from '../shared/shared.module';
import { TranslateModule } from '@ngx-translate/core';



@NgModule({
  declarations: [
    ForgetPasswordComponent,
    ResetPasswordComponent,
    EnterOTPComponent,
    ThankYouComponent,
    WelcomeComponent,
    PrivacyPolicyComponent,
    FooterComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    SharedModule,
    TranslateModule
  ]
})
export class ExternalModule { }
