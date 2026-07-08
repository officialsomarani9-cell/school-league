import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { WelcomeComponent } from './external/welcome/welcome.component';
import { OnboardingComponent } from './external/onboarding/onboarding.component';
import { CompetitionComponent } from './external/competition/competition.component';
import { LoginComponent } from './external/login/login.component';
import { RegisterComponent } from './external/register/register.component';
import { PrivacyPolicyComponent } from './external/privacy-policy/privacy-policy.component';
import { ThankYouComponent } from './external/thank-you/thank-you.component';
import { ForgetPasswordComponent } from './external/forget-password/forget-password.component';
import { EnterOTPComponent } from './external/enter-otp/enter-otp.component';
import { ResetPasswordComponent } from './external/reset-password/reset-password.component';
import { AuthGuard } from "./_services/auth.guard";
import { ExternalAuthguardService } from './_services/externalAuthguard.service';
import { CreateNewPasswordComponent } from './internal/popup/coodinator-team-members-popup/create-new-password/create-new-password.component';
import { SignContractComponent } from './internal/popup/coodinator-team-members-popup/sign-contract/sign-contract.component';
import { ParentApprovalsComponent } from './external/parent-approvals/parent-approvals.component';
import { IndividualPlayerCreatePasswordComponent } from './external/individual-player-create-password/individual-player-create-password.component';
import { GuestUserComponent } from './guest-user/guest-user/guest-user.component';
import { GuestGeneralLeagueComponent } from './guest-user/general-league/general-league.component';
import { GuestGameScheduleComponent } from './guest-user/game-schedule/game-schedule.component';
import { GuestGroupDetailComponent } from './guest-user/group-detail/group-detail.component';
import { GuestKnockoutStageComponent } from './guest-user/knockout-stage/knockout-stage.component';
import { RequestScouterComponent } from './guest-user/request-scouter/request-scouter.component';
import { SportTypeComponent } from './guest-user/sport-type/sport-type.component';
import { GuestRegistrationComponent } from './guest-user/guest-registration/guest-registration.component';
import { AthleticCategorySelectComponent } from './individual-player/athletic-category-select/athletic-category-select.component';
/*import { SidebarComponent } from './internal/sidebar/sidebar.component';
import { DashboardComponent } from './internal/dashboard/dashboard.component';
*/
const routes: Routes = [
  { path: '', redirectTo: 'welcome', pathMatch: 'full' },
  //{ path: 'welcome', component: WelcomeComponent, data: {title: 'Welcome'}, canActivate: [ExternalAuthguardService] },
  { path: 'welcome', component: OnboardingComponent, data: { title: 'Onboarding' }, canActivate: [ExternalAuthguardService] },
  { path: 'competition/:type', component: CompetitionComponent, data: { title: 'Participate in Competition' }, canActivate: [ExternalAuthguardService] },
  { path: 'athletic-category/:userType', component: AthleticCategorySelectComponent, data: { title: 'Select Category' }, canActivate: [ExternalAuthguardService] },
  { path: 'login', component: LoginComponent, data: { title: 'Login' }, canActivate: [ExternalAuthguardService] },
  { path: 'register', component: RegisterComponent, data: { title: 'Register' }, canActivate: [ExternalAuthguardService] },
  { path: 'privacy-policy', component: PrivacyPolicyComponent, data: { title: 'Privacy and Policy' }, canActivate: [ExternalAuthguardService] },
  { path: 'thankyou', component: ThankYouComponent, data: { title: 'Thankyou' }, canActivate: [ExternalAuthguardService] },
  { path: 'forgotPassword', component: ForgetPasswordComponent, data: { title: 'Forget Password' }, canActivate: [ExternalAuthguardService] },
  { path: 'enterOTP', component: EnterOTPComponent, data: { title: 'Enter OTP' }, canActivate: [ExternalAuthguardService] },
  { path: 'resetPassword/:userId', component: ResetPasswordComponent, data: { title: 'Rest Password' }, canActivate: [ExternalAuthguardService] },
  { path: 'createPassword/:loginToken', component: CreateNewPasswordComponent, data: { title: 'Create Password' }, canActivate: [ExternalAuthguardService] },
  { path: 'individual-player/create-password', component: IndividualPlayerCreatePasswordComponent, data: { title: 'Create Password' }, canActivate: [ExternalAuthguardService] },
  { path: 'signContract/:userId', component: SignContractComponent, data: { title: 'Sign Contract' }, canActivate: [ExternalAuthguardService] },
  { path: 'parentApprovals/:token', component: ParentApprovalsComponent, data: { title: 'Parent Approvals' }, canActivate: [ExternalAuthguardService] },

  /*{ path: 'dashboard', component: DashboardComponent, data: {title: 'Dashboard'}, canActivate: [AuthGuard] },*/
  { path: 'individual-player', loadChildren: () => import('./individual-player/individual-player.module').then(m => m.IndividualPlayerModule) },
  { path: '', loadChildren: () => import('./internal/internal.module').then(m => m.InternalModule) },



  // guest-user (more specific route first)

  { path: 'guestUser/generalLeague/:leagueId', component: GuestGeneralLeagueComponent, data: { title: 'Guest General League' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestUser/regionalLeague/:leagueId', component: GuestGeneralLeagueComponent, data: { title: 'Guest General League' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestUser/eliteLeague/:leagueId', component: GuestGeneralLeagueComponent, data: { title: 'Guest General League' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestUser/gameSchedule/:leagueId/:winners', component: GuestGameScheduleComponent, data: { title: 'Guest Game Schedule' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestUser/gameSchedule/:leagueId', component: GuestGameScheduleComponent, data: { title: 'Guest Game Schedule' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestUser/groupDetail/:leagueId/:groupId/:winners', component: GuestGroupDetailComponent, data: { title: 'Guest Group Detail' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestUser/groupDetail/:leagueId/:groupId', component: GuestGroupDetailComponent, data: { title: 'Guest Group Detail' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestUser/knockoutStage/general/:leagueId', component: GuestKnockoutStageComponent, data: { title: 'Guest Knockout Stage' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestUser', component: GuestUserComponent, data: { title: 'Guest User' }, canActivate: [ExternalAuthguardService] },
  { path: 'sportType', component: SportTypeComponent, data: { title: 'Sport Type' }, canActivate: [ExternalAuthguardService] },

  // REQUEST Talent----
  { path: 'requestTalent', component: RequestScouterComponent, data: { title: 'Request Talent' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestRegistration', component: GuestRegistrationComponent, data: { title: 'Guest Registration' }, canActivate: [ExternalAuthguardService] },
  { path: 'guestRegistration/:step', component: GuestRegistrationComponent, data: { title: 'Guest Registration' }, canActivate: [ExternalAuthguardService] },

];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }