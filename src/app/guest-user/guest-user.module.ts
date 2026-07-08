import { NgModule } from '@angular/core';
import { GuestUserComponent } from './guest-user/guest-user.component';
import { AuthService } from '../_services/auth.service';
import { StorageService } from '../_services/storage.service';
// import { TopNavComponent } from './top-nav/top-nav.component';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { TranslateLoader, TranslateModule, TranslateService } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { TopNavComponent } from './top-nav/top-nav.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { PaginationModule, PaginationConfig } from 'ngx-bootstrap/pagination';





import { FormsModule, ReactiveFormsModule } from '@angular/forms';


;




import { HttpClientModule, HttpClientJsonpModule } from '@angular/common/http';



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


import { AgmCoreModule } from '@agm/core';
import { NgxSliderModule } from '@angular-slider/ngx-slider';
import { SlickCarouselModule } from 'ngx-slick-carousel';
import { NgxLoadingModule } from "ngx-loading";

import { DatepickerModule } from 'ng2-datepicker';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatStepperModule } from '@angular/material/stepper';


import { SharedModule } from '../shared/shared.module';

import { BsDropdownModule } from 'ngx-bootstrap/dropdown';

import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { InternalRoutingModule } from '../internal/internal-routing.module';
import { InternalModule } from '../internal/internal.module';
import { LeagueBannerComponent } from './league-banner/league-banner.component';
import { ViewGamesOnDateComponent } from './view-games-on-date/view-games-on-date.component';
import { RequestScouterComponent } from './request-scouter/request-scouter.component';
import { SportTypeComponent } from './sport-type/sport-type.component';
import { GuestRegistrationComponent } from './guest-registration/guest-registration.component';
import { GuestGeneralLeagueComponent } from './general-league/general-league.component';
import { GuestGameScheduleComponent } from './game-schedule/game-schedule.component';
import { GuestGroupDetailComponent } from './group-detail/group-detail.component';
import { GuestKnockoutStageComponent } from './knockout-stage/knockout-stage.component';
import { InfoBoxComponent } from './info-box/info-box.component';
import { GuestRoundMatchWinnerTeamInfoComponent } from './round-match-winner-team-info/round-match-winner-team-info.component';
import { GuestEliteKnockoutAssignedRolesComponent } from './elite-knockout-assigned-roles/elite-knockout-assigned-roles.component';
import { GuestRoundInfoComponent } from './guest-round-info/guest-round-info.component';


declare var jQuery: any;
export function HttpLoaderFactory(http: HttpClient) {
  return new TranslateHttpLoader(http);
}

@NgModule({
  declarations: [
    GuestUserComponent,
    TopNavComponent,
    SidebarComponent,
    LeagueBannerComponent,
    ViewGamesOnDateComponent,
    RequestScouterComponent,
    SportTypeComponent,
    GuestRegistrationComponent,
    GuestGeneralLeagueComponent,
    GuestGameScheduleComponent,
    GuestGroupDetailComponent,
    GuestKnockoutStageComponent,
    InfoBoxComponent,
    GuestRoundMatchWinnerTeamInfoComponent,
    GuestEliteKnockoutAssignedRolesComponent,
    GuestRoundInfoComponent
  ],
  exports: [GuestGeneralLeagueComponent, GuestGameScheduleComponent, GuestGroupDetailComponent, GuestKnockoutStageComponent, InfoBoxComponent],
  imports: [
    RouterModule,
    InternalModule,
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
  ]
})

export class GuestuserModule {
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
