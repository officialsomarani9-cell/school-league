import { Component } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';
import { StorageService } from '../../../_services/storage.service';
@Component({
  selector: 'app-delete-popup',
  templateUrl: './delete-popup.component.html',
  styleUrls: ['./delete-popup.component.css']
})
export class DeletePopupComponent {
  form: FormGroup;
  user: any;
  selectedReason: string = '';
  checkbox: boolean = false;
  checkbox1: boolean = false;
  checkbox2: boolean = false;
  constructor(public api: AuthService,
    private storageService: StorageService,
    private fb: FormBuilder,
  ) {
    this.form = this.fb.group({
      reason: ['', Validators.required],
      reasonBox: [''],
      checkbox: [false, Validators.requiredTrue],
      checkbox1: [''],
      checkbox2: ['']
    });
  }

  ngOnInit() {
    this.user = this.storageService.getUser();
    this.form.get('checkbox1')?.setValidators([])
    if (this.user.role == 'team_manager') {
      this.form.get('checkbox1')?.setValidators([Validators.required])
      this.form.get('checkbox2')?.setValidators([Validators.required])
    }
    if (this.user.role == 'play_ground_co') {
      this.form.get('checkbox2')?.setValidators([Validators.required])
    }
  }

  onSelectReason(event: any) {
    this.selectedReason = event.value;
    const reasonBoxControl = this.form.get('reasonBox');
    reasonBoxControl?.reset();
    reasonBoxControl?.setValidators([]);
    if (event.value === 'Others') {
      reasonBoxControl?.setValidators([Validators.required]);
    }
    reasonBoxControl?.updateValueAndValidity();
}

  onCheckboxChange(event: any, type: any) {
    if(type == 'checkbox') {
      event.checked == false ? this.form.get('checkbox')?.patchValue(false) : this.form.get('checkbox')?.patchValue(true);
    }
    if(type == 'checkbox1') {
      event.checked == false ? this.form.get('checkbox1')?.setValidators([Validators.requiredTrue]) : this.form.get('checkbox1')?.setValidators([]);
      this.form.get('checkbox1')?.updateValueAndValidity();
      event.checked == false ? this.form.get('checkbox1')?.patchValue(false) : this.form.get('checkbox1')?.patchValue(true);
    }
    if(type == 'checkbox2') {
      event.checked == false ? this.form.get('checkbox2')?.setValidators([Validators.requiredTrue]) : this.form.get('checkbox2')?.setValidators([]);
      this.form.get('checkbox2')?.updateValueAndValidity();
      event.checked == false ? this.form.get('checkbox2')?.patchValue(false) : this.form.get('checkbox2')?.patchValue(true);
    }
  }

  finalSubmit() {
    if (this.api.isFormValid(this.form)) {
      if(this.form.value.reason == 'Others') {
        this.form.value.reason = this.form.value.reasonBox
      }
      let obj: any = {};
      obj.reason = this.form.value.reason;      
      this.api.loaderOn(true);
      this.api.softDeleteData(this.api.apiUrl.softDelete, obj).subscribe((res: any) => {
        if (res.status === 200) {
          this.api.hideModal();
          this.api.clearStorage();
          this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        }
      });
    } 
  }

}
