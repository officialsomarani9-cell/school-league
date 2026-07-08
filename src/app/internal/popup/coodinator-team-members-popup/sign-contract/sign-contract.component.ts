import { Component, OnInit, ViewChild } from '@angular/core';
import { AuthService } from '../../../../_services/auth.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IDropdownSettings } from 'ng-multiselect-dropdown';
import { SearchCountryField, CountryISO, PhoneNumberFormat } from 'ngx-intl-tel-input';
import { TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../../../_services/storage.service';
import { MatStepper } from '@angular/material/stepper';
declare var jQuery: any;

@Component({
  selector: 'app-sign-contract',
  templateUrl: './sign-contract.component.html',
  styleUrls: ['./sign-contract.component.css']
})
export class SignContractComponent implements OnInit {
  @ViewChild('stepper') private myStepper: MatStepper;
  sportType: string = 'football';
  lang: any = '';
  selectedLang: any = '';
  currentDate = new Date();
  signBase64Img: any = '';
  contractFormGroup = this._formBuilder.group({
    validInfoAgreement: ['', Validators.required],
    toolsAssetsAgreement: ['', Validators.required],
    signImgUrl: ['', Validators.required],
  });

  regObjData: any = {};
  stepNo = 1;
  totalSteps = 4;
  reg_steps: any;
  isLinear = true;
  

  constructor(
    private _formBuilder: FormBuilder,
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService,
    public translate: TranslateService
    ) {
      this.lang = this.api.currentLanguage;
    }
 
 ngOnInit() {
    this.selectedLang = this.api.currentLanguage;
    this.getRegInfoFromStorage();
    this.sportType = this.storageService.getItem('type');
  }

  regGoBack() {
    if(this.stepNo == 1)
    {
      this.api.navigate('/welcome');
    }
    else {
      this.stepNo = this.stepNo - 1;
      this.myStepper.previous();
    }
  }

  getRegInfoFromStorage() {
    this.reg_steps = this.storageService.getItem('reg_steps')
    this.reg_steps = this.reg_steps ? JSON.parse(this.reg_steps) : '';
  }

  changeRole() {
    this.myStepper.selectedIndex = 0; 
    this.stepNo = 1;
  }

  openModal(template: any) {
    this.api.showModal(template, 'lg dialog-centered' , true);
  }

  downloadContractPDF() {
    window.open(this.api.contractPDF, "_blank"); 
  }

  getResponse(event: any) { 
    this.signBase64Img = event.base64Img;
    this.contractFormGroup.controls['signImgUrl'].patchValue(this.signBase64Img);
  }

  contractFormSubmit(template: any) {
    //console.log('this.contractFormGroup', this.contractFormGroup.value);
    !this.contractFormGroup.controls['validInfoAgreement'].value ? this.contractFormGroup.controls['validInfoAgreement'].setValue(null) : '';
    !this.contractFormGroup.controls['toolsAssetsAgreement'].value ? this.contractFormGroup.controls['toolsAssetsAgreement'].setValue(null)  : '';
    if (this.api.isFormValid(this.contractFormGroup)) {
      let contractInformation: any = {};
      contractInformation.validInfoAgreement = this.contractFormGroup.controls['validInfoAgreement'].value;
      contractInformation.toolsAssetsAgreement = this.contractFormGroup.controls['toolsAssetsAgreement'].value;
      contractInformation.signImgUrl = this.signBase64Img;
      this.regObjData.contractInformation = contractInformation;
      this.api.hideModal();
      setTimeout(()=>{
        this.api.showModal(template, '');
      }, 500);
    }
  }

  editSignature(template: any) {
    this.api.hideModal();
    setTimeout(()=>{
      this.api.showModal(template, '');
    }, 500);
  }

  confirmSignature(template: any) {
    console.log('final data', this.regObjData);
    console.log('here')
      this.api.postData(this.api.apiUrl.signUp, this.regObjData).subscribe((res: any) => {
        if(res.status === 200)
        {
          this.api.hideModal();
          this.api.toastr.success(this.lang == 'en' ? res.message.en : res.message.ar);      
          setTimeout(()=>{   
            this.api.showModal(template, '');
          }, 500);
        }
      },
      (error) => {
      });
  }

  goToLogin() {
    this.api.hideModal();
    this.api.navigate('/login');
  }

}
