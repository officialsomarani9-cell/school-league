import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormBuilder, FormControl, Validators } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
declare var jQuery: any;
@Component({
  selector: 'app-bank-detail-popup',
  templateUrl: './bank-detail-popup.component.html',
  styleUrls: ['./bank-detail-popup.component.css'],
})
export class BankDetailPopupComponent implements OnInit {
  sportType: string = 'football';
  @Output() afterSubmit = new EventEmitter<any>()
  isEditable = false
  eduArray: any = [
    { _id: 'option_1', en: 'option 1', ar: 'option 1' },
    { _id: 'option_2', en: 'option 2', ar: 'option 2' },
  ];
  bankFormGroup: any;
  isLicImage = true
  isIbanImage = true
  ibanFileType: 'image' | 'pdf' | 'document' = 'image';
  licFileType: 'image' | 'pdf' | 'document' = 'image';
  public bankNameSearch: FormControl = new FormControl();
  thumbnailUrl: string;
  thumbnailIdImgUrl: string;
  thumbnailIBANUrl: string;
  thumbnailLicUrl: string;
  imgError: boolean;
  originalUrl: any;
  originalIdImgUrl: any;
  originalIBANUrl: any;

  originalLicUrl: any;
  allBankList: any = [];
  isBankCodeValid: boolean = true;
  allOldBankList: any = [];
  lastVerifiedIban: string | null = null;
  currentUser: any;
  hideShowIcon: any;

