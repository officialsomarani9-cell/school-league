import { Component, OnInit, ViewChild, TemplateRef, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { TableCommonModel } from '../../shared/models/table.common.model';
import { getYrsOld } from '../../app.helpers';
import { MatSelect } from '@angular/material/select';

declare const jQuery: any;

@Component({
  selector: 'app-individual-player-players',
  templateUrl: './players.component.html',
  styleUrls: ['./players.component.css'],
})
export class IndividualPlayerPlayersComponent implements OnInit, OnDestroy {
  sportType: string = 'football';
  @ViewChild('teams', { static: true }) teams: TemplateRef<any>;
  @ViewChild('teamPlayerStepper', { static: true }) teamPlayerStepper: TemplateRef<any>;
  @ViewChild('sportTypeSelect', { static: false }) sportTypeSelect!: MatSelect;
  role = 'add';
  myModel;
  data: any;
  teamName: any = '';
  user: any;
  playerId: any = null;
  playerTeamId: any;
  teamId: any = '';
  totalTeams: any;
  dataForDelete: any;
  itemToDelete: any;
  teamAndPlayerTemplet: any;
  text: any;
  label: any;
  public allTeamPlayerLimits: any;
  public componentPlayerLimit: any;
  isFinalApprovedForLeague: any;
  playerLimit: any;
  eligibleInLeague: any;
  disableUserROle: any = false
  isRegEnabled: any;
  selectedTab: any = 'all';
  sportTypes: string | undefined;
  Sporttype: any = '';
  sporttypeArr: { _id: string; ar: string; en: string; }[] = [];
  authUser: any;
  sportList: any;
  currentFilterSportType: string = ''; // Track the currently filtered sport type for table display
  fallbackFilterIconPath: string = 'assets/images/athletic/filter_blue.svg'; // Fallback icon path from localStorage type
  /** All 6 sport types: when filter contains all of these, "All" option is hidden */
  private readonly ALL_SPORT_TYPE_IDS = ['football', 'handball', 'basketball', 'volleyball', 'athletic', 'taekwondo'];
  playersportType: any;
  /** Selected values from team registration (when continuing without API); shown at top of add-player popup. */
  registrationSelections: {
    sportType: string; sportTypeId?: string; educationLevel: string; educationLevelId?: string; educationLevelIcon?: string;
    teamName: string; weight?: string; sportName?: string;
  } | null = null;

  /** Simple UI filter state (client-side, similar to individual home page). */
  isFilterOpen: boolean = false;
  isFilterActive: boolean = false;
  filterModel: { educationLevelId: string; weight: string; belt: string; sportName: string; trackCategory: string } = {
    educationLevelId: '',
    weight: '',
    belt: '',
    sportName: '',
    trackCategory: ''
  };
  // Multi-select dropdown state (same UX as individual home page)
  educationLevelDropdownSettings: any = {};
  sportNameDropdownSettings: any = {};
  trackCategoryDropdownSettings: any = {};
  weightDropdownSettings: any = {};
  beltDropdownSettings: any = {};
  selectedEducationLevels: any[] = [];
  selectedSportName: any[] = [];
  selectedTrackCategory: any[] = [];
  selectedWeight: any[] = [];
  selectedBelt: any[] = [];
  private basePlayers: any[] = [];
  availableEducationLevels: { id: string; name: string }[] = [];
  availableWeights: { id: string; label: string }[] = [];
  availableBelts: { id: string; label: string }[] = [];
  availableSportNames: { id: string; label: string }[] = [];
  availableTrackCategories: { id: string; label: string }[] = [];
  runningSportEnable: any;

  constructor(
    public api: AuthService,
    private router: Router,
    private activeRoute: ActivatedRoute,
    private storageService: StorageService
  ) {
    this.myModel = new TableCommonModel();
    const routeParams = this.activeRoute.snapshot.params;
    this.teamName = this.storageService.getItem('teamName') ? this.storageService.getItem('teamName') : '';
    this.teamId = routeParams ? routeParams['teamId'] : '';
    this.totalTeams = routeParams ? routeParams['totalTeams'] : '';
    const isFinalApprovedParam = routeParams ? routeParams['isFinalApprovedForLeague'] : '';
    const eligibleInLeague = routeParams ? routeParams['eligibleInLeague'] : '';
    try {
      this.eligibleInLeague = eligibleInLeague ? JSON.parse(eligibleInLeague) : false;
    } catch (e) {
      this.eligibleInLeague = false;
    }
    this.isFinalApprovedForLeague = isFinalApprovedParam === true || isFinalApprovedParam === 'true';
    this.user = this.storageService.getUser();
    // Ensure user object is available for sport-type-popup
    if (!this.user) {
      this.user = {};
    }
  }

  ngOnInit() {
    this.authUser = JSON.parse(this.storageService.getItem('auth-user') || '{}');
    this.sportList = this.api.sportsTypeList;

    // Set fallback icon path from localStorage type
    const typeFromStorage = this.storageService.getItem('type');
    if (typeFromStorage) {
      this.fallbackFilterIconPath = `assets/images/${typeFromStorage}/filter_blue.svg`;
    }

    console.log('=== SPORT TYPE FILTER DEBUG (ngOnInit) ===');
    console.log('1. authUser:', this.authUser);
    console.log('2. authUser.sportType:', this.authUser?.sportType);
    console.log('3. user:', this.user);
    console.log('4. user.sportType:', this.user?.sportType);
    console.log('5. api.sportsTypeList:', this.api.sportsTypeList);
    console.log('6. sportList:', this.sportList);

    // For individual players, use sportsTypeList (includes athletic/taekwondo) but filter out "all"
    // and only show sports that the user has access to
    if (this.authUser?.sportType && Array.isArray(this.authUser.sportType) && this.authUser.sportType.length > 0) {
      this.sporttypeArr = this.api.sportsTypeList
        .filter(s => s._id !== 'all' && this.authUser.sportType.includes(s._id));
      console.log('7. sporttypeArr (from authUser):', this.sporttypeArr);
    } else if (this.user?.sportType && Array.isArray(this.user.sportType) && this.user.sportType.length > 0) {
      // Fallback to user object if authUser doesn't have sportType
      this.sporttypeArr = this.api.sportsTypeList
        .filter(s => s._id !== 'all' && this.user.sportType.includes(s._id));
      console.log('7. sporttypeArr (from user):', this.sporttypeArr);
      // Update authUser with user's sportType
      if (!this.authUser.sportType) {
        this.authUser = { ...this.authUser, sportType: this.user.sportType };
        this.storageService.setItem('auth-user', JSON.stringify(this.authUser));
      }
    } else {
      // If no sportType found, initialize with empty array
      this.sporttypeArr = [];
      console.log('7. sporttypeArr (empty - no sportType found):', this.sporttypeArr);
    }

    // Set sportType from storage, with fallback to user's first sport type
    this.sportType = this.storageService.getItem('type') || 'athletic';
    if (!this.sportType && this.authUser?.sportType && this.authUser.sportType.length > 0) {
      // If no sportType in storage, use the first available sport type
      this.sportType = this.authUser.sportType[0];
      this.storageService.setItem('type', this.sportType);
    }

    // If user has athletic or taekwondo, ensure sportType is set correctly
    if (this.authUser?.sportType) {
      if (this.authUser.sportType.includes('athletic') && !this.sportType) {
        this.sportType = 'athletic';
        this.storageService.setItem('type', this.sportType);
      } else if (this.authUser.sportType.includes('taekwondo') && !this.sportType) {
        this.sportType = 'taekwondo';
        this.storageService.setItem('type', this.sportType);
      }
    }

    // Always initialize sportTypes to current sportType from storage (not 'all')
    // This ensures the dropdown shows the correct selected sport type
    this.sportTypes = this.sportType || 'athletic';

    // When filter has all 6 sport types, hide "All" option
    // If sportTypes is somehow 'all' and we have sport types available, use current sportType
    if (!this.showAllOption() && this.sportTypes === 'all' && this.sporttypeArr.length > 0) {
      // Find the current sportType in the array, or use first available
      const currentSportInArray = this.sporttypeArr.find(s => s._id === this.sportType);
      this.sportTypes = currentSportInArray ? currentSportInArray._id : this.sporttypeArr[0]._id;
    }

    // Ensure sportTypes matches the current sportType (normalize to lowercase)
    if (this.sportType) {
      const normalizedSportType = this.sportType.toLowerCase();
      const matchingSport = this.sporttypeArr.find(s => s._id.toLowerCase() === normalizedSportType);
      if (matchingSport) {
        this.sportTypes = matchingSport._id;
      }
    }
    // Initialize currentFilterSportType - use sportType from storage or first available sport
    this.currentFilterSportType = this.sportType || (this.authUser?.sportType?.[0] || '');

    this.sportType = (this.sportType || '').toLowerCase();
    jQuery('body').attr('sport', this.sportType || 'football');

    console.log('8. sportType (from storage):', this.sportType);
    console.log('9. sportTypes (filter value):', this.sportTypes);
    console.log('10. sporttypeArr length:', this.sporttypeArr.length);
    console.log('11. sporttypeArr items:', this.sporttypeArr);
    console.log('12. currentFilterSportType:', this.currentFilterSportType);
    console.log('=== END DEBUG ===');

    // Redirect team_manager users with specific sport types to regular team/player components
    if (this.user?.role === 'team_manager') {
      const regularSportTypes = ['football', 'handball', 'basketball', 'volleyball'];
      if (regularSportTypes.includes(this.sportType?.toLowerCase())) {
        this.router.navigate(['/myTeams']);
        return;
      }
    }

    // On load/refresh: if stored sport is a regular process sport and account is athletics/taekwondo, go to regular process (myTeams)
    const regularSportTypes = ['football', 'handball', 'basketball', 'volleyball'];
    const storedSport = (this.sportType || this.storageService.getItem('type') || '').toLowerCase();
    const isAthleticsOrTaekwondoAccount = (): boolean => {
      const auth = JSON.parse(this.storageService.getItem('auth-user') || '{}');
      const user = this.storageService.getUser();
      const sportTypes = auth?.sportType || user?.playerSportType || user?.sportType;
      if (!sportTypes) return false;
      const arr = Array.isArray(sportTypes) ? sportTypes : [sportTypes];
      return arr.some((s: string) => (s && String(s).toLowerCase()) === 'athletic' || (s && String(s).toLowerCase()) === 'taekwondo');
    };
    if (storedSport && regularSportTypes.includes(storedSport) && isAthleticsOrTaekwondoAccount()) {
      this.router.navigate(['/myTeams']);
      return;
    }

    // Initialize multi-select dropdown settings to match individual home page UX
    const noDataText = this.api.currentLanguage === 'en' ? 'No data available' : 'لا توجد بيانات متاحة';
    this.educationLevelDropdownSettings = {
      singleSelection: true,
      idField: 'id',
      textField: 'name',
      enableCheckAll: false,
      itemsShowLimit: 1,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText: noDataText
    };
    this.sportNameDropdownSettings = {
      singleSelection: true,
      idField: 'id',
      textField: 'label',
      enableCheckAll: false,
      itemsShowLimit: 1,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText: noDataText
    };
    this.trackCategoryDropdownSettings = {
      singleSelection: true,
      idField: 'id',
      textField: 'label',
      enableCheckAll: false,
      itemsShowLimit: 1,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText: noDataText
    };
    this.weightDropdownSettings = {
      singleSelection: true,
      idField: 'id',
      textField: 'label',
      enableCheckAll: false,
      itemsShowLimit: 2,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText: noDataText
    };
    this.beltDropdownSettings = {
      singleSelection: true,
      idField: 'id',
      textField: 'label',
      enableCheckAll: false,
      itemsShowLimit: 2,
      allowSearchFilter: true,
      noDataAvailablePlaceholderText: noDataText
    };

    // this.isRegEnabled = this.storageService.getItem('isRegEnabled');
    this.checkIsRegEnabled();

    // If sporttypeArr is empty, try to load user profile to get sport types
    // Otherwise load limits first which will load players after limits are available
    if (this.sporttypeArr.length === 0 && this.user?.role === 'individual_player') {
      this.loadUserProfileForSportTypes();
    } else {
      this.getAllTeamPlayerLimits();
    }

    // If navigated from player-detail with Edit, open edit modal
    const state = history.state as { openEditPlayerId?: string; openEditPlayer?: any; teamId?: string; openAddPlayer?: boolean } | undefined;
    if (state?.openEditPlayerId) {
      this.playerId = state.openEditPlayerId;
      this.teamId = state.teamId || '';
      this.role = 'editPlayer';
      setTimeout(() => {
        // Use combined stepper popup for edit as well
        this.openModelSide(this.teamPlayerStepper, 'editPlayer', this.teamId, state.openEditPlayerId);
      }, 150);
    } else if (state?.openAddPlayer) {
      setTimeout(() => {
        this.openAddNewTeamPopup();
      }, 150);
    }
  }

  /** "All" option removed from Sport type filter - only specific sports (e.g. Taekwondo, Athletic) are shown. */
  showAllOption(): boolean {
    return false;
  }

  loadUserProfileForSportTypes() {
    console.log('=== loadUserProfileForSportTypes DEBUG ===');
    const obj: any = {};
    this.api.getData(this.api.apiUrl.individualProfile, obj).subscribe((res: any) => {
      console.log('Profile API response:', res);
      if (res.status === 200) {
        // Preserve authentication token and other critical auth fields when updating user data
        // This is critical for individual players (athletic/taekwondo) to ensure token is not lost
        const currentUser = this.storageService.getUser();
        const updatedUserData = {
          ...res.data,
          // Preserve accessToken and other auth-related fields from current user
          accessToken: res.data.accessToken || currentUser?.accessToken,
          refreshToken: res.data.refreshToken || currentUser?.refreshToken,
          scope: res.data.scope || currentUser?.scope
        };
        this.storageService.saveUser(updatedUserData);
        this.user = updatedUserData;
        console.log('Loaded user:', this.user);
        console.log('User sportType:', this.user?.sportType);

        // Update auth-user in storage
        const authUser = JSON.parse(this.storageService.getItem('auth-user') || '{}');
        if (res.data.sportType) {
          authUser.sportType = res.data.sportType;
          this.storageService.setItem('auth-user', JSON.stringify(authUser));
          this.authUser = authUser;
          console.log('Updated authUser:', this.authUser);
        }

        // Update sporttypeArr with new sport types
        if (this.authUser?.sportType && Array.isArray(this.authUser.sportType) && this.authUser.sportType.length > 0) {
          this.sporttypeArr = this.api.sportsTypeList
            .filter(s => s._id !== 'all' && this.authUser.sportType.includes(s._id));
          console.log('Updated sporttypeArr:', this.sporttypeArr);
          // Always use current sportType from storage, not 'all' or first sport
          const currentSportType = this.storageService.getItem('type') || this.sportType;
          if (currentSportType) {
            const matchingSport = this.sporttypeArr.find(s => s._id === currentSportType);
            if (matchingSport) {
              this.sportTypes = matchingSport._id;
            } else if (this.sporttypeArr.length > 0) {
              this.sportTypes = this.sporttypeArr[0]._id;
            }
          } else if (!this.showAllOption() && this.sportTypes === 'all' && this.sporttypeArr.length > 0) {
            this.sportTypes = this.sporttypeArr[0]._id;
          }
        }

        // Update sportType if not set
        if (!this.sportType && this.authUser?.sportType && this.authUser.sportType.length > 0) {
          this.sportType = this.authUser.sportType[0];
          this.storageService.setItem('type', this.sportType);
          // Always set sportTypes to current sportType, not 'all'
          this.sportTypes = this.sportType;
          console.log('Updated sportType to:', this.sportType);
        }

        console.log('=== END loadUserProfileForSportTypes DEBUG ===');
        // After loading user profile, load limits which will then load players
        this.getAllTeamPlayerLimits();
      } else {
        console.log('Profile API failed with status:', res.status);
        // If profile load fails, still try to load players
        this.getAllTeamPlayerLimits();
      }
    }, (error) => {
      console.error('Profile API error:', error);
      // If profile load fails, still try to load players
      this.getAllTeamPlayerLimits();
    });
  }

  /**
   * Open combined team + player registration stepper in edit mode for the selected player.
   * Prefills both steps from individual/v1/getPlayerDetail/{player._id}.
   */
  onEditPlayer(player: any): void {
    if (!player?._id) {
      return;
    }
    this.playerId = player._id;
    this.teamId = player.teamId || this.teamId || '';
    this.role = 'editPlayer';
    this.openModelSide(this.teamPlayerStepper, 'editPlayer', this.teamId, this.playerId);
  }

  checkIsRegEnabled() {
    const obj: any = {};
    this.api
      .getData(this.api.apiUrl.disableUserRole, obj)
      .subscribe((resp: any) => {
        const bothGender = (resp?.data?.roles || []).filter((res: any) => {
          let authType = JSON.parse(this.storageService.getItem("auth-user") || '{}');
          return res.role == authType.role;
        });
        this.isRegEnabled = (bothGender && bothGender.length > 0) ? bothGender[0].isRegEnabled : false;
        //  this.storageService.setItem('isRegEnabled',this.isRegEnabled);
      });
  }

  getAllTeamPlayerLimits() {
    let obj: any = {};
    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.getAllTeamPlayerLimits, obj).subscribe(
      (res: any) => {
        if (res.status === 200) {
          this.allTeamPlayerLimits = res.data.limits;
          console.log('allTeamPlayerLimits', this.allTeamPlayerLimits)
          // compute a component-level limit we can use for the Add button
          this.computeComponentPlayerLimit();
          this.getTeamPlayerList(this.selectedTab); // Now safely call this
        }
      },
      (error) => {
        console.error("Error loading team player limits", error);
        this.api.loaderOn(false);
      }
    );
  }

  getTeamPlayerList(type?: any) {
    let obj: any = {
      lang: this.api.currentLanguage || 'en',
      pageNo: this.myModel.currentPage || 1,
    };

    // Add leagueType filter if tab is selected
    if (type == 'generalLeague') {
      // For general league, set empty data immediately and return
      this.myModel.allData = [];
      this.myModel.totalItems = 0;
      this.api.loaderOn(false);
      return;
    } else if (type == 'elite') {
      // For elite league, set empty data immediately and return
      this.myModel.allData = [];
      this.myModel.totalItems = 0;
      this.api.loaderOn(false);
      return;
    }

    // Send login account's sport type in payload (as previous) - use auth user's sport type, not dropdown filter
    const loginSportType = this.sportType || this.authUser?.sportType?.[0];
    if (loginSportType) {
      obj.sportType = loginSportType;
    }

    // Attach filter payload when filters are active – hit list API with filter values
    const fm = this.filterModel || ({} as any);
    const hasFilter = !!(
      fm.educationLevelId ||
      fm.weight ||
      fm.belt ||
      fm.sportName ||
      fm.trackCategory
    );
    // Age group / education level
    if (fm.educationLevelId) {
      obj.educationLevel = fm.educationLevelId;
    }
    // Athletic filters
    if (loginSportType === 'athletic') {
      if (fm.sportName) {
        obj.sportName = fm.sportName;
      }
      if (fm.trackCategory) {
        obj.trackCategory = fm.trackCategory;
      }
    }
    // Taekwondo filters – send weight and belt when present
    if (loginSportType === 'taekwondo') {
      // Taekwondo: send selected weight category and belt using backend parameter names
      if (fm.weight) {
        // Backend expects "weightCategroy" (same as coordinator players component)
        obj.weightCategroy = fm.weight;
      }
      if (fm.belt) {
        obj.belt = fm.belt;
      }
    }

    this.api.loaderOn(true);
    this.api.getData(this.api.apiUrl.individualGetPlayers, obj).subscribe((res: any) => {
      if (res.status === 200) {
        // Handle response structure: {status: 200, data: [{data: [...], totalCount: [{count: 6}]}]}
        let playersData = [];
        let totalItems = 0;

        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          // Extract players from res.data[0].data
          playersData = res.data[0]?.data || [];

          // Extract total count from res.data[0].totalCount[0].count
          if (res.data[0]?.totalCount && Array.isArray(res.data[0].totalCount) && res.data[0].totalCount.length > 0) {
            totalItems = res.data[0].totalCount[0].count || 0;
          }
        } else if (res.data?.data) {
          // Fallback: handle if data structure is different
          playersData = Array.isArray(res.data.data) ? res.data.data : [];
          totalItems = res.data.total || res.data.totalCount?.[0]?.count || 0;
        }

        // Assign permissions per player using loaded limits
        playersData.forEach((player: any) => {
          // Prefer explicit playerSportType (array) when available (e.g., taekwondo/athletic),
          // fallback to currentSportType or component sportType.
          const sportForPlayer = (player.playerSportType && player.playerSportType.length)
            ? player.playerSportType[0]
            : (player.currentSportType || this.sportType);
          let canEdit = false;
          let canDelete = false;
          if (sportForPlayer === 'athletic') {
            // Athletic: sportName can be single e.g. ["long jump"] or multiple e.g. ["running", "long jump", "shot put"].
            // Allow edit/delete only if ALL matching limits have isPlayerCanEdit / isPlayerCanDelete true.
            const result = this.getAthleticEditDeletePermissions(player.educationLevel, player.gender, player.sportName);
            canEdit = result.canEdit;
            canDelete = result.canDelete;
          } else {
            const limit = this.checkEnabledPermissions(player.educationLevel, sportForPlayer, player.gender);
            canEdit = !!(limit && limit.isPlayerCanEdit);
            canDelete = !!(limit && limit.isPlayerCanDelete);
          }
          player.isPlayerCanEdit = canEdit;
          player.isPlayerCanDelete = canDelete;
        });

        this.myModel.allData = playersData;
        console.log('modeldata>>>', this.myModel.allData);
        console.log('totalItems>>>', totalItems);
        this.myModel.totalItems = totalItems;

        /**
         * Build dropdown options ONLY from the unfiltered list.
         * When filters are applied (hasFilter === true), keep the previous
         * options so Age group / Weight / Belt dropdowns stay visible even
         * if the filtered result set is empty.
         */
        if (!hasFilter || !this.basePlayers.length) {
          this.basePlayers = Array.isArray(playersData) ? [...playersData] : [];
          this.buildFilterOptions(this.basePlayers);
        }
        this.api.loaderOn(false);
      } else {
        this.api.loaderOn(false);
      }
    }, (error) => {
      console.error('Error loading players:', error);
      this.api.loaderOn(false);
      this.api.toastr.error(
        this.api.currentLanguage === 'en'
          ? error?.error?.message?.en || 'Failed to load players'
          : error?.error?.message?.ar || 'فشل تحميل اللاعبين'
      );
    });
  }

  /**
   * Get display text for player's own mobile number.
   * If only the country code (e.g. "+966") is present without a local number,
   * show "--" instead of the bare country code.
   */
  getPlayerPhoneDisplay(player: any): string {
    if (!player) {
      return '--';
    }
    const obj = player.playerPhoneObj;
    if (obj && typeof obj.e164Number === 'string') {
      const num = obj.e164Number.trim();
      // Treat "+966" or any value without remaining digits as "no number"
      const digitsOnly = num.replace(/[^\d]/g, '');
      if (!digitsOnly || digitsOnly.length <= 3) {
        return '--';
      }
      return num;
    }
    if (player.phone && String(player.phone).trim() !== '') {
      return player.phone;
    }
    return '--';
  }

  /**
   * Get display text for parent's mobile number.
   * If only the country code (e.g. "+966") is present without a local number,
   * show "--" instead of the bare country code.
   */
  getParentPhoneDisplay(player: any): string {
    if (!player) {
      return '--';
    }
    const obj = player.parentPhoneObj;
    if (obj && typeof obj.e164Number === 'string') {
      const num = obj.e164Number.trim();
      const digitsOnly = num.replace(/[^\d]/g, '');
      if (!digitsOnly || digitsOnly.length <= 3) {
        return '--';
      }
      return num;
    }
    if (player.parentPhone && String(player.parentPhone).trim() !== '') {
      return player.parentPhone;
    }
    return '--';
  }

  checkEnabledPermissions(eduLevelId: any, sportType: any, gender: any) {
    if (!this.allTeamPlayerLimits) return null;
    const found = this.allTeamPlayerLimits.find(
      (limit) =>
        limit?.educationLevel?._id === eduLevelId &&
        limit?.sportType === sportType &&
        limit?.gender === gender
    );
    return found || null;
  }

  /**
   * Get all sport name values for athletic: player.sportName e.g. ["long jump"] or ["running", "long jump", "shot put"].
   * Returns string[] for use with limits API where limit.sportType is "running" | "long jump" | "shot put".
   */
  getSportNameValues(sportName: any): string[] {
    if (!sportName || !Array.isArray(sportName) || sportName.length === 0) return [];
    return sportName.map((item: any) => {
      if (typeof item === 'string') return item;
      if (item && (item.id != null || item._id != null)) return item.id ?? item._id;
      return item != null ? String(item) : null;
    }).filter((s: string | null): s is string => s != null && s !== '');
  }

  /**
   * For athletic with single or multiple sportNames: canEdit/canDelete are true only if
   * ALL matching limits (one per sportName) have isPlayerCanEdit / isPlayerCanDelete true.
   */
  getAthleticEditDeletePermissions(eduLevelId: any, gender: any, sportName: any): { canEdit: boolean; canDelete: boolean } {
    const names = this.getSportNameValues(sportName);
    if (names.length === 0) return { canEdit: false, canDelete: false };
    let canEdit = true;
    let canDelete = true;
    for (const name of names) {
      const limit = this.checkEnabledPermissions(eduLevelId, name, gender);
      if (!limit) {
        canEdit = false;
        canDelete = false;
        break;
      }
      if (!limit.isPlayerCanEdit) canEdit = false;
      if (!limit.isPlayerCanDelete) canDelete = false;
    }
    return { canEdit, canDelete };
  }

  /** Compute a component-level playerLimit for the logged-in user to control Add button */
  computeComponentPlayerLimit() {
    if (!this.allTeamPlayerLimits || !Array.isArray(this.allTeamPlayerLimits)) {
      this.componentPlayerLimit = null;
      return;
    }
    const userEdu = this.user?.educationLevel || this.user?.educationLevelDetail?._id;
    const userGender = this.user?.gender || 'boy';
    const sport = this.sportType || (this.authUser?.sportType && this.authUser.sportType[0]);
    let found = null;
    if (userEdu && sport && userGender) {
      found = this.allTeamPlayerLimits.find((l: any) => l?.educationLevel?._id === userEdu && l?.sportType === sport && l?.gender === userGender);
    }
    if (!found && sport && userGender) {
      found = this.allTeamPlayerLimits.find((l: any) => l?.sportType === sport && l?.gender === userGender);
    }
    this.componentPlayerLimit = found || null;
  }

  getYrsOldValue(dob: any) {
    return getYrsOld(dob);
  }

  pageChanged(event: any): void {
    this.myModel.currentPage = event.page;
    this.getTeamPlayerList(this.selectedTab);
  }

  selectTab(type: any) {
    this.selectedTab = type;
    this.myModel.currentPage = 1; // Reset to first page
    this.selectedTab != 'all' && this.Sporttype == '' ? this.Sporttype = this.sportType : 'all';
    if (this.selectedTab == 'all') {
      this.Sporttype = '';
    }
    // Always preserve the current sportType selection in the filter dropdown
    // The sport type filter should always show the current sport type from storage
    // Don't reset to 'all' when switching tabs
    if (!this.sportTypes || this.sportTypes === 'all') {
      this.sportTypes = this.sportType || (this.sporttypeArr.length > 0 ? this.sporttypeArr[0]._id : 'all');
    }
    this.getTeamPlayerList(type);
  }

  onDropdownOpen(isOpen: boolean) {
    console.log('=== DROPDOWN OPEN/CLOSE DEBUG ===');
    console.log('Dropdown opened:', isOpen);
    console.log('Current sportTypes:', this.sportTypes);
    console.log('Current sporttypeArr:', this.sporttypeArr);
    console.log('sporttypeArr length:', this.sporttypeArr?.length || 0);
    console.log('sporttypeArr items:', JSON.stringify(this.sporttypeArr));
    console.log('sportList:', this.sportList);
    console.log('authUser.sportType:', this.authUser?.sportType);
    console.log('user.sportType:', this.user?.sportType);
    if (isOpen) {
      console.log('Dropdown is OPEN - options should be visible');
      console.log('Available options:', this.sporttypeArr.map(s => ({ id: s._id, en: s.en, ar: s.ar })));
    } else {
      console.log('Dropdown is CLOSED');
    }
    console.log('=== END DROPDOWN DEBUG ===');
  }

  /**
   * Handle sport type filter change.
   * When user selects a regular process sport (football, handball, volleyball, basketball) and account
   * is athletics/taekwondo, redirect to regular process (internal myTeams) — same as home page.
   */
  onChangeSportTYpe(event: any) {
    const regularSportTypes = ['football', 'handball', 'basketball', 'volleyball'];
    const selectedSport = (event && typeof event === 'string') ? event.toLowerCase() : '';

    const isAthleticsOrTaekwondoAccount = (): boolean => {
      const auth = JSON.parse(this.storageService.getItem('auth-user') || '{}');
      const user = this.storageService.getUser();
      const sportTypes = auth?.sportType || user?.playerSportType || user?.sportType;
      if (!sportTypes) return false;
      const arr = Array.isArray(sportTypes) ? sportTypes : [sportTypes];
      return arr.some((s: string) => (s && String(s).toLowerCase()) === 'athletic' || (s && String(s).toLowerCase()) === 'taekwondo');
    };

    if (selectedSport && selectedSport !== 'all' && regularSportTypes.includes(selectedSport) && isAthleticsOrTaekwondoAccount()) {
      this.storageService.setItem('type', selectedSport);
      this.sportType = selectedSport;
      this.currentFilterSportType = selectedSport;
      this.Sporttype = event;
      this.fallbackFilterIconPath = `assets/images/${selectedSport}/filter_blue.svg`;
      this.router.navigate(['/myTeams']);
      return;
    }

    this.Sporttype = event;
    if (event && event !== 'all') {
      const sportNormalized = (typeof event === 'string') ? event.toLowerCase() : event;
      this.sportType = sportNormalized;
      this.currentFilterSportType = sportNormalized;
      this.storageService.setItem('type', sportNormalized);
      this.fallbackFilterIconPath = `assets/images/${sportNormalized}/filter_blue.svg`;
      jQuery('body').attr('sport', sportNormalized);
    } else {
      this.currentFilterSportType = this.sportType || (this.authUser?.sportType?.[0] || '');
    }
    this.myModel.currentPage = 1;
    this.getTeamPlayerList(this.selectedTab);
  }

  getResponse(res: any) {
    if (res.case === 'teamPlayerAdded') {
      this.getTeamPlayerList(this.selectedTab);
    }
  }

  /** Open player detail in separate component (table like football My Team) */
  openPlayerDetail(player: any): void {
    this.router.navigate(['/individual-player/players/player', player._id], { state: { player } });
  }

  /**
   * Opens the combined team + player registration popup (single mat-stepper) for Individual Player.
   */
  openAddNewTeamPopup() {
    this.registrationSelections = null;
    // Use role 'addNewPlayer' so CSS adds playerReg layout for the popup content
    this.openModelSide(this.teamPlayerStepper, 'addNewPlayer', null, null);
  }

  /**
   * Called when individual player team registration creates a team; opens add-player popup for the new team.
   */
  onTeamCreated(teamId: string) {
    this.refreshPlayerListing(null);
    this.openModelSide(this.teams, 'addNewPlayer', teamId, null);
  }

  openModelSide(template?: any, role?: any, id?: any, playerId?: any) {
    this.teamAndPlayerTemplet = template;
    this.teamId = '';
    this.playerId = '';
    this.role = role ? role : 'add';

    if (id && role === 'editTeam') {
      this.role = 'edit';
      this.teamId = id;
    }

    if (playerId && role === 'editPlayer') {
      this.role = 'editPlayer';
      this.playerId = playerId;
      this.teamId = id;
    }

    if (role === 'addNewPlayer') {
      this.teamId = id;
      this.playerId = null;
    }

    this.api.showModal(template, '', true);
    jQuery('.fade').addClass('custom-team-class create_new_team').addClass('open-contractZoom');
    if (this.role === 'editPlayer' || this.role === 'addNewPlayer') {
      jQuery('.modalblock').addClass('playerReg');
    }
  }

  refreshPlayerListing(event: any) {
    // Refresh the player list after add/edit
    this.getTeamPlayerList(this.selectedTab);
  }

  confirmToDelete(data: any, type: any, template: any) {
    console.log('data is >>>', data);
    this.dataForDelete = data;
    this.playersportType = data?.playerSportType && data.playerSportType.length > 0 ? data.playerSportType[0] : this.sportType;
    this.itemToDelete = type;
    this.api.showModal(template, 'dialog-centered');
    jQuery('.fade').addClass('open-contractZoom');
  }

  confirmYes() {
    if (this.itemToDelete === 'player') {
      this.deletePlayer(this.dataForDelete, this.playersportType);
    }
  }

  deletePlayer(player, sportType) {
    this.api.loaderOn(true);
    this.api.deleteData(this.api.apiUrl.individualDeleteTeamPlayer + `?id=${player._id}&sportType=${sportType}`).subscribe((res: any) => {
      if (res.status === 200) {
        // Always show consistent player-delete success message (ignore backend text like "Slot deleted successfully")
        const successMsgEn = 'The player has been successfully deleted';
        const successMsgAr = 'تم حذف اللاعب بنجاح';
        this.api.toastr.success(this.api.currentLanguage === 'en' ? successMsgEn : successMsgAr);
        this.getTeamPlayerList(this.selectedTab);
        this.api.hideModal();
      } else {
        this.api.loaderOn(false);
      }
    }, (error) => {
      console.error('Error deleting player:', error);
      this.api.loaderOn(false);
      this.api.toastr.error(this.api.currentLanguage === 'en'
        ? error?.error?.message?.en || 'Failed to delete player'
        : error?.error?.message?.ar || 'فشل حذف اللاعب');
    });
  }

  getExperienceDescriptionTitle(): string {
    return this.api.currentLanguage === 'en' ? 'Player Experience Description' : 'وصف خبرة اللاعب';
  }

  getReplaceReason(): string {
    return this.api.currentLanguage === 'en' ? 'Replace reason' : 'استبدال السبب';
  }

  getPlayerId(player: any): string {
    // Return whichever ID has data, checking in order: saudiId, iqamaId, muqeemId
    if (player?.saudiId && player.saudiId.trim() !== '') {
      return player.saudiId;
    }
    if (player?.iqamaId && player.iqamaId.trim() !== '') {
      return player.iqamaId;
    }
    if (player?.muqeemId && player.muqeemId.trim() !== '') {
      return player.muqeemId;
    }
    if (player?.governmentId && player.governmentId.trim() !== '') {
      return player.governmentId;
    }
    return '--';
  }

  openModal(data?: any, label?: any, template?: any) {
    this.text = data;
    this.label = label;
    this.api.showModal(template, 'dialog-centered');
  }

  getPlayerDisplayName(player: any): string {
    if (!player) return '-';
    if (this.api.currentLanguage === 'ar' && player.arabicFullName) {
      return player.arabicFullName;
    }
    return player.fullName || '-';
  }

  getSportTypeName(sportType: any): string {
    // Handle both string and object formats
    let sportTypeId: string;
    if (typeof sportType === 'string') {
      sportTypeId = sportType;
    } else if (sportType && sportType._id) {
      sportTypeId = sportType._id;
    } else if (sportType && sportType.id) {
      sportTypeId = sportType.id;
    } else {
      return String(sportType);
    }

    const sportTypeMap: any = {
      'athletic': this.api.currentLanguage === 'en' ? 'Athletic' : 'ألعاب القوى',
      'taekwondo': this.api.currentLanguage === 'en' ? 'Taekwondo' : 'التايكوندو'
    };

    // If it's an object with en/ar properties, use those
    if (typeof sportType === 'object' && sportType.en && sportType.ar) {
      return this.api.currentLanguage === 'en' ? sportType.en : sportType.ar;
    }

    return sportTypeMap[sportTypeId] || sportTypeId;
  }

  getSportNameText(sportName: any): string {
    // Handle both string and object formats
    let sportNameId: string;
    if (typeof sportName === 'string') {
      sportNameId = sportName;
    } else if (sportName && sportName.id) {
      sportNameId = sportName.id;
    } else if (sportName && sportName._id) {
      sportNameId = sportName._id;
    } else {
      return String(sportName);
    }

    const sportNameMap: any = {
      'running': this.api.currentLanguage === 'en' ? 'Running' : 'الجري',
      'long jump': this.api.currentLanguage === 'en' ? 'Long jump' : 'الوثب الطويل',
      'shot put': this.api.currentLanguage === 'en' ? 'Shot put' : 'دفع الجلة',
      'taekwondo': this.api.currentLanguage === 'en' ? 'Taekwondo' : 'التايكوندو'
    };

    // If it's an object with en/ar properties, use those
    if (typeof sportName === 'object' && sportName.en && sportName.ar) {
      return this.api.currentLanguage === 'en' ? sportName.en : sportName.ar;
    }

    return sportNameMap[sportNameId] || sportNameId;
  }

  getBeltText(beltId: string): string {
    const beltList: any[] = [
      { id: 'white', en: 'White Belt', ar: 'الحزام الأبيض' },
      { id: 'yellow', en: 'Yellow Belt', ar: 'الحزام الأصفر' },
      { id: 'green', en: 'Green Belt', ar: 'الحزام الأخضر' },
      { id: 'blue', en: 'Blue Belt', ar: 'الحزام الأزرق' },
      { id: 'red', en: 'Red Belt', ar: 'الحزام الأحمر' },
      { id: 'black', en: 'Black Belt', ar: 'الحزام الأسود' }
    ];
    const belt = beltList.find(b => b.id === beltId);
    return belt ? (this.api.currentLanguage === 'en' ? belt.en : belt.ar) : beltId;
  }

  getNationalityTypeText(nationalityType: string): string {
    if (!nationalityType || nationalityType === '--') {
      return '--';
    }

    // Map nationality types to their display names
    const nationalityTypeMap: any = {
      'saudi': this.api.currentLanguage === 'en' ? 'Saudi' : 'سعودي',
      'mother_is_saudi': this.api.currentLanguage === 'en' ? 'Mother is saudi' : 'ابن مواطنة',
      'muqeem_born_in_saudi': this.api.currentLanguage === 'en' ? 'Muqeem born in Saudi' : 'مقيم مواليد السعودية',
      'muqeem': this.api.currentLanguage === 'en' ? 'Muqeem' : 'مقيم',
      'other': this.api.currentLanguage === 'en' ? 'Other' : 'أخرى'
    };

    // Return mapped value if exists, otherwise format by replacing underscores with spaces
    if (nationalityTypeMap[nationalityType]) {
      return nationalityTypeMap[nationalityType];
    }

    // Fallback: replace underscores with spaces and capitalize
    return nationalityType.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
  }

  getFilterIconPath(): string {
    const currentSportType = (this.sportType || this.currentFilterSportType || 'athletic').toLowerCase();
    const validSportTypes = ['football', 'handball', 'basketball', 'volleyball', 'athletic', 'taekwondo'];
    if (validSportTypes.includes(currentSportType)) {
      return `assets/images/${currentSportType}/filter_blue.svg`;
    }
    return 'assets/images/athletic/filter_blue.svg';
  }

  /** Toggle filter box open/close (like individual home page). */
  filterBtnClicked(): void {
    this.isFilterOpen = !this.isFilterOpen;
  }

  // ===== Multi-select change handlers (keep filterModel in sync) =====

  onEducationLevelDropdownChange(): void {
    if (this.selectedEducationLevels && this.selectedEducationLevels.length > 0) {
      const first = this.selectedEducationLevels[0];
      this.filterModel.educationLevelId = first && (first.id || first._id || first);
    } else {
      this.filterModel.educationLevelId = '';
    }
  }

  onSportNameDropdownChange(): void {
    if (this.selectedSportName && this.selectedSportName.length > 0) {
      const first = this.selectedSportName[0];
      const id = (first?.id ?? first?._id ?? first ?? '').toString().toLowerCase();
      this.runningSportEnable = id === 'running';
      this.filterModel.sportName = first && (first.id || first._id || first);
      if (!this.runningSportEnable) {
        this.filterModel.trackCategory = '';
        this.selectedTrackCategory = [];
      }
    } else {
      this.filterModel.sportName = '';
      this.runningSportEnable = false;
      this.filterModel.trackCategory = '';
      this.selectedTrackCategory = [];
    }
  }

  onTrackCategoryDropdownChange(): void {
    if (this.selectedTrackCategory && this.selectedTrackCategory.length > 0) {
      const first = this.selectedTrackCategory[0];
      this.filterModel.trackCategory = first && (first.id || first._id || first);
    } else {
      this.filterModel.trackCategory = '';
    }
  }

  onWeightDropdownChange(): void {
    if (this.selectedWeight && this.selectedWeight.length > 0) {
      const first = this.selectedWeight[0];
      this.filterModel.weight = first && (first.id || first._id || first);
    } else {
      this.filterModel.weight = '';
    }
  }

  onBeltDropdownChange(): void {
    if (this.selectedBelt && this.selectedBelt.length > 0) {
      const first = this.selectedBelt[0];
      this.filterModel.belt = first && (first.id || first._id || first);
    } else {
      this.filterModel.belt = '';
    }
  }

  /** Reset filters and restore original player list. */
  resetFilters(): void {
    this.filterModel = {
      educationLevelId: '',
      weight: '',
      belt: '',
      sportName: '',
      trackCategory: ''
    };
    // Clear multi-select UI selections so chips disappear
    this.selectedEducationLevels = [];
    this.selectedSportName = [];
    this.selectedTrackCategory = [];
    this.selectedWeight = [];
    this.selectedBelt = [];

    this.isFilterActive = false;
    // On reset, reload full player list from API (without filters)
    this.myModel.currentPage = 1;
    this.getTeamPlayerList(this.selectedTab);
  }

  /** Build dropdown options (Age group, Weight, Belt) from current players list. */
  private buildFilterOptions(players: any[]): void {
    const eduMap = new Map<string, string>();
    const weightMap = new Map<string, string>(); // id -> label
    const beltsMap = new Map<string, string>(); // beltId -> localized label
    const sportNameMap = new Map<string, string>();
    const trackCategoryMap = new Map<string, string>();

    players.forEach((player: any) => {
      const eduDetail = player?.educationLevelDetail;
      const eduId = eduDetail?._id || player?.educationLevel;
      if (eduId) {
        const name =
          this.api.currentLanguage === 'ar'
            ? (eduDetail?.admin_ar || eduDetail?.admin_en || '')
            : (eduDetail?.admin_en || eduDetail?.admin_ar || '');
        if (name && !eduMap.has(eduId)) {
          eduMap.set(eduId, name);
        }
      }

      if (player?.weight) {
        const w = this.formatWeight(player.weight);
        if (w && !weightMap.has(w)) {
          // Use same short text for id and label (e.g. "U 29KG")
          weightMap.set(w, w);
        }
      }

      if (player?.belt) {
        const beltId = String(player.belt).trim();
        const beltText = this.getBeltText(beltId);
        if (beltId && beltText && !beltsMap.has(beltId)) {
          beltsMap.set(beltId, beltText);
        }
      }

      // Athletic-specific: collect sport names and track categories
      if (this.playerHasAthletic(player)) {
        // Sport names (running, long jump, shot put)
        if (player?.sportName && Array.isArray(player.sportName)) {
          player.sportName.forEach((sn: any) => {
            const id = (typeof sn === 'string'
              ? sn
              : (sn?.id || sn?._id || String(sn))).toLowerCase().trim();
            const label = this.getSportNameText(sn);
            if (id && label && !sportNameMap.has(id)) {
              sportNameMap.set(id, label);
            }
          });
        }

        // Track categories (60, 120, 600, etc.)
        if (player?.trackCategory && Array.isArray(player.trackCategory)) {
          const isArabic = this.api.currentLanguage === 'ar';
          player.trackCategory.forEach((tc: any) => {
            const id = String(tc).toLowerCase().trim();
            if (!id) {
              return;
            }
            const label = isArabic ? `M ${tc}` : `${tc} M`;
            if (!trackCategoryMap.has(id)) {
              trackCategoryMap.set(id, label);
            }
          });
        }
      }
    });

    this.availableEducationLevels = Array.from(eduMap.entries()).map(([id, name]) => ({ id, name }));
    this.availableWeights = Array.from(weightMap.entries()).map(([id, label]) => ({ id, label }));
    this.availableBelts = Array.from(beltsMap.entries()).map(([id, label]) => ({ id, label }));
    this.availableSportNames = Array.from(sportNameMap.entries()).map(([id, label]) => ({ id, label }));
    this.availableTrackCategories = Array.from(trackCategoryMap.entries()).map(([id, label]) => ({ id, label }));
  }

  /** Apply current filters on the already-loaded players list (client-side only). */
  applyFilters(): void {
    this.isFilterActive = !!(
      this.filterModel.educationLevelId ||
      this.filterModel.weight ||
      this.filterModel.belt ||
      this.filterModel.sportName ||
      this.filterModel.trackCategory
    );
    // When applying, reset to first page and hit list API with filter values.
    this.myModel.currentPage = 1;
    this.getTeamPlayerList(this.selectedTab);
  }

  private applyCurrentFilters(): void {
    if (!this.basePlayers || this.basePlayers.length === 0) {
      this.basePlayers = Array.isArray(this.myModel?.allData) ? [...this.myModel.allData] : [];
    }
    let data = [...this.basePlayers];

    const { educationLevelId, weight, belt, sportName, trackCategory } = this.filterModel;

    if (educationLevelId) {
      data = data.filter((player: any) => {
        const eduDetail = player?.educationLevelDetail;
        const playerEduId = eduDetail?._id || player?.educationLevel;
        return playerEduId === educationLevelId;
      });
    }

    if (weight) {
      data = data.filter((player: any) => {
        const w = player?.weight ? this.formatWeight(player.weight) : '';
        return w === weight;
      });
    }

    if (belt) {
      data = data.filter((player: any) => {
        const playerBeltId = player?.belt ? String(player.belt).trim() : '';
        return playerBeltId === belt;
      });
    }

    // Athletic: filter by sport name (running / long jump / shot put)
    if (sportName) {
      const targetId = String(sportName).toLowerCase().trim();
      data = data.filter((player: any) => {
        const names = this.getSportNameValues(player?.sportName);
        if (!names || names.length === 0) {
          return false;
        }
        const normalized = names.map((n: string) => String(n).toLowerCase().trim());
        return normalized.includes(targetId);
      });
    }

    // Athletic: filter by track category (60, 120, 600, etc.)
    if (trackCategory) {
      const targetTrack = String(trackCategory).toLowerCase().trim();
      data = data.filter((player: any) => {
        const arr = Array.isArray(player?.trackCategory) ? player.trackCategory : [];
        if (!arr.length) {
          return false;
        }
        return arr.some((id: any) => String(id).toLowerCase().trim() === targetTrack);
      });
    }

    this.myModel.allData = data;
    this.myModel.totalItems = data.length;
    this.myModel.currentPage = 1;
  }

  ngOnDestroy() {
    this.storageService.removeItem('teamName');
  }

  // Helper method to check if player has Athletic selected
  playerHasAthletic(player: any): boolean {
    if (!player?.playerSportType || !Array.isArray(player.playerSportType)) {
      return false;
    }
    return player.playerSportType.some((type: any) => {
      const typeId = typeof type === 'string' ? type.toLowerCase() : (type?._id?.toLowerCase() || type?.id?.toLowerCase() || String(type).toLowerCase());
      return typeId === 'athletic';
    });
  }

  // Helper method to check if player has Taekwondo selected
  playerHasTaekwondo(player: any): boolean {
    if (!player?.playerSportType || !Array.isArray(player.playerSportType)) {
      return false;
    }
    return player.playerSportType.some((type: any) => {
      const typeId = typeof type === 'string' ? type.toLowerCase() : (type?._id?.toLowerCase() || type?.id?.toLowerCase() || String(type).toLowerCase());
      return typeId === 'taekwondo';
    });
  }

  // Helper method to check if Sport Name column should be shown for this player
  shouldShowSportName(player: any): boolean {
    // Show if player has Athletic (either alone or with Taekwondo)
    return this.playerHasAthletic(player);
  }

  // Helper method to check if Track Category column should be shown for this player
  shouldShowTrackCategory(player: any): boolean {
    // Show if player has Athletic (either alone or with Taekwondo)
    return this.playerHasAthletic(player);
  }

  // Helper method to check if Weight column should be shown for this player
  shouldShowWeight(player: any): boolean {
    // Show if player has Taekwondo (either alone or with Athletic)
    return this.playerHasTaekwondo(player);
  }

  // Display weight with "KG" suffix when appropriate
  formatWeight(weight: any): string {
    if (weight === null || weight === undefined) {
      return '';
    }
    const str = String(weight).trim();
    if (!str) {
      return '';
    }
    const upper = str.toUpperCase();
    // If already contains KG (e.g., "U 47KG", "Above 63KG"), return as is
    if (upper.includes('KG')) {
      return str;
    }
    // If pure number, append " KG"
    if (/^\d+(\.\d+)?$/.test(str)) {
      return `${str} KG`;
    }
    // Fallback: return original text
    return str;
  }

  // Helper method to check if Belt column should be shown for this player
  shouldShowBelt(player: any): boolean {
    // Show if player has Taekwondo (either alone or with Athletic)
    return this.playerHasTaekwondo(player);
  }

  /**
   * Open sport type dropdown for filtering
   */
  openSportTypeDropdown() {
    if (this.sportTypeSelect) {
      this.sportTypeSelect.open();
    }
  }

  /** True if any player in the current list has Taekwondo (show Weight & Belt columns). */
  showWeightBeltColumns(): boolean {
    const data = this.myModel?.allData;
    if (!data || !Array.isArray(data)) return false;
    return data.some((p: any) => this.playerHasTaekwondo(p));
  }

  /** True if any player in the current list has Athletic (show Athletics Category & Track Category columns). */
  showAthleticsColumns(): boolean {
    const data = this.myModel?.allData;
    if (!data || !Array.isArray(data)) return false;
    return data.some((p: any) => this.playerHasAthletic(p));
  }
}


