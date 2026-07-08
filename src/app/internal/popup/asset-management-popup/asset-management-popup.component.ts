import {
  EventEmitter, Input, OnInit, Output, AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, TemplateRef, ViewChild
} from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { FormArray, FormBuilder, FormGroup, Validators, FormControl, AbstractControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IDropdownSettings } from 'ng-multiselect-dropdown';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../../_services/storage.service';
import { NgbDate, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { MatStepper } from '@angular/material/stepper';
import { DateType, DateFormatterService } from 'ngx-hijri-gregorian-datepicker';
import { firstValueFrom } from 'rxjs';
import { DatepickerOptions } from 'ng2-datepicker';
declare var jQuery: any;

@Component({
  selector: 'app-asset-management-popup',
  templateUrl: './asset-management-popup.component.html',
  styleUrls: ['./asset-management-popup.component.css']
})
export class AssetManagementPopupComponent {
  sportType: string = 'football';
  @ViewChild('stepper') private myStepper: MatStepper;
  @Output() afterSubmit: EventEmitter<any> = new EventEmitter();
  @Input() assetToUpdate: any = null
  @Input() role: any = 'editMember'
  @Input() recievedMemberId = null
  selectedImageIndex: number | undefined = undefined;
  lang: any = '';
  user: any;
  addedUser: any;
  isMainBoolean: boolean = false;
  currentAddingUserRole: string = 'worker';
  isPhoneVerified: boolean = false;
  options1: DatepickerOptions = {
    format: 'MM/dd/yyyy', // date format to display in input
    placeholder: this.api.currentLanguage == 'en' ? 'Received date' : 'تاريخ الاستلام',
  };
  originalUrl: any = '';
  thumbnailUrl: any = '';
  imgError = false;
  dropdownSettings = {};
  selectedLang: any = '';

  public nationalitySearch: FormControl = new FormControl();
  separateDialCode = true;
  SearchCountryField = SearchCountryField;
  CountryISO = CountryISO;
  PhoneNumberFormat = PhoneNumberFormat;
  preferredCountries: CountryISO[] = [CountryISO.UnitedStates, CountryISO.UnitedKingdom];
  isIqamaImage = true
  public assetName: FormControl = new FormControl();
  public schoolIdSearch: FormControl = new FormControl();
  isIbanImage = true
  isLicImage = true
  sportTypeArr: any[];
  personalInformation = this._formBuilder.group({
    sportType: ['',],
    firstName: ['',],
    lastName: ['',],
    middleName: ['',],
    firstNameArabic: ['',],
    middleNameArabic: ['',],
    lastNameArabic: ['',],
    idNo: [''],
    fieldName: [''],
    city: [''],
    phone: ['',],
  });

  // assetDetails = this._formBuilder.group({
  //   assetName: ['', Validators.required],
  //   quantity: ['', Validators.required],
  //   comment: ['',],
  //   adminComment: ['',],
  //   assetId: ['',],
  //   img: [{ 'thumbnail': '', 'original': '' }],
  // });
  assetDetails: FormGroup;
  isLinear = false;
  regObjData: any = {};
  sportTypeSettings: { singleSelection: boolean; idField: string; textField: string; selectAllText: string; unSelectAllText: string; itemsShowLimit: number; allowSearchFilter: boolean; };
  filteredSportsTypeList: any[];
  selectedSportsType: any;
  memberDetail: any;
  selectedAssets: any[];
  showAssetFields: boolean = false;
  assetsList: any;
  assetsData: any;
  leagueStatus: any;

  constructor(
    private _formBuilder: FormBuilder,
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    private dateFormatterService: DateFormatterService,
    public translate: TranslateService
  ) {
    this.assetDetails = this.fb.group({
      recievedDate: [null, Validators.required],
      assetName: ['', Validators.required],
      assets: this.fb.array([]) // Initialize an empty FormArray
    });

    // Add one default asset field
    // this.addAsset();
    this.lang = this.api.currentLanguage;


  }

  ngOnInit(): void {
    this.sportTypeSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 3,
      allowSearchFilter: false,
    }

    this.sportType = this.storageService.getItem('type');
    this.user = this.storageService.getUser();
    this.recievedMemberId = this.user._id;
    this.selectedLang = this.api.currentLanguage;
    this.dropdownSettings = {
      singleSelection: false,
      idField: '_id',
      textField: this.selectedLang === 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 3,
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
      allowSearchFilter: false
    };
    this.getAssetsManagementBySportType();
    if (this.recievedMemberId) {
      this.getMember();
      //this.getTeamData(this.recievedTeamId)
    }

  }

  // Getter for FormArray
  get assets() {
    return this.assetDetails.get('assets') as FormArray;
  }

  createAssetForm(asset: any): FormGroup {
    return this.fb.group({
      assetId: [asset._id],  // Hidden field to store asset ID
      assetName: [asset.assetName || '', Validators.required],
      quantity: [asset.quantity || '', Validators.required],
      comment: [asset.comment || ''],
      adminComment: [{ value: asset.adminComment || '', disabled: true }], // ✅ Disable field
      images: [asset.images || null]
    });
  }

  goBack() {
    this.myStepper.selectedIndex = 0;
  }


  onSelectAsset(event: any, type: string) {
    this.showAssetFields = false;
    let allAssets = this.assetsList || []; // Ensure it's an array
    let selectedAssets: any[] = [];

    let formValues = this.assetDetails.get('assetName')?.value || []; // Get selected values safely
    if (!this.selectedAssets) {
      this.selectedAssets = [];
    }

    // Handle asset selection based on type
    if (type === 'selectAll') {
      selectedAssets = [...allAssets]; // Select all assets
    } else if (type === 'deSelectAll') {
      selectedAssets = []; // Deselect all assets
    } else if (type === 'select' || type === 'deSelect') {
      selectedAssets = formValues.length > 0 ? [...formValues] : [];
    }
    if (selectedAssets.length === 0) {
      this.selectedAssets = [];
      this.assetDetails.get('assetName')?.patchValue('');
      this.showAssetFields = false;
    }
    // Preserve previous values while preventing duplicates
    const assetMap = new Map<string, any>();

    // Step 1: Add previously selected assets to the map (preserve form values)
    selectedAssets.forEach(asset => {
      if (asset && asset._id) {
        assetMap.set(asset._id, asset); // Store using _id as key
      }
    });

    // Step 2: Add new selected assets to the map, preserving form values
    selectedAssets.forEach(asset => {
      if (asset && asset._id && !assetMap.has(asset._id)) {
        assetMap.set(asset._id, {
          ...asset, quantity: null, comment: '', image: [{
            original: '',
            thumbnail: ''
          }]
        });
      }
    });

    // Step 3: Convert the map values back to an array (ensure no duplicates)
    this.selectedAssets = Array.from(assetMap.values());
    // Step 4: Clear and update FormArray
    const formArray = this.assetDetails.get('assets') as FormArray;
    // Preserve existing form values before modifying FormArray
    const existingFormValues = new Map<string, any>();
    formArray.controls.forEach(control => {
      const assetId = control.get('assetId')?.value;
      if (assetId) {
        existingFormValues.set(assetId, control.value);
      }
    });

    // Step 5: Clear and repopulate FormArray safely
    formArray.clear(); // Reset FormArray

    this.selectedAssets.forEach(asset => {
      if (!asset || !asset._id) return; // Avoid undefined assets

      const previousValues = existingFormValues.get(asset._id) || {};
      formArray.push(
        this.createAssetForm({
          ...asset,
          quantity: previousValues?.quantity ?? null,
          comment: previousValues?.comment ?? '',
          img: previousValues?.img ?? null
        })
      );
    });

    // Step 6: Show asset fields only if assets are selected
    this.showAssetFields = this.selectedAssets.length > 0;
    this.updateSelectedAssets();
  }

  updateSelectedAssets() {
    this.selectedAssets = this.selectedAssets.map(asset => {
      // Find the corresponding asset in assetsList
      const matchedAsset = this.assetsList.find(item => item._id === asset._id);

      // If a match is found, add the placeholder
      if (matchedAsset) {
        return { ...asset, placeholder: matchedAsset.placeholder };
      }
      // Otherwise, return the asset as is
      return asset;
    });
  }

  getAssetsManagementBySportType() {
    this.api.loaderOn(true);
    let obj: any = {};
    obj.sportType = this.sportType;
    this.api.getData(this.api.apiUrl.getAssetsManagementBySportType, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.assetsList = res.data.assetsManagementDetails;
      }
    });
  }

  getMember() {
    let member: any;
    member = this.user;
    this.memberDetail = member;
    this.currentAddingUserRole = member.role;
    this.thumbnailUrl = member.profileImage.thumbnail ? member.profileImage.thumbnail : '';
    this.originalUrl = member.profileImage.original ? member.profileImage.original : '';
    this.filteredSportsTypeList = this.api.sportsTypeList
    const preselectedItem = this.filteredSportsTypeList.filter(item => item._id === this.sportType
    );

    if (preselectedItem) {
      this.selectedSportsType = preselectedItem; // Set the preselected value
      this.personalInformation.controls['sportType'].patchValue(this.selectedSportsType);
    }
    this.personalInformation.controls['firstName'].patchValue(member.firstName);
    this.personalInformation.controls['middleName'].patchValue(member.middleName);
    this.personalInformation.controls['lastName'].patchValue(member.lastName);
    this.personalInformation.controls['firstNameArabic'].patchValue(member.firstNameArabic);
    this.personalInformation.controls['middleNameArabic'].patchValue(member.middleNameArabic);
    this.personalInformation.controls['lastNameArabic'].patchValue(member.lastNameArabic);
    this.personalInformation.controls['fieldName'].patchValue(member.filedDetails ? this.api.currentLanguage == 'en' ? member.filedDetails?.fieldName?.en : member.filedDetails?.fieldName?.ar : '');
    this.personalInformation.controls['city'].patchValue(member?.educationAdminId?.cityId ? this.api.currentLanguage == 'en' ? member?.educationAdminId?.cityId?.en : member?.educationAdminId?.cityId?.ar : '');
    if (member.idType == 'Iqama') {
      this.personalInformation.controls['idNo'].patchValue(member.iqamaId);
    }
    else {
      this.personalInformation.controls['idNo'].patchValue(member.saudiId);
    }
    this.personalInformation.controls['phone'].patchValue(member.phoneObj);

    this.personalInformation.disable();
    this.leagueStatus = this.assetToUpdate?.leagueInfo?.status;
    // patch the assets
    if (this.assetToUpdate.assets.length > 0) {
      setTimeout(() => {
        this.assetDetails.controls['recievedDate'].patchValue(new Date(Number(this.assetToUpdate.receivedDate)) as any);


        this.patchAssets(this.assetToUpdate.assets)
        this.createSelectedAssets(this.assetsList, this.assetToUpdate.assets)

        if (this.assetToUpdate?.leagueInfo?.status == 'Ongoing') {
          this.assetDetails.get('recievedDate')?.disable();
          this.assetDetails.disable();
        }
      }, 2000)
    }

  }

  patchAssets(assetsData: any) {
    const assetsFormArray = this.assetDetails.get('assets') as FormArray;
    assetsFormArray.clear(); // Clear existing form array before patching

    assetsData.forEach(asset => {
      const assetForm = this.fb.group({
        assetId: [asset.assetId],
        quantity: [asset.quantity, Validators.required],
        comment: [asset.comment || ''],
        adminComment: [{ value: asset.adminComment || '', disabled: true }], // ✅ Disable field
        images: [asset.images || []] // Keep images array
      });

      assetsFormArray.push(assetForm);
    });

  }

  createSelectedAssets(assetsManagementDetails: any, assets: any) {
    const selectedAssets = assets.map(asset => {
      const matchingAsset = assetsManagementDetails.find(item => item._id === asset.assetId);
      if (matchingAsset) {
        // Return only fields from assetsManagementDetails
        return {
          _id: matchingAsset._id,
          en: matchingAsset.en,
          ar: matchingAsset.ar,
          placeholder: matchingAsset.placeholder,
          isDeleted: matchingAsset.isDeleted,
          sportType: matchingAsset.sportType
        };
      }
      return null;
    }).filter(item => item !== null); // Remove null values if no match found
    this.selectedAssets = selectedAssets;
    this.assetDetails.controls['assetName'].patchValue(selectedAssets);
    return selectedAssets;
  }

  markTouched() {
    this.assetDetails.controls['recievedDate'].markAsTouched();
    this.assetDetails.controls['recievedDate'].updateValueAndValidity();
  }

  submitPersonalInformation() {
    // This step is kept for compatibility but now validates the received date inside `assetDetails`.
    if (this.assetDetails.controls['recievedDate'].value != null) {
      this.myStepper.next();
    }
    else {
      this.markTouched()
      //  this.api.toastr.error(this.translate.instant('REGISTER.ENTER_REQ_FIELDS'))
    }
  }

  submitAssetInformation() {
    if (!this.assetDetails.controls['assetName'].value || this.assetDetails.controls['assetName'].value.length == 0) {
      this.assetDetails.controls['assetName'].markAsTouched();
      this.assetDetails.controls['assetName'].updateValueAndValidity();
    } else {
      if (this.validateAssets()) { // Ensures all quantity fields are filled
        if (this.assetDetails.controls['recievedDate'].value != null) {
          // Proceed with the next step
          let assets = this.assetDetails.value.assets;
          this.assetsData = assets.map(({ assetName, ...rest }) => rest);

          let obj: any = {};
          obj.id = this.assetToUpdate._id;
          obj.totalQuantity = this.getTotalQuantity();
          const date = new Date(this.assetDetails.controls['recievedDate'].value);
          const timestamp = date.getTime(); // Convert to timestamp
          obj.receivedDate = timestamp.toString();
          obj.assets = this.assetsData;

          this.api.putData(this.api.apiUrl.updateLeagueAssets, obj).subscribe((res: any) => {
            if (res.status === 200) {
              this.api.hideModal();
              this.afterSubmit.emit(res);
              this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
              jQuery('.fade').remove();
            }
          });
        } else {
          this.myStepper.previous();
        }
      }
    }
  }

  getTotalQuantity(): number {
    return this.assetsData.reduce((total, asset) => {
      const quantity = parseInt(asset.quantity, 10) || 0; // Convert to number, default to 0 if empty/null
      return total + quantity;
    }, 0);
  }

  validateAssets(): boolean {
    const assetsFormArray = this.assetDetails.get('assets') as FormArray;
    let isValid = true;

    assetsFormArray.controls.forEach(assetForm => {
      const quantityControl = assetForm.get('quantity');
      const quantityValue = quantityControl?.value;

      // Ensure the value is a string before calling trim()
      if (!quantityValue || (typeof quantityValue === 'string' && quantityValue.trim() === '')) {
        quantityControl?.markAsTouched();
        quantityControl?.setErrors({ required: true });
        isValid = false;
      }
    });

    return isValid; // Returns false if any field is invalid
  }

  deleteImage(index: number, imgIdx: number) {
    const control = this.assets.controls[index];
    let currentImages = control.get('images')?.value || [];

    if (!Array.isArray(currentImages) || currentImages.length <= imgIdx) {
      console.warn('Invalid image index');
      return;
    }
    // Remove the image at the given index
    currentImages.splice(imgIdx, 1);
    // Update the form control with the new array
    control.patchValue({ images: currentImages });

  }


  uploadImg(file: any, imgType: any, index: any, imgIdx?: number) {
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0) return;

    const mimeType = files[0].type;
    const formData = new FormData();
    formData.append('file', files[0]);

    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe(
      (res: any) => {
        if (res.status == 200) {
          setTimeout(() => {
            let imgObj = {
              thumbnail: res.data.thumbnailUrl,
              original: res.data.originalUrl,
            };

            const control = this.assets.controls[index];
            let currentImages = control.get('images')?.value || [];

            if (!Array.isArray(currentImages)) {
              currentImages = []; // Ensure it's an array
            }

            if (imgIdx !== undefined) {
              // ✅ Replace existing image at the same index
              currentImages[imgIdx] = imgObj;
            } else {
              // ✅ Add new image if no index is provided
              currentImages.push(imgObj);
            }

            control.patchValue({ images: currentImages });

          }, 2000)
        }
      },
      (error) => {
      }
    );
  }
}
