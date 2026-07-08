import { ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-sport-type-popup',
  templateUrl: './sport-type-popup.component.html',
  styleUrls: ['./sport-type-popup.component.css']
})
export class SportTypePopupComponent implements OnChanges {
  @Output() afterSubmit = new EventEmitter<any>()
  @Input() userData: any
  /** When true, popup was opened from profile (profile API); use currentSportType for individual_player. */
  @Input() fromProfileApi = false
  SportsForm: FormGroup;
  firstFormGroup: FormGroup;
  secondFormGroup: FormGroup;
  isLinear: boolean;
  isBtnDisabled: boolean = true;
  educationAdmins: any;
  dropdownSettings = {};
  subEduDropdownSettings = {};
  footballDetails: any = [];
  volleyballDetails: any = [];
  basketballDetails: any = [];
  handballDetails: any;
  sportTypeField: any;
  officeId: any;
  footballCheck: any;
  handballCheck: any;
  volleyballCheck: any;
  basketballCheck: any;
  taekwondoCheck: any;
  athleticCheck: any;
  subEduAdminId: any;
  subEduArray: any[] = [];
  private subEduArrayLoaded = false;
  private initialSportTypes: string[] = []; // Store initial sport types when modal opens
  /** True once the user checks/unchecks any sport in this session; used to hide buttons only on open (view) when all selected, not when user just checked the last item. */
  userHasChangedSelection = false;
  constructor(private _formBuilder: FormBuilder, public api: AuthService, private cdr: ChangeDetectorRef, private storageService: StorageService) {
    this.SportsForm = this._formBuilder.group({
      football: false,
      handball: false,
      basketball: false,
      volleyball: false,
      taekwondo: false,
      athletic: false,
      footballSubEduAdminId: ['']
    });

    this.firstFormGroup = this._formBuilder.group({
      firstCtrl: ['', Validators.required],
    });
    this.secondFormGroup = this._formBuilder.group({
      secondCtrl: ['', Validators.required],
      football_Id: [''],
      volleyball_Id: [''],
      handballball_Id: [''],
      basketball_Id: [''],
      taekwondo_Id: [''],
      athletic_Id: ['']
    });
    this.isLinear = false;


  }

  ngOnInit() {
    this.dropdownSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 2,
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
      noDataAvailablePlaceholderText: this.api.currentLanguage == 'en' ? 'no data avaliable' : 'لا توجد بيانات متاحة',
      allowSearchFilter: true
    };

    const user = this.storageService.getUser();
    this.officeId = user.officeId._id;
    // Properly handle subEducationAdminId - check if it exists and has _id
    if (user.subEducationAdminId) {
      this.subEduAdminId = user.subEducationAdminId._id || user.subEducationAdminId;
    } else {
      this.subEduAdminId = null;
    }
    //this.getSportTypeField();
    this.getSportTypeOtherField();

