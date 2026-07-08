import {
  Validators,
  FormBuilder,
  FormGroup,
  FormControl,FormsModule, ReactiveFormsModule
} from '@angular/forms';
import { Component, inject, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { MatStepper } from '@angular/material/stepper';
import {MatInputModule} from '@angular/material/input';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatButtonModule} from '@angular/material/button';
@Component({
  selector: 'app-replace-player-reason-popup',
  templateUrl: './replace-player-reason-popup.component.html',
  styleUrls: ['./replace-player-reason-popup.component.css']
})
export class ReplacePlayerReasonPopupComponent {
  @ViewChild('stepper') private myStepper: MatStepper;
form: FormGroup;
btnDisabled: boolean = false;
private _formBuilder = inject(FormBuilder);

  firstFormGroup = this._formBuilder.group({
    reason1: ['', Validators.required],
  });
  secondFormGroup = this._formBuilder.group({
    reason2: ['', Validators.required],
  });
  thirdFormGroup = this._formBuilder.group({
    reason3: ['', Validators.required],
  });
  isLinear = false;
  @Input() combinedDataForReplace: any = [];
@Output() submitReasonText=new EventEmitter<any>()
constructor(public api: AuthService,
    private fb: FormBuilder){
/*this.form = this.fb.group({
      reason: ['', [Validators.required]]
    });*/

}

ngOnInit(): void {
/*
console.log('this.combinedDataForReplace', this.combinedDataForReplace)*/
} 

submitFirstForm() {
  setTimeout(()=>{
  /*if (this.api.isFormValid(this.firstFormGroup)) {
    this.combinedDataForReplace.length == 1 ? this.finalSubmitReason() : this.myStepper.next()
  }*/
  if (this.firstFormGroup.valid) {
    this.combinedDataForReplace.length == 1 ? this.finalSubmitReason() : this.myStepper.next()
  } else {
    this.firstFormGroup.markAllAsTouched(); // Highlight invalid fields
  }
}, 700);
}

submitSecondFormGroup() {
  setTimeout(()=>{
    if (this.secondFormGroup.valid) {
    this.combinedDataForReplace.length == 2 ? this.finalSubmitReason() : this.myStepper.next()
  } else {
    this.secondFormGroup.markAllAsTouched(); // Highlight invalid fields
  }
  }, 700);
}

submitThirdFormGroup() {
  setTimeout(()=>{
  if (this.thirdFormGroup.valid) {
    this.combinedDataForReplace.length == 3 ? this.finalSubmitReason() : this.myStepper.next()  
  } else {
    this.thirdFormGroup.markAllAsTouched(); // Highlight invalid fields
  }
  }, 700);
}

finalSubmitReason() {
  let reason1: any = '';
  let reason2: any = '';
  let reason3: any = '';
  let obj: any = [];
  if(this.combinedDataForReplace.length > 0 && this.combinedDataForReplace.length <= 3){
    reason1 = this.firstFormGroup.controls['reason1'].value;
    obj.push({'reason' : reason1});
    }
  if(this.combinedDataForReplace.length > 1 && this.combinedDataForReplace.length <= 3){
    reason2 = this.secondFormGroup.controls['reason2'].value;
    obj.push({'reason' : reason2});
    }
    if(this.combinedDataForReplace.length == 3){
    reason3 = this.thirdFormGroup.controls['reason3'].value;
    obj.push({'reason' : reason3});
    }
    this.combinedDataForReplace = this.combinedDataForReplace.map((item, index) => ({
  ...item,
  ...obj[index] // Combine with the object at the same index
}));

    let replaceData: any = [];
    //this.combinedDataForReplace.map((item, index) => ({
    this.combinedDataForReplace.forEach((item, index, array) => {
           replaceData.push({"newPlayerId": item.rep_id, "replacedPlayerId": item.id, "reason": item.reason})
    });
    if (replaceData.length > 0) {
      this.btnDisabled = true;
      this.submitReasonText.emit(replaceData);
      this.api.hideModal();
      }
  
}
}
