import { Component, Input} from '@angular/core';
import { AuthService } from '../../../../_services/auth.service';

@Component({
  selector: 'app-parent-approvals-info',
  templateUrl: './parent-approvals-info.component.html',
  styleUrls: ['./parent-approvals-info.component.css']
})
export class ParentApprovalsInfoComponent {
  @Input() parentApproval: any = null;
  @Input() photographeyQuestions: any = null;
  @Input() sportType: any = null; 
    constructor(public api: AuthService) {};
}
