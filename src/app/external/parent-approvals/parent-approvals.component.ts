import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormControl, AbstractControl } from '@angular/forms';

import { AuthService } from 'src/app/_services/auth.service';
import { MatRadioModule } from '@angular/material/radio';
import { ActivatedRoute } from '@angular/router';
import { Observable, catchError, of, tap } from 'rxjs';
@Component({
  selector: 'app-parent-approvals',
  templateUrl: './parent-approvals.component.html',
  styleUrls: ['./parent-approvals.component.css']
})
export class ParentApprovalsComponent {

  girlform: FormGroup;
  token_id: any;
  gender: any;
  playerPhotographerQuestions: any;
  isParentTokenValid: any;

  constructor(private fb: FormBuilder, public api: AuthService,
    private route: ActivatedRoute
  ) {
    this.girlform = this.fb.group({
      participationInSchoolLeague: ['', Validators.required],
      isPictureAllowed: [''],
      isTravellingAllowed: ['']
    });

  }

  ngOnInit(): void {
    this.token_id = this.route.snapshot.params['token'];
    this.getPlayerDetail().subscribe(); // Initialize player details on component load
  }

  getPlayerDetail(): Observable<any> {
    let obj: any = {};
    obj.id = this.token_id;
    return this.api.getData(this.api.apiUrl.playerDetail + '/' + obj.id, {}).pipe(
      tap((resp) => {
        this.gender = resp.data.gender;
        this.playerPhotographerQuestions = resp.data.playerPhotographerQuestions;
        this.isParentTokenValid = resp.data.isParentTokenValid;
        if (this.gender === 'girl') {
          this.girlform.get('isPictureAllowed')?.setValidators([Validators.required]);
          this.girlform.get('isTravellingAllowed')?.setValidators([Validators.required]);
        } else {
          this.girlform.get('isPictureAllowed')?.setValidators([]);
          this.girlform.get('isTravellingAllowed')?.setValidators([]);
        }
        this.girlform.get('isPictureAllowed')?.updateValueAndValidity();
        this.girlform.get('isTravellingAllowed')?.updateValueAndValidity();
      }),
      catchError((error) => {
        return of(null); // Handle error case here if needed
      })
    );
  }

  onSubmit() {
    this.getPlayerDetail().subscribe((resp) => {
      if (resp) { // Ensure getPlayerDetail was successful
        if (this.api.isFormValid(this.girlform)) {
          let obj: any = {};

          if (this.gender === 'girl') {
            obj.parentApproval = this.girlform.value;
          } else {
            obj.parentApproval = { participationInSchoolLeague: this.girlform.get('participationInSchoolLeague')?.value };
          }
          this.api.putData(this.api.apiUrl.updatePlayerDetail + '/' + this.token_id, obj).subscribe((resp) => {
            if (this.isParentTokenValid == false) {
              this.api.toastr.error(this.api.currentLanguage == 'en' ? 'You have been already submit your answers on this form!' : '!لقد تم بالفعل ارسال ردك على هذا الاستبيان');
            } else {
              this.api.toastr.success(this.api.currentLanguage == 'en' ? resp.message.en : resp.message.ar);
            }
          });
        }
      } else {

      }
    });
  }


}
