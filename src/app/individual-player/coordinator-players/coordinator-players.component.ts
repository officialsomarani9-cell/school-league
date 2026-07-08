import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormControl } from '@angular/forms';
import { MatSelect } from '@angular/material/select';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { StorageService } from '../../_services/storage.service';
import { AuthService } from '../../_services/auth.service';
import { SchoolDropdownService } from '../../_services/school-dropdown.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-individual-player-coordinator-players',
  templateUrl: './coordinator-players.component.html',
  styleUrls: ['./coordinator-players.component.css']
})
export class IndividualPlayerCoordinatorPlayersComponent implements OnInit, OnDestroy {
  @ViewChild('schoolSelect', { static: false }) schoolSelect: MatSelect;

  sportType: string = 'football';
  user: any;
  authUser: any;
  apiGender: 'boys' | 'girls' = 'boys';
  form: FormGroup;
  isFilterOpen = false;
  educationLevelList: any[] = [];
  educationLevelSetting: any = {};
  sportNameDropdownSetting: any = {};
  trackCategoryDropdownSetting: any = {};
  weightCategoryDropdownSetting: any = {};
  athleticSportNames: { id: string; _id: string; en: string; ar: string }[] = [
    { id: 'running', _id: 'running', en: 'Running', ar: 'الجري' },
    { id: 'long jump', _id: 'long jump', en: 'Long jump', ar: 'الوثب الطويل' },
    { id: 'shot put', _id: 'shot put', en: 'Shot put', ar: 'دفع الجلة' }
  ];
  trackCategoryList: { id: string; _id: string; en: string; ar: string }[] = [
    { id: '60', _id: '60', en: '60 Meter', ar: '60 متر' },
    { id: '120', _id: '120', en: '120 Meter', ar: '120 متر' },
    { id: '600', _id: '600', en: '600 Meter', ar: '600 متر' }
  ];
  playerDataList: any[] = [];
  totalItems = 0;
  currentPage = 1;
  itemsPerPage = 10;
  loadingPlayers = false;
  filtersData: any = null;

  schoolOptions$ = this.schoolDropdownService.optionsSchool$;
  public schoolIdSearch: FormControl = new FormControl();
  schoolIsLoading = false;

  private destroy$ = new Subject<void>();

