import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from 'src/app/_services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { StorageService } from '../../_services/storage.service';
import { HttpClient } from '@angular/common/http';
import * as jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
declare var jQuery: any;
type RegistrationStep = 'registration' | 'splash' | 'videos' | 'survey' | 'score' | 'certificate';

interface VideoItem {
  _id?: string;
  id?: string;
  title: string;
  title_en?: string;
  title_ar?: string;
  duration: string;
  meta: string;
  type: 'Mandatory' | 'Bonus';
  watched: boolean;
  thumbnail: string;
  thumbnailUrl?: string;
  source: string;
  url?: string;
  videoUrl?: string;
  originalUrl?: string;
  minutesWatched?: number;
  lastPosition?: number;
  totalDuration?: number;
  status?: string;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  description?: string;
  descriptionAr?: string;
  isDescriptionExpanded?: boolean;
}

interface SurveyOption {
  label: string;
  value: string | boolean;
  correct?: boolean;
  key?: string;
  text?: string;
  textAr?: string;
  _id?: string;
  en?: string;
  an?: string;
  ar?: string;
}

interface SurveyQuestion {
  id: number | string;
  questionId: string;
  question: string;
  answerType: string;
  options: SurveyOption[];
  correctAnswer?: boolean;
  correctAnswerValue?: string; // Store the correct answer value (e.g., "B") from API response
  selected?: string;
  status?: 'correct' | 'wrong';
  _id?: string;
  en?: string;
  ar?: string;
  an?: string;
  type?: string;
}

@Component({
  selector: 'app-guest-registration',
  templateUrl: './guest-registration.component.html',
  styleUrls: ['./guest-registration.component.css']
})
export class GuestRegistrationComponent implements OnInit, OnDestroy {

  public currentStep: RegistrationStep = 'registration';
  public roles = ['Players', 'Parents', 'Teacher'];
  public selectedRole = this.roles[0];

  public genders = ['Male', 'Female'];
  public selectedGender = this.genders[0];

  public idTypes = [
    { label: 'ID_NUMBER', value: 'id' },
    { label: 'IQAMA_MUQEEM_ID', value: 'iqama' }
  ];
  public selectedIdType = this.idTypes[0].value;

  public registrationForm!: FormGroup;
  public nationalities: any[] = [];
  public participationQuestion: SurveyQuestion;
  public participationAnswer: any = '';
  public isSubmitting = false;
  currentLanguage: any = 'ar';
  public userName = '';
  public userId = '';
  public displayId: string = ''; // Store saudiId/iqamaId for display purposes
  public guestUserId: string = ''; // Store _id from createGuest API response
  public userTypeFromProfile: string = ''; // Store userType from getProfile API
  public certificateFirstName: string = ''; // Store firstName for certificate
  public certificateLastName: string = ''; // Store lastName for certificate
  @ViewChild('videoPlayer', { static: false }) videoPlayerElement!: ElementRef<HTMLVideoElement>;
  public selectedVideo: VideoItem | null = null;
  public videoPlayer: HTMLVideoElement | null = null;
  public videos: VideoItem[] = [];
  public isLoadingVideos = false;
  public isVideoLoading = false;
  public videoError: string | null = null;
  private readonly VIDEO_PROGRESS_KEY = 'guest_video_progress';
  private readonly GUEST_SESSION_KEY = 'guest_user_session';
  private readonly CERTIFICATE_DOWNLOADED_KEY = 'guest_certificate_downloaded';
  private readonly SPLASH_VIDEO_COMPLETED_KEY = 'guest_splash_video_completed';
  private readonly SPLASH_VIDEO_PROGRESS_KEY = 'guest_splash_video_progress';
  private readonly CURRENT_STEP_KEY = 'guest_current_step';
  // Splash video properties
  public splashVideoUrl: string = '';
  public splashVideoThumbnailUrl: string = '';
  public splashVideoTitle: string = '';
  public splashVideoDescription: string = '';
  public splashVideoId: string = ''; // Store splash video ID for API calls
  public isSplashVideoLoading: boolean = false;
  public splashVideoError: string | null = null;
  public isVideoPlayerLoading: boolean = false;
  public videoProgress: number = 0;
  public videoDuration: number = 0;
  public splashVideoWatched: boolean = false;
  public isSplashVideoWatched: boolean = false; // Track if user has watched splash video (from API)
  private splashVideoResponseData: any = null; // Store API response for language updates
  private hasCalledWatchVideoForSplash: boolean = false; // Track if watchVideo API has been called for splash video
  public isVideoBuffering: boolean = false; // Track if video is buffering
  private bufferingTimeout: any = null; // Timeout for buffering detection
  private hasInitialUnmute: boolean = false; // Track if we've done the initial unmute on autoplay
  private userMutedVideo: boolean = false; // Track if user has manually muted the video
  private readonly MINIMUM_WATCH_TIME = 5; // Minimum seconds to watch before allowing continue (5 seconds)
  private hasWatchedMinimumTime: boolean = false; // Track if user has watched minimum time
  @ViewChild('splashVideoPlayer', { static: false }) splashVideoPlayerElement!: ElementRef<HTMLVideoElement>;
  public splashVideoPlayer: HTMLVideoElement | null = null;
  public surveyQuestions: SurveyQuestion[] = [];
  public quizCorrectAnswersCount: number = 0;
  public quizTotalQuestionsCount: number = 0;
  public opinion = '';
  public starRating = 4;
  public areAnswersSubmitted: boolean = false;
  public isExamAlreadyTaken: boolean = false; // Track if user has already taken the exam
  private submittedAnswersSnapshot: Map<string, string> = new Map(); // Store submitted answers to detect changes
  private videoProgressInterval: any = null;
  private lastSavedPosition: number = 0;
  private hasCalledWatchVideo: boolean = false; // Track if watchVideo API has been called for current video
  private watchedVideoIds: Set<string> = new Set(); // Track which video IDs have already called watchVideo API
  private lastUpdateTime: number = 0; // Track last update time to avoid too frequent calls
  private hasCalledUpdateWatchVideoStatus: boolean = false; // Track if updateWatchVideoStatus API has been called
  private beforeUnloadHandler: (() => void) | null = null;
  private visibilityChangeHandler: (() => void) | null = null;
  private pageHideHandler: (() => void) | null = null;
  private splashVideoWasPlaying: boolean = false; // Track if splash video was playing before tab was hidden
  private regularVideoWasPlaying: boolean = false; // Track if regular video was playing before tab was hidden

  // Account Activation Modal
  public showAccountActivationModal: boolean = false;
  public showAccountCreatedModal: boolean = false;
  public accountCreatedMessage: string = '';
  private pendingPostCreateAction: 'splash' | null = null;
  public loginForm!: FormGroup;
  public showPassword: boolean = false;
  public showRegistrationPassword: boolean = false;
  public showConfirmPassword: boolean = false;
  public isLoggingIn: boolean = false;
  public sportType: string = 'football';
  public username: string = '';
  private cachedCertificateUrl: string = ''; // Cache the certificate URL for one-click download
  private cachedCertificateLang: string = ''; // Store the language used when caching the certificate URL
  private isGeneratingCertificate: boolean = false; // Track if certificate is being generated
  private certificateGenerationPromise: Promise<string> | null = null; // Promise for certificate generation

  constructor(
    public translate: TranslateService,
    private fb: FormBuilder,
    public api: AuthService,
    private toastr: ToastrService,
    private route: ActivatedRoute,
    private router: Router,
    private storageService: StorageService,
    private cdr: ChangeDetectorRef,
    private http: HttpClient
  ) {
    this.participationQuestion = this.getFallbackParticipationQuestion();
    this.surveyQuestions = []; // Initialize empty - questions will be loaded from API
  }

  ngOnInit(): void {
    // Subscribe to language changes from TranslateService to update questions immediately
    this.translate.onLangChange.subscribe((event: any) => {
      // Update current language
      this.currentLanguage = event.lang || this.translate.currentLang || 'ar';
      // Update questions and options immediately when language changes
      if (this.currentStep === 'survey' && this.surveyQuestions.length > 0) {
        this.updateQuestionsLanguage();
      }
      // Force change detection for certificate when language changes
      // This ensures certificate content updates immediately when language changes from top nav
      if (this.currentStep === 'certificate') {
        this.cdr.detectChanges();
      }
      // Update splash video title and description when language changes
      if (this.currentStep === 'splash' && this.splashVideoUrl) {
        this.updateSplashVideoLanguage();
      }
    });
    this.sportType = this.storageService.getItem('type') || 'football';

    // Load firstName and lastName from localStorage on component initialization
    const storedFirstName = localStorage.getItem('guest_firstName');
    const storedLastName = localStorage.getItem('guest_lastName');

    if (storedFirstName) {
      this.certificateFirstName = storedFirstName;
    }
    if (storedLastName) {
      this.certificateLastName = storedLastName;
    }

    // Initialize language and direction
    const savedLang = this.storageService.getItem('lang') || this.api.currentLanguage || 'ar';
    this.currentLanguage = savedLang;

    this.translate.use(savedLang);

    // Set direction and class immediately
    setTimeout(() => {
      const rootDiv = document.querySelector('.d-flex.flex-row.bg-surface-secondary');
      if (rootDiv) {
        rootDiv.setAttribute('dir', savedLang === 'ar' ? 'rtl' : 'ltr');
        if (savedLang === 'ar') {
          rootDiv.classList.add('rtl-mode');
        } else {
          rootDiv.classList.remove('rtl-mode');
        }
      }
      if (savedLang === 'ar') {
        document.body.classList.add('rtl-mode');
      } else {
        document.body.classList.remove('rtl-mode');
      }
    }, 0);

    this.api.changeLanguage(savedLang);

    this.initRegistrationForm();
    this.initLoginForm();
    this.loadNationalities();
    this.fetchQuestions();
    this.loadVideoProgress();

    // Add event listeners for tab close/visibility change to save video progress
    this.setupTabCloseHandlers();

    // Read step from route parameter (URL-based routing)
    this.route.params.subscribe(params => {
      const stepFromUrl = params['step'] as RegistrationStep;
      if (stepFromUrl && ['registration', 'splash', 'videos', 'survey', 'score', 'certificate'].includes(stepFromUrl)) {
        // Step is in URL, use it (don't navigate again to avoid loop)
        this.currentStep = stepFromUrl;
        this.saveCurrentStep(); // Also save to localStorage as backup

        // Load step-specific data if needed (after session is checked)
        setTimeout(() => {
          if (stepFromUrl === 'videos' && this.videos.length === 0 && this.guestUserId) {
            this.fetchVideos();
          } else if (stepFromUrl === 'survey' && (!this.surveyQuestions || this.surveyQuestions.length === 0)) {
            this.fetchQuizQuestions();
            this.checkIfExamAlreadyTaken();
          } else if (stepFromUrl === 'certificate') {
            this.loadCertificateData();
            const userId = this.guestUserId || this.userId;
            if (userId) {
              const params = { userId: userId };
              this.api.getData(this.api.apiUrl.getQuizAns, params).subscribe({
                next: (response: any) => {
                  const checkUser = response?.data?.checkUser;
                  if (checkUser) {
                    this.loadQuizResultsForCertificate(checkUser, response.data);
                  }
                },
                error: (error) => {
                  console.error('Error loading quiz results for certificate:', error);
                }
              });
            }
          }
        }, 500);
      } else if (!stepFromUrl && this.currentStep && this.currentStep !== 'registration') {
        // No step in URL but we're not on registration - add it to URL (only if we have a session)
        if (this.guestUserId || this.userId) {
          this.navigateToStep(this.currentStep, { replaceUrl: true });
        }
      }
    });

    // Check for step query parameter (from login - legacy support)
    this.route.queryParams.subscribe(params => {
      // If loggedIn=true is in URL, verify user is actually logged in
      if (params['loggedIn'] === 'true' || params['loggedIn'] === true) {
        // Check if user has valid session (from login or existing guest session)
        const loginUserId = sessionStorage.getItem('guest_login_userId');
        const session = this.storageService.getGuestSession();

        // If no login session and no guest session, user has logged out - redirect to welcome
        if (!loginUserId && !session) {
          this.router.navigate(['/welcome']);
          return;
        }
      }

      // If step is in query params but not in route params, navigate to route-based URL
      if (params['step'] && !this.route.snapshot.params['step']) {
        const step = params['step'] as RegistrationStep;
        if (['registration', 'splash', 'videos', 'survey', 'score', 'certificate'].includes(step)) {
          this.navigateToStep(step, { replaceUrl: true });
          return;
        }
      }

      // If step is in query params, prioritize it (from login)
      if (params['step'] && ['registration', 'splash', 'videos', 'survey', 'score', 'certificate'].includes(params['step'])) {
        const stepFromQuery = params['step'] as RegistrationStep;
        // If coming from login with step parameter, check for existing session
        this.checkExistingGuestSession();
        // Navigate to the step from query params (this will override any splash check)
        if (!this.route.snapshot.params['step']) {
          this.navigateToStep(stepFromQuery, { replaceUrl: true });
        }
      } else {
        this.checkExistingGuestSession();
      }
    });
  }

  private setupTabCloseHandlers(): void {
    // Bind handlers to preserve 'this' context
    this.beforeUnloadHandler = () => {
      // Save progress synchronously before page unloads
      this.saveVideoProgressOnTabClose();
      this.saveSplashVideoProgress();
    };
    this.visibilityChangeHandler = () => {
      if (document.hidden) {
        // Tab is hidden - pause videos and save progress immediately
        // Pause splash video if it's playing
        if (this.splashVideoPlayer && !this.splashVideoPlayer.paused) {
          this.splashVideoWasPlaying = true;
          this.splashVideoPlayer.pause();
          console.log('Splash video paused - tab hidden');
        } else {
          this.splashVideoWasPlaying = false;
        }

        // Pause regular video if it's playing
        const regularVideo = this.videoPlayerElement?.nativeElement || this.videoPlayer;
        if (regularVideo && !regularVideo.paused) {
          this.regularVideoWasPlaying = true;
          regularVideo.pause();
          console.log('Regular video paused - tab hidden');
        } else {
          this.regularVideoWasPlaying = false;
        }

        // Save progress immediately
        this.saveVideoProgressOnTabClose();
        this.saveSplashVideoProgress();
      } else {
        // Tab is visible again - resume videos if they were playing before
        // Resume splash video if it was playing before tab was hidden
        if (this.splashVideoWasPlaying && this.splashVideoPlayer && this.splashVideoPlayer.paused) {
          const playPromise = this.splashVideoPlayer.play();
          if (playPromise !== undefined) {
            playPromise.then(() => {
              console.log('Splash video resumed - tab visible');
            }).catch((error) => {
              console.log('Could not resume splash video:', error);
              // If autoplay is blocked, user will need to manually play
            });
          }
          this.splashVideoWasPlaying = false;
        }

        // Resume regular video if it was playing before tab was hidden
        if (this.regularVideoWasPlaying) {
          const regularVideo = this.videoPlayerElement?.nativeElement || this.videoPlayer;
          if (regularVideo && regularVideo.paused) {
            const playPromise = regularVideo.play();
            if (playPromise !== undefined) {
              playPromise.then(() => {
                console.log('Regular video resumed - tab visible');
              }).catch((error) => {
                console.log('Could not resume regular video:', error);
                // If autoplay is blocked, user will need to manually play
              });
            }
          }
          this.regularVideoWasPlaying = false;
        }
      }
    };
    this.pageHideHandler = () => {
      // Page is being hidden (more reliable for mobile) - pause videos and save progress
      // Pause splash video if it's playing
      if (this.splashVideoPlayer && !this.splashVideoPlayer.paused) {
        this.splashVideoWasPlaying = true;
        this.splashVideoPlayer.pause();
        console.log('Splash video paused - page hidden');
      }

      // Pause regular video if it's playing
      const regularVideo = this.videoPlayerElement?.nativeElement || this.videoPlayer;
      if (regularVideo && !regularVideo.paused) {
        this.regularVideoWasPlaying = true;
        regularVideo.pause();
        console.log('Regular video paused - page hidden');
      }

      // Save progress when page is being hidden
      this.saveVideoProgressOnTabClose();
      this.saveSplashVideoProgress();
    };

    // Handle beforeunload (tab close/refresh)
    window.addEventListener('beforeunload', this.beforeUnloadHandler);

    // Handle visibility change (tab switch, minimize, etc.)
    document.addEventListener('visibilitychange', this.visibilityChangeHandler);

    // Handle pagehide (more reliable for mobile browsers)
    window.addEventListener('pagehide', this.pageHideHandler);
  }

  private saveVideoProgressOnTabClose(): void {
    // Save progress for currently playing video
    if (this.selectedVideo && this.videoPlayer) {
      const currentTime = this.videoPlayer.currentTime;
      const duration = this.videoPlayer.duration;

      // Update video progress
      this.selectedVideo.lastPosition = currentTime;
      this.selectedVideo.totalDuration = duration;
      this.selectedVideo.minutesWatched = Math.floor(currentTime / 60);

      // Save to localStorage immediately (synchronous)
      this.saveVideoProgress(this.selectedVideo);

      // Try to call API (may not complete if tab is closing, but localStorage will have it)
      try {
        this.callUpdateWatchVideoAPI();
      } catch (error) {
        // Ignore errors during tab close
        console.log('Could not update API on tab close, but progress saved to localStorage');
      }
    }
  }

  private checkExistingGuestSession(): void {
    try {
      // First check if user came from login (has sessionStorage data)
      const loginUserId = sessionStorage.getItem('guest_login_userId');
      const loginUserName = sessionStorage.getItem('guest_login_userName');
      const loginUserType = sessionStorage.getItem('guest_login_userType');

      if (loginUserId) {
        // User logged in fresh - clear old cached data to ensure fresh data from API
        // Clear old video progress cache to prevent showing stale data
        localStorage.removeItem(this.VIDEO_PROGRESS_KEY);

        // Clear old guest session to start fresh
        this.storageService.removeGuestSession();

        // User logged in, use their ID as guestUserId
        this.guestUserId = loginUserId;
        // Get display ID from sessionStorage (the ID number entered in login form)
        const loginDisplayId = sessionStorage.getItem('guest_login_displayId');
        this.displayId = loginDisplayId || '';
        this.userId = loginUserId;
        this.userName = loginUserName || 'User';
        // Store userType from getProfile API
        this.userTypeFromProfile = loginUserType || '';

        // Set selectedRole from userTypeFromProfile
        if (this.userTypeFromProfile === 'teacher') {
          this.selectedRole = 'Teacher';
        } else if (this.userTypeFromProfile === 'parent') {
          this.selectedRole = 'Parents';
        } else {
          this.selectedRole = 'Players';
        }

        // Try to get gender from sessionStorage if available
        const loginGender = sessionStorage.getItem('guest_login_gender');
        if (loginGender) {
          if (loginGender === 'girl' || loginGender === 'female') {
            this.selectedGender = 'Female';
          } else {
            this.selectedGender = 'Male';
          }
        }

        // Determine if it's saudiId (starts with 1) or iqamaId (starts with 2)
        if (loginDisplayId) {
          if (loginDisplayId.startsWith('1')) {
            this.selectedIdType = 'id';
          } else if (loginDisplayId.startsWith('2')) {
            this.selectedIdType = 'iqama';
          }
        }

        // Check if certificate is watched - if true, go directly to certificate screen
        const isCertificateWatched = sessionStorage.getItem('guest_isCertificateWatched') === 'true';
        if (isCertificateWatched) {
          // Save to localStorage for persistence
          this.saveGuestSession();
          // Navigate directly to certificate screen
          this.navigateToStep('certificate');
          this.loadCertificateData();
          // Clear sessionStorage after using the data
          sessionStorage.removeItem('guest_login_userId');
          sessionStorage.removeItem('guest_login_userName');
          sessionStorage.removeItem('guest_login_userType');
          sessionStorage.removeItem('guest_login_gender');
          sessionStorage.removeItem('guest_login_displayId');
          sessionStorage.removeItem('guest_isCertificateWatched');
          console.log('Certificate already watched - navigating to certificate screen');
          return;
        }

        // Save to localStorage for persistence
        this.saveGuestSession();

        // Check if user should go to a specific step (from URL, saved step, or logout step)
        const stepFromUrl = this.route.snapshot.params['step'] as RegistrationStep;
        const savedStep = this.getSavedCurrentStep();

        // Check for step saved before logout (using displayId from login)
        let logoutStep: RegistrationStep | null = null;
        if (loginDisplayId) {
          const logoutStepKey = `guest_logout_step_${loginDisplayId}`;
          const savedLogoutStep = localStorage.getItem(logoutStepKey);
          if (savedLogoutStep && ['registration', 'splash', 'videos', 'survey', 'score', 'certificate'].includes(savedLogoutStep)) {
            logoutStep = savedLogoutStep as RegistrationStep;
            console.log('Found step from logout:', logoutStep, 'for displayId:', loginDisplayId);
            // Clear the logout step key after using it
            localStorage.removeItem(logoutStepKey);
          }
        }

        // Prioritize: URL > logout step > saved step
        const stepToRestore = stepFromUrl || logoutStep || savedStep;

        // If user should go to videos, survey, certificate, or score, skip splash check
        if (stepToRestore && ['videos', 'survey', 'certificate', 'score'].includes(stepToRestore)) {
          console.log('User logged in - restoring step:', stepToRestore, '(from:', stepFromUrl ? 'URL' : logoutStep ? 'logout' : 'saved', ')');
          if (!stepFromUrl) {
            this.navigateToStep(stepToRestore, { replaceUrl: true });
          } else {
            this.currentStep = stepToRestore;
            this.saveCurrentStep();
          }

          // Load step-specific data
          if (stepToRestore === 'videos') {
            this.fetchVideos();
          } else if (stepToRestore === 'survey') {
            if (!this.surveyQuestions || this.surveyQuestions.length === 0) {
              this.fetchQuizQuestions();
            }
            this.checkIfExamAlreadyTaken();
          } else if (stepToRestore === 'certificate') {
            this.loadCertificateData();
            const userId = this.guestUserId || this.userId;
            if (userId) {
              const params = { userId: userId };
              this.api.getData(this.api.apiUrl.getQuizAns, params).subscribe({
                next: (response: any) => {
                  const checkUser = response?.data?.checkUser;
                  if (checkUser) {
                    this.loadQuizResultsForCertificate(checkUser, response.data);
                  }
                },
                error: (error) => {
                  console.error('Error loading quiz results for certificate:', error);
                }
              });
            }
          } else if (stepToRestore === 'score') {
            // Score step should already have data from survey submission
            // If needed, we can reload it here
          }
          return;
        }

        // No specific step to restore - check splash video status
        // Check if splash video is watched via API first
        // Use API to check if user has already watched the splash video
        this.checkSplashVideoWatchedStatus(() => {
          // Callback after API check completes
          if (!this.isSplashVideoWatched) {
            // Splash video not watched, show splash screen
            // Pass false - this is login, not registration (don't call watchVideo API)
            this.fetchSplashVideo(false);
            return;
          }

          // Splash video already watched, proceed to videos section
          this.checkQuizCompletionAndRedirect();
        });

        // Clear sessionStorage after using the data
        sessionStorage.removeItem('guest_login_userId');
        sessionStorage.removeItem('guest_login_userName');
        sessionStorage.removeItem('guest_login_userType');
        sessionStorage.removeItem('guest_login_gender');
        sessionStorage.removeItem('guest_login_displayId');
        sessionStorage.removeItem('guest_isCertificateWatched');

        console.log('Guest session created from login (fresh):', this.guestUserId, 'userType:', this.userTypeFromProfile, 'selectedRole:', this.selectedRole, 'selectedGender:', this.selectedGender);
        return;
      }

      // Otherwise check for existing guest session (from cookies or localStorage)
      const session = this.storageService.getGuestSession();
      if (session) {
        if (session.guestUserId && session.guestUserId.trim() !== '') {
          // Restore guest session
          this.guestUserId = session.guestUserId;
          // Restore displayId - prioritize saudiId/iqamaId from session, then displayId, then userId (if not MongoDB _id)
          const isMongoObjectId = (id: string) => id && /^[0-9a-fA-F]{24}$/.test(id);
          // Use saudiId if available, otherwise iqamaId, otherwise displayId, otherwise userId (if not MongoDB _id)
          this.displayId = session.saudiId || session.iqamaId || session.displayId || (session.userId && !isMongoObjectId(session.userId) ? session.userId : '');
          this.userId = session.userId || session.guestUserId;
          this.userName = session.userName || '';
          // Restore firstName and lastName from session
          if (session.firstName) {
            this.certificateFirstName = session.firstName;
            if (this.registrationForm) {
              this.registrationForm.patchValue({ firstName: session.firstName });
            }
            // Also store in localStorage
            localStorage.setItem('guest_firstName', session.firstName);
          }
          if (session.lastName) {
            this.certificateLastName = session.lastName;
            if (this.registrationForm) {
              this.registrationForm.patchValue({ lastName: session.lastName });
            }
            // Also store in localStorage
            localStorage.setItem('guest_lastName', session.lastName);
          }

          // Also check localStorage as fallback
          if (!this.certificateFirstName) {
            const storedFirstName = localStorage.getItem('guest_firstName');
            if (storedFirstName && storedFirstName.trim() !== '') {
              this.certificateFirstName = storedFirstName;
              if (this.registrationForm) {
                this.registrationForm.patchValue({ firstName: storedFirstName });
              }
            }
          }
          if (!this.certificateLastName) {
            const storedLastName = localStorage.getItem('guest_lastName');
            if (storedLastName && storedLastName.trim() !== '') {
              this.certificateLastName = storedLastName;
              if (this.registrationForm) {
                this.registrationForm.patchValue({ lastName: storedLastName });
              }
            }
          }
          // Restore selected role - prioritize userTypeFromProfile if available
          if (session.userTypeFromProfile) {
            this.userTypeFromProfile = session.userTypeFromProfile;
            // Set selectedRole from userTypeFromProfile
            if (this.userTypeFromProfile === 'teacher') {
              this.selectedRole = 'Teacher';
            } else if (this.userTypeFromProfile === 'parent') {
              this.selectedRole = 'Parents';
            } else {
              this.selectedRole = 'Players';
            }
          } else if (session.selectedRole) {
            this.selectedRole = session.selectedRole;
          }

          // Restore selectedGender if available
          if (session.selectedGender) {
            this.selectedGender = session.selectedGender;
          }

          // Restore selectedIdType if available
          if (session.selectedIdType) {
            this.selectedIdType = session.selectedIdType;
          }

          // Check if user was on a specific page before refresh - restore from URL if available, otherwise from localStorage
          const stepFromUrl = this.route.snapshot.params['step'] as RegistrationStep;
          const savedStep = stepFromUrl || this.getSavedCurrentStep();

          if (savedStep === 'survey') {
            // User was on survey page, restore it
            console.log('Restoring survey page from saved step (refresh/restore session)');
            if (!stepFromUrl) {
              this.navigateToStep('survey', { replaceUrl: true });
            } else {
              this.currentStep = 'survey';
              this.saveCurrentStep();
            }
            // Fetch questions if not already loaded
            if (!this.surveyQuestions || this.surveyQuestions.length === 0) {
              this.fetchQuizQuestions();
            }
            // Check if exam is already taken
            this.checkIfExamAlreadyTaken();
            return;
          } else if (savedStep && ['videos', 'certificate', 'score'].includes(savedStep)) {
            // User was on videos, certificate, or score page - restore it
            console.log('Restoring page from saved step (refresh/restore session):', savedStep);
            if (!stepFromUrl) {
              this.navigateToStep(savedStep, { replaceUrl: true });
            } else {
              this.currentStep = savedStep;
              this.saveCurrentStep();
            }

            // Load step-specific data
            if (savedStep === 'videos') {
              this.fetchVideos();
            } else if (savedStep === 'certificate') {
              this.loadCertificateData();
            }
            return;
          }

          // Check if splash video is watched via API first
          // Use API to check if user has already watched the splash video
          this.checkSplashVideoWatchedStatus(() => {
            // Callback after API check completes
            if (!this.isSplashVideoWatched) {
              // Splash video not watched, show splash screen
              // Pass false - this is refresh/restore session, not registration (don't call watchVideo API)
              this.fetchSplashVideo(false);
              return;
            }

            // Splash video already watched, proceed to videos section
            this.checkQuizCompletionAndRedirect();
          });

          console.log('Guest session restored:', this.guestUserId, 'userType:', this.userTypeFromProfile);
        }
      }
    } catch (error) {
      console.error('Error loading guest session:', error);
    }
  }

