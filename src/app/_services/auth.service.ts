import { Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { apiUrl } from './apiUrls';
import * as constant from './constants';
import { ToastrService } from 'ngx-toastr';
import { StorageService } from '../_services/storage.service';
import { TranslateService } from '@ngx-translate/core';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import { BehaviorSubject } from 'rxjs';
import { Location } from '@angular/common';
declare var jQuery: any;
const AUTH_API = environment.apiBaseUrl;
const httpOptions = {
  headers: new HttpHeaders({ 'accept': 'application/json', 'Content-Type': 'application/json' })
};
const httpFileOptions = {
  headers: new HttpHeaders({ "Accept": "application/json" })
};
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  apiUrl = apiUrl;
  constants = constant;
  leagueLogo = '/assets/images/league_logoname.png';
  userPlaceholder = '/assets/images/ic_user.png';
  academyLogo = '/assets/images/football_logo.png';
  malePlaceholder = '/assets/images/placeholder-male.svg';
  femalePlaceholder = '/assets/images/placeholder-female.svg';
  leagueBG = '/assets/images/tryout-holder.png';
  tryoutBG = '/assets/images/tryout-holder.png';
  teamBG = '/assets/images/parti_bg.png';
  contractPDF = '/assets/json-files/contract/Keeper_Contract.pdf';
  contractImg = '/assets/json-files/contracts/Keeper_Contract.png';
  /*contract image according to role*/
  team_manager_img = '/assets/json-files/contracts/Teach_Manger_(Coach)_Contract.png';
  referee_img = '/assets/json-files/contracts/Referee_Contract.png';
  play_ground_co_img = '/assets/json-files/contracts/Playground_coordinator_Contract.png';
  technical_co_img = '/assets/json-files/contracts/Technical_coordinator_Contract.png';
  worker_img = '/assets/json-files/contracts/Worker_Contract.png';
  keeper_img = '/assets/json-files/contracts/Keeper_Contract.png';
  sela_co_img = '/assets/json-files/contracts/Sela_coordinator_Contract.png';
  /*contract pdf according to role*/
  team_manager_pdf = '/assets/json-files/contracts/Teach_Manger_(Coach)_Contract.pdf'
  referee_pdf = '/assets/json-files/contracts/Referee_Contract.pdf'
  play_ground_co_pdf = '/assets/json-files/contracts/Playground_coordinator_Contract.pdf';
  technical_co_pdf = '/assets/json-files/contracts/Technical_coordinator_Contract.pdf';
  worker_pdf = '/assets/json-files/contracts/Worker_Contract.pdf'
  keeper_pdf = '/assets/json-files/contracts/Keeper_Contract.pdf';
  sela_co_pdf = '/assets/json-files/contracts/Sela_coordinator_Contract.pdf';
  currentLanguage: any = 'ar';
  cityError: any = 'You can not select city until you select a country';
  timerData: any = [];
  status: string = '';
  constructor(private http: HttpClient,
    private router: Router,
    public toastr: ToastrService,
    private storageService: StorageService,
    public translate: TranslateService,
    public modalService: BsModalService,
    private location: Location,
    public modalRef: BsModalRef,
  ) { }

  private loaderSubject = new BehaviorSubject<any>(null);
  public loaderStatus = this.loaderSubject.asObservable();

  loaderOn(loaderStatus) {
    this.loaderSubject.next(loaderStatus);
  }

  getContract(role: any) {
    let obj = { 'img': '', 'pdf': '' };
    if (role == 'team_manager') {
      obj = {
        'img': 'assets/json-files/contracts/Teach_Manger_(Coach)_Contract.png',
        'pdf': 'assets/json-files/contracts/Teach_Manger_(Coach)_Contract.pdf'
      };
    }
    if (role == 'referee') {
      obj = {
        'img': 'assets/json-files/contracts/Referee_Contract.png',
        'pdf': 'assets/json-files/contracts/Referee_Contract.pdf'
      };
    }
    if (role == 'play_ground_co') {
      obj = {
        'img': 'assets/json-files/contracts/Playground_coordinator_Contract.png',
        'pdf': 'assets/json-files/contracts/Playground_coordinator_Contract.pdf'
      };
    }
    if (role == 'technical_co') {
      obj = {
        'img': 'assets/json-files/contracts/Technical_coordinator_Contract.png',
        'pdf': 'assets/json-files/contracts/Technical_coordinator_Contract.pdf'
      };
    }
    if (role == 'worker') {
      obj = {
        'img': 'assets/json-files/contracts/Worker_Contract.png',
        'pdf': 'assets/json-files/contracts/Worker_Contract.pdf'
      };
    }
    if (role == 'keeper') {
      obj = {
        'img': 'assets/json-files/contracts/Keeper_Contract.png',
        'pdf': 'assets/json-files/contracts/Keeper_Contract.pdf'
      };
    }
    if (role == 'sela_co') {
      obj = {
        'img': 'assets/json-files/contracts/Sela_coordinator_Contract.png',
        'pdf': 'assets/json-files/contracts/Sela_coordinator_Contract.pdf'
      };
    }
    if (role == 'sela_media_co') {
      obj = {
        'img': 'assets/json-files/contracts/Media_Coordinator_Contract.png',
        'pdf': 'assets/json-files/contracts/Media_Coordinator_Contract.pdf'
      };
    }
    if (role == 'sela_reg_tech_co') {
      obj = {
        'img': 'assets/json-files/contracts/Sela_regional_technical_coordinator_Contract.png',
        'pdf': 'assets/json-files/contracts/Sela_regional_technical_coordinator_Contract.pdf'
      };
    }
    if (role == 'sela_reg_co') {
      obj = {
        'img': 'assets/json-files/contracts/Sela_regional_coordinator_Contract.png',
        'pdf': 'assets/json-files/contracts/Sela_regional_coordinator_Contract.pdf'
      };
    }
    return obj;
  }

  goBack(): void {
    this.location.back();
  }

  openLocation(lat: any, long: any) {
    let url = "http://maps.google.com/?q=" + lat + ',' + long;
    window.open(url, "_blank");
  }

  /*login(email: string, password: string): Observable<any> {
    return this.http.post(
      AUTH_API + apiUrl.login,
      {
        email,
        password,
      },
      httpOptions
    );
  }*/

  getToken() {
    //setTimeout(()=>{ alert('in')
    let user = this.storageService.getUser();
    //console.log('accessToken', user.accessToken);
    // Ensure we return a valid token, not undefined or null
    const token = user?.accessToken || user?.token || null;
    
    // Log warning if token is missing (especially important for individual players)
    if (!token && user && Object.keys(user).length > 0) {
      console.warn('AuthService.getToken: Token not found in user object', {
        userKeys: Object.keys(user),
        hasAccessToken: !!user.accessToken,
        hasToken: !!user.token
      });
    }
    
    return token;
    // }, 1000);
  }

  get isLoggedIn(): boolean {
    let user = this.storageService.getUser();
    // Check if user exists and has a valid accessToken
    if (!user || !user.accessToken) {
      return false;
    }
    return !!user.accessToken;
  }

  /** Roles that use `/individual-player/*` for athletic / taekwondo (same as login redirect). */
  private readonly individualPlayerShellRoles = [
    'team_manager',
    'referee',
    'play_ground_co',
    'technical_co',
    'worker',
    'keeper',
    'sela',
    'sela_reg_tech_co',
    'sela_reg_co',
  ];

  getUserRole(user?: any): string {
    const u = user || this.storageService.getUser();
    return String(u?.role || '').trim().toLowerCase();
  }

  isIndividualPlayerRole(user?: any): boolean {
    return this.getUserRole(user) === 'individual_player';
  }

  /** Normalize sport id strings from API/storage (athletics → athletic, etc.). */
  normalizeSportTypeId(input: any): string {
    const raw = input == null ? '' : String(input).trim().toLowerCase();
    if (!raw) {
      return '';
    }
    if (raw === 'athletics' || raw.startsWith('athlet')) {
      return 'athletic';
    }
    if (raw.replace(/\s+/g, '') === 'taekwondo') {
      return 'taekwondo';
    }
    return raw;
  }

  /** All sport ids assigned to the user (arrays + currentSportType). */
  getUserSportTypeIds(user?: any): string[] {
    const u = user || this.storageService.getUser();
    if (!u) {
      return [];
    }
    const out = new Set<string>();
    const add = (value: any) => {
      if (value == null || value === '') {
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((item) => add(item));
        return;
      }
      const normalized = this.normalizeSportTypeId(value);
      if (normalized) {
        out.add(normalized);
      }
    };
    add(u.playerSportType);
    add(u.sportType);
    add(u.currentSportType);
    return Array.from(out);
  }

  /** Sport from individual profile payload (currentSportType preferred over array[0]). */
  private getIndividualPlayerSportFromUser(user: any): string {
    if (!user) {
      return '';
    }
    if (user.currentSportType) {
      const current = this.normalizeSportTypeId(user.currentSportType);
      if (current) {
        return current;
      }
    }
    const playerSportType = user.playerSportType;
    if (Array.isArray(playerSportType) && playerSportType.length > 0) {
      return this.normalizeSportTypeId(playerSportType[0]);
    }
    if (typeof playerSportType === 'string' && playerSportType.trim()) {
      return this.normalizeSportTypeId(playerSportType);
    }
    const sportType = user.sportType;
    if (Array.isArray(sportType) && sportType.length > 0) {
      return this.normalizeSportTypeId(sportType[0]);
    }
    if (typeof sportType === 'string' && sportType.trim()) {
      return this.normalizeSportTypeId(sportType);
    }
    return '';
  }

  /** True when role uses the individual-player shell (athletic / taekwondo coordinators + individual_player). */
  private usesIndividualPlayerShellRole(user?: any): boolean {
    const role = this.getUserRole(user);
    return role === 'individual_player' || this.individualPlayerShellRoles.includes(role);
  }

  getActiveSportType(user?: any): string {
    const u = user || this.storageService.getUser();
    const fromStorage = this.normalizeSportTypeId(
      this.storageService.getItem('type') || this.storageService.getItem('sportType') || ''
    );

    if (this.usesIndividualPlayerShellRole(u)) {
      const allowed = this.getUserSportTypeIds(u);
      // Respect explicit UI selection (dropdown) when it matches the user's sports.
      if (fromStorage && (allowed.length === 0 || allowed.includes(fromStorage))) {
        return fromStorage;
      }
      const fromProfile = this.getIndividualPlayerSportFromUser(u);
      if (fromProfile) {
        return fromProfile;
      }
      if (fromStorage) {
        return fromStorage;
      }
      return 'football';
    }

    if (fromStorage) {
      return fromStorage;
    }
    return this.getIndividualPlayerSportFromUser(u) || 'football';
  }

  /** Persist active sport in storage after login / profile / tab restore. */
  syncSportTypeFromUser(user?: any): void {
    const sport = this.getActiveSportType(user);
    if (!sport) {
      return;
    }
    this.storageService.setItem('type', sport);
    this.storageService.setItem('sportType', sport);
  }

  shouldUseIndividualPlayerApp(user?: any): boolean {
    const u = user || this.storageService.getUser();
    if (!this.usesIndividualPlayerShellRole(u)) {
      return false;
    }
    const sport = this.getActiveSportType(u);
    return sport === 'athletic' || sport === 'taekwondo';
  }

  /**
   * Tab reopen / deep-link: send athletic+taekwondo shell users to `/individual-player/home`.
   * Returns true when a redirect was issued.
   */
  ensureIndividualPlayerShellRoute(currentUrl?: string): boolean {
    if (!this.isLoggedIn) {
      return false;
    }
    const user = this.storageService.getUser();
    if (!this.shouldUseIndividualPlayerApp(user)) {
      return false;
    }
    const path = this.normalizeAppPath(currentUrl);
    if (path.includes('/individual-player')) {
      return false;
    }
    const target = this.resolveAuthenticatedHomeRoute(user);
    const targetPath = String(target[0] || '').toLowerCase();
    if (path === targetPath || path.startsWith(`${targetPath}/`)) {
      return false;
    }
    void this.router.navigate(target, { replaceUrl: true });
    return true;
  }

  /**
   * On hard refresh, `router.url` is often still `/` before the first navigation finishes.
   * Use the browser/Location path so deep links are not mistaken for the app root.
   */
  getBootstrapNavigationUrl(): string {
    try {
      const locationPath = String(this.location.path(true) || '').trim();
      if (locationPath && locationPath !== '/') {
        return locationPath.startsWith('/') ? locationPath : `/${locationPath}`;
      }
    } catch {
      // ignore and fall through
    }
    if (typeof window !== 'undefined' && window.location?.pathname) {
      const path = window.location.pathname;
      const search = window.location.search || '';
      if (path && path !== '/') {
        return `${path}${search}`;
      }
    }
    return this.router.url || '/';
  }

  private resolveNavigationUrl(currentUrl?: string): string {
    if (currentUrl != null && String(currentUrl).trim() !== '') {
      return String(currentUrl);
    }
    const routerUrl = String(this.router.url || '').trim();
    if (routerUrl && routerUrl !== '/') {
      return routerUrl;
    }
    return this.getBootstrapNavigationUrl();
  }

  private normalizeAppPath(currentUrl?: string): string {
    const raw = String(this.resolveNavigationUrl(currentUrl)).toLowerCase();
    const path = raw.split('?')[0].replace(/\/$/, '');
    return path || '/';
  }

  /**
   * Tab reopen at `/` or `/welcome`: send logged-in users to the correct home
   * (`/home` for school sports, `/individual-player/home` for athletic/taekwondo shell).
   */
  ensureAuthenticatedHomeRoute(currentUrl?: string): boolean {
    if (!this.isLoggedIn) {
      return false;
    }
    const user = this.storageService.getUser();
    this.syncSportTypeFromUser(user);

    if (this.shouldUseIndividualPlayerApp(user)) {
      return this.ensureIndividualPlayerShellRoute(currentUrl);
    }

    const path = this.normalizeAppPath(currentUrl);
    const needsSchoolHome = path === '/' || path === '/welcome';
    if (!needsSchoolHome) {
      return false;
    }

    const target = this.resolveAuthenticatedHomeRoute(user);
    const targetPath = String(target[0] || '').toLowerCase();
    if (path === targetPath) {
      return false;
    }

    void this.router.navigate(target, { replaceUrl: true });
    return true;
  }

  resolveAuthenticatedHomeRoute(user?: any): string[] {
    this.syncSportTypeFromUser(user);
    if (this.shouldUseIndividualPlayerApp(user)) {
      return ['/individual-player/home'];
    }
    return ['/home'];
  }

  getProfileApiUrl(user?: any): string {
    return this.isIndividualPlayerRole(user)
      ? this.apiUrl.individualProfile
      : this.apiUrl.profile;
  }

  postData(url: any, data: any): Observable<any> {
    console.log('post data', data)
    return this.http.post(AUTH_API + url, data, httpOptions);
  }

  fileUpload(url: any, data: any): Observable<any> {
    return this.http.post(AUTH_API + url, data, httpFileOptions);
  }

  putData(url: any, data: any): Observable<any> {//console.log(data)
    return this.http.put(AUTH_API + url, data, httpOptions);
  }

  deleteData(url: any): Observable<any> {
    return this.http.delete(AUTH_API + url, httpOptions);
  }

  softDeleteData(url: any, data: any): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    return this.http.delete(AUTH_API + url, { headers, body: data });
  }

  getData(url: any, data: any): Observable<any> {//console.log(data)
    return this.http.get<any>(AUTH_API + url, { params: data, reportProgress: true });
  }

  getEduAdminOfficeSchool(flag: any, id: any): Observable<any> {
    let obj: any = {};
    flag ? obj.flag = flag : '';
    id ? obj.eduAdminOrOfficeId = id : '';
    return this.getData(this.apiUrl.eduAdminOfficeSchool, obj)
  }

  /*register(username: string, email: string, password: string): Observable<any> {
    return this.http.post(
      AUTH_API + 'signup',
      {
        username,
        email,
        password,
      },
      httpOptions
    );
  }*/

  logout() {
    return this.http.get(this.apiUrl.logout, {});
  }
  // Error
  handleError(error: HttpErrorResponse) {
    let msg = '';
    if (error.error instanceof ErrorEvent) {
      // client-side error
      msg = error.error.message;
    } else {
      // server-side error
      msg = `Error Code: ${error.status}\nMessage: ${error.message}`;
    }
    return throwError(msg);
  }

  isFormValid(form: any) {
    if (form.valid) {
      return true;
    } else {
      Object.keys(form.controls).forEach(key => {
        form.controls[key].markAsTouched({ onlySelf: true });
      });
      let invalid: any = [];
      const controls = form.controls;
      for (const name in controls) {
        if (controls[name].invalid) {
          invalid.push(name);
        }
      }
      console.log('invalid field', invalid)
      return false;
    }
  }

  getDataFromFile(path: any) {
    return this.http.get(path);
  }

  replaceLimitPlaceholders(
    text: string, minPlayers: any
  ): string {
    return text
      .replace(/MIN/g, minPlayers.toString());
  }

  getRefereeNamesCommaSeprated(referees: any[], language: string): string {
    if (!referees || referees.length === 0) {
      return this.translate.instant('GAME.NO_ROLE'); // Fallback if no referees
    }

    // Extract names based on selected language
    const names = referees.map(ref =>
      language === 'en'
        ? `${ref.firstName} ${ref.middleName} ${ref.lastName}`.trim()
        : `${ref.firstNameArabic} ${ref.middleNameArabic} ${ref.lastNameArabic}`.trim()
    );

    return names.join(', '); // Join names with commas
  }

  getMainUserTimeline(memberId: any) {
    this.loaderOn(true);
    this.getData(this.apiUrl.getMainUserTimeline + '?userId=' + memberId + '&export=' + true + '&lang=' + this.currentLanguage, {}).subscribe((res: any) => {
      if (res.status === 200) {
        window.open(res.data.pdfUrl, '_blank');
      }
    });
  }

  selectedNationality(allvalues: any, selected: any) {
    let tempArr: any = [];
    allvalues.forEach((val: any) => {
      selected.forEach((val1: any) => {
        if (val.code === val1) {
          tempArr.push(val);
        }
      });
    });
    //console.log('tempArr1', tempArr)
    return tempArr;
  }

  selectedInArray_id(allvalues, selected) {
    //console.log('allvalues',allvalues);
    //console.log('selected',selected);
    let tempArr: any = [];
    allvalues.forEach((val) => {

      selected.forEach((val1) => {
        if (val._id === selected) {
          tempArr.push(val);
        }
      });
    });
    console.log(tempArr)
    return tempArr;
  }

  navigate(url: any, params?: any) {
    if (params) {
      this.router.navigate([`/${url}`, params]);
    } else {
      this.router.navigate([`/${url}`]);
    }
  }

  changeLanguage(lang: any) {
    this.currentLanguage = lang;
    jQuery('body').attr('dir', lang == 'en' ? 'ltl' : 'rtl');
    jQuery('body').attr('lang', lang);
    this.storageService.setItem('lang', lang);
    //  window.location.reload();
  }

  clearStorage() {
    this.storageService.removeItem('auth-user');
    this.closePopup();
    this.navigate(['login']);
    
  }

  closePopup() {
    this.hideModal();
  }

  customError(keyName: any) {
    this.translate.get(keyName).subscribe((text: string) => {
      //console.log('txt',text);
      this.toastr.error(text)
    });
  }

  filterApplyError() {
    this.toastr.error(this.currentLanguage == 'en' ? 'Please select a filter' : 'الرجاء اختيار من قائمة التصفية');
  }

  filterApplySubadminError() {
    this.toastr.error(this.currentLanguage == 'en' ? 'Please select Sub edu admin' : 'اختر الإدارة التعليمية التابعة لها');
  }

  filterApplyOfficeError() {
    this.toastr.error('Please select office')
  }

  filterApplyGenderError() {
    this.toastr.error(this.currentLanguage == 'en' ? 'Please select a gender filter' : 'الرجاء اختيار الجنس')
  }

  filterApplyEdulevelError() {
    this.toastr.error(this.currentLanguage == 'en' ? ' Please select at least one education level' : 'الرجاء اختيار مرحلة دراسية واحدة على الأقل')
  }


  filterResetError() {
    this.toastr.error(this.currentLanguage == 'en' ? 'Please you have to select filter to reset the filters!' : 'الرجاء الاختيار من قائمة التصفية لإعادة التعيين');
  }


  showModal(template?: any, size?: any, isStatic?: boolean) {
    const options: any = {
      keyboard: false,
      backdrop: isStatic ? 'static' : true,   // ✔️ cleaner logic
    };

    if (size) {
      options.class = `gray modal-${size}`;
    }

    this.modalRef = this.modalService.show(template, options);
  }


  hideModal(template?: any) {
    if (template) {
      this.modalService.hide(template);
    }
    else {
      this.modalRef.hide();
    }

  }

  checkDates(data: any) {
    this.status = '';
    let today = new Date();
    const yy = today.getFullYear();
    const mm = today.getMonth();
    const dd = today.getDate();
    let todayDate = new Date(yy, mm, dd);

    let start = new Date(data.startDate);
    const yyS = start.getFullYear();
    const mmS = start.getMonth();
    const ddS = start.getDate();
    let startDate = new Date(yyS, mmS, ddS);
    if (startDate.getTime() == todayDate.getTime()) {
      this.status = 'today';
    }
    else if (startDate.getTime() > todayDate.getTime()) {
      this.status = data.status;
    }
    return this.status;
  }

  timerCount(startDate: any) {
    let currentDate = new Date();
    if (typeof startDate === 'string') {
      startDate = new Date(startDate);
    }
    const differenceMs = startDate.getTime() - currentDate.getTime();
    if (differenceMs > 0) {
      // Convert milliseconds to days, hours, minutes, and seconds
      const days = Math.floor(differenceMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((differenceMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((differenceMs % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((differenceMs % (1000 * 60)) / 1000);
      this.timerData = [this.pad(days), this.pad(hours), this.pad(minutes), this.pad(secs)];
      //console.log(days+'d', hours+'h', minutes+'m', secs+'s');
      /*console.log('timerData', this.timerData);*/
    }
    return this.timerData;

  }

  pad(n) {
    return (n < 10) ? ("0" + n) : n;
  }

  replaceMsgText(msgText: any, replaceText: any) {
    const updatedMessage = msgText.replace('{KEY}', replaceText);
    return updatedMessage;
  }



  getFullNamesCommaSeprated(namesArr: any[], language: string): string {
    if (!namesArr || namesArr.length === 0) {
      return this.translate.instant('GAME.NO_ROLE'); // Fallback if no namesArr
    }
    // Extract names based on selected language
    const names = namesArr.map(ref =>
      language === 'en'
        ? `${ref.fullName}`.trim()
        : `${ref.fullNameArabic}`.trim()
    );
    return names.join(', '); // Join names with commas
  }

  hasRoleAccessToAddResults = (user: any): boolean => {
    const userRole = user?.role;
    const isExternalReferee = user?.isExternal === true;
    const allowedRoles = [
      'technical_co',
      'sela_co',
      'sela_reg_tech_co'
    ];
    // if (userRole === 'referee') {
    //   return isExternalReferee;
    // }
    return allowedRoles.includes(userRole);
  }

  hasRoleAccessToAddReferee = (user: any): boolean => {
    const userRole = user?.role;

    // Roles allowed to add referee
    const allowedRoles = [
      'technical_co'
    ];

    // If referee wants to access, allow only if external
    if (userRole === 'referee') {
      return user?.isExternal === true;
    }

    // For other roles, check if role is in allowed list
    return allowedRoles.includes(userRole);
  };

  // team name direction from rtl and ltr

  fixTeamName(name: string | null | undefined): string {
    if (!name) return '--';
  
    const lang = this.currentLanguage;
  
    // 1. Remove hidden RTL/LTR unicode controls
    let cleaned = name.replace(/[\u202A-\u202E\u200E\u200F]/g, '');
  
    // 2. Normalize underscore spacing
    cleaned = cleaned.replace(/\s*_\s*/g, '_');
  
    // 3. Fix multiple underscores
    cleaned = cleaned.replace(/_+/g, '_');
  
    // Split into sections
    let parts = cleaned.split('_');  
    // Example: ["ابتدائية المعرفة الأهلية", "أبطال المعرفة الأهلية", "1", "U9"]
  
    // Only Arabic fixes needed
    if (lang === 'ar') {
      const last = parts[parts.length - 1];     // U9
      const secondLast = parts[parts.length - 2]; // 1
  
      // Flip only the last two items
      parts[parts.length - 1] = last;  
      parts[parts.length - 2] = secondLast;
    }
  
    // Apply LTR isolation to English/number items
    parts = parts.map(p => /[A-Za-z0-9]/.test(p) ? `\u2066${p}\u2069` : p);
  
    return parts.join('_');
  }


  getEnabledYOB(hijri: any) {
    const currentGregorianYear = new Date().getFullYear();
    const currentHijriYear = hijri; // approx. conversion
    return [
      {
        eduLevel: 'U9',
        minYear: currentGregorianYear - 9,
        maxYear: currentGregorianYear - 7,
        minHijriYear: currentHijriYear - 9,
        maxHijriYear: currentHijriYear - 7
      },
      {
        eduLevel: 'U12',
        minYear: currentGregorianYear - 13,
        maxYear: currentGregorianYear - 10,
        minHijriYear: currentHijriYear - 13,
        maxHijriYear: currentHijriYear - 10
      },
      {
        eduLevel: 'U15',
        minYear: currentGregorianYear - 16,
        maxYear: currentGregorianYear - 13,
        minHijriYear: currentHijriYear - 16,
        maxHijriYear: currentHijriYear - 13
      }
    ];
  }

  selectSchoolOptionalFor: any = ['play_ground_co', 'technical_co', 'sela_co'];
  allowedRolesForEduLevels = ['play_ground_co', 'technical_co', 'sela_co', 'sela_reg_co', 'sela_reg_tech_co'];

  excludedRoles = [
    'referee',
    'sela_media_co',
    'sela_reg_tech_co',
    'technical_co',
    'sela_co',
    'sela_reg_co',
    'scouter'
  ];

  sportsTypeList =
    [{
      _id: "all",
      ar: "الكل",
      en: 'All'
    }, {
      _id: "football",
      ar: "كرة القدم ",
      en: 'Football'
    }
      , {
      _id: "handball",
      ar: "كرة اليد",
      en: 'Handball'
    }, {
      _id: "volleyball",
      ar: "كرة الطائرة",
      en: 'Volleyball'
    }, {
      _id: "basketball",
      ar: "كرة السلة",
      en: 'Basketball'
    },
    {
      _id: "taekwondo",
      ar: "التايكوندو",
      en: 'Taekwondo'
    },
    {
      _id: "athletic",
      ar: "العاب قوى",
      en: 'Athletic'
    }
    ]

  sportsTypeListGuest =
    [{
      _id: "football",
      ar: "كرة القدم ",
      en: 'Football'
    }
      , {
      _id: "handball",
      ar: "كرة اليد",
      en: 'Handball'
    }, {
      _id: "volleyball",
      ar: "كرة الطائرة",
      en: 'Volleyball'
    }, {
      _id: "basketball",
      ar: "كرة السلة",
      en: 'Basketball'
    },
    {
      _id: "taekwondo",
      ar: "التايكوندو",
      en: 'Taekwondo'
    },
    {
      _id: "athletic",
      ar: "العاب قوى",
      en: 'Athletic'
    }
    ]

  withdrawStages = [
    {
      "leagueType": "GENERAL",
      "subLeagueType": "GROUPING_STAGE",
      "en": "Withdraw from general league grouping stage",
      "ar": "الانسحاب من البطوله العامه  بطولة المكاتب دوري المجموعات"
    },
    {
      "leagueType": "GENERAL",
      "subLeagueType": "KNOCKOUT",
      "en": "Withdraw from general league knockout stage",
      "ar": "الانسحاب من البطوله العامه بطولة المكاتب خروج المغلوب"
    },
    {
      "leagueType": "GENERAL",
      "subLeagueType": "FINAL_KNOCKOUT",
      "en": "Withdraw from general league knockout final stage",
      "ar": "الانسحاب من البطولة العامه نهائيات المكاتب خروج المغلوب"
    },
    {
      "leagueType": "REGIONAL",
      "subLeagueType": "KNOCKOUT",
      "en": "Withdraw from regional league knockout stage",
      "ar": "الانسحاب من بطولة المناطق بطولة المكاتب خروج المغلوب"
    },
    // {
    //   "leagueType": "ELITE",
    //   "subLeagueType": "GROUPING_STAGE",
    //   "en": "Withdraw from elite league grouping stage",
    //   "ar": "الانسحاب من بطولة النخبه دوري المجموعات"
    // },
    {
      "leagueType": "ELITE",
      "subLeagueType": "KNOCKOUT",
      "en": "Withdraw from elite league knockout stage",
      "ar": "الانسحاب من بطولة النخبه خروج المغلوب"
    }
  ];

  // leagueStages = [
  //   { '_id': "generalOfficeTournamentGroupingStageLeague", 'en': "General city league Grouping stage.", 'ar': ' بطولة المناطق و المحافظات دوري المجموعات' },
  //   { '_id': "officeTournamentGeneralKnockoutLeague", 'en': "General city league Knockout stage.", 'ar': 'بطولة المناطق و المحافظات خروج المغلوب' },
  //   { '_id': "finalOfficeTournamentGeneralKnockoutLeague", 'en': "final office tournament general knockout league.", 'ar': 'نهائيات المكاتب خروج المغلوب' },
  //   { '_id': "regionalKnockoutLeague", 'en': "regional knockout league.", 'ar': 'بطولة المكاتب خروج المغلوب' },
  //   { '_id': "eliteTournamentGroupingStageLeague", 'en': "elite tournament grouping stage league.", 'ar': 'بطولة المكاتب خروج المغلوب' },
  //   { '_id': "eliteTournamentKnockoutLeague", 'en': "elite tournament knockout league.", 'ar': 'بطولة المكاتب خروج المغلوب' },
  // ]
  leagueStages = [
    { '_id': "generalOfficeTournamentGroupingStageLeague", 'en': "General city league Grouping stage.", 'ar': ' بطولة المدن و المحافظات دوري المجموعات' },
    { '_id': "officeTournamentGeneralKnockoutLeague", 'en': "General city league Knockout stage.", 'ar': 'بطولة المدن و المحافظات خروج المغلوب' },
    // { '_id': "eliteTournamentGroupingStageLeague", 'en': "elite tournament grouping stage league.", 'ar': 'بطولة النخبه دوري المجموعات' },
    // { '_id': "eliteTournamentKnockoutLeague", 'en': "elite tournament knockout league.", 'ar': 'بطولة النخبه خروج المغلوب' },
  ]

  groupNames = [
    { 'en': 'Group A', 'ar': 'المجموعة أ' },
    { 'en': 'Group B', 'ar': 'المجموعة ب' }, { 'en': 'Group C', 'ar': 'المجموعة ج' },
    { 'en': 'Group D', 'ar': 'المجموعة د' }, { 'en': 'Group E', 'ar': 'المجموعة هـ' },
    { 'en': 'Group F', 'ar': 'المجموعة و' }, { 'en': 'Group G', 'ar': 'المجموعة ز' },
    { 'en': 'Group H', 'ar': 'المجموعة ح' }, { 'en': 'Group I', 'ar': 'المجموعة ط' },
    { 'en': 'Group J', 'ar': 'المجموعة ي' }, { 'en': 'Group K', 'ar': 'المجموعة ك' },
    { 'en': 'Group L', 'ar': 'المجموعة ل' }, { 'en': 'Group M', 'ar': 'المجموعة م' },
    { 'en': 'Group N', 'ar': 'المجموعة ن' }, { 'en': 'Group O', 'ar': 'المجموعة ص' },
    { 'en': 'Group P', 'ar': 'المجموعة ع' }, { 'en': 'Group Q', 'ar': 'المجموعة ف' },
    { 'en': 'Group R', 'ar': 'المجموعة س' }, { 'en': 'Group S', 'ar': 'المجموعة ق' },
    { 'en': 'Group T', 'ar': 'المجموعة ر' }, { 'en': 'Group U', 'ar': 'المجموعة ش' },
    { 'en': 'Group V', 'ar': 'المجموعة ت' }, { 'en': 'Group W', 'ar': 'المجموعة ث' },
    { 'en': 'Group X', 'ar': 'المجموعة خ' }, { 'en': 'Group Y', 'ar': 'المجموعة ذ' },
    { 'en': 'Group Z', 'ar': 'المجموعة ض' }, { 'en': 'Group AA', 'ar': 'المجموعة أأ' },
    { 'en': 'Group AB', 'ar': 'المجموعة أب' }, { 'en': 'Group AC', 'ar': 'المجموعة أج' },
    { 'en': 'Group AD', 'ar': 'المجموعة أد' }, { 'en': 'Group AE', 'ar': 'المجموعة أهـ' },
    { 'en': 'Group AF', 'ar': 'المجموعة أو' }, { 'en': 'Group AG', 'ar': 'المجموعة أز' },
    { 'en': 'Group AH', 'ar': 'المجموعة أح' }, { 'en': 'Group AI', 'ar': 'المجموعة أط' },
    { 'en': 'Group AJ', 'ar': 'المجموعة أي' }, { 'en': 'Group AK', 'ar': 'المجموعة أك' },
    { 'en': 'Group AL', 'ar': 'المجموعة أل' }, { 'en': 'Group AM', 'ar': 'المجموعة أم' },
    { 'en': 'Group AN', 'ar': 'المجموعة أن' }, { 'en': 'Group AO', 'ar': 'المجموعة أص' },
    { 'en': 'Group AP', 'ar': 'المجموعة أع' }, { 'en': 'Group AQ', 'ar': 'المجموعة أف' },
    { 'en': 'Group AR', 'ar': 'المجموعة أس' }, { 'en': 'Group AS', 'ar': 'المجموعة أق' },
    { 'en': 'Group AT', 'ar': 'المجموعة أر' }, { 'en': 'Group AU', 'ar': 'المجموعة أش' },
    { 'en': 'Group AV', 'ar': 'المجموعة أت' }, { 'en': 'Group AW', 'ar': 'المجموعة أث' },
    { 'en': 'Group AX', 'ar': 'المجموعة أخ' }, { 'en': 'Group AY', 'ar': 'المجموعة أذ' },
    { 'en': 'Group AZ', 'ar': 'المجموعة أض' }, { 'en': 'Group BA', 'ar': 'المجموعة ب أ' },
    { 'en': 'Group BB', 'ar': 'المجموعة ب ب' }, { 'en': 'Group BC', 'ar': 'المجموعة ب ج' },
    { 'en': 'Group BD', 'ar': 'المجموعة ب د' }, { 'en': 'Group BE', 'ar': 'المجموعة ب هـ' },
    { 'en': 'Group BF', 'ar': 'المجموعة ب و' }, { 'en': 'Group BG', 'ar': 'المجموعة ب ز' },
    { 'en': 'Group BH', 'ar': 'المجموعة ب ح' }, { 'en': 'Group BI', 'ar': 'المجموعة ب ط' },
    { 'en': 'Group BJ', 'ar': 'المجموعة ب ي' }, { 'en': 'Group BK', 'ar': 'المجموعة ب ك' },
    { 'en': 'Group BL', 'ar': 'المجموعة ب ل' }
  ];
  groupStage = [
    { 'en': 'Group Stage A', 'ar': 'دوري المجموعة أ' },
    { 'en': 'Group Stage B', 'ar': 'دوري المجموعة ب' }, { 'en': 'Group Stage C', 'ar': 'دوري المجموعة ج' },
    { 'en': 'Group Stage D', 'ar': 'دوري المجموعة د' }, { 'en': 'Group Stage E', 'ar': 'دوري المجموعة هـ' },
    { 'en': 'Group Stage F', 'ar': 'دوري المجموعة و' }, { 'en': 'Group Stage G', 'ar': 'دوري المجموعة ز' },
    { 'en': 'Group Stage H', 'ar': 'دوري المجموعة ح' }, { 'en': 'Group Stage I', 'ar': 'دوري المجموعة ط' },
    { 'en': 'Group Stage J', 'ar': 'دوري المجموعة ي' }, { 'en': 'Group Stage K', 'ar': 'دوري المجموعة ك' },
    { 'en': 'Group Stage L', 'ar': 'دوري المجموعة ل' }, { 'en': 'Group Stage M', 'ar': 'دوري المجموعة م' },
    { 'en': 'Group Stage N', 'ar': 'دوري المجموعة ن' }, { 'en': 'Group Stage O', 'ar': 'دوري المجموعة ص' },
    { 'en': 'Group Stage P', 'ar': 'دوري المجموعة ع' }, { 'en': 'Group Stage Q', 'ar': 'دوري المجموعة ف' },
    { 'en': 'Group Stage R', 'ar': 'دوري المجموعة س' }, { 'en': 'Group Stage S', 'ar': 'دوري المجموعة ق' },
    { 'en': 'Group Stage T', 'ar': 'دوري المجموعة ر' }, { 'en': 'Group Stage U', 'ar': 'دوري المجموعة ش' },
    { 'en': 'Group Stage V', 'ar': 'دوري المجموعة ت' }, { 'en': 'Group Stage W', 'ar': 'دوري المجموعة ث' },
    { 'en': 'Group Stage X', 'ar': 'دوري المجموعة خ' }, { 'en': 'Group Stage Y', 'ar': 'دوري المجموعة ذ' },
    { 'en': 'Group Stage Z', 'ar': 'دوري المجموعة ض' }, { 'en': 'Group Stage AA', 'ar': 'دوري المجموعة أأ' },
    { 'en': 'Group Stage AB', 'ar': 'دوري المجموعة أب' }, { 'en': 'Group Stage AC', 'ar': 'دوري المجموعة أج' },
    { 'en': 'Group Stage AD', 'ar': 'دوري المجموعة أد' }, { 'en': 'Group Stage AE', 'ar': 'دوري المجموعة أهـ' },
    { 'en': 'Group Stage AF', 'ar': 'دوري المجموعة أو' }, { 'en': 'Group Stage AG', 'ar': 'دوري المجموعة أز' },
    { 'en': 'Group Stage AH', 'ar': 'دوري المجموعة أح' }, { 'en': 'Group Stage AI', 'ar': 'دوري المجموعة أط' },
    { 'en': 'Group Stage AJ', 'ar': 'دوري المجموعة أي' }, { 'en': 'Group Stage AK', 'ar': 'دوري المجموعة أك' },
    { 'en': 'Group Stage AL', 'ar': 'دوري المجموعة أل' }, { 'en': 'Group Stage AM', 'ar': 'دوري المجموعة أم' },
    { 'en': 'Group Stage AN', 'ar': 'دوري المجموعة أن' }, { 'en': 'Group Stage AO', 'ar': 'دوري المجموعة أص' },
    { 'en': 'Group Stage AP', 'ar': 'دوري المجموعة أع' }, { 'en': 'Group Stage AQ', 'ar': 'دوري المجموعة أف' },
    { 'en': 'Group Stage AR', 'ar': 'دوري المجموعة أس' }, { 'en': 'Group Stage AS', 'ar': 'دوري المجموعة أق' },
    { 'en': 'Group Stage AT', 'ar': 'دوري المجموعة أر' }, { 'en': 'Group Stage AU', 'ar': 'دوري المجموعة أش' },
    { 'en': 'Group Stage AV', 'ar': 'دوري المجموعة أت' }, { 'en': 'Group Stage AW', 'ar': 'دوري المجموعة أث' },
    { 'en': 'Group Stage AX', 'ar': 'دوري المجموعة أخ' }, { 'en': 'Group Stage AY', 'ar': 'دوري المجموعة أذ' },
    { 'en': 'Group Stage AZ', 'ar': 'دوري المجموعة أض' }, { 'en': 'Group Stage BA', 'ar': 'دوري المجموعة ب أ' },
    { 'en': 'Group Stage BB', 'ar': 'دوري المجموعة ب ب' }, { 'en': 'Group Stage BC', 'ar': 'دوري المجموعة ب ج' },
    { 'en': 'Group Stage BD', 'ar': 'دوري المجموعة ب د' }, { 'en': 'Group Stage BE', 'ar': 'دوري المجموعة ب هـ' },
    { 'en': 'Group Stage BF', 'ar': 'دوري المجموعة ب و' }, { 'en': 'Group Stage BG', 'ar': 'دوري المجموعة ب ز' },
    { 'en': 'Group Stage BH', 'ar': 'دوري المجموعة ب ح' }, { 'en': 'Group Stage BI', 'ar': 'دوري المجموعة ب ط' },
    { 'en': 'Group Stage BJ', 'ar': 'دوري المجموعة ب ي' }, { 'en': 'Group Stage BK', 'ar': 'دوري المجموعة ب ك' },
    { 'en': 'Group Stage BL', 'ar': 'دوري المجموعة ب ل' }
  ];

  countryNameList = [
    { countryCode: "+93", countryName: "AF +93", countryFlag: '../assets/svg-country-flags/svg/af.svg' },
    { countryCode: "+358", countryName: "AX +358", countryFlag: '../assets/svg-country-flags/svg/ax.svg' },
    { countryCode: "+355", countryName: "AL +355", countryFlag: '../assets/svg-country-flags/svg/al.svg' },
    { countryCode: "+213", countryName: "DZ +213", countryFlag: '../assets/svg-country-flags/svg/dz.svg' },
    { countryCode: "+1684", countryName: "AS +1684", countryFlag: '../assets/svg-country-flags/svg/as.svg' },
    { countryCode: "+376", countryName: "AD +376", countryFlag: '../assets/svg-country-flags/svg/ad.svg' },
    { countryCode: "+244", countryName: "AO +244", countryFlag: '../assets/svg-country-flags/svg/ao.svg' },
    { countryCode: "+1264", countryName: "AI +1264", countryFlag: '../assets/svg-country-flags/svg/ai.svg' },
    { countryCode: "+672", countryName: "AQ +672", countryFlag: '../assets/svg-country-flags/svg/aq.svg' },
    { countryCode: "+1268", countryName: "AG +1268", countryFlag: '../assets/svg-country-flags/svg/ag.svg' },
    { countryCode: "+54", countryName: "AR +54", countryFlag: '../assets/svg-country-flags/svg/ar.svg' },
    { countryCode: "+374", countryName: "AM +374", countryFlag: '../assets/svg-country-flags/svg/am.svg' },
    { countryCode: "+297", countryName: "AW +297", countryFlag: '../assets/svg-country-flags/svg/aw.svg' },
    { countryCode: "+61", countryName: "AU +61", countryFlag: '../assets/svg-country-flags/svg/au.svg' },
    { countryCode: "+43", countryName: "AT +43", countryFlag: '../assets/svg-country-flags/svg/at.svg' },
    { countryCode: "+994", countryName: "AZ +994", countryFlag: '../assets/svg-country-flags/svg/az.svg' },
    { countryCode: "+1242", countryName: "BS +1242", countryFlag: '../assets/svg-country-flags/svg/bs.svg' },
    { countryCode: "+973", countryName: "BH +973", countryFlag: '../assets/svg-country-flags/svg/bh.svg' },
    { countryCode: "+880", countryName: "BD +880", countryFlag: '../assets/svg-country-flags/svg/bd.svg' },
    { countryCode: "+1246", countryName: "BB +1246", countryFlag: '../assets/svg-country-flags/svg/bb.svg' },
    { countryCode: "+375", countryName: "BY +375", countryFlag: '../assets/svg-country-flags/svg/by.svg' },
    { countryCode: "+32", countryName: "BE +32", countryFlag: '../assets/svg-country-flags/svg/be.svg' },
    { countryCode: "+501", countryName: "BZ +501", countryFlag: '../assets/svg-country-flags/svg/bz.svg' },
    { countryCode: "+229", countryName: "BJ +229", countryFlag: '../assets/svg-country-flags/svg/bj.svg' },
    { countryCode: "+1441", countryName: "BM +1441", countryFlag: '../assets/svg-country-flags/svg/bm.svg' },
    { countryCode: "+975", countryName: "BT +975", countryFlag: '../assets/svg-country-flags/svg/bt.svg' },
    { countryCode: "+591", countryName: "BO +591", countryFlag: '../assets/svg-country-flags/svg/bo.svg' },
    { countryCode: "+387", countryName: "BA +387", countryFlag: '../assets/svg-country-flags/svg/ba.svg' },
    { countryCode: "+267", countryName: "BW +267", countryFlag: '../assets/svg-country-flags/svg/bw.svg' },
    { countryCode: "+47", countryName: "BV +47", countryFlag: '../assets/svg-country-flags/svg/bv.svg' },
    { countryCode: "+55", countryName: "BR +55", countryFlag: '../assets/svg-country-flags/svg/br.svg' },
    { countryCode: "+673", countryName: "BN +673", countryFlag: '../assets/svg-country-flags/svg/bn.svg' },
    { countryCode: "+359", countryName: "BG +359", countryFlag: '../assets/svg-country-flags/svg/bg.svg' },
    { countryCode: "+226", countryName: "BF +226", countryFlag: '../assets/svg-country-flags/svg/bf.svg' },
    { countryCode: "+257", countryName: "BI +257", countryFlag: '../assets/svg-country-flags/svg/bi.svg' },
    { countryCode: "+855", countryName: "KH +855", countryFlag: '../assets/svg-country-flags/svg/kh.svg' },
    { countryCode: "+237", countryName: "🇨🇲 +237", countryFlag: '../assets/svg-country-flags/svg/cm.svg' },
    { countryCode: "+1", countryName: "CA +1", countryFlag: '../assets/svg-country-flags/svg/ca.svg' },
    { countryCode: "+238", countryName: "CV +238", countryFlag: '../assets/svg-country-flags/svg/cv.svg' },
    { countryCode: "+345", countryName: "KY +345", countryFlag: '../assets/svg-country-flags/svg/ky.svg' },
    { countryCode: "+236", countryName: "CF +236", countryFlag: '../assets/svg-country-flags/svg/cf.svg' },
    { countryCode: "+235", countryName: "TD +235", countryFlag: '../assets/svg-country-flags/svg/td.svg' },
    { countryCode: "+56", countryName: "CL +56", countryFlag: '../assets/svg-country-flags/svg/cl.svg' },
    { countryCode: "+86", countryName: "CN +86", countryFlag: '../assets/svg-country-flags/svg/cn.svg' },
    { countryCode: "+61", countryName: "CX +61", countryFlag: '../assets/svg-country-flags/svg/cx.svg' },
    { countryCode: "+61", countryName: "CC +61", countryFlag: '../assets/svg-country-flags/svg/cc.svg' },
    { countryCode: "+57", countryName: "CO +57", countryFlag: '../assets/svg-country-flags/svg/co.svg' },
    { countryCode: "+269", countryName: "KM +269", countryFlag: '../assets/svg-country-flags/svg/km.svg' },
    { countryCode: "+242", countryName: "CG +242", countryFlag: '../assets/svg-country-flags/svg/cg.svg' },
    { countryCode: "+243", countryName: "CD +243", countryFlag: '../assets/svg-country-flags/svg/cd.svg' },
    { countryCode: "+682", countryName: "CK +682", countryFlag: '../assets/svg-country-flags/svg/ck.svg' },
    { countryCode: "+506", countryName: "CR +506", countryFlag: '../assets/svg-country-flags/svg/cr.svg' },
    { countryCode: "+225", countryName: "CI +225", countryFlag: '../assets/svg-country-flags/svg/ci.svg' },
    { countryCode: "+385", countryName: "HR +385", countryFlag: '../assets/svg-country-flags/svg/hr.svg' },
    { countryCode: "+53", countryName: "CU +53", countryFlag: '../assets/svg-country-flags/svg/cu.svg' },
    { countryCode: "+357", countryName: "CY +357", countryFlag: '../assets/svg-country-flags/svg/cy.svg' },
    { countryCode: "+420", countryName: "CZ +420", countryFlag: '../assets/svg-country-flags/svg/cz.svg' },
    { countryCode: "+45", countryName: "DK +45", countryFlag: '../assets/svg-country-flags/svg/dk.svg' },
    { countryCode: "+253", countryName: "DJ +253", countryFlag: '../assets/svg-country-flags/svg/dj.svg' },
    { countryCode: "+1767", countryName: "DM +1767", countryFlag: '../assets/svg-country-flags/svg/dm.svg' },
    { countryCode: "+1849", countryName: "DO +1849", countryFlag: '../assets/svg-country-flags/svg/do.svg' },
    { countryCode: "+593", countryName: "EC +593", countryFlag: '../assets/svg-country-flags/svg/ec.svg' },
    { countryCode: "+20", countryName: "EG +20", countryFlag: '../assets/svg-country-flags/svg/eg.svg' },
    { countryCode: "+503", countryName: "SV +503", countryFlag: '../assets/svg-country-flags/svg/sv.svg' },
    { countryCode: "+240", countryName: "GQ +240", countryFlag: '../assets/svg-country-flags/svg/gq.svg' },
    { countryCode: "+291", countryName: "ER +291", countryFlag: '../assets/svg-country-flags/svg/er.svg' },
    { countryCode: "+372", countryName: "EE +372", countryFlag: '../assets/svg-country-flags/svg/ee.svg' },
    { countryCode: "+251", countryName: "ET +251", countryFlag: '../assets/svg-country-flags/svg/et.svg' },
    { countryCode: "+500", countryName: "FK +500", countryFlag: '../assets/svg-country-flags/svg/fk.svg' },
    { countryCode: "+298", countryName: "FO +298", countryFlag: '../assets/svg-country-flags/svg/fo.svg' },
    { countryCode: "+679", countryName: "FJ +679", countryFlag: '../assets/svg-country-flags/svg/fj.svg' },
    { countryCode: "+358", countryName: "FI +358", countryFlag: '../assets/svg-country-flags/svg/fi.svg' },
    { countryCode: "+33", countryName: "FR +33", countryFlag: '../assets/svg-country-flags/svg/fr.svg' },
    { countryCode: "+594", countryName: "GF +594", countryFlag: '../assets/svg-country-flags/svg/gf.svg' },
    { countryCode: "+689", countryName: "PF +689", countryFlag: '../assets/svg-country-flags/svg/pf.svg' },
    { countryCode: "+262", countryName: "TF +262", countryFlag: '../assets/svg-country-flags/svg/tf.svg' },
    { countryCode: "+241", countryName: "GA +241", countryFlag: '../assets/svg-country-flags/svg/ga.svg' },
    { countryCode: "+220", countryName: "GM +220", countryFlag: '../assets/svg-country-flags/svg/gm.svg' },
    { countryCode: "+995", countryName: "GE +995", countryFlag: '../assets/svg-country-flags/svg/ge.svg' },
    { countryCode: "+49", countryName: "DE +49", countryFlag: '../assets/svg-country-flags/svg/de.svg' },
    { countryCode: "+233", countryName: "GH +233", countryFlag: '../assets/svg-country-flags/svg/gh.svg' },
    { countryCode: "+350", countryName: "GI +350", countryFlag: '../assets/svg-country-flags/svg/gi.svg' },
    { countryCode: "+30", countryName: "GR +30", countryFlag: '../assets/svg-country-flags/svg/gr.svg' },
    { countryCode: "+299", countryName: "GL +299", countryFlag: '../assets/svg-country-flags/svg/gl.svg' },
    { countryCode: "+1473", countryName: "GD +1473", countryFlag: '../assets/svg-country-flags/svg/gd.svg' },
    { countryCode: "+590", countryName: "GP +590", countryFlag: '../assets/svg-country-flags/svg/gp.svg' },
    { countryCode: "+1671", countryName: "GU +1671", countryFlag: '../assets/svg-country-flags/svg/gu.svg' },
    { countryCode: "+502", countryName: "GT +502", countryFlag: '../assets/svg-country-flags/svg/gt.svg' },
    { countryCode: "+44", countryName: "GG +44", countryFlag: '../assets/svg-country-flags/svg/gg.svg' },
    { countryCode: "+224", countryName: "GN +224", countryFlag: '../assets/svg-country-flags/svg/gn.svg' },
    { countryCode: "+245", countryName: "GW +245", countryFlag: '../assets/svg-country-flags/svg/gw.svg' },
    { countryCode: "+592", countryName: "GY +592", countryFlag: '../assets/svg-country-flags/svg/gy.svg' },
    { countryCode: "+509", countryName: "HT +509", countryFlag: '../assets/svg-country-flags/svg/ht.svg' },
    { countryCode: "+672", countryName: "HM +672", countryFlag: '../assets/svg-country-flags/svg/hm.svg' },
    { countryCode: "+379", countryName: "VA +379", countryFlag: '../assets/svg-country-flags/svg/va.svg' },
    { countryCode: "+504", countryName: "HN +504", countryFlag: '../assets/svg-country-flags/svg/hn.svg' },
    { countryCode: "+852", countryName: "HK +852", countryFlag: '../assets/svg-country-flags/svg/hk.svg' },
    { countryCode: "+36", countryName: "HU +36", countryFlag: '../assets/svg-country-flags/svg/hu.svg' },
    { countryCode: "+354", countryName: "IS +354", countryFlag: '../assets/svg-country-flags/svg/is.svg' },
    { countryCode: "+91", countryName: "IN +91", countryFlag: '../assets/svg-country-flags/svg/in.svg' },
    { countryCode: "+62", countryName: "ID +62", countryFlag: '../assets/svg-country-flags/svg/id.svg' },
    { countryCode: "+98", countryName: "IR +98", countryFlag: '../assets/svg-country-flags/svg/ir.svg' },
    { countryCode: "+964", countryName: "IQ +964", countryFlag: '../assets/svg-country-flags/svg/iq.svg' },
    { countryCode: "+353", countryName: "IE +353", countryFlag: '../assets/svg-country-flags/svg/ie.svg' },
    { countryCode: "+44", countryName: "IM +44", countryFlag: '../assets/svg-country-flags/svg/im.svg' },
    { countryCode: "+246", countryName: "IO +246", countryFlag: '../assets/svg-country-flags/svg/io.svg' },
    // { countryCode: "+972", countryName: "🇮🇱 +972" , countryFlag : '../assets/svg-country-flags/svg/il.svg' },
    { countryCode: "+39", countryName: "IT +39", countryFlag: '../assets/svg-country-flags/svg/it.svg' },
    { countryCode: "+1876", countryName: "JM +1876", countryFlag: '../assets/svg-country-flags/svg/jm.svg' },
    { countryCode: "+81", countryName: "JP +81", countryFlag: '../assets/svg-country-flags/svg/jp.svg' },
    { countryCode: "+44", countryName: "JE +44", countryFlag: '../assets/svg-country-flags/svg/je.svg' },
    { countryCode: "+962", countryName: "JO +962", countryFlag: '../assets/svg-country-flags/svg/jo.svg' },
    { countryCode: "+7", countryName: "KZ +7", countryFlag: '../assets/svg-country-flags/svg/kz.svg' },
    { countryCode: "+254", countryName: "KE +254", countryFlag: '../assets/svg-country-flags/svg/ke.svg' },
    { countryCode: "+686", countryName: "KI +686", countryFlag: '../assets/svg-country-flags/svg/ki.svg' },
    { countryCode: "+850", countryName: "KP +850", countryFlag: '../assets/svg-country-flags/svg/kp.svg' },
    { countryCode: "+82", countryName: "KR +82", countryFlag: '../assets/svg-country-flags/svg/kr.svg' },
    { countryCode: "+383", countryName: "XK +383", countryFlag: '../assets/svg-country-flags/svg/xk.svg' },
    { countryCode: "+965", countryName: "KW +965", countryFlag: '../assets/svg-country-flags/svg/kw.svg' },
    { countryCode: "+996", countryName: "KG +996", countryFlag: '../assets/svg-country-flags/svg/kg.svg' },
    { countryCode: "+856", countryName: "LA +856", countryFlag: '../assets/svg-country-flags/svg/la.svg' },
    { countryCode: "+371", countryName: "LV +371", countryFlag: '../assets/svg-country-flags/svg/lv.svg' },
    { countryCode: "+961", countryName: "LB +961", countryFlag: '../assets/svg-country-flags/svg/lb.svg' },
    { countryCode: "+266", countryName: "LS +266", countryFlag: '../assets/svg-country-flags/svg/ls.svg' },
    { countryCode: "+231", countryName: "LR +231", countryFlag: '../assets/svg-country-flags/svg/lr.svg' },
    { countryCode: "+218", countryName: "LY +218", countryFlag: '../assets/svg-country-flags/svg/ly.svg' },
    { countryCode: "+423", countryName: "LI +423", countryFlag: '../assets/svg-country-flags/svg/li.svg' },
    { countryCode: "+370", countryName: "LT +370", countryFlag: '../assets/svg-country-flags/svg/lt.svg' },
    { countryCode: "+352", countryName: "LU +352", countryFlag: '../assets/svg-country-flags/svg/lu.svg' },
    { countryCode: "+853", countryName: "MO +853", countryFlag: '../assets/svg-country-flags/svg/mo.svg' },
    { countryCode: "+389", countryName: "MK +389", countryFlag: '../assets/svg-country-flags/svg/mk.svg' },
    { countryCode: "+261", countryName: "MG +261", countryFlag: '../assets/svg-country-flags/svg/mg.svg' },
    { countryCode: "+265", countryName: "MW +265", countryFlag: '../assets/svg-country-flags/svg/mw.svg' },
    { countryCode: "+60", countryName: "MY +60", countryFlag: '../assets/svg-country-flags/svg/my.svg' },
    { countryCode: "+960", countryName: "MV +960", countryFlag: '../assets/svg-country-flags/svg/mv.svg' },
    { countryCode: "+223", countryName: "ML +223", countryFlag: '../assets/svg-country-flags/svg/ml.svg' },
    { countryCode: "+356", countryName: "MT +356", countryFlag: '../assets/svg-country-flags/svg/mt.svg' },
    { countryCode: "+692", countryName: "MH +692", countryFlag: '../assets/svg-country-flags/svg/mh.svg' },
    { countryCode: "+596", countryName: "MQ +596", countryFlag: '../assets/svg-country-flags/svg/mq.svg' },
    { countryCode: "+222", countryName: "MR +222", countryFlag: '../assets/svg-country-flags/svg/mr.svg' },
    { countryCode: "+230", countryName: "MU +230", countryFlag: '../assets/svg-country-flags/svg/mu.svg' },
    { countryCode: "+262", countryName: "YT +262", countryFlag: '../assets/svg-country-flags/svg/yt.svg' },
    { countryCode: "+52", countryName: "MX +52", countryFlag: '../assets/svg-country-flags/svg/mx.svg' },
    { countryCode: "+691", countryName: "FM +691", countryFlag: '../assets/svg-country-flags/svg/fm.svg' },
    { countryCode: "+373", countryName: "MD +373", countryFlag: '../assets/svg-country-flags/svg/md.svg' },
    { countryCode: "+377", countryName: "MC +377", countryFlag: '../assets/svg-country-flags/svg/mc.svg' },
    { countryCode: "+976", countryName: "MN +976", countryFlag: '../assets/svg-country-flags/svg/mn.svg' },
    { countryCode: "+382", countryName: "ME +382", countryFlag: '../assets/svg-country-flags/svg/me.svg' },
    { countryCode: "+1664", countryName: "MS +1664", countryFlag: '../assets/svg-country-flags/svg/ms.svg' },
    { countryCode: "+212", countryName: "MA +212", countryFlag: '../assets/svg-country-flags/svg/ma.svg' },
    { countryCode: "+258", countryName: "MZ +258", countryFlag: '../assets/svg-country-flags/svg/mz.svg' },
    { countryCode: "+95", countryName: "MM +95", countryFlag: '../assets/svg-country-flags/svg/mm.svg' },
    { countryCode: "+264", countryName: "NA +264", countryFlag: '../assets/svg-country-flags/svg/na.svg' },
    { countryCode: "+674", countryName: "NR +674", countryFlag: '../assets/svg-country-flags/svg/nr.svg' },
    { countryCode: "+977", countryName: "NP +977", countryFlag: '../assets/svg-country-flags/svg/np.svg' },
    { countryCode: "+31", countryName: "NL +31", countryFlag: '../assets/svg-country-flags/svg/nl.svg' },
    { countryCode: "+599", countryName: "NA +599", countryFlag: '../assets/svg-country-flags/svg/na.svg' },
    { countryCode: "+687", countryName: "NC +687", countryFlag: '../assets/svg-country-flags/svg/nc.svg' },
    { countryCode: "+64", countryName: "NZ +64", countryFlag: '../assets/svg-country-flags/svg/nz.svg' },
    { countryCode: "+505", countryName: "NI +505", countryFlag: '../assets/svg-country-flags/svg/ni.svg' },
    { countryCode: "+227", countryName: "NE +227", countryFlag: '../assets/svg-country-flags/svg/ne.svg' },
    { countryCode: "+234", countryName: "NG +234", countryFlag: '../assets/svg-country-flags/svg/ng.svg' },
    { countryCode: "+683", countryName: "NU +683", countryFlag: '../assets/svg-country-flags/svg/nu.svg' },
    { countryCode: "+672", countryName: "NF +672", countryFlag: '../assets/svg-country-flags/svg/nf.svg' },
    { countryCode: "+1670", countryName: "MP +1670", countryFlag: '../assets/svg-country-flags/svg/mp.svg' },
    { countryCode: "+47", countryName: "NO +47", countryFlag: '../assets/svg-country-flags/svg/no.svg' },
    { countryCode: "+968", countryName: "OM +968", countryFlag: '../assets/svg-country-flags/svg/om.svg' },
    { countryCode: "+92", countryName: "PK +92", countryFlag: '../assets/svg-country-flags/svg/pk.svg' },
    { countryCode: "+680", countryName: "PW +680", countryFlag: '../assets/svg-country-flags/svg/pw.svg' },
    { countryCode: "+970", countryName: "PS +970", countryFlag: '../assets/svg-country-flags/svg/ps.svg' },
    { countryCode: "+507", countryName: "PA +507", countryFlag: '../assets/svg-country-flags/svg/pa.svg' },
    { countryCode: "+675", countryName: "PG +675", countryFlag: '../assets/svg-country-flags/svg/pg.svg' },
    { countryCode: "+595", countryName: "PY +595", countryFlag: '../assets/svg-country-flags/svg/py.svg' },
    { countryCode: "+51", countryName: "PE +51", countryFlag: '../assets/svg-country-flags/svg/pe.svg' },
    { countryCode: "+63", countryName: "PH +63", countryFlag: '../assets/svg-country-flags/svg/ph.svg' },
    { countryCode: "+64", countryName: "PN +64", countryFlag: '../assets/svg-country-flags/svg/pn.svg' },
    { countryCode: "+48", countryName: "PL +48", countryFlag: '../assets/svg-country-flags/svg/pl.svg' },
    { countryCode: "+351", countryName: "PT +351", countryFlag: '../assets/svg-country-flags/svg/pt.svg' },
    { countryCode: "+1939", countryName: "PR +1939", countryFlag: '../assets/svg-country-flags/svg/pr.svg' },
    { countryCode: "+974", countryName: "QA +974", countryFlag: '../assets/svg-country-flags/svg/qa.svg' },
    { countryCode: "+40", countryName: "RO +40", countryFlag: '../assets/svg-country-flags/svg/ro.svg' },
    { countryCode: "+7", countryName: "RU +7", countryFlag: '../assets/svg-country-flags/svg/ru.svg' },
    { countryCode: "+250", countryName: "RW +250", countryFlag: '../assets/svg-country-flags/svg/rw.svg' },
    { countryCode: "+262", countryName: "RE +262", countryFlag: '../assets/svg-country-flags/svg/re.svg' },
    { countryCode: "+590", countryName: "BL +590", countryFlag: '../assets/svg-country-flags/svg/bl.svg' },
    { countryCode: "+290", countryName: "SH +290", countryFlag: '../assets/svg-country-flags/svg/sh.svg' },
    { countryCode: "+1869", countryName: "KN +1869", countryFlag: '../assets/svg-country-flags/svg/kn.svg' },
    { countryCode: "+1758", countryName: "LC +1758", countryFlag: '../assets/svg-country-flags/svg/lc.svg' },
    { countryCode: "+590", countryName: "MF +590", countryFlag: '../assets/svg-country-flags/svg/mf.svg' },
    { countryCode: "+508", countryName: "PM +508", countryFlag: '../assets/svg-country-flags/svg/pm.svg' },
    { countryCode: "+1784", countryName: "VC +1784", countryFlag: '../assets/svg-country-flags/svg/vc.svg' },
    { countryCode: "+685", countryName: "WS +685", countryFlag: '../assets/svg-country-flags/svg/ws.svg' },
    { countryCode: "+378", countryName: "SM +378", countryFlag: '../assets/svg-country-flags/svg/sm.svg' },
    { countryCode: "+239", countryName: "ST +239", countryFlag: '../assets/svg-country-flags/svg/st.svg' },
    { countryCode: "+966", countryName: "SA +966", countryFlag: '../assets/svg-country-flags/svg/sa.svg' },
    { countryCode: "+221", countryName: "SN +221", countryFlag: '../assets/svg-country-flags/svg/sn.svg' },
    { countryCode: "+381", countryName: "RS +381", countryFlag: '../assets/svg-country-flags/svg/rs.svg' },
    { countryCode: "+248", countryName: "SC +248", countryFlag: '../assets/svg-country-flags/svg/sc.svg' },
    { countryCode: "+232", countryName: "SL +232", countryFlag: '../assets/svg-country-flags/svg/sl.svg' },
    { countryCode: "+65", countryName: "SG +65", countryFlag: '../assets/svg-country-flags/svg/sg.svg' },
    { countryCode: "+421", countryName: "SK +421", countryFlag: '../assets/svg-country-flags/svg/sk.svg' },
    { countryCode: "+386", countryName: "SI +386", countryFlag: '../assets/svg-country-flags/svg/si.svg' },
    { countryCode: "+677", countryName: "SB +677", countryFlag: '../assets/svg-country-flags/svg/sb.svg' },
    { countryCode: "+252", countryName: "SO +252", countryFlag: '../assets/svg-country-flags/svg/so.svg' },
    { countryCode: "+27", countryName: "ZA +27", countryFlag: '../assets/svg-country-flags/svg/za.svg' },
    { countryCode: "+211", countryName: "SS +211", countryFlag: '../assets/svg-country-flags/svg/ss.svg' },
    { countryCode: "+500", countryName: "GS +500", countryFlag: '../assets/svg-country-flags/svg/gs.svg' },
    { countryCode: "+34", countryName: "ES +34", countryFlag: '../assets/svg-country-flags/svg/es.svg' },
    { countryCode: "+94", countryName: "LK +94", countryFlag: '../assets/svg-country-flags/svg/lk.svg' },
    { countryCode: "+249", countryName: "SD +249", countryFlag: '../assets/svg-country-flags/svg/sd.svg' },
    { countryCode: "+597", countryName: "SR +597", countryFlag: '../assets/svg-country-flags/svg/sr.svg' },
    { countryCode: "+47", countryName: "SJ +47", countryFlag: '../assets/svg-country-flags/svg/sj.svg' },
    { countryCode: "+268", countryName: "SZ +268", countryFlag: '../assets/svg-country-flags/svg/sz.svg' },
    { countryCode: "+46", countryName: "SE +46", countryFlag: '../assets/svg-country-flags/svg/se.svg' },
    { countryCode: "+41", countryName: "CH +41", countryFlag: '../assets/svg-country-flags/svg/ch.svg' },
    { countryCode: "+963", countryName: "SY +963", countryFlag: '../assets/svg-country-flags/svg/sy.svg' },
    { countryCode: "+886", countryName: "TW +886", countryFlag: '../assets/svg-country-flags/svg/tw.svg' },
    { countryCode: "+992", countryName: "TJ +992", countryFlag: '../assets/svg-country-flags/svg/tj.svg' },
    { countryCode: "+255", countryName: "TZ +255", countryFlag: '../assets/svg-country-flags/svg/tz.svg' },
    { countryCode: "+66", countryName: "TH +66", countryFlag: '../assets/svg-country-flags/svg/th.svg' },
    { countryCode: "+670", countryName: "TL +670", countryFlag: '../assets/svg-country-flags/svg/tl.svg' },
    { countryCode: "+228", countryName: "TG +228", countryFlag: '../assets/svg-country-flags/svg/tg.svg' },
    { countryCode: "+690", countryName: "TK +690", countryFlag: '../assets/svg-country-flags/svg/tk.svg' },
    { countryCode: "+676", countryName: "TO +676", countryFlag: '../assets/svg-country-flags/svg/to.svg' },
    { countryCode: "+1868", countryName: "TT +1868", countryFlag: '../assets/svg-country-flags/svg/tt.svg' },
    { countryCode: "+216", countryName: "TN +216", countryFlag: '../assets/svg-country-flags/svg/tn.svg' },
    { countryCode: "+90", countryName: "TR +90", countryFlag: '../assets/svg-country-flags/svg/tr.svg' },
    { countryCode: "+993", countryName: "TM +993", countryFlag: '../assets/svg-country-flags/svg/tm.svg' },
    { countryCode: "+1649", countryName: "TC +1649", countryFlag: '../assets/svg-country-flags/svg/tc.svg' },
    { countryCode: "+688", countryName: "TV +688", countryFlag: '../assets/svg-country-flags/svg/tv.svg' },
    { countryCode: "+256", countryName: "UG +256", countryFlag: '../assets/svg-country-flags/svg/ug.svg' },
    { countryCode: "+380", countryName: "UA +380", countryFlag: '../assets/svg-country-flags/svg/ua.svg' },
    { countryCode: "+971", countryName: "AE +971", countryFlag: '../assets/svg-country-flags/svg/ae.svg' },
    { countryCode: "+44", countryName: "GB +44", countryFlag: '../assets/svg-country-flags/svg/gb.svg' },
    { countryCode: "+1", countryName: "US +1", countryFlag: '../assets/svg-country-flags/svg/us.svg' },
    { countryCode: "+598", countryName: "UY +598", countryFlag: '../assets/svg-country-flags/svg/uy.svg' },
    { countryCode: "+998", countryName: "UZ +998", countryFlag: '../assets/svg-country-flags/svg/uz.svg' },
    { countryCode: "+678", countryName: "VU +678", countryFlag: '../assets/svg-country-flags/svg/vu.svg' },
    { countryCode: "+58", countryName: "VE +58", countryFlag: '../assets/svg-country-flags/svg/ve.svg' },
    { countryCode: "+84", countryName: "VN +84", countryFlag: '../assets/svg-country-flags/svg/vn.svg' },
    { countryCode: "+1284", countryName: "VG +1284", countryFlag: '../assets/svg-country-flags/svg/vg.svg' },
    { countryCode: "+1340", countryName: "VI +1340", countryFlag: '../assets/svg-country-flags/svg/vi.svg' },
    { countryCode: "+681", countryName: "WF +681", countryFlag: '../assets/svg-country-flags/svg/wf.svg' },
    { countryCode: "+967", countryName: "YE +967", countryFlag: '../assets/svg-country-flags/svg/ye.svg' },
    { countryCode: "+260", countryName: "ZM +260", countryFlag: '../assets/svg-country-flags/svg/zm.svg' },
    { countryCode: "+263", countryName: "ZW +263", countryFlag: '../assets/svg-country-flags/svg/zw.svg' },
  ];
}