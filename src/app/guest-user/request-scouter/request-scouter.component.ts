import { Component, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatStepper } from '@angular/material/stepper';
import { TranslateService } from '@ngx-translate/core';
import { CountryISO, PhoneNumberFormat, SearchCountryField } from 'ngx-intl-tel-input';
import { AuthService } from 'src/app/_services/auth.service';
import { START_WITH_ONE, START_WITH_TWO, system } from 'src/app/_services/constants';

@Component({
  selector: 'app-request-scouter',
  templateUrl: './request-scouter.component.html',
  styleUrls: ['./request-scouter.component.css']
})
export class RequestScouterComponent {

  @ViewChild('stepper') stepper: MatStepper;
  public sportType: string = 'football';
  public scouterInfo: FormGroup;
  public playerInfo: FormGroup;
  public SearchCountryField = SearchCountryField;
  public preferredCountries: CountryISO[] = [
    CountryISO.UnitedStates,
    CountryISO.UnitedKingdom,
  ];
  public CountryISO = CountryISO;
  public PhoneNumberFormat = PhoneNumberFormat;
  public separateDialCode = true;
  public subEduArray: any = [];
  public subEduArrayAll: any = [];
  public schoolTypeArray: any = [
    {
      name: 'Private',
      en: 'Private school',
      ar: 'مدرسة خاصة'
    },
    {
      name: 'Public',
      en: 'Public school',
      ar: 'مدرسة حكومية'
    }
  ];
  public allSchoolTypeArray: any = [
    {
      name: 'Private',
      en: 'Private school',
      ar: 'مدرسة خاصة'
    },
    {
      name: 'Public',
      en: 'Public school',
      ar: 'مدرسة حكومية'
    }
  ];
  public eduArray: any = [];
  public schoolArray: any = [];
  public schoolArrayAll: any = [];
  public officArray = []
  public officArrayAll = []
  public regObjData: any = {};
  public subEducationAdminIdSearch: FormControl = new FormControl();
  public schoolTypeSearch: FormControl = new FormControl()
  public schoolIdSearch: FormControl = new FormControl();
  public selectedChoiceValue: any = 'id';
  public playerPositionsList: any;
  public isLeagueConfirm: boolean = false;
  public disabledYesBtn = false;
  public iqamaIdAlreadyExist: boolean = false;
  public muqeemIdAlreadyExist: boolean = false;


  constructor(
    private fb: FormBuilder,
    public api: AuthService,
    private translate: TranslateService,
  ) {
    this.scouterInfo = this.fb.group({
      firstNameArabic: [''],
      middleNameArabic: [''],
      lastNameArabic: [''],
      firstName: ['', Validators.required],
      middleName: ['', Validators.required],
      lastName: ['', Validators.required],
      club: ['', Validators.required],
      phoneObj: ['', Validators.required],
      email: ['', Validators.compose([Validators.required, Validators.pattern(this.api.constants.EMAIL_REGEX)])],
      fullName: [''],
      fullNameArabic: [''],
    });

    this.playerInfo = this.fb.group({
      subEducationAdminId: ['', Validators.required],
      schoolId: [null],
      schoolType: [''],
      firstNameArabic: [''],
      middleNameArabic: [''],
      lastNameArabic: [''],
      firstName: ['', Validators.required],
      middleName: ['', Validators.required],
      fullName: [''],
      fullNameArabic: [''],
      lastName: ['', Validators.required],
      tshirtColor: ['', Validators.required],
      tshirtNumber: ['', Validators.required],
      position: ['', Validators.required],
      sportType: [''],
      phoneObj: ['', Validators.required],
      idType: [''],
      iqamaId: [
        '',
        [
          Validators.required,
          Validators.pattern(this.api.constants.START_WITH_ONE),
          Validators.maxLength(10),
          Validators.minLength(10),
        ],
      ],
      muqeemId: [
        '',
        [
          Validators.pattern(this.api.constants.START_WITH_TWO),
          Validators.maxLength(10),
          Validators.minLength(10),
        ],
      ],
    });
  }