  private saveGuestSession(): void {
    try {
      // Get saudiId and iqamaId from form if available, otherwise use displayId
      const formSaudiId = this.registrationForm?.value?.saudiId || '';
      const formIqamaId = this.registrationForm?.value?.iqamaId || '';

      // Determine saudiId and iqamaId based on selectedIdType and displayId
      let saudiId = formSaudiId;
      let iqamaId = formIqamaId;

      // If form values are not available but displayId is, set based on selectedIdType
      if (!saudiId && !iqamaId && this.displayId) {
        if (this.selectedIdType === 'id') {
          saudiId = this.displayId;
        } else if (this.selectedIdType === 'iqama') {
          iqamaId = this.displayId;
        }
      }

      const session = {
        guestUserId: this.guestUserId,
        userId: this.userId,
        displayId: this.displayId, // Save display ID (saudiId/iqamaId) separately
        saudiId: saudiId, // Save saudiId explicitly
        iqamaId: iqamaId, // Save iqamaId explicitly
        selectedIdType: this.selectedIdType, // Save which ID type was selected
        userName: this.userName,
        firstName: this.certificateFirstName || (this.registrationForm?.value?.firstName || '').trim(), // Save firstName
        lastName: this.certificateLastName || (this.registrationForm?.value?.lastName || '').trim(), // Save lastName
        selectedRole: this.selectedRole, // Save selected role for userType
        selectedGender: this.selectedGender, // Save selected gender for certificate
        userTypeFromProfile: this.userTypeFromProfile, // Save userType from getProfile API
        timestamp: Date.now()
      };
      this.storageService.saveGuestSession(session);
    } catch (error) {
      console.error('Error saving guest session:', error);
    }
  }

  // Navigate to a specific step and update URL
  private navigateToStep(step: RegistrationStep, options?: { replaceUrl?: boolean, skipLocationChange?: boolean }): void {
    this.currentStep = step;
    this.saveCurrentStep(); // Save to localStorage as backup

    // Update URL with step parameter
    const navigationExtras: any = {};
    if (options?.replaceUrl) {
      navigationExtras.replaceUrl = true;
    }
    if (options?.skipLocationChange) {
      navigationExtras.skipLocationChange = true;
    }

    this.router.navigate(['/guestRegistration', step], navigationExtras).catch(err => {
      console.error('Navigation error:', err);
    });
  }

  // Save current step to localStorage
  private saveCurrentStep(): void {
    const userId = this.guestUserId || this.userId;
    if (userId && this.currentStep) {
      localStorage.setItem(`${this.CURRENT_STEP_KEY}_${userId}`, this.currentStep);
      console.log('Current step saved:', this.currentStep);
    }
  }

  // Get saved current step from localStorage
  private getSavedCurrentStep(): RegistrationStep | null {
    const userId = this.guestUserId || this.userId;
    if (!userId) {
      return null;
    }
    const savedStep = localStorage.getItem(`${this.CURRENT_STEP_KEY}_${userId}`);
    if (savedStep && ['registration', 'splash', 'videos', 'survey', 'score', 'certificate'].includes(savedStep)) {
      return savedStep as RegistrationStep;
    }
    return null;
  }

  // Clear saved current step
  private clearSavedCurrentStep(): void {
    const userId = this.guestUserId || this.userId;
    if (userId) {
      localStorage.removeItem(`${this.CURRENT_STEP_KEY}_${userId}`);
    }
  }

