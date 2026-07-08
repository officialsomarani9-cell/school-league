import { Component, EventEmitter, OnInit, Output, ChangeDetectorRef, Input } from '@angular/core';
import { Validators, NonNullableFormBuilder, FormGroup } from '@angular/forms';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';
import { LeagueScopeService } from '../../../_services/league-scope.service';

declare var jQuery: any;

@Component({
  selector: 'app-individual-player-team-registration',
  templateUrl: './team-registration-popup.component.html',
  styleUrls: ['./team-registration-popup.component.css']
})
export class IndividualPlayerTeamRegistrationPopupComponent implements OnInit {
  /** When true, hide the internal modal header (used when embedded inside stepper wrapper). */
  @Input() hideHeader: boolean = false;
  /** When editing a player via stepper, the player id and role are passed in to prefill the team step. */
  @Input() recievedPlayerId: any = null;
  @Input() role: string = 'addNewPlayer';
  @Output() teamCreated = new EventEmitter<string>();
  /** Emits selected values when "Continue" is clicked without calling API (for now: show in 2nd popup). */
  @Output() continueWithSelections = new EventEmitter<{
    sportType: string; sportTypeId?: string; educationLevel: string; educationLevelId?: string; educationLevelIcon?: string;
    teamName: string; weight?: string; sportName?: string;
  }>();

  teamFormGroup: FormGroup;
  user: any;
  filteredSportsTypeList: any[] = [];
  educationLevelsList: any[] = [];
  girlsLevels: any[] = [];
  boysLevels: any[] = [];
  sportType = 'athletic';
  leagueStatusSettings: any;
  btnDisabled = false;
  submitted = false;
  /** Athletic: Sport Name options (running, long jump, shot put) */
  sportNameList: any[] = [];
  /** Taekwondo: weight categories from individual/v1/filters API */
  weightCategoryListFromApi: any[] = [];
  sportNameDropdownSettings: any = {
    singleSelection: false,
    idField: 'id',
    textField: 'en',
    selectAllText: 'Select All',
    unSelectAllText: 'UnSelect All',
    itemsShowLimit: 3,
    allowSearchFilter: true,
  };
  /** Taekwondo weight: single-select, same display as sport dropdown */
  weightDropdownSettings: any = {
    singleSelection: true,
    idField: 'id',
    textField: 'en',
    selectAllText: 'Select All',
    unSelectAllText: 'UnSelect All',
    itemsShowLimit: 1,
    allowSearchFilter: true,
  };


  constructor(
    private storageService: StorageService,
    public api: AuthService,
    private leagueScopeService: LeagueScopeService,
    private _formBuilder: NonNullableFormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.teamFormGroup = this._formBuilder.group({
      teamSportType: ['', [Validators.required]],
      schoolLevel: ['', [Validators.required]],
      name: ['Individual'],
      teamNo: ['1'],
      teamName: [''],
      // Sport Name required only for Athletic (set dynamically in onSportTypeChange)
      sportName: [[]],
      trackCategory: [[]],
      // Weight category: required only for Taekwondo (validated in template + on submit)
      weight: ['']
    });
  }

  ngOnInit(): void {
    this.getProfile();
    this.teamFormGroup.get('schoolLevel')?.valueChanges?.subscribe((levelId: string) => {
      if ((this.sportType || '').toLowerCase() === 'taekwondo' && levelId && this.user) {
        const matched = this.educationLevelsList.find((l: any) => l._id === levelId);
        const gender = matched?.gender === 'boys' ? 'boy' : 'girl';
        this.getIndividualFilters(levelId, gender);
        // Make weight category mandatory when Taekwondo is selected and education level chosen
        this.teamFormGroup.get('weight')?.setValidators([Validators.required]);
      } else {
        this.weightCategoryListFromApi = [];
        this.teamFormGroup.get('weight')?.patchValue('');
        this.teamFormGroup.get('weight')?.clearValidators();
      }
      this.teamFormGroup.get('weight')?.updateValueAndValidity();
      this.cdr.detectChanges();
    });
    this.leagueStatusSettings = {
      singleSelection: true,
      idField: '_id',
      textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
      selectAllText: this.api.currentLanguage == 'en' ? 'Select all' : 'اختر الكل',
      unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect all' : 'إلغاء تحديد الكل',
      itemsShowLimit: 3,
      allowSearchFilter: false
    };
    this.teamFormGroup.controls['schoolLevel'].setValue(null);
  }

