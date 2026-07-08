import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../_services/auth.service';
import { InternalRoutingModule } from './internal-routing.module';
import { HomeComponent } from './home/home.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { InternalComponent } from './internal/internal.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { TranslateLoader, TranslateModule, TranslateService } from '@ngx-translate/core';
import { HttpClient, HttpClientModule, HttpClientJsonpModule } from '@angular/common/http';
import { StorageService } from '../_services/storage.service';
import { MyProfileComponent } from './my-profile/my-profile.component';
import { TopNavComponent } from './top-nav/top-nav.component';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatRadioModule } from '@angular/material/radio';
import { NgxIntlTelInputModule } from 'ngx-intl-tel-input';
import { MatSelectModule } from '@angular/material/select';
import { MatExpansionModule } from '@angular/material/expansion';
import { NgMultiSelectDropDownModule } from 'ng-multiselect-dropdown';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { NgxHijriGregorianDatepickerModule } from 'ngx-hijri-gregorian-datepicker';
import { EditProfileComponent } from './my-profile/edit-profile/edit-profile.component';
import { PaginationModule, PaginationConfig } from 'ngx-bootstrap/pagination';
import { AgmCoreModule } from '@agm/core';
import { NgxSliderModule } from '@angular-slider/ngx-slider';
import { SlickCarouselModule } from 'ngx-slick-carousel';
import { NgxLoadingModule } from "ngx-loading";
import { TeamsAndPlayersComponent } from './popup/teams-and-players/teams-and-players.component';
import { ParticipantsTeamsPopupComponent } from './popup/participants-teams-popup/participants-teams-popup.component';
import { DatepickerModule } from 'ng2-datepicker';
import { MyActivitesComponent } from './my-activites/my-activites.component';
import { MyTeamsComponent } from './my-teams/my-teams.component';
import { PlayersComponent } from './my-teams/players/players.component';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatStepperModule } from '@angular/material/stepper';
import { CoodinatorTeamMembersPopupComponent } from './popup/coodinator-team-members-popup/coodinator-team-members-popup.component';
import { ProfileViewComponent } from './my-profile/profile-view/profile-view.component';
import { PersonalInformationPopupComponent } from './profile-popups/personal-information-popup/personal-information-popup.component';
import { PersonalInformationIndividualPopupComponent } from './profile-popups/personal-information-individual-popup/personal-information-individual-popup.component';
import { BankDetailPopupComponent } from './profile-popups/bank-detail-popup/bank-detail-popup.component';
import { AccountInformationPopupComponent } from './profile-popups/account-information-popup/account-information-popup.component';
import { MyConactsPopupComponent } from './profile-popups/my-conacts-popup/my-conacts-popup.component';
import { ContractPopupComponent } from './profile-popups/contract-popup/contract-popup.component';
import { SharedModule } from '../shared/shared.module';
import { PlayGroundDetailsComponent } from './profile-popups/play-ground-details/play-ground-details.component';
import { OperationUpdatePersonalInfoComponent } from './profile-popups/operation-update-personal-info/operation-update-personal-info.component';
import { ConfirmationComponent } from './popup/confirmation/confirmation.component';
import { GeneralLeagueComponent } from './leagues/general-league/general-league.component';
import { LeagueBannerComponent } from './home/league-banner/league-banner.component';
import { GameScheduleComponent } from './leagues/general-league/game-schedule/game-schedule.component';
import { GroupDetailComponent } from './leagues/general-league/game-schedule/group-detail/group-detail.component';
import { InfoBoxComponent } from './leagues/general-league/info-box/info-box.component';
import { LocationComponent } from './leaguePopups/location/location.component';
import { TeamPlayersComponent } from './leaguePopups/team-players/team-players.component';
import { ViewDetailComponent } from './leaguePopups/view-detail/view-detail.component';
import { BsDropdownModule } from 'ngx-bootstrap/dropdown';
import { MembersComponent } from './members/members.component';
import { SportTypePopupComponent } from './popup/sport-type-popup/sport-type-popup.component';
import { TeamPlayersPopupComponent } from './popup/team-players-popup/team-players-popup.component';
import { TopRankingPlayerInfoPopupComponent } from './popup/top-ranking-player-info-popup/top-ranking-player-info-popup.component';
import { DemoComponent } from './leagues/general-league/demo/demo.component';
import { MatIconModule } from '@angular/material/icon';
import { ViewGamesOnDateComponent } from './leagues/general-league/view-games-on-date/view-games-on-date.component';
import { GameResultPopupComponent } from './popup/game-result-popup/game-result-popup.component';
import { AttendancePopupComponent } from './popup/attendance-popup/attendance-popup.component';
import { CustomizeMyTeamComponent } from './my-teams/customize-my-team/customize-my-team.component';
import { KnockoutStageComponent } from './leagues/general-league/game-schedule/knockout-stage/knockout-stage.component';
import { RoundInfoComponent } from './leagues/general-league/round-info/round-info.component';
import { PartcipantedGamesListingComponent } from './leagues/general-league/partcipanted-games-listing/partcipanted-games-listing.component';
import { ViewFieldLocationMapComponent } from './popup/view-field-location-map/view-field-location-map.component';
import { RoundMatchWinnerTeamInfoComponent } from './leagues/general-league/round-match-winner-team-info/round-match-winner-team-info.component';
import { DeletePopupComponent } from './popup/delete-popup/delete-popup.component';
import { ReplacePlayersComponent } from './my-teams/replace-players/replace-players.component';
import { DeleteMyAccountComponent } from './delete-my-account/delete-my-account.component';
import { ReplacePlayerReasonPopupComponent } from './popup/replace-player-reason-popup/replace-player-reason-popup.component';
import { AssetManagementPopupComponent } from './popup/asset-management-popup/asset-management-popup.component';
import { AddPlayerReportPopupComponent } from './popup/add-player-report-popup/add-player-report-popup.component';
import { AddGameResultPopupComponent } from './popup/add-game-result-popup/add-game-result-popup.component';
import { AddRefereePopupComponent } from './popup/add-referee-popup/add-referee-popup.component';
import { SportsContractsComponent } from './popup/sports-contracts/sports-contracts.component';
// import { AllownumbersonlyDirective } from '../allownumbersonly.directive';
import { SafeUrlPipe } from '../safe-url.pipe';
import { EliteKnockoutAssignedRolesComponent } from './leagues/elite-knockout-assigned-roles/elite-knockout-assigned-roles.component';
import { ParentApprovalsInfoComponent } from './my-teams/players/parent-approvals-info/parent-approvals-info.component';
import { PlaygroundDetailsComponent } from './playground-details/playground-details.component';
import { GameResultSummeryPopupComponent } from './popup/game-result-summery-popup/game-result-summery-popup.component';
import { AddReportPopupComponent } from './popup/add-report-popup/add-report-popup.component';
import { AddEditReportPopupComponent } from './popup/add-edit-report-popup/add-edit-report-popup.component';
declare var jQuery: any;