  private clearGuestSession(): void {
    try {
      // Save splash video progress before clearing
      this.saveSplashVideoProgress();

      // Clear splash video completed flag
      this.clearSplashVideoCompleted();

      // Clear localStorage and cookies
      this.storageService.removeGuestSession();
      localStorage.removeItem(this.VIDEO_PROGRESS_KEY);

      // Clear sessionStorage
      sessionStorage.removeItem('guest_login_userId');
      sessionStorage.removeItem('guest_login_userName');

      // Clear all localStorage items related to guest (if any)
      // But preserve splash video progress and logout step (so it can be restored on login)
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('guest_') || key.startsWith('GUEST_'))) {
          // Don't remove splash video progress - it should persist
          // Don't remove logout step - it should persist for login restoration
          if (!key.includes('splash_video_progress') && !key.includes('logout_step')) {
            keysToRemove.push(key);
          }
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));

      // Reset component state
      this.guestUserId = '';
      this.userId = '25684562';
      this.userName = 'Ahmed';
      this.currentStep = 'registration';
      this.videos = [];
    } catch (error) {
      console.error('Error clearing guest session:', error);
    }
  }

  public logoutGuest(): void {
    // Save current step before clearing session (using displayId so it can be restored after login)
    const displayId = this.displayId || this.getPrimaryIdValue();
    if (displayId && this.currentStep && this.currentStep !== 'registration') {
      // Save step using displayId (saudiId/iqamaId) so it persists across logout/login
      localStorage.setItem(`guest_logout_step_${displayId}`, this.currentStep);
      console.log('Saved step before logout:', this.currentStep, 'for displayId:', displayId);
    }

    this.clearGuestSession();
    this.toastr.success('Guest session cleared successfully');
    // Navigate to welcome page
    this.router.navigate(['/welcome']);
  }

  public selectRole(role: string): void {
    this.selectedRole = role;
    this.participationAnswer = '';

    // For Parents role, set a default gender internally (for certificate compatibility)
    // but it won't be shown in the UI (gender section is hidden)
    if (role === 'Parents') {
      // Set default gender internally for certificate generation (not shown to user)
      if (!this.selectedGender) {
        this.selectedGender = this.genders[0]; // Default to first gender for certificate
      }
    } else if (!this.selectedGender) {
      // If switching from Parents to another role and no gender is selected, set default
      this.selectedGender = this.genders[0];
    }

    this.fetchQuestions();
  }

  public selectGender(gender: string): void {
    this.selectedGender = gender;
  }

  public selectParticipationOption(value: any): void {
    this.participationAnswer = value;
    if (this.participationQuestion) {
      this.participationQuestion.selected = value;
      this.participationQuestion.status = this.resolveAnswerCorrectness(
        this.participationQuestion,
        this.findOptionByValue(this.participationQuestion, value),
        value
      )
        ? 'correct'
        : 'wrong';
    }
  }

  public selectIdType(type: string): void {
    this.selectedIdType = type;
    this.registrationForm.patchValue({ idType: type });
    this.handleIdFieldValidation();
  }

  public startVideoFlow(): void {
    if (this.isSubmitting) {
      return;
    }
    // Clear any existing toasts before showing new ones
    this.toastr.clear();
    if (!this.api.isFormValid(this.registrationForm)) {
      this.toastr.error(this.translate.instant('GUEST_REGISTRATION.FILL_ALL_REQUIRED_FIELDS') || 'Please fill all required fields');
      return;
    }
    this.isSubmitting = true;
    // Clear userTypeFromProfile for new registrations - use selectedRole instead
    this.userTypeFromProfile = '';
    const payload = this.buildGuestPayload(false);
    this.api.postData(this.api.apiUrl.createGuest, payload).subscribe({
      next: (response: any) => {
        this.isSubmitting = false;
        // Combine firstName, middleName, and lastName for userName
        const firstName = this.registrationForm.value.firstName || '';
        const middleName = this.registrationForm.value.middleName || '';
        const lastName = this.registrationForm.value.lastName || '';
        this.userName = [firstName, middleName, lastName].filter(name => name.trim()).join(' ') || firstName || '';
        // Store firstName and lastName separately for certificate
        this.certificateFirstName = firstName.trim();
        this.certificateLastName = lastName.trim();
        localStorage.setItem('guest_login_users', firstName + ' ' + lastName);
        // Store firstName and lastName in localStorage
        if (this.certificateFirstName) {
          localStorage.setItem('guest_firstName', this.certificateFirstName);
        }
        if (this.certificateLastName) {
          localStorage.setItem('guest_lastName', this.certificateLastName);
        }
        // Store the ID number for display purposes
        this.displayId = this.getPrimaryIdValue();
        this.userId = this.getPrimaryIdValue();

        // Store the _id from createGuest API response as guestUserId
        // This _id should be used for getVideoByUserId API, not the ID number
        // Response structure: response.data.created._id
        if (response && response.data) {
          if (response.data.created && response.data.created._id) {
            this.guestUserId = response.data.created._id;
          } else if (response.data._id) {
            this.guestUserId = response.data._id;
          } else if (response.data.id) {
            this.guestUserId = response.data.id;
          }
        } else if (response && response._id) {
          this.guestUserId = response._id;
        }

        // Log for debugging
        if (this.guestUserId) {
          console.log('Guest User ID stored:', this.guestUserId);
          // Save guest session to localStorage for persistence
          this.saveGuestSession();
        } else {
          console.warn('Failed to extract guestUserId from createGuest response:', response);
        }

        // Show success message after account creation (from API if available)
        const currentLang = this.getCurrentLanguage();
        const apiMessage = currentLang === 'ar'
          ? (response?.message?.ar || response?.messageAr)
          : (response?.message?.en || response?.messageEn);
        const successMessage = apiMessage || this.translate.instant('GUEST_REGISTRATION.ACCOUNT_CREATED_SUCCESS');
        this.accountCreatedMessage = successMessage;
        this.showAccountCreatedModal = true;
        // After account creation, always proceed with splash/video flow
        this.pendingPostCreateAction = 'splash';
      },
      error: (error) => {
        this.isSubmitting = false;
        // Clear any existing toasts to prevent duplicate messages (interceptor may have already shown one)
        this.toastr.clear();

        // Check if error is about duplicate ID
        const errorMessage = error?.error?.message?.en || error?.error?.message?.ar || error?.error?.message || error?.message || '';
        const currentLang = this.getCurrentLanguage();

        // Filter out gender error if role is Parent
        const isGenderError = errorMessage.toLowerCase().includes('gender') ||
          errorMessage.toLowerCase().includes('الجنس') ||
          errorMessage.toLowerCase().includes('النوع');
        if (isGenderError && this.selectedRole === 'Parents') {
          // Skip showing gender error for Parents - it's not required
          console.log('Gender error filtered out for Parent role');
          return;
        }

        if (errorMessage.toLowerCase().includes('already exists') ||
          errorMessage.toLowerCase().includes('duplicate') ||
          errorMessage.toLowerCase().includes('موجود بالفعل') ||
          error?.error?.code === 'DUPLICATE_ID' ||
          error?.status === 409) {
          // Only show translated message based on current language
          const translatedMessage = this.translate.instant('GUEST_REGISTRATION.ID_ALREADY_EXISTS');
          this.toastr.error(translatedMessage || (currentLang === 'ar' ? 'رقم الهوية موجود بالفعل' : 'ID number already exists'));
        } else {
          // For other errors, use languages-specific message from API or fallback
          let message = '';
          if (currentLang === 'ar' && error?.error?.message?.ar) {
            message = error.error.message.ar;
          } else if (currentLang === 'en' && error?.error?.message?.en) {
            message = error.error.message.en;
          } else {
            message = errorMessage || (currentLang === 'ar' ? 'تعذر الإرسال' : 'Unable to submit');
          }
          this.toastr.error(message);
        }
      }
    });
  }

  /** Navigate to /sportType when user skips registration (first step). Does not affect existing flow. */
  public onSkipRegistration(): void {
    this.router.navigate(['/sportType']);
  }

  public closeAccountActivationModal(): void {
    this.showAccountActivationModal = false;
    this.loginForm.reset();
    this.showPassword = false;
  }

  public closeAccountCreatedModal(): void {
    this.showAccountCreatedModal = false;
  }

  public onAccountCreatedConfirmed(): void {
    // Close modal
    this.showAccountCreatedModal = false;

    // Capture and reset pending action
    const action = this.pendingPostCreateAction;
    this.pendingPostCreateAction = null;

    // Decide next step based on pending action
    if (action === 'splash') {
      // Proceed with existing splash/video flow
      this.fetchSplashVideo(true);
    }
  }

  public togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  public toggleRegistrationPasswordVisibility(): void {
    this.showRegistrationPassword = !this.showRegistrationPassword;
  }

  public toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  public onLogin(): void {
    if (this.isLoggingIn) {
      return;
    }
    // Clear any existing toasts before showing new ones
    this.toastr.clear();
    if (!this.api.isFormValid(this.loginForm)) {
      this.toastr.error(this.translate.instant('GUEST_REGISTRATION.FILL_ALL_REQUIRED_FIELDS') || 'Please fill all required fields');
      return;
    }

    this.isLoggingIn = true;
    const lang = this.getCurrentLanguage();
    const payload = {
      lang: lang,
      id: this.loginForm.value.id,
      password: this.loginForm.value.password
    };

    this.api.postData(this.api.apiUrl.getGuestProfile, payload).subscribe({
      next: (response: any) => {
        this.isLoggingIn = false;
        // Store the ID from login form for display
        this.displayId = this.loginForm.value.id || '';
        this.closeAccountActivationModal();

        // Extract userType and gender from getGuestProfile response
        const checkUser = response?.data?.checkUser || response?.data || response;
        const userType = checkUser?.type || checkUser?.userType || response?.data?.type || response?.data?.userType || 'player';
        const gender = checkUser?.gender || response?.data?.gender || 'boy';
        const isCertificateWatched = checkUser?.isCertificateWatched || response?.data?.isCertificateWatched || false;
        const coursesHiddenFromProfile =
          checkUser?.courseshidden === true ||
          response?.data?.checkUser?.courseshidden === true ||
          response?.data?.courseshidden === true;

        // Map userType to selectedRole
        if (userType === 'teacher') {
          this.selectedRole = 'Teacher';
        } else if (userType === 'parent') {
          this.selectedRole = 'Parents';
        } else {
          this.selectedRole = 'Players';
        }

        // Map gender to selectedGender
        if (gender === 'girl' || gender === 'female') {
          this.selectedGender = 'Female';
        } else {
          this.selectedGender = 'Male';
        }

        // Store userType from profile for API calls
        this.userTypeFromProfile = userType;

        // Store isCertificateWatched in sessionStorage for later use
        if (isCertificateWatched) {
          sessionStorage.setItem('guest_isCertificateWatched', 'true');
        }

        console.log('Profile data extracted - userType:', userType, 'gender:', gender, 'selectedRole:', this.selectedRole, 'selectedGender:', this.selectedGender, 'isCertificateWatched:', isCertificateWatched);
        console.log('Profile data courseshidden:', coursesHiddenFromProfile);

        // Persist courseshidden flag globally for this guest session
        this.storageService.setItem('guest_coursesHidden', coursesHiddenFromProfile ? 'true' : 'false');

        // If courses are hidden for this guest user, show videos page with "no courses" state
        if (coursesHiddenFromProfile) {
          // Use profile _id as guestUserId if available
          const profileId = checkUser?._id || response?.data?._id || response?._id;
          if (profileId) {
            this.guestUserId = profileId;
            this.saveGuestSession();
          }

          // No courses: ensure courses flag is false and navigate to videos page
          this.videos = [];
          this.updateCoursesAvailabilityFlag();
          this.navigateToStep('videos');
          return;
        }

        // If certificate is already watched, navigate directly to certificate screen
        if (isCertificateWatched) {
          // Store basic user info for certificate
          const firstName = this.registrationForm.value.firstName || '';
          const middleName = this.registrationForm.value.middleName || '';
          const lastName = this.registrationForm.value.lastName || '';
          this.userName = [firstName, middleName, lastName].filter(name => name.trim()).join(' ') || firstName || '';
          this.certificateFirstName = firstName.trim();
          this.certificateLastName = lastName.trim();
          this.displayId = this.getPrimaryIdValue();
          this.userId = this.getPrimaryIdValue();

          // Store firstName and lastName in localStorage
          if (this.certificateFirstName) {
            localStorage.setItem('guest_firstName', this.certificateFirstName);
          }
          if (this.certificateLastName) {
            localStorage.setItem('guest_lastName', this.certificateLastName);
          }

          // Try to get guestUserId from existing session or use userId
          const session = this.storageService.getGuestSession();
          if (session && session.guestUserId) {
            this.guestUserId = session.guestUserId;
          } else {
            // Use userId as guestUserId if no session exists
            this.guestUserId = this.userId;
          }

          // Save session
          this.saveGuestSession();

          // Navigate to certificate screen
          this.navigateToStep('certificate');
          this.loadCertificateData();
          this.closeAccountActivationModal();
          return;
        }

        // If login successful, proceed with guest creation
        this.isSubmitting = true;
        const guestPayload = this.buildGuestPayload(false);
        this.api.postData(this.api.apiUrl.createGuest, guestPayload).subscribe({
          next: (guestResponse: any) => {
            this.isSubmitting = false;
            // Combine firstName, middleName, and lastName for userName
            const firstName = this.registrationForm.value.firstName || '';
            const middleName = this.registrationForm.value.middleName || '';
            const lastName = this.registrationForm.value.lastName || '';
            this.userName = [firstName, middleName, lastName].filter(name => name.trim()).join(' ') || firstName || '';
            // Store firstName and lastName separately for certificate
            this.certificateFirstName = firstName.trim();
            this.certificateLastName = lastName.trim();
            // Store firstName and lastName in localStorage
            if (this.certificateFirstName) {
              localStorage.setItem('guest_firstName', this.certificateFirstName);
            }
            if (this.certificateLastName) {
              localStorage.setItem('guest_lastName', this.certificateLastName);
            }
            this.displayId = this.getPrimaryIdValue();
            this.userId = this.getPrimaryIdValue();

            // Store the _id from createGuest API response as guestUserId
            if (guestResponse && guestResponse.data) {
              if (guestResponse.data.created && guestResponse.data.created._id) {
                this.guestUserId = guestResponse.data.created._id;
              } else if (guestResponse.data._id) {
                this.guestUserId = guestResponse.data._id;
              } else if (guestResponse.data.id) {
                this.guestUserId = guestResponse.data.id;
              }
            } else if (guestResponse && guestResponse._id) {
              this.guestUserId = guestResponse._id;
            }

            if (this.guestUserId) {
              console.log('Guest User ID stored:', this.guestUserId);
              this.saveGuestSession();
            } else {
              console.warn('Failed to extract guestUserId from createGuest response:', guestResponse);
            }

            // Show success message after account creation (from API if available)
            const apiMessage = lang === 'ar'
              ? (guestResponse?.message?.ar || guestResponse?.messageAr)
              : (guestResponse?.message?.en || guestResponse?.messageEn);
            const successMessage = apiMessage || this.translate.instant('GUEST_REGISTRATION.ACCOUNT_CREATED_SUCCESS');
            this.accountCreatedMessage = successMessage;
            this.showAccountCreatedModal = true;
            // After account creation, always proceed with splash/video flow
            this.pendingPostCreateAction = 'splash';
          },
          error: (error) => {
            this.isSubmitting = false;
            // Clear any existing toasts to prevent duplicate messages (interceptor may have already shown one)
            this.toastr.clear();

            // Filter out gender error if role is Parent
            const errorMessage = error?.error?.message?.en || error?.error?.message?.ar || error?.error?.message || error?.message || '';
            const isGenderError = errorMessage.toLowerCase().includes('gender') ||
              errorMessage.toLowerCase().includes('الجنس') ||
              errorMessage.toLowerCase().includes('النوع');
            if (isGenderError && this.selectedRole === 'Parents') {
              // Skip showing gender error for Parents - it's not required
              console.log('Gender error filtered out for Parent role');
              return;
            }

            const message = error?.error?.message?.en || error?.error?.message?.ar || error?.message || 'Unable to create guest';
            this.toastr.error(message);
          }
        });
      },
      error: (error) => {
        this.isLoggingIn = false;
        // Clear any existing toasts to prevent duplicate messages (interceptor may have already shown one)
        this.toastr.clear();

        // Check error message for "already certified" or similar
        const errorMessage = error?.error?.message?.en || error?.error?.message?.ar || error?.error?.message || error?.message || '';
        const currentLang = this.getCurrentLanguage();

        // Check if error is about already certified
        if (errorMessage.toLowerCase().includes('already certified') ||
          errorMessage.toLowerCase().includes('already certif') ||
          errorMessage.toLowerCase().includes('تم التصديق بالفعل') ||
          errorMessage.toLowerCase().includes('مصدق بالفعل')) {
          // Show only the "already certified" message
          let message = '';
          if (currentLang === 'ar' && error?.error?.message?.ar) {
            message = error.error.message.ar;
          } else if (currentLang === 'en' && error?.error?.message?.en) {
            message = error.error.message.en;
          } else {
            message = errorMessage || (currentLang === 'ar' ? 'تم التصديق بالفعل' : 'You already certified');
          }
          this.toastr.error(message);
        } else {
          // For other errors, show the error message
          const message = error?.error?.message?.en || error?.error?.message || error?.message || 'Login failed. Please check your credentials.';
          this.toastr.error(message);
        }
      }
    });
  }

  public fetchVideos(): void {
    // Don't fetch videos if we're on the splash step - wait for splash video to complete
    if (this.currentStep === 'splash') {
      console.log('Skipping fetchVideos() - currently on splash step');
      return;
    }

    this.isLoadingVideos = true;
    const lang = this.getCurrentLanguage();

    // Check if guestUserId is available (required for getVideoByUserId endpoint)
    if (!this.guestUserId) {
      this.isLoadingVideos = false;
      console.error('guestUserId is not available. Cannot fetch videos.');
      this.toastr.error('User ID not found. Please try again.');
      this.videos = this.getDefaultVideos();
      return;
    }

    // Build query parameters according to API documentation:
    // - userId (query): use _id from getProfile API if available (from login), otherwise use guestUserId (_id from createGuest)
    // - lang (query): language code
    // - pageNo (query): page number
    // - userType (query): use userType from getProfile API if available (from login), otherwise derive from selectedRole
    // Headers (authorization, language) are handled automatically by interceptor

    // Determine userId - The getVideoByUserId API expects the MongoDB _id, not the ID number (saudiId/iqamaId)
    // Always prioritize guestUserId as it should always be the MongoDB _id
    // Check if userId is a MongoDB ObjectId (24 hex characters) vs ID number (10 digits)
    const isMongoObjectId = (id: string) => id && /^[0-9a-fA-F]{24}$/.test(id);
    const isIdNumber = (id: string) => id && /^\d{10}$/.test(id);

    let userIdForApi = this.guestUserId; // Default to guestUserId (should always be _id)

    // Only use this.userId if:
    // 1. guestUserId is not available, AND
    // 2. userId is a MongoDB ObjectId (not an ID number), AND
    // 3. userTypeFromProfile exists (indicating user logged in via getProfile)
    if (!this.guestUserId && this.userId && isMongoObjectId(this.userId) && !isIdNumber(this.userId) && this.userTypeFromProfile) {
      userIdForApi = this.userId;
    } else if (this.guestUserId) {
      // Always use guestUserId if available (it's the MongoDB _id)
      userIdForApi = this.guestUserId;
    }

    // Validate that we have a valid MongoDB ObjectId, not an ID number
    if (userIdForApi && isIdNumber(userIdForApi)) {
      console.error('ERROR: userIdForApi is an ID number, not MongoDB _id:', userIdForApi);
      this.toastr.error('Invalid user ID. Please try again.');
      this.isLoadingVideos = false;
      return;
    }

    // Determine userType - prioritize from getProfile API if available
    let userType = '';
    if (this.userTypeFromProfile && this.userTypeFromProfile.trim() !== '') {
      // Use userType from getProfile API (when user logged in
      userType = this.userTypeFromProfile;
    } else {
      // For new registrations, derive from selectedRole
      if (this.selectedRole === 'Players') {
        userType = 'player';
      } else if (this.selectedRole === 'Teacher') {
        userType = 'teacher';
      } else if (this.selectedRole === 'Parents') {
        userType = 'parent';
      } else {
        // Default fallback
        userType = 'parent';
      }
    }

    console.log('fetchVideos - userId:', userIdForApi, 'userType:', userType, 'userTypeFromProfile:', this.userTypeFromProfile);

    const params: any = {
      userId: userIdForApi, // Use userId from getProfile API if available, otherwise guestUserId
      lang: lang,
      pageNo: 1,
      //userType: userType
    };

    // Use AuthService.getData which handles headers automatically via interceptor
    this.api.getData(this.api.apiUrl.getGuestVideos, params).subscribe({
      next: (response: any) => {
        this.isLoadingVideos = false;

        // Check if response has error status
        if (response && (response.statusCode === 500 || response.error || response.status === 500)) {
          // API returned error - clear videos and show message
          this.videos = [];
          const errorMessage = response.message || 'An internal server error occurred';
          this.toastr.error(errorMessage || 'Failed to load videos. Please try again later.');
          return;
        }

        // API response structure: { message, status, data: { enableId, videoData: [...] } }
        if (response && response.data && response.data.videoData && Array.isArray(response.data.videoData)) {
          this.videos = this.mapApiVideosToLocal(response.data.videoData);
          this.restoreVideoProgress();
          // Check if all videos are already watched
          this.checkAndUpdateVideoStatus();
        } else if (response && response.data && Array.isArray(response.data)) {
          // Fallback: if videoData doesn't exist, try direct data array
          this.videos = this.mapApiVideosToLocal(response.data);
          this.restoreVideoProgress();
          // Check if all videos are already watched
          this.checkAndUpdateVideoStatus();
        } else {
          // No valid data in response - clear videos and show error
          this.videos = [];
          this.toastr.error('No videos available. Please try again later.');
        }
      },
      error: (error) => {
        this.isLoadingVideos = false;
        console.error('Error fetching videos:', error);

        // Clear videos array when API fails
        this.videos = [];

        // Extract error message from response
        let errorMessage = 'Failed to load videos. Please try again later.';
        if (error && error.error) {
          if (error.error.message) {
            errorMessage = error.error.message;
          } else if (error.error.error) {
            errorMessage = error.error.error;
          }
        } else if (error && error.message) {
          errorMessage = error.message;
        }

        // Show error message to user
        this.toastr.error(errorMessage);
      }
    });
  }

  private refreshVideoStatus(): void {
    // Refresh video status from API without showing loading state
    // This is called after video events (pause, end, close) to update UI
    if (!this.guestUserId) {
      return; // Cannot refresh without guestUserId
    }

    const lang = this.getCurrentLanguage();

    // Determine userType - use from getProfile API if available, otherwise derive from selectedRole
    let userType = '';
    if (this.userTypeFromProfile && this.userTypeFromProfile.trim() !== '') {
      userType = this.userTypeFromProfile;
    } else {
      // For new registrations, derive from selectedRole
      if (this.selectedRole === 'Players') {
        userType = 'player';
      } else if (this.selectedRole === 'Teacher') {
        userType = 'teacher';
      } else if (this.selectedRole === 'Parents') {
        userType = 'parent';
      } else {
        // Default fallback
        userType = 'parent';
      }
    }
    // Determine userId - The getVideoByUserId API expects the MongoDB _id, not the ID number
    // Always prioritize guestUserId as it should always be the MongoDB _id
    const isMongoObjectId = (id: string) => id && /^[0-9a-fA-F]{24}$/.test(id);
    const isIdNumber = (id: string) => id && /^\d{10}$/.test(id);

    let userIdForApi = this.guestUserId; // Default to guestUserId (should always be _id)

    // Only use this.userId if guestUserId is not available and userId is a MongoDB ObjectId
    if (!this.guestUserId && this.userId && isMongoObjectId(this.userId) && !isIdNumber(this.userId)) {
      userIdForApi = this.userId;
    } else if (this.guestUserId) {
      userIdForApi = this.guestUserId;
    }

    // Validate that we have a valid MongoDB ObjectId, not an ID number
    if (userIdForApi && isIdNumber(userIdForApi)) {
      console.error('ERROR: userIdForApi is an ID number, not MongoDB _id:', userIdForApi);
      return; // Silently fail for background refresh
    }

    const params: any = {
      userId: userIdForApi, // Use userId from getProfile API if available, otherwise guestUserId
      lang: lang,
      pageNo: 1,
      //userType: userType
    };

    // Silently refresh video status
    this.api.getData(this.api.apiUrl.getGuestVideos, params).subscribe({
      next: (response: any) => {
        // Check if response has error status
        if (response && (response.statusCode === 500 || response.error || response.status === 500)) {
          // Silently fail - don't show error toast for background refresh
          return;
        }

        // Update videos array with latest status from API
        if (response && response.data && response.data.videoData && Array.isArray(response.data.videoData)) {
          const updatedVideos = this.mapApiVideosToLocal(response.data.videoData);
          // Update existing videos with new status while preserving local state
          this.videos = this.videos.map(existingVideo => {
            const updatedVideo = updatedVideos.find(v =>
              (v._id || v.id) === (existingVideo._id || existingVideo.id)
            );
            if (updatedVideo) {
              // Preserve watched/completed status - don't downgrade from watched to pending
              const isAlreadyWatched = existingVideo.status === 'watched' || existingVideo.status === 'completed';
              const isNewlyWatched = updatedVideo.status === 'watched' || updatedVideo.status === 'completed';

              // Only update status if:
              // 1. Video was not already watched (allow status updates for pending/new videos)
              // 2. OR the new status is watched/completed (allow upgrading to watched)
              if (!isAlreadyWatched || isNewlyWatched) {
                existingVideo.status = updatedVideo.status === 'completed' ? 'watched' : updatedVideo.status;
              }

              // Always update lastPosition (watched time) from API
              existingVideo.lastPosition = updatedVideo.lastPosition;
              existingVideo.watched = existingVideo.status === 'watched' || existingVideo.status === 'completed';

              // Preserve totalDuration if it was already set (from video playback)
              if (existingVideo.totalDuration && existingVideo.totalDuration > 0) {
                // Keep existing totalDuration
              } else if (updatedVideo.totalDuration && updatedVideo.totalDuration > 0) {
                existingVideo.totalDuration = updatedVideo.totalDuration;
              }
            }
            return existingVideo;
          });
        } else if (response && response.data && Array.isArray(response.data)) {
          // Fallback: if videoData doesn't exist, try direct data array
          const updatedVideos = this.mapApiVideosToLocal(response.data);
          this.videos = this.videos.map(existingVideo => {
            const updatedVideo = updatedVideos.find(v =>
              (v._id || v.id) === (existingVideo._id || existingVideo.id)
            );
            if (updatedVideo) {
              // Preserve watched/completed status - don't downgrade from watched to pending
              const isAlreadyWatched = existingVideo.status === 'watched' || existingVideo.status === 'completed';
              const isNewlyWatched = updatedVideo.status === 'watched' || updatedVideo.status === 'completed';

              // Only update status if:
              // 1. Video was not already watched (allow status updates for pending/new videos)
              // 2. OR the new status is watched/completed (allow upgrading to watched)
              if (!isAlreadyWatched || isNewlyWatched) {
                existingVideo.status = updatedVideo.status === 'completed' ? 'watched' : updatedVideo.status;
              }

              // Always update lastPosition (watched time) from API
              existingVideo.lastPosition = updatedVideo.lastPosition;
              existingVideo.watched = existingVideo.status === 'watched' || existingVideo.status === 'completed';

              // Preserve totalDuration if it was already set (from video playback)
              if (existingVideo.totalDuration && existingVideo.totalDuration > 0) {
                // Keep existing totalDuration
              } else if (updatedVideo.totalDuration && updatedVideo.totalDuration > 0) {
                existingVideo.totalDuration = updatedVideo.totalDuration;
              }
            }
            return existingVideo;
          });
        }

        // Check if all videos are watched after status refresh
        this.checkAndUpdateVideoStatus();
      },
      error: (error) => {
        // Silently fail - don't show error toast for background refresh
        console.log('Background video status refresh failed:', error);
      }
    });
  }

  private mapApiVideosToLocal(apiVideos: any[]): VideoItem[] {
    const lang = this.getCurrentLanguage();

    return apiVideos.map((video: any, index: number) => {
      const videoId = video._id || video.id || `video_${index}`;
      // Get localized title based on current language, with fallback to title
      const currentLang = this.getCurrentLanguage();
      const title = currentLang === 'ar'
        ? (video.title_ar || video.title || 'Video title')
        : (video.title_en || video.title || 'Video title');

      // Extract video status early to check if watchVideo API has already been called
      const videoStatus = video.status || 'new';

      // If video is already pending, watched, or completed, add it to the Set
      // This prevents calling watchVideo API again when user reopens the video
      if (videoId && (videoStatus === 'pending' || videoStatus === 'watched' || videoStatus === 'completed')) {
        this.watchedVideoIds.add(videoId);
      }

      // Extract video URLs from new API structure
      const originalUrl = video.video?.originalUrl || video.originalUrl || '';
      const thumbnailUrl = video.video?.thumbnailUrl || video.thumbnailUrl || '';

      // Fallback to old structure if new structure not available
      const videoUrl = originalUrl || video.url || video.videoUrl || video.source || video.video || '';
      const thumbnail = thumbnailUrl || video.thumbnail || video.image ||
        `https://picsum.photos/seed/video${index}/640/360`;

      const duration = video.duration || video.length || '00:00';
      const type = (video.type || video.category || 'Mandatory') === 'Bonus' ? 'Bonus' : 'Mandatory';

      // Extract video watching history from API response
      // The API should return watchedTime, status, etc. for this guest user
      const watchedTime = video.watchedTime || 0; // in seconds
      // videoStatus already declared above
      // Handle both 'watched' and 'completed' for backward compatibility
      const normalizedStatus = videoStatus === 'completed' ? 'watched' : videoStatus;
      const isWatched = normalizedStatus === 'watched' || (normalizedStatus === 'pending' && watchedTime > 0);

      // For new guests: status will be 'new', watchedTime will be 0
      // For existing guests: status will be 'pending' or 'watched', watchedTime will have value

      // Get saved progress from localStorage (fallback only if API doesn't have data)
      const savedProgress = this.getVideoProgress(videoId);

      // Prioritize API data, but also check localStorage as fallback
      // If API has watchedTime (even if small like 4 seconds), use it
      // If API has no data but localStorage does, use localStorage
      let finalWatchedTime = watchedTime || 0;
      if (finalWatchedTime === 0 && savedProgress && savedProgress.lastPosition > 0) {
        // API has no watchedTime, but localStorage has progress - use it
        finalWatchedTime = savedProgress.lastPosition;
      }

      // Determine final status: if watchedTime > 0, status should be 'pending' (in progress) even if API says 'new'
      let finalStatus = videoStatus;
      if (finalWatchedTime > 0 && (videoStatus === 'new' || !videoStatus)) {
        // If video has watch time but status is 'new', it should be 'pending' (in progress)
        finalStatus = 'pending';
      } else if (videoStatus !== 'new') {
        finalStatus = videoStatus;
      } else if (savedProgress && savedProgress.lastPosition > 0) {
        // If localStorage has progress but API says 'new', set to 'pending'
        finalStatus = 'pending';
      } else {
        finalStatus = 'new';
      }
      const finalWatched = isWatched || (savedProgress?.watched) || false;
      const minutesWatched = Math.floor(finalWatchedTime / 60);

      return {
        _id: videoId,
        id: videoId,
        title,
        title_en: video.title_en || video.title || '',
        title_ar: video.title_ar || video.title || '',
        duration,
        meta: this.formatTime(minutesWatched),
        type: type as 'Mandatory' | 'Bonus',
        watched: finalWatched,
        thumbnail,
        thumbnailUrl: thumbnailUrl || thumbnail,
        source: videoUrl,
        url: videoUrl,
        videoUrl: videoUrl,
        originalUrl: originalUrl || videoUrl,
        minutesWatched: minutesWatched,
        lastPosition: finalWatchedTime, // Restore from API or localStorage
        totalDuration: savedProgress?.totalDuration || 0, // Will be set when video loads
        status: finalStatus === 'completed' ? 'watched' : finalStatus, // 'new', 'pending', or 'watched'
        isDeleted: video.isDeleted || false,
        createdAt: video.createdAt,
        updatedAt: video.updatedAt,
        description: video.description || '',
        descriptionAr: video.descriptionAr || '',
        isDescriptionExpanded: false
      };
    });
  }

  private getDefaultVideos(): VideoItem[] {
    return [
      {
        title: 'Video title',
        duration: '03:45',
        meta: '00:45',
        type: 'Mandatory',
        watched: false,
        thumbnail: 'https://picsum.photos/seed/video1/640/360',
        source: 'https://www.w3schools.com/html/mov_bbb.mp4'
      },
      {
        title: 'Video title',
        duration: '04:12',
        meta: '01:12',
        type: 'Mandatory',
        watched: false,
        thumbnail: 'https://picsum.photos/seed/video2/640/360',
        source: 'https://www.w3schools.com/html/movie.mp4'
      },
      {
        title: 'Video title',
        duration: '02:58',
        meta: '00:30',
        type: 'Mandatory',
        watched: false,
        thumbnail: 'https://picsum.photos/seed/video3/640/360',
        source: 'https://www.w3schools.com/html/mov_bbb.mp4'
      },
      {
        title: 'Video title',
        duration: '05:06',
        meta: '01:00',
        type: 'Bonus',
        watched: false,
        thumbnail: 'https://picsum.photos/seed/video4/640/360',
        source: 'https://www.w3schools.com/html/movie.mp4'
      },
      {
        title: 'Video title',
        duration: '03:21',
        meta: '00:50',
        type: 'Mandatory',
        watched: false,
        thumbnail: 'https://picsum.photos/seed/video5/640/360',
        source: 'https://www.w3schools.com/html/mov_bbb.mp4'
      },
      {
        title: 'Video title',
        duration: '02:44',
        meta: '00:40',
        type: 'Bonus',
        watched: false,
        thumbnail: 'https://picsum.photos/seed/video6/640/360',
        source: 'https://www.w3schools.com/html/movie.mp4'
      }
    ];
  }

  public isVideoEnabled(video: VideoItem, index?: number): boolean {
    const videoIndex = index !== undefined ? index : this.videos.findIndex(v => (v._id || v.id) === (video._id || video.id));
    if (videoIndex === 0) {
      // First video is always enabled
      return true;
    }
    // Check if previous video is completed (not just in progress)
    // Only enable next video when previous video status is 'watched' or 'completed'
    const previousVideo = this.videos[videoIndex - 1];
    if (!previousVideo) {
      return false;
    }
    // Video is only enabled if previous video is fully completed
    // Status must be 'watched' or 'completed', not 'pending' (in progress)
    return previousVideo.status === 'watched' || previousVideo.status === 'completed';
  }

  public openVideo(video: VideoItem): void {
    // Check if video is enabled before opening
    if (!this.isVideoEnabled(video)) {
      this.toastr.warning(this.translate.instant('GUEST_REGISTRATION.COMPLETE_PREVIOUS_VIDEO') || 'Please complete the previous video first');
      return;
    }
    this.selectedVideo = video;
    this.isVideoLoading = true;
    this.videoError = null;

    // Check for saved progress in localStorage first (in case API data is stale after logout/login)
    const savedProgress = this.getVideoProgress(video._id || video.id || '');
    let restorePosition = video.lastPosition || 0;

    // Prioritize localStorage if it has more recent data or if API has no data
    if (savedProgress && savedProgress.lastPosition > 0) {
      // Use saved progress if it's greater than API data, or if API has no data
      if (savedProgress.lastPosition > restorePosition || restorePosition === 0) {
        restorePosition = savedProgress.lastPosition;
        video.lastPosition = restorePosition;
        video.minutesWatched = savedProgress.minutesWatched || 0;
        video.totalDuration = savedProgress.totalDuration || video.totalDuration || 0;
      }
    }

    // For new videos (status === 'new' and no progress), start from beginning
    // For existing videos with history, restore from last position
    if (video.status === 'new' && restorePosition === 0) {
      this.lastSavedPosition = 0;
      video.lastPosition = 0;
      video.minutesWatched = 0;
    } else {
      this.lastSavedPosition = restorePosition;
    }

    // Get video ID to check if watchVideo API has already been called
    const videoId = video._id || video.id || '';

    // Check if watchVideo API has already been called for this video
    const hasAlreadyCalledWatchVideo = this.watchedVideoIds.has(videoId);

    // Call watchVideo API when video is clicked (only once per video, for new or pending videos)
    // Delay the call slightly to allow video element to load and get duration
    if (!hasAlreadyCalledWatchVideo && (video.status === 'new' || video.status === 'pending')) {
      // Wait a bit for video element to be available and get duration
      setTimeout(() => {
        this.callWatchVideoAPIOnClick(video);
      }, 300);
    }

    // Set flag for current video session
    this.hasCalledWatchVideo = hasAlreadyCalledWatchVideo || (video.status === 'watched' || video.status === 'completed');

    this.lastUpdateTime = 0; // Reset last update time

    // Wait for video element to be available, then load and restore position
    setTimeout(() => {
      if (this.videoPlayerElement && this.videoPlayerElement.nativeElement) {
        const videoElement = this.videoPlayerElement.nativeElement;
        // Ensure video loads
        videoElement.load();
        this.restoreVideoPosition(video);
      } else {
        // Retry if element not ready
        setTimeout(() => {
          if (this.videoPlayerElement && this.videoPlayerElement.nativeElement) {
            const videoElement = this.videoPlayerElement.nativeElement;
            videoElement.load();
            this.restoreVideoPosition(video);
          }
        }, 200);
      }
    }, 100);
  }

  public onVideoLoaded(event: Event): void {
    const video = event.target as HTMLVideoElement;
    this.videoPlayer = video;
    this.isVideoLoading = false;
    this.videoError = null;
    // Also try to get from ViewChild
    if (this.videoPlayerElement && this.videoPlayerElement.nativeElement) {
      this.videoPlayer = this.videoPlayerElement.nativeElement;
    }
    if (this.selectedVideo && this.videoPlayer) {
      // Update totalDuration from video element when metadata loads (most accurate)
      if (this.videoPlayer.duration && this.videoPlayer.duration > 0) {
        this.selectedVideo.totalDuration = this.videoPlayer.duration;
        console.log('Video duration loaded from video element:', this.videoPlayer.duration, 'for video:', this.selectedVideo._id || this.selectedVideo.id);
      }
      // Restore position immediately when video metadata loads
      // This ensures video resumes from saved position, not from beginning
      this.restoreVideoPosition(this.selectedVideo);
      this.setupVideoControls();
    }
  }

  public onVideoLoadStart(event: Event): void {
    this.isVideoLoading = true;
    this.videoError = null;
  }

  public onVideoError(event: Event): void {
    this.isVideoLoading = false;
    const video = event.target as HTMLVideoElement;
    let errorMessage = 'Failed to load video.';

    if (video.error) {
      switch (video.error.code) {
        case video.error.MEDIA_ERR_ABORTED:
          errorMessage = 'Video loading was aborted.';
          break;
        case video.error.MEDIA_ERR_NETWORK:
          errorMessage = 'Network error while loading video.';
          break;
        case video.error.MEDIA_ERR_DECODE:
          errorMessage = 'Video decoding error.';
          break;
        case video.error.MEDIA_ERR_SRC_NOT_SUPPORTED:
          errorMessage = 'Video format not supported or source not found.';
          break;
        default:
          errorMessage = 'Unknown video error.';
      }
    }

    this.videoError = errorMessage;
    console.error('Video error:', video.error, errorMessage);
  }

  public retryVideoLoad(): void {
    if (this.selectedVideo && this.videoPlayer) {
      this.isVideoLoading = true;
      this.videoError = null;
      const currentSrc = this.videoPlayer.src;
      this.videoPlayer.load();
    }
  }

  private setupVideoControls(): void {
    if (!this.videoPlayer) return;

    // Disable right-click context menu
    this.videoPlayer.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      return false;
    });

    // Prevent seeking forward beyond watched position
    this.videoPlayer.addEventListener('seeked', (e) => {
      this.onVideoSeeked(e);
    });

    // Prevent seeking during seeking
    this.videoPlayer.addEventListener('seeking', (e) => {
      this.onVideoSeeking(e);
    });

    // Prevent timeupdate from allowing forward seeking (called from template handler)
    // Note: onVideoTimeUpdate is called from template, which also calls preventForwardSeek

    // Disable keyboard shortcuts for seeking
    this.videoPlayer.addEventListener('keydown', (e) => {
      this.onVideoKeyDown(e);
    });
  }

  private onVideoSeeking(event: Event): void {
    if (!this.videoPlayer || !this.selectedVideo) return;

    const currentTime = this.videoPlayer.currentTime;
    const maxAllowedTime = Math.max(this.lastSavedPosition, this.selectedVideo.lastPosition || 0);

    // Prevent seeking forward during the seeking event
    if (currentTime > maxAllowedTime + 0.5) {
      this.videoPlayer.currentTime = maxAllowedTime;
    }
  }

  private onVideoKeyDown(event: KeyboardEvent): void {
    if (!this.videoPlayer || !this.selectedVideo) return;

    // Prevent arrow keys and other shortcuts from seeking forward
    const key = event.key.toLowerCase();
    const maxAllowedTime = Math.max(this.lastSavedPosition, this.selectedVideo.lastPosition || 0);

    if (key === 'arrowright' || key === 'arrowup') {
      // Allow only if not seeking forward beyond watched position
      const proposedTime = this.videoPlayer.currentTime + 5; // Usually 5 seconds forward
      if (proposedTime > maxAllowedTime + 0.5) {
        event.preventDefault();
        this.toastr.warning('Fast forwarding is not allowed. You can only rewind or continue from where you left off.');
      }
    }
  }

  private preventForwardSeek(event: Event): void {
    if (!this.videoPlayer || !this.selectedVideo) return;

    const currentTime = this.videoPlayer.currentTime;
    const maxAllowedTime = Math.max(this.lastSavedPosition, this.selectedVideo.lastPosition || 0);

    // If user tries to seek forward beyond watched position, reset to last watched position
    if (currentTime > maxAllowedTime + 0.5) { // Allow small buffer for video buffering
      this.videoPlayer.currentTime = maxAllowedTime;
    }
  }

  public onVideoSeeked(event: Event): void {
    if (!this.videoPlayer || !this.selectedVideo) return;

    const currentTime = this.videoPlayer.currentTime;
    const maxAllowedTime = Math.max(this.lastSavedPosition, this.selectedVideo.lastPosition || 0);

    // Prevent seeking forward
    if (currentTime > maxAllowedTime + 0.5) {
      this.videoPlayer.currentTime = maxAllowedTime;
      this.toastr.warning('You can only watch from the beginning or rewind. Fast forwarding is not allowed.');
    }
  }

  public onVideoPlay(event: Event): void {
    // watchVideo API is now called on clsick (in openVideo), not on play
    // This method is kept for any future video play event handling
  }

  public onVideoTimeUpdate(event: Event): void {
    const video = event.target as HTMLVideoElement;
    if (this.selectedVideo && video) {
      // Prevent forward seeking
      this.preventForwardSeek(event);

      const currentTime = video.currentTime;
      const duration = video.duration;
      const minutesWatched = Math.floor(currentTime / 60);

      // Update video progress
      this.selectedVideo.lastPosition = currentTime;
      this.selectedVideo.totalDuration = duration;
      this.selectedVideo.minutesWatched = minutesWatched;
      this.selectedVideo.meta = this.formatTime(minutesWatched);

      // Update last saved position to allow forward progress
      if (currentTime > this.lastSavedPosition) {
        this.lastSavedPosition = currentTime;
      }

      // Mark as watched if watched more than 90% of video
      if (duration > 0 && (currentTime / duration) >= 0.9) {
        this.selectedVideo.watched = true;
      }

      // Call updateWatchVideo API on significant time changes (every 5 seconds)
      // Only update if time has changed significantly to avoid too frequent calls
      // Skip if video is already watched/completed
      const isAlreadyWatched = this.selectedVideo.status === 'watched' || this.selectedVideo.status === 'completed';
      if (!isAlreadyWatched && Math.floor(currentTime) !== Math.floor(this.lastUpdateTime) && Math.floor(currentTime) % 5 === 0) {
        this.callUpdateWatchVideoAPI();
        this.lastUpdateTime = currentTime;
      }
    }
  }

  public onVideoEnded(event: Event): void {
    if (this.selectedVideo) {
      this.selectedVideo.watched = true;
      this.selectedVideo.status = 'watched';
      const video = event.target as HTMLVideoElement;
      if (video && video.duration) {
        this.selectedVideo.minutesWatched = Math.floor(video.duration / 60);
        this.selectedVideo.lastPosition = video.duration;
        this.selectedVideo.totalDuration = video.duration;
        this.lastSavedPosition = video.duration;
      }
      this.saveVideoProgress(this.selectedVideo);
      // Call updateWatchVideo API with watched status when video ends
      this.callUpdateWatchVideoAPI('watched');

      // Enable the next video in sequence
      this.enableNextVideo();

      // Refresh video status from API to update UI
      this.refreshVideoStatus();

      // Check if all videos are watched and call updateWatchVideoStatus API
      this.checkAndUpdateVideoStatus();
    }
  }

  /**
   * Check if all videos are watched and call updateWatchVideoStatus API
   */
  private checkAndUpdateVideoStatus(): void {
    // Only call if we haven't already called it
    if (this.hasCalledUpdateWatchVideoStatus) {
      return;
    }

    // Check if all videos are watched
    if (this.videos.length > 0 && this.watchedCount === this.videos.length) {
      this.callUpdateWatchVideoStatusAPI();
    }
  }

  /**
   * Call updateWatchVideoStatus API when all videos are watched
   */
  private callUpdateWatchVideoStatusAPI(): void {
    if (!this.guestUserId && !this.userId) {
      console.warn('userId not available for updateWatchVideoStatus API');
      return;
    }

    // Use guestUserId if available, otherwise use userId
    const userId = this.guestUserId || this.userId;
    const lang = this.getCurrentLanguage();

    // Prepare query parameters
    const params: any = {
      userId: userId,
      lang: lang
    };

    // Call the API using GET method
    this.api.getData(this.api.apiUrl.updateWatchVideoStatus, params).subscribe({
      next: (response: any) => {
        if (response && response.status === 200) {
          console.log('Video watched status changed successfully');
          this.hasCalledUpdateWatchVideoStatus = true; // Mark as called to avoid duplicate calls
        }
      },
      error: (error) => {
        console.error('Error calling updateWatchVideoStatus API:', error);
        // Don't mark as called on error, so we can retry later
      }
    });
  }

  private enableNextVideo(): void {
    const currentIndex = this.videos.findIndex(v => (v._id || v.id) === (this.selectedVideo?._id || this.selectedVideo?.id));
    if (currentIndex >= 0 && currentIndex < this.videos.length - 1) {
      // Next video is automatically enabled when this one completes
      // The isVideoEnabled method will check if previous video is completed
    }
  }

  public onVideoPause(event: Event): void {
    if (this.selectedVideo) {
      this.saveVideoProgress(this.selectedVideo);
      // Skip API calls if video is already watched/completed
      const isAlreadyWatched = this.selectedVideo.status === 'watched' || this.selectedVideo.status === 'completed';
      if (!isAlreadyWatched) {
        // Call updateWatchVideo API when video is paused
        this.callUpdateWatchVideoAPI();
        // Refresh video status from API to update UI
        this.refreshVideoStatus();
      }
    }
  }

  private restoreVideoPosition(video: VideoItem): void {
    if (!video) return;

    // Try to get video element from ViewChild or event
    const videoElement = this.videoPlayerElement?.nativeElement || this.videoPlayer;
    if (!videoElement) {
      // Retry after a short delay if element not ready
      setTimeout(() => this.restoreVideoPosition(video), 200);
      return;
    }

    // Get saved progress from localStorage (prioritize stored watch time)
    const savedProgress = this.getVideoProgress(video._id || video.id || '');
    let restorePosition = 0;

    // Prioritize localStorage if it has data, otherwise use video's lastPosition from API
    // This ensures we restore from the most recent progress (localStorage might be more recent than API)
    if (savedProgress && savedProgress.lastPosition > 0) {
      restorePosition = savedProgress.lastPosition;
    } else if (video.lastPosition && video.lastPosition > 0) {
      // Fallback to video's lastPosition property (from API)
      restorePosition = video.lastPosition;
    }

    // If we have a position to restore (even if it's just 4 seconds), restore it
    if (restorePosition > 0) {
      // Wait for video metadata to be loaded
      if (videoElement.readyState < 2 || !videoElement.duration) {
        const restoreHandler = () => {
          // Double-check we have duration before setting currentTime
          if (videoElement.duration && videoElement.duration > 0) {
            // Ensure position is within valid range
            const validPosition = Math.min(restorePosition, videoElement.duration - 0.5);
            if (validPosition > 0) {
              videoElement.currentTime = validPosition;
              this.lastSavedPosition = validPosition;
              // Update video object with restored position
              video.lastPosition = validPosition;
              video.minutesWatched = Math.floor(validPosition / 60);
              console.log('Video position restored to:', validPosition, 'seconds');
            }
          }
        };

        // Try multiple events to ensure we catch when video is ready
        videoElement.addEventListener('loadedmetadata', restoreHandler, { once: true });
        videoElement.addEventListener('loadeddata', restoreHandler, { once: true });
        videoElement.addEventListener('canplay', restoreHandler, { once: true });
        return;
      }

      // Video metadata is already loaded, restore position immediately
      if (videoElement.duration && videoElement.duration > 0) {
        // Ensure position is within valid range
        const validPosition = Math.min(restorePosition, videoElement.duration - 0.5);
        if (validPosition > 0) {
          videoElement.currentTime = validPosition;
          this.lastSavedPosition = validPosition;
          // Update video object with restored position
          video.lastPosition = validPosition;
          video.minutesWatched = Math.floor(validPosition / 60);
          console.log('Video position restored to:', validPosition, 'seconds');
        }
      }
    } else {
      console.log('No position to restore for video:', video._id || video.id, 'lastPosition:', video.lastPosition, 'savedProgress:', savedProgress);
    }
  }

  public getPageTitle(): string {
    switch (this.currentStep) {
      case 'registration':
        return this.translate.instant('GUEST_REGISTRATION.REGISTRATION_PAGE') || 'Registration Page';
      case 'splash':
        return this.translate.instant('GUEST_REGISTRATION.SPLASH_VIDEO_PAGE') || 'Welcome Video';
      case 'videos':
        return this.translate.instant('GUEST_REGISTRATION.VIDEOS_PAGE') || 'Videos Page';
      case 'survey':
        return this.translate.instant('GUEST_REGISTRATION.SURVEY_PAGE') || 'Survey Page';
      case 'score':
        return this.translate.instant('GUEST_REGISTRATION.SCORE_PAGE') || 'Score Page';
      case 'certificate':
        return this.translate.instant('GUEST_REGISTRATION.CERTIFICATE_PAGE') || 'Certificate Page';
      default:
        return 'Page';
    }
  }

  public getStepNumber(): number {
    switch (this.currentStep) {
      case 'registration':
        return 1;
      case 'splash':
        return 2;
      case 'videos':
        return 3;
      case 'survey':
        return 4;
      case 'score':
        return 5;
      case 'certificate':
        return 6;
      default:
        return 1;
    }
  }

  public handleBackNavigation(): void {
    switch (this.currentStep) {
      case 'splash':
        // Don't allow going back from splash video - it's mandatory
        break;
      case 'videos':
        this.goBackToRegistration();
        break;
      case 'survey':
        this.goBackToVideos();
        break;
      case 'score':
        this.goBackToSurvey();
        break;
      case 'certificate':
        this.goBackToScore();
        break;
      default:
        // Registration page - no back action or handle as needed
        break;
    }
  }

  public goBackToRegistration(): void {
    // If guest session exists, don't allow going back to registration
    // User should logout first to start fresh
    if (this.guestUserId) {
      this.toastr.warning('Please logout to start a new registration');
      return;
    }
    this.navigateToStep('registration');
  }

  public goBackToVideos(): void {
    this.navigateToStep('videos');
  }

  public closeVideoModal(): void {
    // Save progress before closing
    if (this.selectedVideo) {
      this.saveVideoProgress(this.selectedVideo);
      // Skip API calls if video is already watched/completed
      const isAlreadyWatched = this.selectedVideo.status === 'watched' || this.selectedVideo.status === 'completed';
      if (!isAlreadyWatched) {
        // Call updateWatchVideo API when closing video modal
        this.callUpdateWatchVideoAPI();
      }
    }
    this.selectedVideo = null;
    this.videoPlayer = null;
    this.lastSavedPosition = 0;
    this.hasCalledWatchVideo = false; // Reset flag for current session only (watchedVideoIds Set persists)
    this.lastUpdateTime = 0; // Reset last update time
    this.isVideoLoading = false;
    this.videoError = null;
    // Refresh video status from API to update UI after closing modal
    this.refreshVideoStatus();
  }

  public get watchedCount(): number {
    // Only count videos that are fully completed (watched or completed status)
    // Do not count videos that are in progress (pending status)
    return this.videos.filter(video =>
      video.status === 'watched' || video.status === 'completed'
    ).length;
  }

  public continueToQuiz(): void {
    if (this.watchedCount < this.videos.length) {
      this.toastr.error(this.translate.instant('GUEST_REGISTRATION.PLEASE_COMPLETE_VIDEOS') || 'Please complete watching all the videos');
      return;
    }
    this.navigateToStep('survey');
    this.areAnswersSubmitted = false; // Reset submission status when entering survey
    this.submittedAnswersSnapshot.clear(); // Clear submitted answers snapshot
    this.isExamAlreadyTaken = false; // Reset exam status
    // Check if user has already taken the exam before fetching questions
    this.checkIfExamAlreadyTaken();
  }

  public onAnswerChange(question: SurveyQuestion, value: string): void {
    // Don't allow changes if exam is already taken or answers are submitted
    if (this.isExamAlreadyTaken || this.areAnswersSubmitted) {
      return;
    }

    const selectedOption = question.options.find(option => option.value === value);
    question.selected = value;

    // Only set status if correct information is available (and not submitted yet)
    if (selectedOption && 'correct' in selectedOption) {
      question.status = selectedOption.correct ? 'correct' : 'wrong';
    } else {
      // If correct answer info is not available, don't set status yet
      // Status will be determined when submitting or viewing results
      question.status = undefined;
    }
  }

  private checkIfExamAlreadyTaken(): void {
    const userId = this.guestUserId || this.userId;
    if (!userId) {
      // If no userId, fetch questions normally
      this.fetchQuizQuestions();
      return;
    }

    // Call getQuizAns API to check if user has already taken the exam
    const params = { userId: userId };
    this.api.getData(this.api.apiUrl.getQuizAns, params).subscribe({
      next: (response: any) => {
        // Check response structure: response.data.checkUser.quizAnswers
        const checkUser = response?.data?.checkUser;
        const quizAnswers = checkUser?.quizAnswers || response?.data?.quizAnswers;

        if (response && response.status === 200 && quizAnswers && Array.isArray(quizAnswers) && quizAnswers.length > 0) {
          // User has already taken the exam
          this.isExamAlreadyTaken = true;
          this.areAnswersSubmitted = true;

          // Update correct answer count from checkUser or data
          if (checkUser?.correctAnswerCount !== undefined) {
            this.quizCorrectAnswersCount = checkUser.correctAnswerCount;
          } else if (response.data?.correctAnswerCount !== undefined) {
            this.quizCorrectAnswersCount = response.data.correctAnswerCount;
          }

          if (checkUser?.totalQuestion !== undefined) {
            this.quizTotalQuestionsCount = checkUser.totalQuestion;
          } else if (response.data?.totalQuestion !== undefined) {
            this.quizTotalQuestionsCount = response.data.totalQuestion;
          }

          // Fetch questions and load previous answers after questions are loaded
          this.fetchQuizQuestionsWithAnswers(quizAnswers);
        } else {
          // User hasn't taken the exam yet, fetch questions normally
          this.isExamAlreadyTaken = false;
          this.fetchQuizQuestions();
        }
      },
      error: (error) => {
        // If API fails, assume exam not taken and fetch questions normally
        console.log('Error checking exam status, proceeding with normal flow:', error);
        this.isExamAlreadyTaken = false;
        this.fetchQuizQuestions();
      }
    });
  }

  private fetchQuizQuestions(callback?: () => void): void {
    // Determine userType: use userTypeFromProfile if available, otherwise derive from selectedRole
    let userType = this.userTypeFromProfile;
    if (!userType) {
      // Map selectedRole to userType
      const roleMap: { [key: string]: string } = {
        'Players': 'player',
        'Parents': 'parent',
        'Teacher': 'teacher'
      };
      userType = roleMap[this.selectedRole] || 'player';
    }

    // Get current language
    const lang = this.getCurrentLanguage();

    // Build query parameters object
    const params = {
      userType: userType,
      lang: lang
    };

    // Call API using getData method
    this.api.getData(this.api.apiUrl.getQuizQuestion, params).subscribe({
      next: (response: any) => {
        if (response && response.status === 200 && response.data && response.data.getQuestions && Array.isArray(response.data.getQuestions) && response.data.getQuestions.length > 0) {
          // Map API response to SurveyQuestion format
          this.surveyQuestions = this.mapQuizQuestionsToSurveyQuestions(response.data.getQuestions, lang);
          // Call callback if provided (for loading previous answers)
          if (callback) {
            callback();
          }
        } else {
          console.error('Invalid quiz questions response:', response);
          this.surveyQuestions = [];
          this.toastr.error(this.translate.instant('GUEST_REGISTRATION.ERROR_FETCHING_QUESTIONS') || 'No questions available. Please try again later.');
        }
      },
      error: (error) => {
        console.error('Error fetching quiz questions:', error);
        this.surveyQuestions = [];
        const errorMessage = error?.error?.message?.en || error?.error?.message?.ar || error?.message || 'Error fetching questions';
        this.toastr.error(errorMessage);
      }
    });
  }

  private fetchQuizQuestionsWithAnswers(quizAnswers: any[]): void {
    // Fetch questions and load previous answers after questions are loaded
    this.fetchQuizQuestions(() => {
      // Load previous answers after questions are fetched
      this.loadPreviousQuizAnswers(quizAnswers);
    });
  }

  private loadPreviousQuizAnswers(quizAnswers: any[]): void {
    if (!this.surveyQuestions || this.surveyQuestions.length === 0 || !quizAnswers || quizAnswers.length === 0) {
      return;
    }

    // Clear snapshot first
    this.submittedAnswersSnapshot.clear();

    // Map quizAnswers to questions
    quizAnswers.forEach((apiAnswer: any) => {
      const question = this.surveyQuestions.find(q =>
        (q._id === apiAnswer.questionId) || (q.questionId === apiAnswer.questionId)
      );

      if (question) {
        // Find the option that matches the answerValue
        const matchingOption = question.options.find(opt =>
          opt.key === apiAnswer.answerValue ||
          opt.value === apiAnswer.answerValue ||
          opt._id === apiAnswer.answerValue
        );

        if (matchingOption) {
          // Set the selected value - convert to string if boolean
          const selectedValue = typeof matchingOption.value === 'string'
            ? matchingOption.value
            : String(matchingOption.value);
          question.selected = selectedValue;

          // Set status based on isCorrect
          if (apiAnswer.isCorrect !== undefined) {
            question.status = apiAnswer.isCorrect ? 'correct' : 'wrong';
          }

          // Store the correct answer value from API response (e.g., "B")
          if (apiAnswer.correct) {
            question.correctAnswerValue = apiAnswer.correct;
          }

          // Store in snapshot
          if (question.selected) {
            const questionId = question._id || question.questionId || '';
            this.submittedAnswersSnapshot.set(questionId, question.selected);
          }
        }
      }
    });
  }

  private mapQuizQuestionsToSurveyQuestions(questions: any[], lang: string): SurveyQuestion[] {
    return questions.map((q, index) => {
      // Get question text based on language - use en/ar from API response
      // API uses: en (English) and ar (Arabic)
      const questionText = lang === 'ar' ? (q.ar || q.en || '') : (q.en || q.ar || '');

      // Map options to SurveyOption format
      const mappedOptions: SurveyOption[] = (q.options || []).map((opt: any) => {
        // Get option text based on language - use text/textAr from API response
        // API uses: text (English) and textAr (Arabic)
        const optionText = lang === 'ar' ? (opt.textAr || opt.an || opt.ar || opt.text || opt.key || '') : (opt.text || opt.en || opt.textAr || opt.key || '');
        return {
          label: optionText,
          value: opt.key || opt._id || '',
          key: opt.key,
          text: opt.text, // Store English text
          textAr: opt.textAr, // Store Arabic text
          _id: opt._id,
          en: opt.en || opt.text, // Store English text (fallback to text)
          an: opt.an || opt.textAr || opt.ar // Store Arabic text (fallback to textAr)
        };
      });

      return {
        id: index + 1,
        questionId: q._id || `question_${index}`,
        question: questionText, // Use en/ar from API response as question label
        answerType: q.type || 'mcq',
        options: mappedOptions,
        _id: q._id,
        en: q.en, // Store English text
        ar: q.ar, // Store Arabic text
        an: q.an || q.ar, // Store Arabic text (fallback to ar for compatibility)
        type: q.type,
        selected: undefined,
        status: undefined
      };
    });
  }

  public get correctAnswersCount(): number {
    // Use API response count if available, otherwise calculate from question statuses
    if (this.quizCorrectAnswersCount > 0) {
      return this.quizCorrectAnswersCount;
    }
    return this.surveyQuestions.filter(q => q.status === 'correct').length;
  }

  public get totalQuestionsCount(): number {
    // Use API response count if available, otherwise use questions length
    if (this.quizTotalQuestionsCount > 0) {
      return this.quizTotalQuestionsCount;
    }
    return this.surveyQuestions.length;
  }

  public submitQuizAnswers(): void {
    if (!this.areAllSurveyQuestionsAnswered()) {
      // Check if some questions are already answered
      const answeredCount = this.surveyQuestions.filter(q => !!q.selected).length;
      const totalCount = this.surveyQuestions.length;

      let errorMessage = '';
      if (answeredCount > 0) {
        // Some questions are answered, show "remaining" message
        errorMessage = this.translate.instant('GUEST_REGISTRATION.ANSWER_REMAINING_QUESTIONS') || 'Answer all of the remaining questions';
      } else {
        // No questions answered, show "all" message
        errorMessage = this.translate.instant('GUEST_REGISTRATION.ANSWER_ALL_QUESTIONS') || 'Answer all of the following questions';
      }
      this.toastr.error(errorMessage);
      return;
    }
    // Submit quiz answers to API
    this.submitQuizAnswersToAPI();
  }

  public viewSurveyResults(): void {
    // Navigate to score page after answers are submitted
    this.navigateToStep('score');
  }

  private submitQuizAnswersToAPI(): void {
    // Get current language
    const lang = this.getCurrentLanguage();

    // Determine userId: use guestUserId (from createGuest) or userId (from getProfile login)
    const userId = this.guestUserId || this.userId;
    if (!userId) {
      this.toastr.error('User ID not found');
      return;
    }

    // Build answer array from surveyQuestions
    const answers = this.surveyQuestions.map(question => {
      // question.selected contains the key (A, B, C, D) since we set value: opt.key in mapQuizQuestionsToSurveyQuestions
      // But we should verify by getting it from the selected option to ensure we have the correct key
      const selectedOption = question.options.find(opt => opt.value === question.selected);
      // Use the key from the option if available, otherwise use the selected value directly
      const answerValue = selectedOption?.key || question.selected || '';

      return {
        questionId: question._id || question.questionId,
        answerType: question.type || question.answerType || 'mcq',
        answerValue: answerValue
      };
    });

    // Build payload
    const payload: any = {
      lang: lang,
      userId: userId,
      answer: answers
    };

    // Add ratingInfo if user has provided rating or opinion
    // Send ratingInfo if starRating is set (even if it's the default) or if opinion is provided
    if (this.starRating > 0 || (this.opinion && this.opinion.trim() !== '')) {
      payload.ratingInfo = {
        rating: this.starRating || 0,
        description: (this.opinion && this.opinion.trim() !== '') ? this.opinion.trim() : ''
      };
    }

    // Call API
    this.isSubmitting = true;
    this.api.postData(this.api.apiUrl.quizAnswers, payload).subscribe({
      next: (response: any) => {
        this.isSubmitting = false;
        if (response && response.status === 200 && response.data && response.data.addanswer) {
          const result = response.data.addanswer;

          // Update correct answer count and total questions from API response
          this.quizCorrectAnswersCount = result.correctAnswerCount || 0;
          this.quizTotalQuestionsCount = result.totalQuestion || 0;

          // Update question statuses based on API response
          if (result.quizAnswers && Array.isArray(result.quizAnswers)) {
            result.quizAnswers.forEach((apiAnswer: any) => {
              const question = this.surveyQuestions.find(q =>
                (q._id === apiAnswer.questionId) || (q.questionId === apiAnswer.questionId)
              );
              if (question) {
                question.status = apiAnswer.isCorrect ? 'correct' : 'wrong';
                // Store the correct answer value from API response (e.g., "B")
                if (apiAnswer.correct) {
                  question.correctAnswerValue = apiAnswer.correct;
                }
              }
            });
          }

          // Store submitted answers snapshot to detect changes later
          this.submittedAnswersSnapshot.clear();
          this.surveyQuestions.forEach(question => {
            const questionId = question._id || question.questionId || '';
            if (question.selected) {
              this.submittedAnswersSnapshot.set(questionId, question.selected);
            }
          });

          // Mark answers as submitted - show "View Results" button
          this.areAnswersSubmitted = true;

          // Clear saved survey step since quiz is now submitted
          // User should go to score page, not back to survey
          this.clearSavedCurrentStep();
          this.toastr.success(this.translate.instant('GUEST_REGISTRATION.ANSWERS_SUBMITTED_SUCCESS') || 'Answers submitted successfully!');
        } else {
          console.warn('Invalid quiz answers response:', response);
          this.toastr.error(this.translate.instant('GUEST_REGISTRATION.ERROR_SUBMITTING_ANSWERS') || 'Error submitting answers');
        }
      },
      error: (error) => {
        this.isSubmitting = false;
        console.error('Error submitting quiz answers:', error);
        const errorMessage = error?.error?.message?.en || error?.error?.message?.ar || error?.message || 'Error submitting answers';
        this.toastr.error(errorMessage);
      }
    });
  }

  public goBackToSurvey(): void {
    this.currentStep = 'survey';
    this.saveCurrentStep(); // Save current step to localStorage
    this.areAnswersSubmitted = false; // Reset submission status when going back
    this.submittedAnswersSnapshot.clear(); // Clear submitted answers snapshot
    // Fetch questions if not already loaded
    if (!this.surveyQuestions || this.surveyQuestions.length === 0) {
      this.fetchQuizQuestions();
    }
  }

  public viewCertificate(): void {
    // Call updateWatchCertificateStatus API before navigating to certificate
    this.updateWatchCertificateStatus();

    // Navigate to certificate step with URL routing
    this.navigateToStep('certificate');
    const storedUsername = localStorage.getItem('guest_login_users');
    this.username = storedUsername || '';

    // Get current language
    const currentLang = this.getCurrentLanguage();

    // Clear certificate cache if language doesn't match
    if (this.cachedCertificateLang !== currentLang) {
      this.cachedCertificateUrl = '';
      this.cachedCertificateLang = '';
    }

    // Ensure selectedRole and selectedGender are correct from profile if user logged in
    // If userTypeFromProfile exists, ensure selectedRole matches
    if (this.userTypeFromProfile && this.userTypeFromProfile.trim() !== '') {
      if (this.userTypeFromProfile === 'teacher') {
        this.selectedRole = 'Teacher';
      } else if (this.userTypeFromProfile === 'parent') {
        this.selectedRole = 'Parents';
      } else {
        this.selectedRole = 'Players';
      }
    }

    // Also check sessionStorage for gender if not already set correctly
    const loginGender = sessionStorage.getItem('guest_login_gender');
    if (loginGender) {
      if (loginGender === 'girl' || loginGender === 'female') {
        this.selectedGender = 'Female';
      } else if (loginGender === 'boy' || loginGender === 'male') {
        this.selectedGender = 'Male';
      }
    }

    // Force change detection to ensure certificate displays correctly
    this.cdr.detectChanges();

    // Pre-generate certificate URL in the background for instant download
    // if (this.guestUserId && (!this.cachedCertificateUrl || this.cachedCertificateLang !== currentLang)) {
    //   this.preGenerateCertificate();
    // }

    console.log('Viewing certificate - selectedRole:', this.selectedRole, 'selectedGender:', this.selectedGender, 'userTypeFromProfile:', this.userTypeFromProfile, 'loginGender:', loginGender);
  }

  public goBackToScore(): void {
    this.navigateToStep('score');
  }

  private preGenerateCertificate(): void {
    // Check if guestUserId is available
    if (!this.guestUserId) {
      return;
    }

    // Get current language
    const currentLang = this.getCurrentLanguage();

    // If already cached with correct language, skip
    if (this.cachedCertificateUrl && this.cachedCertificateLang === currentLang) {
      return;
    }

    // If already generating, skip
    if (this.isGeneratingCertificate) {
      return;
    }

    // Prepare query parameters
    const params = {
      userId: this.guestUserId,
      lang: currentLang
    };

    // Mark as generating
    this.isGeneratingCertificate = true;

    // Create promise for certificate generation
    this.certificateGenerationPromise = new Promise((resolve, reject) => {
      // Call API to get the file URL
      this.api.getData(this.api.apiUrl.generateCertificatePdf, params).subscribe({
        next: (response: any) => {
          this.isGeneratingCertificate = false;
          if (response && response.status === 200 && response.data) {
            const fileUrl = response?.data?.givenUrl;

            if (!fileUrl) {
              console.error('File URL missing');
              reject(new Error('File URL missing'));
              return;
            }

            // Cache the URL and language for instant download
            this.cachedCertificateUrl = fileUrl;
            this.cachedCertificateLang = currentLang;
            resolve(fileUrl);
          } else {
            reject(new Error('Failed to generate PDF'));
          }
        },
        error: (error) => {
          this.isGeneratingCertificate = false;
          console.error('Error pre-generating certificate PDF:', error);
          reject(error);
        }
      });
    });
  }

  public downloadCertificate(): void {
    // Check if guestUserId is available
    if (!this.guestUserId) {
      this.toastr.error(this.translate.instant('GUEST_REGISTRATION.USER_ID_NOT_FOUND'));
      return;
    }

    // Get current language - always fetch fresh to ensure it matches topbar selection
    const currentLang = this.getCurrentLanguage();

    // If certificate URL is cached and language matches, download instantly
    if (this.cachedCertificateUrl && this.cachedCertificateLang === currentLang) {
      // Mark certificate as downloaded (using cached URL means it was already generated)
      this.markCertificateAsDownloaded();
      // Open PDF instantly - no delay since it's already generated
      window.open(this.cachedCertificateUrl, '_blank');
      return;
    }

    // If certificate is currently being generated, wait for it
    if (this.isGeneratingCertificate && this.certificateGenerationPromise) {
      this.toastr.info(this.translate.instant('GUEST_REGISTRATION.GENERATING_PDF'), '', { timeOut: 2000 });
      this.certificateGenerationPromise.then((fileUrl: string) => {
        // Mark certificate as downloaded when promise resolves
        this.markCertificateAsDownloaded();
        // Open PDF immediately once ready
        window.open(fileUrl, '_blank');
      }).catch((error) => {
        this.handleCertificateError(error);
      });
      return;
    }

    // Clear cache if language doesn't match
    if (this.cachedCertificateLang !== currentLang) {
      this.cachedCertificateUrl = '';
      this.cachedCertificateLang = '';
    }

    // Show loading message
    this.toastr.info(this.translate.instant('GUEST_REGISTRATION.GENERATING_PDF'), '', { timeOut: 2000 });

    // Prepare query parameters
    const params = {
      userId: this.guestUserId,
      lang: currentLang
    };

    // Mark as generating
    this.isGeneratingCertificate = true;

    // Call API to get the file URL
    this.api.getData(this.api.apiUrl.generateCertificatePdf, params).subscribe({
      next: (response: any) => {
        this.isGeneratingCertificate = false;
        if (response && response.status === 200 && response.data) {
          const fileUrl = response?.data?.givenUrl;

          if (!fileUrl) {
            console.error('File URL missing');
            this.toastr.error(this.translate.instant('GUEST_REGISTRATION.FAILED_TO_GENERATE_PDF') || 'Failed to generate PDF. Please try again.');
            return;
          }

          // Cache the URL and language for future instant downloads
          this.cachedCertificateUrl = fileUrl;
          this.cachedCertificateLang = currentLang;

          // Mark certificate as downloaded when API is successfully called
          this.markCertificateAsDownloaded();

          // Open PDF immediately
          window.open(fileUrl, '_blank');
        } else {
          this.toastr.error(this.translate.instant('GUEST_REGISTRATION.FAILED_TO_GENERATE_PDF') || 'Failed to generate PDF. Please try again.');
        }
      },
      error: (error) => {
        this.isGeneratingCertificate = false;
        this.handleCertificateError(error);
      }
    });
  }

  private handleCertificateError(error: any): void {
    console.error('Error generating certificate PDF:', error);
    const currentLang = this.getCurrentLanguage();

    // Safely access error message properties
    let errorMessage = '';
    if (error?.error) {
      if (typeof error.error === 'object' && error.error.message) {
        errorMessage = error.error.message.en || error.error.message.ar || error.error.message || '';
      } else if (typeof error.error === 'string') {
        errorMessage = error.error;
      }
    } else if (error?.message) {
      errorMessage = error.message;
    }

    // Show appropriate error message
    if (currentLang === 'ar' && error?.error?.message?.ar) {
      this.toastr.error(error.error.message.ar);
    } else if (currentLang === 'en' && error?.error?.message?.en) {
      this.toastr.error(error.error.message.en);
    } else {
      this.toastr.error(errorMessage || (currentLang === 'ar' ? 'فشل في إنشاء شهادة PDF' : 'Failed to generate PDF. Please try again.'));
    }
  }

  private markCertificateAsDownloaded(): void {
    const userId = this.guestUserId || this.userId;
    if (userId) {
      localStorage.setItem(`${this.CERTIFICATE_DOWNLOADED_KEY}_${userId}`, 'true');
    }
  }

  private isCertificateDownloaded(): boolean {
    const userId = this.guestUserId || this.userId;
    if (!userId) {
      return false;
    }
    return localStorage.getItem(`${this.CERTIFICATE_DOWNLOADED_KEY}_${userId}`) === 'true';
  }

  private checkQuizCompletionAndRedirect(): void {
    // Don't proceed if we're on splash step or loading splash video
    if (this.currentStep === 'splash' || this.isSplashVideoLoading) {
      console.log('Skipping checkQuizCompletionAndRedirect() - currently on splash step');
      return;
    }

    // Check if splash video is watched via API first
    // If not checked yet, check it now
    if (!this.isSplashVideoWatched) {
      this.checkSplashVideoWatchedStatus(() => {
        if (!this.isSplashVideoWatched) {
          // Splash video not watched, show splash screen
          // Pass false - this is refresh/restore session, not registration (don't call watchVideo API)
          this.fetchSplashVideo(false);
          return;
        }
        // Continue with quiz check if video is watched
        this.proceedWithQuizCheck();
      });
      return;
    }

    // Video is watched, proceed with quiz check
    this.proceedWithQuizCheck();
  }

  private proceedWithQuizCheck(): void {
    // First, check if user was on survey page before refresh
    const savedStep = this.getSavedCurrentStep();
    if (savedStep === 'survey') {
      // User was on survey page, restore it
      console.log('Restoring survey page from saved step');
      this.navigateToStep('survey', { replaceUrl: true });
      // Fetch questions if not already loaded
      if (!this.surveyQuestions || this.surveyQuestions.length === 0) {
        this.fetchQuizQuestions();
      }
      // Check if exam is already taken
      this.checkIfExamAlreadyTaken();
      return;
    }

    const userId = this.guestUserId || this.userId;
    if (!userId) {
      // No userId, proceed with normal flow
      this.navigateToStep('videos');
      this.fetchVideos();
      return;
    }

    // Check if quiz is completed by calling the API
    const params = { userId: userId };
    this.api.getData(this.api.apiUrl.getQuizAns, params).subscribe({
      next: (response: any) => {
        // Double check - don't proceed if we're now on splash step
        if (this.currentStep === 'splash' || this.isSplashVideoLoading) {
          console.log('Skipping quiz completion redirect - currently on splash step');
          return;
        }

        const checkUser = response?.data?.checkUser;
        const quizAnswers = checkUser?.quizAnswers || response?.data?.quizAnswers;

        // Check if quiz is completed (has answers)
        const isQuizCompleted = response && response.status === 200 && quizAnswers && Array.isArray(quizAnswers) && quizAnswers.length > 0;

        if (isQuizCompleted) {
          // Quiz is completed, check if certificate was downloaded
          if (!this.isCertificateDownloaded()) {
            // Quiz completed but certificate not downloaded - go directly to certificate page
            // Call updateWatchCertificateStatus API before navigating to certificate
            this.updateWatchCertificateStatus();
            this.navigateToStep('certificate');
            this.loadCertificateData();
            // Load quiz results for display
            this.loadQuizResultsForCertificate(checkUser, response.data);
          } else {
            // Certificate already downloaded, go to videos as normal
            this.navigateToStep('videos');
            this.fetchVideos();
          }
        } else {
          // Quiz not completed, go to videos as normal
          this.navigateToStep('videos');
          this.fetchVideos();
        }
      },
      error: (error) => {
        // Double check - don't proceed if we're now on splash step
        if (this.currentStep === 'splash' || this.isSplashVideoLoading) {
          console.log('Skipping quiz completion redirect - currently on splash step');
          return;
        }
        // If API fails, proceed with normal flow (go to videos)
        console.log('Error checking quiz completion, proceeding with normal flow:', error);
        this.navigateToStep('videos');
        this.fetchVideos();
      }
    });
  }

  private updateWatchCertificateStatus(): void {
    const userId = this.guestUserId || this.userId;
    if (!userId) {
      console.warn('userId not available for updateWatchCertificateStatus API');
      return;
    }

    const lang = this.getCurrentLanguage();
    const params = {
      userId: userId,
      lang: lang
    };

    this.api.getData(this.api.apiUrl.updateWatchCertificateStatus, params).subscribe({
      next: (response: any) => {
        console.log('updateWatchCertificateStatus API called successfully:', response);
      },
      error: (error) => {
        console.error('Error calling updateWatchCertificateStatus API:', error);
        // Don't show error toast - this is a background API call
      }
    });
  }

  private fetchSplashVideo(isRegistration: boolean = false): void {
    this.isSplashVideoLoading = true;
    this.splashVideoError = null;
    // Reset video watched status
    this.splashVideoWatched = false;
    this.hasWatchedMinimumTime = false; // Reset minimum watch time flag
    // Reset mute state tracking for new video
    this.hasInitialUnmute = false;
    this.userMutedVideo = false;
    // Set step to splash immediately to show loading state
    this.navigateToStep('splash');
    this.cdr.detectChanges();

    const lang = this.getCurrentLanguage();
    const params = {
      lang: lang
    };

    console.log('Fetching splash video with params:', params);

    this.api.getData(this.api.apiUrl.getSplashVideo, params).subscribe({
      next: (response: any) => {
        console.log('Splash video API response:', response);
        this.isSplashVideoLoading = false;

        // Ensure we're still on splash step (prevent race conditions)
        if (this.currentStep !== 'splash') {
          this.navigateToStep('splash');
        }

        if (response && response.status === 200 && response.data) {
          // Extract video URL and thumbnail URL from response
          // API response structure: response.data.video.originalUrl and response.data.video.thumbnailUrl
          const videoUrl = response.data?.video?.originalUrl || response.data?.splashVideo?.video?.originalUrl;
          const thumbnailUrl = response.data?.video?.thumbnailUrl || response.data?.splashVideo?.video?.thumbnailUrl || '';

          // Extract splash video ID (if available in response)
          this.splashVideoId = response.data?._id || response.data?.id || response.data?.splashVideo?._id || response.data?.splashVideo?.id || '';

          // Store the full response data for language updates
          this.splashVideoResponseData = response.data;

          // Extract title and description based on language
          this.updateSplashVideoLanguage();

          console.log('Response data:', response.data);
          console.log('Video object:', response.data?.video);
          console.log('Extracted video URL:', videoUrl);
          console.log('Extracted thumbnail URL:', thumbnailUrl);

          if (videoUrl) {
            this.splashVideoUrl = videoUrl;
            this.splashVideoThumbnailUrl = thumbnailUrl;
            // Hide API loading spinner once we have the video URL
            this.isSplashVideoLoading = false;
            // Title and description are set by updateSplashVideoLanguage()
            // Keep currentStep as 'splash' (already set at the start)
            this.cdr.detectChanges();

            // Call watchVideo API only once at registration time (when splash video is fetched after createGuest).
            // For non-registration flows we do not call watchVideo here; it will be invoked explicitly
            // before any getWatchVideoDetail calls when restoring splash progress.
            if (isRegistration && !this.hasCalledWatchVideoForSplash && this.splashVideoId && this.guestUserId) {
              this.callWatchVideoForSplash();
            }

            // Setup video player immediately (reduced delay for faster loading)
            setTimeout(() => {
              // For non-registration scenarios (login/refresh), check for saved progress first
              // and disable autoplay if we need to restore progress
              const shouldRestoreProgress = !isRegistration;

              this.setupSplashVideoPlayer(shouldRestoreProgress);

              // Restore splash video progress after player is set up (for refresh/login scenarios)
              if (shouldRestoreProgress) {
                // On refresh/login, restore saved progress after video player is ready
                // Use a longer delay to ensure video element is available
                setTimeout(() => {
                  this.restoreSplashVideoProgress();
                }, 300);
              }
            }, 50);
          } else {
            console.warn('No video URL found in response. Response data:', response.data);
            this.splashVideoError = 'No video URL found in response';
            // Stay on splash step to show error message with continue button
            // Don't go to videos - let user click continue button
            this.navigateToStep('splash');
            this.cdr.detectChanges();
          }
        } else {
          console.warn('Invalid response from splash video API:', response);
          this.splashVideoError = 'Invalid response from splash video API';
          // Stay on splash step to show error message with continue button
          // Don't go to videos - let user click continue button
          this.navigateToStep('splash');
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error fetching splash video:', error);
        this.isSplashVideoLoading = false;
        this.splashVideoError = error?.error?.message?.en || error?.error?.message?.ar || 'Error loading splash video';
        // Stay on splash step to show error message with continue button
        // Don't go to videos - let user click continue button
        this.navigateToStep('splash');
        this.cdr.detectChanges();
      }
    });
  }

  private setupSplashVideoPlayer(disableAutoplay: boolean = false): void {
    if (this.splashVideoPlayerElement && this.splashVideoPlayerElement.nativeElement) {
      this.splashVideoPlayer = this.splashVideoPlayerElement.nativeElement;
      const video = this.splashVideoPlayer;

      // Show loading spinner while video loads
      this.isVideoPlayerLoading = true;

      // Set video source
      video.src = this.splashVideoUrl;

      // Use metadata preload to reduce initial buffering on slow connections
      // Only load video data when user starts playing
      // BUT: If we're restoring progress, use 'auto' to load more data to avoid buffering when seeking
      video.preload = disableAutoplay ? 'auto' : 'metadata';

      // If restoring progress, force video to start loading more data
      if (disableAutoplay) {
        video.load(); // Force video to start loading
      }

      // Autoplay and make it mandatory (no controls to skip, no seeking)
      // Disable autoplay if we need to restore progress (prevents starting from beginning)
      video.autoplay = !disableAutoplay;
      // ALWAYS enable controls initially - will be disabled only after video is actually playing
      // This allows manual play if autoplay is blocked (especially on refresh/login)
      video.controls = true;
      // Start muted for better autoplay support, then unmute when playing
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', 'true');
      video.setAttribute('webkit-playsinline', 'true');

      // Ensure controls attribute is set in HTML
      video.setAttribute('controls', 'true');

      // Set controlsList attribute to remove playback speed from context menu and enable fullscreen
      video.setAttribute('controlsList', 'nodownload noremoteplayback noplaybackrate');

      // Prevent seeking/scrubbing - disable ability to skip forward
      let lastValidTime = 0;
      let isPlaying = false;
      let isVolumeChanging = false; // Track when volume/mute is being changed

      // Store reference to lastValidTime so restoration can update it
      (this as any).splashVideoLastValidTime = { value: lastValidTime };

      // Track mute state changes by user
      video.addEventListener('volumechange', () => {
        // Set flag to prevent seek prevention from interfering during volume change
        isVolumeChanging = true;

        // Update lastValidTime to current time to prevent reset when muting/unmuting
        if (video.currentTime > 0) {
          lastValidTime = video.currentTime;
          (this as any).splashVideoLastValidTime.value = lastValidTime;
        }

        // If user manually mutes/unmutes, track their preference
        if (video.muted) {
          this.userMutedVideo = true;
        } else if (!video.muted && this.hasInitialUnmute) {
          // Only update if we've already done initial unmute (user is manually unmuting)
          this.userMutedVideo = false;
        }

        // Clear flag after a short delay to allow any seek events to complete
        setTimeout(() => {
          isVolumeChanging = false;
        }, 100);
      });

      video.addEventListener('play', () => {
        isPlaying = true;
        // Preserve user's mute preference - don't unmute if they've muted it
        if (this.userMutedVideo) {
          video.muted = true;
        }
      });

      video.addEventListener('pause', () => {
        isPlaying = false;
        // Save progress immediately when video is paused
        this.saveSplashVideoProgress();
      });

      video.addEventListener('timeupdate', () => {
        // Update lastValidTime only if video is playing normally (not seeking)
        if (isPlaying && video.currentTime <= lastValidTime + 1) {
          lastValidTime = video.currentTime;
          (this as any).splashVideoLastValidTime.value = lastValidTime;
        }
        // Save progress periodically (every 5 seconds) to avoid too frequent saves
        const currentTime = Math.floor(video.currentTime);
        if (isPlaying && currentTime > 0 && currentTime % 5 === 0) {
          this.saveSplashVideoProgress();
        }
      });

      // Prevent seeking forward - reset to last valid time if user tries to skip
      // BUT skip this check if we're restoring progress or changing volume
      video.addEventListener('seeked', () => {
        const isRestoring = (this as any).isRestoringSplashProgress || false;
        // Don't prevent seek if we're restoring progress or changing volume
        if (!isRestoring && !isVolumeChanging && video.currentTime > lastValidTime + 1) {
          video.currentTime = lastValidTime;
        }
        // If volume is changing, update lastValidTime to prevent reset
        if (isVolumeChanging && video.currentTime > 0) {
          lastValidTime = video.currentTime;
          (this as any).splashVideoLastValidTime.value = lastValidTime;
        }
      });

      // Also prevent seeking during seeking
      video.addEventListener('seeking', () => {
        const isRestoring = (this as any).isRestoringSplashProgress || false;
        // Don't prevent seek if we're restoring progress or changing volume
        if (!isRestoring && !isVolumeChanging && video.currentTime > lastValidTime + 1) {
          video.currentTime = lastValidTime;
        }
        // If volume is changing, update lastValidTime to prevent reset
        if (isVolumeChanging && video.currentTime > 0) {
          lastValidTime = video.currentTime;
          (this as any).splashVideoLastValidTime.value = lastValidTime;
        }
      });

      // Handle video end - navigate to videos section
      video.addEventListener('ended', () => {
        this.onSplashVideoCompleted();
      });

      // Handle video buffering (waiting for data)
      video.addEventListener('waiting', () => {
        console.log('Video is buffering...');
        this.isVideoBuffering = true;
        this.isVideoPlayerLoading = true;

        // Clear any existing timeout
        if (this.bufferingTimeout) {
          clearTimeout(this.bufferingTimeout);
        }

        // Show buffering message after 2 seconds
        this.bufferingTimeout = setTimeout(() => {
          if (this.isVideoBuffering) {
            // this.toastr.info(
            //   this.translate.instant('GUEST_REGISTRATION.VIDEO_BUFFERING') ||
            //   'Video is buffering. Please wait...',
            //   '',
            //   { timeOut: 3000 }
            // );
          }
        }, 2000);
      });

      // Handle when video can continue playing (buffering stopped)
      video.addEventListener('canplay', () => {
        if (this.isVideoBuffering) {
          console.log('Video buffering stopped, can play');
          this.isVideoBuffering = false;
          this.isVideoPlayerLoading = false;

          // Clear buffering timeout
          if (this.bufferingTimeout) {
            clearTimeout(this.bufferingTimeout);
            this.bufferingTimeout = null;
          }
        }
      });

      // Handle when video has enough data to play smoothly
      video.addEventListener('canplaythrough', () => {
        this.isVideoBuffering = false;
        this.isVideoPlayerLoading = false;

        // Clear buffering timeout
        if (this.bufferingTimeout) {
          clearTimeout(this.bufferingTimeout);
          this.bufferingTimeout = null;
        }
      });

      // Handle video errors
      video.addEventListener('error', (e) => {
        console.error('Splash video playback error:', e);
        this.isVideoBuffering = false;
        this.isVideoPlayerLoading = false;

        // Clear buffering timeout
        if (this.bufferingTimeout) {
          clearTimeout(this.bufferingTimeout);
          this.bufferingTimeout = null;
        }

        this.splashVideoError = 'Error playing splash video';
        // If video fails to play, proceed to videos
        this.currentStep = 'videos';
        this.fetchVideos();
      });

      // Try to play as soon as video can start playing (faster than loadeddata)
      video.addEventListener('canplay', () => {
        // Only update loading state if not buffering
        if (!this.isVideoBuffering) {
          this.isVideoPlayerLoading = false;
        }
        // Ensure controls are visible in case autoplay fails
        video.controls = true;

        // Only try to autoplay if not restoring progress
        // If restoring progress, wait for restoration to complete before playing
        if (!disableAutoplay) {
          // Try to play video immediately
          const playPromise = video.play();
          if (playPromise !== undefined) {
            playPromise.then(() => {
              // Autoplay started successfully, unmute after starting (only on initial autoplay)
              // Don't hide controls here - let the 'play' event handler do it
              if (!this.hasInitialUnmute) {
                video.muted = false;
                this.hasInitialUnmute = true;
              }
              console.log('Splash video autoplay started');
            }).catch((error) => {
              console.error('Error autoplaying splash video:', error);
              // If autoplay fails (browser restrictions), keep controls enabled and unmute (only on initial attempt)
              video.controls = true;
              if (!this.hasInitialUnmute) {
                video.muted = false;
                this.hasInitialUnmute = true;
              }
              this.isVideoPlayerLoading = false;
              this.toastr.info(
                this.translate.instant('GUEST_REGISTRATION.PLEASE_PLAY_VIDEO') ||
                'Please click play to watch the video'
              );
            });
          } else {
            // If play() returns undefined, ensure controls are enabled for manual play
            video.controls = true;
            if (!this.hasInitialUnmute) {
              video.muted = false;
              this.hasInitialUnmute = true;
            }
            this.isVideoPlayerLoading = false;
          }
        } else {
          // If restoring progress, unmute but don't play yet - wait for restoration (only on initial setup)
          if (!this.hasInitialUnmute) {
            video.muted = false;
            this.hasInitialUnmute = true;
          }
          console.log('Splash video ready - waiting for progress restoration');
        }
      });

      // Also try on loadedmetadata for even faster start
      video.addEventListener('loadedmetadata', () => {
        // Ensure controls are visible
        video.controls = true;
        // Try to play if canplay hasn't fired yet
        if (video.readyState >= 3 && !disableAutoplay) { // HAVE_FUTURE_DATA
          const playPromise = video.play();
          if (playPromise !== undefined) {
            playPromise.then(() => {
              this.isVideoPlayerLoading = false;
              // Only unmute on initial autoplay if user hasn't muted
              if (!this.hasInitialUnmute && !this.userMutedVideo) {
                video.muted = false;
                this.hasInitialUnmute = true;
              } else if (this.userMutedVideo) {
                video.muted = true;
              }
              // Don't hide controls here - let the 'play' event handler do it
              console.log('Splash video autoplay started (from loadedmetadata)');
            }).catch((error) => {
              // Will retry on canplay, but keep controls enabled
              console.log('Autoplay failed on loadedmetadata, will retry on canplay:', error);
              video.controls = true;
              // Only unmute on initial attempt if user hasn't muted
              if (!this.hasInitialUnmute && !this.userMutedVideo) {
                video.muted = false;
                this.hasInitialUnmute = true;
              } else if (this.userMutedVideo) {
                video.muted = true;
              }
            });
          }
        }
      });

      // Hide controls only after video is actually playing (not just when play() is called)
      let playStarted = false;
      let controlsHidden = false;

      video.addEventListener('playing', () => {
        // Video is actually playing now, hide controls after a delay
        playStarted = true;
        setTimeout(() => {
          if (!video.paused && video.currentTime > 0) {
            video.controls = false;
            controlsHidden = true;
          }
        }, 1500);
      });

      // Keep controls visible if video is paused or hasn't started
      video.addEventListener('pause', () => {
        // If video is paused, show controls so user can resume
        if (video.currentTime > 0 && !video.ended) {
          video.controls = true;
          controlsHidden = false;
        }
      });

      // Show controls on hover if they were hidden
      const videoContainer = video.parentElement;
      if (videoContainer) {
        videoContainer.addEventListener('mouseenter', () => {
          if (controlsHidden && !video.paused && !video.ended) {
            video.controls = true;
          }
        });

        videoContainer.addEventListener('mouseleave', () => {
          if (controlsHidden && !video.paused && !video.ended) {
            video.controls = false;
          }
        });
      }

      // Method 1: Lock playback rate to 1.0 (normal speed) - do this once
      try {
        // Prevent user from changing playback rate by locking it
        let playbackRateLocked = false;
        const originalPlaybackRate = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate');
        if (!playbackRateLocked) {
          Object.defineProperty(video, 'playbackRate', {
            get: function () {
              return 1.0; // Always return normal speed
            },
            set: function (value) {
              // Ignore any attempts to change playback rate
              // Force it to remain at 1.0
              if (originalPlaybackRate && originalPlaybackRate.set) {
                originalPlaybackRate.set.call(this, 1.0);
              }
            },
            configurable: false,
            enumerable: true
          });
          playbackRateLocked = true;
        }
      } catch (e) {
        console.warn('Could not lock playback rate:', e);
      }

      // Method 2: Add CSS to hide playback speed button and overflow menu
      const style = document.createElement('style');
      style.id = 'splash-video-hide-speed';
      style.textContent = `
        .splash-video-player::-webkit-media-controls-playback-rate-button,
        .splash-video-player-container video::-webkit-media-controls-playback-rate-button,
        video.splash-video-player::-webkit-media-controls-playback-rate-button {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          width: 0 !important;
          height: 0 !important;
          pointer-events: none !important;
        }
        .splash-video-player::-webkit-media-controls-overlay-enclosure,
        .splash-video-player-container video::-webkit-media-controls-overlay-enclosure,
        video.splash-video-player::-webkit-media-controls-overlay-enclosure {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          width: 0 !important;
          height: 0 !important;
          pointer-events: none !important;
        }
      `;
      if (!document.getElementById('splash-video-hide-speed')) {
        document.head.appendChild(style);
      }

      // Method 3: Remove playback speed control using JavaScript - comprehensive approach
      const removePlaybackSpeedControl = () => {
        // Multiple attempts to ensure controls are removed
        const attempts = [0, 100, 300, 500, 1000, 2000];
        attempts.forEach((delay) => {
          setTimeout(() => {
            // Find and hide playback speed controls in DOM
            const videoContainer = video.parentElement;
            if (videoContainer) {
              // Find all elements that might be playback speed controls or overflow menu
              const allElements = videoContainer.querySelectorAll('*');
              allElements.forEach((el: any) => {
                const ariaLabel = (el.getAttribute?.('aria-label') || '').toLowerCase();
                const title = (el.getAttribute?.('title') || '').toLowerCase();
                const text = (el.textContent || '').toLowerCase();
                const className = (el.className || '').toLowerCase();
                const id = (el.id || '').toLowerCase();

                // Hide playback speed controls
                if (ariaLabel.includes('speed') ||
                  ariaLabel.includes('playback') ||
                  ariaLabel.includes('rate') ||
                  title.includes('speed') ||
                  title.includes('playback') ||
                  title.includes('rate') ||
                  text.includes('speed') ||
                  text.includes('playback') ||
                  text.includes('rate') ||
                  className.includes('playback-rate') ||
                  className.includes('speed')) {
                  el.style.display = 'none';
                  el.style.visibility = 'hidden';
                  el.style.opacity = '0';
                  el.style.width = '0';
                  el.style.height = '0';
                  el.style.pointerEvents = 'none';
                }

                // Hide overflow menu (three-dot menu)
                if (ariaLabel.includes('menu') ||
                  ariaLabel.includes('more') ||
                  ariaLabel.includes('options') ||
                  ariaLabel.includes('overflow') ||
                  title.includes('menu') ||
                  title.includes('more') ||
                  title.includes('options') ||
                  className.includes('overflow') ||
                  className.includes('menu') ||
                  className.includes('more') ||
                  id.includes('overflow') ||
                  id.includes('menu') ||
                  (el.tagName && el.tagName.toLowerCase() === 'button' &&
                    (ariaLabel.includes('more') || ariaLabel.includes('menu') ||
                      className.includes('overflow') || className.includes('menu')))) {
                  el.style.display = 'none';
                  el.style.visibility = 'hidden';
                  el.style.opacity = '0';
                  el.style.width = '0';
                  el.style.height = '0';
                  el.style.pointerEvents = 'none';
                }
              });
            }

            // Method 4: Remove playback speed from controls panel if accessible
            try {
              // Set controlsList attribute to disable playback speed in context menu and enable fullscreen
              video.setAttribute('controlsList', 'nodownload noremoteplayback noplaybackrate');

              // Also try to access controlsList API if available
              const controlsPanel = (video as any).controlsList;
              if (controlsPanel && controlsPanel.supports) {
                if (controlsPanel.supports('playbackrate')) {
                  // Some browsers support controlsList API
                  video.setAttribute('controlsList', 'nodownload noremoteplayback noplaybackrate');
                }
              }
            } catch (e) {
              // Ignore errors
            }
          }, delay);
        });
      };

      // Use MutationObserver to catch dynamically added controls
      const observer = new MutationObserver(() => {
        removePlaybackSpeedControl();
      });

      // Observe changes to video element and its parent
      if (video.parentElement) {
        observer.observe(video.parentElement, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'style']
        });
      }

      // Remove playback speed when video loads and at various stages
      video.addEventListener('loadedmetadata', removePlaybackSpeedControl);
      video.addEventListener('canplay', removePlaybackSpeedControl);
      video.addEventListener('play', removePlaybackSpeedControl);
      video.addEventListener('loadeddata', removePlaybackSpeedControl);
      video.addEventListener('progress', removePlaybackSpeedControl);

      // Also remove on controls visibility changes
      video.addEventListener('mouseenter', removePlaybackSpeedControl);
      video.addEventListener('mouseleave', removePlaybackSpeedControl);

      // Initial removal attempt
      removePlaybackSpeedControl();

      // Prevent right-click context menu (to prevent download/skip)
      video.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        return false;
      });

      // Prevent keyboard shortcuts that could skip video (arrow keys, space, etc.)
      video.addEventListener('keydown', (e) => {
        // Prevent arrow keys (seeking), space (play/pause), and other media keys
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Space'].includes(e.key)) {
          e.preventDefault();
          e.stopPropagation();
        }
      });

      // Restore video progress if user was watching before (for refresh/login scenarios)
      // This will restore the saved progress position
      this.restoreSplashVideoProgress();

      // Load video
      video.load();
    }
  }

  public onSplashVideoCompleted(): void {
    // Mark video as completed (enable continue button)
    this.splashVideoWatched = true;
    this.cdr.detectChanges();

    // Save final progress
    if (this.splashVideoPlayer && this.splashVideoPlayer.duration > 0) {
      this.saveSplashVideoProgress();
    }

    // Clear saved progress since video is completed
    const userId = this.guestUserId || this.userId;
    if (userId) {
      localStorage.removeItem(`${this.SPLASH_VIDEO_PROGRESS_KEY}_${userId}`);
    }

    // Mark splash video as completed in localStorage (for fallback)
    this.markSplashVideoAsCompleted();

    // Call watchSplashVideo API to mark video as watched on server
    this.callWatchSplashVideoAPI();
  }

  public onContinueToVideos(): void {
    // Mark splash video as watched even if not fully completed
    if (!this.isSplashVideoWatched && this.hasWatchedMinimumTime) {
      // Call watchSplashVideo API to mark video as watched on server
      this.callWatchSplashVideoAPI();
      // Mark as completed locally
      this.markSplashVideoAsCompleted();
    }

    // Navigate to videos section with URL routing
    this.navigateToStep('videos');
    this.fetchVideos();
  }

  public openAppStore(): void {
    // FIFA App Store URL
    const fifaAppStoreUrl = 'https://apps.apple.com/app/id1460799420';
    window.open(fifaAppStoreUrl, '_blank');
  }

  private markSplashVideoAsCompleted(): void {
    const userId = this.guestUserId || this.userId;
    if (userId) {
      localStorage.setItem(`${this.SPLASH_VIDEO_COMPLETED_KEY}_${userId}`, 'true');
    }
  }

  private isSplashVideoCompleted(): boolean {
    const userId = this.guestUserId || this.userId;
    if (!userId) {
      return false;
    }
    return localStorage.getItem(`${this.SPLASH_VIDEO_COMPLETED_KEY}_${userId}`) === 'true';
  }

  private clearSplashVideoCompleted(): void {
    const userId = this.guestUserId || this.userId;
    if (userId) {
      localStorage.removeItem(`${this.SPLASH_VIDEO_COMPLETED_KEY}_${userId}`);
    }
  }

  // Check if splash video is watched using watchSplashVideo API and getWatchVideoDetail API
  private checkSplashVideoWatchedStatus(callback?: () => void): void {
    if (!this.guestUserId && !this.userId) {
      console.warn('No user ID available to check splash video status');
      this.isSplashVideoWatched = false;
      if (callback) callback();
      return;
    }

    const userId = this.guestUserId || this.userId;
    const lang = this.getCurrentLanguage();

    // First, fetch splash video to get the videoId (if not already available)
    // Then check both watchSplashVideo and getWatchVideoDetail APIs
    if (!this.splashVideoId) {
      // Fetch splash video first to get the ID
      const splashParams = { lang: lang };
      this.api.getData(this.api.apiUrl.getSplashVideo, splashParams).subscribe({
        next: (splashResponse: any) => {
          if (splashResponse && splashResponse.status === 200 && splashResponse.data) {
            // Extract splash video ID
            this.splashVideoId = splashResponse.data?._id ||
              splashResponse.data?.id ||
              splashResponse.data?.splashVideo?._id ||
              splashResponse.data?.splashVideo?.id || '';

            // Now check both APIs with the videoId
            this.checkSplashVideoStatusWithVideoId(userId, lang, callback);
          } else {
            // If we can't get videoId, fallback to watchSplashVideo API only
            this.checkSplashVideoStatusWithWatchSplashVideoAPI(userId, lang, callback);
          }
        },
        error: (error) => {
          console.error('Error fetching splash video for ID:', error);
          // Fallback to watchSplashVideo API only
          this.checkSplashVideoStatusWithWatchSplashVideoAPI(userId, lang, callback);
        }
      });
    } else {
      // We already have splashVideoId, check both APIs
      this.checkSplashVideoStatusWithVideoId(userId, lang, callback);
    }
  }

  // Check splash video status using both watchSplashVideo and getWatchVideoDetail APIs
  private checkSplashVideoStatusWithVideoId(userId: string, lang: string, callback?: () => void): void {
    let watchSplashVideoChecked = false;
    let getWatchVideoDetailChecked = false;
    let finalStatus = false;

    const checkComplete = () => {
      if (watchSplashVideoChecked && getWatchVideoDetailChecked) {
        this.isSplashVideoWatched = finalStatus;
        console.log('Final splash video watched status:', this.isSplashVideoWatched);
        if (callback) callback();
      }
    };

    // Check watchSplashVideo API
    const watchSplashParams = { lang: lang, userId: userId };
    this.api.getData(this.api.apiUrl.watchSplashVideo, watchSplashParams).subscribe({
      next: (response: any) => {
        console.log('watchSplashVideo API response (check status):', response);
        watchSplashVideoChecked = true;

        if (response && response.status === 200) {
          const isWatched = response.data?.isWatched === true ||
            response.data?.watched === true ||
            response.data?.status === 'watched' ||
            response.data?.status === 'completed' ||
            (response.data && Object.keys(response.data).length > 0);

          if (isWatched) {
            finalStatus = true;
          }
        }
        checkComplete();
      },
      error: (error) => {
        console.error('Error checking splash video watched status (watchSplashVideo):', error);
        watchSplashVideoChecked = true;
        checkComplete();
      }
    });

    // Check getWatchVideoDetail API (only if we have splashVideoId AND watchVideo has been called before).
    // This guarantees that getWatchVideoDetail is never called before the initial watchVideo history exists.
    if (this.splashVideoId && this.hasCalledWatchVideoForSplash) {
      const watchDetailParams = {
        lang: lang,
        userId: userId,
        videoId: this.splashVideoId
      };

      this.api.getData(this.api.apiUrl.getWatchVideoDetail, watchDetailParams).subscribe({
        next: (response: any) => {
          console.log('getWatchVideoDetail API response for splash video status:', response);
          getWatchVideoDetailChecked = true;

          if (response && response.status === 200 && response.data) {
            const videoData = response.data?.getGuestUserVideo || response.data;
            const status = videoData?.status || response.data?.status;

            // If status is "watched" or "completed", mark as watched
            if (status === 'watched' || status === 'completed') {
              finalStatus = true;
              console.log('Splash video status from getWatchVideoDetail is "watched" - skipping splash screen');
            }
          }
          checkComplete();
        },
        error: (error) => {
          console.error('Error checking splash video watched status (getWatchVideoDetail):', error);
          getWatchVideoDetailChecked = true;
          checkComplete();
        }
      });
    } else {
      // No videoId available or watchVideo has not been called yet, skip getWatchVideoDetail check
      getWatchVideoDetailChecked = true;
      checkComplete();
    }
  }

  // Fallback: Check splash video status using only watchSplashVideo API
  private checkSplashVideoStatusWithWatchSplashVideoAPI(userId: string, lang: string, callback?: () => void): void {
    const params = {
      lang: lang,
      userId: userId
    };

    console.log('Checking splash video watched status with params:', params);

    this.api.getData(this.api.apiUrl.watchSplashVideo, params).subscribe({
      next: (response: any) => {
        console.log('watchSplashVideo API response (check status):', response);

        if (response && response.status === 200) {
          this.isSplashVideoWatched = response.data?.isWatched === true ||
            response.data?.watched === true ||
            response.data?.status === 'watched' ||
            response.data?.status === 'completed' ||
            (response.data && Object.keys(response.data).length > 0);

          console.log('Splash video watched status:', this.isSplashVideoWatched);
        } else {
          this.isSplashVideoWatched = false;
        }

        if (callback) callback();
      },
      error: (error) => {
        console.error('Error checking splash video watched status:', error);
        this.isSplashVideoWatched = false;
        if (callback) callback();
      }
    });
  }

  // Call watchSplashVideo API when video is completed
  private callWatchSplashVideoAPI(): void {
    if (!this.guestUserId && !this.userId) {
      console.warn('No user ID available to call watchSplashVideo API');
      return;
    }

    const userId = this.guestUserId || this.userId;
    const lang = this.getCurrentLanguage();

    // API expects userld (userId) as query parameter
    const params = {
      lang: lang,
      userId: userId // Note: API uses "userld" (typo in API docs, but we use it as-is)
    };

    console.log('Calling watchSplashVideo API with params:', params);

    this.api.getData(this.api.apiUrl.watchSplashVideo, params).subscribe({
      next: (response: any) => {
        console.log('watchSplashVideo API response (mark as watched):', response);

        if (response && response.status === 200) {
          // Mark as watched after successful API call
          this.isSplashVideoWatched = true;
          console.log('Splash video marked as watched successfully');
        }
      },
      error: (error) => {
        console.error('Error calling watchSplashVideo API:', error);
        // Even on error, mark as watched locally since video was completed
        this.isSplashVideoWatched = true;
      }
    });
  }

  public onSplashVideoMetadataLoaded(): void {
    if (this.splashVideoPlayer) {
      this.videoDuration = this.splashVideoPlayer.duration;
      this.isVideoPlayerLoading = false;
    }
  }

  public onSplashVideoTimeUpdate(): void {
    if (this.splashVideoPlayer && this.videoDuration > 0) {
      this.videoProgress = (this.splashVideoPlayer.currentTime / this.videoDuration) * 100;

      // Enable continue button after minimum watch time (user doesn't need to complete video)
      if (!this.hasWatchedMinimumTime && this.splashVideoPlayer.currentTime >= this.MINIMUM_WATCH_TIME) {
        this.hasWatchedMinimumTime = true;
        this.splashVideoWatched = true;
        this.cdr.detectChanges();
        console.log('Minimum watch time reached, continue button enabled');
      }
    }
  }

  public onSplashVideoWaiting(): void {
    // Video is waiting for data (buffering)
    this.isVideoBuffering = true;
    this.isVideoPlayerLoading = true;

    // Clear any existing timeout
    if (this.bufferingTimeout) {
      clearTimeout(this.bufferingTimeout);
    }

    // Show buffering message after 2 seconds if still buffering
    this.bufferingTimeout = setTimeout(() => {
      if (this.isVideoBuffering && this.splashVideoPlayer) {
        // this.toastr.info(
        //   this.translate.instant('GUEST_REGISTRATION.VIDEO_BUFFERING') ||
        //   'Video is buffering. Please wait...',
        //   '',
        //   { timeOut: 3000 }
        // );
      }
    }, 2000);
  }

  public onSplashVideoCanPlay(): void {
    // Video has enough data to play
    if (this.isVideoBuffering) {
      this.isVideoBuffering = false;

      // Clear buffering timeout
      if (this.bufferingTimeout) {
        clearTimeout(this.bufferingTimeout);
        this.bufferingTimeout = null;
      }
    }

    // Loading is handled in setupSplashVideoPlayer event listeners
    // This is just a backup
    if (this.splashVideoPlayer && !this.splashVideoPlayer.paused) {
      this.isVideoPlayerLoading = false;
    }
  }

  public onSplashVideoPlay(): void {
    // When video starts playing, preserve user's mute preference
    // Only unmute on initial play if user hasn't manually muted
    if (this.splashVideoPlayer) {
      // Don't force unmute - preserve user's mute preference
      // Only do initial unmute if this is the first time
      if (!this.hasInitialUnmute && !this.userMutedVideo) {
        this.splashVideoPlayer.muted = false;
        this.hasInitialUnmute = true;
      } else if (this.userMutedVideo) {
        // If user has muted, keep it muted
        this.splashVideoPlayer.muted = true;
      }
      this.isVideoPlayerLoading = false;
      // Keep controls visible initially - they'll be hidden by the 'playing' event
      this.splashVideoPlayer.controls = true;
    }
  }

  private saveSplashVideoProgress(): void {
    // Save splash video progress when user closes tab or logs out
    // Same approach as saveVideoProgressOnTabClose - save to localStorage and call API
    if (this.splashVideoPlayer && this.splashVideoUrl) {
      const userId = this.guestUserId || this.userId;
      if (userId) {
        try {
          const currentTime = this.splashVideoPlayer.currentTime;
          const duration = this.splashVideoPlayer.duration;

          // Save if video has valid duration and currentTime is valid
          // Same validation as regular video section
          if (duration > 0 && !isNaN(duration) && currentTime >= 0 && !isNaN(currentTime)) {
            const minutesWatched = Math.floor(currentTime / 60);

            // Save progress data same structure as regular video section
            const progressData = {
              currentTime: currentTime,
              lastPosition: currentTime,
              totalDuration: duration,
              minutesWatched: minutesWatched,
              duration: duration,
              timestamp: Date.now()
            };

            // Use synchronous localStorage to ensure it's saved even on page unload
            // This is critical for tab close/logout scenarios - same as regular videos
            localStorage.setItem(`${this.SPLASH_VIDEO_PROGRESS_KEY}_${userId}`, JSON.stringify(progressData));
            console.log('Splash video progress saved:', currentTime.toFixed(2), '/', duration.toFixed(2), `(${minutesWatched} minutes)`);

            // Try to call API to update watch time (same as regular video section)
            // May not complete if tab is closing, but localStorage will have it
            try {
              this.updateSplashVideoProgress(currentTime, duration);
            } catch (error) {
              // Ignore errors during tab close
              console.log('Could not update splash video API on tab close, but progress saved to localStorage');
            }
          }
        } catch (error) {
          console.error('Error saving splash video progress:', error);
        }
      }
    }
  }

  private updateSplashVideoLanguage(): void {
    // Update title and description based on current language
    if (!this.splashVideoResponseData) {
      return;
    }

    const currentLang = this.getCurrentLanguage();
    const title = currentLang === 'ar'
      ? (this.splashVideoResponseData?.title_ar || this.splashVideoResponseData?.splashVideo?.title_ar || '')
      : (this.splashVideoResponseData?.title_en || this.splashVideoResponseData?.splashVideo?.title_en || '');
    const description = currentLang === 'ar'
      ? (this.splashVideoResponseData?.descriptionAr || this.splashVideoResponseData?.splashVideo?.descriptionAr || '')
      : (this.splashVideoResponseData?.description || this.splashVideoResponseData?.splashVideo?.description || '');

    this.splashVideoTitle = title || 'Learning Through Football: Training and Educational Sessions via the FIFA for Schools Platform';
    this.splashVideoDescription = description || 'An official educational platform launched by the International Federation of Association Football (FIFA) that aims to integrate football into the school environment as an educational tool.';

    this.cdr.detectChanges();
  }

  private restoreSplashVideoProgress(): void {
    // Restore splash video progress when user returns (on login/refresh)
    // First try to get watch time from API, then fallback to localStorage
    const userId = this.guestUserId || this.userId;
    if (!userId || !this.splashVideoUrl) {
      console.log('Cannot restore splash video progress - missing userId or videoUrl');
      return;
    }

    // Only restore if video hasn't been completed
    if (this.isSplashVideoCompleted() || this.isSplashVideoWatched) {
      console.log('Splash video already completed, skipping progress restoration');
      return;
    }

    // First, try to fetch watch time from API (most accurate).
    // We do NOT call watchVideo again here; watchVideo is intended to be
    // triggered only once (at initial registration). Subsequent visits may
    // see a 404 from getWatchVideoDetail if the backend has no history yet.
    if (this.splashVideoId && userId) {
      this.fetchSplashVideoWatchTimeFromAPI(userId);
    } else {
      // Fallback to localStorage if API call not possible
      this.restoreSplashVideoProgressFromLocalStorage(userId);
    }
  }

  // Fetch splash video watch time from API
  private fetchSplashVideoWatchTimeFromAPI(userId: string): void {
    const lang = this.getCurrentLanguage();

    // API expects userld (userId) and videold (videoId) as query parameters
    const params = {
      lang: lang,
      userId: userId, // Note: API uses "userld" (typo in API docs, but we use it as-is)
      videoId: this.splashVideoId // Note: API uses "videold" (typo in API docs, but we use it as-is)
    };

    console.log('Fetching splash video watch time from API with params:', params);

    this.api.getData(this.api.apiUrl.getWatchVideoDetail, params).subscribe({
      next: (response: any) => {
        console.log('getWatchVideoDetail API response for splash video:', response);

        if (response && response.status === 200 && response.data) {
          // Extract watch time from API response
          // API response structure: response.data.getGuestUserVideo.watchedTime
          const videoData = response.data?.getGuestUserVideo || response.data;

          const watchedTime = videoData?.watchedTime ||
            videoData?.watchTime ||
            response.data?.watchedTime ||
            response.data?.watchTime ||
            videoData?.lastPosition ||
            response.data?.lastPosition ||
            videoData?.currentTime ||
            response.data?.currentTime ||
            0;
          const totalTime = videoData?.totalTime ||
            videoData?.totalDuration ||
            response.data?.totalTime ||
            response.data?.totalDuration ||
            videoData?.duration ||
            response.data?.duration ||
            0;
          const status = videoData?.status || response.data?.status || 'pending';

          console.log('Extracted video data - watchedTime:', watchedTime, 'totalTime:', totalTime, 'status:', status);

          // Only restore if video is not completed and has valid watch time
          // Allow restoration even if totalTime is 0 (will use video's actual duration)
          if (status !== 'watched' && status !== 'completed' && watchedTime > 0) {
            console.log('Splash video watch time from API:', watchedTime, '/', totalTime || 'video duration');
            this.applySplashVideoProgress(watchedTime, totalTime);
          } else if (status === 'watched' || status === 'completed') {
            // Video is already watched, mark as completed
            this.isSplashVideoWatched = true;
            this.splashVideoWatched = true;
            console.log('Splash video already watched according to API');
          } else {
            // No valid watch time from API, try localStorage
            this.restoreSplashVideoProgressFromLocalStorage(userId);
          }
        } else {
          // API response not valid, try localStorage
          this.restoreSplashVideoProgressFromLocalStorage(userId);
        }
      },
      error: (error) => {
        console.error('Error fetching splash video watch time from API:', error);
        // On error, fallback to localStorage
        this.restoreSplashVideoProgressFromLocalStorage(userId);
      }
    });
  }

  // Restore splash video progress from localStorage (fallback)
  private restoreSplashVideoProgressFromLocalStorage(userId: string): void {
    const progressKey = `${this.SPLASH_VIDEO_PROGRESS_KEY}_${userId}`;
    const savedProgress = localStorage.getItem(progressKey);

    if (savedProgress) {
      try {
        const progressData = JSON.parse(savedProgress);
        console.log('Found saved splash video progress in localStorage:', progressData);

        if (progressData.currentTime > 0 && progressData.duration > 0) {
          this.applySplashVideoProgress(progressData.currentTime, progressData.duration);
        } else {
          console.log('No valid progress data in localStorage');
        }
      } catch (error) {
        console.error('Error parsing saved splash video progress:', error);
      }
    } else {
      console.log('No saved splash video progress found in localStorage for userId:', userId);
    }
  }

  // Apply splash video progress to the video player
  private applySplashVideoProgress(watchedTime: number, totalTime: number): void {
    if (!this.splashVideoPlayer || watchedTime <= 0) {
      console.log('Cannot apply splash video progress - missing player or invalid watch time:', watchedTime);
      return;
    }

    console.log('Attempting to restore splash video progress - watchedTime:', watchedTime, 'totalTime:', totalTime);

    // Wait for video element to be available and ready
    const restoreProgress = () => {
      if (!this.splashVideoPlayer) {
        console.log('Video player not available for restoration');
        return;
      }

      // Get actual video duration (use API totalTime if available, otherwise use video's duration)
      const actualDuration = totalTime > 0 ? totalTime : (this.splashVideoPlayer.duration || 0);
      console.log('Video readyState:', this.splashVideoPlayer.readyState, 'duration:', actualDuration || this.splashVideoPlayer.duration);

      // Only restore if watchedTime is valid and less than duration (or duration is 0/unknown)
      if (watchedTime > 0 && (actualDuration === 0 || watchedTime < actualDuration)) {
        // Set flag to prevent seek prevention from interfering
        const lastValidTimeRef = (this as any).splashVideoLastValidTime;
        if (lastValidTimeRef) {
          lastValidTimeRef.value = watchedTime;
        }

        // Set a flag to indicate we're restoring progress (prevents seek prevention)
        (this as any).isRestoringSplashProgress = true;

        // Pause video first to prevent it from playing from beginning
        this.splashVideoPlayer.pause();

        // Wait for video to have enough data before seeking
        const setVideoPosition = () => {
          if (!this.splashVideoPlayer) return;

          // Check if we have enough buffered data at the target position
          const hasEnoughData = () => {
            if (!this.splashVideoPlayer) return false;

            // Check if we have buffered data at or near the target position
            const buffered = this.splashVideoPlayer.buffered;
            if (buffered.length > 0) {
              // Check if the target time is within buffered ranges
              for (let i = 0; i < buffered.length; i++) {
                if (watchedTime >= buffered.start(i) && watchedTime <= buffered.end(i)) {
                  return true;
                }
                // Also check if we're close to a buffered range (within 2 seconds)
                if (Math.abs(watchedTime - buffered.start(i)) < 2 || Math.abs(watchedTime - buffered.end(i)) < 2) {
                  return true;
                }
              }
            }
            return false;
          };

          // Wait for enough buffered data before seeking
          const attemptSeek = () => {
            if (!this.splashVideoPlayer) return;

            // If we have enough data or readyState is high enough, seek
            if (hasEnoughData() || this.splashVideoPlayer.readyState >= 3) {
              // Set the video to start from the saved watch time
              this.splashVideoPlayer.currentTime = watchedTime;
              console.log('Splash video currentTime set to:', watchedTime, 'actual currentTime:', this.splashVideoPlayer.currentTime);

              // Update lastValidTime to match restored position
              if (lastValidTimeRef) {
                lastValidTimeRef.value = watchedTime;
              }

              // Verify the position was set correctly
              setTimeout(() => {
                if (this.splashVideoPlayer) {
                  const actualPosition = this.splashVideoPlayer.currentTime;
                  console.log('Splash video position after set - expected:', watchedTime, 'actual:', actualPosition);

                  // If position wasn't set correctly, try again
                  if (Math.abs(actualPosition - watchedTime) > 0.5) {
                    console.log('Position not set correctly, retrying...');
                    this.splashVideoPlayer.currentTime = watchedTime;
                    if (lastValidTimeRef) {
                      lastValidTimeRef.value = watchedTime;
                    }
                  } else {
                    // Position set correctly, clear restoration flag after a delay
                    setTimeout(() => {
                      (this as any).isRestoringSplashProgress = false;
                      console.log('Splash video restoration complete, seek prevention re-enabled');
                    }, 500);
                  }
                }
              }, 100);
            } else {
              // Wait a bit more for data to buffer
              setTimeout(() => {
                if (this.splashVideoPlayer) {
                  attemptSeek();
                }
              }, 200);
            }
          };

          attemptSeek();
        };

        // Wait for video to have enough data before seeking
        // Prefer canplaythrough (readyState >= 4) to ensure enough data is buffered
        if (this.splashVideoPlayer.readyState >= 4) {
          // Video has enough data buffered, safe to seek
          setVideoPosition();
        } else if (this.splashVideoPlayer.readyState >= 3) {
          // Video has future data, might be safe but wait a bit
          setTimeout(() => setVideoPosition(), 300);
        } else {
          // Wait for canplaythrough event (readyState >= 4) to ensure enough data is buffered
          const onCanPlayThrough = () => {
            console.log('Video can play through, safe to restore position');
            setVideoPosition();
          };
          this.splashVideoPlayer.addEventListener('canplaythrough', onCanPlayThrough, { once: true });

          // Also wait for canplay as backup (readyState >= 3)
          const onCanPlay = () => {
            if (this.splashVideoPlayer && Math.abs(this.splashVideoPlayer.currentTime - watchedTime) > 0.5) {
              console.log('Setting position on canplay event (backup)');
              setTimeout(() => setVideoPosition(), 200);
            }
          };
          this.splashVideoPlayer.addEventListener('canplay', onCanPlay, { once: true });

          // Fallback: wait for loadeddata (readyState >= 2)
          const onLoadedData = () => {
            console.log('Video loaded data, attempting to restore position');
            setTimeout(() => setVideoPosition(), 500);
          };
          this.splashVideoPlayer.addEventListener('loadeddata', onLoadedData, { once: true });
        }

        // Update progress bar and duration
        if (actualDuration > 0) {
          this.videoProgress = (watchedTime / actualDuration) * 100;
          this.videoDuration = actualDuration;
        } else {
          // If duration not available yet, update when it becomes available
          const updateProgress = () => {
            if (this.splashVideoPlayer && this.splashVideoPlayer.duration > 0) {
              this.videoDuration = this.splashVideoPlayer.duration;
              this.videoProgress = (watchedTime / this.splashVideoPlayer.duration) * 100;
              console.log('Progress bar updated - watchedTime:', watchedTime, 'duration:', this.splashVideoPlayer.duration, 'progress:', this.videoProgress);
              this.cdr.detectChanges();
            }
          };
          this.splashVideoPlayer.addEventListener('loadedmetadata', updateProgress, { once: true });
          this.splashVideoPlayer.addEventListener('durationchange', updateProgress, { once: true });
        }

        // Wait for seeked event to confirm position is set
        const onSeeked = () => {
          if (this.splashVideoPlayer) {
            console.log('Splash video seeked to saved position:', this.splashVideoPlayer.currentTime);
            this.cdr.detectChanges();
          }
        };
        this.splashVideoPlayer.addEventListener('seeked', onSeeked, { once: true });

        this.cdr.detectChanges();
        console.log('Splash video restoration initiated - will start from:', watchedTime, 'seconds');
      } else {
        console.log('Splash video progress not restored - watchedTime:', watchedTime, 'duration:', actualDuration);
      }
    };

    // Try to restore immediately if video has loaded metadata
    if (this.splashVideoPlayer.readyState >= 1) {
      // Video has metadata, restore immediately
      console.log('Video has metadata, restoring immediately');
      restoreProgress();
    } else {
      // Wait for video to load metadata
      console.log('Waiting for video metadata to load...');
      this.splashVideoPlayer.addEventListener('loadedmetadata', () => {
        console.log('Video metadata loaded, restoring progress');
        restoreProgress();
      }, { once: true });

      // Also try after a delay in case the event already fired
      setTimeout(() => {
        if (this.splashVideoPlayer && this.splashVideoPlayer.readyState >= 1) {
          console.log('Video ready after timeout, restoring progress');
          restoreProgress();
        } else if (this.splashVideoPlayer) {
          // Still waiting, add listener again
          this.splashVideoPlayer.addEventListener('loadedmetadata', () => {
            console.log('Video metadata loaded (retry), restoring progress');
            restoreProgress();
          }, { once: true });
        }
      }, 200);
    }
  }

  private loadCertificateData(): void {
    // Load username for certificate
    const storedUsername = localStorage.getItem('guest_login_users');
    this.username = storedUsername || '';

    // Get current language
    const currentLang = this.getCurrentLanguage();

    // Clear certificate cache if language doesn't match
    if (this.cachedCertificateLang !== currentLang) {
      this.cachedCertificateUrl = '';
      this.cachedCertificateLang = '';
    }

    // Ensure selectedRole and selectedGender are correct from profile if user logged in
    if (this.userTypeFromProfile && this.userTypeFromProfile.trim() !== '') {
      if (this.userTypeFromProfile === 'teacher') {
        this.selectedRole = 'Teacher';
      } else if (this.userTypeFromProfile === 'parent') {
        this.selectedRole = 'Parents';
      } else {
        this.selectedRole = 'Players';
      }
    }

    // Check sessionStorage for gender if not already set correctly
    const loginGender = sessionStorage.getItem('guest_login_gender');
    if (loginGender) {
      if (loginGender === 'girl' || loginGender === 'female') {
        this.selectedGender = 'Female';
      } else if (loginGender === 'boy' || loginGender === 'male') {
        this.selectedGender = 'Male';
      }
    }

    // Force change detection to ensure certificate displays correctly
    this.cdr.detectChanges();

    // Do not pre-generate certificate URL - only generate when user clicks download button
    // The API should only be called when user actually clicks the download icon
  }

  private loadQuizResultsForCertificate(checkUser: any, data: any): void {
    // Load quiz results for display on certificate page
    if (checkUser?.correctAnswerCount !== undefined) {
      this.quizCorrectAnswersCount = checkUser.correctAnswerCount;
    } else if (data?.correctAnswerCount !== undefined) {
      this.quizCorrectAnswersCount = data.correctAnswerCount;
    }

    if (checkUser?.totalQuestion !== undefined) {
      this.quizTotalQuestionsCount = checkUser.totalQuestion;
    } else if (data?.totalQuestion !== undefined) {
      this.quizTotalQuestionsCount = data.totalQuestion;
    }
  }

  private getFileName(url: string): string {
    return url.split('/').pop() || 'certificate.zip';
  }



  public shareOnSocial(platform: string): void {
    const certificateElement = document.getElementById('certificate-content');
    if (!certificateElement) {
      this.toastr.error('Certificate not found');
      return;
    }

    // Show loading message
    this.toastr.info('Preparing certificate for sharing...', '', { timeOut: 2000 });

    // Capture certificate as image
    html2canvas(certificateElement, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#1a3c91'
    }).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');

      // Convert base64 to blob for sharing
      this.dataURLtoBlob(imgData).then((blob) => {
        const file = new File([blob], `Certificate_${this.userName || 'Guest'}.png`, { type: 'image/png' });
        const imageUrl = URL.createObjectURL(file);

        // Share based on platform
        switch (platform.toLowerCase()) {
          case 'whatsapp':
            this.shareOnWhatsApp(imageUrl);
            break;
          case 'twitter':
            this.shareOnTwitter(imageUrl);
            break;
          case 'linkedin':
            this.shareOnLinkedIn(imageUrl);
            break;
          case 'instagram':
            // Instagram doesn't support direct sharing via URL
            // Download the image so user can upload manually
            this.downloadCertificateImage(imgData);
            this.toastr.info('Image downloaded. Please upload it to Instagram manually.');
            break;
          default:
            // Fallback: use Web Share API if available
            this.shareViaWebAPI(file);
        }
      });
    }).catch((error) => {
      console.error('Error generating image:', error);
      this.toastr.error('Failed to prepare certificate for sharing. Please try again.');
    });
  }

  private dataURLtoBlob(dataURL: string): Promise<Blob> {
    return fetch(dataURL).then(res => res.blob());
  }

  private shareOnWhatsApp(imageUrl: string): void {
    // WhatsApp Web share URL
    const text = encodeURIComponent(`Check out my certificate of completion!`);
    const whatsappUrl = `https://wa.me/?text=${text}`;

    // Try to share with image using Web Share API first
    if (navigator.share && navigator.canShare) {
      fetch(imageUrl)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], 'certificate.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            navigator.share({
              files: [file],
              title: 'Certificate of Completion',
              text: 'Check out my certificate!'
            }).catch(() => {
              // Fallback to URL
              window.open(whatsappUrl, '_blank');
            });
          } else {
            window.open(whatsappUrl, '_blank');
          }
        });
    } else {
      window.open(whatsappUrl, '_blank');
    }
  }

  private shareOnTwitter(imageUrl: string): void {
    const text = encodeURIComponent(`Check out my certificate of completion!`);
    const twitterUrl = `https://twitter.com/intent/tweet?text=${text}`;

    // Try Web Share API first
    if (navigator.share) {
      fetch(imageUrl)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], 'certificate.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({
              files: [file],
              title: 'Certificate of Completion',
              text: 'Check out my certificate!'
            }).catch(() => {
              window.open(twitterUrl, '_blank');
            });
          } else {
            window.open(twitterUrl, '_blank');
          }
        });
    } else {
      window.open(twitterUrl, '_blank');
    }
  }

  private shareOnLinkedIn(imageUrl: string): void {
    const text = encodeURIComponent(`Check out my certificate of completion!`);
    const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`;

    // Try Web Share API first
    if (navigator.share) {
      fetch(imageUrl)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], 'certificate.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({
              files: [file],
              title: 'Certificate of Completion',
              text: 'Check out my certificate!'
            }).catch(() => {
              window.open(linkedInUrl, '_blank');
            });
          } else {
            window.open(linkedInUrl, '_blank');
          }
        });
    } else {
      window.open(linkedInUrl, '_blank');
    }
  }

  private shareViaWebAPI(file: File): void {
    if (navigator.share && navigator.canShare) {
      if (navigator.canShare({ files: [file] })) {
        navigator.share({
          files: [file],
          title: 'Certificate of Completion',
          text: 'Check out my certificate!'
        }).catch((error) => {
          console.error('Error sharing:', error);
          this.toastr.error('Sharing failed. Please try downloading the certificate instead.');
        });
      } else {
        this.toastr.error('Sharing not supported. Please download the certificate instead.');
      }
    } else {
      this.toastr.error('Sharing not supported in this browser. Please download the certificate instead.');
    }
  }

  private downloadCertificateImage(imgData: string): void {
    const link = document.createElement('a');
    link.download = `Certificate_${this.userName || 'Guest'}.png`;
    link.href = imgData;
    link.click();
  }

  public openSocialMedia(platform: string): void {
    let url = '';
    switch (platform.toLowerCase()) {
      case 'whatsapp':
        url = 'https://web.whatsapp.com/';
        break;
      case 'instagram':
        url = 'https://www.instagram.com/';
        break;
      case 'linkedin':
        url = 'https://www.linkedin.com/';
        break;
      case 'twitter':
        url = 'https://twitter.com/';
        break;
      default:
        return;
    }
    if (url) {
      window.open(url, '_blank');
    }
  }

  public isControlInvalid(controlName: string): boolean {
    const control = this.registrationForm.get(controlName);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  private initRegistrationForm(): void {
    this.registrationForm = this.fb.group({
      firstName: ['', Validators.required],
      middleName: [''],
      lastName: ['', Validators.required],
      idType: ['id', Validators.required],
      saudiId: ['', [Validators.required, Validators.pattern(this.api.constants.START_WITH_ONE), Validators.minLength(10), Validators.maxLength(10)]],
      iqamaId: [''],
      iqamaNationality: [''],
      password: ['', [Validators.required, Validators.minLength(7), Validators.maxLength(10)]],
      confirmPassword: ['', [Validators.required]]
    }, {
      validators: this.passwordMatchValidator
    });
    this.handleIdFieldValidation();
  }

  private initLoginForm(): void {
    this.loginForm = this.fb.group({
      id: ['', [Validators.required, Validators.pattern(this.api.constants.ONE_OR_TWO), Validators.minLength(10), Validators.maxLength(10)]],
      password: ['', [Validators.required]]
    });
  }

  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (!password || !confirmPassword) {
      return null;
    }

    if (password.value !== confirmPassword.value && confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    } else if (password.value === confirmPassword.value && confirmPassword.errors?.['passwordMismatch']) {
      confirmPassword.setErrors(null);
    }

    return null;
  }

  private loadNationalities(): void {
    this.api
      .getDataFromFile('assets/json-files/CountriesName.json')
      .subscribe((data: any): void => {
        const tempArr: any[] = [];
        Object.keys(data).forEach((key) => {
          tempArr.push(data[key]);
        });
        this.nationalities = tempArr;
      });
  }

  private handleIdFieldValidation(): void {
    const saudiIdControl = this.registrationForm.get('saudiId');
    const iqamaIdControl = this.registrationForm.get('iqamaId');
    const iqamaNationalityControl = this.registrationForm.get('iqamaNationality');

    if (this.selectedIdType === 'id') {
      saudiIdControl?.setValidators([Validators.required, Validators.pattern(this.api.constants.START_WITH_ONE), Validators.minLength(10), Validators.maxLength(10)]);
      iqamaIdControl?.setValidators([]);
      iqamaNationalityControl?.setValidators([]);
      iqamaIdControl?.setValue('');
      iqamaNationalityControl?.setValue('');
    } else {
      iqamaIdControl?.setValidators([Validators.required, Validators.pattern(this.api.constants.START_WITH_TWO), Validators.minLength(10), Validators.maxLength(10)]);
      iqamaNationalityControl?.setValidators([Validators.required]);
      saudiIdControl?.setValidators([]);
      saudiIdControl?.setValue('');
    }

    saudiIdControl?.updateValueAndValidity();
    iqamaIdControl?.updateValueAndValidity();
    iqamaNationalityControl?.updateValueAndValidity();
  }

  public areAllSurveyQuestionsAnswered(): boolean {
    if (!this.surveyQuestions || !this.surveyQuestions.length) {
      return true;
    }
    return this.surveyQuestions.every(question => !!question.selected);
  }

  public onIdInput(controlName: 'saudiId' | 'iqamaId'): void {
    const control = this.registrationForm.get(controlName);
    if (!control) {
      return;
    }
    let sanitized = (control.value || '').toString().replace(/\D/g, '');

    // Enforce starting digit based on ID type
    const requiredStartDigit = controlName === 'saudiId' ? '1' : '2';

    if (sanitized.length > 0) {
      // If the first character is not the required digit, replace it with the required digit
      if (sanitized[0] !== requiredStartDigit) {
        sanitized = requiredStartDigit + sanitized.substring(1);
      }
    }

    // Limit to 10 digits
    sanitized = sanitized.slice(0, 10);

    if (control.value !== sanitized) {
      control.setValue(sanitized, { emitEvent: false });
    }
  }

  public onIdKeyDown(event: KeyboardEvent, controlName: 'saudiId' | 'iqamaId'): void {
    const control = this.registrationForm.get(controlName);
    if (!control) {
      return;
    }

    const currentValue = (control.value || '').toString().replace(/\D/g, '');
    const requiredStartDigit = controlName === 'saudiId' ? '1' : '2';

    // If the field is empty and user is typing the first character
    if (currentValue.length === 0) {
      // Only allow the required starting digit (1 for National ID, 2 for Iqama ID)
      if (event.key !== requiredStartDigit && /[0-9]/.test(event.key)) {
        event.preventDefault();
        // Set the value to the required starting digit
        control.setValue(requiredStartDigit, { emitEvent: false });
      }
    }
  }

  private buildGuestPayload(includeAnswers: boolean = true) {
    const formValue = this.registrationForm.value;
    const lang = this.getCurrentLanguage();
    const isSaudi = this.selectedIdType === 'id';
    const primaryId = isSaudi ? formValue.saudiId : formValue.iqamaId;
    const nationalityCode = formValue.iqamaNationality;
    const nationalityObj = this.nationalities.find((nat) => nat.code === nationalityCode);
    const answers: any[] = [];

    if (this.participationQuestion && this.hasParticipationAnswer()) {
      answers.push(this.createAnswerRecord(this.participationQuestion, this.participationAnswer));
    }

    if (includeAnswers) {
      // Filter out gender-related questions if role is Parent
      const questionsToInclude = this.selectedRole === 'Parents'
        ? this.surveyQuestions.filter(question => {
          // Check if question is gender-related by examining question text or questionId
          const questionText = this.getQuestionText(question).toLowerCase();
          const questionId = (question.questionId || question.id || '').toString().toLowerCase();
          return !questionText.includes('gender') &&
            !questionText.includes('الجنس') &&
            !questionText.includes('النوع') &&
            !questionId.includes('gender');
        })
        : this.surveyQuestions;

      answers.push(
        ...questionsToInclude.map(question => this.createAnswerRecord(question, question.selected))
      );
    }

    // Get firstName, middleName, and lastName directly from form
    let firstName = (formValue.firstName || '').trim();
    let middleName = (formValue.middleName || '').trim();
    let lastName = (formValue.lastName || '').trim();

    // Build payload based on ID type
    const payload: any = {
      lang: lang,
      type: this.selectedRole === 'Players' ? 'player' : (this.selectedRole === 'Teacher' ? 'teacher' : 'parent'),
      firstName: firstName,
      middleName: middleName,
      lastName: lastName,
      signupAnswers: answers,
      password: formValue.password,
      confirmPassword: formValue.confirmPassword
    };

    // Only include gender if role is not Parents (gender is not required for Parents)
    if (this.selectedRole !== 'Parents' && this.selectedGender) {
      payload.gender = this.selectedGender === 'Male' ? 'boy' : 'girl';
    }

    // If Saudi ID (ID Number)
    if (isSaudi) {
      payload.id = primaryId;
      payload.saudiId = primaryId;
    } else {
      // If Iqama ID
      payload.id = primaryId;
      payload.iqamaId = primaryId;

      // Add iqamaNationality if available
      if (nationalityObj) {
        payload.iqamaNationality = [{
          code: nationalityObj.code,
          name: nationalityObj.name,
          name_ar: nationalityObj.name_ar
        }];
      }
    }

    return payload;
  }

  private getPrimaryIdValue(): string {
    return this.selectedIdType === 'id'
      ? this.registrationForm.value.saudiId
      : this.registrationForm.value.iqamaId;
  }

  private createAnswerRecord(question: SurveyQuestion, selectedValue: any) {
    const selectedOption = this.findOptionByValue(question, selectedValue);
    const correctness = this.resolveAnswerCorrectness(question, selectedOption, selectedValue);
    // Convert the selected value to boolean for answerValue (true for "yes", false for "no")
    const answerValue = this.toBoolean(selectedOption?.value ?? selectedValue);
    return {
      questionId: question.questionId ?? question.id ?? 'question',
      answerType: question.answerType || 'boolean',
      answerValue: answerValue !== undefined ? answerValue : false,
      isCorrect: correctness
    };
  }

  private hasParticipationAnswer(): boolean {
    return !(this.participationAnswer === undefined || this.participationAnswer === null || this.participationAnswer === '');
  }

  private findOptionByValue(question: SurveyQuestion, value: any) {
    if (!question?.options) {
      return undefined;
    }
    const normalizedValue = this.toBoolean(value);
    return question.options.find(option => {
      if (option.value === value || option.value == value) {
        return true;
      }
      const optionBool = this.toBoolean(option.value);
      return typeof normalizedValue === 'boolean' && typeof optionBool === 'boolean' && optionBool === normalizedValue;
    });
  }

  private fetchQuestions(): void {
    const params = {
      userType: this.selectedRole === 'Players' ? 'player' : (this.selectedRole === 'Teacher' ? 'teacher' : 'parent'),
      pageNo: 1,
      //language: this.translate.currentLang || this.api.currentLanguage || 'en'
    };
    this.api.getData(this.api.apiUrl.getGuestQuestions, params).subscribe({
      next: (response) => {
        const rawList = this.extractQuestionList(response);
        const mapped = rawList
          .map((question) => this.mapApiQuestion(question))
          .filter((question): question is SurveyQuestion => !!question);

        if (!mapped.length) {
          this.resetQuestionsFromDefaults();
          return;
        }

        this.participationQuestion = mapped[0];
        this.participationAnswer = '';
        this.surveyQuestions = mapped.slice(1);
      },
      error: () => this.resetQuestionsFromDefaults()
    });
  }

  private extractQuestionList(response: any): any[] {
    if (!response) {
      return [];
    }

    if (Array.isArray(response)) {
      return response;
    }

    // Handle API response structure: data.getQuestions
    if (Array.isArray(response.data?.getQuestions)) {
      return response.data.getQuestions;
    }

    if (Array.isArray(response.data?.docs)) {
      return response.data.docs;
    }

    if (Array.isArray(response.data)) {
      return response.data;
    }

    if (Array.isArray(response.result)) {
      return response.result;
    }

    if (Array.isArray(response.questions)) {
      return response.questions;
    }

    return [];
  }

  private mapApiQuestion(question: any): SurveyQuestion | null {
    if (!question) {
      return null;
    }

    const lang = this.getCurrentLanguage();

    // Extract question text from API response (en/an fields)
    let questionText = '';
    if (lang === 'ar') {
      questionText = question.an || question.ar || question.question_ar || question.name_ar || '';
    } else {
      questionText = question.en || question.question_en || question.name_en || '';
    }

    // Fallback to other fields if en/an not found
    if (!questionText) {
      questionText =
        this.pickLocalizedText(question.question, lang) ||
        this.pickLocalizedText(question.title, lang) ||
        this.pickLocalizedText(question, lang) ||
        question.question ||
        question.title ||
        question.name ||
        '';
    }

    const optionsSource = Array.isArray(question.options) ? question.options : [];
    const correctAnswerBool = this.toBoolean(question.correctAnswer);
    let options = optionsSource.map((option: any) => {
      const optionValue = option.value ?? option.code ?? option.id ?? option.label ?? option.name ?? option.text ?? option;
      let optionCorrect = this.toBoolean(option.correct ?? option.isCorrect);
      if (optionCorrect === undefined && typeof correctAnswerBool === 'boolean') {
        const optionValueBool = this.toBoolean(optionValue);
        if (typeof optionValueBool === 'boolean') {
          optionCorrect = optionValueBool === correctAnswerBool;
        }
      }
      return {
        label:
          this.pickLocalizedText(option.label, lang) ||
          this.pickLocalizedText(option.name, lang) ||
          this.pickLocalizedText(option, lang) ||
          option.label ||
          option.name ||
          option.value ||
          '',
        value: optionValue,
        correct: optionCorrect
      };
    });

    if (!options.length && (question.type === 'boolean' || question.answerType === 'boolean')) {
      options = this.buildBooleanOptions(correctAnswerBool);
    }

    return {
      id: question.id ?? question._id ?? question.questionId ?? questionText,
      questionId: question.questionId ?? question._id ?? question.id ?? questionText,
      question: questionText || this.translate.instant(this.selectedRole === 'Parents' ? 'GUEST_REGISTRATION.PARENT_PARTICIPATING_QUESTION' : 'GUEST_REGISTRATION.PARTICIPATING_QUESTION'),
      answerType: question.type || question.answerType || 'single-choice',
      correctAnswer: correctAnswerBool,
      options: options.length ? options : this.getFallbackParticipationQuestion().options.map(option => ({ ...option }))
    };
  }

  private pickLocalizedText(source: any, lang: string): string {
    if (!source) {
      return '';
    }
    if (typeof source === 'string') {
      return source;
    }
    const normalized = lang.startsWith('ar') ? 'ar' : 'en';
    // Check for 'an' field (API uses 'an' for Arabic)
    if (normalized === 'ar' && source.an) {
      return source.an;
    }
    return (
      source[normalized] ??
      source[normalized.toUpperCase()] ??
      source.an ?? // API uses 'an' for Arabic
      source[`name_${normalized}`] ??
      source[`label_${normalized}`] ??
      source[`question_${normalized}`] ??
      source[`text_${normalized}`] ??
      ''
    );
  }

  private resetQuestionsFromDefaults(): void {
    this.participationQuestion = this.getFallbackParticipationQuestion();
    this.surveyQuestions = []; // Don't use fallback questions - only API questions
    this.participationAnswer = '';
  }

  private getFallbackParticipationQuestion(): SurveyQuestion {
    return {
      id: 'participation',
      questionId: 'participation',
      question: this.translate.instant(this.selectedRole === 'Parents' ? 'GUEST_REGISTRATION.PARENT_PARTICIPATING_QUESTION' : 'GUEST_REGISTRATION.PARTICIPATING_QUESTION'),
      answerType: 'single-choice',
      options: this.buildBooleanOptions()
    };
  }

  private getFallbackSurveyQuestions(): SurveyQuestion[] {
    // Return empty array - only use API response questions
    // No fallback questions should be used
    return [];
  }

  private resolveAnswerCorrectness(question: SurveyQuestion, selectedOption: SurveyOption | undefined, rawValue: any): boolean {
    if (typeof selectedOption?.correct === 'boolean') {
      return selectedOption.correct;
    }

    if (typeof question.correctAnswer === 'boolean') {
      const selectedBool = this.toBoolean(selectedOption?.value ?? rawValue);
      if (typeof selectedBool === 'boolean') {
        return selectedBool === question.correctAnswer;
      }
    }

    return false;
  }

  private toBoolean(value: any): boolean | undefined {
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'number') {
      if (value === 1) {
        return true;
      }
      if (value === 0) {
        return false;
      }
    }
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (['true', 'yes', 'y', '1'].includes(normalized)) {
        return true;
      }
      if (['false', 'no', 'n', '0'].includes(normalized)) {
        return false;
      }
    }
    return undefined;
  }

  private buildBooleanOptions(correctAnswer?: boolean): SurveyOption[] {
    const yesLabel = this.translate.instant('GUEST_REGISTRATION.YES') || 'Yes';
    const noLabel = this.translate.instant('GUEST_REGISTRATION.NO') || 'No';
    return [
      {
        label: yesLabel,
        value: true,
        correct: typeof correctAnswer === 'boolean' ? correctAnswer === true : undefined
      },
      {
        label: noLabel,
        value: false,
        correct: typeof correctAnswer === 'boolean' ? correctAnswer === false : undefined
      }
    ];
  }

  // Video Progress Tracking Methods
  private saveVideoProgress(video: VideoItem): void {
    if (!video || (!video._id && !video.id)) return;

    const videoId = video._id || video.id || '';
    const progress = {
      videoId,
      guestUserId: this.guestUserId, // Associate progress with guest user
      minutesWatched: video.minutesWatched || 0,
      lastPosition: video.lastPosition || 0,
      totalDuration: video.totalDuration || 0,
      watched: video.watched || false,
      timestamp: Date.now()
    };

    try {
      const allProgress = this.getAllVideoProgress();
      // Store progress with guestUserId as key prefix for better organization
      const progressKey = this.guestUserId ? `${this.guestUserId}_${videoId}` : videoId;
      allProgress[progressKey] = progress;
      localStorage.setItem(this.VIDEO_PROGRESS_KEY, JSON.stringify(allProgress));
    } catch (error) {
      console.error('Error saving video progress:', error);
    }
  }

  private getVideoProgress(videoId: string): any {
    try {
      const allProgress = this.getAllVideoProgress();
      // Try to get progress with guestUserId prefix first
      if (this.guestUserId) {
        const progressKey = `${this.guestUserId}_${videoId}`;
        if (allProgress[progressKey]) {
          return allProgress[progressKey];
        }
      }
      // Fallback to direct videoId lookup
      return allProgress[videoId] || null;
    } catch (error) {
      console.error('Error getting video progress:', error);
      return null;
    }
  }

  private getAllVideoProgress(): any {
    try {
      const stored = localStorage.getItem(this.VIDEO_PROGRESS_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('Error getting all video progress:', error);
      return {};
    }
  }

  private loadVideoProgress(): void {
    // Load progress when component initializes
    const allProgress = this.getAllVideoProgress();
    // Progress will be applied when videos are loaded
  }

  /**
   * Update a shared flag so other components (e.g. sidebar) can know
   * whether this guest user currently has any courses/videos available.
   */
  private updateCoursesAvailabilityFlag(): void {
    const hasCourses = Array.isArray(this.videos) && this.videos.length > 0;
    try {
      this.storageService.setItem('guest_hasCourses', hasCourses ? 'true' : 'false');
    } catch (e) {
      console.error('Error updating guest_hasCourses flag:', e);
    }
  }

  private restoreVideoProgress(): void {
    // Restore progress for all videos from localStorage (as fallback)
    // Primary source should be API response which already includes guest user's history
    this.videos.forEach(video => {
      const videoId = video._id || video.id || '';
      if (videoId) {
        const savedProgress = this.getVideoProgress(videoId);
        if (savedProgress) {
          // Use localStorage progress if:
          // 1. Video is new and has saved progress, OR
          // 2. Video has saved progress that's more recent/accurate than API data
          // This ensures videos resume from last watched position even after logout/login
          if (savedProgress.lastPosition > 0) {
            // If API doesn't have lastPosition or localStorage has more recent data, use localStorage
            const apiLastPosition = video.lastPosition || 0;
            const savedLastPosition = savedProgress.lastPosition || 0;

            // Use saved progress if:
            // - Video is new (no API progress), OR
            // - Saved progress is greater than API progress (more recent watch time)
            if (video.status === 'new' || savedLastPosition > apiLastPosition) {
              video.minutesWatched = savedProgress.minutesWatched || 0;
              video.lastPosition = savedLastPosition;
              video.totalDuration = savedProgress.totalDuration || video.totalDuration || 0;
              video.watched = savedProgress.watched || false;
              video.meta = this.formatTime(video.minutesWatched);
              // Update status if there's progress
              if (savedLastPosition > 0 && video.status === 'new') {
                video.status = 'pending';
              }
            } else if (apiLastPosition === 0 && savedLastPosition > 0) {
              // If API has no progress but localStorage does, use localStorage
              video.lastPosition = savedLastPosition;
              video.minutesWatched = savedProgress.minutesWatched || 0;
              video.meta = this.formatTime(video.minutesWatched);
              if (video.status === 'new') {
                video.status = 'pending';
              }
            }
          }
        }
      }
    });
  }

  public formatTime(minutes: number | undefined): string {
    const mins = minutes || 0;
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${remainingMins.toString().padStart(2, '0')}`;
    }
    return `00:${remainingMins.toString().padStart(2, '0')}`;
  }

  public formatDurationFromSeconds(seconds: number | undefined): string {
    if (!seconds || seconds <= 0) return '00:00';
    const minutes = Math.floor(seconds / 60);
    return this.formatTime(minutes);
  }

  public formatTimeFromSeconds(seconds: number | undefined): string {
    if (!seconds || seconds <= 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  private parseDurationToSeconds(duration: string | number): number {
    if (typeof duration === 'number') {
      return duration;
    }
    if (!duration || duration === '00:00') {
      return 0;
    }
    // Parse MM:SS or HH:MM:SS format
    const parts = duration.toString().split(':');
    if (parts.length === 2) {
      // MM:SS format
      const minutes = parseInt(parts[0], 10) || 0;
      const seconds = parseInt(parts[1], 10) || 0;
      return minutes * 60 + seconds;
    } else if (parts.length === 3) {
      // HH:MM:SS format
      const hours = parseInt(parts[0], 10) || 0;
      const minutes = parseInt(parts[1], 10) || 0;
      const seconds = parseInt(parts[2], 10) || 0;
      return hours * 3600 + minutes * 60 + seconds;
    }
    return 0;
  }

  public getVideoDisplayTime(video: VideoItem): string {
    // For pending videos, show watched time
    if (video.status === 'pending' && video.lastPosition && video.lastPosition > 0) {
      return this.formatTimeFromSeconds(video.lastPosition);
    }
    // For watched/completed videos, show total duration
    if (video.status === 'watched' || video.status === 'completed') {
      // First try to use totalDuration (in seconds) if available
      if (video.totalDuration && video.totalDuration > 0) {
        return this.formatTimeFromSeconds(video.totalDuration);
      }
      // If totalDuration not available, try to use lastPosition (should be full duration for completed videos)
      if (video.lastPosition && video.lastPosition > 0) {
        return this.formatTimeFromSeconds(video.lastPosition);
      }
      // Try to parse duration string and convert to seconds, then format
      if (video.duration && video.duration !== '00:00') {
        const durationSeconds = this.parseDurationToSeconds(video.duration);
        if (durationSeconds > 0) {
          return this.formatTimeFromSeconds(durationSeconds);
        }
        // If parsing failed, return the duration string as-is
        return video.duration;
      }
    }
    // For new videos, show duration
    // Try to use totalDuration if available
    if (video.totalDuration && video.totalDuration > 0) {
      return this.formatTimeFromSeconds(video.totalDuration);
    }
    // Try to parse duration string
    if (video.duration && video.duration !== '00:00') {
      const durationSeconds = this.parseDurationToSeconds(video.duration);
      if (durationSeconds > 0) {
        return this.formatTimeFromSeconds(durationSeconds);
      }
      return video.duration;
    }
    return '00:00';
  }

  public getStatusText(video: VideoItem, index?: number): string {
    // Check if video is locked (previous video not completed)
    const isLocked = index !== undefined && !this.isVideoEnabled(video, index);

    // If locked, always show "Pending" regardless of video status
    if (isLocked) {
      return this.translate.instant('GUEST_REGISTRATION.PENDING') || 'Pending';
    }

    // Video is unlocked - check its actual status
    if (video.status === 'watched' || video.status === 'completed') {
      return this.translate.instant('GUEST_REGISTRATION.COMPLETED') || 'Completed';
    }

    // Check if video has watch time (in progress) regardless of status
    const hasWatchTime = video.lastPosition && video.lastPosition > 0;
    const watchTime = video.lastPosition || 0;

    if (hasWatchTime) {
      // Video has been started - check if it's completed or in progress
      if (video.totalDuration && watchTime >= video.totalDuration - 1) {
        // Video is fully watched (within 1 second tolerance)
        return this.translate.instant('GUEST_REGISTRATION.COMPLETED') || 'Completed';
      }
      // Video is in progress (has watch time but not completed)
      return this.translate.instant('GUEST_REGISTRATION.IN_PROGRESS') || 'In progress';
    }

    if (video.status === 'pending') {
      // If pending but no progress, treat as not started (unlocked video)
      return this.translate.instant('GUEST_REGISTRATION.NOT_STARTED') || 'Not started';
    }

    // Video is unlocked but not started yet (status is 'new' or undefined)
    return this.translate.instant('GUEST_REGISTRATION.NOT_STARTED') || 'Not started';
  }

  public getStatusBadgeClass(video: VideoItem, index?: number): string {
    // Check if video is locked (previous video not completed)
    const isLocked = index !== undefined && !this.isVideoEnabled(video, index);

    // If locked, always show pending badge
    if (isLocked) {
      return 'status-badge--pending';
    }

    // Video is unlocked - check its actual status
    if (video.status === 'watched' || video.status === 'completed') {
      return 'status-badge--watched';
    }

    // Check if video has watch time (in progress) regardless of status
    const hasWatchTime = video.lastPosition && video.lastPosition > 0;
    const watchTime = video.lastPosition || 0;

    if (hasWatchTime) {
      // Video has been started - check if it's completed or in progress
      if (video.totalDuration && watchTime >= video.totalDuration - 1) {
        // Video is fully watched (within 1 second tolerance)
        return 'status-badge--watched';
      }
      // Video is in progress (has watch time but not completed)
      return 'status-badge--in-progress';
    }

    if (video.status === 'pending') {
      // If pending but no progress, treat as not started (unlocked video)
      return 'status-badge--not-started';
    }

    // Video is unlocked but not started yet (status is 'new' or undefined)
    return 'status-badge--not-started';
  }

  public switchLanguage(lang: string): void {
    this.translate.use(lang);
    this.api.changeLanguage(lang);
    this.currentLanguage = lang;
    // Update question and option texts for current language
    this.updateQuestionsLanguage();
  }

  private updateQuestionsLanguage(): void {
    const currentLang = this.getCurrentLanguage();
    // Update question texts
    this.surveyQuestions.forEach(question => {
      // Update question text - use ar/en from API response
      if (currentLang === 'ar' && question.ar) {
        question.question = question.ar;
      } else if (currentLang === 'ar' && question.an) {
        question.question = question.an;
      } else if (currentLang === 'en' && question.en) {
        question.question = question.en;
      }
      // Update option texts immediately
      if (question.options && Array.isArray(question.options)) {
        question.options.forEach(option => {
          // Update option label based on current language
          if (currentLang === 'ar') {
            option.label = (option as any).textAr || option.an || (option as any).ar || option.label || option.text || '';
          } else if (currentLang === 'en') {
            option.label = option.text || option.en || option.label || '';
          }
        });
      }
    });
  }

  // Call watchVideo API when video is clicked
  private callWatchVideoAPIOnClick(video: VideoItem): void {
    if (!video || (!video._id && !video.id)) return;
    if (!this.guestUserId) {
      console.warn('guestUserId not available for watchVideo API');
      return;
    }

    // Skip API call if video is already watched/completed
    if (video.status === 'watched' || video.status === 'completed') {
      console.log('Video already watched/completed, skipping watchVideo API call');
      return;
    }

    // Try to get totalTime using helper method with multiple fallbacks
    let totalTime = this.getVideoTotalTime(video, this.videoPlayer);

    // Update video object with the found duration for future use
    if (totalTime > 0) {
      video.totalDuration = totalTime;
      console.log('Got totalTime from available sources:', totalTime);
      // Call API immediately if we have a valid duration
      this.callWatchVideoAPIOnClickWithDuration(video, totalTime);
      return;
    }

    // If totalTime is still 0, wait for video element to load metadata
    if (this.videoPlayer) {
      const waitForDuration = (retryCount: number = 0, maxRetries: number = 4) => {
        if (this.videoPlayer && this.videoPlayer.duration && !isNaN(this.videoPlayer.duration) && this.videoPlayer.duration > 0) {
          totalTime = this.videoPlayer.duration;
          video.totalDuration = totalTime;
          console.log('Got totalTime from video element after waiting:', totalTime);
          this.callWatchVideoAPIOnClickWithDuration(video, totalTime);
        } else if (retryCount < maxRetries) {
          // Retry after a short delay (max 2 seconds total: 4 retries * 500ms)
          setTimeout(() => {
            waitForDuration(retryCount + 1, maxRetries);
          }, 500);
        } else {
          // After max retries, try one more time with helper method, then call with best available value
          totalTime = this.getVideoTotalTime(video, this.videoPlayer);
          if (totalTime > 0) {
            video.totalDuration = totalTime;
          }
          console.warn('Video duration not available after waiting, calling API with totalTime:', totalTime);
          this.callWatchVideoAPIOnClickWithDuration(video, totalTime);
        }
      };
      waitForDuration();
      return; // Exit early, will call API once duration is available
    }

    // If no video element available, call with best available value
    this.callWatchVideoAPIOnClickWithDuration(video, totalTime);
  }

  // Helper method to get totalTime from multiple sources with fallbacks
  private getVideoTotalTime(video: VideoItem, videoElement?: HTMLVideoElement | null): number {
    // Priority 1: Use video element duration if available (most accurate)
    if (videoElement && videoElement.duration && !isNaN(videoElement.duration) && videoElement.duration > 0) {
      return videoElement.duration;
    }

    // Priority 2: Use video.totalDuration if available
    if (video.totalDuration && video.totalDuration > 0) {
      return video.totalDuration;
    }

    // Priority 3: Parse from video.duration string
    if (video.duration) {
      const parsedDuration = this.parseDurationToSeconds(video.duration);
      if (parsedDuration > 0) {
        return parsedDuration;
      }
    }

    // Priority 4: Use lastPosition if it seems to be the full duration (for completed videos)
    if (video.status === 'watched' || video.status === 'completed') {
      if (video.lastPosition && video.lastPosition > 0) {
        return video.lastPosition;
      }
    }

    // If all sources fail, return 0 (will be handled by caller)
    return 0;
  }

  // Helper method to call watchVideo API with duration
  private callWatchVideoAPIOnClickWithDuration(video: VideoItem, totalTime: number): void {
    if (!video || (!video._id && !video.id)) return;
    if (!this.guestUserId) {
      console.warn('guestUserId not available for watchVideo API');
      return;
    }

    const videoId = video._id || video.id || '';
    const lang = this.getCurrentLanguage();
    const watchedTime = video.lastPosition || 0;

    // Ensure totalTime is valid - try to get from multiple sources if provided value is 0 or invalid
    let finalTotalTime = totalTime;
    if (!finalTotalTime || finalTotalTime <= 0 || isNaN(finalTotalTime)) {
      finalTotalTime = this.getVideoTotalTime(video, this.videoPlayer);
      // Update video object with the found duration for future use
      if (finalTotalTime > 0) {
        video.totalDuration = finalTotalTime;
      }
    }

    // Ensure we always send a valid number (never null/undefined)
    finalTotalTime = Math.max(0, Math.floor(finalTotalTime || 0));

    const payload = {
      lang: lang,
      pageNo: 0,
      guestUserId: this.guestUserId,
      videoId: videoId,
      watchedTime: Math.floor(watchedTime),
      totalTime: finalTotalTime,
      status: 'pending'
    };

    console.log('Calling watchVideo API on click with totalTime:', video);

    this.api.postData(this.api.apiUrl.watchVideo, payload).subscribe({
      next: () => {
        console.log('watchVideo API called successfully on click with totalTime:', totalTime);
        // Mark this video as having called the API only after successful response
        if (videoId) {
          this.watchedVideoIds.add(videoId);
        }
      },
      error: (error) => {
        console.error('Error calling watchVideo API on click:', error);
        // If error is "Already added in watching list", mark it as called to prevent retries
        if (error?.error?.message &&
          (error.error.message.includes('Already added') ||
            error.error.message.includes('already added') ||
            error.status === 404)) {
          if (videoId) {
            this.watchedVideoIds.add(videoId);
          }
        }
      }
    });
  }

  // Call watchVideo API once when video starts playing (kept for backward compatibility)
  private callWatchVideoAPI(): void {
    if (!this.selectedVideo || (!this.selectedVideo._id && !this.selectedVideo.id)) return;
    if (!this.guestUserId) {
      console.warn('guestUserId not available for watchVideo API');
      return;
    }

    // Skip API call if video is already watched/completed
    if (this.selectedVideo.status === 'watched' || this.selectedVideo.status === 'completed') {
      console.log('Video already watched/completed, skipping watchVideo API call');
      return;
    }

    const videoId = this.selectedVideo._id || this.selectedVideo.id || '';
    const lang = this.getCurrentLanguage();
    const watchedTime = this.selectedVideo.lastPosition || 0;

    // Get totalTime using helper method with multiple fallbacks
    let totalTime = this.getVideoTotalTime(this.selectedVideo, this.videoPlayer);
    // Update video object with the found duration for future use
    if (totalTime > 0) {
      this.selectedVideo.totalDuration = totalTime;
    }

    // Ensure we always send a valid number (never null/undefined)
    totalTime = Math.max(0, Math.floor(totalTime || 0));

    const payload = {
      lang: lang,
      pageNo: 0,
      guestUserId: this.guestUserId,
      videoId: videoId,
      watchedTime: Math.floor(watchedTime),
      totalTime: totalTime,
      status: 'pending'
    };

    this.api.postData(this.api.apiUrl.watchVideo, payload).subscribe({
      next: () => {
        console.log('watchVideo API called successfully');
      },
      error: (error) => {
        console.error('Error calling watchVideo API:', error);
      }
    });
  }

  // Call watchVideo API once for splash video.
  // Optional callback is executed only after a successful watchVideo response.
  private callWatchVideoForSplash(onSuccess?: () => void): void {
    if (!this.splashVideoId) {
      console.warn('Splash video ID not available for watchVideo API');
      return;
    }
    if (!this.guestUserId) {
      console.warn('guestUserId not available for watchVideo API');
      return;
    }
    if (this.hasCalledWatchVideoForSplash) {
      console.log('watchVideo API already called for splash video, skipping');
      return;
    }

    const videoId = this.splashVideoId;
    const lang = this.getCurrentLanguage();
    // At registration time, video hasn't started yet, so watchedTime is 0
    const watchedTime = 0;

    // Get totalTime from video element if available
    let totalTime = 0;
    if (this.splashVideoPlayer && this.splashVideoPlayer.duration && !isNaN(this.splashVideoPlayer.duration) && this.splashVideoPlayer.duration > 0) {
      totalTime = this.splashVideoPlayer.duration;
    }

    // Ensure we always send a valid number (never null/undefined)
    totalTime = Math.max(0, Math.floor(totalTime || 0));

    const payload = {
      lang: lang,
      pageNo: 0,
      guestUserId: this.guestUserId,
      videoId: videoId,
      watchedTime: Math.floor(watchedTime),
      totalTime: totalTime,
      status: 'pending'
    };
    console.log('Calling watchVideo API for splash video:', payload);

    this.api.postData(this.api.apiUrl.watchVideo, payload).subscribe({
      next: () => {
        console.log('watchVideo API called successfully for splash video');
        this.hasCalledWatchVideoForSplash = true; // Mark as called after first successful call
        if (onSuccess) {
          onSuccess();
        }
      },
      error: (error) => {
        console.error('Error calling watchVideo API for splash video:', error);
        // Don't mark as called if it failed, so we can retry
      }
    });
  }

  // Call updateVideo API to save splash video watch time (for subsequent updates)
  private updateSplashVideoProgress(watchedTime: number, totalTime: number): void {
    if (!this.splashVideoId && !this.splashVideoUrl) {
      console.warn('Splash video ID or URL not available for updateVideo API');
      return;
    }
    if (!this.guestUserId) {
      console.warn('guestUserId not available for updateVideo API');
      return;
    }

    const lang = this.getCurrentLanguage();
    const videoId = this.splashVideoId || '';

    // Determine status: "watched" if video is fully watched (100% or ended), otherwise "pending"
    let videoStatus = 'pending';
    if (totalTime > 0 && watchedTime >= totalTime - 1) {
      // Video is fully watched (within 1 second of total duration)
      videoStatus = 'watched';
    }

    // Use same payload structure as updateWatchVideo API
    const payload = {
      lang: lang,
      pageNo: 0,
      userId: this.guestUserId,
      videoId: videoId,
      watchedTime: Math.floor(watchedTime),
      status: videoStatus
    };

    this.api.postData(this.api.apiUrl.updateVideo, payload).subscribe({
      next: () => {
        console.log('Splash video watch time updated successfully via updateVideo API');
      },
      error: (error) => {
        console.error('Error calling updateVideo API for splash video:', error);
        // Progress is already saved to localStorage, so this is just a fallback
      }
    });
  }

  // Call updateWatchVideo API on events (pause, time update, etc.)
  private callUpdateWatchVideoAPI(status?: string): void {
    if (!this.selectedVideo || (!this.selectedVideo._id && !this.selectedVideo.id)) return;
    if (!this.guestUserId) {
      console.warn('guestUserId not available for updateWatchVideo API');
      return;
    }

    // Skip API call if video is already watched/completed (unless explicitly marking as watched)
    const isAlreadyWatched = this.selectedVideo.status === 'watched' || this.selectedVideo.status === 'completed';
    if (isAlreadyWatched && status !== 'watched' && status !== 'completed') {
      console.log('Video already watched/completed, skipping updateWatchVideo API call');
      return;
    }

    const videoId = this.selectedVideo._id || this.selectedVideo.id || '';
    const lang = this.getCurrentLanguage();
    const watchedTime = this.selectedVideo.lastPosition || 0;
    const totalTime = this.selectedVideo.totalDuration || 0;

    // Determine status: only "watched" if video is fully watched (100% or ended)
    // Otherwise always send "pending"
    let videoStatus = 'pending';
    if (status === 'watched' || status === 'completed') {
      // Only set to watched if explicitly passed and video is actually fully watched
      if (totalTime > 0 && watchedTime >= totalTime - 1) { // Allow 1 second tolerance
        videoStatus = 'watched';
      }
    } else if (totalTime > 0 && watchedTime >= totalTime - 1) {
      // Video is fully watched (within 1 second of total duration)
      videoStatus = 'watched';
    }

    const payload = {
      lang: lang,
      pageNo: 0,
      userId: this.guestUserId,
      videoId: videoId,
      watchedTime: Math.floor(watchedTime),
      status: videoStatus
    };

    this.api.postData(this.api.apiUrl.updateVideo, payload).subscribe({
      next: () => {
        // Progress updated successfully
      },
      error: (error) => {
        console.error('Error calling updateVideo API:', error);
        // Still save to localStorage as fallback
        this.saveVideoProgress(this.selectedVideo!);
      }
    });
  }

  ngOnDestroy(): void {
    // Clear buffering timeout if exists
    if (this.bufferingTimeout) {
      clearTimeout(this.bufferingTimeout);
      this.bufferingTimeout = null;
    }
    // Save splash video progress before component is destroyed (logout/navigation)
    this.saveSplashVideoProgress();

    // Remove event listeners
    if (this.beforeUnloadHandler) {
      window.removeEventListener('beforeunload', this.beforeUnloadHandler);
    }
    if (this.visibilityChangeHandler) {
      document.removeEventListener('visibilitychange', this.visibilityChangeHandler);
    }
    if (this.pageHideHandler) {
      window.removeEventListener('pagehide', this.pageHideHandler);
    }

    // Save all video progress before component is destroyed
    if (this.selectedVideo) {
      this.saveVideoProgress(this.selectedVideo);
      // Call updateWatchVideo API before component is destroyed
      this.callUpdateWatchVideoAPI();
    }
    this.videos.forEach(video => {
      if (video.minutesWatched || video.lastPosition) {
        this.saveVideoProgress(video);
      }
    });
  }
  switchLang(lang: string) {
    // Update language without reloading page to preserve current step
    this.translate.use(lang);
    this.changeLanguage(lang);
  }

  changeLanguage(lang: any) {
    this.currentLanguage = lang;
    jQuery('body').attr('dir', lang == 'en' ? 'ltr' : 'rtl');
    jQuery('body').attr('lang', lang);
    this.storageService.setItem('lang', lang);
    // Don't reload page - preserve current step and state
    // Update translate service without reload
    this.translate.use(lang);
    this.api.changeLanguage(lang);

    // Clear cached certificate URL and language when language changes so it regenerates with new language
    this.cachedCertificateUrl = '';
    this.cachedCertificateLang = '';

    // Force update the component's dir attribute and class
    const componentElement = document.querySelector('app-guest-registration');
    if (componentElement) {
      componentElement.setAttribute('dir', lang == 'en' ? 'ltr' : 'rtl');
    }

    // Update the root div with dir attribute and rtl-mode class
    const rootDiv = document.querySelector('.d-flex.flex-row.bg-surface-secondary');
    if (rootDiv) {
      rootDiv.setAttribute('dir', lang == 'en' ? 'ltr' : 'rtl');
      if (lang === 'ar') {
        rootDiv.classList.add('rtl-mode');
      } else {
        rootDiv.classList.remove('rtl-mode');
      }
    }

    // Also add/remove rtl-mode class from body for global support
    if (lang === 'ar') {
      document.body.classList.add('rtl-mode');
    } else {
      document.body.classList.remove('rtl-mode');
    }

    // Update questions and options immediately when on survey step
    if (this.currentStep === 'survey' && this.surveyQuestions.length > 0) {
      this.updateQuestionsLanguage();
    }

    // Force change detection for certificate when language changes
    if (this.currentStep === 'certificate') {
      this.cdr.detectChanges();
    }
  }

  getCurrentLanguage(): string {
    // Get current language from multiple sources, default to Arabic
    const lang = this.currentLanguage || this.translate.currentLang || this.api.currentLanguage || 'ar';
    return lang.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }

  getOptionText(option: SurveyOption): string {
    const currentLang = this.getCurrentLanguage();
    // Return language-specific text if available
    // Check for textAr/text first (API format), then an/en, then fallback
    let text = '';
    if (currentLang === 'ar') {
      text = (option as any).textAr || option.an || (option as any).ar || option.label || option.text || '';
    } else if (currentLang === 'en') {
      text = option.text || option.en || option.label || '';
    } else {
      // Fallback to label, text, or empty string
      text = option.label || option.text || '';
    }
    return text;
  }

  getTruncatedOptionText(option: SurveyOption, maxLength: number = 40): string {
    const fullText = this.getOptionText(option);
    if (fullText.length <= maxLength) {
      return fullText;
    }
    return fullText.substring(0, maxLength) + '...';
  }

  isOptionTextTruncated(option: SurveyOption, maxLength: number = 40): boolean {
    const fullText = this.getOptionText(option);
    return fullText.length > maxLength;
  }

  convertToString(value: string | boolean): string {
    return String(value);
  }

  getVideoTitle(video: VideoItem): string {
    if (!video) return '';
    const currentLang = this.getCurrentLanguage();
    if (currentLang === 'ar') {
      return video.title_ar || video.title || '';
    }
    return video.title_en || video.title || '';
  }

  getVideoDescription(video: VideoItem): string {
    if (!video) return '';
    const currentLang = this.getCurrentLanguage();
    if (currentLang === 'ar') {
      return video.descriptionAr || video.description || '';
    }
    return video.description || video.descriptionAr || '';
  }

  getTruncatedVideoDescription(video: VideoItem, maxLength: number = 100): string {
    const fullDescription = this.getVideoDescription(video);
    if (fullDescription.length <= maxLength) {
      return fullDescription;
    }
    return fullDescription.substring(0, maxLength) + '...';
  }

  isVideoDescriptionLong(video: VideoItem, maxLength: number = 100): boolean {
    const fullDescription = this.getVideoDescription(video);
    return fullDescription.length > maxLength;
  }

  toggleVideoDescription(video: VideoItem, event: Event): void {
    event.stopPropagation(); // Prevent video card click
    if (video) {
      video.isDescriptionExpanded = !video.isDescriptionExpanded;
    }
  }

  getReadMoreLessText(isExpanded: boolean): string {
    if (isExpanded) {
      return this.translate.instant('GUEST_REGISTRATION.READ_LESS') || 'Read less';
    }
    return this.translate.instant('GUEST_REGISTRATION.READ_MORE') || 'Read more';
  }

  getQuestionText(question: SurveyQuestion): string {
    const currentLang = this.getCurrentLanguage();
    // Return language-specific text if available
    if (currentLang === 'ar') {
      return question.ar || question.an || question.question || '';
    }
    if (currentLang === 'en') {
      return question.en || question.question || '';
    }
    // Fallback
    return question.question || '';
  }

  getCorrectAnswerText(question: SurveyQuestion): string {
    if (!question || !question.options) {
      return '';
    }

    // First priority: Use the correct answer value from API response (e.g., "B")
    if (question.correctAnswerValue) {
      const correctOption = question.options.find(option =>
        option.key === question.correctAnswerValue ||
        option.value === question.correctAnswerValue
      );
      if (correctOption) {
        return this.getOptionText(correctOption);
      }
    }

    // Fallback: Find option with correct flag set to true
    const correctOption = question.options.find(option => option.correct === true);
    if (correctOption) {
      return this.getOptionText(correctOption);
    }

    return '';
  }

  getCertificateName(): string {
    // First priority: Use stored certificate firstName and lastName
    if (this.certificateFirstName && this.certificateLastName) {
      return `${this.certificateFirstName} ${this.certificateLastName}`;
    }

    // Second priority: Try to get firstName and lastName from form
    if (this.registrationForm) {
      const firstName = (this.registrationForm.value.firstName || '').trim();
      const lastName = (this.registrationForm.value.lastName || '').trim();
      // Only return if both firstName and lastName are available
      if (firstName && lastName) {
        return `${firstName} ${lastName}`;
      }
      // If only firstName is available, try to get lastName from stored values or userName
      if (firstName && !lastName) {
        if (this.certificateLastName) {
          return `${firstName} ${this.certificateLastName}`;
        }
        // Try to extract from userName
        if (this.userName) {
          const nameParts = this.userName.trim().split(/\s+/).filter(part => part.trim());
          if (nameParts.length >= 2) {
            return `${firstName} ${nameParts[nameParts.length - 1]}`;
          }
        }
      }
    }

    // Third priority: Extract first and last name from userName
    if (this.userName) {
      const nameParts = this.userName.trim().split(/\s+/).filter(part => part.trim());
      if (nameParts.length >= 2) {
        // Return first and last name (skip middle name if present)
        return `${nameParts[0]} ${nameParts[nameParts.length - 1]}`;
      }
      // If only one part, return it (fallback)
      if (nameParts.length === 1) {
        return nameParts[0];
      }
    }

    // Final fallback: Use stored firstName if available
    if (this.certificateFirstName) {
      return this.certificateFirstName;
    }

    return '';
  }

}
