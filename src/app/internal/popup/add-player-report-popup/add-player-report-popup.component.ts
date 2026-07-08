import { Component, ElementRef, Inject, Input, ViewChild } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';

@Component({
  selector: 'app-add-player-report-popup',
  templateUrl: './add-player-report-popup.component.html',
  styleUrls: ['./add-player-report-popup.component.css']
})
export class AddPlayerReportPopupComponent {
  @ViewChild('file1') fileInput!: ElementRef; // Define ViewChild for file input
  @Input() inputFromParent: any;
  @Input() selectedMatchId: any;
  @Input() selectedTeamId: any;
  public sportType: string = 'football';
  public playerReportData: any;
  public imgError: boolean;
  public fileReport: any = ''; // Store file path
  public playerId: any;
  public editType: boolean = false;
  public playerDataId: any;

  constructor(
    public api: AuthService,
  ) { }

  ngOnInit(): void {
    this.playerReportData = this.inputFromParent.data;
    for (let i = 0; i <= this.playerReportData.length; i++) {
      if (this.playerReportData[i]?.playerreportsInfo?.report?.original) {
        this.playerReportData[i].playerreportsInfo.report.fileType = this.playerReportData[i]?.playerreportsInfo?.report?.original.split('.').pop();
      }
    }
  }

  getTeamDetail() {
    const obj: any = {};
    obj['matchId'] = this.selectedMatchId;
    obj['teamId'] = this.selectedTeamId;
    this.api.getData(this.api.apiUrl.getPlayerListReport, obj).subscribe((res: any) => {
      if (res.status === 200) {
        this.playerReportData = res.data.data;
        for (let i = 0; i <= this.playerReportData.length; i++) {
          if (this.playerReportData[i]?.playerreportsInfo?.report?.original) {
            this.playerReportData[i].playerreportsInfo.report.fileType = this.playerReportData[i]?.playerreportsInfo?.report?.original.split('.').pop();
          }
        }
      }
    });
  }

  triggerFileInput(type, data) {
    if (type === 'EDIT') {
      this.editType = true;
      this.playerDataId = data?.playerreportsInfo?._id;
      this.fileInput.nativeElement.click(); // Trigger file input
    } else {
      this.fileInput.nativeElement.click();
    }
  }

  uploadImg(file: any, id) {
    this.playerId = id
    this.imgError = false;
    const files = file.target.files;
    // if (files.length === 0) return;

    // const mimeType = files[0].type;
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe((res: any) => {
      if (res.status === 200) {
        this.fileReport = res.data;
        this.addReportData();

      }
    }, (err) => {
      this.api.toastr.error(err);
    });
  }

  addReportData = (): void => {
    if (!this.fileReport) {
      this.imgError = true;
      return;
    }
    this.api.loaderOn(true);

    const postData: any = {};
    // if (this.editType) {

    // }

    if (this.editType) {
      postData.id = this.playerDataId;
      postData.report = {
        'original': this.fileReport.originalUrl,
        'thumbnail': this.fileReport.thumbnailUrl
      };
      this.api.putData(this.api.apiUrl.updatePlayerReport, postData).subscribe((res: any) => {
        if (res.status === 200) {
          this.getTeamDetail();
          this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);

        } else {
          this.api.toastr.error(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        }
      });
    } else {
      postData.playerId = this.playerId;
      postData.matchId = this.selectedMatchId;
      postData.report = {
        'original': this.fileReport.originalUrl,
        'thumbnail': this.fileReport.thumbnailUrl
      };
      this.api.postData(this.api.apiUrl.addPlayerReport, postData).subscribe((res: any) => {
        if (res.status === 200) {
          this.getTeamDetail();
          this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);

        } else {
          this.api.toastr.error(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        }
      });
    }
  }

  deleteImage(playerData) {
    this.playerDataId = playerData?.playerreportsInfo?._id;
    this.api.deleteData(this.api.apiUrl.deletePlayerReport + `?id=${this.playerDataId}`).subscribe((res: any) => {
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
        this.getTeamDetail();
      } else {
        this.api.toastr.error(this.api.currentLanguage == 'en' ? res.message.en : res.message.ar);
      }
    });
  }

}
