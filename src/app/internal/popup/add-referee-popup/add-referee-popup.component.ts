import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-add-referee-popup',
  templateUrl: './add-referee-popup.component.html',
  styleUrls: ['./add-referee-popup.component.css']
})
export class AddRefereePopupComponent implements OnInit {
  @Output() submitEvent: EventEmitter<any> = new EventEmitter();
  @Input() gameData: any;
  
  refereeForm: FormGroup;
  refereeList: any[] = [];
  refereeSettings: any = {};
  sportType: string;
  isEditMode: boolean = false;
  maxRefereeCount: number = 0;
  refreeCount: number = 0;
  allowedRefereeLimit: number = 0;
  constructor(
    public api: AuthService,
    private fb: FormBuilder,
    private storageService: StorageService
  ) {
    this.sportType = this.storageService.getItem('type') || 'football';
    
    this.refereeSettings = {
      singleSelection: false,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'fullName' : 'fullNameArabic',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 2,
      allowSearchFilter: true,
      searchPlaceholderText: this.api.currentLanguage == 'en' ? 'Search' : 'البحث',
      noDataAvailablePlaceholderText: this.api.currentLanguage == 'en' ? 'No data available' : 'لا توجد بيانات متاحة',
      defaultOpen: false,
      placeholder: this.api.currentLanguage == 'en' ? 'Select Referee' : 'اختر الحكم',
      disabledField: 'isDisabled',
      enableCheckAll: false,
      closeDropDownOnSelection: false
    };

    this.refereeForm = this.fb.group({
      refereeIds: [[], Validators.required]
    });
  }

  ngOnInit(): void {
    // Check if edit mode (referee_Id_Info has data)
    this.isEditMode = this.gameData?.referee_Id_Info && Array.isArray(this.gameData.referee_Id_Info) && this.gameData.referee_Id_Info.length > 0;
    
    // Get max referee count from gameData
    this.maxRefereeCount = this.gameData?.referee_count || 0;
    // Explicit refreeCount from gameData if available
    this.refreeCount = Number(this.gameData?.referee_count || this.gameData?.refreeCount || 0);
    
    // Update settings with max selection limit (-1 = unlimited in ng-multiselect-dropdown; 0 would block selection)
    if (this.refreeCount > 0) {
      this.refereeSettings = { ...this.refereeSettings, limitSelection: this.refreeCount };
    } else {
      this.refereeSettings = { ...this.refereeSettings, limitSelection: -1 };
    }
    
    this.loadReferees();

    // React to selection changes and toggle disabled state of remaining items
    this.refereeForm.get('refereeIds')?.valueChanges.subscribe(() => {
      this.updateDisabledReferees();
    });
  }
  
  patchExistingReferees(): void {
    if (this.gameData?.referee_Id_Info && Array.isArray(this.gameData.referee_Id_Info) && this.gameData.referee_Id_Info.length > 0) {
      // Extract referee IDs from referee_Id_Info array
      const existingRefereeIds = this.gameData.referee_Id_Info.map((ref: any) => {
        if (typeof ref === 'string') {
          return ref;
        } else if (ref && ref._id) {
          return ref._id;
        } else if (ref && typeof ref === 'object') {
          return ref;
        }
        return null;
      }).filter((id: any) => id !== null);
      
      // Patch the form control after referees are loaded
      setTimeout(() => {
        if (existingRefereeIds.length > 0 && this.refereeList.length > 0) {
          // Match existing referee IDs with refereeList to get full objects
          const matchedReferees = existingRefereeIds.map((id: any) => {
            if (typeof id === 'string') {
              return this.refereeList.find((ref: any) => ref._id === id) || id;
            } else if (id && id._id) {
              return this.refereeList.find((ref: any) => ref._id === id._id) || id;
            }
            return id;
          }).filter((ref: any) => ref !== null);
          
          if (matchedReferees.length > 0) {
            this.refereeForm.get('refereeIds')?.patchValue(matchedReferees);
          }
        }
      }, 500);
    }
  }