  getProfile(): void {
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.profile, {}).subscribe((res: any) => {
      if (res.status === 200) {
        this.user = res.data;
        if (this.user) {
          const fullList = (this.api.sportsTypeList || []).filter((s: any) => s._id !== 'all');
          const enabledSportTypes = this.leagueScopeService.getEnabledSportTypes?.()?.filter((id: string) => !!id) || [];
          const shouldUseScope = enabledSportTypes.length > 0;
          const userSportTypes = Array.isArray(this.user?.sportType) ? this.user.sportType : [];
          this.filteredSportsTypeList = fullList.filter(
            (item: any) =>
              (userSportTypes.length === 0 || userSportTypes.includes(item._id)) &&
              (shouldUseScope ? enabledSportTypes.includes(item._id) : true)
          );
          if (this.filteredSportsTypeList.length === 0) {
            this.filteredSportsTypeList = fullList;
          }
          // Sport type: only Athletic and Taekwondo (mandatory choice between these two)
          const athleticOrTaekwondo = this.filteredSportsTypeList.filter(
            (item: any) => (item._id || '').toLowerCase() === 'athletic' || (item._id || '').toLowerCase() === 'taekwondo'
          );
          if (athleticOrTaekwondo.length > 0) {
            this.filteredSportsTypeList = athleticOrTaekwondo;
          }

          // Force sport type based on logged-in context (storage "type"):
          // - If login type is "athletic", only show/select Athletic
          // - If login type is "taekwondo", only show/select Taekwondo
          const storageType = (this.storageService.getItem('type') || 'athletic').toLowerCase();
          const defaultSport = this.filteredSportsTypeList?.find(
            (s: any) => (s._id || '').toLowerCase() === storageType
          ) || this.filteredSportsTypeList?.[0];

          if (defaultSport) {
            // Limit dropdown options to the forced sport only
            this.filteredSportsTypeList = [defaultSport];

            // Pre-select that sport type
            this.teamFormGroup.patchValue({
              teamSportType: [defaultSport]
            });
            this.sportType = defaultSport._id;
            // Ensure validators match the forced sport type (Athletic requires sportName)
            this.onSportTypeChange();

            // Disable changing sport type in UI while keeping the value in the form
            this.leagueStatusSettings = {
              ...this.leagueStatusSettings,
              disabled: true
            };
          } else {
            this.sportType = storageType;
          }
          // Athletic category (sportName) – single-select, mandatory
          this.sportNameDropdownSettings = {
            singleSelection: true,
            idField: 'id',
            textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select All' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect All' : 'إلغاء تحديد الكل',
            itemsShowLimit: 1,
            allowSearchFilter: true,
            enableCheckAll: false
          };
          this.weightDropdownSettings = {
            singleSelection: true,
            idField: 'id',
            textField: this.api.currentLanguage == 'en' ? 'en' : 'ar',
            selectAllText: this.api.currentLanguage == 'en' ? 'Select All' : 'اختر الكل',
            unSelectAllText: this.api.currentLanguage == 'en' ? 'UnSelect All' : 'إلغاء تحديد الكل',
            itemsShowLimit: 1,
            allowSearchFilter: true
          };
          this.loadSportName();
          this.getDropDownListData();
          this.cdr.detectChanges();

          // If we are editing a player via stepper, prefill the team step from getPlayerDetail API.
          if (this.role === 'editPlayer' && this.recievedPlayerId) {
            this.prefillTeamFromPlayerDetail(this.recievedPlayerId);
          }
        }
      }
      this.api.loaderOn(false);
    });
  }

  /**
   * When editing an existing player, use individual/v1/getPlayerDetail/{id}
   * to pre-select Sport type, Sport Name, Education Level, and (when applicable) weight.
   */
  private prefillTeamFromPlayerDetail(playerId: string): void {
    if (!playerId) return;
    const apiUrl = `${this.api.apiUrl.individualGetPlayerDetail}/${playerId}`;
    this.api.getData(apiUrl, {}).subscribe({
      next: (resp: any) => {
        if (resp?.status !== 200) return;
        const playerData = Array.isArray(resp.data)
          ? resp.data[0]
          : (resp.data?.data || resp.data);
        if (!playerData) return;

        // 1) Sport type (teamSportType) – prefer Taekwondo when present, otherwise Athletic, otherwise first entry
        if (playerData.playerSportType && Array.isArray(playerData.playerSportType) && playerData.playerSportType.length > 0) {
          const types: string[] = playerData.playerSportType;
          let chosenTypeId =
            types.find((t) => t === 'taekwondo') ||  // treat Taekwondo players as Taekwondo first
            types.find((t) => t === 'athletic') ||
            types[0];
          if (chosenTypeId) {
            const sportObj = this.filteredSportsTypeList.find(
              (st: any) => (st._id || '').toLowerCase() === chosenTypeId.toLowerCase()
            );
            if (sportObj) {
              this.teamFormGroup.patchValue({ teamSportType: [sportObj] });
              this.sportType = sportObj._id;
              // Reload sport name list and education levels for this type
              this.loadSportName();
              this.getDropDownListData();
            }
          }
        }

        // 2) Education level (schoolLevel)
        if (playerData.educationLevel) {
          this.teamFormGroup.get('schoolLevel')?.patchValue(playerData.educationLevel);
        }

        // 3) Sport Name for athletic: map string ids to sportNameList items
        if (playerData.sportName && Array.isArray(playerData.sportName) && playerData.sportName.length > 0) {
          if (this.sportNameList.length === 0 && playerData.playerSportType) {
            this.loadSportName();
          }
          const mappedSportNames = this.sportNameList
            .filter((sn: any) => playerData.sportName.includes(sn.id));
          if (mappedSportNames.length > 0) {
            this.teamFormGroup.get('sportName')?.patchValue(mappedSportNames);
          }
        }

        // 4) Weight for Taekwondo – patch raw value and then reload filters so dropdown shows full label
        if (playerData.weight && (this.sportType || '').toLowerCase() === 'taekwondo') {
          // First store the raw category id/string (e.g. "U54KG")
          this.teamFormGroup.get('weight')?.patchValue(playerData.weight, { emitEvent: false });

          // If we already know the education level and user, re‑fetch filters so we can map
          // that id to the full { id, en, ar } object used by the dropdown.
          const levelId = this.teamFormGroup.get('schoolLevel')?.value;
          if (levelId && this.user && this.educationLevelsList?.length) {
            const matched = this.educationLevelsList.find((l: any) => l._id === levelId);
            const gender = matched?.gender === 'girls' ? 'girl' : 'boy';
            this.getIndividualFilters(levelId, gender);
          }
        }
      },
      error: () => {
        // Fail silently; team step will remain in default state for add flow.
      }
    });
  }


  onSportTypeChange(): void {
    const selected = this.teamFormGroup.get('teamSportType')?.value;
    if (Array.isArray(selected) && selected.length > 0) {
      const first = selected[0];
      this.sportType = typeof first === 'string' ? first : first?._id;
    } else {
      this.sportType = typeof selected === 'string' ? selected : selected?._id || 'football';
    }
    this.teamFormGroup.patchValue({ schoolLevel: null, sportName: [], trackCategory: [], weight: '' });
    this.weightCategoryListFromApi = [];
    this.loadSportName();
    this.getDropDownListData();

    // Athletic category (sportName) is mandatory only when Athletic is selected
    const sportNameControl = this.teamFormGroup.get('sportName');
    if ((this.sportType || '').toLowerCase() === 'athletic') {
      sportNameControl?.setValidators([Validators.required]);
    } else {
      sportNameControl?.clearValidators();
    }
    sportNameControl?.updateValueAndValidity();
  }

  /**
   * Fetch weight categories for Taekwondo from individual/v1/filters (same as add-player).
   */
  getIndividualFilters(educationLevelId: string, gender: string): void {
    if (!educationLevelId || (this.sportType || '').toLowerCase() !== 'taekwondo') {
      this.weightCategoryListFromApi = [];
      return;
    }
    const genderParam = (gender === 'girl' || gender === 'female') ? 'girl' : 'boy';
    const obj: any = { educationLevel: educationLevelId, gender: genderParam };
    this.api.getData(this.api.apiUrl.individualFilters, obj).subscribe((res: any) => {
      let list: any[] = [];
      if (res?.status === 200 && res?.data) {
        if (Array.isArray(res.data)) {
          list = res.data;
        } else if (Array.isArray(res.data.Weight)) {
          list = res.data.Weight;
        } else if (Array.isArray(res.data.weightCategories)) {
          list = res.data.weightCategories;
        } else if (res.data.weightCategory && Array.isArray(res.data.weightCategory)) {
          list = res.data.weightCategory;
        }
      }
      this.weightCategoryListFromApi = (list || [])
        .filter((item: any) => item && (item.weightCategroy || item.weightCategory))
        .map((item: any) => ({
          id: item.weightCategroy || item.weightCategory,
          en: item.weightEnglish || item.weightArabic || String(item.weightCategroy || item.weightCategory || ''),
          ar: item.weightArabic || item.weightEnglish || String(item.weightCategroy || item.weightCategory || '')
        }));
      // So the weight dropdown shows the full label (en/ar), patch with full object as single-element array when current value is an id string
      const weightControl = this.teamFormGroup.get('weight');
      const rawWeight = weightControl?.value;
      if (rawWeight != null && rawWeight !== '') {
        const id = Array.isArray(rawWeight) && rawWeight.length > 0
          ? (rawWeight[0]?.id ?? rawWeight[0])
          : (typeof rawWeight === 'object' && rawWeight?.id != null ? rawWeight.id : rawWeight);
        const fullItem = this.findWeightOptionByValue(id);
        if (fullItem) {
          weightControl?.patchValue([fullItem], { emitEvent: false });
        }
      }
      this.cdr.detectChanges();
    }, () => {
      this.weightCategoryListFromApi = [];
      this.teamFormGroup.get('weight')?.patchValue('');
      this.cdr.detectChanges();
    });
  }

  private normalizeWeightToken(value: any): string {
    if (value == null) return '';
    return String(value).trim().toLowerCase().replace(/\s+/g, '');
  }

  private findWeightOptionByValue(value: any): any | null {
    const normalizedValue = this.normalizeWeightToken(value);
    if (!normalizedValue) return null;

    return (
      this.weightCategoryListFromApi.find((item: any) => this.normalizeWeightToken(item?.id) === normalizedValue) ||
      this.weightCategoryListFromApi.find((item: any) => this.normalizeWeightToken(item?.en) === normalizedValue) ||
      this.weightCategoryListFromApi.find((item: any) => this.normalizeWeightToken(item?.ar) === normalizedValue) ||
      null
    );
  }

  /** When Athletic: show Sport Name list; when Running selected show Track Category list. */
  loadSportName(): void {
    this.sportNameList = [
      { id: 'running', en: 'running', ar: 'الجري' },
      { id: 'long jump', en: 'long jump', ar: 'الوثب الطويل' },
      { id: 'shot put', en: 'shot put', ar: 'دفع الجلة' }
    ];
    this.cdr.detectChanges();
  }

  hasRunningSelected(): boolean {
    const selected = this.teamFormGroup.get('sportName')?.value;
    const arr = Array.isArray(selected) ? selected : (selected ? [selected] : []);
    return arr.some((name: any) => {
      const id = typeof name === 'string' ? name : (name?.id ?? name?._id);
      return (id || '').toString().toLowerCase() === 'running';
    });
  }

  onSportNameChange(): void {
    this.loadSportName();
  }

  getDropDownListData(): void {
    if (!this.user) return;
    const obj: any = {
      sportType: this.getSportTypeRequestValue(),
      role: this.user.role || 'individual_player',
      gender: this.user.gender == 'boy' ? 'boys' : this.user.gender == 'girl' ? 'girls' : ''
    };
    if (this.api.constants?.version == 'v2') {
      obj.system = this.api.constants.system;
    }
    this.api.getData(this.api.apiUrl.getEducationLevel, obj).subscribe((resp: any) => {
      const sportTypeKey = this.getSportTypeRequestValue()?.toLowerCase() || 'football';
      const fromData = resp?.data?.educationLevel ?? resp?.data?.data?.educationLevel;
      const raw = Array.isArray(fromData) ? fromData : [];
      this.educationLevelsList = raw
        .filter((level: any) => this.matchesSportType(level?.sportType, sportTypeKey))
        .map((level: any) => this.enhanceEducationLevelWithIcon(level, sportTypeKey));
      if (this.educationLevelsList.length === 0 && raw.length > 0) {
        this.educationLevelsList = raw.map((level: any) => this.enhanceEducationLevelWithIcon(level, sportTypeKey));
      }
      this.girlsLevels = this.educationLevelsList.filter((item) => item.gender === 'girls');
      this.boysLevels = this.educationLevelsList.filter((item) => item.gender === 'boys');
      this.cdr.detectChanges();
    });
  }

  private enhanceEducationLevelWithIcon(level: any, sportTypeKey: string): any {
    const iconsArray = Array.isArray(level?.iconsArray) ? level.iconsArray : [];
    const matchedIcon = iconsArray.find((entry: any) => this.matchesSportType(entry?.sportType, sportTypeKey));
    return { ...level, resolvedIcon: matchedIcon?.iconURL || level?.icon || '' };
  }

  private matchesSportType(value: any, sportTypeKey: string): boolean {
    if (Array.isArray(value)) {
      return value.some((v: any) =>
        typeof v === 'string' ? v.toLowerCase() === sportTypeKey : v?._id && String(v._id).toLowerCase() === sportTypeKey
      );
    }
    if (typeof value === 'string') return value.toLowerCase() === sportTypeKey;
    if (value && typeof value === 'object' && value._id) return String(value._id).toLowerCase() === sportTypeKey;
    return false;
  }

  private getSportTypeRequestValue(): string {
    const current: any = this.sportType;
    if (Array.isArray(current) && current.length > 0) {
      const first = current[0];
      return typeof first === 'string' ? first : first?._id || 'football';
    }
    if (current && typeof current === 'object') return current._id || 'football';
    return current || 'football';
  }

  /**
   * Returns icon URL for education level (e.g. U15, U18). Uses resolvedIcon from API or level.icon.
   */
  getEducationLevelIcon(level: any): string {
    if (!level) return '';
    return level.resolvedIcon || level.icon || '';
  }

  /**
   * Returns correct year range for education level (e.g. "2010 - 2011" for U15, "2007 - 2008" for U18).
   * Uses ageGroup from API when present; otherwise en_year/ar_year.
   */
  getEducationLevelYearRange(level: any): string {
    if (!level) return '--';
    const ag = level?.ageGroup;
    if (Array.isArray(ag) && ag.length > 0 && ag[0]) {
      const min = ag[0].minGregorianYear;
      const max = ag[0].maxGregorianYear;
      if (min != null && max != null) return `${min} - ${max}`;
    }
    const enYear = level?.en_year;
    const arYear = level?.ar_year;
    if (enYear || arYear) return this.api.currentLanguage === 'en' ? (enYear || arYear || '--') : (arYear || enYear || '--');
    return '--';
  }

  continueToPlayerRegistration(): void {
    this.submitted = true;
    const selectedLevelId = this.teamFormGroup.value.schoolLevel;
    if (!selectedLevelId) {
      this.teamFormGroup.get('schoolLevel')?.markAsTouched();
      return;
    }
    const matchedLevel = this.educationLevelsList.find((level) => level._id === selectedLevelId);
    if (!matchedLevel) return;

    const gender = matchedLevel.gender;
    const selected = this.teamFormGroup.get('teamSportType')?.value;
    const sportId = Array.isArray(selected) && selected.length > 0 ? selected[0]?._id : this.sportType;

    const postData: any = {
      teamName: this.teamFormGroup.value.name || 'Individual',
      teamNo: this.teamFormGroup.value.teamNo || '1',
      name: this.teamFormGroup.value.teamName || `Individual_1_${this.getSportTypeRequestValue()}`,
      schoolLevel: selectedLevelId,
      teamSportType: sportId,
      sportType: this.getSportTypeRequestValue(),
      gender: gender == 'boys' ? 'boy' : 'girl'
    };
    if ((this.sportType || '').toLowerCase() === 'athletic') {
      const sportNameVal = this.teamFormGroup.value.sportName;
      const trackVal = this.teamFormGroup.value.trackCategory;
      if (Array.isArray(sportNameVal) && sportNameVal.length > 0) {
        postData.sportName = sportNameVal.map((s: any) => typeof s === 'string' ? s : s?.id ?? s?._id).filter(Boolean);
      }
      if (Array.isArray(trackVal) && trackVal.length > 0) {
        postData.trackCategory = trackVal.map((t: any) => typeof t === 'string' ? t : t?.id ?? t?._id).filter(Boolean);
      }
    }
    if ((this.sportType || '').toLowerCase() === 'taekwondo') {
      const weightVal = this.teamFormGroup.value.weight;
      if (weightVal) {
        const w = Array.isArray(weightVal) && weightVal.length > 0 ? weightVal[0] : weightVal;
        postData.weight = typeof w === 'object' && w != null && (w.id != null || w._id != null)
          ? (w.id ?? w._id) : w;
      }
    }

    if (!this.api.isFormValid(this.teamFormGroup)) {
      this.teamFormGroup.markAllAsTouched();
      // ng-multiselect doesn't always set touched; ensure Track Category shows validation when required.
      const isAthletic = (this.sportType || '').toLowerCase() === 'athletic';
      if (isAthletic && this.hasRunningSelected()) {
        this.teamFormGroup.get('trackCategory')?.markAsTouched();
      }
      return;
    }

    // Build display labels for 2nd popup (Sport type, Education level; 3rd = Weight / Sport name / Team name by sport)
    const sportTypeId = (this.getSportTypeRequestValue() || '').toLowerCase();
    const sportObj = Array.isArray(selected) && selected.length > 0 ? selected[0] : null;
    const sportTypeLabel = sportObj
      ? (this.api.currentLanguage === 'en' ? sportObj.en : sportObj.ar) || sportObj._id || ''
      : this.getSportTypeRequestValue() || '';
    const educationLevelLabel = this.api.currentLanguage === 'en' ? matchedLevel.en : matchedLevel.ar;
    const teamNameDisplay = this.teamFormGroup.value.teamName
      || (this.api.currentLanguage === 'en' ? this.user?.schoolId?.en : this.user?.schoolId?.ar)
      || this.teamFormGroup.value.name
      || 'Individual';

    const educationLevelIcon = matchedLevel.resolvedIcon || matchedLevel.icon || '';

    let weightDisplay = '';
    let sportNameDisplay = '';
    if (sportTypeId === 'taekwondo') {
      const wRaw = this.teamFormGroup.value.weight;
      const w = Array.isArray(wRaw) && wRaw.length > 0 ? wRaw[0] : wRaw;
      if (w != null && w !== '') {
        const item = typeof w === 'object' ? w : { id: String(w) };
        // For API we always want the weight category id (e.g. "U 33KG")
        weightDisplay = String(item.id || w);
      }
    } else if (sportTypeId === 'athletic') {
      const sn = this.teamFormGroup.value.sportName;
      const arr = Array.isArray(sn) ? sn : (sn ? [sn] : []);
      sportNameDisplay = arr
        .map((s: any) => (typeof s === 'string' ? s : (this.api.currentLanguage === 'en' ? s?.en : s?.ar) || s?.id || ''))
        .filter(Boolean)
        .join(', ');
    }

    // For now: skip API; parent will close this popup and open add-player with selected values at top
    this.continueWithSelections.emit({
      sportType: sportTypeLabel,
      sportTypeId,
      educationLevel: educationLevelLabel,
      educationLevelId: selectedLevelId,
      educationLevelIcon,
      teamName: teamNameDisplay,
      weight: weightDisplay,
      sportName: sportNameDisplay
    });

    // API pick select value – uncomment when ready to create team and open add-player with teamId
    // this.btnDisabled = true;
    // this.api.postData(this.api.apiUrl.team, postData).subscribe({
    //   next: (resp: any) => {
    //     if (resp.status == 200 && resp.data?._id) {
    //       this.api.hideModal();
    //       this.teamCreated.emit(resp.data._id);
    //     }
    //   },
    //   error: () => {
    //     this.btnDisabled = false;
    //   }
    // });
  }
}
