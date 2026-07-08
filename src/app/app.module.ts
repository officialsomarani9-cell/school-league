import { NgModule } from '@angular/core';
import { AuthService } from './_services/auth.service';
import { BrowserModule, Title } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './_services/authconfig.interceptor';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { WelcomeComponent } from './external/welcome/welcome.component';
import { OnboardingComponent } from './external/onboarding/onboarding.component';
import { LoginComponent } from './external/login/login.component';
import { RegisterComponent } from './external/register/register.component';
import { PrivacyPolicyComponent } from './external/privacy-policy/privacy-policy.component';
import { ThankYouComponent } from './external/thank-you/thank-you.component';
import { ForgetPasswordComponent } from './external/forget-password/forget-password.component';
import { EnterOTPComponent } from './external/enter-otp/enter-otp.component';
import { ResetPasswordComponent } from './external/reset-password/reset-password.component';
import { IndividualPlayerRegistrationComponent } from './external/individual-player-registration/individual-player-registration.component';
import { IndividualPlayerCreatePasswordComponent } from './external/individual-player-create-password/individual-player-create-password.component';
import { httpInterceptorProviders } from './_helpers/http.interceptor';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { NgMultiSelectDropDownModule } from 'ng-multiselect-dropdown';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatStepperModule } from '@angular/material/stepper';
import { BodyIdService } from './_services/body-id.service';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';

import { AllownumbersonlyDirective } from './allownumbersonly.directive';
import { NgxIntlTelInputModule } from 'ngx-intl-tel-input';
import { ToastrModule } from 'ngx-toastr';
import { TranslateLoader, TranslateModule, TranslateService } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { StorageService } from './_services/storage.service';
import { ExternalAuthguardService } from './_services/externalAuthguard.service';
import { TopNavComponent } from './external/top-nav/top-nav.component';
import { NgxHijriGregorianDatepickerModule } from 'ngx-hijri-gregorian-datepicker';
import { ModalModule } from 'ngx-bootstrap/modal';
import { NgxLoadingModule } from "ngx-loading";
import { FooterComponent } from './external/footer/footer.component';
import { CompetitionComponent } from './external/competition/competition.component';
import { AthleticCategorySelectComponent } from './individual-player/athletic-category-select/athletic-category-select.component';
import { CreateNewPasswordComponent } from './internal/popup/coodinator-team-members-popup/create-new-password/create-new-password.component';
import { SignContractComponent } from './internal/popup/coodinator-team-members-popup/sign-contract/sign-contract.component';
import { SharedModule } from './shared/shared.module';
import { AllowOnlyAlphabetDirective } from './allow-only-alphabet.directive';
import { AllowEnglishOrArabicOnlyDirective } from './allow-english-or-arabic-only.directive';
import { AllowEnglishAndArabicOnlyDirective } from './allow-english-and-arabic-only.directive';
import { AcceptEnglishArabicNumberAndSpaceDirective } from './accept-english-arabic-number-and-space.directive';
import { AllowOnlyArabicDirective } from './allow-only-arabic.directive';
import { AllowOnlyEnglishDirective } from './allow-only-english.directive';
import { ParentApprovalsComponent } from './external/parent-approvals/parent-approvals.component';
import { DatePipe } from '@angular/common';
import { MatDialogModule } from '@angular/material/dialog';
import { AgmCoreModule } from '@agm/core';
import { GuestuserModule } from './guest-user/guest-user.module';

declare var jQuery: any;
@NgModule({
  declarations: [
    AppComponent,
    WelcomeComponent,
    OnboardingComponent,
    LoginComponent,
    RegisterComponent,
    PrivacyPolicyComponent,
    ThankYouComponent,
    ForgetPasswordComponent,
    EnterOTPComponent,
    ResetPasswordComponent,
    IndividualPlayerRegistrationComponent,
    IndividualPlayerCreatePasswordComponent,
    TopNavComponent,
    FooterComponent,
    CompetitionComponent,
    AthleticCategorySelectComponent,
    CreateNewPasswordComponent,
    SignContractComponent,
    ParentApprovalsComponent





    /*SidebarComponent, 
    DashboardComponent*/
  ],
  imports: [
    GuestuserModule,
    SharedModule,
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    HttpClientModule,
    BrowserAnimationsModule,
    MatGridListModule,
    NgMultiSelectDropDownModule.forRoot(),
    NgxMatSelectSearchModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatRadioModule,
    MatStepperModule,
    MatButtonModule,
    MatInputModule,
    MatDialogModule,
    NgxIntlTelInputModule,
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyC4gzr98DsmqHeUGBkQw8Qp2FOIybYbkBI',
      libraries: ['places', 'visualization', 'geometry']
    }),
    ToastrModule.forRoot(),
    NgxLoadingModule.forRoot({
      primaryColour: '#6f42c1',
      tertiaryColour: '#6f42c1'
    }),
    NgxHijriGregorianDatepickerModule,
    ModalModule.forRoot(),
    // TranslateModule.forRoot({
    //   loader: {
    //     provide: TranslateLoader,
    //     useFactory: httpTranslateLoader,
    //     deps: [HttpClient]
    //   }
    // })
  ],
  //providers: [httpInterceptorProviders],
  providers: [
    BodyIdService,
    DatePipe,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    },
    NgxHijriGregorianDatepickerModule,
    ExternalAuthguardService,
    Title,
  ],
  exports: [
    AllownumbersonlyDirective
  ],

  bootstrap: [AppComponent]
})
export class AppModule {
  // constructor(public translate: TranslateService,
  //   public api: AuthService,
  //   private storageService: StorageService) {
  //   var lang = this.storageService.getItem('lang') ||'en';
  //   translate.addLangs(['en', 'ar']);
  //   api.currentLanguage = lang;
  //   translate.use(lang ||'en');

  //   if(lang == 'ar') {
  //     jQuery('body').addClass('right-to-left');
  //     jQuery('body').attr("dir","rtl");
  //     jQuery('body').attr("lang","ar");
  //   }
  //   else
  //   {
  //     jQuery('body').removeClass('right-to-left');
  //     jQuery('body').attr("dir","ltr");
  //     jQuery('body').attr("lang","en");
  //   }
  // }
}
export function httpTranslateLoader(http: HttpClient) {
  return new TranslateHttpLoader(http);
}