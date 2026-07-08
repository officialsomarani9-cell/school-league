import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { Router, ActivatedRoute } from '@angular/router';

declare const jQuery: any;
@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  sportType: string = 'football';
  form: FormGroup;
  selectedTab = 'phoneNo';
  passwordType = 'password';
  lang: any = '';
  isLoggedIn = false;
  isLoginFailed = false;
  btnDisabled = false;
  errorMessage = '';
  roles: string[] = [];
  type: string = '';
  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [CountryISO.UnitedStates, CountryISO.UnitedKingdom];
  phoneForm = new FormGroup({
    phone: new FormControl(undefined, [Validators.required])
  });
  isIdAlreadyExist: boolean = false;
  constructor(
    public api: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private storageService: StorageService,
    private fb: FormBuilder,) {
    this.lang = this.api.currentLanguage;
    this.form = this.fb.group({
      iqamaId: [''],
      phone: ['', [Validators.required]],
      password: ['', [
        Validators.required,
        //Validators.pattern('^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$'),
        //Validators.minLength(8)
      ]]
    });
  }

  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type');
    jQuery('body').removeClass('hideSidebar');
    jQuery('body').removeClass('showSidebar');
    this.storageService.removeItem('selectedTab');
    this.storageService.removeItem('iqamaId');
    this.storageService.removeItem('phoneNoObj');
    this.storageService.removeItem('code');
    this.storageService.removeItem('no');

    // Get type from query params first (snapshot for immediate access), then from storage
    const queryType = this.route.snapshot.queryParams['type'];
    if (queryType) {
      this.type = queryType;
      this.sportType = queryType;
      this.storageService.setItem('sportType', queryType);
    } else {
      this.type = this.storageService.getItem('sportType');
      this.sportType = this.storageService.getItem('type');
    }

    // For athletic or taekwondo, default to ID tab and hide phone number tab
    if (this.type === 'athletic' || this.type === 'taekwondo') {
      this.selectedTab = 'iqamaId';
      this.selectTab('iqamaId');
    }

    // Subscribe to query params for changes
    this.route.queryParams.subscribe(params => {
      if (params['type']) {
        this.type = params['type'];
        this.storageService.setItem('type', params['type']);

        // For athletic or taekwondo, default to ID tab and hide phone number tab
        if (this.type === 'athletic' || this.type === 'taekwondo') {
          this.selectedTab = 'iqamaId';
          this.selectTab('iqamaId');
        }
      }
    });

    // Check if user is actually logged in with valid token
    if (this.api.isLoggedIn) {
      this.isLoggedIn = true;
      const user = this.storageService.getUser();
      if (user && user.roles) {
        this.roles = user.roles;
      }
      // If user is already logged in, redirect them away from login page
      // Check actual sportType from user data, not query params
      this.api.syncSportTypeFromUser(user);
      this.router.navigate(this.api.resolveAuthenticatedHomeRoute(user));
    } else {
      // Clear any invalid/stale user data
      this.isLoggedIn = false;
    }
  }

  selectTab(type: any) {
    if (type == 'iqamaId') {
      this.form.controls['iqamaId'].setValidators(Validators.compose([Validators.required, Validators.pattern(this.api.constants.ONE_OR_TWO), Validators.maxLength(10), Validators.minLength(10)]));
      this.form.controls['phone'].setValidators([]);
    }
    if (type == 'phoneNo') {
      this.form.controls['iqamaId'].setValidators([]);
      this.form.controls['phone'].setValidators([Validators.required]);
    }
    this.form.controls['iqamaId'].updateValueAndValidity();
    this.form.controls['phone'].updateValueAndValidity();
    this.selectedTab = type;
  }

  onSubmit(): void {
    if (this.api.isFormValid(this.form)) {
      if (this.isIdAlreadyExist) {
        return
      }
      this.btnDisabled = true;
      let obj: any = {};
      if (this.selectedTab == 'phoneNo') {
        let number = this.form.controls['phone'].value;
        let countryCode = number.dialCode;
        let phone = number.internationalNumber.split(countryCode);
        let phoneNo = phone[1].replace(/\s/g, "");
        obj.countryCode = countryCode;
        obj.phone = phoneNo;

      }
      else if (this.selectedTab == 'iqamaId') {
        obj.id = this.form.controls['iqamaId'].value,

          obj.idType = this.form.controls['iqamaId'].value.charAt(0) == 1 ? 'Saudi' : 'Iqama'
      }
      if (this.sportType == null || this.sportType == undefined || this.sportType == '') {
        obj.sportType = 'football';
      } else {
        obj.sportType = this.sportType;
      }
      obj.password = this.form.controls['password'].value;

      const isAthleticLogin = this.type === 'athletic';
      const isTaekwondoLogin = this.type === 'taekwondo';
      const isAthleticOrTaekwondo = isAthleticLogin || isTaekwondoLogin;

      // This flag controls whether we use the **new Taekwondo/Athletics sidebar flow**
      // (individual-player layout) or the regular process.
      let isIndividualPlayer = isAthleticOrTaekwondo;
      const apiEndpoint = isIndividualPlayer ? this.api.apiUrl.login : this.api.apiUrl.login;

      // For loginPlayer API, only send id and password (no idType, sportType, etc.)
      const loginObj = isIndividualPlayer
        ? { password: this.form.controls['password'].value }
        : obj;

      if (this.selectedTab == 'phoneNo') {
        let number = this.form.controls['phone'].value;
        let countryCode = number.dialCode;
        let phone = number.internationalNumber.split(countryCode);
        let phoneNo = phone[1].replace(/\s/g, "");
        loginObj.countryCode = countryCode;
        loginObj.phone = phoneNo;

      }
      else if (this.selectedTab == 'iqamaId') {
        loginObj.id = this.form.controls['iqamaId'].value,

          loginObj.idType = this.form.controls['iqamaId'].value.charAt(0) == 1 ? 'Saudi' : 'Iqama'
      }
      if (this.sportType == null || this.sportType == undefined || this.sportType == '') {
        loginObj.sportType = 'football';
      } else {
        loginObj.sportType = this.sportType;
      }
      this.api.postData(apiEndpoint, loginObj).subscribe((res: any) => {
        if (res.status === 200) {
          this.storageService.saveUser(res.data);
          this.api.syncSportTypeFromUser(res.data);
          this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
          this.router.navigate(this.api.resolveAuthenticatedHomeRoute(res.data));
        }
      },
        (error) => {
          this.btnDisabled = false;
          //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
        });

      // this.api.postData(apiEndpoint, loginObj).subscribe((res: any) => {
      //   if (res.status === 200) {
      //     // Validate response data before saving
      //     if (!res.data) {
      //       console.error('LoginComponent: Response data is null/undefined', res);
      //       this.api.toastr.error(this.lang == 'en' ? 'Login failed: Invalid response data' : 'فشل تسجيل الدخول: بيانات الاستجابة غير صالحة');
      //       this.btnDisabled = false;
      //       return;
      //     }

      //     // Ensure critical properties are present (especially for individual players)
      //     const userData = { ...res.data };

      //     // 🔐 Forcefully extract and normalize token for individual player (athletic / taekwondo) logins
      //     // so that every next API call has a valid token and never sends "Bearer undefined".
      //     if (isIndividualPlayer) {
      //       const rawData: any = res.data || {};

      //       // Try to read token from the most common locations/shapes
      //       const tokenFromResponse =
      //         rawData.accessToken ||
      //         rawData.token ||
      //         rawData.access_token ||
      //         rawData.jwtToken ||
      //         rawData.jwt ||
      //         rawData.authToken ||
      //         (rawData.tokens && (rawData.tokens.accessToken || rawData.tokens.token)) ||
      //         null;

      //       if (tokenFromResponse) {
      //         (userData as any).accessToken = tokenFromResponse;
      //       }
      //     }
      //     const responseRole = (userData as any)?.role;
      //     const isIndividualPlayerRole = responseRole === 'individual_player';

      //     // Get actual sportType from login response
      //     // For individual players: prioritize playerSportType, then sportType array, then currentSportType
      //     // For regular users: prioritize currentSportType, then sportType array
      //     let responseSportType: string | null = null;

      //     if (isIndividualPlayerRole) {
      //       // Individual players: check playerSportType first (athletic/taekwondo)
      //       const playerSportType = (userData as any)?.playerSportType;
      //       if (playerSportType) {
      //         if (Array.isArray(playerSportType) && playerSportType.length > 0) {
      //           // Use first sport type from array (usually athletic or taekwondo)
      //           responseSportType = playerSportType[0];
      //         } else if (typeof playerSportType === 'string') {
      //           responseSportType = playerSportType;
      //         }
      //       }

      //       // Fallback to sportType if playerSportType not found
      //       if (!responseSportType) {
      //         const sportType = (userData as any)?.sportType;
      //         if (sportType) {
      //           if (Array.isArray(sportType) && sportType.length > 0) {
      //             responseSportType = sportType[0];
      //           } else if (typeof sportType === 'string') {
      //             responseSportType = sportType;
      //           }
      //         }
      //       }

      //       // Fallback to currentSportType
      //       if (!responseSportType) {
      //         responseSportType = (userData as any)?.currentSportType || null;
      //       }

      //       // For individual players, if still no sportType found, use query param (from registration)
      //       // This ensures athletic/taekwondo players don't default to 'football'
      //       if (!responseSportType && this.sportType && 
      //           (this.sportType === 'athletic' || this.sportType === 'taekwondo')) {
      //         responseSportType = this.sportType;
      //       }
      //     } else {
      //       // Regular users: use existing logic (currentSportType, then sportType)
      //       responseSportType = (userData as any)?.currentSportType ||
      //         ((userData as any)?.sportType && Array.isArray((userData as any)?.sportType) && (userData as any)?.sportType.length > 0
      //           ? (userData as any)?.sportType[0]
      //           : (userData as any)?.sportType) ||
      //         this.sportType ||
      //         'football';
      //     }

      //     // Regular sports that should ALWAYS use regular home page (not individual-player)
      //     const regularSports = ['football', 'volleyball', 'handball', 'basketball'];
      //     const isRegularSport = responseSportType ? regularSports.includes(responseSportType.toLowerCase()) : false;

      //     // Roles that should use the **new Taekwondo/Athletics sidebar flow**
      //     // when logging in via Athletic or Taekwondo.
      //     const managementRoles = [
      //       'team_manager',
      //       'referee',
      //       'play_ground_co',
      //       'technical_co',
      //       'worker',
      //       'keeper',
      //       'sela',
      //       'sela_reg_tech_co',
      //       'sela_reg_co',
      //     ];

      //     // Decide final flow based on ACTUAL sportType from response, not query params
      //     // For regular sports (football, volleyball, handball, basketball), ALWAYS use regular home
      //     if (isRegularSport) {
      //       isIndividualPlayer = false;
      //     } else if (responseSportType && (responseSportType.toLowerCase() === 'athletic' || responseSportType.toLowerCase() === 'taekwondo')) {
      //       // Only for Athletic/Taekwondo: check if user should use individual-player flow
      //       let shouldUseNewFlow = false;

      //       // Individual players always use the new sidebar in Athletic/Taekwondo.
      //       if (responseRole === 'individual_player') {
      //         shouldUseNewFlow = true;
      //       }

      //       // Management / coordinator roles listed above ALSO use the new sidebar
      //       // when sport type is Taekwondo or Athletics.
      //       if (responseRole && managementRoles.includes(responseRole)) {
      //         shouldUseNewFlow = true;
      //       }

      //       isIndividualPlayer = shouldUseNewFlow;
      //     } else {
      //       // For any other sport type, use regular home
      //       isIndividualPlayer = false;
      //     }

      //     // Log for debugging (especially for individual players)
      //     if (isIndividualPlayer) {
      //       console.log('LoginComponent: Saving individual player login data', {
      //         hasAccessToken: !!userData.accessToken,
      //         hasScope: !!userData.scope,
      //         scope: userData.scope,
      //         userId: userData._id || userData.id,
      //         dataKeys: Object.keys(userData)
      //       });
      //     }

      //     // Save user data
      //     this.storageService.saveUser(userData);

      //     // Update storage with actual sportType from response (not query params)
      //     // This ensures football/volleyball/handball/basketball users get correct sportType stored
      //     // For individual players, ensures athletic/taekwondo is saved instead of defaulting to football
      //     if (responseSportType) {
      //       this.storageService.setItem('type', responseSportType);
      //       console.log('LoginComponent: Saved sportType to storage:', responseSportType, {
      //         role: responseRole,
      //         isIndividualPlayer: isIndividualPlayerRole,
      //         playerSportType: (userData as any)?.playerSportType,
      //         sportType: (userData as any)?.sportType,
      //         currentSportType: (userData as any)?.currentSportType
      //       });
      //     } else {
      //       // Log warning if sportType couldn't be determined (especially for individual players)
      //       console.warn('LoginComponent: Could not determine sportType from response', {
      //         role: responseRole,
      //         isIndividualPlayer: isIndividualPlayerRole,
      //         playerSportType: (userData as any)?.playerSportType,
      //         sportType: (userData as any)?.sportType,
      //         currentSportType: (userData as any)?.currentSportType,
      //         queryParamSportType: this.sportType
      //       });
      //     }

      //     // Small delay to ensure data is persisted before navigation (especially important for individual players)
      //     setTimeout(() => {
      //       // Verify data was saved correctly
      //       const savedUser = this.storageService.getUser();
      //       if (!savedUser || !savedUser.accessToken) {
      //         console.error('LoginComponent: Failed to save user data or token missing', {
      //           savedUser,
      //           originalData: userData
      //         });
      //         this.api.toastr.error(this.lang == 'en' ? 'Login failed: Could not save user data' : 'فشل تسجيل الدخول: تعذر حفظ بيانات المستخدم');
      //         this.btnDisabled = false;
      //         return;
      //       }

      //       // Verify isLoggedIn is true before navigation (critical for AuthGuard)
      //       if (!this.api.isLoggedIn) {
      //         console.error('LoginComponent: isLoggedIn is false after saving user data', {
      //           savedUser,
      //           isLoggedIn: this.api.isLoggedIn,
      //           hasAccessToken: !!savedUser.accessToken
      //         });
      //         // Retry once more after a short delay
      //         setTimeout(() => {
      //           if (!this.api.isLoggedIn) {
      //             this.api.toastr.error(this.lang == 'en' ? 'Login failed: Authentication check failed' : 'فشل تسجيل الدخول: فشل فحص المصادقة');
      //             this.btnDisabled = false;
      //             return;
      //           }
      //           // Success on retry - route individual players to their home page
      //           this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
      //           if (isIndividualPlayer) {
      //             this.router.navigate(['/individual-player/home']);
      //           } else {
      //             this.api.navigate('home', '');
      //           }
      //           this.btnDisabled = false;
      //         }, 200);
      //         return;
      //       }

      //       // Success - isLoggedIn is true, safe to navigate
      //       // Route individual players (athletic/taekwondo) to individual player home page
      //       this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
      //       if (isIndividualPlayer) {
      //         this.router.navigate(['/individual-player/home']);
      //       } else {
      //         this.api.navigate('home', '');
      //       }
      //       // (res.data.isContractSigned == true) ? this.api.navigate('home', '') : this.api.navigate('profile', '');
      //       this.btnDisabled = false;
      //     }, 100);
      //   }
      // },
      //   (error) => {
      //     this.btnDisabled = false;
      //     //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.messae.ar);
      //   });
    }
  }

  viewIconClick(field: any) {
    if (field == 'password') {
      this.passwordType = this.passwordType == 'password' ? 'text' : 'password';
    }
  }

  checkIdAlreadyExistence(event) {
    this.isIdAlreadyExist = false;
    if (this.form.controls['iqamaId'].hasError('pattern')) {
      return
    }
    let idValue = event?.target.value;
    if (idValue.length == 10) {
      this.api
        .getData(this.api.apiUrl.verifyID, { idNumber: idValue })
        .subscribe({
          next: (resp) => {
            this.isIdAlreadyExist = false;
          },
          error: (error) => {
            this.isIdAlreadyExist = true;
          },
        });
    }
  }

  goBack() {
    this.router.navigate(['/welcome']);
  }

  goToSportType() {
    if (this.sportType) {
      this.storageService.setItem('type', this.sportType);
    }
    this.api.navigate('sportType');
  }

  /**
   * Verify authentication and navigate for athletic/individual players
   * Includes retry logic to ensure isLoggedIn is true before navigation
   */
  private verifyAndNavigateForAthletic(res: any): void {
    let attempts = 0;
    const maxAttempts = 5;

    const checkAndNavigate = () => {
      attempts++;
      const savedUser = this.storageService.getUser();
      const isLoggedInCheck = this.api.isLoggedIn;

      if (!savedUser || !savedUser.accessToken) {
        if (attempts < maxAttempts) {
          setTimeout(checkAndNavigate, 100);
          return;
        }
        console.error('Token not saved correctly after multiple attempts', {
          savedUser,
          isLoggedInCheck,
          attempts
        });
        this.api.toastr.error(this.lang == 'en' ? 'Login failed: Token not found' : 'فشل تسجيل الدخول: الرمز المميز غير موجود');
        this.btnDisabled = false;
        return;
      }

      if (!isLoggedInCheck) {
        if (attempts < maxAttempts) {
          setTimeout(checkAndNavigate, 100);
          return;
        }
        console.error('Auth service says not logged in after multiple attempts', {
          savedUser,
          isLoggedInCheck,
          apiIsLoggedIn: this.api.isLoggedIn,
          attempts
        });
        this.api.toastr.error(this.lang == 'en' ? 'Login failed: Authentication check failed' : 'فشل تسجيل الدخول: فشل فحص المصادقة');
        this.btnDisabled = false;
        return;
      }

      // Success - isLoggedIn is true, safe to navigate
      this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);
      setTimeout(() => {
        this.api.navigate('home', '');
        this.btnDisabled = false;
      }, 100);
    };

    checkAndNavigate();
  }

}