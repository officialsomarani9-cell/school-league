import { system } from 'src/app/_services/constants';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
import { MapsAPILoader } from '@agm/core';
@Component({
  selector: 'app-play-ground-details',
  templateUrl: './play-ground-details.component.html',
  styleUrls: ['./play-ground-details.component.css'],
})
export class PlayGroundDetailsComponent implements OnInit {
  sportType: string = 'football';
  fieldInformation: FormGroup;
  public fieldNameSearch: FormControl = new FormControl();
  fieldsArray: any = [
    { _id: 'field_1', en: 'field 1', ar: 'field 1' },
    { _id: 'field_2', en: 'field 2', ar: 'field 2' },
  ];
  fieldId: any;
  schoolId: any;
  isEditable = false;
  /** Map marker icon URL: dynamic by sport type (e.g. taekwondo/logo.svg, athletic/logo.svg). */
  getMapMarkerIconUrl(): string {
    const sport = (this.sportType || 'football').toLowerCase();
    if (!sport) {
      return 'assets/images/logo1.svg';
    }
    return `assets/images/${sport}/logo.svg`;
  }

  /** Set after Maps API load: icon with scaledSize so marker displays at 48x48. */
  mapMarkerIcon: string | { url: string; scaledSize: google.maps.Size } | null = null;
  private readonly markerIconSizePx = 48;

  title: string = 'AGM project';
  fieldLatitude: number = 24.7136;
  fieldLongitude: number = 46.6753;
  zoom: number = 8;
  address: string = '';
  geoCoder;
  lat: any;
  lng: any;
  currentUser: any;
  role_type: any;
  userRole: any;
  btnDisable: boolean;
  hideShowIcon: any;
  constructor(
    private _formBuilder: FormBuilder,
    public api: AuthService,
    private storageService: StorageService,
    private mapsAPILoader: MapsAPILoader,
    private cdr: ChangeDetectorRef
  ) { }
  ngOnInit(): void {
    this.currentUser = this.storageService.getUser();
    this.sportType = this.storageService.getItem('type');
    this.currentUser = this.storageService.getUser()
    this.fieldInformation = this._formBuilder.group({
      fieldName: ['', Validators.required],
      location: [],
    });

    //this.fieldInformation.disable();
    this.mapsAPILoader.load().then(() => {
      this.geoCoder = new google.maps.Geocoder();
      this.setCurrentLocation();
      // Build icon with proper google.maps.Size so marker displays at fixed size
      const size = new google.maps.Size(this.markerIconSizePx, this.markerIconSizePx);
      this.mapMarkerIcon = {
        url: this.getMapMarkerIconUrl(),
        scaledSize: size,
      };
      this.cdr.markForCheck();
    });

    this.role_type = JSON.parse(localStorage.getItem('auth-user') || '{}');
    this.userRole = this.role_type.role;
    this.getProfile();
    this.getCanUpdateUser();
  }