export function HttpLoaderFactory(http: HttpClient) {
  return new TranslateHttpLoader(http);
}
@NgModule({
  declarations: [
    DemoComponent,
    HomeComponent,
    SidebarComponent,
    InternalComponent,
    DashboardComponent,
    MyProfileComponent,
    TopNavComponent,
    EditProfileComponent,
    TeamsAndPlayersComponent,
    ParticipantsTeamsPopupComponent,
    MyActivitesComponent,
    MyTeamsComponent,
    CoodinatorTeamMembersPopupComponent,
    ProfileViewComponent,
    PersonalInformationPopupComponent,
    PersonalInformationIndividualPopupComponent,
    BankDetailPopupComponent,
    AccountInformationPopupComponent,
    MyConactsPopupComponent,
    ContractPopupComponent,
    PlayGroundDetailsComponent,
    OperationUpdatePersonalInfoComponent,
    ConfirmationComponent,
    GeneralLeagueComponent,
    LeagueBannerComponent,
    GameScheduleComponent,
    GroupDetailComponent,
    InfoBoxComponent,
    LocationComponent,
    TeamPlayersComponent,
    ViewDetailComponent,
    PlayersComponent,
    MembersComponent,
    SportTypePopupComponent,
    TeamPlayersPopupComponent,
    TopRankingPlayerInfoPopupComponent,
    ViewGamesOnDateComponent,
    GameResultPopupComponent,
    AddGameResultPopupComponent,
    AddRefereePopupComponent,
    AttendancePopupComponent,
    CustomizeMyTeamComponent,
    KnockoutStageComponent,
    RoundInfoComponent,
    PartcipantedGamesListingComponent,
    ViewFieldLocationMapComponent,
    RoundMatchWinnerTeamInfoComponent,
    DeletePopupComponent,
    ReplacePlayersComponent,
    DeleteMyAccountComponent,
    ReplacePlayerReasonPopupComponent,
    AssetManagementPopupComponent,
    AddPlayerReportPopupComponent,
    SportsContractsComponent,
    SafeUrlPipe,
    EliteKnockoutAssignedRolesComponent,
    ParentApprovalsInfoComponent,
    PlaygroundDetailsComponent,
    GameResultSummeryPopupComponent,
    AddReportPopupComponent,
    AddEditReportPopupComponent


  ],
  imports: [

    SharedModule,
    MatButtonModule,
    MatStepperModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    HttpClientModule,
    ReactiveFormsModule,
    HttpClientJsonpModule,
    CommonModule,
    InternalRoutingModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatRadioModule,
    NgxIntlTelInputModule,
    MatSelectModule,
    MatExpansionModule,
    NgxHijriGregorianDatepickerModule,
    DatepickerModule,
    NgMultiSelectDropDownModule.forRoot(),
    NgxMatSelectSearchModule,
    PaginationModule.forRoot(),
    BsDropdownModule.forRoot(),
    NgxSliderModule,
    SlickCarouselModule,
    MatIconModule,
    NgxLoadingModule.forRoot({
      primaryColour: '#6f42c1',
      tertiaryColour: '#6f42c1'
    }),
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyC4gzr98DsmqHeUGBkQw8Qp2FOIybYbkBI',
      libraries: ['places', 'visualization', 'geometry']
    }),
    TranslateModule.forRoot({
      loader: {
        provide: TranslateLoader,
        useFactory: HttpLoaderFactory,
        deps: [HttpClient]
      }
    }),
  ],
  exports: [
    // Export profile popup components so they can be used in other modules
    PersonalInformationPopupComponent,
    PersonalInformationIndividualPopupComponent,
    BankDetailPopupComponent,
    ContractPopupComponent,
    AccountInformationPopupComponent,
    PlayGroundDetailsComponent,
    SportTypePopupComponent,
    ConfirmationComponent,
    // Components reused in guest-user module
    ParentApprovalsInfoComponent,
    TopRankingPlayerInfoPopupComponent,
    TeamsAndPlayersComponent,
    DemoComponent,
    ViewGamesOnDateComponent,
    GameResultPopupComponent,
    AttendancePopupComponent,
    ViewFieldLocationMapComponent,
    LocationComponent,
    TeamPlayersComponent,
    ViewDetailComponent
  ]
})

export class InternalModule {
  constructor(public translate: TranslateService,
    public api: AuthService,
    private storageService: StorageService) {
    var lang = this.storageService.getItem('lang') || 'en';
    translate.addLangs(['en', 'ar']);
    api.currentLanguage = lang;
    translate.use(lang || 'en');

    if (lang == 'ar') {
      jQuery('body').addClass('right-to-left');
      jQuery('body').attr("dir", "rtl");
      jQuery('body').attr("lang", "ar");
    }
    else {
      jQuery('body').removeClass('right-to-left');
      jQuery('body').attr("dir", "ltr");
      jQuery('body').attr("lang", "en");
    }
  }
}
