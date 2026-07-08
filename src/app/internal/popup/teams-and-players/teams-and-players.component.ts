import {
  EventEmitter,
  Input,
  OnInit,
  Output,
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  TemplateRef,
  ViewChild,
} from "@angular/core";

import {
  Validators,
  FormBuilder,
  FormGroup,
  FormControl,
  NonNullableFormBuilder,
  AbstractControl,
  ValidationErrors,
  FormArray,
} from "@angular/forms";
import {
  CountryISO,
  PhoneNumberFormat,
  SearchCountryField,
} from "ngx-intl-tel-input";
import { MatStepper } from "@angular/material/stepper";
import { NgbDate, NgbDateStruct } from "@ng-bootstrap/ng-bootstrap";
import { DateFormatterService, DateType } from "ngx-hijri-gregorian-datepicker";
import {
  START_WITH_ONE,
  START_WITH_TWO,
  system,
} from "src/app/_services/constants";
import { AuthService } from "src/app/_services/auth.service";
import { StorageService } from "src/app/_services/storage.service";
import { ActivatedRoute, Router } from "@angular/router";
import { LeagueScopeService } from "src/app/_services/league-scope.service";
declare var jQuery: any;
@Component({
  selector: "app-teams-and-players",
  templateUrl: "./teams-and-players.component.html",
  styleUrls: ["./teams-and-players.component.css"],
})
export class TeamsAndPlayersComponent implements OnInit {
  sportType: string = "football";
  @ViewChild("stepper") private myStepper: MatStepper;
  @ViewChild("thankyouPopup") thankyouPopup: TemplateRef<any>;
  @Output() teamAdded: EventEmitter<any> = new EventEmitter();
  @Output() team: EventEmitter<any> = new EventEmitter();
  @Output() playerAddedOrEdited: EventEmitter<any> = new EventEmitter();
  @Output() finalSubmit: EventEmitter<any> = new EventEmitter();
  @Output() newTeamAdded: EventEmitter<any> = new EventEmitter();
  @Input() recievedPlayerId: any = null;
  @Input() data: any = null;
  @Input() role: any = "add";
  @Input() recievedTeamId = null;
  @Input() totalTeams = null;
  minPlayers: any = 0;
  @Input() source = null;
  isMedicalImage = true;
  isNationalImage = true;
  ismukeenImage = true;
  isIqamaImage = true;
  thumbnaiMedicalImg: string;
  originalMedicalImg: string;
  showCrossButton: boolean = true;
  originalIqamaIdImgUrl: any;
  thumbnailIqamaIdImgUrl: any;
  teamId: any;
  whoPlayedFor: boolean;
  saudiIdAlreadyExist: boolean;
  iqamaIdAlreadyExist: boolean;
  btnDisabled = false;
  isPlayerRegisteredInLeague: boolean = false; // Flag to track if player is registered in league
  action: any = "";
  date: NgbDate;
  maxGreg: any = {};
  minGreg: any = {};
  minHijri: any = {};
  maxHijri: any = {};
  convertedDOB: any;
  selectedDate: NgbDateStruct;
  selectedDateType = DateType.Gregorian;
  preferredCountries: CountryISO[] = [
    CountryISO.UnitedStates,
    CountryISO.UnitedKingdom,
  ];
  SearchCountryField = SearchCountryField;
  customDatePkr: any = "customDatePkr";
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  separateDialCode = true;
  user: any;
  fullName: string = "";
  regId: any;
  natId: any;
  userImg: string = "";
  email: string = "";
  private verifyIdTimer: any;

  stepperValue = 1;
  playerFormGroup: FormGroup;
  dobUpdateFormGroup: FormGroup;
  isLinear = false;
  selectedType: string = "";
  nationalitiesArray: any;
  allNationalitiesArray: any;
  hijeriDOB: boolean;
  gorginaDOB: boolean;
  secondFormGroup: any;

  dropdownSettings: {};
  selectedLang: any;
  teamFormGroup: FormGroup;
  teamData: any;
  stepper: MatStepper;
  thumbnail: string | null;
  thumbnailIdImgUrl: string | null;
  thumbnailIBANUrl: string;
  thumbnailLicUrl: string;
  imgError: boolean;
  original: any;
  originalIdImgUrl: any;
  originalIBANUrl: any;
  thirdFormGroup: any;
  originalLicUrl: any;
  personalInformation: FormGroup<{
    educationAdminId: FormControl<string | null>;
    officeId: FormControl<string | null>;
    schoolId: FormControl<string | null>;
    firstName: FormControl<string | null>;
    lastName: FormControl<string | null>;
    middleName: FormControl<string | null>;
    saudiId: FormControl<string | null>;
    iqamaId: FormControl<string | null>;
    iqamaNationality: FormControl<string | null>;
    dob: FormControl<string | null>;
    phone: FormControl<string | null>;
  }>;
  eduArray: any;
  public nationalitySearch: FormControl = new FormControl();
  educationAdminIdSearch: FormControl<any>;
  officeIdSearch: FormControl<any>;
  schoolIdSearch: FormControl<any>;
  selectedChoiceValue: any;
  nationalitiesArrayAll: any = [];
  clubPlayerList: any;
  educationLevelsList: any;
  selectedEduLevelObj: any;
  playerPositionsList: any;
  medicalConditionsList: any;
  medicalCondition: any = "";
  leagueStatusSettings: {
    singleSelection: boolean;
    idField: string;
    textField: string;
    selectAllText: string;
    unSelectAllText: string;
    itemsShowLimit: number;
    allowSearchFilter: boolean;
  };
  sportTypeArr: any[];
  selectedGameType: any;
  filteredSportsTypeList: any;
  public boysLevels: any;
  public girlsLevels: any;
  public eduLvlAgeGroup: any;
  isTeamEduLevelEdited: boolean;
  btnClicked: any;
  IsAllowedToEditIdNo: boolean = true;
  teamPlayerList: any;
  allTeamPlayerLimits: any;
  suggestedTeamName: string = '';

