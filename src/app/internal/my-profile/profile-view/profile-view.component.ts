import { AfterViewInit, Component, Input, OnInit } from '@angular/core';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
declare var jQuery: any;
@Component({
  selector: 'app-profile-view',
  templateUrl: './profile-view.component.html',
  styleUrls: ['./profile-view.component.css']
})
export class ProfileViewComponent implements OnInit, AfterViewInit {
  sportType: string = 'football';
  thumbnailUrl: any = '';
  originalUrl: any = '';
  isThumbnailUrl: boolean = false;
  imgError: boolean = false;
  @Input() userData: any
  constructor(public api: AuthService, private storageService: StorageService) {

  }
  ngAfterViewInit(): void {
    this.thumbnailUrl = this.userData?.profileImage?.thumbnail ? this.userData?.profileImage?.thumbnail : (this.userData?.gender == 'boy' ? this.api.malePlaceholder : this.api.femalePlaceholder)
  }

  ngOnInit() {
    this.sportType = this.storageService.getItem('type');
    this.thumbnailUrl = this.userData?.profileImage?.thumbnail ? this.userData?.profileImage?.thumbnail : (this.userData?.gender == 'boy' ? this.api.malePlaceholder : this.api.femalePlaceholder)
  }

  imgAction(template: any) {
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  uploadImg(file: any) {
    this.api.hideModal();
    this.thumbnailUrl = '';
    this.imgError = false;
    const files = file.target.files;
    if (files.length === 0)
      return;

    const mimeType = files[0].type;
    if (mimeType.match(/image\/*/) == null) {
      this.imgError = true;
      return;
    }
    const formData = new FormData();
    formData.append('file', file.target.files[0]);
    this.api.loaderOn(true);
    this.api.fileUpload(this.api.apiUrl.uploadFile, formData).subscribe((res: any) => {
      if (res.status == 200) {
        this.thumbnailUrl = res.data.thumbnailUrl;
        this.originalUrl = res.data.originalUrl;

        let obj: any = {};
        obj.profileImage = { 'thumbnail': this.thumbnailUrl, 'original': this.originalUrl }
        this.api
          .putData(this.api.apiUrl.update, { personalInformation: obj })
          .subscribe((resp) => {

            if (resp.status == 200) {
              this.userData.profileImage.original = this.originalUrl;
              this.isThumbnailUrl = true;
            }
          });

      }
    },
      (error) => {
        //this.api.toastr.error(this.lang == 'en' ? error.error.message.en : error.error.message.ar);
      });
  }

  removeImage() {
    let obj: any = {}
    this.thumbnailUrl = this.api.academyLogo;
    this.originalUrl = '';
    this.userData.profileImage.original = this.originalUrl;
    this.isThumbnailUrl = false;
    obj.profileImage = { 'thumbnail': '', 'original': '' }
    this.api
      .putData(this.api.apiUrl.update, { personalInformation: obj })
      .subscribe((resp) => {

        if (resp.status == 200) {
          this.userData.profileImage.original = this.originalUrl;
          this.isThumbnailUrl = true;
        }
      });
    this.api.hideModal();
  }

}