  constructor(
    private storageService: StorageService,
    public api: AuthService,
    private fb: FormBuilder,
    private schoolDropdownService: SchoolDropdownService,
    private translate: TranslateService,
    private router: Router
  ) {
    this.user = this.storageService.getUser() || {};
    this.authUser = JSON.parse(this.storageService.getItem('auth-user') || '{}');
    this.form = this.fb.group({
      educationLevel: [[]],
      playerName: [''],
      athleticEvent: [[]],
      trackCategory: [[]],
      weightCategory: [[]], // Taekwondo only: from filters API Weight, send weightCategroy on search
      eduAdminId: [''],
      schoolId: [''],
      coachName: [''],    // Input field (same as mobile)
      beltColor: ['']     // Taekwondo only: belt color filter
    });
    this.educationLevelSetting = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage === 'en' ? 'admin_en' : 'admin_ar',
      selectAllText: this.api.currentLanguage === 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage === 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      searchPlaceholderText: this.api.currentLanguage === 'en' ? 'Search' : 'البحث',
      itemsShowLimit: 3,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText: this.api.currentLanguage === 'en' ? 'No data available' : 'لا توجد بيانات متاحة'
    };
    this.sportNameDropdownSetting = {
      singleSelection: true,
      idField: 'id',
      textField: this.api.currentLanguage === 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage === 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage === 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      searchPlaceholderText: this.api.currentLanguage === 'en' ? 'Search' : 'البحث',
      itemsShowLimit: 3,
      allowSearchFilter: true,
      enableCheckAll: false,
      noDataAvailablePlaceholderText: this.api.currentLanguage === 'en' ? 'No data available' : 'لا توجد بيانات متاحة'
    };
    this.trackCategoryDropdownSetting = {
      singleSelection: false,
      idField: 'id',
      textField: this.api.currentLanguage === 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage === 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage === 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      searchPlaceholderText: this.api.currentLanguage === 'en' ? 'Search' : 'البحث',
      itemsShowLimit: 3,
      allowSearchFilter: true,
      enableCheckAll: false,
      noDataAvailablePlaceholderText: this.api.currentLanguage === 'en' ? 'No data available' : 'لا توجد بيانات متاحة'
    };
    this.weightCategoryDropdownSetting = {
      singleSelection: false,
      idField: 'weightCategroy',
      textField: this.api.currentLanguage === 'en' ? 'weightEnglish' : 'weightArabic',
      selectAllText: this.api.currentLanguage === 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage === 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      searchPlaceholderText: this.api.currentLanguage === 'en' ? 'Search' : 'البحث',
      itemsShowLimit: 3,
      allowSearchFilter: true,
      enableCheckAll: false,
      noDataAvailablePlaceholderText: this.api.currentLanguage === 'en' ? 'No data available' : 'لا توجد بيانات متاحة'
    };
  }

  ngOnInit(): void {
    this.sportType = this.storageService.getItem('type') || 'football';
    if (!this.sportType || (this.sportType !== 'athletic' && this.sportType !== 'taekwondo')) {
      this.sportType = this.authUser?.sportType?.[0] || 'athletic';
    }
    this.setApiGenderFromAuthUser();
    this.sportNameDropdownSetting = {
      ...this.sportNameDropdownSetting,
      textField: this.api.currentLanguage === 'en' ? 'en' : 'ar'
    };
    this.trackCategoryDropdownSetting = {
      ...this.trackCategoryDropdownSetting,
      textField: this.api.currentLanguage === 'en' ? 'en' : 'ar'
    };
    this.weightCategoryDropdownSetting = {
      ...this.weightCategoryDropdownSetting,
      textField: this.api.currentLanguage === 'en' ? 'weightEnglish' : 'weightArabic'
    };
    this.patchEduAdminIdFromAuth();
    this.loadEducationLevels(); // loadFilters() and loadPlayerData() called from here with default educationLevel
    this.form.get('athleticEvent')?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((val) => {
      const firstId = Array.isArray(val) && val.length > 0 ? (val[0]?.id ?? val[0]) : null;
      if (firstId !== 'running') this.form.patchValue({ trackCategory: [] }, { emitEvent: false });
    });
    this.form.get('educationLevel')?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.loadFilters();
    });
    this.schoolIdSearch.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$)).subscribe((term) => {
      const t = typeof term === 'string' ? term : '';
      this.schoolDropdownService.getSchoolOptions(t, this.form).subscribe();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }


  setApiGenderFromAuthUser(): void {
    const gender = this.authUser?.gender;
    this.apiGender = gender === 'boy' ? 'boys' : 'girls';
  }

  patchEduAdminIdFromAuth(): void {
    const eduAdminId = this.authUser?.educationAdminId?._id || this.authUser?.educationAdminId;
    if (eduAdminId) this.form.patchValue({ eduAdminId }, { emitEvent: false });
  }

  /** Hit individual/v1/filters API with educationLevel and gender; store response for filter dropdowns. Skip call when we have education levels but no selection yet (avoid first hit with only gender). */
  loadFilters(): void {
    const fv = this.form.value;
    const eduLevel = fv.educationLevel;
    const educationLevelId = eduLevel && (Array.isArray(eduLevel) ? eduLevel.length > 0 : eduLevel)
      ? (Array.isArray(eduLevel) ? (eduLevel[0]?._id || eduLevel[0]) : (eduLevel._id || eduLevel))
      : undefined;
    if (this.educationLevelList?.length > 0 && !educationLevelId) return;
    const obj: any = {
      gender: this.apiGender === 'boys' ? 'boy' : 'girl'
    };
    if (educationLevelId) obj.educationLevel = educationLevelId;
    this.api.getData(this.api.apiUrl.individualFilters, obj).subscribe((res: any) => {
      if (res?.status === 200 && res?.data != null) {
        this.filtersData = res.data;
      }
    });
  }

  loadEducationLevels(): void {
    const obj: any = { sportType: this.sportType || 'athletic', gender: this.apiGender };
    this.api.getData(this.api.apiUrl.getEducationLevel, obj).subscribe((res: any) => {
      if (res.status === 200 && res.data) {
        let list: any[] = [];
        if (res.data.educationLevel && Array.isArray(res.data.educationLevel)) list = res.data.educationLevel;
        else if (Array.isArray(res.data)) list = res.data;
        else if (res.data.data && Array.isArray(res.data.data)) list = res.data.data;
        this.educationLevelList = list;
        // Default to first education level when available; then hit filters API and getPlayersData with educationLevel + gender
        if (list.length > 0) {
          this.form.patchValue({ educationLevel: [list[0]] }, { emitEvent: false });
          setTimeout(() => this.loadFilters(), 0);
        } else {
          this.loadFilters();
        }
        this.loadPlayerData(); // first getPlayersData with default educationLevel when list loaded
      }
    });
  }

  filterBtnClicked(): void {
    this.isFilterOpen = !this.isFilterOpen;
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadPlayerData();
  }

  resetForm(): void {
    const defaultEducationLevel = this.educationLevelList?.length > 0 ? [this.educationLevelList[0]] : [];
    this.form.patchValue({
      playerName: '',
      athleticEvent: [],
      trackCategory: [],
      weightCategory: [],
      educationLevel: defaultEducationLevel,
      schoolId: '',
      coachName: '',
      beltColor: ''
    }, { emitEvent: false });
    this.schoolIdSearch.setValue('', { emitEvent: false });
    this.currentPage = 1;
    this.loadPlayerData();
  }

  loadPlayerData(): void {
    this.loadingPlayers = true;
    const fv = this.form.value;
    // individual/v1/getPlayersData expects gender as 'boys' or 'girls' (from auth-user boy/girl)
    const obj: any = {
      pageNo: this.currentPage,
      // pageSize: this.itemsPerPage,
      sportType: this.sportType,
      gender: this.apiGender == 'boys' ? 'boy' : 'girl'  // 'boys' | 'girls'
    };
    if (fv.playerName && fv.playerName.trim()) obj.playerName = fv.playerName.trim();
    const schoolId = fv.schoolId;
    if (schoolId) obj.schoolId = typeof schoolId === 'object' && schoolId._id ? schoolId._id : schoolId;
    if (fv.coachName && typeof fv.coachName === 'string' && fv.coachName.trim()) obj.coachName = fv.coachName.trim();
    const eduLevel = fv.educationLevel;
    let educationLevelId: string | undefined;
    if (eduLevel && (Array.isArray(eduLevel) ? eduLevel.length > 0 : eduLevel)) {
      educationLevelId = Array.isArray(eduLevel) ? (eduLevel[0]?._id || eduLevel[0]) : (eduLevel._id || eduLevel);
    }
    if (!educationLevelId && this.educationLevelList?.length > 0) {
      educationLevelId = this.educationLevelList[0]._id || this.educationLevelList[0].id;
    }
    if (educationLevelId) obj.educationLevel = educationLevelId;
    const athleticEvent = fv.athleticEvent;
    if (athleticEvent && Array.isArray(athleticEvent) && athleticEvent.length > 0) {
      const names = athleticEvent.map((e: any) => e?.id ?? e).filter(Boolean);
      if (names.length) obj.sportName = names.join(',');
    }
    const trackCategory = fv.trackCategory;
    if (trackCategory && Array.isArray(trackCategory) && trackCategory.length > 0) {
      const ids = trackCategory.map((t: any) => t?.id ?? t).filter(Boolean);
      if (ids.length) obj.trackCategory = ids.join(',');
    }
    // Weight category only for taekwondo: send weightCategroy from selected items (filters API Weight)
    if (this.shouldShowWeightCategoryFilter()) {
      const weightCategory = fv.weightCategory;
      if (weightCategory && Array.isArray(weightCategory) && weightCategory.length > 0) {
        const categories = weightCategory
          .map((w: any) => w?.weightCategroy != null ? w.weightCategroy : null)
          .filter(Boolean);
        if (categories.length) obj.weightCategroy = categories.join(',');
      }
    }
    if (this.shouldShowBeltFilter() && fv.beltColor != null && fv.beltColor !== '') {
      const beltId = typeof fv.beltColor === 'string' ? fv.beltColor.trim() : String(fv.beltColor);
      if (beltId) obj.belt = beltId;
    }
    this.api.getData(this.api.apiUrl.individualgetPlayerData, obj).subscribe({
      next: (res: any) => {
        this.loadingPlayers = false;
        if (res.status === 200 && res.data) {
          // API returns data as array of { data: player[], totalCount: [{ count: n }] }
          const dataArr = Array.isArray(res.data) ? res.data : [];
          this.playerDataList = dataArr.reduce((acc: any[], group: any) => {
            const list = group?.data;
            return list && Array.isArray(list) ? acc.concat(list) : acc;
          }, []);
          const firstGroup = dataArr[0];
          this.totalItems = firstGroup?.totalCount?.[0]?.count ?? this.playerDataList.length;
        } else {
          this.playerDataList = [];
          this.totalItems = 0;
        }
      },
      error: () => {
        this.loadingPlayers = false;
        this.playerDataList = [];
        this.totalItems = 0;
      }
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadPlayerData();
  }

  getPlayerName(player: any): string {
    if (!player) return '';
    const lang = this.api.currentLanguage || 'en';
    if (lang === 'ar' && (player.arabicFullName || player.fullNameArabic)) return player.arabicFullName || player.fullNameArabic;
    return player.fullName || player.name || '';
  }

  /** Weight list from filters API (Weight), excluding items with null weightCategroy. */
  get weightCategoryList(): any[] {
    const list = this.filtersData?.Weight || [];
    return list.filter((w: any) => w?.weightCategroy != null);
  }

  /** True when weight category filter should be shown: taekwondo only, sela_reg_co or sela_reg_tech_co. Does not affect regular process. */
  shouldShowWeightCategoryFilter(): boolean {
    const role = this.user?.role || this.authUser?.role;
    return (role === 'sela_reg_co' || role === 'sela_reg_tech_co') && this.sportType === 'taekwondo';
  }

  /** True when belt color filter should be shown: taekwondo only, sela_reg_co or sela_reg_tech_co. Does not affect regular process. */
  shouldShowBeltFilter(): boolean {
    const role = this.user?.role || this.authUser?.role;
    return (role === 'sela_reg_co' || role === 'sela_reg_tech_co') && this.sportType === 'taekwondo';
  }

  /** True when Athletic Category has "running" selected – used to show Track Category filter. */
  hasRunningSelected(): boolean {
    const val = this.form.get('athleticEvent')?.value;
    if (!val) return false;
    const arr = Array.isArray(val) ? val : [val];
    return arr.some((e: any) => (e?.id === 'running' || e?._id === 'running' || e === 'running'));
  }

  /** Sport name from API: array of strings e.g. ["running","shot put"] – display comma-separated with translation and capitalization. */
  getSportNameDisplay(player: any): string {
    const arr = player?.sportName || player?.sportNames;
    if (!arr || !Array.isArray(arr) || arr.length === 0) return '–';
    
    const sportNameMap: any = {
      'running': this.api.currentLanguage === 'en' ? 'Running' : 'الجري',
      'long jump': this.api.currentLanguage === 'en' ? 'Long jump' : 'الوثب الطويل',
      'shot put': this.api.currentLanguage === 'en' ? 'Shot put' : 'دفع الجلة',
      'taekwondo': this.api.currentLanguage === 'en' ? 'Taekwondo' : 'التايكوندو'
    };
    
    return arr.map((sport: any) => {
      // Handle string format
      if (typeof sport === 'string') {
        const normalized = sport.toLowerCase().trim();
        return sportNameMap[normalized] || (normalized.charAt(0).toUpperCase() + normalized.slice(1));
      }
      // Handle object format with en/ar properties
      if (typeof sport === 'object' && sport.en && sport.ar) {
        return this.api.currentLanguage === 'en' ? sport.en : sport.ar;
      }
      // Handle object with id
      if (typeof sport === 'object' && (sport.id || sport._id)) {
        const id = (sport.id || sport._id).toLowerCase().trim();
        return sportNameMap[id] || (id.charAt(0).toUpperCase() + id.slice(1));
      }
      // Fallback: capitalize first letter
      const str = String(sport);
      return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }).join(', ');
  }

  /** Track category from API: array of ids e.g. ["60","120"] – display comma-separated with 'M' suffix (600 M, 120 M) or prefix (M 600, M 120) for Arabic. */
  getTrackCategoryDisplay(player: any): string {
    const arr = player?.trackCategory || player?.trackCategories;
    if (!arr || !Array.isArray(arr) || arr.length === 0) return '–';
    
    const isArabic = this.api.currentLanguage === 'ar';
    
    return arr.map((id: any) => {
      if (id == null || id === '') return '';
      // For Arabic (RTL), put 'M' on the left with space: M 600, M 120
      // For English (LTR), put 'M' on the right with space: 600 M, 120 M
      return isArabic ? 'M ' + String(id) : String(id) + ' M';
    }).filter(Boolean).join(', ');
  }

  /** Belt from API: string e.g. "white" – display with translation and capitalization. */
  getBeltDisplay(player: any): string {
    const b = player?.belt || player?.beltLevel;
    if (!b || typeof b !== 'string') return '–';
    
    const beltMap: any = {
      'white': this.api.currentLanguage === 'en' ? 'White Belt' : 'الحزام الأبيض',
      'yellow': this.api.currentLanguage === 'en' ? 'Yellow Belt' : 'الحزام الأصفر',
      'green': this.api.currentLanguage === 'en' ? 'Green Belt' : 'الحزام الأخضر',
      'blue': this.api.currentLanguage === 'en' ? 'Blue Belt' : 'الحزام الأزرق',
      'red': this.api.currentLanguage === 'en' ? 'Red Belt' : 'الحزام الأحمر',
      'black': this.api.currentLanguage === 'en' ? 'Black Belt' : 'الحزام الأسود'
    };
    
    const normalized = b.toLowerCase().trim();
    return beltMap[normalized] || (normalized.charAt(0).toUpperCase() + normalized.slice(1));
  }

  /** Education level from API: educationLevelDetail.admin_en / admin_ar. */
  getEducationLevelDisplay(player: any): string {
    const d = player?.educationLevelDetail;
    if (!d) return '–';
    const s = this.api.currentLanguage === 'ar' ? (d.admin_ar || d.admin_en) : (d.admin_en || d.admin_ar);
    return s && String(s).trim() ? s : '–';
  }

  /** Edu admin from API: educationAdminDetail.en / ar. */
  getEduAdminDisplay(player: any): string {
    const d = player?.educationAdminDetail;
    if (!d) return '–';
    const s = this.api.currentLanguage === 'ar' ? (d.ar || d.en) : (d.en || d.ar);
    return s && String(s).trim() ? s : '–';
  }

  /** School name from API: schoolDetail.en / ar. */
  getSchoolDisplay(player: any): string {
    const d = player?.schoolDetail;
    if (!d) return '–';
    const s = this.api.currentLanguage === 'ar' ? (d.ar || d.en) : (d.en || d.ar);
    return s && String(s).trim() ? s : '–';
  }

  /** Coach/parent from API: userDetail.fullName / fullNameArabic. */
  getCoachDisplay(player: any): string {
    const d = player?.userDetail;
    if (!d) return '–';
    const s = this.api.currentLanguage === 'ar' ? (d.fullNameArabic || d.fullName) : (d.fullName || d.fullNameArabic);
    return s && String(s).trim() ? s : '–';
  }

  compareById(o1: any, o2: any): boolean {
    if (!o1 || !o2) return o1 === o2;
    const id1 = typeof o1 === 'object' ? (o1._id || o1.id) : o1;
    const id2 = typeof o2 === 'object' ? (o2._id || o2.id) : o2;
    return id1 === id2;
  }

  onSchoolSelectOpened(opened: boolean): void {
    this.schoolDropdownService.onSchoolSelectOpened(opened, this.form);
    if (opened) {
      this.schoolDropdownService.getSchoolOptions('', this.form).subscribe();
      this.attachSchoolPanelScrollListener();
    }
  }

  /** Attach scroll listener to school mat-select panel for infinite scroll (same as my-activites). */
  private attachSchoolPanelScrollListener(): void {
    setTimeout(() => {
      const select = this.schoolSelect;
      if (select?.panel?.nativeElement) {
        const panel = select.panel.nativeElement;
        panel.addEventListener('scroll', (event: Event) => this.onSchoolPanelScroll(event));
      }
    }, 0);
  }

  /** On school dropdown panel scroll: load next page when near bottom. */
  onSchoolPanelScroll(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target) return;
    const scrollTop = target.scrollTop;
    const scrollHeight = target.scrollHeight;
    const clientHeight = target.clientHeight;
    if (scrollTop + clientHeight >= scrollHeight - 10) {
      this.schoolDropdownService.getSchoolsList();
    }
  }

  /** Open player detail in separate component (table like football My Team) */
  openPlayerDetail(player: any): void {
    this.router.navigate(['/individual-player/players/player', player._id], { state: { player } });
  }
}