  constructor(
    private storageService: StorageService,
    public api: AuthService,
    private leagueScopeService: LeagueScopeService,
    private activeRoute: ActivatedRoute,
    private _formBuilder: NonNullableFormBuilder,
    private dateFormatterService: DateFormatterService,
    private changeDetection: ChangeDetectorRef
  ) {
    this.teamFormGroup = this._formBuilder.group({
      name: ["", [Validators.required]],
      schoolLevel: ["", [Validators.required]],
      teamSportType: ["", [Validators.required]],
      // system: [''],
      sportType: [""],
      schoolId: [''],
      teamNo: ['', [Validators.required]],
      teamName: ['']
    });

    this.playerFormGroup = this._formBuilder.group({
      teamId: ["", Validators.required],
      profileImage: [{ thumbnail: "", original: "" }],
      firstName: ["", Validators.required],
      middleName: ["", Validators.required],
      firstNameArabic: ["", Validators.required],
      middleNameArabic: ["", Validators.required],
      lastNameArabic: ["", Validators.required],
      lastName: ["", Validators.required],
      dob: ["", Validators.required],
      convertedDOB: [""],
      position: [""],
      nationalityType: ["saudi", Validators.required],
      nationality: [[]],
      nationalId: [
        "",
        [
          Validators.required,
          Validators.pattern(START_WITH_ONE),
          Validators.minLength(10),
          Validators.maxLength(10),
        ],
      ],
      iqamaId: [""],
      withIqama: [false],
      governmentId: [""],
      nationalIdCopy: [{ thumbnail: "", original: "" }],
      iqamaIdCopy: [{ thumbnail: "", original: "" }],
      muqeemId: [""],
      muqeemIdCopy: [{ thumbnail: "", original: "" }],
      phone: [""],
      countryCode: [""],
      playerPhoneObj: [""],
      parentPhone: [""],
      parentPhoneCountryCode: [""],
      parentPhoneObj: ["", Validators.required],
      isPlayedFor: ["", Validators.required],
      // playedFor: [""],
      clubNameText: [""],
      sportsAcademy: [""],
      isMedicalllyFit: ["", Validators.required],
      medicalSituationReport: [{ thumbnail: "", original: "" }],
      medicalDescription: [""],
      playerExpDescription: [""],
      medicalDisclaimer: [false, [this.trueCheckboxValidator]],
      allowToShoot: [false, [this.trueCheckboxValidator]],
    });

    // this.dobUpdateFormGroup = this.
    this.dobUpdateFormGroup = this._formBuilder.group({
      items: this._formBuilder.array([]), // form array initialization
    });
  }
  ngOnInit(): void {
    this.getProfile();
    this.sportType = this.storageService.getItem("type");
    this.leagueStatusSettings = {
      singleSelection: true,
      idField: "_id",
      textField: this.api.currentLanguage == "en" ? "en" : "ar",
      selectAllText:
        this.api.currentLanguage == "en" ? "Select all" : "اختر الكل",
      unSelectAllText:
        this.api.currentLanguage == "en" ? "UnSelect all" : "إلغاء تحديد الكل",
      itemsShowLimit: 3,
      allowSearchFilter: false,
    };
    this.user = this.storageService.getUser();
    if (this.role == 'add') {
      this.getDropDownListData();
      this.getPlayerListData();
    }
    this.teamData = null;
    this.showCrossButton = true;
    this.teamFormGroup.reset();
    this.selectedLang = this.api.currentLanguage;

    this.nationalities();
    this.teamFormGroup.controls["schoolLevel"].setValue(null);
    this.dropdownSettings = {
      singleSelection: true,
      idField: "code",
      textField: this.selectedLang === "en" ? "name" : "name_ar",
      selectAllText: "Select All",
      unSelectAllText: "UnSelect All",
      itemsShowLimit: 3,
      allowSearchFilter: true,
    };
    if (this.data != null) {
    }
    if (this.role == "edit" && this.recievedTeamId) {
      this.getTeamData(this.recievedTeamId);
    }
    if (
      this.role == "editPlayer" &&
      this.recievedPlayerId &&
      this.recievedTeamId
    ) {
      this.getPlayerTeamParticipatedOngoingLeague();
      this.getTeamData(this.recievedTeamId, " ");
      this.getTeamPlayerDetail(this.recievedPlayerId, this.recievedTeamId);
      this.playerFormGroup.controls["allowToShoot"].disable();
    }
    if (this.role == "addNewPlayer") {
      this.getTeamData(this.recievedTeamId, "");
    }

    this.getMinDate();

    jQuery(".fade").removeClass("player_reg");

    this.nationalitySearch.valueChanges.subscribe(() => {
      let search = this.nationalitySearch.value.toLowerCase();
      let dataall = this.nationalitiesArray;
      if (search) {
        let filteredData: any = [];
        if (this.api.currentLanguage == "en") {
          dataall.forEach((element) => {
            if (element.name.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element);
            }
          });
        } else {
          dataall.forEach((element) => {
            if (element.name_ar.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element);
            }
          });
        }

        this.nationalitiesArray = filteredData;
      } else {
        this.nationalitiesArray = this.nationalitiesArrayAll;
      }
    });

    // Set initial school name
    // this.teamFormGroup.patchValue({
    //   schoolId: this.user.schoolId?.ar || this.user.schoolId?.en
    // });

    // 👇 Whenever form changes, auto-update suggested name
    this.teamFormGroup.valueChanges.subscribe(() => {
      this.updateSuggestedTeamName();
    });
  }

  createDobUpdateForm(item): FormGroup {
    return this._formBuilder.group({
      name: [
        {
          value:
            this.api.currentLanguage == "en"
              ? item.fullName
              : item.arabicFullName || "",
          disabled: true,
        },
      ],
      dob: [null, Validators.required],
      convertedDOB: [""],
      playerId: [item._id],
    });
  }

  nationalities() {
    let tempArr: any = [];
    this.api
      .getDataFromFile("../../../assets/json-files/CountriesName.json")
      .subscribe((data: any): void => {
        Object.keys(data).forEach((key) => {
          tempArr.push(data[key]);
        });
        this.nationalitiesArray = tempArr;
        this.nationalitiesArrayAll = tempArr;
      });
  }
  onNationalityTypeChange(event: any) {
    this.saudiIdAlreadyExist = false;
    this.iqamaIdAlreadyExist = false;
    this.isPlayerRegisteredInLeague = false; // Reset flag when nationality type changes
    let value = event.value;
    this.selectedType = "";
    this.playerFormGroup.controls["nationalityType"].patchValue(value);
    this.selectedType = value != "" ? value : "";

    if (this.selectedType == "other") {
      this.playerFormGroup.get("withIqama")?.patchValue(false);
      this.playerFormGroup.get("nationality")?.reset([]);
      this.playerFormGroup
        .get("nationality")
        ?.setValidators([Validators.required]);
      this.playerFormGroup.get("governmentId")?.reset("");
      this.playerFormGroup.get("governmentId")?.setValidators([]);
      this.playerFormGroup.get("nationalId")?.reset("");
      this.playerFormGroup.get("nationalId")?.setValidators([]);
      this.playerFormGroup.get("muqeemId")?.reset("");
      this.playerFormGroup.get("muqeemId")?.setValidators([]);
      this.playerFormGroup
        .get("muqeemIdCopy")
        ?.reset({ thumbnail: "", original: "" });

      this.playerFormGroup
        .get("nationalIdCopy")
        ?.reset({ thumbnail: "", original: "" });
      this.playerFormGroup.get("iqamaId")?.reset("");
      this.playerFormGroup.get("iqamaId")?.setValidators([]);
      this.playerFormGroup
        .get("iqamaIdCopy")
        ?.reset({ thumbnail: "", original: "" });
    } else {
      this.playerFormGroup.get("nationalId")?.reset("");
      this.playerFormGroup.get("nationalId")?.setValidators([]);
      this.playerFormGroup
        .get("nationalIdCopy")
        ?.reset({ thumbnail: "", original: "" });
      this.playerFormGroup.get("governmentId")?.reset("");
      this.playerFormGroup.get("governmentId")?.setValidators([]);

      this.playerFormGroup.get("iqamaId")?.reset("");
      this.playerFormGroup.get("iqamaId")?.setValidators([]);
      this.playerFormGroup
        .get("iqamaIdCopy")
        ?.reset({ thumbnail: "", original: "" });

      this.playerFormGroup.get("muqeemId")?.reset("");
      this.playerFormGroup
        .get("muqeemId")
        ?.setValidators([
          Validators.required,
          Validators.pattern(START_WITH_TWO),
          Validators.minLength(10),
          Validators.maxLength(10),
        ]);

      this.playerFormGroup.get("nationality")?.reset([]);
      this.playerFormGroup
        .get("nationality")
        ?.setValidators([Validators.required]);

      this.playerFormGroup
        .get("nationalityType")
        ?.setValidators([Validators.required]);
      this.playerFormGroup.get("nationalityType")?.patchValue(value);
      this.thumbnailIdImgUrl = "";
    }

    this.playerFormGroup.get("nationalId")?.updateValueAndValidity();
    this.playerFormGroup.get("nationality")?.updateValueAndValidity();
    this.playerFormGroup.get("iqamaId")?.updateValueAndValidity();
    this.playerFormGroup.get("governmentId")?.updateValueAndValidity();
    this.playerFormGroup.get("iqamaIdCopy")?.updateValueAndValidity();
    this.playerFormGroup.get("muqeemId")?.updateValueAndValidity();
  }

  selectEduLevel(gender: any) {
    const selectedLevelId = this.teamFormGroup.value.schoolLevel;
    if (selectedLevelId) {
      this.selectedEduLevelObj = this.educationLevelsList.find(
        (level) => level._id === selectedLevelId
      );

      // get Team Player List
      if (this.role == "edit") {
        let obj: any = {
          teamId: this.teamId,
          educationLevel: this.selectedEduLevelObj._id,
        };
        this.api.loaderOn(true);
        this.api
          .getData(this.api.apiUrl.teamsPlayers, obj)
          .subscribe((res: any) => {
            this.teamPlayerList = res.data.data;
          });
      }
    }
  }



  saveTeamDetails(stepper: MatStepper) {
    const postData: any = {};
    const selectedLevelId = this.teamFormGroup.value.schoolLevel;
    if (selectedLevelId) {
      const matchedLevel = this.educationLevelsList.find(
        (level) => level._id === selectedLevelId
      );
      const gender = matchedLevel.gender;

      this.myStepper = stepper;
      postData["teamName"] = this.teamFormGroup.value.name;
      postData["teamNo"] = this.teamFormGroup.value.teamNo;
      postData["name"] = this.teamFormGroup.value.teamName;
      postData["schoolLevel"] = this.teamFormGroup.value.schoolLevel;
      this.teamFormGroup.value.teamSportType.length
        ? (postData["teamSportType"] =
          this.teamFormGroup.value.teamSportType[0]._id)
        : "";
      // postData['sportType'] = this.teamFormGroup.value.teamSportType[0]._id;

      // postData['system'] = this.api.constants.system;
      postData["sportType"] = "football";
      postData["gender"] = gender == "boys" ? "boy" : "girl";
    }
    if (this.api.isFormValid(this.teamFormGroup)) {
      this.api
        .postData(this.api.apiUrl.team, postData)
        .subscribe((resp: any) => {
          if (resp.status == 200) {
            this.showCrossButton = false;
            this.playerFormGroup.get("teamId")?.patchValue(resp.data._id);
            this.getTeamData(resp.data._id);
            jQuery(".fade").addClass("player_reg");
            this.role = "addNewPlayer";
            this.teamAdded.emit(this.role);
          }
        });
    }
  }

  getTeamData(teamId, type?: string) {
    this.btnDisabled = true;
    this.teamId = teamId;
    this.playerFormGroup.get("teamId")?.patchValue(teamId);
    this.api
      .getData(this.api.apiUrl.teams, { teamId: teamId })
      .subscribe((resp: any) => {
        if (resp.status == 200) {
          this.getAllTeamPlayerLimits()
          this.btnDisabled = false;
          this.teamData = resp.data.data[0];
          this.sportType = this.teamData.teamSportType;
          this.eduLvlAgeGroup = this.teamData?.educationLevelDetails[0];
          if (this.eduLvlAgeGroup?.ageGroup) {
            this.minGreg = this.eduLvlAgeGroup?.ageGroup[0].minGregorianYear;
            this.maxGreg = this.eduLvlAgeGroup?.ageGroup[0].maxGregorianYear;
            this.minHijri = this.eduLvlAgeGroup?.ageGroup[0].minYear;
            this.maxHijri = this.eduLvlAgeGroup?.ageGroup[0].maxYear;
          }
          this.selectedGameType = this.teamData.teamSportType;
          if (this.teamData.teamSportType) {
            this.getDropDownListData();
            this.getPlayerListData();
          }
          this.setYearBasedOnEducationLevels(
            this.minGreg,
            this.maxGreg,
            this.minHijri,
            this.maxHijri
          );

          // let dateObj = new Date();
          // let currYear = dateObj.getUTCFullYear();
          // let user = this.storageService.getUser();
          // let yearsArr = this.teamData.educationLevelDetails[0].en_year.split(' ');
          // let year = yearsArr[0];
          // let minYr = currYear - (Number(year) + 2);
          // let maxYr = currYear - (Number(year) - 2);
          // if (this.teamData.educationLevelDetails.length > 0) {

          //   if (this.api.constants.version != 'v2') {
          //     let yearsArr = this.teamData.educationLevelDetails[0].en_year.split(' ');
          //     let year = yearsArr[0];
          //     if (user.gender == 'boy') {
          //       let minYr = currYear - (Number(year) + 2);
          //       let maxYr = currYear - (Number(year) - 2);
          //       this.setYearBasedOnEducationLevels(minYr, maxYr, year, year);

          //     }
          //     else if (user.gender == 'girl') {
          //       if (this.teamData.educationLevelDetails[0].en == 'Primary') {
          //         let minYr = currYear - (Number(year) + 2);
          //         let maxYr = currYear - (Number(year) - 2);
          //         this.setYearBasedOnEducationLevels(minYr, maxYr, year, year);
          //         this.minGreg = { year: minYr, month: 1, day: 1 };
          //         this.maxGreg = { year: maxYr, month: 12, day: 31 };

          //         this.minHijri = { year: (this.dateFormatterService.GetTodayHijri().year) - (Number(year) + 2), month: 1, day: 1 };
          //         this.maxHijri = { year: (this.dateFormatterService.GetTodayHijri().year) - (Number(year) - 2), month: 12, day: 30 };
          //       }
          //       else if (this.teamData.educationLevelDetails[0].en == 'Secondary' || this.teamData.educationLevelDetails[0].en == 'High school') {
          //         let splitYear = year.split('-'); //Secondary = 13-15, High school = 16-18
          //         let minYr = currYear - (Number(splitYear[1]) + 2);
          //         let maxYr = currYear - (Number(splitYear[0]) - 2);
          //         this.setYearBasedOnEducationLevels(minYr, maxYr, splitYear[1], splitYear[0]);
          //       }
          //     }
          //   } else {
          //     // for V2 system
          //     this.setYearBasedOnV2EducationLevels(this.teamData.educationLevelDetails[0].en);
          //   }
          // }

          if (this.role == "edit" || type == "addAnotherPerson") {
            this.teamFormGroup.patchValue(this.teamData);
            this.teamFormGroup.patchValue({ name: this.teamData.teamName ? this.teamData.teamName : this.teamData.name });
            return;
          }
          if (!type) {
            this.myStepper.next();
          }
        }
      });

  }

  getAllTeamPlayerLimits() {
    let obj: any = {};
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getAllTeamPlayerLimits, obj).subscribe(
      (res: any) => {
        if (res.status === 200) {
          this.allTeamPlayerLimits = res.data.limits;
          let checkEnable = this.checkEnabledPermissions(this.teamData.schoolLevel,
            this.teamData.teamSportType,
            this.teamData.gender
          );
          this.minPlayers = checkEnable.playerLimit && checkEnable.playerLimit.min ? checkEnable.playerLimit.min : 0;
        }
      },
      (error) => { }
    );
  }
  checkEnabledPermissions(eduLevelId: any, sportType: any, gender: any) {
    let checkEnable = this.allTeamPlayerLimits.find(
      (limit) =>
        limit?.educationLevel?._id === eduLevelId &&
        limit?.sportType === sportType &&
        limit?.gender === gender
    );
    return checkEnable;
  }

  // Set Years of Player YOB field based on selected Education Level of the Team
  setYearBasedOnEducationLevels(
    minGregYr: any,
    maxGregYr: any,
    minHijriYr: any,
    maxHijriYr: any
  ) {
    this.minGreg = { year: minGregYr, month: 1, day: 1 };
    this.maxGreg = { year: maxGregYr, month: 12, day: 31 };
    this.minHijri = { year: minHijriYr, month: 1, day: 1 };
    this.maxHijri = { year: maxHijriYr, month: 12, day: 31 };

    // this.minHijri = { year: (this.dateFormatterService.GetTodayHijri().year) - (Number(minHijriYr) + 2), month: 1, day: 1 };
    // this.maxHijri = { year: (this.dateFormatterService.GetTodayHijri().year) - (Number(maxHijriYr) - 2), month: 12, day: 30 };
  }

  setYearBasedOnV2EducationLevels(eduLevel: any) {
    let enabledYOB = this.api.getEnabledYOB(
      this.dateFormatterService.GetTodayHijri().year
    );
    let eduLevelList = enabledYOB.find((obj) => obj.eduLevel == eduLevel);
    if (eduLevelList) {
      this.minGreg = { year: eduLevelList.minYear, month: 1, day: 1 };
      this.maxGreg = { year: eduLevelList.maxYear, month: 12, day: 31 };

      this.minHijri = { year: eduLevelList.minHijriYear, month: 1, day: 1 };
      this.maxHijri = { year: eduLevelList.maxHijriYear, month: 12, day: 30 };
    }
  }

  getDate(event: any) {
    this.hijeriDOB = false;
    this.gorginaDOB = false;
    this.playerFormGroup.controls["dob"].patchValue("");
    if (event != null) {
      this.playerFormGroup.controls["dob"].patchValue(event);
    }
    setTimeout(() => {
      let btnType = "";
      btnType = jQuery(".btn.active").text();
      btnType = btnType.toString().trim();
      this.gorginaDOB =
        btnType == "Gregorian" || btnType == "ميلادي" ? true : false;
      this.hijeriDOB = btnType == "Hijri" || btnType == "هجري" ? true : false;
      if (event != null) {
        if (this.hijeriDOB == true) {
          this.convertedDOB = this.dateFormatterService.ToGregorian(event);
        }
        if (this.gorginaDOB == true) {
          this.convertedDOB = event;
        }
        this.playerFormGroup.get("convertedDOB")?.patchValue(this.convertedDOB);
      }
    }, 1000);
  }

  onClickDatepickerField() {
    jQuery(".customDatePkr .btn.btn-secondary").css("display", "none");
    jQuery(".customDatePkr .btn.btn-primary").css("display", "none");
  }

  hideModel() {
    this.teamData = null;
    jQuery(".fade").remove();
  }

  uploadImg(file: any, imgType: any) {
    // if (imgType == 'profileImg') {
    //   this.thumbnail = '';
    // }
    // if (imgType == 'nationalIdNoImg') {
    //   this.thumbnailIdImgUrl = '';
    // }
    // if (imgType == 'IqamaIdNoImg') {
    //   this.thumbnailIdImgUrl = '';
    // }
    // if (imgType == 'ibanCopy') {
    //   this.thumbnailIBANUrl = '';
    // }
    // if (imgType == 'licCopy') {
    //   this.thumbnailLicUrl = '';
    // }
    // if (imgType == 'medicalImg') {
    //   this.thumbnaiMedicalImg = '';
    //   this.originalMedicalImg = '';
    // }
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0) return;

    const mimeType = files[0].type;
    // if (mimeType.match(/image\/*/) == null) {
    //   this.imgError = true;
    //   return;
    // }
    const formData = new FormData();
    formData.append("file", file.target.files[0]);
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe(
      (res: any) => {
        if (res.status == 200) {
          if (imgType == "profileImg") {
            this.thumbnail = res.data.thumbnailUrl;
            this.original = res.data.originalUrl;
            this.playerFormGroup.controls["profileImage"].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
          }

          if (imgType == "ibanCopy") {
            this.thumbnailIBANUrl = res.data.thumbnailUrl;
            this.originalIBANUrl = res.data.originalUrl;
            this.thirdFormGroup.controls["ibanCopy"].patchValue(
              this.originalIBANUrl
            );
            this.thirdFormGroup.value.ibanCopy = this.originalIBANUrl;
          }
          if (imgType == "licCopy") {
            this.thumbnailLicUrl = res.data.thumbnail;
            this.originalLicUrl = res.data.original;
          }
          if (imgType == "medicalImg") {
            this.thumbnaiMedicalImg = res.data.thumbnailUrl;
            this.originalMedicalImg = res.data.originalUrl;
            this.playerFormGroup.controls["medicalSituationReport"].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            if (mimeType == "application/pdf") {
              this.isMedicalImage = false;
            } else {
              this.isMedicalImage = true;
            }
          }
          if (imgType == "nationalIdNoImg") {
            this.thumbnailIdImgUrl = res.data.thumbnailUrl;
            this.originalIdImgUrl = res.data.originalUrl;
            this.playerFormGroup.controls["nationalIdCopy"].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            if (mimeType == "application/pdf") {
              this.isNationalImage = false;
            } else {
              this.isNationalImage = true;
            }
          }
          if (imgType == "IqamaIdNoImg") {
            this.thumbnailIqamaIdImgUrl = res.data.thumbnailUrl;
            this.originalIqamaIdImgUrl = res.data.originalUrl;
            this.playerFormGroup.controls["iqamaIdCopy"].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            if (mimeType == "application/pdf") {
              this.isIqamaImage = false;
            } else {
              this.isIqamaImage = true;
            }
          }
          if (imgType == "mukeemIdNoImg") {
            this.playerFormGroup.controls["muqeemIdCopy"].patchValue({
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            });
            if (mimeType == "application/pdf") {
              this.ismukeenImage = false;
            } else {
              this.ismukeenImage = true;
            }
          }
        }
      },
      (error) => {
        //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
      }
    );
  }

  openMedicalInfoFile() {
    window.open('assets/images/med_doc.png', '_blank');
  }

  changeClub(event) {
    let value;
    value = event.value;

    if (value == "sports_academies") {
      this.playerFormGroup.get("isPlayedFor")?.patchValue(value);
      // Make sportsAcademy mandatory
      this.playerFormGroup.get("sportsAcademy")?.setValidators([Validators.required]);
      this.playerFormGroup.get("sportsAcademy")?.updateValueAndValidity();
      // Remove validators from clubNameText
      this.playerFormGroup.get("clubNameText")?.setValidators([]);
      this.playerFormGroup.get("clubNameText")?.reset("");
      this.playerFormGroup.get("clubNameText")?.updateValueAndValidity();
    } else if (value == "club_player") {
      this.playerFormGroup.get("isPlayedFor")?.patchValue(value);
      // Make clubNameText mandatory
      this.playerFormGroup.get("clubNameText")?.setValidators([Validators.required]);
      this.playerFormGroup.get("clubNameText")?.updateValueAndValidity();
      // Remove validators from sportsAcademy
      this.playerFormGroup.get("sportsAcademy")?.setValidators([]);
      this.playerFormGroup.get("sportsAcademy")?.reset("");
      this.playerFormGroup.get("sportsAcademy")?.updateValueAndValidity();
    } else {
      this.playerFormGroup.get("isPlayedFor")?.patchValue(value);
      // Remove validators from both fields
      this.playerFormGroup.get("clubNameText")?.setValidators([]);
      this.playerFormGroup.get("clubNameText")?.reset("");
      this.playerFormGroup.get("clubNameText")?.updateValueAndValidity();
      this.playerFormGroup.get("sportsAcademy")?.setValidators([]);
      this.playerFormGroup.get("sportsAcademy")?.reset("");
      this.playerFormGroup.get("sportsAcademy")?.updateValueAndValidity();
    }

    if (value == "none_of_above") {
      this.playerFormGroup.get("isPlayedFor")?.patchValue(value);
    }

    if (value == "others") {
      this.playerFormGroup.get("playerExpDescription")?.setValidators([]);
    } else {
      this.playerFormGroup.get("playerExpDescription")?.setValidators([]);
      this.playerFormGroup.get("playerExpDescription")?.reset("");
    }
    this.playerFormGroup.get("playerExpDescription")?.updateValueAndValidity();
  }

  changeMedicalRedioButton(value: boolean) {
    this.thumbnaiMedicalImg = "";
    this.playerFormGroup.get("isMedicalllyFit")?.patchValue(value);
    if (value == true) {
      this.playerFormGroup
        .get("medicalSituationReport")
        ?.reset({ thumbnail: "", original: "" });
    }
  }

  submitPlayerForm(type: string) {
    if (this.sportType == "football") {
      this.playerFormGroup.get("position")?.setValidators([Validators.required]);
      this.playerFormGroup.get("position")?.updateValueAndValidity();
    }
    this.playerFormGroup.get("teamId")?.patchValue(this.teamId);
    if (this.api.isFormValid(this.playerFormGroup)) {
      if (!this.playerFormGroup.get("allowToShoot")?.value) {
        this.playerFormGroup.removeControl("allowToShoot");
      }
      this.btnDisabled = true;
      //player

      if (this.playerFormGroup.get("playerPhoneObj")?.value) {
        let enteredPhoneNo = this.playerFormGroup.get("playerPhoneObj")?.value;
        let number = enteredPhoneNo;
        let countryCode = number.dialCode;
        let phone = number.internationalNumber.split(countryCode);
        let phoneNo = phone[1].replace(/\s/g, "");
        this.playerFormGroup.get("phone")?.patchValue(phoneNo);
        this.playerFormGroup.get("countryCode")?.patchValue(countryCode);
      }
      //parent
      if (this.playerFormGroup.get("parentPhoneObj")?.value) {
        let enteredParentPhoneNo =
          this.playerFormGroup.get("parentPhoneObj")?.value;
        let parentNumber = enteredParentPhoneNo;
        let parentCountryCode = parentNumber.dialCode;
        let parentPhone =
          parentNumber.internationalNumber.split(parentCountryCode);
        let parentPhoneNo = parentPhone[1].replace(/\s/g, "");
        this.playerFormGroup.get("parentPhone")?.patchValue(parentPhoneNo);
        this.playerFormGroup
          .get("parentPhoneCountryCode")
          ?.patchValue(parentCountryCode);
      } else {
        this.playerFormGroup.removeControl("parentPhoneObj");
        this.playerFormGroup.removeControl("parentPhone");
      }

      let data: any = {};
      let nationalityObj: any = {};
      data = this.playerFormGroup.value;
      if (this.sportType != "football") {
        delete data.position;
      }
      if (this.playerFormGroup.get("nationality")?.value.length > 0) {
        nationalityObj = this.nationalitiesArray.find(
          (obj) => obj.code == this.playerFormGroup.get("nationality")?.value
        );
        data.nationality = [
          {
            code: nationalityObj?.code,
            name: nationalityObj?.name,
            name_ar: nationalityObj?.name_ar,
          },
        ];
      }
      // Only include clubNameText if club_player is selected and text is entered
      if (data.isPlayedFor === 'club_player' && data.clubNameText && data.clubNameText.trim()) {
        // clubNameText is already in data, keep it
      } else {
        delete data.clubNameText;
      }
      // Only include sportsAcademy if sports_academies is selected and text is entered
      if (data.isPlayedFor === 'sports_academies' && data.sportsAcademy && data.sportsAcademy.trim()) {
        // sportsAcademy is already in data, keep it
      } else {
        delete data.sportsAcademy;
      }
      // Remove playedFor from data
      delete data.playedFor;
      this.api.postData(this.api.apiUrl.addTeamPlayer, data).subscribe({
        next: (resp) => {
          this.teamFormGroup.reset();
          this.playerFormGroup.reset();
          this.playerFormGroup.addControl(
            "parentPhoneObj",
            new FormControl("")
          );

          // this.playerFormGroup.get("playedFor")?.setValidators([]);
          this.playerFormGroup.get("muqeemId")?.reset("");
          this.playerFormGroup.get("muqeemId")?.setValidators([]);
          this.playerFormGroup.get("iqamaId")?.reset("");
          this.playerFormGroup.get("iqamaId")?.setValidators([]);
          this.playerFormGroup.get("governmentId")?.reset("");
          this.playerFormGroup.get("governmentId")?.setValidators([]);
          this.playerFormGroup.get("nationality")?.reset([]);
          this.playerFormGroup.get("nationality")?.setValidators([]);
          // this.playerFormGroup.get("playedFor")?.updateValueAndValidity();
          this.playerFormGroup.get("nationality")?.updateValueAndValidity();
          this.playerFormGroup.get("muqeemId")?.updateValueAndValidity();
          this.playerFormGroup.get("iqamaId")?.updateValueAndValidity();
          this.playerFormGroup.get("governmentId")?.updateValueAndValidity();

          this.getDate(null);
          this.selectedDate = { day: 0, month: 0, year: 0 };
          this.selectedDateType = DateType.Gregorian;
          this.thumbnail = null;
          this.thumbnailIdImgUrl = null;
          this.thumbnailIqamaIdImgUrl = null;
          this.selectedType = "";
          this.playerAddedOrEdited.emit(resp.data.teamId);
          if (type == "confirmAndNext") {
            this.teamAdded.emit("submit");
            this.api
              .getData(this.api.apiUrl.teams, { teamId: this.teamId })
              .subscribe((resp: any) => {
                if (resp.status == 200) {
                  this.teamData = resp.data.data[0];
                  this.btnDisabled = false;

                  //this.api.hideModal()
                  this.playerFormGroup.reset();
                  this.api.showModal(this.thankyouPopup, "dialog-centered");
                  jQuery(".fade").addClass("open-contractZoom");
                }
              });
            this.api.toastr.success(
              this.api.currentLanguage == "en"
                ? resp.message.en
                : resp.message.ar
            );
          }
          if (type == "addAnother") {
            this.api.toastr.success(
              this.api.currentLanguage == "en"
                ? "Player has been added successfully"
                : "تم اضافة اللاعب بنجاح"
            );
            this.getTeamData(this.teamId);
            this.team.emit(type);
          }
        },
        error: (error) => {
          this.btnDisabled = false;
        },
      });
    }
  }

  addAnotherPlayer() {
    this.submitPlayerForm("addAnother");
  }

  UpdateData(template: any, btn: any) {
    this.btnClicked = btn;
    this.isTeamEduLevelEdited = false;
    if (this.role == "edit") {
      // ✅ Check if form is valid
      if (!this.teamFormGroup.valid) {
        this.teamFormGroup.markAllAsTouched(); // highlight invalid fields
        return; // stop further execution
      }

      if (this.role == "edit" && this.teamPlayerList?.length > 0) {
        this.isTeamEduLevelEdited = true;
        // Get the selected age group for the confirmation message
        const selectedLevelId = this.teamFormGroup.get("schoolLevel")?.value;
        const selectedLevel = this.educationLevelsList.find(
          (level) => level._id === selectedLevelId
        );
        const selectedAgeGroup = selectedLevel
          ? this.api.currentLanguage === "en"
            ? selectedLevel.en
            : selectedLevel.ar
          : "";

        // Update DOB limitations based on new education level
        this.updateDobLimitationsForNewEducationLevel(selectedLevel);
      }
    } else {

      if (this.role == 'editPlayer') {
        if (!this.playerFormGroup.valid) {
          this.playerFormGroup.markAllAsTouched(); // highlight invalid fields
          return; // stop further execution
        }
      }
    }
    this.api.showModal(template, "dialog-centered");
    jQuery(".fade").addClass("open-contractZoom");
    // jQuery('.modalblock').removeClass('open-contractZoom');
  }

  updateDobLimitationsForNewEducationLevel(selectedLevel: any) {
    if (selectedLevel) {
      if (this.api.constants.version === "v2") {
        this.setYearBasedOnV2EducationLevels(selectedLevel.en);
      } else {
        // For non-v2, you might need to extract year information from the education level
        // This depends on your data structure
        const minYear = selectedLevel.ageGroup[0].minGregorianYear || 2000;
        const maxYear = selectedLevel.ageGroup[0].maxGregorianYear || 2010;
        const minHijriYear = selectedLevel.ageGroup[0].minYear || 1420;
        const maxHijriYear = selectedLevel.ageGroup[0].maxYear || 1430;
        this.setYearBasedOnEducationLevels(
          minYear,
          maxYear,
          minHijriYear,
          maxHijriYear
        );
      }
    }
  }

  getSelectedAgeGroup(): string {
    const selectedLevelId = this.teamFormGroup.get("schoolLevel")?.value;
    const selectedLevel = this.educationLevelsList.find(
      (level) => level._id === selectedLevelId
    );
    return selectedLevel
      ? this.api.currentLanguage === "en"
        ? selectedLevel.en
        : selectedLevel.ar
      : "";
  }

  updateDobInFormArray(event: any, index: number, dateType?: string) {
    const formArray = this.dobUpdateFormGroup.get("items") as FormArray;
    const formGroup = formArray.at(index) as FormGroup;
    formGroup.get("dob")?.patchValue(event);

    // Use the global selectedDateType to determine if it's Hijri or Gregorian
    const isHijri = this.selectedDateType === DateType.Hijri;
    const isGregorian = this.selectedDateType === DateType.Gregorian;

    let convertedDOB: any = null;

    if (event && event.year && event.month && event.day) {
      // Additional check: if year is in Hijri range (1400-1500), treat as Hijri
      const isHijriByYear = event.year >= 1400 && event.year <= 1500;
      const isGregorianByYear = event.year >= 1900 && event.year <= 2100;
      if (isHijri || isHijriByYear) {
        // Convert Hijri to Gregorian
        const gregorianDate = this.dateFormatterService.ToGregorian(event);
        convertedDOB = {
          year: gregorianDate.year,
          month: gregorianDate.month,
          day: gregorianDate.day,
        };
      } else if (isGregorian || isGregorianByYear) {
        // Use Gregorian as is
        convertedDOB = {
          year: event.year,
          month: event.month,
          day: event.day,
        };
      }
    }

    // Only update if we have valid convertedDOB
    if (
      convertedDOB &&
      convertedDOB.year &&
      convertedDOB.month &&
      convertedDOB.day
    ) {
      if (formGroup.get("convertedDOB")) {
        formGroup.get("convertedDOB")?.patchValue(convertedDOB);
      } else {
        formGroup.addControl("convertedDOB", new FormControl(convertedDOB));
      }
    } else {
    }
  }

  submitDobUpdateForm(template: any, btn: any) {
    if (this.dobUpdateFormGroup.valid) {
      this.btnClicked = btn;
      this.api.showModal(template, "dialog-centered");
      jQuery(".fade").addClass("open-contractZoom");
      // Here you would typically make an API call to update the players' DOB
    } else {
      // Check which items are invalid and show an error message
      const items = this.dobUpdateFormGroup.get("items") as FormArray;
      let hasMissingDob = false;
      items.controls.forEach((group, idx) => {
        if (group.get("dob")?.invalid) {
          group.get("dob")?.markAsTouched();
          hasMissingDob = true;
        }
      });
      this.api.toastr.error(
        this.api.currentLanguage === "en"
          ? "Please select Date of Birth for all players."
          : "يرجى اختيار تاريخ الميلاد لجميع اللاعبين."
      );
    }
  }

  afterConfirm(event: any) {
    if (event.case == "edit" || event.case == "updateTeam&DOB") {
      if (this.api.isFormValid(this.teamFormGroup)) {
        const selectedLevelId = this.teamFormGroup.value.schoolLevel;
        const matchedLevel = this.educationLevelsList.find(
          (level) => level._id === selectedLevelId
        );
        const gender = matchedLevel?.gender;

        const updateData: any = { ...this.teamFormGroup.value };

        // 🧠 Maintain same pattern as add:
        updateData.teamName = this.teamFormGroup.value.name;
        updateData.name = this.teamFormGroup.value.teamName;

        // 🧩 Common fields
        updateData.gender = gender == "boys" ? "boy" : "girl";
        updateData.sportType = this.teamFormGroup.value.teamSportType;

        if (
          this.dobUpdateFormGroup.value.items.length > 0 &&
          this.btnClicked == "updateTeam&DOB"
        ) {
          updateData.players = this.dobUpdateFormGroup.value.items;
        }
        this.teamData.isNeedUpdateForNewLeagueVersion == true ? updateData.isNeedUpdateForNewLeagueVersion = false : ''; // only when coach is updating the old teams
        delete updateData.schoolId;
        this.api
          .putData(this.api.apiUrl.team + `/${this.teamId}`, updateData)
          .subscribe((resp: any) => {
            if (resp.status == 200) {
              this.teamAdded.emit(resp);
              this.api.toastr.success(
                this.api.currentLanguage == "en"
                  ? resp.message.en
                  : resp.message.ar
              );
              this.finalSubmit.emit({ case: "teamPlayerAdded" });
              this.hideModel();
            }
          });
      }
    } else if (event.case == "editPlayer") {
      this.updatePlayer();
    } else if (event.case == "editTeamEdu") {
      this.getTeamPlayerList();
    }
  }


  getTeamPlayerList() {
    let obj: any = {
      teamId: this.teamId,
      educationLevel: this.selectedEduLevelObj._id,
    };
    this.api.loaderOn(true);
    this.api
      .getData(this.api.apiUrl.teamsPlayers, obj)
      .subscribe((res: any) => {
        if (res.status === 200) {
          if (res.data.total > 0) {
            res.data.data.forEach((item) => {
              this.items.push(this.createDobUpdateForm(item));
            });

            // Update DOB limitations for the new education level
            const selectedLevelId =
              this.teamFormGroup.get("schoolLevel")?.value;
            const selectedLevel = this.educationLevelsList.find(
              (level) => level._id === selectedLevelId
            );
            if (selectedLevel) {
              this.updateDobLimitationsForNewEducationLevel(selectedLevel);
            }
          }
          this.myStepper.next();
        }
      });
  }

  get items(): FormArray {
    return this.dobUpdateFormGroup.get("items") as FormArray;
  }

  getMinDate() {
    let dateObj = new Date();
    let month = dateObj.getUTCMonth() + 1; //months from 1-12
    let day = dateObj.getUTCDate();
    let year = dateObj.getUTCFullYear();
    this.maxGreg = { year: year - 1, month: 12, day: 31 };
    // this.minGreg = { year: 1990, month: 1, day: 1 };
    this.maxHijri = {
      year: this.dateFormatterService.GetTodayHijri().year - 1,
      month: 12,
      day: 30,
    };
    // this.minHijri = { year: 1400, month: 1, day: 1 };
  }

  getTeamPlayerDetail(playerId, teamId) {
    this.api
      .getData(this.api.apiUrl.teamPlayers, { playerId: playerId })
      .subscribe((resp: any) => {
        let response = resp.data.data;
        // Reset flags when loading player data
        this.isPlayerRegisteredInLeague = false;
        this.saudiIdAlreadyExist = false;
        this.iqamaIdAlreadyExist = false;
        
        this.IsAllowedToEditIdNo = false;
        if (this.IsAllowedToEditIdNo == false) {
          this.playerFormGroup.controls["nationalId"].enable();
          this.playerFormGroup.controls["muqeemId"].enable();
        }

        this.playerFormGroup.patchValue(response);
        this.playerFormGroup
          .get("nationality")
          ?.patchValue(
            response.nationality.length > 0 ? response.nationality[0]?.code : []
          );
        // this.whoPlayedFor = response.isPlayedFor;

        // Patch clubNameText if club_player is selected and value exists
        if (response.isPlayedFor === 'club_player' && response.clubNameText) {
          this.playerFormGroup.get('clubNameText')?.patchValue(response.clubNameText);
          // Set validators for club name when editing
          this.playerFormGroup.get('clubNameText')?.setValidators([Validators.required]);
          this.playerFormGroup.get('clubNameText')?.updateValueAndValidity();
        }

        // Patch sportsAcademy if sports_academies is selected and value exists
        if (response.isPlayedFor === 'sports_academies' && response.sportsAcademy) {
          this.playerFormGroup.get('sportsAcademy')?.patchValue(response.sportsAcademy);
          // Set validators for academy name when editing
          this.playerFormGroup.get('sportsAcademy')?.setValidators([Validators.required]);
          this.playerFormGroup.get('sportsAcademy')?.updateValueAndValidity();
        }

        this.selectedDate = response.dob;
        this.selectedType = response.nationalityType;

        // Wait for medicalConditionsList to be loaded before calling selectedMedicalCondition
        if (this.medicalConditionsList && Array.isArray(this.medicalConditionsList) && this.medicalConditionsList.length > 0) {
          this.selectedMedicalCondition(response.isMedicalllyFit);
        } else {
          // If medicalConditionsList is not loaded yet, wait a bit or load it
          setTimeout(() => {
            if (this.medicalConditionsList && Array.isArray(this.medicalConditionsList)) {
              this.selectedMedicalCondition(response.isMedicalllyFit);
              this.changeDetection.detectChanges();
            }
          }, 100);
        }

        // Trigger change detection to avoid ExpressionChangedAfterItHasBeenCheckedError
        setTimeout(() => {
          this.changeDetection.detectChanges();
        }, 0);

        if (this.selectedType == "saudi") {
          this.playerFormGroup.get("muqeemId")?.setValidators([]);
          this.playerFormGroup.get("nationality")?.setValidators([]);
          this.playerFormGroup.get("iqamaId")?.setValidators([]);
          this.playerFormGroup.get("governmentId")?.setValidators([]);
        } else {
          this.playerFormGroup.get("nationalId")?.reset("");
          this.playerFormGroup.get("nationalId")?.setValidators([]);
        }
        this.playerFormGroup.get("nationalId")?.updateValueAndValidity();
        this.playerFormGroup.get("muqeemId")?.updateValueAndValidity();
        this.playerFormGroup.get("nationality")?.updateValueAndValidity();
        this.playerFormGroup.get("iqamaId")?.updateValueAndValidity();
        this.playerFormGroup.get("governmentId")?.updateValueAndValidity();
      });
  }

  updatePlayer() {
    if (this.api.isFormValid(this.playerFormGroup)) {
      this.btnDisabled = true;
      if (!this.playerFormGroup.get("allowToShoot")?.value) {
        this.playerFormGroup.removeControl("allowToShoot");
      }
      //player
      let enteredPhoneNo = this.playerFormGroup.get("playerPhoneObj")?.value;
      if (enteredPhoneNo && enteredPhoneNo.dialCode) {
        let number = enteredPhoneNo;
        let countryCode = number.dialCode;
        let phone = number.internationalNumber.split(countryCode);
        let phoneNo = phone[1] ? phone[1].replace(/\s/g, "") : "";
        this.playerFormGroup.get("phone")?.patchValue(phoneNo);
        this.playerFormGroup.get("countryCode")?.patchValue(countryCode);
      }

      //parent
      if (this.playerFormGroup.get("parentPhoneObj")?.value) {
        let enteredParentPhoneNo =
          this.playerFormGroup.get("parentPhoneObj")?.value;
        if (enteredParentPhoneNo && enteredParentPhoneNo.dialCode) {
          let parentNumber = enteredParentPhoneNo;
          let parentCountryCode = parentNumber.dialCode;
          let parentPhone =
            parentNumber.internationalNumber.split(parentCountryCode);
          let parentPhoneNo = parentPhone[1] ? parentPhone[1].replace(/\s/g, "") : "";
          this.playerFormGroup.get("parentPhone")?.patchValue(parentPhoneNo);
          this.playerFormGroup
            .get("parentPhoneCountryCode")
            ?.patchValue(parentCountryCode);
        }
      } else {
        this.playerFormGroup.removeControl("parentPhoneObj");
        this.playerFormGroup.removeControl("parentPhone");
      }
      let nationalityObj = this.nationalitiesArray?.find(
        (obj) => obj.code == this.playerFormGroup.get("nationality")?.value
      );
      if (nationalityObj) {
        this.playerFormGroup.get("nationality")?.patchValue([
          {
            code: nationalityObj.code,
            name: nationalityObj.name,
            name_ar: nationalityObj.name_ar,
          },
        ]);
      }

      // Get form value including disabled fields
      let updateData: any = this.playerFormGroup.getRawValue();


      if (enteredPhoneNo == null) {
        updateData.countryCode = '';
        updateData.phone = '';
      }
      if (this.sportType != 'football') {
        delete updateData.position;
      }

      // Only include clubNameText if club_player is selected and text is entered
      if (updateData.isPlayedFor === 'club_player' && updateData.clubNameText && updateData.clubNameText.trim()) {
        // clubNameText is already in updateData, keep it
      } else {
        delete updateData.clubNameText;
      }
      // Only include sportsAcademy if sports_academies is selected and text is entered
      if (updateData.isPlayedFor === 'sports_academies' && updateData.sportsAcademy && updateData.sportsAcademy.trim()) {
        // sportsAcademy is already in updateData, keep it
      } else {
        delete updateData.sportsAcademy;
      }
      // Remove playedFor from updateData
      delete updateData.playedFor;

      // Check if recievedPlayerId exists
      if (!this.recievedPlayerId) {
        this.api.toastr.error(
          this.api.currentLanguage == "en"
            ? "Player ID is missing"
            : "معرف اللاعب مفقود"
        );
        this.btnDisabled = false;
        return;
      }

      this.api
        .putData(
          this.api.apiUrl.addTeamPlayer + `/${this.recievedPlayerId}`,
          updateData
        )
        .subscribe({
          next: (resp) => {
            if (resp.status == 200) {
              this.playerAddedOrEdited.emit(resp.data.teamId);
              this.api.toastr.success(
                this.api.currentLanguage == "en"
                  ? resp.message.en
                  : resp.message.ar
              );
              this.hideModel();
            } else {
              this.btnDisabled = false;
            }
          },
          error: (error) => {
            this.btnDisabled = false;
            this.api.toastr.error(
              this.api.currentLanguage == "en"
                ? error?.error?.message?.en || "Failed to update player"
                : error?.error?.message?.ar || "فشل تحديث اللاعب"
            );
          },
        });
    } else {
      // Form is invalid, mark all fields as touched
      this.playerFormGroup.markAllAsTouched();
    }
  }

  updateTeamAndPlayerDOB() { }

  selectedChoice(value: any) {
    this.playerFormGroup.get("withIqama")?.patchValue(value);
    if (value) {
      this.playerFormGroup.get("nationalId")?.reset("");
      this.playerFormGroup.get("nationalId")?.setValidators([]);
      this.playerFormGroup.get("governmentId")?.setValidators([]);
      this.playerFormGroup
        .get("nationalIdCopy")
        ?.reset({ thumbnail: "", original: "" });

      this.playerFormGroup.get("iqamaId")?.reset("");
      this.playerFormGroup
        .get("iqamaId")
        ?.setValidators([
          Validators.required,
          Validators.pattern(START_WITH_TWO),
          Validators.minLength(10),
          Validators.maxLength(10),
        ]);
      this.playerFormGroup
        .get("iqamaIdCopy")
        ?.reset({ thumbnail: "", original: "" });
      this.thumbnailIdImgUrl = "";
    } else {
      this.playerFormGroup.get("nationalId")?.reset("");
      this.playerFormGroup.get("nationalId")?.setValidators([]);
      this.playerFormGroup.get("iqamaId")?.reset("");
      this.playerFormGroup.get("iqamaId")?.setValidators([]);
      this.playerFormGroup
        .get("iqamaIdCopy")
        ?.reset({ thumbnail: "", original: "" });
      this.playerFormGroup.get("governmentId")?.reset("");
      this.playerFormGroup.get("governmentId")?.setValidators([]);
    }
    this.playerFormGroup.get("governmentId")?.updateValueAndValidity();
    this.playerFormGroup.get("iqamaId")?.updateValueAndValidity();
    this.playerFormGroup.get("nationalId")?.updateValueAndValidity();
  }

  checkIdAlreadyExistence(event, type) {
    this.saudiIdAlreadyExist = false;
    this.iqamaIdAlreadyExist = false;
    this.isPlayerRegisteredInLeague = false; // Reset flag

    // Get the ID value from the form control (most reliable for all event types)
    let idValue = '';
    if (type === "saudi") {
      idValue = this.playerFormGroup.controls["nationalId"]?.value || '';
    } else if (type === "iqama") {
      // Check both iqamaId and muqeemId fields
      idValue = this.playerFormGroup.controls["iqamaId"]?.value || 
                this.playerFormGroup.controls["muqeemId"]?.value || '';
    }
    
    // For paste events, use a small delay to ensure the value is updated in the form control
    const isPasteEvent = event?.type === 'paste';
    const delay = isPasteEvent ? 50 : 0;

    // validation
    if (
      type == "saudi" &&
      this.playerFormGroup.controls["nationalId"].hasError("pattern")
    ) {
      return;
    }

    if (
      type == "iqama" &&
      this.playerFormGroup.controls["iqamaId"].hasError("pattern")
    ) {
      return;
    }

    // ❌ Clear previous timer (avoid double calls)
    clearTimeout(this.verifyIdTimer);

    // ⏳ Wait for paste event to complete, then check value again
    this.verifyIdTimer = setTimeout(() => {
      // Re-get the value after delay (especially important for paste events)
      if (type === "saudi") {
        idValue = this.playerFormGroup.controls["nationalId"]?.value || '';
      } else if (type === "iqama") {
        idValue = this.playerFormGroup.controls["iqamaId"]?.value || 
                  this.playerFormGroup.controls["muqeemId"]?.value || '';
      }
      
      if (idValue && idValue.length === 10) {
        this.api
          .getData(this.api.apiUrl.verifyID, {
            idNumber: idValue,
            forPlayer: true,
            sportType: this.sportType
          })
          .subscribe({
            next: () => {
              if (type === "saudi") {
                this.saudiIdAlreadyExist = false;
              } else {
                this.iqamaIdAlreadyExist = false;
              }
              this.isPlayerRegisteredInLeague = false;
            },
            error: (error) => {
              // Check if status is 400
              if (error?.error?.status === 400 || error?.status === 400) {
                const errorMessage = error?.error?.message?.en || error?.error?.message?.ar || '';
                // Check if it's the "player registered in league" error
                const isRegisteredInLeague = 
                  errorMessage.includes('registered with one of the teams participating in the league') ||
                  errorMessage.includes('مسجّل ضمن أحد الفرق المشاركة في الدوري');
                
                if (isRegisteredInLeague) {
                  // Player registered in league - show template error only (no toastr to avoid duplicate)
                  this.isPlayerRegisteredInLeague = true;
                  // Mark the field as touched to show the error message
                  if (type === "saudi") {
                    this.playerFormGroup.controls['nationalId'].markAsTouched();
                    this.saudiIdAlreadyExist = false;
                  } else {
                    this.playerFormGroup.controls['muqeemId'].markAsTouched();
                    this.iqamaIdAlreadyExist = false;
                  }
                } else {
                  // Regular "ID already registered" error (status 400) - show template error only, NO toastr to avoid duplicate
                  this.isPlayerRegisteredInLeague = false;
                  if (type === "saudi") {
                    this.saudiIdAlreadyExist = true;
                  } else {
                    this.iqamaIdAlreadyExist = true;
                  }
                  // Don't show toastr here - template will show the error message
                }
              } else {
                // Other errors - regular ID already exists error
                this.isPlayerRegisteredInLeague = false;
                if (type === "saudi") {
                  this.saudiIdAlreadyExist = true;
                } else {
                  this.iqamaIdAlreadyExist = true;
                }
              }
            },
          });
      }
    }, 400); // debounce
  }


  addnewPlayer() {
    if (this.role == "addNewPlayer") {
      this.playerAddedOrEdited.emit("addNewPlayer");
      this.api.hideModal();
    } else {
      this.getTeamData(this.teamId);
      this.api.hideModal();
    }
  }

  addNewTeam() {
    this.hideModel();
    this.api.navigate("/myTeams");
  }
  hidingModal() {
    this.api
      .putData(this.api.apiUrl.update, { oneTimePopup: false })
      .subscribe((resp) => {
        this.hideModel();
      });
  }

  /**
   * Close the thank-you popup and the underlying player/team modal.
   * Called from the thankyouPopup close icon so the player form modal is removed as well.
   */
  closeThankyouPopup(): void {
    // Close the topmost modal (thankyou popup)
    this.api.hideModal();
    // Then remove the underlying player/team modal from DOM
    setTimeout(() => this.hideModel(), 120);
  }
  changeNationalityChoice(type) {
    // Reset flags when changing nationality choice
    this.isPlayerRegisteredInLeague = false;
    this.saudiIdAlreadyExist = false;
    this.iqamaIdAlreadyExist = false;
    
    if (type == "saudi") {
      this.playerFormGroup.get("nationalityType")?.patchValue(type);

      this.playerFormGroup.get("nationalId")?.reset("");
      this.playerFormGroup
        .get("nationalId")
        ?.setValidators([
          Validators.required,
          Validators.pattern(START_WITH_ONE),
          Validators.minLength(10),
          Validators.maxLength(10),
        ]);

      this.playerFormGroup.get("muqeemId")?.reset("");
      this.playerFormGroup.get("muqeemId")?.setValidators([]);

      this.playerFormGroup.get("nationality")?.reset([]);
      this.playerFormGroup.get("nationality")?.setValidators([]);

      this.playerFormGroup.get("iqamaId")?.reset("");
      this.playerFormGroup.get("iqamaId")?.setValidators([]);

      this.playerFormGroup.get("governmentId")?.reset("");
      this.playerFormGroup.get("governmentId")?.setValidators([]);

      this.thumbnailIdImgUrl = "";
    } else {
      this.playerFormGroup.get("nationalId")?.reset("");
      this.playerFormGroup.get("nationalId")?.setValidators([]);
      this.playerFormGroup
        .get("nationalIdCopy")
        ?.reset({ thumbnail: "", original: "" });

      this.playerFormGroup.get("iqamaId")?.reset("");
      this.playerFormGroup.get("iqamaId")?.setValidators([]);
      this.playerFormGroup
        .get("iqamaIdCopy")
        ?.reset({ thumbnail: "", original: "" });

      this.playerFormGroup.get("muqeemId")?.reset("");
      this.playerFormGroup
        .get("muqeemId")
        ?.setValidators([
          Validators.required,
          Validators.pattern(START_WITH_TWO),
          Validators.minLength(10),
          Validators.maxLength(10),
        ]);

      this.playerFormGroup.get("nationality")?.reset([]);
      this.playerFormGroup
        .get("nationality")
        ?.setValidators([Validators.required]);

      this.playerFormGroup
        .get("nationalityType")
        ?.setValidators([Validators.required]);
      this.playerFormGroup.get("nationalityType")?.patchValue(null);
      this.thumbnailIdImgUrl = "";
    }
    this.playerFormGroup.get("nationality")?.updateValueAndValidity();
    this.playerFormGroup.get("muqeemId")?.updateValueAndValidity();
    this.playerFormGroup.get("nationalId")?.updateValueAndValidity();
    this.playerFormGroup.get("nationalityType")?.updateValueAndValidity();
    this.playerFormGroup.get("iqamaId")?.updateValueAndValidity();
    this.playerFormGroup.get("governmentId")?.updateValueAndValidity();
  }

  getDropDownListData() {
    let obj: any = {};
    if (this.api.constants.version == "v2") {
      obj.system = this.api.constants.system;
    }

    obj.sportType = this.getSportTypeRequestValue();
    obj.role = this.user.role;
    obj.gender = this.user.gender == 'boy' ? 'boys' : this.user.gender == 'girl' ? 'girls' : '';
    this.api
      .getData(this.api.apiUrl.getEducationLevel, obj)
      .subscribe((resp) => {
        const sportTypeKey = this.resolveSportTypeKey();
        const rawEducationLevels = Array.isArray(resp?.data?.educationLevel)
          ? resp.data.educationLevel
          : [];

        this.educationLevelsList = rawEducationLevels
          .filter((level: any) => this.matchesSportType(level?.sportType, sportTypeKey))
          .map((level: any) => this.enhanceEducationLevelWithIcon(level, sportTypeKey));
        // Filter based on gender type
        this.girlsLevels = this.educationLevelsList.filter(
          (item) => item.gender === "girls"
        );
        this.boysLevels = this.educationLevelsList.filter(
          (item) => item.gender === "boys"
        );

        this.clubPlayerList = resp.data.clubPlayers;
        // resp.data.playerPositions?.forEach((obj: any) => {
        //   if (obj.positionSportType == this.selectedGameType) {
        //     this.playerPositionsList = obj.records
        //   }

        // })

        // this.playerPositionsList = resp.data.data.playerPositions
        this.sportTypeArr = this.api.sportsTypeList;
      });
  }

  onSportTypeChange(event: any) {
    // form ke value se selected sport type nikaal lo
    const selected = this.teamFormGroup.get('teamSportType')?.value;

    // agar single selection hai (array nahi), to directly le lo
    // agar multiple selection allow hai, to pehla item lo (ya array handle karo)
    if (Array.isArray(selected) && selected.length > 0) {
      const first = selected[0];
      this.sportType = typeof first === 'string' ? first : first?._id;
    } else {
      this.sportType = typeof selected === 'string' ? selected : selected?._id;
    }

    // ab function call karo
    this.getDropDownListData();
    this.getPlayerListData();
  }
  getPlayerListData = (): void => {
    let obj: any = {};
    if (this.api.constants.version == "v2") {
      obj.system = this.api.constants.system;
      obj.sportType = "football";
    }
    obj.sportType = this.getSportTypeRequestValue();
    obj.role = this.user.role;
    obj.gender = this.user.gender == 'boy' ? 'boys' : this.user.gender == 'girl' ? 'girls' : '';
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((resp) => {
      this.clubPlayerList = resp.data.data.clubPlayers;
      resp.data.data.playerPositions?.forEach((obj: any) => {
        if (obj.positionSportType == this.selectedGameType) {
          this.playerPositionsList = obj.records;
        }
      });
      this.medicalConditionsList = resp.data.data.medicalConditions;
    });
  };

  private enhanceEducationLevelWithIcon(level: any, sportTypeKey: string): any {
    const iconsArray = Array.isArray(level?.iconsArray) ? level.iconsArray : [];
    const matchedIcon = iconsArray.find((entry: any) =>
      this.matchesSportType(entry?.sportType, sportTypeKey)
    );

    const resolvedIcon = matchedIcon?.iconURL || level?.icon || '';

    return {
      ...level,
      resolvedIcon
    };
  }

  private matchesSportType(value: any, sportTypeKey: string): boolean {
    if (Array.isArray(value)) {
      return value.some((v: any) =>
        typeof v === 'string'
          ? v.toLowerCase() === sportTypeKey
          : v && v._id
            ? String(v._id).toLowerCase() === sportTypeKey
            : false
      );
    }
    if (typeof value === 'string') {
      return value.toLowerCase() === sportTypeKey;
    }
    if (value && typeof value === 'object' && value._id) {
      return String(value._id).toLowerCase() === sportTypeKey;
    }
    return false;
  }

  private resolveSportTypeKey(): string {
    const value: any = this.getSportTypeRequestValue();
    return typeof value === 'string' ? value.toLowerCase() : 'football';
  }

  private getSportTypeRequestValue(): string {
    const current: any = this.sportType;

    if (Array.isArray(current) && current.length > 0) {
      const first: any = current[0];
      return typeof first === 'string' ? first : first?._id || 'football';
    }
    if (current && typeof current === 'object') {
      return current._id || 'football';
    }
    return current || 'football';
  }

  selectedMedicalCondition(id) {
    if (!this.medicalConditionsList || !Array.isArray(this.medicalConditionsList)) {
      return;
    }
    const found = this.medicalConditionsList.find((obj) => id == obj._id);
    if (!found) {
      return;
    }
    this.medicalCondition = found.en;
    if (
      this.medicalCondition == "Previous injuries" ||
      this.medicalCondition == "Others"
    ) {
      this.playerFormGroup
        .get("medicalDescription")
        ?.setValidators(Validators.required);
    } else {
      this.playerFormGroup.get("medicalDescription")?.setValidators([]);
      this.playerFormGroup.get("medicalDescription")?.reset("");
    }
    this.playerFormGroup.get("medicalDescription")?.updateValueAndValidity;
  }
  changeDisclaimer(event) {
    if (event.target.checked) {
      this.playerFormGroup.get("medicalDisclaimer")?.patchValue(true);
    } else {
      this.playerFormGroup.get("medicalDisclaimer")?.patchValue(false);
    }
  }

  trueCheckboxValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (value !== true) {
      return { trueCheckbox: true };
    }
    return null;
  }
  deleteImage(imgType) {
    if (imgType == "nationalIdNoImg") {
      this.playerFormGroup.controls["nationalIdCopy"].patchValue({
        thumbnail: "",
        original: "",
      });
    }
    if (imgType == "mukeemIdNoImg") {
      this.playerFormGroup.controls["muqeemIdCopy"].patchValue({
        thumbnail: "",
        original: "",
      });
    }
    if (imgType == "medicalImg") {
      this.playerFormGroup.controls["medicalSituationReport"].patchValue({
        thumbnail: "",
        original: "",
      });
    }
    if (imgType == "IqamaIdNoImg") {
      this.playerFormGroup.controls["iqamaIdCopy"].patchValue({
        thumbnail: "",
        original: "",
      });
    }
  }
  getSportType(type: any) {
    let typeInfo = this.api.sportsTypeListGuest.find((x) => x._id === type);
    return typeInfo;
  }

  getPlayerTeamParticipatedOngoingLeague() {
    let obj: any = {};
    this.api
      .getData(
        this.api.apiUrl.getPlayerTeamParticipatedOngoingLeague +
        `/${this.recievedPlayerId}`,
        obj
      )
      .subscribe((res: any) => {
        if (res.status === 200) {
          // as per new Changes done with OMAR - **Issue:** A Coach is currently able to edit the ID and nationality of their players. **Solution:** Restrict Coaches from editing the ID and nationality fields of their players
          // this.IsAllowedToEditIdNo = res.data.isEdit;
        }
      });
  }

  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {};
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.user = res.data;
        if (this.user) {
          // this.teamFormGroup.patchValue({
          //   schoolId: this.api.currentLanguage == "en" ? this.user.schoolId.en : this.user.schoolId.ar
          // });
          this.filteredSportsTypeList = this.api.sportsTypeListGuest;

          // this code will be used when Add new Team button clicked from Replace plauyers page OR for the System 2025 - V2
          this.activeRoute.queryParams.subscribe((params) => {
            let data: any = params;
            this.action = data.action;
            if (
              (this.action == "addTeam" && this.role == "add") ||
              this.api.constants.version == "v2"
            ) {
              this.sportType =
                this.api.constants.version != "v2"
                  ? data.sportType
                  : "football";
              const preselectedItem = this.filteredSportsTypeList.find(
                (item) => item._id === this.sportType
              );
              if (preselectedItem) {
                let selectedSportsType = [preselectedItem]; // Set the preselected value
                this.teamFormGroup.patchValue({
                  teamSportType: selectedSportsType,
                  schoolLevel: data.eduLevel,
                  sportType: selectedSportsType,
                });
              }
            }
          });
          // sport type only enable options that are coming from profile api
          const enabledSportTypes = this.leagueScopeService
            .getEnabledSportTypes?.()
            ?.filter((id: string) => !!id) || [];
          const shouldUseScope = enabledSportTypes.length > 0;
          const userSportTypes = Array.isArray(this.user?.sportType)
            ? this.user.sportType
            : [];

          // Show ONLY sports that are both in user's allowed sports and enabled by league scope
          this.filteredSportsTypeList = this.filteredSportsTypeList.filter(
            (item) =>
              userSportTypes.includes(item._id) &&
              (shouldUseScope ? enabledSportTypes.includes(item._id) : true)
          );

          // Ensure any preselected value is still valid after filtering
          const selected = this.teamFormGroup.get('teamSportType')?.value;
          const selectedId = Array.isArray(selected) && selected.length > 0 ? selected[0]?._id : null;
          if (selectedId && !this.filteredSportsTypeList.find((i) => i._id === selectedId)) {
            this.teamFormGroup.patchValue({ teamSportType: [] });
          }
        }
      }
      this.updateSuggestedTeamName();
    });
  }

  // SUGGESTED TEAM FULL NAME----
  updateSuggestedTeamName() {
    const schoolName = this.user.schoolId?.ar || this.user.schoolId?.en || '';
    const teamName = this.teamFormGroup.get('name')?.value || '';
    const teamNo = this.teamFormGroup.get('teamNo')?.value || '';
    const eduLevelId = this.teamFormGroup.get('schoolLevel')?.value;

    // find education level name
    let eduLevel = '';
    const girlsLevels = this.girlsLevels || [];
    const boysLevels = this.boysLevels || [];
    const allLevels = [...girlsLevels, ...boysLevels];
    const selected = allLevels.find((x) => x._id === eduLevelId);
    if (selected) {
      eduLevel = this.api.currentLanguage == 'en' ? selected.en : selected.ar;
    }

    // Combine all parts
    // this.suggestedTeamName = [schoolName, teamName, teamNo, eduLevel]
    //   .filter(Boolean)
    //   .join('_');
    const fullTeamName = [
      schoolName,
      teamName?.trim(),
      teamNo?.toString()?.trim(),
      eduLevel
    ].filter(Boolean).join('_');

    this.suggestedTeamName = this.formatTextWithLTRDirection(fullTeamName);

    this.teamFormGroup.get('teamName')?.setValue(this.suggestedTeamName, { emitEvent: false });
  }

  formatTextWithLTRDirection = (
    text: string,
    separator: string = '_'
  ): string => {
    if (!text) return '';

    if (text.includes(separator)) {
      const parts = text.split(separator);
      return parts.map(part => `\u202A${part}\u202C`).join(separator);
    }

    return `\u202A${text}\u202C`;
  };


  getSelectedEducationLevel() {
    const selectedLevelId = this.teamFormGroup.get("schoolLevel")?.value;
    return this.educationLevelsList?.find(
      (level) => level._id === selectedLevelId
    );
  }

  onBackToEditTeam() {
    this.isTeamEduLevelEdited = false;
    if (this.myStepper) {
      this.myStepper.previous();
    }
    // Optionally reset DOB update form if needed
  }

}
