import { Component, ElementRef, OnChanges, OnInit, Renderer2, SimpleChanges } from '@angular/core';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { TranslateService, TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { ActivatedRoute, Router } from '@angular/router';
declare const jQuery: any;

@Component({
  selector: 'app-competition',
  templateUrl: './competition.component.html',
  styleUrls: ['./competition.component.css']
})
export class CompetitionComponent implements OnChanges {
  leagueStatus: any = [];
  // leagueStatus: any = [{"sportType":"football","status":true,"boy":true,"girl":true},
  //       {"sportType":"volleyball","status":true,"boy":true,"girl":true},
  //       {"sportType":"handball","status":true,"boy":true,"girl":true},
  //       {"sportType":"basketball","status":true,"boy":true,"girl":true}]; 
  boyReg: boolean = false;
  girlReg: boolean = false;
  sportType:any = '';
  selectedSportType:any={}
  currentActiveSportType: string = 'football'; // Track the currently active sport type in carousel
  
  // Athletic category selection properties
  selectedAthleticUserType: string = '';
  showAthleticCategorySelection: boolean = false;
  selectedCategories: any[] = [];
  showRunningDistances: boolean = false;
  selectedRunningDistance: string = '';
  showMainCategories: boolean = true;

  mainCategories = [
    { id: 'running', en: 'Running', ar: 'الجري', icon: 'assets/images/athletic/athletic.svg', hasSubCategories: true },
    { id: 'shot_put', en: 'Shot put', ar: 'دفع الجلة', icon: 'assets/images/athletic/athletic.svg', hasSubCategories: false },
    { id: 'long_jump', en: 'Long jump', ar: 'الوثب الطويل', icon: 'assets/images/athletic/athletic.svg', hasSubCategories: false }
  ];
  
  runningDistances = [
    { id: '60m', en: '60 meter', ar: '60 متر' },
    { id: '120m', en: '120 meter', ar: '120 متر' },
    { id: '600m', en: '600 meter', ar: '600 متر' }
  ];

  // Taekwondo selection properties
  selectedTaekwondoUserType: string = '';
  showTaekwondoSelection: boolean = false;
  selectedWeightClass: string = '';
  selectedBeltLevel: string = '';

  weightClasses = [
    { id: 'under_45', en: 'Under 45 kg', ar: 'أقل من 45 كجم' },
    { id: '45_48', en: '45-48 kg', ar: '45-48 كجم' },
    { id: '48_52', en: '48-52 kg', ar: '48-52 كجم' },
    { id: '52_57', en: '52-57 kg', ar: '52-57 كجم' },
    { id: '57_63', en: '57-63 kg', ar: '57-63 كجم' },
    { id: '63_70', en: '63-70 kg', ar: '63-70 كجم' },
    { id: 'over_70', en: 'Over 70 kg', ar: 'أكثر من 70 كجم' }
  ];

  beltLevels = [
    { id: 'white', en: 'White Belt', ar: 'الحزام الأبيض' },
    { id: 'yellow', en: 'Yellow Belt', ar: 'الحزام الأصفر' },
    { id: 'green', en: 'Green Belt', ar: 'الحزام الأخضر' },
    { id: 'blue', en: 'Blue Belt', ar: 'الحزام الأزرق' },
    { id: 'red', en: 'Red Belt', ar: 'الحزام الأحمر' },
    { id: 'black', en: 'Black Belt', ar: 'الحزام الأسود' }
  ];
  constructor( 
    public api: AuthService,
    public translate: TranslateService,
    public activatedRoute:ActivatedRoute,
    private storageService: StorageService,
    private el: ElementRef,
    private renderer: Renderer2,
    private router: Router) {
      this.sportType=this.activatedRoute.snapshot.params['type'];
     
     
      
    }
  ngOnChanges(changes: SimpleChanges): void {
  //  let element= this.el.nativeElement.querySelectorAll('#carouselExampleCaptions')
  //  console.log("element==>",element);
   
  }

  // Reset category selection when sport type changes
  onSportTypeChange(): void {
    this.showAthleticCategorySelection = false;
    this.selectedCategories = [];
    this.showRunningDistances = false;
    this.selectedRunningDistance = '';
    this.showMainCategories = true;
    this.showTaekwondoSelection = false;
    this.selectedWeightClass = '';
    this.selectedBeltLevel = '';
    
    // Update current active sport type from carousel
    setTimeout(() => {
      const activeItem = jQuery('.carousel-inner .carousel-item.active');
      if (activeItem && activeItem.length > 0) {
        const type = activeItem.attr('type');
        if (type) {
          this.currentActiveSportType = type;
          this.storageService.setItem('type', type);
          // Update body sport attribute to ensure CSS variables are updated correctly
          jQuery('body').attr('sport', type);
        }
      }
    }, 100);
  }

  ngOnInit(): void {
    //this.getLeagueStatus('boy');
    this.getLeagueStatus();
  
    this.getActiveSportType();
    
    // Initialize current active sport type
    let initialSportType = 'football';
    if (this.sportType) {
      this.currentActiveSportType = this.sportType;
      initialSportType = this.sportType;
    } else {
      const storedType = this.storageService.getItem('type');
      if (storedType) {
        this.currentActiveSportType = storedType;
        initialSportType = storedType;
      }
    }
    
    // Set initial body sport attribute to ensure CSS variables are set correctly
    setTimeout(() => {
      jQuery('body').attr('sport', initialSportType);
    }, 100);
    
    // Set up carousel change listener
    setTimeout(() => {
      jQuery('#carouselExampleCaptions').on('slid.bs.carousel', () => {
        const activeItem = jQuery('.carousel-inner .carousel-item.active');
        if (activeItem && activeItem.length > 0) {
          const type = activeItem.attr('type');
          if (type) {
            this.currentActiveSportType = type;
            this.storageService.setItem('type', type);
            // Update body sport attribute to ensure CSS variables are updated correctly
            jQuery('body').attr('sport', type);
          }
        }
      });
    }, 500);
  }

  getActiveSportType() {
    setInterval(()=>{
      // console.log("hello");
        var sportType = jQuery('.carousel-inner .active').attr('type');
          jQuery('#compId').attr('dataId', sportType);
          // Update body sport attribute to ensure CSS variables are updated correctly
          if (sportType) {
            jQuery('body').attr('sport', sportType);
          }
            },300)
  }

  registerUser(role:string, sports_type:string) {
    let obj: any = {};
    obj.userType = role;
    obj.sports_type = sports_type;
    this.storageService.setItem('reg_steps', JSON.stringify(obj));
    
    // Navigate directly to register for all sports types
    // Category selection will be handled in individual player registration modal
    this.showAthleticCategorySelection = false;
    this.showTaekwondoSelection = false;
    this.api.navigate('register');
  }

  toggleCategory(category: any): void {
    const index = this.selectedCategories.findIndex(c => c.id === category.id);
    
    if (index > -1) {
      // Remove category
      this.selectedCategories.splice(index, 1);
      if (category.id === 'running') {
        this.showRunningDistances = false;
        this.selectedRunningDistance = '';
      }
    } else {
      // Add category
      this.selectedCategories.push({ ...category });
      if (category.id === 'running') {
        this.showRunningDistances = true;
      }
    }
  }

  isCategorySelected(categoryId: string): boolean {
    return this.selectedCategories.some(c => c.id === categoryId);
  }

  getVisibleCategories(): any[] {
    // If Running is selected and distances are shown, hide Running from the list
    if (this.showRunningDistances) {
      return this.mainCategories.filter(cat => cat.id !== 'running');
    }
    return this.mainCategories;
  }

  selectRunningDistance(distance: any): void {
    // If clicking the same distance, deselect it and remove Running category
    if (this.selectedRunningDistance === distance.id) {
      this.selectedRunningDistance = '';
      const runningIndex = this.selectedCategories.findIndex(c => c.id === 'running');
      if (runningIndex > -1) {
        this.selectedCategories.splice(runningIndex, 1);
      }
      this.showRunningDistances = false;
    } else {
      // Select the distance
      this.selectedRunningDistance = distance.id;
      
      // Update running category with selected distance
      const runningIndex = this.selectedCategories.findIndex(c => c.id === 'running');
      if (runningIndex > -1) {
        this.selectedCategories[runningIndex].distance = distance;
      } else {
        // Add running category if not already added
        const runningCategory = this.mainCategories.find(c => c.id === 'running');
        if (runningCategory) {
          this.selectedCategories.push({ ...runningCategory, distance: distance });
        }
      }
    }
  }

  canProceed(): boolean {
    if (this.selectedCategories.length === 0) {
      return false;
    }
    
    // If running is selected, distance must be selected
    const runningSelected = this.selectedCategories.some(c => c.id === 'running');
    if (runningSelected && !this.selectedRunningDistance) {
      return false;
    }
    
    return true;
  }

  proceedToRoleSelection(): void {
    if (!this.canProceed()) {
      return;
    }

    // Save categories to registration steps
    let regSteps: any = {};
    const storedSteps = this.storageService.getItem('reg_steps');
    if (storedSteps) {
      regSteps = JSON.parse(storedSteps);
    }
    
    regSteps.userType = this.selectedAthleticUserType;
    regSteps.sports_type = 'athletic';
    regSteps.categories = this.selectedCategories.map(cat => {
      if (cat.id === 'running' && this.selectedRunningDistance) {
        return {
          ...cat,
          distance: this.runningDistances.find(d => d.id === this.selectedRunningDistance)
        };
      }
      return cat;
    });
    
    this.storageService.setItem('reg_steps', JSON.stringify(regSteps));
    
    // Navigate to register page
    this.api.navigate('register');
  }

  getRunningDistanceText(): string {
    if (!this.selectedRunningDistance) {
      return '';
    }
    const distance = this.runningDistances.find(d => d.id === this.selectedRunningDistance);
    if (!distance) {
      return '';
    }
    return this.api.currentLanguage === 'ar' ? distance.ar : distance.en;
  }

  // Taekwondo selection methods
  selectWeightClass(weightClass: any): void {
    if (this.selectedWeightClass === weightClass.id) {
      // Deselect if already selected
      this.selectedWeightClass = '';
    } else {
      this.selectedWeightClass = weightClass.id;
    }
  }

  selectBeltLevel(beltLevel: any): void {
    if (this.selectedBeltLevel === beltLevel.id) {
      // Deselect if already selected
      this.selectedBeltLevel = '';
    } else {
      this.selectedBeltLevel = beltLevel.id;
    }
  }

  isWeightClassSelected(weightClassId: string): boolean {
    return this.selectedWeightClass === weightClassId;
  }

  isBeltLevelSelected(beltLevelId: string): boolean {
    return this.selectedBeltLevel === beltLevelId;
  }

  canProceedTaekwondo(): boolean {
    return this.selectedWeightClass !== '' && this.selectedBeltLevel !== '';
  }

  proceedToTaekwondoRegistration(): void {
    if (!this.canProceedTaekwondo()) {
      return;
    }

    // Save weight class and belt level to registration steps
    let regSteps: any = {};
    const storedSteps = this.storageService.getItem('reg_steps');
    if (storedSteps) {
      regSteps = JSON.parse(storedSteps);
    }
    
    regSteps.userType = this.selectedTaekwondoUserType;
    regSteps.sports_type = 'taekwondo';
    regSteps.weightClass = this.weightClasses.find(w => w.id === this.selectedWeightClass);
    regSteps.beltLevel = this.beltLevels.find(b => b.id === this.selectedBeltLevel);
    
    this.storageService.setItem('reg_steps', JSON.stringify(regSteps));
    
    // Navigate to register page
    this.api.navigate('register');
  }

  getWeightClassText(): string {
    if (!this.selectedWeightClass) {
      return '';
    }
    const weightClass = this.weightClasses.find(w => w.id === this.selectedWeightClass);
    if (!weightClass) {
      return '';
    }
    return this.api.currentLanguage === 'ar' ? weightClass.ar : weightClass.en;
  }

  getBeltLevelText(): string {
    if (!this.selectedBeltLevel) {
      return '';
    }
    const beltLevel = this.beltLevels.find(b => b.id === this.selectedBeltLevel);
    if (!beltLevel) {
      return '';
    }
    return this.api.currentLanguage === 'ar' ? beltLevel.ar : beltLevel.en;
  }

  getLeagueStatus() {
  
  this.api.getData(this.api.apiUrl.leagueStatus, {}).subscribe((res: any) => {
    if (res.status === 200) {
      this.leagueStatus = res.data;
      this.selectedSportType=this.leagueStatus.find((obj)=>obj.sportType==this.sportType)
    }
  });
}

  getCurrentSportType(): string {
    // First try to get from tracked current active sport type
    if (this.currentActiveSportType) {
      return this.currentActiveSportType;
    }
    
    // Try to get from active carousel item
    const activeItem = jQuery('.carousel-inner .carousel-item.active');
    if (activeItem && activeItem.length > 0) {
      const type = activeItem.attr('type');
      if (type) {
        this.currentActiveSportType = type;
        return type;
      }
    }
    
    // Fallback to sportType from route or storage
    const fallbackType = this.sportType || this.storageService.getItem('type') || 'football';
    this.currentActiveSportType = fallbackType;
    return fallbackType;
  }

  navigateToLogin(): void {
    const currentType = this.getCurrentSportType();
    this.router.navigate(['/login'], { queryParams: { type: currentType } });
  }

}