    this.subEduDropdownSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 1,
      allowSearchFilter: true,
      enableCheckAll: false
    };

    this.getEducationAdminTaekwondo();
  }

  /** True when ball sports (football, handball, basketball, volleyball) should show in manage account popup. */
  get showBallSports(): boolean {
    const st = this.userData?.sportType || [];
    const hasIndividual = st.includes('taekwondo') || st.includes('athletic');
    const hasBall = st.includes('football') || st.includes('handball') || st.includes('basketball') || st.includes('volleyball');
    return !hasIndividual || !!hasBall;
  }

  /** For individual_player from profile API: hide ball sports; only show sports in currentSportType. Otherwise same as showBallSports. */
  get showBallSportsVisible(): boolean {
    if (this.userData?.role === 'individual_player' && this.fromProfileApi) return false;
    return this.showBallSports;
  }

  /** True when taekwondo and athletic should show (when user has ball sports, has taekwondo/athletic, or is individual_player). */
  get showIndividualSports(): boolean {
    if (this.userData?.role === 'individual_player') {
      return true;
    }
    const st = this.userData?.sportType || [];
    const hasBall = st.includes('football') || st.includes('handball') || st.includes('basketball') || st.includes('volleyball');
    const hasIndividual = st.includes('taekwondo') || st.includes('athletic');
    return !!hasBall || !!hasIndividual;
  }

  /**
   * True when taekwondo checkbox should show in manage my account.
   * Only if auth-user's educationAdminId._id is in the educationAdmin (taekwondo) API response.
   */
  get showTaekwondo(): boolean {
    const list = Array.isArray(this.educationAdmins) ? this.educationAdmins : [];
    if (list.length === 0) return false;
    const authUser = this.storageService.getUser();
    const eduAdmin = authUser?.educationAdminId;
    const id = eduAdmin && typeof eduAdmin === 'object' ? eduAdmin._id : (typeof eduAdmin === 'string' ? eduAdmin : null);
    if (!id) return false;
    return list.some((item: any) => item && item._id === id);
  }

  /** True when user is registered for taekwondo (sportType array from profile). Used to display all registered sports in Manage my account. */
  get userHasTaekwondoRegistered(): boolean {
    const st = this.userData?.sportType || [];
    const arr = Array.isArray(st) ? st : [st];
    return arr.some((s: any) => String(s).toLowerCase() === 'taekwondo');
  }

  /** True when user is registered for athletic (sportType array from profile). Used to display all registered sports in Manage my account. */
  get userHasAthleticRegistered(): boolean {
    const st = this.userData?.sportType || [];
    const arr = Array.isArray(st) ? st : [st];
    return arr.some((s: any) => String(s).toLowerCase() === 'athletic');
  }

  /** True when taekwondo checkbox should show: use sportType (all registered sports) so both taekwondo and athletic display when user has both. */
  get showTaekwondoForIndividualPlayer(): boolean {
    if (this.userData?.role !== 'individual_player') return true;
    if (!this.fromProfileApi) return true;
    // Prefer sportType (all registered sports) so Manage my account shows every sport the user is registered on
    if (this.userHasTaekwondoRegistered) return true;
    const current = this.userData?.currentSportType;
    if (Array.isArray(current)) return current.some((s: any) => String(s).toLowerCase() === 'taekwondo');
    return current != null && String(current).toLowerCase() === 'taekwondo';
  }

  /** True when athletic checkbox should show: use sportType (all registered sports) so both taekwondo and athletic display when user has both. */
  get showAthleticForIndividualPlayer(): boolean {
    if (this.userData?.role !== 'individual_player') return true;
    if (!this.fromProfileApi) return true;
    // Prefer sportType (all registered sports) so Manage my account shows every sport the user is registered on
    if (this.userHasAthleticRegistered) return true;
    const current = this.userData?.currentSportType;
    if (Array.isArray(current)) return current.some((s: any) => String(s).toLowerCase() === 'athletic');
    return current != null && String(current).toLowerCase() === 'athletic';
  }

  ngOnChanges(changes: SimpleChanges): void {
    // When userData changes (e.g., modal reopens with updated data), reinitialize
    if (changes['userData'] && changes['userData'].currentValue) {
      this.initializeFormFromUserData();
    }
  }

  ngAfterViewInit(): void {
    this.initializeFormFromUserData();
  }

  private initializeFormFromUserData(): void {
    this.userHasChangedSelection = false; // Reset when modal opens so "view with all selected" hides buttons
    // Store initial sport types for comparison (from profile API: use currentSportType only when fromProfileApi)
    const fromCurrent = this.fromProfileApi ? this.userData?.currentSportType : null;
    const currentArr = fromCurrent != null
      ? (Array.isArray(fromCurrent) ? fromCurrent.map((s: any) => String(s).toLowerCase()) : [String(fromCurrent).toLowerCase()])
      : [];
    this.initialSportTypes = this.userData?.sportType?.length
      ? [...this.userData.sportType]
      : (this.fromProfileApi && this.userData?.role === 'individual_player' ? currentArr : []);

    // Reset form controls first
    Object.keys(this.SportsForm.controls).forEach(key => {
      if (key !== 'footballSubEduAdminId') {
        this.SportsForm.controls[key].patchValue(false);
        this.SportsForm.controls[key].enable();
      }
    });

    // Patch from sportType or, for individual_player when fromProfileApi, from profile API currentSportType
    const sportsToPatch = this.userData?.sportType?.length
      ? this.userData.sportType
      : (this.userData?.role === 'individual_player' && this.fromProfileApi ? currentArr : []);
    if (sportsToPatch?.length) {
      sportsToPatch.forEach((sport: string) => {
        const key = typeof sport === 'string' ? sport.toLowerCase() : String(sport).toLowerCase();
        if (this.SportsForm.controls[key]) {
          this.SportsForm.controls[key].patchValue(true);
          this.SportsForm.controls[key].disable();
        }
      });
      if (this.userData.role == 'worker' || this.userData.role == 'keeper') {
        this.SportsForm.disable();
      }
      // individual_player: view only – disable entire form so player cannot edit or add sports
      if (this.userData.role === 'individual_player') {
        this.SportsForm.disable();
      }
    }
    // individual_player with no sportType: still view-only, disable form
    if (this.userData?.role === 'individual_player') {
      this.SportsForm.disable();
    }

    // football patch data
    if (this.userData.sportTypeField) {
      var footballDetails = this.userData.sportTypeField
        .filter(sport => sport.type === 'football' && sport.details)
        .map(sport => sport.details);
    }

    if (footballDetails?.length > 0) {
      this.footballDetails = footballDetails
    }

    if (this.footballDetails) {
      this.secondFormGroup.get('football_Id')?.patchValue(
        this.footballDetails
      );
    }

    // volleyball patch data

    if (this.userData.sportTypeField) {
      var volleyballDetails = this.userData.sportTypeField
        .filter(sport => sport.type === 'volleyball' && sport.details)
        .map(sport => sport.details);
    }

    if (volleyballDetails?.length > 0) {
      this.volleyballDetails = volleyballDetails
    }


    if (this.volleyballDetails) {
      this.secondFormGroup.get('volleyball_Id')?.patchValue(
        this.volleyballDetails
      );
    }
    //  handball patch data

    if (this.userData.sportTypeField) {
      var handballDetails = this.userData.sportTypeField
        .filter(sport => sport.type === 'handball' && sport.details)
        .map(sport => sport.details);
    }

    if (handballDetails?.length > 0) {
      this.handballDetails = handballDetails
    }


    if (this.handballDetails) {
      this.secondFormGroup.get('handballball_Id')?.patchValue(
        this.handballDetails
      );
    }

    // basketball patch data
    if (this.userData.sportTypeField) {
      var basketballDetails = this.userData.sportTypeField
        .filter(sport => sport.type === 'basketball' && sport.details)
        .map(sport => sport.details);
    }

    if (basketballDetails?.length > 0) {
      this.basketballDetails = basketballDetails
    }


    if (this.basketballDetails) {
      this.secondFormGroup.get('basketball_Id')?.patchValue(
        this.basketballDetails
      );
    }

    this.updateSportsSelectionState();
    this.cdr.detectChanges();
  }

  getSportTypeField() {
    let obj: any = {};
    //  obj.sportType = 'Football';
    // Only add subEduAdminId if it exists and is not null/undefined/empty
    if (this.subEduAdminId) {
      obj.subEduAdminId = this.subEduAdminId;
    }
    this.api.getData(this.api.apiUrl.getSportTypeField, obj).subscribe((res: any) => {

      this.sportTypeField = res.data;
      let footballDetails = this.sportTypeField
        .filter(sport => sport.type === 'football' && sport.details)
        .map(sport => sport.details);

      if (footballDetails.length > 0) {
        this.footballDetails = footballDetails[0]
      }


    })
  }

  /** Hit educationAdmin API with sportType=taekwondo (always taekwondo for this popup). */
  getEducationAdminTaekwondo(): void {
    const obj: any = { sportType: 'taekwondo' };
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res: any) => {
      if (res?.status === 200 && res?.data) {
        this.educationAdmins = Array.isArray(res.data) ? res.data : res.data?.data ?? [];
        this.cdr.detectChanges();
      }
    });
  }

  getSportTypeOtherField() {
    let obj: any = {};
    //  obj.sportType = 'Other Sports';
    // Only add subEduAdminId if it exists and is not null/undefined/empty
    if (this.subEduAdminId) {
      obj.subEduAdminId = this.subEduAdminId;
    }
    this.api.getData(this.api.apiUrl.getSportTypeField, obj).subscribe((res: any) => {

      this.sportTypeField = res.data;


      let volleyballDetails = this.sportTypeField
        .filter(sport => sport.type === 'volleyball' && sport.details)
        .map(sport => sport.details);

      let basketballDetails = this.sportTypeField
        .filter(sport => sport.type === 'basketball' && sport.details)
        .map(sport => sport.details);

      let handballDetails = this.sportTypeField
        .filter(sport => sport.type === 'handball' && sport.details)
        .map(sport => sport.details);

      let footballDetails = this.sportTypeField
        .filter(sport => sport.type === 'football' && sport.details)
        .map(sport => sport.details);

      if (footballDetails.length > 0) {
        this.footballDetails = footballDetails[0]
      }

      if (volleyballDetails.length > 0) {
        this.volleyballDetails = volleyballDetails[0]
      }

      if (basketballDetails.length > 0) {
        this.basketballDetails = basketballDetails[0]
      }

      if (handballDetails.length > 0) {
        this.handballDetails = handballDetails[0]
      }
    })
  }


  onCheckboxChange(_sport: string, _isChecked: boolean) {
    this.userHasChangedSelection = true; // User is changing selection so keep Confirm/Cancel visible even if they check last item
    this.updateSportsSelectionState();
    this.cdr.detectChanges();
  }

  /**
   * Returns the sport form control keys that are visible in the simple "Manage my account" modal.
   * Must match the template exactly: uses showBallSportsVisible, showIndividualSports, showTaekwondo,
   * showTaekwondoForIndividualPlayer, showAthleticForIndividualPlayer.
   */
  getVisibleSportKeysForSimpleModal(): string[] {
    const keys: string[] = [];
    const isV2 = this.api.constants?.version === 'v2';

    if (this.showBallSportsVisible) {
      keys.push('football');
    }
    if (this.showBallSportsVisible && !isV2) {
      keys.push('handball', 'basketball', 'volleyball');
    }
    if (this.showIndividualSports && (this.showTaekwondo && this.showTaekwondoForIndividualPlayer || this.userHasTaekwondoRegistered)) {
      keys.push('taekwondo');
    }
    if (this.showIndividualSports && (this.showAthleticForIndividualPlayer || this.userHasAthleticRegistered)) {
      keys.push('athletic');
    }
    return keys;
  }

  /**
   * True when all sport types that are visible in the "Manage my account" modal are selected.
   */
  allVisibleSportTypesSelected(): boolean {
    const visibleKeys = this.getVisibleSportKeysForSimpleModal();
    if (visibleKeys.length === 0) return false;
    const raw = this.SportsForm.getRawValue();
    return visibleKeys.every(key => raw[key] === true);
  }

  /**
   * Hide Confirm/Cancel only when modal opened with all already selected (view time).
   * When user has checked/unchecked anything (add time), keep buttons visible so they can click Confirm.
   */
  shouldHideConfirmCancelButtons(): boolean {
    return this.allVisibleSportTypesSelected() && !this.userHasChangedSelection;
  }

  private updateSportsSelectionState(): void {
    this.isBtnDisabled = true;
    this.footballCheck = this.SportsForm.value.football;
    this.handballCheck = this.SportsForm.value.handball;
    this.volleyballCheck = this.SportsForm.value.volleyball;
    this.basketballCheck = this.SportsForm.value.basketball;
    this.taekwondoCheck = this.SportsForm.value.taekwondo;
    this.athleticCheck = this.SportsForm.value.athletic;

    if (this.footballCheck || this.handballCheck || this.volleyballCheck || this.basketballCheck || this.taekwondoCheck || this.athleticCheck) {
      this.isBtnDisabled = false;
    }

    const footballSubEduControl = this.SportsForm.get('footballSubEduAdminId');

    if (this.SportsForm.value.football === true) {
      this.secondFormGroup.controls['football_Id'].setValidators([Validators.required]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
      footballSubEduControl?.setValidators([Validators.required]);
      this.loadSubEducationAdmins();
    } else {
      this.secondFormGroup.controls['football_Id'].setValidators([]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
      footballSubEduControl?.setValue('');
      footballSubEduControl?.setValidators([]);
    }

    if (this.SportsForm.value.basketball === true) {
      this.secondFormGroup.controls['basketball_Id'].setValidators([Validators.required]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
    } else {
      this.secondFormGroup.controls['basketball_Id'].setValidators([]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
    }

    if (this.SportsForm.value.volleyball === true) {
      this.secondFormGroup.controls['volleyball_Id'].setValidators([Validators.required]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
    } else {
      this.secondFormGroup.controls['volleyball_Id'].setValidators([]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
    }

    if (this.SportsForm.value.handball === true) {
      this.secondFormGroup.controls['handballball_Id'].setValidators([Validators.required]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
    } else {
      this.secondFormGroup.controls['handballball_Id'].setValidators([]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
    }

    // Taekwondo and Athletic don't require field selection, just sport type selection
    if (this.SportsForm.value.taekwondo === true) {
      this.secondFormGroup.controls['taekwondo_Id'].setValidators([]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
    } else {
      this.secondFormGroup.controls['taekwondo_Id'].setValidators([]);
    }

    if (this.SportsForm.value.athletic === true) {
      this.secondFormGroup.controls['athletic_Id'].setValidators([]);
      this.secondFormGroup.controls['secondCtrl'].setValidators([]);
    } else {
      this.secondFormGroup.controls['athletic_Id'].setValidators([]);
    }

    this.secondFormGroup.controls['football_Id'].updateValueAndValidity();
    this.secondFormGroup.controls['basketball_Id'].updateValueAndValidity();
    this.secondFormGroup.controls['volleyball_Id'].updateValueAndValidity();
    this.secondFormGroup.controls['handballball_Id'].updateValueAndValidity();
    this.secondFormGroup.controls['taekwondo_Id'].updateValueAndValidity();
    this.secondFormGroup.controls['athletic_Id'].updateValueAndValidity();
    this.secondFormGroup.controls['secondCtrl'].updateValueAndValidity();
    footballSubEduControl?.updateValueAndValidity();
  }


  submit() {
    const data = this.SportsForm.getRawValue();
    const sportType = Object.keys(data).filter(key => data[key]);
    const footballSubEduAdminId = this.SportsForm.get('footballSubEduAdminId')?.value;

    if (this.SportsForm.get('football')?.value && this.SportsForm.get('footballSubEduAdminId')?.invalid) {
      this.SportsForm.get('footballSubEduAdminId')?.markAsTouched();
      return;
    }

    const payload: any = { sportType };

    if (footballSubEduAdminId) {
      payload.personalInformation = { 'subEducationAdminId': footballSubEduAdminId };
    }

    this.api.putData(this.api.apiUrl.update, payload)
      .subscribe((resp) => {
        if (resp.status == 200) {
          // Update initial sport types to match the newly saved state
          this.initialSportTypes = [...sportType];
          // Update userData to reflect the new state so it's correct when modal reopens
          if (this.userData) {
            this.userData.sportType = [...sportType];
          }
          // Update storage service user data if available
          const storedUser = this.storageService.getUser();
          if (storedUser) {
            storedUser.sportType = [...sportType];
            // Store updated user back to storage using saveUser method
            this.storageService.saveUser(storedUser);
          }
          this.api.toastr.success(this.api.currentLanguage == 'en' ? 'You have been registered in the new sport successfully' : 'تم تسجيلك بنجاح في الرياضة الجديدة');
          this.afterSubmit.emit("change");
          this.api.hideModal();
        }
      });
  }

  finalSubmit() {
    if (this.api.isFormValid(this.secondFormGroup)) {
      const data = this.SportsForm.getRawValue();
      const sportType = Object.keys(data).filter(key => data[key]);
      const footballSubEduAdminId = this.SportsForm.get('footballSubEduAdminId')?.value;
      let sportTypeField: any = {
        football: "",
        handball: "",
        basketball: "",
        volleyball: "",
        taekwondo: "",
        athletic: ""
      };
      if (this.secondFormGroup.get('football_Id')?.value[0]?._id) {
        sportTypeField.football = this.secondFormGroup.get('football_Id')?.value[0]?._id
      }

      if (this.secondFormGroup.get('handballball_Id')?.value[0]?._id) {
        sportTypeField.handball = this.secondFormGroup.get('handballball_Id')?.value[0]?._id
      }

      if (this.secondFormGroup.get('basketball_Id')?.value[0]?._id) {
        sportTypeField.basketball = this.secondFormGroup.get('basketball_Id')?.value[0]?._id
      }
      if (this.secondFormGroup.get('volleyball_Id')?.value[0]?._id) {
        sportTypeField.volleyball = this.secondFormGroup.get('volleyball_Id')?.value[0]?._id
      }

      if (sportTypeField.volleyball == '') {
        delete sportTypeField.volleyball
      }

      if (sportTypeField.football == '') {
        delete sportTypeField.football
      }

      if (sportTypeField.handball == '') {
        delete sportTypeField.handball
      }

      if (sportTypeField.basketball == '') {
        delete sportTypeField.basketball
      }

      if (sportTypeField.taekwondo == '') {
        delete sportTypeField.taekwondo
      }

      if (sportTypeField.athletic == '') {
        delete sportTypeField.athletic
      }

      const payload: any = { sportType, sportTypeField };

      if (footballSubEduAdminId) {
        payload.subEducationAdminId = footballSubEduAdminId;
      }

      this.api.putData(this.api.apiUrl.update, payload)
        .subscribe((resp) => {
          if (resp.status == 200) {
            // Update initial sport types to match the newly saved state
            this.initialSportTypes = [...sportType];
            // Update userData to reflect the new state so it's correct when modal reopens
            if (this.userData) {
              this.userData.sportType = [...sportType];
            }
            // Update storage service user data if available
            const storedUser = this.storageService.getUser();
            if (storedUser) {
              storedUser.sportType = [...sportType];
              // Store updated user back to storage using saveUser method
              this.storageService.saveUser(storedUser);
            }
            this.api.toastr.success(this.api.currentLanguage == 'en' ? 'You have been registered in the new sport successfully' : 'تم تسجيلك بنجاح في الرياضة الجديدة');
            this.afterSubmit.emit("change");
            this.api.hideModal();
          }
        });
    }
  }

  private loadSubEducationAdmins(): void {
    if (this.subEduArrayLoaded) {
      this.patchDefaultSubEducationAdmin();
      return;
    }

    const obj: any = {};
    const storedUser = this.storageService.getUser ? this.storageService.getUser() : null;
    const educationAdminId = this.userData?.educationAdminId?._id ||
      this.userData?.educationAdminId ||
      storedUser?.educationAdminId?._id ||
      storedUser?.educationAdminId;
    if (!educationAdminId) {
      return;
    }
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = 'football';
    } else {
      obj.eduAdminId = educationAdminId;
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res: any) => {
      const data = res?.data || [];
      this.subEduArray = Array.isArray(data) ? data : data?.data || [];

      this.subEduArrayLoaded = true;
      this.patchDefaultSubEducationAdmin();
    });
  }

  private patchDefaultSubEducationAdmin(): void {
    const control = this.SportsForm.get('footballSubEduAdminId');
    if (!control || control.value) {
      return;
    }

    // const preferredId = this.subEduAdminId || this.userData?.subEducationAdminId?._id || this.userData?.subEducationAdminId;
    // if (!preferredId) {
    //   return;
    // }

    // if (this.subEduArray.find((item: any) => item?._id === preferredId)) {
    //   control.setValue(preferredId, { emitEvent: false });
    //   control.updateValueAndValidity();
    // }
  }

}