  ngOnInit(): void {
    this.getSubEducationAdmin();
    this.getDropDownListData();
    this.subEducationAdminIdSearch.valueChanges.subscribe(() => {
      let search = this.subEducationAdminIdSearch.value.toLowerCase();
      let dataall = this.subEduArray;
      if (search) {
        let filteredData: any = [];
        this.eduArray = [];
        dataall.forEach(element => {
          if (element.en.toLowerCase().indexOf(search) > -1) {
            filteredData.push(element)
          }
        });
        this.subEduArray = filteredData
      }
      else {
        this.subEduArray = this.subEduArrayAll;
      }
    });

    // schoolTypeSearch ------------
    this.schoolTypeSearch.valueChanges.subscribe(() => {
      let search = this.schoolTypeSearch.value.toLowerCase();
      let dataall = this.schoolTypeArray
      if (search) {
        let filteredData: any = [];
        if (this.api.currentLanguage == 'en') {
          dataall.forEach(element => {
            if (element.en.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element)
            }
          });

        } else {
          dataall.forEach(element => {
            if (element.ar.toLowerCase().indexOf(search) > -1) {
              filteredData.push(element)
            }
          });
        }
        this.schoolTypeArray = filteredData
      }
      else {
        this.schoolTypeArray = this.allSchoolTypeArray;
      }
    })

