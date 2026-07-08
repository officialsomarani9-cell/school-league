import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IndividualPlayerRoutingModule } from './individual-player-routing.module';
import { IndividualPlayerComponent } from './individual-player/individual-player.component';
import { IndividualPlayerHomeComponent } from './home/home.component';
import { IndividualPlayerProfileComponent } from './profile/profile.component';
import { IndividualPlayerActivitiesComponent } from './activities/activities.component';
import { IndividualPlayerPlayersComponent } from './players/players.component';
import { IndividualPlayerPlayerDetailComponent } from './players/player-detail/player-detail.component';
import { IndividualGeneralLeagueComponent } from './general-league/general-league.component';
import { IndividualPlayerGameScheduleComponent } from './game-schedule/game-schedule.component';
import { IndividualPlayerSidebarComponent } from './sidebar/sidebar.component';
import { IndividualPlayerTopNavComponent } from './top-nav/top-nav.component';
import { IndividualPlayerAddPlayerPopupComponent } from './popup/add-player-popup/add-player-popup.component';
import { IndividualPlayerLeagueBannerComponent } from './home/league-banner/league-banner.component';
import { IndividualPlayerViewGamesOnDateComponent } from './home/view-games-on-date/view-games-on-date.component';
import { IndividualPlayerOperationUpdatePersonalInfoComponent } from './home/operation-update-personal-info/operation-update-personal-info.component';
import { IndividualPlayerSportsContractsComponent } from './home/sports-contracts/sports-contracts.component';
import { IndividualPlayerAccountInformationPopupComponent } from './profile/account-information-popup/account-information-popup.component';
import { IndividualPlayerMembersComponent } from './members/members.component';
import { IndividualPlayerCoordinatorPlayersComponent } from './coordinator-players/coordinator-players.component';
import { IndividualPlayerAddMemberPopupComponent } from './popup/add-member-popup/add-member-popup.component';
import { IndividualPlayerTeamRegistrationPopupComponent } from './popup/team-registration-popup/team-registration-popup.component';
import { IndividualPlayerTeamPlayerStepperComponent } from './popup/team-player-stepper/team-player-stepper.component';
import { IndividualRoundInfoComponent } from './game-schedule/individual-round-info/individual-round-info.component';
import { IndividualPlayerInfoBoxComponent } from './game-schedule/info-box/info-box.component';
import { IndividualPlayerGroupDetailComponent } from './game-schedule/group-detail/group-detail.component';
import { IndividualPlayerDemoComponent } from './game-schedule/demo/demo.component';
import { SharedModule } from '../shared/shared.module';
import { NgxLoadingModule } from 'ngx-loading';
import { TranslateLoader, TranslateModule, TranslateService } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { AuthService } from '../_services/auth.service';
import { StorageService } from '../_services/storage.service';
import { RouterModule } from '@angular/router';
import { DatepickerModule } from 'ng2-datepicker';
import { PaginationModule } from 'ngx-bootstrap/pagination';
import { BsDropdownModule } from 'ngx-bootstrap/dropdown';
import { NgxHijriGregorianDatepickerModule } from 'ngx-hijri-gregorian-datepicker';
import { NgxIntlTelInputModule } from 'ngx-intl-tel-input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatStepperModule } from '@angular/material/stepper';
import { NgMultiSelectDropDownModule } from 'ng-multiselect-dropdown';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { InternalModule } from '../internal/internal.module';

declare var jQuery: any;

export function HttpLoaderFactory(http: HttpClient) {
  return new TranslateHttpLoader(http);
}

@NgModule({
  declarations: [
    IndividualPlayerComponent,
    IndividualPlayerHomeComponent,
    IndividualPlayerProfileComponent,
    IndividualPlayerActivitiesComponent,
    IndividualPlayerPlayersComponent,
    IndividualPlayerPlayerDetailComponent,
    IndividualGeneralLeagueComponent,
    IndividualPlayerGameScheduleComponent,
    IndividualPlayerSidebarComponent,
    IndividualPlayerAddPlayerPopupComponent,
    IndividualPlayerLeagueBannerComponent,
    IndividualPlayerViewGamesOnDateComponent,
    IndividualPlayerOperationUpdatePersonalInfoComponent,
    IndividualPlayerSportsContractsComponent,
    IndividualPlayerAccountInformationPopupComponent,
    IndividualPlayerMembersComponent,
    IndividualPlayerCoordinatorPlayersComponent,
    IndividualPlayerAddMemberPopupComponent,
    IndividualPlayerTeamRegistrationPopupComponent,
    IndividualPlayerTeamPlayerStepperComponent,
    IndividualRoundInfoComponent,
    IndividualPlayerInfoBoxComponent,
    IndividualPlayerGroupDetailComponent,
    IndividualPlayerDemoComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IndividualPlayerRoutingModule,
    SharedModule,
    RouterModule,
    DatepickerModule,
    PaginationModule.forRoot(),
    BsDropdownModule.forRoot(),
    NgxHijriGregorianDatepickerModule,
    NgxIntlTelInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatStepperModule,
    NgMultiSelectDropDownModule.forRoot(),
    NgxMatSelectSearchModule,
    InternalModule, // Import InternalModule to use BankDetailPopupComponent and ContractPopupComponent
    IndividualPlayerTopNavComponent, // standalone
    NgxLoadingModule.forRoot({
      primaryColour: '#6f42c1',
      tertiaryColour: '#6f42c1'
    }),
    TranslateModule.forChild({
      loader: {
        provide: TranslateLoader,
        useFactory: HttpLoaderFactory,
        deps: [HttpClient]
      }
    })
  ]
})
export class IndividualPlayerModule {
  constructor(
    public translate: TranslateService,
    public api: AuthService,
    private storageService: StorageService
  ) {
    var lang = this.storageService.getItem('lang') || 'en';
    translate.addLangs(['en', 'ar']);
    api.currentLanguage = lang;
    translate.use(lang || 'en');

    if (lang == 'ar') {
      jQuery('body').addClass('right-to-left');
      jQuery('body').attr('dir', 'rtl');
      jQuery('body').attr('lang', 'ar');
    }
    else {
      jQuery('body').removeClass('right-to-left');
      jQuery('body').attr('dir', 'ltr');
      jQuery('body').attr('lang', 'en');
    }
  }
}

