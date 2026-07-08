import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DigitalSignComponent } from './digital-sign/digital-sign.component';
import { TranslateLoader, TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../_services/auth.service';
import { StorageService } from '../_services/storage.service';
import { HttpClient } from '@angular/common/http';
import { httpTranslateLoader } from '../app.module';
import { AllowOnlyAlphabetDirective } from '../allow-only-alphabet.directive';
import { AllownumbersonlyDirective } from '../allownumbersonly.directive';
import { AllowEnglishOrArabicOnlyDirective } from '../allow-english-or-arabic-only.directive';
import { AcceptEnglishArabicNumberAndSpaceDirective } from '../accept-english-arabic-number-and-space.directive';
import { FullCalendarModule } from '@fullcalendar/angular';
import { AllowOnlyArabicDirective } from '../allow-only-arabic.directive';
import { AllowOnlyEnglishDirective } from '../allow-only-english.directive';
declare var jQuery: any;


@NgModule({
  declarations: [
    DigitalSignComponent,
    AllowOnlyAlphabetDirective,
    AllownumbersonlyDirective,
    AllowEnglishOrArabicOnlyDirective,
    AcceptEnglishArabicNumberAndSpaceDirective,
    AllowOnlyArabicDirective,
    AllowOnlyEnglishDirective
  ],
  imports: [
    CommonModule,
    FullCalendarModule,
    TranslateModule.forRoot({
      loader: {
        provide: TranslateLoader,
        useFactory: httpTranslateLoader,
        deps: [HttpClient]
      }
    })
  ],
  exports: [
    DigitalSignComponent,
    TranslateModule,
    FullCalendarModule,
    AllowOnlyAlphabetDirective,
    AllownumbersonlyDirective,
    AllowEnglishOrArabicOnlyDirective,
    AcceptEnglishArabicNumberAndSpaceDirective,
    AllowOnlyArabicDirective,
    AllowOnlyEnglishDirective
  ]
})
export class SharedModule { 
  constructor(public translate: TranslateService,
    public api: AuthService,
    private storageService: StorageService) {
    var lang = this.storageService.getItem('lang') ||'ar';
    translate.addLangs(['en', 'ar']);
    api.currentLanguage = lang;
    translate.use(lang ||'ar');

    if(lang == 'ar') {
      jQuery('body').addClass('right-to-left');
      jQuery('body').attr("dir","rtl");
      jQuery('body').attr("lang","ar");
    }
    else
    {
      jQuery('body').removeClass('right-to-left');
      jQuery('body').attr("dir","ltr");
      jQuery('body').attr("lang","en");
    }
  }
}
