import { EventEmitter, Input, OnInit, Output, AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, TemplateRef, ViewChild } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';
declare var jQuery;

@Component({
  selector: 'app-confirmation',
  templateUrl: './confirmation.component.html',
  styleUrls: ['./confirmation.component.css']
})
export class ConfirmationComponent {
  @Output() afterConfirm=new EventEmitter<any>()
  @Input() role:string = '';
  @Input() btnDisabled:boolean;
  @Input() selectedAgeGroup:string = '';
  @Input() btnClicked:string = '';
  
  constructor(
    private storageService: StorageService,
    public api: AuthService

  ) {

  }
  closeModal() {
    this.api.hideModal();
    setTimeout(() => {
      jQuery('.fade').remove();
      jQuery('body').removeClass('modal-open').removeAttr('style');
    }, 100);
  }

  confirmYes(type: any) {
    let obj: any = {'case': this.btnClicked == 'updateTeam&DOB' ? this.btnClicked : type};
    if(type == 'editTeamEdu') {
      this.api.hideModal()
    }
    this.afterConfirm.emit(obj);
  }

  getConfirmationMessage(): string {
    if (this.role === 'editTeamEdu' && this.selectedAgeGroup) {
      const message = this.api.currentLanguage === 'en' 
        ? `There are players who do not match the ${this.selectedAgeGroup} age group. To change the education level, you must update the player's year of birth. Do you want to continue?`
        : `هناك لاعبين لا يتوافقون مع الفئه العمرية ${this.selectedAgeGroup}. لتغير المستوى التعليمي, يجب تعديل تاريخ ميلاد اللاعبين. هل ترغب في الاستمرار؟`;
      return message;
    }
    return '';
  }
}
