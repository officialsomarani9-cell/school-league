import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { StorageService } from '../../_services/storage.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-athletic-category-select',
  templateUrl: './athletic-category-select.component.html',
  styleUrls: ['./athletic-category-select.component.css']
})
export class AthleticCategorySelectComponent implements OnInit, OnDestroy {
  userType: string = '';
  selectedCategories: any[] = [];
  showRunningDistances: boolean = false;
  selectedRunningDistance: string = '';
  
  // Main categories from flowchart
  mainCategories = [
    { 
      id: 'running', 
      en: 'Running', 
      ar: 'الجري',
      icon: 'assets/images/athletic/athletic.svg',
      hasSubCategories: true
    },
    { 
      id: 'shot_put', 
      en: 'Shot put', 
      ar: 'دفع الجلة',
      icon: 'assets/images/athletic/athletic.svg',
      hasSubCategories: false
    },
    { 
      id: 'long_jump', 
      en: 'Long jump', 
      ar: 'الوثب الطويل',
      icon: 'assets/images/athletic/athletic.svg',
      hasSubCategories: false
    }
  ];

  // Running distances from flowchart
  runningDistances = [
    { id: '60m', en: '60 meter', ar: '60 متر' },
    { id: '120m', en: '120 meter', ar: '120 متر' },
    { id: '600m', en: '600 meter', ar: '600 متر' }
  ];

  constructor(
    public api: AuthService,
    public translate: TranslateService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private storageService: StorageService
  ) {
    // Get userType from route params or storage
    this.userType = this.activatedRoute.snapshot.params['userType'] || '';
    
    // Try to get from storage if not in route
    const regSteps = this.storageService.getItem('reg_steps');
    if (regSteps) {
      const steps = JSON.parse(regSteps);
      if (steps.userType) {
        this.userType = steps.userType;
      }
    }
  }

  ngOnInit(): void {
    // Set body attribute for styling
    document.body.setAttribute('sport', 'athletic');
    document.body.setAttribute('dataId', 'athletic');
  }

  ngOnDestroy(): void {
    // Clean up body attributes if needed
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

  selectRunningDistance(distance: any): void {
    this.selectedRunningDistance = distance.id;
    
    // Update running category with selected distance
    const runningIndex = this.selectedCategories.findIndex(c => c.id === 'running');
    if (runningIndex > -1) {
      this.selectedCategories[runningIndex].distance = distance;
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
    
    regSteps.userType = this.userType;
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
    
    // Navigate to role selection or register page
    // Based on flowchart: "Select which user role?" comes next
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

  goBack(): void {
    this.router.navigate(['/competition/athletic']);
  }
}