  private setCurrentLocation() {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        const lat = Number(position.coords.latitude);
        const lng = Number(position.coords.longitude);

        if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
          this.fieldLatitude = lat;
          this.fieldLongitude = lng;
          this.zoom = 10;
          this.getAddress(this.fieldLatitude, this.fieldLongitude);
        }
      }, () => {
        // ignore geolocation errors silently
      });
    }
    else { }
  }

  getCanUpdateUser() {
    this.api.loaderOn(true);
    let obj = {};
    obj['role'] = this.currentUser.role;
    this.api.getData(this.api.apiUrl.canUpdateUser, obj).subscribe((res: any) => {
      this.hideShowIcon = res.data.isCanUpdate;
    })
  }

  getAddress(latitude, longitude) {
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return;
    }

    this.geoCoder.geocode({ 'location': { lat, lng } }, (results, status) => {
      if (status === 'OK') {
        if (results[0]) {
          this.zoom = 12;
          this.address = results[0].formatted_address;


        } else {
          window.alert('No results found');
        }
      } else {
        window.alert('Geocoder failed due to: ' + status);
      }
    });
  }
  submitFieldInformation() {
    this.btnDisable = true;
    if (this.api.isFormValid(this.fieldInformation)) {
      let filedDetails: any = {};
      filedDetails = this.fieldInformation.value;
      let obj: any = {};
      obj._id = filedDetails.fieldName;
      obj.sportType = this.sportType;
      obj.isFieldUpdated = true;
      this.api
        .putData(this.api.apiUrl.update, { 'sportTypeField': obj })
        .subscribe((resp) => {
          if (resp.status == 200) {
            this.api.toastr.success(
              this.api.currentLanguage == 'en'
                ? resp.message.en
                : resp.message.ar
            );
            this.api.hideModal();
          }
        });
    }
  }
  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {
      flag: 'personalInformation',
    };
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res.status === 200) {
        // this.fieldId = res.data.filedDetails.fieldName._id;
        // if (res.data.filedDetails.fieldName && res.data.filedDetails.fieldName) {

        //   this.fieldLatitude = +res.data.filedDetails.fieldName.latitude;
        //   this.fieldLongitude = +res.data.filedDetails.fieldName.longitude;
        // }

        // if (res.data.schoolId) {
        //   this.schoolId = res.data.schoolId._id;
        //   this.eduAdminOfficeSchool('schoolId', this.schoolId);
        // }
        // if ((res.data.role == 'technical_co' || res.data.role == 'sela_co') && this.api.constants.version != 'v2') {
        //   let officeId = res.data.officeId._id;
        //   this.eduAdminOfficeSchool('officeId', officeId);
        // } else if ((res.data.role == 'technical_co' || res.data.role == 'sela_co') && this.api.constants.version == 'v2') {
        //   let subEducationAdminId = res.data.subEducationAdminId._id;
        //   this.eduAdminOfficeSchool('subEducationAdminId', subEducationAdminId);
        // }


        let obj: any = {};
        res.data.educationAdminId ? obj.eduAdminId = res.data?.educationAdminId?._id : '';
        res.data.subEducationAdminId ? obj.subEduAdminId = res.data?.subEducationAdminId?._id : '';
        res.data.schoolId ? obj.schoolId = res.data?.schoolId?._id : '';
        this.currentUser?.educationLevel?.length > 0 ? obj.educationLevel = this.currentUser?.educationLevel[0] : '';
        res.data?.saudiId ? obj.idNo = res.data?.saudiId : res.data?.iqamaId ? obj.idNo = res.data?.iqamaId : '';


        obj.isField = true;
        obj.gender = res.data.gender == 'boy' ? 'boys' : 'girls';
        obj.role = res.data.role;
        this.sportType ? obj.sportType = this.sportType : '';

        // Check if response contains sportTypeField
        if (res.data.sportTypeField) {
          this.setFieldsFromSportTypeField(res.data.sportTypeField, obj);
        } else {
          this.getAllFields(obj);
        }
      }
    });
  }

  // new function
  getAllFields(obj: any) {
    if (this.userRole == 'technical_co') {
      delete obj.fieldId // this boolean is used to get all the fields of selected office
    }
    this.api.getData(this.api.apiUrl.getEduAdmin, obj).subscribe((res) => {
      this.fieldsArray = res.data || [];
      this.setFields(this.fieldsArray);
    })
  }

  setFields(fieldsArray: any) {
    if (!fieldsArray || fieldsArray.length === 0) {
      return;
    }

    const firstField = fieldsArray[0];

    // Focus on the first field for accurate location
    this.focusOnField(firstField);

    if (fieldsArray.length === 1 && firstField?._id) {
      this.fieldInformation
        .get('fieldName')
        ?.patchValue(firstField._id);
    }
  }

  setFieldsFromSportTypeField(sportTypeField: any, obj: any) {
    // Filter sportTypeField according to this.sportType
    const filteredSportField = sportTypeField.find(field => field.type === this.sportType);

    // Set editable state: only editable if field is not yet updated
    if (filteredSportField && filteredSportField.isFieldUpdated === false) {
      Promise.resolve().then(() => {
        this.isEditable = true;
        this.cdr.markForCheck();
      });
    } else if (filteredSportField && filteredSportField.isFieldUpdated === true) {
      // Field is already updated, disable the dropdown
      this.isEditable = false;
    }

    if (filteredSportField && filteredSportField.details) {
      filteredSportField.details && filteredSportField?.isFieldUpdated ? obj.fieldId = filteredSportField.details._id : '';

      // For field coordinator (play_ground_co), show only the assigned field
      if (this.currentUser?.role === 'play_ground_co') {
        // Get all fields first
        this.getAllFields(obj);

        // Then set only the assigned field
        setTimeout(() => {
          // Use details._id to find the field from fieldsArray
          const foundField = Array.isArray(this.fieldsArray)
            ? this.fieldsArray.find(field => field._id === filteredSportField.details._id)
            : null;

          if (foundField) {
            // Filter fieldsArray to show only the assigned field
            this.fieldsArray = [foundField];

            // Patch the fieldName dropdown with the found field
            this.fieldInformation.get('fieldName')?.patchValue(foundField._id);

            // Disable the field dropdown since it's already assigned
            this.fieldInformation.get('fieldName')?.disable();

            // Set field coordinates and zoom to accurate location
            this.focusOnField(foundField);
          }
        }, 500);
      } else {
        // For other roles, get all fields and set the specific one
        this.getAllFields(obj);

        setTimeout(() => {
          const foundField = Array.isArray(this.fieldsArray)
            ? this.fieldsArray.find(field => field._id === filteredSportField.details._id)
            : null;

          if (foundField) {
            this.fieldInformation.get('fieldName')?.patchValue(foundField._id);

            // If field is already updated, disable the dropdown
            if (filteredSportField.isFieldUpdated === true) {
              this.fieldInformation.get('fieldName')?.disable();
            }

            // Set field coordinates
            this.focusOnField(foundField);
          }
        }, 500);
      }
    } else {
      // Fallback to regular getAllFields if no sportTypeField match
      this.getAllFields(obj);
    }
  }

  /**
   * Focus map on field with accurate zoom level
   */
  private focusOnField(field: any) {
    if (!field) {
      return;
    }
    const lat = Number(field.latitude);
    const lng = Number(field.longitude);

    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      this.fieldLatitude = lat;
      this.fieldLongitude = lng;
      // Use field's zoomLevel if available, otherwise use default zoom of 15 for accurate location
      this.zoom = field.zoomLevel ? Number(field.zoomLevel) : 15;
    }
  }

  eduAdminOfficeSchool(flag: any, id: any) {
    let obj: any = {};
    if (flag == 'schoolId') {
      obj.schoolId = id;
    }
    if (flag == 'officeId') {
      obj.officeId = id;
      obj.isField = true; // this boolean is used to get all the fields of selected office
    }
    if (flag == 'subEducationAdminId') {
      obj.subEduAdminId = id;
      obj.isField = true; // this boolean is used to get all the fields of selected office
    }
    this.sportType == 'football' ? obj.sportType = 'football' : obj.sportType = this.sportType;
    this.api.constants.version == 'v2' ? obj.system = 'football2' : '';
    this.api.loaderOn(true);
    if (obj.schoolId || obj.officeId || obj.subEduAdminId) {
      this.api
        .getData(this.api.apiUrl.getEduAdmin, obj)
        .subscribe((res) => {
          this.fieldsArray = res.data || [];
          if (this.fieldId) {
            this.fieldInformation.get('fieldName')?.patchValue(this.fieldId);
          }
        });
    }
  }
  enableFieldDetail() {
    this.isEditable = true;
    this.fieldInformation.enable();
  }

  /**
   * Check if field dropdown should be disabled
   * Disabled when field is already updated (isFieldUpdated === true)
   */
  isFieldDisabled(): boolean {
    return this.fieldInformation?.controls['fieldName']?.disabled || false;
  }
}