  loadReferees(): void {
    const profile = localStorage.getItem('auth-user');
    const profileData = JSON.parse(profile || '{}');
    const educationAdminId = profileData?.educationAdminId
    // Get sportType from gameData or storage
    let sportType = this.sportType;
    if (this.gameData?.league_Info?.sportType) {
      sportType = this.gameData.league_Info.sportType;
    } else if (this.gameData?.sportType) {
      sportType = this.gameData.sportType;
    }

    // Get gender from gameData
    let gender = 'boy'; // default
    if (this.gameData?.league_Info?.gender) {
      gender = this.gameData.league_Info.gender;
    } else if (this.gameData?.gender) {
      gender = this.gameData.gender;
    }

    // Build API parameters
    let obj: any = {
      role: 'referee',
      sportType: sportType,
      gender: gender
    };
    const leagueTypeRaw =
      this.gameData?.leagueType ??
      this.gameData?.league_Info?.leagueType ??
      this.gameData?.leagueInfo?.leagueType;
    const leagueType = (leagueTypeRaw || '').toString().trim().toUpperCase();
    if (leagueType === 'REGIONAL') {
      obj.leagueType = 'REGIONAL';
      obj.educationAdminId = educationAdminId?._id;
    }
    if(leagueType === 'ELITE'){
      obj.leagueType = 'ELITE';
    }

    if (this.api.constants.version == 'v2') {
      obj.system = this.api.constants.system;
    }

    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getFilteredUsers, obj).subscribe({
      next: (res: any) => {
        this.api.loaderOn(false);
        // Handle different response structures
        if (res?.data?.data && Array.isArray(res.data.data)) {
          this.refereeList = res.data.data;
        } else if (res?.data && Array.isArray(res.data)) {
          this.refereeList = res.data;
        } else if (res?.data?.result && Array.isArray(res.data.result)) {
          this.refereeList = res.data.result;
        } else {
          this.refereeList = [];
        }
        // Normalize list so dropdown has fullName/fullNameArabic (API may return firstName/lastName or arabicFullName)
        this.refereeList = this.normalizeRefereeListForDropdown(this.refereeList);
        // Selection limit: use getFilteredUsers API count when present and positive, else gameData referee_count/refreeCount
        const apiCount = res?.data?.count ?? res?.count;
        const countFromApi = typeof apiCount === 'number' && apiCount > 0 ? apiCount : null;
        this.allowedRefereeLimit = countFromApi != null
          ? countFromApi
          : (this.refreeCount > 0 ? this.refreeCount : this.maxRefereeCount);
        // Sync dropdown's limitSelection: -1 = unlimited (0 would block selection in ng-multiselect-dropdown)
        this.refereeSettings = {
          ...this.refereeSettings,
          limitSelection: this.allowedRefereeLimit > 0 ? this.allowedRefereeLimit : -1
        };
        // Ensure all start enabled
        this.refereeList.forEach((r: any) => r.isDisabled = false);
        
        // Patch existing referees after list is loaded
        if (this.isEditMode && this.refereeList.length > 0) {
          setTimeout(() => {
            this.patchExistingReferees();
            // Update disabled state after patching values
            this.updateDisabledReferees();
          }, 100);
        }
        // Also update disabled state initially
        this.updateDisabledReferees();
      },
      error: (err) => {
        this.api.loaderOn(false);
        console.error('Error loading referees:', err);
        this.refereeList = [];
      }
    });
  }

  /** Ensure each referee has fullName and fullNameArabic for dropdown display (all sport types). */
  private normalizeRefereeListForDropdown(list: any[]): any[] {
    if (!Array.isArray(list)) return [];
    return list.map((r: any) => {
      if (!r || typeof r !== 'object') return r;
      const builtEn = [r.firstName, r.middleName, r.lastName].filter(Boolean).join(' ').trim() || r.name || '';
      const builtAr = [r.firstNameArabic, r.middleNameArabic, r.lastNameArabic].filter(Boolean).join(' ').trim() || r.nameArabic || '';
      const fullName = (r.fullName ?? builtEn) || '';
      const fullNameArabic = (r.fullNameArabic ?? r.arabicFullName ?? builtAr) || '';
      return { ...r, fullName, fullNameArabic };
    });
  }

  private getRefereeId(ref: any): string | null {
    if (!ref) { return null; }
    if (typeof ref === 'string') { return ref; }
    if (ref && ref._id) { return ref._id; }
    return null;
  }

  private updateDisabledReferees(): void {
    const selected: any[] = this.refereeForm.get('refereeIds')?.value || [];
    const selectedIds = new Set<string>();
    selected.forEach((s: any) => {
      const id = this.getRefereeId(s);
      if (id) { selectedIds.add(id); }
    });

    const limit = this.allowedRefereeLimit > 0 ? this.allowedRefereeLimit : 0;
    const shouldDisableOthers = limit > 0 && selected.length >= limit;

    // Toggle disabled state of unselected items
    this.refereeList.forEach((item: any) => {
      const itemId = this.getRefereeId(item) || item?._id;
      const isSelected = itemId ? selectedIds.has(itemId) : false;
      item.isDisabled = shouldDisableOthers && !isSelected;
    });
    // Force reference change to notify dropdown if necessary
    this.refereeList = [...this.refereeList];
  }

  onSubmit(): void {
    if (this.refereeForm.valid) {
      const selectedReferees = this.refereeForm.get('refereeIds')?.value || [];
      
      // Check max selection limit (allowedRefereeLimit from API count or gameData)
      const maxAllowed = this.allowedRefereeLimit > 0 ? this.allowedRefereeLimit : this.maxRefereeCount;
      if (maxAllowed > 0 && selectedReferees.length > maxAllowed) {
        this.api.toastr.error(
          this.api.currentLanguage == 'en'
            ? `You can select maximum ${maxAllowed} referee(s)`
            : `يمكنك اختيار حد أقصى ${maxAllowed} حكم`
        );
        return;
      }
      
      // Extract referee IDs from selected referees
      let refereeIds: string[] = [];
      if (Array.isArray(selectedReferees)) {
        refereeIds = selectedReferees.map((ref: any) => {
          if (typeof ref === 'string') {
            return ref;
          } else if (ref && ref._id) {
            return ref._id;
          }
          return null;
        }).filter((id: any) => id !== null);
      }

      // Get team match ID from gameData
      const teamMatchId = this.gameData?._id || this.gameData?.id;
      if (!teamMatchId) {
        this.api.toastr.error(
          this.api.currentLanguage == 'en' 
            ? 'Team match ID is missing' 
            : 'معرف مباراة الفريق مفقود'
        );
        return;
      }

      // Build payload
      const payload = {
        referee_Id: refereeIds,
        technical_co_Id: this.gameData?.technical_co_Id || [],
        startTime: this.gameData?.startTime,
        duration: this.gameData?.duration || 0,
        fieldId: this.gameData?.fieldId || '',
        scouter_Id: this.gameData?.scouter_Id || [],
        sela_co_Id: this.gameData?.sela_co_Id || [],
        play_ground_co_Id: this.gameData?.play_ground_co_Id || [],
        endTime: this.gameData?.endTime,
      };

      // Call API
      this.api.loaderOn(true);
      const apiUrl = `${this.api.apiUrl.updateTeamMatch}/${teamMatchId}`;
      
      this.api.putData(apiUrl, payload).subscribe({
        next: (res: any) => {
          this.api.loaderOn(false);
          if (res.status === 200) {
            const successMessage = this.isEditMode 
              ? (this.api.currentLanguage == 'en' ? 'Referees updated successfully' : 'تم تحديث الحكام بنجاح')
              : (this.api.currentLanguage == 'en' ? 'Referees added successfully' : 'تم إضافة الحكام بنجاح');
            
            this.api.toastr.success(
              this.api.currentLanguage == 'en' 
                ? res.message?.en || successMessage
                : res.message?.ar || successMessage
            );
            this.submitEvent.emit(payload);
            this.api.hideModal();
          } else {
            const errorMessage = this.isEditMode
              ? (this.api.currentLanguage == 'en' ? 'Failed to update referees' : 'فشل تحديث الحكام')
              : (this.api.currentLanguage == 'en' ? 'Failed to add referees' : 'فشل إضافة الحكام');
            
            this.api.toastr.error(
              this.api.currentLanguage == 'en' 
                ? res.message?.en || errorMessage
                : res.message?.ar || errorMessage
            );
          }
        },
        error: (err: any) => {
          this.api.loaderOn(false);
          const errorMessage = err?.error?.message 
            ? (this.api.currentLanguage == 'en' ? err.error.message.en : err.error.message.ar)
            : (this.api.currentLanguage == 'en' ? 'Failed to add referees' : 'فشل إضافة الحكام');
          this.api.toastr.error(errorMessage);
          console.error('Error adding referees:', err);
        }
      });
    }
  }

  onCancel(): void {
    this.api.hideModal();
  }
}

