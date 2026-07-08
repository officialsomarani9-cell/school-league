import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class SchoolDropdownService {

  constructor(private api: AuthService) { }
  // School dropdown properties
  schoolPageNo = 0;
  schoolSearchText: any = "";
  schoolName: string = "";
  schoolPageSize = 20;
  schoolTotalCount = 0;

  // School dropdown with search functionality
  optionsSchoolSubject = new BehaviorSubject<any[]>([]);
  optionsSchool$ = this.optionsSchoolSubject.asObservable();
  private schoolSearchSubject = new BehaviorSubject<string>('');
  private currentFormRef: any;
  private currentSearchTerm = '';
  isLoading = false;


  /**
   * Initialize school options for search functionality
   */
  initializeSchoolOptions(): Observable<any[]> {
    this.resetState();
    return this.optionsSchool$;
  }

  /**
   * Get school options based on search term and admin selections
   */
  getSchoolOptions(searchTerm: string = '', form: any): Observable<any[]> {
    // Allow loading without admin selection (for default load with isSchool=true)
    this.currentFormRef = form;
    this.currentSearchTerm = searchTerm?.trim() || '';
    this.schoolPageNo = 0;
    this.schoolTotalCount = 0;
    this.optionsSchoolSubject.next([]);
    return this.fetchSchools(1, true);
  }

  /**
   * Trigger school loading when Education Admin or Sub Education Admin is selected
   */
  triggerSchoolLoading(form: any): Observable<any[]> {
    // Allow loading even without admin selection (for default load)
    this.currentFormRef = form;
    this.currentSearchTerm = '';
    this.schoolPageNo = 0;
    this.schoolTotalCount = 0;
    this.optionsSchoolSubject.next([]);
    this.fetchSchools(1, true).subscribe();
    return this.optionsSchool$;
  }

  /**
   * Handle school dropdown opened event
   */
  onSchoolSelectOpened(opened: boolean, form: any): void {
    if (opened) {
      this.currentFormRef = form;
      // Allow loading even without admin selection (for default load)
      // Don't automatically load on first open if there are no options
      // Data will be loaded when user searches or when explicitly triggered
      // Only ensure data if we already have some data loaded
      if (this.optionsSchoolSubject.value.length > 0) {
        // Ensure we have the latest form reference
        this.ensureInitialData();
      }
      // If no options exist, don't call API - wait for user to search
    }
  }

  /**
   * Handle school search input
   */
  optionsSchoolSearch(event: any, form: any): void {
    // Allow searching even without admin selection (for default load)
    const searchTerm = event.target.value;
    this.getSchoolOptions(searchTerm, form).subscribe();
  }

  /**
   * Prevent dropdown selection on space key
   */
  preventDropdownSelection(event: any): void {
    if (event.code === 'Space') {
      event.stopPropagation();
    }
  }

  /**
   * Compare function for mat-select
   */
  compareFn = (o1: any, o2: any): boolean => {
    return o1 && o2 ? o1._id === o2._id : o1 === o2;
  };

  /**
   * Check if option is selected
   * Supports single selection
   */
  isSelected(option: any, form: any): boolean {
    const selectedSchool = form.get('schoolId')?.value;

    // Handle single selection (object)
    if (selectedSchool && typeof selectedSchool === 'object' && !Array.isArray(selectedSchool)) {
      return selectedSchool._id === option._id;
    }

    // Handle string ID
    if (typeof selectedSchool === 'string') {
      return selectedSchool === option._id;
    }

    // Handle array (legacy support, but should be single select now)
    if (Array.isArray(selectedSchool)) {
      return selectedSchool.some((school: any) => (school._id || school) === option._id);
    }

    return false;
  }

  /**
   * Get schools list for infinite scroll
   */
  getSchoolsList(): void {
    if (this.isLoading) {
      return;
    }
    // Check if there are more items to load
    const currentCount = this.optionsSchoolSubject.value.length;
    if (this.currentFormRef && currentCount < this.schoolTotalCount) {
      // Calculate next page number based on current page and items loaded
      const nextPage = this.schoolPageNo + 1;
      this.fetchSchools(nextPage, false).subscribe();
    }
  }

  /**
   * Reset school options
   */
  resetSchoolOptions(): Observable<any[]> {
    return new Observable(observer => {
      observer.next([]);
      observer.complete();
    });
  }

  /**
   * Load schools when Education Admin is selected
   */
  loadSchoolsOnEducationAdminSelect(form: any): void {
    // When offices are hidden, fetch schools list via educationAdmin API with isSchool flag
    if (this.api.constants.hideFields['office'] == false) {
      // Reset paging and state on admin change
      this.schoolPageNo = 0;
      this.schoolTotalCount = 0;
      this.currentSearchTerm = '';
      this.optionsSchoolSubject.next([]);
      
      // Set form reference and trigger loading
      this.currentFormRef = form;
      this.triggerSchoolLoading(form).subscribe();
    }
  }

  /**
   * Load schools when Sub Education Admin is selected
   */
  loadSchoolsOnSubEducationAdminSelect(form: any): void {
    // When offices are hidden, fetch schools list via educationAdmin API with isSchool flag
    if (this.api.constants.hideFields['office'] == false) {
      // Reset paging and state on sub admin change
      this.schoolPageNo = 0;
      this.schoolTotalCount = 0;
      this.currentSearchTerm = '';
      this.optionsSchoolSubject.next([]);
      
      // Set form reference and trigger loading
      this.currentFormRef = form;
      this.triggerSchoolLoading(form).subscribe();
    }
  }

  private resetState(): void {
    this.schoolPageNo = 0;
    this.schoolTotalCount = 0;
    this.currentSearchTerm = '';
    this.currentFormRef = null;
    this.optionsSchoolSubject.next([]);
  }

  public setSchoolOptions(schools: any[], reset: boolean = false): void {
    if (reset) {
      this.optionsSchoolSubject.next(schools || []);
    } else {
      const combined = [...this.optionsSchoolSubject.value, ...(schools || [])];
      this.optionsSchoolSubject.next(combined);
    }
  }

  public setManualData(schools: any[], pageNo: number, totalCount: number): void {
    this.optionsSchoolSubject.next(schools || []);
    this.schoolPageNo = pageNo;
    this.schoolTotalCount = totalCount;
  }

  public setContext(form: any, searchTerm: string = this.currentSearchTerm || ''): void {
    this.currentFormRef = form;
    this.currentSearchTerm = searchTerm;
  }

  public ensureInitialData(): void {
    if (this.isLoading) {
      return;
    }
    // Allow loading even without admin selection (for default load)
    if (!this.currentFormRef) {
      return;
    }
    const hasData = (this.optionsSchoolSubject.value || []).length > 0;
    if (!hasData && this.currentFormRef) {
      this.fetchSchools(1, true).subscribe();
    }
  }

  /**
   * Check if Education Admin or Sub Education Admin is selected
   * For default loading, this can return false to allow loading without admin
   */
  private hasAdminSelected(form: any, allowDefaultLoad: boolean = false): boolean {
    // If default load is allowed, always return true to allow loading
    if (allowDefaultLoad) {
      return true;
    }
    
    const selectedEduAdmins = form.get('educationAdmin')?.value || form.get('eduAdminId')?.value || form.get('educationAdminId')?.value || [];
    const selectedSubEduAdmins = form.get('subeducationAdmin')?.value || form.get('subEduAdminId')?.value || form.get('subEducationAdminId')?.value || [];

    // Check if Education Admin is selected
    const hasEduAdmin = (Array.isArray(selectedEduAdmins) && selectedEduAdmins.length > 0) ||
                       (selectedEduAdmins && selectedEduAdmins !== '');

    // Check if Sub Education Admin is selected
    const hasSubEduAdmin = (Array.isArray(selectedSubEduAdmins) && selectedSubEduAdmins.length > 0) ||
                          (selectedSubEduAdmins && selectedSubEduAdmins !== '' && selectedSubEduAdmins !== 'all');

    return hasEduAdmin || hasSubEduAdmin;
  }

  private fetchSchools(pageNo: number, reset: boolean): Observable<any[]> {
    return new Observable(observer => {
      if (!this.currentFormRef) {
        if (reset) {
          this.optionsSchoolSubject.next([]);
        }
        observer.next([]);
        observer.complete();
        return;
      }

      if (!reset && this.isLoading) {
        observer.next([]);
        observer.complete();
        return;
      }

      const payload = this.buildSchoolPayload(this.currentFormRef, this.currentSearchTerm, pageNo);
      // Allow payload even if no admin is selected (for default load with isSchool=true)
      if (!payload) {
        if (reset) {
          this.optionsSchoolSubject.next([]);
          this.schoolTotalCount = 0;
          this.schoolPageNo = 0;
        }
        observer.next([]);
        observer.complete();
        return;
      }

      this.isLoading = true;
      this.api.getData(this.api.apiUrl.getEduAdmin, payload).subscribe((res: any) => {
        const schools: any[] = res?.data?.data || [];
        this.schoolTotalCount = res?.data?.count || 0;

        if (reset) {
          this.optionsSchoolSubject.next(schools);
          this.schoolPageNo = schools.length > 0 ? pageNo : 0;
        } else {
          const combined = [...this.optionsSchoolSubject.value, ...schools];
          this.optionsSchoolSubject.next(combined);
          if (schools.length > 0) {
            this.schoolPageNo = pageNo;
          }
        }

        this.isLoading = false;
        observer.next(schools);
        observer.complete();
      }, error => {
        this.isLoading = false;
        observer.next([]);
        observer.complete();
      });
    });
  }

  private buildSchoolPayload(form: any, searchTerm: string, pageNo: number): any | null {
    const selectedEduAdmins = form.get('educationAdmin')?.value || form.get('eduAdminId')?.value || form.get('educationAdminId')?.value || [];
    const selectedSubEduAdmins = form.get('subeducationAdmin')?.value || form.get('subEduAdminId')?.value || form.get('subEducationAdminId')?.value || [];

    // Always return payload with isSchool=true to allow default loading
    // This allows loading schools by default without requiring admin selection
    const payload: any = {
      isSchool: true,
      pageNo,
      pageSize: this.schoolPageSize
    };

    // Add v2 specific fields
    if (this.api.constants.version == 'v2') {
      payload.system = this.api.constants.system;
      payload.sportType = 'football';
    }

    if (searchTerm) {
      payload.search = searchTerm;
    }

    if (Array.isArray(selectedEduAdmins) && selectedEduAdmins.length > 0) {
      payload.eduAdminId = selectedEduAdmins.map((x: any) => x?._id || x).join(',');
    } else if (selectedEduAdmins && selectedEduAdmins !== '') {
      payload.eduAdminId = selectedEduAdmins;
    }

    if (Array.isArray(selectedSubEduAdmins) && selectedSubEduAdmins.length > 0) {
      const filteredIds = selectedSubEduAdmins
        .map((x: any) => x?._id || x)
        .filter((id: any) => id && id !== 'all');
      if (filteredIds.length > 0) {
        payload.subEduAdminId = filteredIds.join(',');
      }
    } else if (selectedSubEduAdmins && selectedSubEduAdmins !== '' && selectedSubEduAdmins !== 'all') {
      payload.subEduAdminId = selectedSubEduAdmins;
    }

    if (form.get('schoolType') || form.get('schoolTypeId')) {
      const selectedSchoolType = form.get('schoolType')?.value || form.get('schoolTypeId')?.value;
      if (selectedSchoolType) {
        if (Array.isArray(selectedSchoolType) && selectedSchoolType.length > 0) {
          payload.schoolType = selectedSchoolType[0]._id || selectedSchoolType[0];
        } else if (typeof selectedSchoolType === 'object' && selectedSchoolType._id) {
          payload.schoolType = selectedSchoolType._id;
        } else if (typeof selectedSchoolType === 'string') {
          payload.schoolType = selectedSchoolType;
        }
      }
    }

    if (form.get('gender')) {
      const selectedGender = form.get('gender')?.value;
      if (selectedGender) {
        payload.gender = selectedGender === 'boy' ? 'boys' : (selectedGender === 'girl' ? 'girls' : selectedGender);
      }
    }

    // Activity filter context: sportType and role from form (e.g. activities page)
    if (form.get('sportType')?.value) {
      payload.sportType = form.get('sportType').value;
    }
    if (form.get('role')?.value) {
      payload.role = form.get('role').value;
    }
    
    if (form.get('fieldId')) {
      const selectedFieldId = form.get('fieldId')?.value;
      if (selectedFieldId) {
        payload.fieldId = selectedFieldId;
      }
    }

    // Activity/individual context: filter schools by user's education level when form has it
    if (form.get('educationLevel')?.value) {
      const eduLevel = form.get('educationLevel').value;
      payload.educationLevel = typeof eduLevel === 'object' && eduLevel?._id ? eduLevel._id : eduLevel;
    }

    return payload;
  }
}
