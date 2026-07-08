import { Component, Input, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { AuthService } from '../../../_services/auth.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../../_services/storage.service';

declare var jQuery: any;
@Component({
  selector: 'app-contract-popup',
  templateUrl: './contract-popup.component.html',
  styleUrls: ['./contract-popup.component.css']
})
export class ContractPopupComponent {
  sportType: string = 'football';
  @Output() finalSubmit = new EventEmitter();
  @Input() updateView: boolean = false
  @Input() hideBackArrow: boolean = false
  @Input() fromMyProfile: boolean = false
  user: any;
  signBase64Img: any = '';
  contractImg: any = '';
  currentDate = new Date();
  isBtnSubmit: boolean = false;
  contractFormGroup = this._formBuilder.group({
    validInfoAgreement: ['', Validators.required],
    toolsAssetsAgreement: ['', Validators.required],
    signImgUrl: ['', Validators.required],
    leagueVersion: [''],
  });
  disableUserRoleArr: any = [];
  roleStatusMap: {
    [role: string]: {
      isRegEnabled: boolean;
      contractImg: string;
      contractPdf: string;
    }
  } = {};
  pdfUrl: any;
  leagueVersionOptions: any[] = [];
  selectedLeagueVersion: string = '';
  constructor(
    private _formBuilder: FormBuilder,
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    public translate: TranslateService,
    private cdr: ChangeDetectorRef
  ) {
  }

  ngOnInit() {

    this.sportType = this.storageService.getItem('type');
    this.user = this.storageService.getUser();
    if (this.user) {
      this.getContractPdf(this.user._id);
      this.disableUserRole();

      if (this.fromMyProfile) {
        const hasContractHistory = this.user?.contractHistory &&
          Array.isArray(this.user.contractHistory) &&
          this.user.contractHistory.length > 0 &&
          this.user.contractHistory.some((contract: any) =>
            contract && contract.sportType === this.sportType
          );

        if (hasContractHistory) {
          this.initializeLeagueVersionFilter();
        } else {
          this.setContractDetailsFromContractStatus();
        }
      } else {
        this.setContractDetailsFromContractStatus();
      }
    }
  }

  getContractPdf(userId: any) {
    if (!this.fromMyProfile) {
      this.fetchContractPdf(userId);
    } else {
      const hasContractHistory = this.user?.contractHistory &&
        Array.isArray(this.user.contractHistory) &&
        this.user.contractHistory.length > 0 &&
        this.user.contractHistory.some((contract: any) =>
          contract && contract.sportType === this.sportType
        );

      if (!hasContractHistory) {
        this.fetchContractPdf(userId);
      }
    }
  }

  private fetchContractPdf(userId: any): void {
    this.api.loaderOn(true);
    let obj: any = {};
    obj.userId = userId;
    obj.sportType = this.sportType;
    this.api.getData(this.api.apiUrl.getContractPdf, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.pdfUrl = res.data.pdfUrl ? res.data.pdfUrl : '';
      }
    });
  }

  private setContractDetailsFromContractStatus(): void {
    if (this.user?.contractStatus && Array.isArray(this.user?.contractStatus) && this.user?.contractStatus.length > 0) {
      const currentSportLc = String(this.sportType || this.storageService.getItem('type') || '')
        .trim()
        .toLowerCase();
      const contractForCurrentSport = this.user?.contractStatus.find((contract: any) =>
        contract &&
        String(contract.sportType ?? '')
          .trim()
          .toLowerCase() === currentSportLc
      );

      if (contractForCurrentSport?.isAssignedContract == true) {
        this.signBase64Img = contractForCurrentSport?.contractDetails?.signImgUrl || null;
        this.currentDate = contractForCurrentSport.contractDetails?.signedDate ? new Date(contractForCurrentSport.contractDetails.signedDate) : new Date();
        this.updateView = true;
      } else {
        this.signBase64Img = null;
        this.currentDate = new Date();
        this.updateView = false;
      }
    } else {
      this.signBase64Img = this.user?.contractDetails?.signImgUrl || null;
      this.currentDate = this.user?.contractDetails?.signedDate ? new Date(this.user.contractDetails.signedDate) : new Date();
    }
  }

  openModal(template: any) {
    this.api.showModal(template, 'dialog-centered');
  }

  openModalContract(template: any) {
    this.api.showModal(template, 'contractZoom modal-dialog-centered', true);
    jQuery('.fade').addClass('open-contractZoom contractSignModal');
    jQuery('.modal_center').removeClass('open-contractZoom');
  }

  openSignContract(template: any) {
    this.api.showModal(template, 'dialog-centered modal-lg ', true);
    jQuery('.fade').addClass('open-contractZoom contractSignModal');
  }

  downloadContractPDF() {
    let fileUrl = this.user ? this.pdfUrl : this.roleStatusMap[this.user.role].contractPdf;
    window.open(fileUrl, '_blank');
  }

  getResponse(event: any) {
    this.signBase64Img = event.base64Img;
    this.contractFormGroup.controls['signImgUrl'].patchValue(this.signBase64Img);
  }

  contractFormSubmit() {
    !this.contractFormGroup.controls['validInfoAgreement'].value ? this.contractFormGroup.controls['validInfoAgreement'].setValue(null) : '';
    !this.contractFormGroup.controls['toolsAssetsAgreement'].value ? this.contractFormGroup.controls['toolsAssetsAgreement'].setValue(null) : '';
    if (this.api.isFormValid(this.contractFormGroup)) {
      let regObjData: any = {};
      let contractInformation: any = {};
      contractInformation.validInfoAgreement = this.contractFormGroup.controls['validInfoAgreement'].value;
      contractInformation.toolsAssetsAgreement = this.contractFormGroup.controls['toolsAssetsAgreement'].value;
      contractInformation.signImgUrl = this.signBase64Img;
      regObjData.isContractSigned = true;
      regObjData.contractInformation = contractInformation;
      regObjData.contractInformation.sportType = this.sportType;
      this.api.loaderOn(true);
      this.isBtnSubmit = true;
      this.api
        .putData(this.api.apiUrl.update, regObjData)
        .subscribe((res) => {
          if (res.status == 200) {
            this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
            setTimeout(() => {
              let obj: any = { 'case': true };
              this.finalSubmit.emit(obj);
            }, 1000);
          }
        });


    }
  }

  disableUserRole() {
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.disableUserRole, { 'gender': this.user.gender, 'sportType': this.sportType }).subscribe((resp: any) => {
      this.disableUserRoleArr = resp.data.roles;
      console.log('disableUserRoleArr', this.disableUserRoleArr)
      this.roleStatusMap = this.disableUserRoleArr.reduce((acc, item) => {
        acc[item.role] = {
          isRegEnabled: item.isRegEnabled,
          contractImg: item.contractImg,
          contractPdf: item.contractPdf
        };
        return acc;
      }, {} as { [role: string]: { isRegEnabled: boolean; contractImg: string; contractPdf: string } });
      let contract = this.roleStatusMap[this.user.role]
      this.contractImg = contract ? contract.contractImg : this.api.contractImg;
      this.pdfUrl = !this.updateView ? this.roleStatusMap[this.user.role].contractPdf : this.pdfUrl;
    });
  }

  initializeLeagueVersionFilter(): void {
    if (!this.user?.contractHistory || !Array.isArray(this.user.contractHistory)) {
      return;
    }

    const filteredContractHistory = this.user.contractHistory.filter((contract: any) =>
      contract && contract.sportType === this.sportType
    );

    if (filteredContractHistory.length === 0) {
      return;
    }

    let leagueVersions: string[] = [];

    // For athletic and taekwondo, use signedDate instead of leagueVersion
    if (this.sportType === 'athletic' || this.sportType === 'taekwondo') {
      leagueVersions = filteredContractHistory
        .map((contract: any) => {
          if (contract.signedDate) {
            // Convert signedDate timestamp to YYYY-MM format
            const date = new Date(contract.signedDate);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            return `${year}-${month}`;
          }
          return null;
        })
        .filter((version: any) => version !== null && version !== undefined)
        .filter((version: any, index: number, self: any[]) => self.indexOf(version) === index);
    } else {
      // For other sport types, use leagueVersion as before
      leagueVersions = filteredContractHistory
        .map((contract: any) => contract.leagueVersion)
        .filter((version: any) => version !== null && version !== undefined)
        .filter((version: any, index: number, self: any[]) => self.indexOf(version) === index);
    }

    leagueVersions.sort((a: string, b: string) => b.localeCompare(a));

    this.leagueVersionOptions = leagueVersions.map((version: any) => ({
      value: version,
      label: version
    }));

    if (this.leagueVersionOptions.length > 0) {
      this.selectedLeagueVersion = this.leagueVersionOptions[0].value;
      this.contractFormGroup.controls['leagueVersion'].patchValue(this.selectedLeagueVersion);
      this.contractFormGroup.controls['leagueVersion'].setValidators([Validators.required]);
      this.contractFormGroup.controls['leagueVersion'].updateValueAndValidity();

      setTimeout(() => {
        this.updateContractDetailsFromLeagueVersion(this.selectedLeagueVersion);
      }, 0);
    } else {
      this.contractFormGroup.controls['leagueVersion'].clearValidators();
      this.contractFormGroup.controls['leagueVersion'].updateValueAndValidity();
    }
  }

  private updateContractDetailsFromLeagueVersion(version: string): void {
    if (!this.user?.contractHistory || !Array.isArray(this.user.contractHistory)) {
      return;
    }

    let findOne: any;

    // For athletic and taekwondo, match by formatted signedDate instead of leagueVersion
    if (this.sportType === 'athletic' || this.sportType === 'taekwondo') {
      findOne = this.user.contractHistory.find((contract: any) => {
        if (!contract || contract.sportType !== this.sportType || !contract.signedDate) {
          return false;
        }
        // Format signedDate to YYYY-MM format
        const date = new Date(contract.signedDate);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const formattedDate = `${year}-${month}`;
        return formattedDate === version;
      });
    } else {
      // For other sport types, match by leagueVersion as before
      findOne = this.user.contractHistory.find((contract: any) =>
        contract &&
        contract.sportType === this.sportType &&
        contract.leagueVersion === version
      );
    }

    if (findOne) {
      this.signBase64Img = findOne.contractDetails?.signImgUrl || null;
      this.currentDate = findOne?.signedDate ? new Date(findOne.signedDate) : new Date();
      this.updateView = true;
      this.pdfUrl = findOne.contractPdfUrl || '';

      this.contractFormGroup.controls['signImgUrl'].patchValue(this.signBase64Img || '');
      this.contractFormGroup.controls['signImgUrl'].updateValueAndValidity();

      setTimeout(() => {
        this.cdr.detectChanges();
      }, 0);
    }
  }

  onLeagueVersionChange(version: string): void {
    this.selectedLeagueVersion = version;
    this.updateContractDetailsFromLeagueVersion(version);
  }
  hideModal() {
    this.api.hideModal();
    jQuery('.fade').remove();
    jQuery('body').removeClass('modal-open').removeAttr('style');
  }
}
