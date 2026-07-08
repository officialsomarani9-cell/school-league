import { ChangeDetectorRef, Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { MapsAPILoader } from '@agm/core';
import { AuthService } from 'src/app/_services/auth.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-view-field-location-map',
  templateUrl: './view-field-location-map.component.html',
  styleUrls: ['./view-field-location-map.component.css']
})
export class ViewFieldLocationMapComponent implements OnInit, OnChanges {
  @Input() data: any;
  /** When true (guest views), center map on field/destination instead of current user location. */
  @Input() centerOnField: boolean = false;
  @Input() sportType: string | null = null;
  public latitude: number;
  public longitude: number;
  public zoom: number = 12;
  public currentLocation = {};
  /** School league / sport logo at match/field location (e.g. when opening from league card icons). */
  public fieldMarkerIconUrl = "assets/images/certificate/school_league_logo.svg";
  /** Absolute URL for marker icon so Google Maps can always load it (relative paths often fail). */
  get fieldMarkerIconUrlAbsolute(): string {
    if (typeof window === 'undefined' || !window.location?.origin) {
      return this.fieldMarkerIconUrl;
    }
    const path = this.fieldMarkerIconUrl.startsWith('/') ? this.fieldMarkerIconUrl : '/' + this.fieldMarkerIconUrl;
    return window.location.origin + path;
  }
  /** Icon config with absolute URL and size (set after Maps API load); fallback is fieldMarkerIconUrlAbsolute. */
  fieldMarkerIconConfig: { url: string; scaledSize: google.maps.Size } | null = null;
  private readonly markerIconSizePx = 48;

  private directionsService: google.maps.DirectionsService;
  private directionsRenderer: google.maps.DirectionsRenderer;
  /** Native map from AGM (mapReady). We never replace this - only attach directions to it so markers stay visible. */
  private agmMapInstance: google.maps.Map | null = null;
  /** When true, directions should be applied once we have the map (e.g. mapReady fires after initializeMap). */
  private directionsPending = false;
  public destinationLocationLat: any;
  public destinationLocationLong: any;
  public address: any;
  public geoCoder: any;
  public currentLocationLat: any;
  public currentLocationLng: any;

  constructor(
    public api: AuthService,
    private mapsAPILoader: MapsAPILoader,
    private storageService: StorageService,
    private cdr: ChangeDetectorRef
  ) { }


  onMapReady(map: google.maps.Map): void {
    this.agmMapInstance = map;
    if (!this.directionsService) {
      this.directionsService = new google.maps.DirectionsService();
    }
    if (!this.directionsRenderer) {
      this.directionsRenderer = new google.maps.DirectionsRenderer();
    }
    this.directionsRenderer.setMap(map);
    if (this.directionsPending) {
      this.directionsPending = false;
      this.calculateAndDisplayRoute();
    } else {
      this.calculateAndDisplayRoute();
    }
  }