  constructor(
    private _formBuilder: FormBuilder,
    public api: AuthService,
    public translate: TranslateService,
    private storageService: StorageService,
  ) {
    this.bankFormGroup = this._formBuilder.group({
      bankName: ['', Validators.required],
      ibanNo: [
        { value: '', disabled: true },
        [
          Validators.required,
          Validators.maxLength(22),
          Validators.minLength(22),
        ],
      ],
      accountOwnerName: ['', Validators.required],
      ibanCopy: [
        {
          original: '',
          thumbnail: '',
        },
      ],
      //ibanCopy: ['', ],
      freelanceNo: [''],
      freelanceCopy: [{ thumbnail: '', original: '' }],
    });
  }
  ngOnInit(): void {
    this.currentUser = this.storageService.getUser();
    this.sportType = this.storageService.getItem('type');
    this.getAllBanks()
    // this.getProfile();
    this.disableBankForm();
    this.getCanUpdateUser();
    this.bankNameSearch.valueChanges
      .subscribe(() => {

        let search = this.bankNameSearch.value.toLowerCase();

        let dataall = this.allBankList;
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
          this.allBankList = filteredData
        }
        else {
          this.allBankList = this.allOldBankList;
        }
      });
  }

  uploadImg(file: any, imgType: any) {
    // if (imgType == 'profileImg') {
    //   this.thumbnailUrl = '';
    // }
    // if (imgType == 'idNoImg') {
    //   this.thumbnailIdImgUrl = '';
    // }
    // if (imgType == 'ibanCopy') {
    //   this.thumbnailIBANUrl = '';
    // }
    // if (imgType == 'licCopy') {
    //   this.thumbnailLicUrl = '';
    // }
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0) return;

    const mimeType = files[0].type;
    const fileName = files[0].name;
    // if (mimeType.match(/image\/*/) == null) {
    //   this.imgError = true;
    //   return;
    // }
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe(
      (res: any) => {
        if (res.status == 200) {
          if (imgType == 'profileImg') {
            this.thumbnailUrl = res.data.thumbnailUrl;
            this.originalUrl = res.data.originalUrl;
          }
          if (imgType == 'idNoImg') {
            this.thumbnailIdImgUrl = res.data.thumbnailUrl;
            this.originalIdImgUrl = res.data.originalUrl;
          }
          if (imgType == 'ibanCopy') {
            this.thumbnailIBANUrl = res.data.thumbnailUrl;
            this.originalIBANUrl = res.data.originalUrl;
            this.bankFormGroup.controls['ibanCopy'].patchValue({
              original: this.originalIBANUrl,
              thumbnail: this.thumbnailIBANUrl,
            });
            this.bankFormGroup.value.ibanCopy = this.originalIBANUrl;
            const fileType = this.detectFileType(mimeType, fileName, this.originalIBANUrl || this.thumbnailIBANUrl);
            this.ibanFileType = fileType;
            this.isIbanImage = fileType === 'image';
          }
          if (imgType == 'licCopy') {
            this.thumbnailLicUrl = res.data.thumbnailUrl;
            this.originalLicUrl = res.data.originalUrl;
            this.bankFormGroup.controls['freelanceCopy'].patchValue({
              original: res.data.originalUrl,
              thumbnail: res.data.thumbnailUrl,
            });
            const fileType = this.detectFileType(mimeType, fileName, this.originalLicUrl || this.thumbnailLicUrl);
            this.licFileType = fileType;
            this.isLicImage = fileType === 'image';
          }
        }
      },
      (error) => {
        //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
      }
    );
  }
  getAllBanks() {
    this.api.getData(this.api.apiUrl.bankList, {}).subscribe((resp: any) => {
      this.allBankList = resp.data.data
      this.allOldBankList = resp.data.data
      this.getProfile();
    })
  }

  getCanUpdateUser() {
    this.api.loaderOn(true);
    let obj = {};
    obj['role'] = this.currentUser.role;
    this.api.getData(this.api.apiUrl.canUpdateUser, obj).subscribe((res: any) => {
      this.hideShowIcon = res.data.isCanUpdate;
    })
  }

  getProfile() {
    this.api.loaderOn(true);
    let obj: any = {
      flag: 'bankDetails',
    };
    this.api.getData(this.api.apiUrl.profile, obj).subscribe((res: any) => {
      if (res.status == 200) {
        res.data.bankName = res.data.bankName._id;
        res.data.ibanNo = res.data.ibanNo.startsWith('SA') ? res.data.ibanNo.slice(2) : res.data.ibanNo;

        // Detect file type for ibanCopy when patching values in edit mode
        if (res.data.ibanCopy && res.data.ibanCopy.original) {
          const originalUrl = res.data.ibanCopy.original;
          const thumbnailUrl = res.data.ibanCopy.thumbnail || '';
          const fileType = this.detectFileType(undefined, undefined, originalUrl || thumbnailUrl);
          this.ibanFileType = fileType;
          this.isIbanImage = fileType === 'image';
        }

        // Detect file type for freelanceCopy when patching values in edit mode
        if (res.data.freelanceCopy && res.data.freelanceCopy.original) {
          const originalUrl = res.data.freelanceCopy.original;
          const thumbnailUrl = res.data.freelanceCopy.thumbnail || '';
          const fileType = this.detectFileType(undefined, undefined, originalUrl || thumbnailUrl);
          this.licFileType = fileType;
          this.isLicImage = fileType === 'image';
        }

        setTimeout(() => {
          let filteredBank = this.allBankList.filter(item => item._id === res.data.bankName);
          this.bankFormGroup.controls['bankName'].patchValue(filteredBank[0]);
          this.bankFormGroup.patchValue(res.data);
        }, 1000);
      }
    });
  }


  updateBankDetailsConfirm(template: any) {
    if (this.api.isFormValid(this.bankFormGroup)) {
      this.api.showModal(template, 'dialog-centered');
      jQuery('.fade').addClass('open-contractZoom');
    }
  }

  afterConfirm(event: any) {
    this.updateBankDetails();
  }

  updateBankDetails() {

    if (this.api.isFormValid(this.bankFormGroup)) {
      if (!this.isBankCodeValid) {
        return
      }
      let bankDetail: any = {}

      bankDetail = this.bankFormGroup.value
      bankDetail.bankName = this.allBankList.find((obj) => obj._id == this.bankFormGroup.get('bankName').value)
      this.api
        .putData(this.api.apiUrl.update, {
          bankDetails: bankDetail,
        })
        .subscribe((resp: any) => {
          this.api.toastr.success(this.api.currentLanguage == 'en' ? resp.message.en : resp.message.ar);
          jQuery('.fade').remove();
        });
    }

  }
  disableBankForm() {
    this.isEditable = false
    this.bankFormGroup.disable()
  }
  enableBankForm() {
    this.isEditable = true
    this.bankFormGroup.enable()
  }


  verifyBankIDNumber() {
    let bankId = this.bankFormGroup?.get('ibanNo')?.value;
    // Stop further typing beyond 22 digits
    if (bankId?.length > 22) {
      this.bankFormGroup.get('ibanNo')?.setValue(bankId.slice(0, 22), { emitEvent: false });
      return;
    }
    if (bankId?.length == 22) {
      if (this.lastVerifiedIban === bankId) return;
      this.lastVerifiedIban = bankId;
      let obj = {
        id: this.bankFormGroup?.get('bankName')?.value,
        ibanNumber: 'SA' + bankId
      }
      this.api.getData(this.api.apiUrl.verifyIbanNo, obj).subscribe({
        next: (resp) => {
          this.isBankCodeValid = true;
        }, error: () => {
          this.isBankCodeValid = false;
        }
      })
    }
  }

  private detectFileType(
    mimeType?: string,
    fileName?: string,
    url?: string
  ): 'image' | 'pdf' | 'document' {
    const lowerMime = mimeType?.toLowerCase() || '';
    const lowerName = fileName?.toLowerCase() || '';
    const lowerUrl = url?.toLowerCase() || '';

    if (lowerMime.startsWith('image/')) {
      return 'image';
    }

    if (lowerMime === 'application/pdf' || lowerMime === 'application/x-pdf') {
      return 'pdf';
    }

    const isPdfMatch = [lowerName, lowerUrl].some((value) =>
      value.endsWith('.pdf') || value.includes('/pdf/')
    );
    if (isPdfMatch) {
      return 'pdf';
    }

    const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp', '.svg'];
    const isImageMatch = imageExtensions.some(
      (ext) => lowerName.endsWith(ext) || lowerUrl.endsWith(ext)
    );
    if (isImageMatch) {
      return 'image';
    }

    return 'document';
  }


  onBankNameChange(event) {
    this.bankFormGroup.get('ibanNo')?.enable()
    this.bankFormGroup.get('ibanNo')?.reset('');
  }

  onIbanPaste(event: ClipboardEvent | any) {
    try {
      if (event && event.clipboardData) {
        event.preventDefault();
        const pasted = event.clipboardData.getData('text') || '';
        // Remove spaces, optional leading 'SA' (case-insensitive), then keep digits only and limit to 22 chars
        let cleaned = pasted.replace(/\s+/g, '');
        if (/^SA/i.test(cleaned)) cleaned = cleaned.slice(2);
        cleaned = cleaned.replace(/\D+/g, '').slice(0, 22);
        this.bankFormGroup.get('ibanNo')?.setValue(cleaned);
        const inputEl = event.target as HTMLInputElement;
        if (inputEl) {
          inputEl.value = cleaned;
        }
        if (typeof this.verifyBankIDNumber === 'function') {
          setTimeout(() => this.verifyBankIDNumber(), 0);
        }
      }
    } catch (e) {
      // silent
    }
  }

  onIbanInput(event: Event | any) {
    try {
      const input = event.target as HTMLInputElement;
      if (!input) return;
      let cleaned = (input.value || '').replace(/\s+/g, '');
      if (/^SA/i.test(cleaned)) cleaned = cleaned.slice(2);
      cleaned = cleaned.replace(/\D+/g, '').slice(0, 22);
      if (input.value !== cleaned) {
        input.value = cleaned;
        this.bankFormGroup.get('ibanNo')?.setValue(cleaned);
      } else {
        this.bankFormGroup.get('ibanNo')?.setValue(cleaned);
      }
      if (typeof this.verifyBankIDNumber === 'function') {
        this.verifyBankIDNumber();
      }
    } catch (e) {
      // silent
    }
  }
  deleteImage(imgType) {

    if (imgType == 'ibanCopy') {

      this.bankFormGroup.controls['ibanCopy'].patchValue(
        {
          original: '',
          thumbnail: '',
        },
      );
      // Reset file type to default when file is deleted
      this.ibanFileType = 'image';
      this.isIbanImage = true;

    }
    if (imgType == 'licCopy') {

      this.bankFormGroup.controls['freelanceCopy'].patchValue(
        {
          original: '',
          thumbnail: '',
        },
      );
      // Reset file type to default when file is deleted
      this.licFileType = 'image';
      this.isLicImage = true;

    }



  }

  openAttachment(type: 'iban' | 'lic') {
    let url: string | undefined = '';
    if (type === 'iban') {
      const ibanCopy = this.bankFormGroup.get('ibanCopy')?.value;
      url = ibanCopy?.original || this.originalIBANUrl || this.thumbnailIBANUrl;
    } else if (type === 'lic') {
      const freelanceCopy = this.bankFormGroup.get('freelanceCopy')?.value;
      url = freelanceCopy?.original || this.originalLicUrl || this.thumbnailLicUrl;
    }
    if (url) {
      window.open(url, '_blank');
    }
  }

  openIbanPdfInNewTab() {
    // Only open in edit mode (when form is editable)
    if (this.isEditable) {
      this.openAttachment('iban');
    }
  }

  openFreelancePdfInNewTab() {
    // Only open in edit mode (when form is editable)
    if (this.isEditable) {
      this.openAttachment('lic');
    }
  }
}
