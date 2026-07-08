import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../_services/auth.service';
import { StorageService } from '../../../_services/storage.service';

@Component({
  selector: 'app-individual-player-player-detail',
  templateUrl: './player-detail.component.html',
  styleUrls: ['./player-detail.component.css']
})
export class IndividualPlayerPlayerDetailComponent implements OnInit {
  player: any = null;
  playerId: string | null = null;

  constructor(
    public api: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private storageService: StorageService
  ) { }

  ngOnInit(): void {
    this.playerId = this.route.snapshot.paramMap.get('playerId');
    const state = history.state as { player?: any } | undefined;
    if (state?.player) {
      this.player = state.player;
      this.playerId = this.player?._id || this.playerId;
    }
    if (!this.player && !this.playerId) {
      this.goBack();
    }
  }

  goBack(): void {
    // For sela_reg_co / sela_reg_tech_co (e.g. taekwondo) go back to coordinator-players
    const user = this.storageService.getUser();
    const role = user?.role;
    const isCoordinatorPlayersRole = role === 'sela_reg_co' || role === 'sela_reg_tech_co';
    if (isCoordinatorPlayersRole) {
      this.router.navigate(['/individual-player/coordinator-players']);
    } else {
      this.router.navigate(['/individual-player/players']);
    }
  }

  goToAddPlayer(): void {
    this.router.navigate(['/individual-player/players'], { state: { openAddPlayer: true } });
  }

  getAddPlayerIconPath(): string {
    const sportType = this.storageService.getItem('type') || 'athletic';
    return `assets/images/${sportType}/add_new_player.svg`;
  }

  openEdit(): void {
    this.router.navigate(['/individual-player/players'], {
      state: { openEditPlayerId: this.player?._id, openEditPlayer: this.player }
    });
  }

  confirmDelete(): void {
    if (!this.player || !confirm(this.api.currentLanguage === 'en' ? 'Are you sure you want to delete this player?' : 'هل أنت متأكد من حذف هذا اللاعب؟')) {
      return;
    }
    this.deletePlayer();
  }

  private deletePlayer(): void {
    if (!this.player?._id) return;
    this.api.loaderOn(true);
    this.api.deleteData(this.api.apiUrl.individualDeleteTeamPlayer + `?id=${this.player._id}`).subscribe((res: any) => {
      this.api.loaderOn(false);
      if (res.status === 200) {
        this.api.toastr.success(this.api.currentLanguage === 'en' ? res.message?.en : res.message?.ar);
        this.goBack();
      }
    }, (error) => {
      this.api.loaderOn(false);
      this.api.toastr.error(this.api.currentLanguage === 'en'
        ? error?.error?.message?.en || 'Failed to delete player'
        : error?.error?.message?.ar || 'فشل حذف اللاعب');
    });
  }

  getPlayerPhoneDisplay(p: any): string {
    if (!p) return '--';
    const obj = p.playerPhoneObj;
    if (obj && typeof obj.e164Number === 'string') {
      const num = obj.e164Number.trim();
      const digitsOnly = num.replace(/[^\d]/g, '');
      if (!digitsOnly || digitsOnly.length <= 3) return '--';
      return num;
    }
    if (p.phone && String(p.phone).trim() !== '') return p.phone;
    return '--';
  }

  getParentPhoneDisplay(p: any): string {
    if (!p) return '--';
    const obj = p.parentPhoneObj;
    if (obj && typeof obj.e164Number === 'string') {
      const num = obj.e164Number.trim();
      const digitsOnly = num.replace(/[^\d]/g, '');
      if (!digitsOnly || digitsOnly.length <= 3) return '--';
      return num;
    }
    if (p.parentPhone && String(p.parentPhone).trim() !== '') return p.parentPhone;
    return '--';
  }

  getPlayerId(p: any): string {
    if (!p) return '--';
    if (p?.saudiId?.trim()) return p.saudiId;
    if (p?.iqamaId?.trim()) return p.iqamaId;
    if (p?.muqeemId?.trim()) return p.muqeemId;
    if (p?.governmentId?.trim()) return p.governmentId;
    return '--';
  }

  playerHasAthletic(p: any): boolean {
    if (!p?.playerSportType || !Array.isArray(p.playerSportType)) return false;
    return p.playerSportType.some((type: any) => {
      const id = typeof type === 'string' ? type.toLowerCase() : (type?._id?.toLowerCase() || type?.id?.toLowerCase() || String(type).toLowerCase());
      return id === 'athletic';
    });
  }

  playerHasTaekwondo(p: any): boolean {
    if (!p?.playerSportType || !Array.isArray(p.playerSportType)) return false;
    return p.playerSportType.some((type: any) => {
      const id = typeof type === 'string' ? type.toLowerCase() : (type?._id?.toLowerCase() || type?.id?.toLowerCase() || String(type).toLowerCase());
      return id === 'taekwondo';
    });
  }

  shouldShowSportName(p: any): boolean { return this.playerHasAthletic(p); }
  shouldShowTrackCategory(p: any): boolean { return this.playerHasAthletic(p); }
  shouldShowWeight(p: any): boolean { return this.playerHasTaekwondo(p); }
  shouldShowBelt(p: any): boolean { return this.playerHasTaekwondo(p); }

  getSportNameText(sportName: any): string {
    let id: string;
    if (typeof sportName === 'string') id = sportName;
    else if (sportName?.id) id = sportName.id;
    else if (sportName?._id) id = sportName._id;
    else return String(sportName);
    const map: any = {
      'running': this.api.currentLanguage === 'en' ? 'Running' : 'الجري',
      'long jump': this.api.currentLanguage === 'en' ? 'Long jump' : 'الوثب الطويل',
      'shot put': this.api.currentLanguage === 'en' ? 'Shot put' : 'دفع الجلة',
      'taekwondo': this.api.currentLanguage === 'en' ? 'Taekwondo' : 'التايكوندو'
    };
    if (typeof sportName === 'object' && sportName.en && sportName.ar) {
      return this.api.currentLanguage === 'en' ? sportName.en : sportName.ar;
    }
    return map[id] || id;
  }

  getBeltText(beltId: string): string {
    const list: any[] = [
      { id: 'white', en: 'White Belt', ar: 'الحزام الأبيض' },
      { id: 'yellow', en: 'Yellow Belt', ar: 'الحزام الأصفر' },
      { id: 'green', en: 'Green Belt', ar: 'الحزام الأخضر' },
      { id: 'blue', en: 'Blue Belt', ar: 'الحزام الأزرق' },
      { id: 'red', en: 'Red Belt', ar: 'الحزام الأحمر' },
      { id: 'black', en: 'Black Belt', ar: 'الحزام الأسود' }
    ];
    const belt = list.find(b => b.id === beltId);
    return belt ? (this.api.currentLanguage === 'en' ? belt.en : belt.ar) : beltId;
  }

  /** Show Athletics Category & Track Category columns for this player (Athletic). */
  showAthleticsColumns(): boolean {
    return this.player != null && this.playerHasAthletic(this.player);
  }

  /** Show Weight & Belt columns for this player (Taekwondo). */
  showWeightBeltColumns(): boolean {
    return this.player != null && this.playerHasTaekwondo(this.player);
  }
}