    // schoolIdSearch ------------
    this.schoolIdSearch.valueChanges.subscribe(() => {
      let search = this.schoolIdSearch.value.toLowerCase();
      let dataall = this.schoolArray;
      if (search) {
        let filteredData: any = [];
        this.schoolArray = [];
        dataall.forEach(element => {
          if (element.en.toLowerCase().indexOf(search) > -1) {
            filteredData.push(element)
          }
        });
        this.schoolArray = filteredData
      }
      else {
        this.schoolArray = dataall;
      }
    });


  }


  // NATIONALITY---
  selectedChoice(event: any) {
    this.iqamaIdAlreadyExist = false;
    this.muqeemIdAlreadyExist = false;

    if (event.target.value != 'id') {
      this.playerInfo.get('iqamaId')?.removeValidators(Validators.required);
      this.playerInfo.get('muqeemId')?.setValidators([
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_TWO),
        Validators.maxLength(10),
        Validators.minLength(10),
      ]);
      this.playerInfo.get('iqamaId')?.updateValueAndValidity();
      this.playerInfo.get('muqeemId')?.updateValueAndValidity();
      this.playerInfo.get('muqeemId')?.reset();
    }
    if (event.target.value != 'muqeemId') {
      this.playerInfo.get('iqamaId')?.setValidators([
        Validators.required,
        Validators.pattern(this.api.constants.START_WITH_ONE),
        Validators.maxLength(10),
        Validators.minLength(10),
      ]);
      this.playerInfo.get('iqamaId')?.reset();
      this.playerInfo.get('iqamaId')?.updateValueAndValidity();
      this.playerInfo.get('muqeemId')?.removeValidators(Validators.required);
      this.playerInfo.get('muqeemId')?.updateValueAndValidity();
    }
    this.selectedChoiceValue = event.target.value;
  }



  checkIdAlreadyExistence(event, type) {
    this.iqamaIdAlreadyExist = false;
    this.muqeemIdAlreadyExist = false;
    let idValue = event?.target.value;
    if (type == 'saudi' && this.playerInfo.controls['iqamaId'].hasError('pattern')) {
      return
    }
    if (type == 'iqama' && this.playerInfo.controls['muqeemId'].hasError('pattern')) {
      return
    }
  }


  getSubEducationAdmin = (): void => {
    this.playerInfo.get('subEducationAdminId')?.patchValue('')
    this.playerInfo.get('schoolType')?.patchValue('')
    this.playerInfo.get('schoolId')?.patchValue('')

    this.subEduArray = []
    this.subEduArrayAll = []
    this.schoolTypeArray = []
    this.schoolArray = []
    this.schoolArrayAll = []

    let obj: any = {};
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = 'football';
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.subEduArray = res.data;
      this.subEduArrayAll = res.data;


    })
  }

  setSchoolType = (): void => {
    this.playerInfo.get('schoolType')?.patchValue('')
    this.playerInfo.get('schoolId')?.patchValue('')
    this.schoolTypeArray = []
    this.officArray = []
    this.officArrayAll = []
    this.schoolArray = []
    this.schoolArrayAll = []
    this.schoolTypeArray = [
      {
        name: 'Private',
        en: 'Private school',
        ar: 'مدرسة خاصة'
      },
      {
        name: 'Public',
        en: 'Public school',
        ar: 'مدرسة حكومية'
      }
    ]
    this.getOfficeId({ value: '' })
  }

  getOfficeId = (event): void => {
    let type = event.value
    this.playerInfo.get('schoolId')?.patchValue('')

    this.officArray = []
    this.officArrayAll = []
    this.schoolArray = []
    this.schoolArrayAll = []
    let obj: any = {}
    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
      obj.sportType = 'football';
    }
    obj.subEduAdminId = this.playerInfo.get('subEducationAdminId')?.value
    obj.gender = this.regObjData.gender == 'boy' ? 'boys' : 'girls'
    if (type != '') {
      obj.schoolType = type
    }

    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.officArray = res.data;
      this.officArrayAll = res.data;
      this.schoolArray = res.data
    })
  }


  // PLAYER POSITIONS LIST
  getDropDownListData() {
    let obj: any = {};
    if(this.api.constants.version == 'v2'){
      obj.system = this.api.constants.system;
      obj.sportType = 'football';
    }
    this.api.getData(this.api.apiUrl.dropDownList, obj).subscribe((resp) => {
      const positionsList = resp.data.data.playerPositions.filter((element: any) => {
        if (element.positionSportType == 'football') {
          return element.positionSportType
        }
      });
      this.playerPositionsList = positionsList[0].records;
    })
  }

  nextSubmit = (): void => {
    if (this.scouterInfo.invalid) {
      this.scouterInfo.markAllAsTouched();
      this.api.toastr.error(
        this.translate.instant('REGISTER.ENTER_REQ_FIELDS')
      );
      return;
    } else {
      this.stepper.next();

    }
  }

  finalSubmit = (): void => {
    if (this.scouterInfo.invalid) {
      this.scouterInfo.markAllAsTouched();
      this.api.toastr.error(
        this.translate.instant('REGISTER.ENTER_REQ_FIELDS')
      );
      this.stepper.previous()

    } else if (this.playerInfo.invalid) {
      this.playerInfo.markAllAsTouched();

      return;
    } else {
      this.disabledYesBtn = true;
      this.scouterInfo.patchValue({
        fullName: this.scouterInfo.value.firstName + ' ' + this.scouterInfo.value.middleName + ' ' + this.scouterInfo.value.lastName,
        fullNameArabic: this.scouterInfo.value.firstNameArabic + ' ' + this.scouterInfo.value.middleNameArabic + ' ' + this.scouterInfo.value.lastNameArabic,
      })
      this.playerInfo.patchValue({
        fullName: this.playerInfo.value.firstName + ' ' + this.playerInfo.value.middleName + ' ' + this.playerInfo.value.lastName,
        fullNameArabic: this.playerInfo.value.firstNameArabic + ' ' + this.playerInfo.value.middleNameArabic + ' ' + this.playerInfo.value.lastNameArabic,
        sportType: 'football',
        idType: this.selectedChoiceValue == 'id' ? 'Saudi' : 'Iqama',
        schoolId: this.playerInfo.get('schoolId')?.value ? this.playerInfo.get('schoolId')?.value : null,
      })
      let obj: any = {};
      obj.scouterInfo = {
        ...this.scouterInfo.value,
      }
      obj.playerInfo = {
        ...this.playerInfo.value,
      }
      if (this.selectedChoiceValue == 'id') {
        delete obj.playerInfo.muqeemId
      } else {
        delete obj.playerInfo.iqamaId
      }
      this.api.postData(this.api.apiUrl.addRequestTalent, obj).subscribe((res) => {
        if (res.status === 200) {
          this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
          this.scouterInfo.reset();
          this.playerInfo.reset();
          this.stepper.previous();
        }

      });
    }
  }


}