  /** Apply destination from data so destination and icon are correct every time popup opens. */
  private applyDestinationFromData(): void {
    if (!this.data?.fieldInfo) return;
    const destLat = Number(this.data.fieldInfo.latitude);
    const destLng = Number(this.data.fieldInfo.longitude);
    if (!Number.isFinite(destLat) || !Number.isFinite(destLng)) return;
    this.destinationLocationLat = destLat;
    this.destinationLocationLong = destLng;
    if (this.centerOnField) {
      this.latitude = destLat;
      this.longitude = destLng;
      this.zoom = 14;
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] || changes['centerOnField']) {
      this.applyDestinationFromData();
    }
    if (changes['sportType'] || changes['data']) {
      this.updateMarkerIconFromSportType();
    }
  }

  ngOnInit(): void {
    this.applyDestinationFromData();
    this.mapsAPILoader.load().then(() => {
      this.geoCoder = new google.maps.Geocoder();
      const size = new google.maps.Size(this.markerIconSizePx, this.markerIconSizePx);
      this.updateMarkerIconFromSportType(size);
      this.cdr.markForCheck();
      this.setCurrentLocation();
    });
  }

  /**
   * Choose the correct marker icon based on sport type.
   * Falls back to school league logo if sportType is not provided.
   */
  private updateMarkerIconFromSportType(size?: google.maps.Size): void {
    const effectiveSize = size || (this.fieldMarkerIconConfig && this.fieldMarkerIconConfig.scaledSize) || new google.maps.Size(this.markerIconSizePx, this.markerIconSizePx);

    // Determine sport type: explicit input wins, then try to infer from data if present.
    const inferredSportType =
      this.sportType ||
      this.data?.sportType ||
      this.data?.leagueInfo?.sportType ||
      this.data?.leagueData?.sportType ||
      null;

    let iconPath = "assets/images/certificate/school_league_logo.svg";

    switch (inferredSportType) {
      case 'basketball':
        iconPath = "assets/images/basketball/logo.svg";
        break;
      case 'football':
        iconPath = "assets/images/football/logo.svg";
        break;
      case 'volleyball':
        iconPath = "assets/images/volleyball/logo.svg";
        break;
      case 'handball':
        iconPath = "assets/images/handball/logo.svg";
        break;
      // Other sport types can reuse school league logo unless specific icon is requested.
      default:
        iconPath = "assets/images/certificate/school_league_logo.svg";
        break;
    }

    this.fieldMarkerIconUrl = iconPath;
    this.fieldMarkerIconConfig = {
      url: this.fieldMarkerIconUrlAbsolute,
      scaledSize: effectiveSize
    };
  }

  setCurrentLocation() {
    const hasDestination =
      Number.isFinite(this.destinationLocationLat) &&
      Number.isFinite(this.destinationLocationLong);

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.currentLocationLat = position.coords.latitude;
          this.currentLocationLng = position.coords.longitude;
          if (!this.centerOnField) {
            this.latitude = this.currentLocationLat;
            this.longitude = this.currentLocationLng;
            this.zoom = 12;
          }
          this.initializeMap();
        },
        () => {
          // No position: still show map with destination marker so icon is always visible.
          if (this.centerOnField && hasDestination) {
            this.initializeMap();
          }
        }
      );
    } else if (this.centerOnField && hasDestination) {
      this.initializeMap();
    }
  }
  getAddress(latitude, longitude) {
    this.geoCoder.geocode({ 'location': { lat: latitude, lng: longitude } }, (results, status) => {
      if (status === 'OK') {
        if (results[0]) {
          this.zoom = 12;
          this.address = results[0].formatted_address;
          let locationsArray: any = [];
          locationsArray[0] = this.latitude;
          locationsArray[1] = this.longitude;
          console.log('this.address', this.address);
          console.log('locationsArray', locationsArray);

        } else {
          window.alert('No results found');
        }
      } else {
        window.alert('Geocoder failed due to: ' + status);
      }
    });
  }



  /**
   * Set up directions on the existing AGM map. We never create a new Map here –
   * that would replace the map and remove the markers (including the logo).
   */
  private initializeMap(): void {
    if (!this.directionsService) {
      this.directionsService = new google.maps.DirectionsService();
    }
    if (!this.directionsRenderer) {
      this.directionsRenderer = new google.maps.DirectionsRenderer();
    }
    if (this.agmMapInstance) {
      this.directionsRenderer.setMap(this.agmMapInstance);
      this.calculateAndDisplayRoute();
    } else {
      this.directionsPending = true;
    }
  }

  private calculateAndDisplayRoute(): void {
    const hasOrigin =
      Number.isFinite(this.currentLocationLat) &&
      Number.isFinite(this.currentLocationLng);
    const hasDestination =
      Number.isFinite(this.destinationLocationLat) &&
      Number.isFinite(this.destinationLocationLong);

    // If we are missing either end of the route, just show the map without directions.
    if (!hasOrigin || !hasDestination) {
      return;
    }

    this.directionsService.route({
      origin: new google.maps.LatLng(this.currentLocationLat, this.currentLocationLng),
      destination: new google.maps.LatLng(this.destinationLocationLat, this.destinationLocationLong),
      travelMode: google.maps.TravelMode.DRIVING
    }, (response, status) => {
      if (status === google.maps.DirectionsStatus.OK) {
        this.directionsRenderer.setDirections(response);
      }
      else {
        console.log('Directions request failed due to ' + status)
        // window.alert('Directions request failed due to ' + status);
      }
    });
  }
}
