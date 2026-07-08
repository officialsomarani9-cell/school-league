import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { TranslateService, TranslateLoader, TranslateModule, TranslateDefaultParser } from '@ngx-translate/core';
import { an } from '@fullcalendar/core/internal-common';
import { Route, Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { take, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
declare const jQuery: any;
@Component({
  selector: 'app-onboarding',
  templateUrl: './onboarding.component.html',
  styleUrls: ['./onboarding.component.css']
})
export class OnboardingComponent {
  leagueStatus: any = []
  sportType: any = 'football';
  currentDataId: any;
  lang: any = '';
  athleticRoleData: any = null;
  // Account Activation Modal
  public showAccountActivationModal: boolean = false;
  /** Set to true to show the "Watch Courses" button on the landing page */
  public showWatchCoursesButton: boolean = false;
  public loginForm!: FormGroup;
  public showPassword: boolean = false;
  public isLoggingIn: boolean = false;
  public showVerificationMessage: boolean = false;
  private errorToastShown: boolean = false;
  private loginSubscription: any = null;

  constructor(
    public api: AuthService,
    public translate: TranslateService,
    public router: Router,
    private route: ActivatedRoute,
    private storageService: StorageService,
    private fb: FormBuilder,
    private toastr: ToastrService) {
    this.lang = this.api.currentLanguage;
    this.getLeagueStatus();
    this.initLoginForm();
  }

  ngOnInit(): void {
    jQuery('body').attr('sport', 'football');
    this.storageService.removeItem('type');

    // Initialize "Watch Courses" visibility from any existing session flag
    const storedWatchCourses = this.storageService.getItem('guest_showWatchCourses');
    this.showWatchCoursesButton = storedWatchCourses === 'true';
    // If navigated from login "Continue as guest", open account verification modal
    const openModal = this.route.snapshot.queryParams['openModal'];
    const typeFromQuery = this.route.snapshot.queryParams['type'];
    if (typeFromQuery) {
      this.sportType = typeFromQuery;
      this.storageService.setItem('type', typeFromQuery);
    }
    if (openModal === 'guestActivation') {
      setTimeout(() => this.openAccountActivationModal(), 100);
    }
    // Fetch athletic role data on initialization
    this.getAthleticRoleData('boy');
    this.getGuestSettings();
    let self = this;
    jQuery(document).ready(function () {
      //var classes1 = $(children[0]).prop('classList');
      //  console.log('classes1', classes1)
      // $('.onboarding').addClass('slide1');

      jQuery('.slider').slick({
        slidesToShow: 5,
        slidesToScroll: self.api.constants.footballOnlyMode == true ? 0 : 1,
        arrows: self.api.constants.footballOnlyMode == true ? false : true,
        dots: false,
        // fade: true,
        speed: 300,
        rtl: self.api.currentLanguage == 'ar' ? true : false,
        infinite: true,
        centerMode: true,
        centerPadding: '0px',
        autoplaySpeed: 5000,
        autoplay: self.api.constants.footballOnlyMode == true ? false : true,
        //   	responsive: [
        //   {
        //     breakpoint: 991,
        //     settings: {
        //       slidesToShow: 5,
        //     }
        //   },
        //   {
        //     breakpoint: 767,
        //     settings: {
        //       slidesToShow: 5,
        //     }
        //   }
        // ]
      });
      let dataAttr = 'football';

      self.api.constants?.footballOnlyMode == true ? jQuery('.slick-slider').slick('slickSetOption', 'draggable', false, true) : '';

      jQuery('.slick-slider').on('afterChange', function (event, slick, currentSlide, nextSlide) {

        self.api.constants?.footballOnlyMode == true ? jQuery('.slick-slider').slick('slickPause') : '';

        var dataId = jQuery('.slick-current').attr("data-slick-index");
        console.log('dataId', dataId)
        self.currentDataId = dataId
        if (dataId == 0 || dataId == 6) {
          // jQuery('.onboarding').css({"background-image": "url(assets/images/welcome_bg.png)"}); 
          dataAttr = 'football';
          //.css({"background-image": "url(image)"});  
        }
        if (dataId == 1 || dataId == 7) {
          // jQuery('.onboarding').css({"background-image": "url(assets/images/volleyball_bg.png)"}); 
          dataAttr = 'volleyball';
        }
        if (dataId == 2 || dataId == 8) {
          // jQuery('.onboarding').css({"background-image": "url(assets/images/athletics_bg.png)"}); 
          dataAttr = 'athletic';
          self.getAthleticRoleData('boy'); // Fetch role data for boy gender
        }
        if (dataId == 3 || dataId == 9) {
          // jQuery('.onboarding').css({"background-image": "url(assets/images/handball_bg.png)"}); 
          dataAttr = 'handball';
        }
        if (dataId == 4 || dataId == 10) {
          // jQuery('.onboarding').css({"background-image": "url(assets/images/basketball_bg.png)"}); 
          dataAttr = 'basketball';
        }
        if (dataId == 5 || dataId == 11) {
          // jQuery('.onboarding').css({"background-image": "url(assets/images/taekwondo_bg.png)"}); 
          dataAttr = 'taekwondo';
        }
        if (dataAttr != 'football') {
          // jQuery('.footballSec').css('display', 'none');
          jQuery('.commingSoon').css('display', 'block');
        }
        else {
          jQuery('.commingSoon').css('display', 'none');
          //jQuery('.footballSec').css('display', 'block');
        }
        jQuery('.onboarding').attr('dataId', dataAttr);
        jQuery('.commingSoon').attr('dataId', dataAttr);
        self.sportType = dataAttr;
      });
    });
  }

  getGuestSettings() {
    this.api.getData(this.api.apiUrl.getGuestSettings, {}).subscribe((res: any) => {
      if (res?.status === 200 && Array.isArray(res?.data?.settingData)) {
        const courseVisibility = res.data.settingData.find((item: any) => item?.type === 'courseVisibility');
        // Spec: if ishide === true -> show button; if false -> hide button
        this.showWatchCoursesButton = courseVisibility.ishide === true;
      }
    });
  }

  goTo(page: any, type: any) {
    jQuery('body').attr('sport', type);
    this.storageService.setItem('type', type)
    if (page == 'login') {
      this.api.navigate('/login');
    } else if (page == 'sportType') {
      this.api.navigate('/sportType');
    } else if (page == 'guestRegistration') {
      this.router.navigate(['/guestRegistration']);
    } else {
      this.router.navigate([page, type]);
    }
  }

  getLeagueStatus() {
    // this.leagueStatus = [{"sportType":"football","status":true,"boy":true,"girl":true},
    //     {"sportType":"volleyball","status":true,"boy":true,"girl":true},
    //     {"sportType":"handball","status":true,"boy":true,"girl":true},
    //     {"sportType":"basketball","status":true,"boy":true,"girl":true}];  
    this.api.getData(this.api.apiUrl.leagueStatus, {}).subscribe((res: any) => {
      if (res.status === 200) {
        this.leagueStatus = res.data;
      }
    });


  }
  checkSportStatus(type: any) {
    if (this.leagueStatus.length > 0) {
      // if (type == 'athletics') {
      //   return false
      // }
      return this.leagueStatus.find((obj) => obj.sportType == type)?.status
    }
  }

  getAthleticRoleData(gender: string = 'boy') {
    const params = {
      sportType: 'athletic',
      gender: gender
    };
    this.api.getData(this.api.apiUrl.disableUserRole, params).subscribe((res: any) => {
      if (res.status === 200 && res.data && res.data.roles && res.data.roles.length > 0) {
        this.athleticRoleData = res.data;
        console.log('Athletic Role Data:', this.athleticRoleData);
      }
    }, (error) => {
      console.error('Error fetching athletic role data:', error);
    });
  }

  private initLoginForm(): void {
    this.loginForm = this.fb.group({
      id: ['', [Validators.required, Validators.pattern(/^[12]\d{9}$/), Validators.minLength(10), Validators.maxLength(10)]],
      password: ['', [Validators.required, Validators.maxLength(10)]]
    });
  }

  public onIdInput(event: any): void {
    const input = event.target;
    const value = input.value;
    // Remove any non-numeric characters
    const numericValue = value.replace(/[^0-9]/g, '');
    // Update the form control value
    this.loginForm.patchValue({ id: numericValue }, { emitEvent: false });
  }

  public openAccountActivationModal(): void {
    // Always allow opening the modal regardless of sport type or registration status
    this.showAccountActivationModal = true;
  }

  public closeAccountActivationModal(): void {
    this.showAccountActivationModal = false;
    this.loginForm.reset();
    this.showPassword = false;
    this.showVerificationMessage = false;
  }

  public togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  public onLogin(): void {
    // Prevent double button click
    if (this.isLoggingIn) return;

    if (!this.loginForm.valid) {
      this.toastr.error('Please fill all required fields');
      return;
    }

    // Reset error toast flag for new login attempt
    this.errorToastShown = false;
    this.isLoggingIn = true;

    // Clear previous toast messages
    this.toastr.clear();

    const payload = {
      lang: (this.translate.currentLang || this.api.currentLanguage || 'en').toLowerCase(),
      id: this.loginForm.value.id,
      password: this.loginForm.value.password
    };

    // Unsubscribe from any previous subscription to prevent multiple calls
    if (this.loginSubscription) {
      this.loginSubscription.unsubscribe();
      this.loginSubscription = null;
    }

    this.loginSubscription = this.api.postData(this.api.apiUrl.getGuestProfile, payload)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          this.isLoggingIn = false;
          this.errorToastShown = false; // allow 1222222222 next login attempt to show toast

          this.showVerificationMessage = true;

          const checkUser = response?.data?.checkUser || response?.data;
          const userId = checkUser?._id ?? this.loginForm.value.id;
          const firstName = checkUser?.firstName ?? 'User';
          const lastName = checkUser?.lastName ?? '';
          const userType = checkUser?.type ?? 'player';
          const gender = checkUser?.gender ?? 'boy';
          const isCertificateWatched = checkUser?.isCertificateWatched || response?.data?.isCertificateWatched || false;

          // ishide key controls visibility of "Watch Courses" button
          const isHideRaw =
            checkUser?.ishide ??
            response?.data?.checkUser?.ishide ??
            response?.data?.ishide ??
            response?.ishide;

          const showWatchCourses =
            isHideRaw === true ||
            isHideRaw === 'show' ||
            isHideRaw === 'SHOW';

          const coursesHidden =
            checkUser?.courseshidden === true ||
            response?.data?.checkUser?.courseshidden === true ||
            response?.data?.courseshidden === true;

          // Save data
          localStorage.setItem('guest_login_users', `${firstName} ${lastName}`);
          sessionStorage.setItem('guest_login_userId', userId);
          sessionStorage.setItem('guest_login_userName', `${firstName} ${lastName}`);
          sessionStorage.setItem('guest_login_userType', userType);
          sessionStorage.setItem('guest_login_gender', gender);
          sessionStorage.setItem('guest_login_displayId', this.loginForm.value.id);
          if (isCertificateWatched) {
            sessionStorage.setItem('guest_isCertificateWatched', 'true');
          }
          this.showWatchCoursesButton = showWatchCourses;
          this.storageService.setItem('guest_showWatchCourses', showWatchCourses ? 'true' : 'false');
          this.storageService.setItem('guest_coursesHidden', coursesHidden ? 'true' : 'false');

          setTimeout(() => {
            this.closeAccountActivationModal();

            if (coursesHidden === true) {
              const validSteps = ['splash', 'videos', 'survey', 'score', 'certificate'];

              const displayIdFromLogin = this.loginForm.value.id || '';
              const logoutStepKey = displayIdFromLogin
                ? `guest_logout_step_${displayIdFromLogin}`
                : '';
              let stepFromLogout: string | null = null;
              if (logoutStepKey) {
                const savedLogoutStep = localStorage.getItem(logoutStepKey);
                if (savedLogoutStep && validSteps.includes(savedLogoutStep)) {
                  stepFromLogout = savedLogoutStep;
                }
              }

              // Also check the generic "current step" key saved on each step change
              const userIdForStep = userId;
              let stepFromCurrent: string | null = null;
              if (userIdForStep) {
                const currentStepKey = `guest_current_step_${userIdForStep}`;
                const savedCurrentStep = localStorage.getItem(currentStepKey);
                if (savedCurrentStep && validSteps.includes(savedCurrentStep)) {
                  stepFromCurrent = savedCurrentStep;
                }
              }

              const stepToRestore = stepFromLogout || stepFromCurrent || 'videos';

              this.router.navigate(['/guestRegistration'], {
                queryParams: {
                  step: stepToRestore,
                  loggedIn: true
                }
              });
            } else {
              this.router.navigate(['/sportType'], { replaceUrl: true });
            }
          }, 1300);
        },
        error: (error) => {
          // Prevent multiple toasts for the same error
          if (this.errorToastShown) {
            this.isLoggingIn = false;
            return;
          }

          this.errorToastShown = true;
          this.isLoggingIn = false;

          // Clear any existing toasts first
          this.toastr.clear();

          // Extract message from backend (supports object with en/ar like in "Courses will be available soon")
          let message = '';
          const rawMessage = error?.error?.message;

          if (typeof rawMessage === 'object' && rawMessage !== null) {
            const lang = (this.translate.currentLang || this.api.currentLanguage || 'en').toLowerCase();
            if (lang === 'ar' && rawMessage.ar) {
              message = rawMessage.ar;
            } else if (lang === 'en' && rawMessage.en) {
              message = rawMessage.en;
            } else {
              message = rawMessage.en || rawMessage.ar || '';
            }
          } else if (typeof rawMessage === 'string') {
            message = rawMessage;
          } else if (error?.message) {
            message = error.message;
          }

          if (!message) {
            message = this.lang === 'ar'
              ? 'فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.'
              : 'Login failed. Please try again.';
          }

          this.toastr.error(message);
        }
      });
  }




  public onSignup(): void {
    this.storageService.removeGuestSession();
    // localStorage.removeItem(this.VIDEO_PROGRESS_KEY);

    // Clear sessionStorage
    sessionStorage.removeItem('guest_login_userId');
    sessionStorage.removeItem('guest_login_userName');
    sessionStorage.removeItem('guest_login_userType');

    // Clear all localStorage items related to guest
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('guest_') || key.startsWith('GUEST_'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
    // Store sportType in localStorage when user clicks signup
    if (this.sportType) {
      this.storageService.setItem('type', this.sportType);
    }
    // Navigate to guest registration page (step 1 - new account)
    this.closeAccountActivationModal();
    this.router.navigate(['/guestRegistration'], { queryParams: { showSkip: 'true' } });
  }
}
