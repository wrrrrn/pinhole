# Technical Implementation Plan: Pinhole Photography Assistant MVP v2

## Overview

This document provides a detailed technical implementation plan for MVP v2 features, following the established architecture patterns and component structure of the Pinhole Photography Assistant.

## Architecture Compliance

All new features will follow the existing patterns:
- **Event-Driven Architecture**: Using EventBus and AppEvents
- **TypeScript-First**: All new code in TypeScript
- **Component Separation**: Clear boundaries between core logic and UI
- **Test-Driven Development**: Write tests first, then implementation

## Feature 1: Exposure Zones Graph

### Core Module Changes

#### 1.1 New Module: `ts/core/exposure-zones/exposure-zones.ts`

```typescript
interface IExposureZone {
  name: 'underexposed' | 'optimal' | 'overexposed';
  minTime: number;
  maxTime: number;
  quality: 'unusable' | 'poor' | 'good' | 'perfect';
  color: string;
}

interface IExposureZonesCalculator {
  calculateZones(baseExposure: number): IExposureZone[];
  getOptimalRange(baseExposure: number): { min: number; max: number };
  getQualityAtTime(time: number, zones: IExposureZone[]): string;
}

class ExposureZonesCalculator implements IExposureZonesCalculator {
  constructor(
    private eventBus: EventBus,
    private exposure: Exposure
  ) {}
  
  calculateZones(baseExposure: number): IExposureZone[] {
    // Calculate zones based on ±1 stop from optimal
    // Apply reciprocity failure adjustments
    return [
      { name: 'underexposed', minTime: 0, maxTime: baseExposure * 0.5, quality: 'poor', color: '#fde68a' },
      { name: 'optimal', minTime: baseExposure * 0.5, maxTime: baseExposure * 2, quality: 'perfect', color: '#a7f3d0' },
      { name: 'overexposed', minTime: baseExposure * 2, maxTime: Infinity, quality: 'poor', color: '#fecaca' }
    ];
  }
}
```

#### 1.2 Update `ts/core/exposure.ts`

Add integration with ExposureZonesCalculator:

```typescript
class Exposure {
  private zonesCalculator: ExposureZonesCalculator;
  
  constructor(eventBus: EventBus, camera: Camera, film: Film, lightMeter: LightMeter) {
    // ... existing constructor
    this.zonesCalculator = new ExposureZonesCalculator(eventBus, this);
  }
  
  getExposureZones(): IExposureZone[] {
    const baseTime = this.getMeteredTime();
    return this.zonesCalculator.calculateZones(baseTime);
  }
}
```

#### 1.3 New Events in `ts/constants/app-events.ts`

```typescript
EXPOSURE_ZONES_CALCULATED: EventName<{ zones: IExposureZone[], currentTime: number }>;
```

### UI Module Changes

#### 1.4 New Component: `ts/ui/exposure/exposure-zones-graph.ts`

```typescript
class ExposureZonesGraph extends UIComponent {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private zones: IExposureZone[] = [];
  private currentTime: number = 0;
  
  constructor(eventBus: EventBus, rootElement: HTMLElement) {
    super(eventBus, rootElement);
  }
  
  protected render(): void {
    this.rootElement.innerHTML = `
      <div class="exposure-zones-container">
        <div class="exposure-zones-header">
          📍 Optimal Exposure: <span id="optimal-time">--</span> | 
          Usable Range: <span id="usable-range">--</span>
        </div>
        <canvas id="exposure-zones-canvas" width="600" height="200"></canvas>
        <div class="exposure-zones-legend">
          <!-- Zone explanation cards -->
        </div>
      </div>
    `;
  }
  
  private drawGraph(): void {
    // Draw background zones
    // Draw quality curve
    // Draw time scale
    // Draw current exposure marker
  }
  
  protected bindEventListeners(): void {
    this.eventBus.on(AppEvents.EXPOSURE_ZONES_CALCULATED, (payload) => {
      this.zones = payload.zones;
      this.currentTime = payload.currentTime;
      this.drawGraph();
    });
  }
}
```

#### 1.5 Update `ts/ui/exposure/exposure-ui.ts`

Integrate the new graph component:

```typescript
class ExposureUI extends UIComponent {
  private zonesGraph: ExposureZonesGraph;
  
  protected render(): void {
    // ... existing render
    // Add container for zones graph
    this.rootElement.innerHTML += `
      <div id="exposure-zones-graph-container"></div>
    `;
  }
  
  protected initialize(): void {
    super.initialize();
    const graphContainer = this.rootElement.querySelector('#exposure-zones-graph-container');
    this.zonesGraph = new ExposureZonesGraph(this.eventBus, graphContainer as HTMLElement);
    this.zonesGraph.initialize();
  }
}
```

### CSS Changes

#### 1.6 Add to `css/rams-modules.css`

```css
.exposure-zones-container {
  margin-top: var(--spacing-lg);
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md);
}

.exposure-zones-header {
  text-align: center;
  margin-bottom: var(--spacing-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

#exposure-zones-canvas {
  width: 100%;
  height: 200px;
  border-radius: var(--radius-md);
}

.exposure-zones-legend {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--spacing-md);
  margin-top: var(--spacing-md);
}
```

## Feature 2: Film Tracking (35mm)

### Core Module Changes

#### 2.1 New Module: `ts/core/film-tracking/film-roll.ts`

```typescript
interface IFilmRoll {
  format: '35mm';
  type: string;
  iso: number;
  totalExposures: 24 | 36;
  usedExposures: number;
  loadedDate: Date;
}

interface IFilmTracker {
  loadRoll(roll: Partial<IFilmRoll>): void;
  recordExposure(): void;
  getRemainingExposures(): number;
  isNearEnd(): boolean;
  reset(): void;
}

class FilmTracker implements IFilmTracker {
  private currentRoll: IFilmRoll | null = null;
  
  constructor(
    private eventBus: EventBus,
    private storage: Storage
  ) {
    this.loadFromStorage();
  }
  
  loadRoll(roll: Partial<IFilmRoll>): void {
    this.currentRoll = {
      format: '35mm',
      type: roll.type || 'Unknown',
      iso: roll.iso || 100,
      totalExposures: roll.totalExposures || 36,
      usedExposures: 0,
      loadedDate: new Date()
    };
    this.saveToStorage();
    this.eventBus.emit(AppEvents.FILM_ROLL_LOADED, { roll: this.currentRoll });
  }
  
  recordExposure(): void {
    if (!this.currentRoll) return;
    
    this.currentRoll.usedExposures++;
    this.saveToStorage();
    
    this.eventBus.emit(AppEvents.FILM_EXPOSURE_RECORDED, {
      remaining: this.getRemainingExposures(),
      isNearEnd: this.isNearEnd()
    });
  }
}
```

#### 2.2 Update `ts/core/camera.ts`

Add film dimension calculations:

```typescript
interface ICameraWithFilm extends ICamera {
  getFrameDimensions(): { width: number; height: number };
  getImageCircleDiameter(): number;
  getImageCircleCoverage(): number;
}

class Camera implements ICameraWithFilm {
  getFrameDimensions(): { width: number; height: number } {
    // For 35mm film
    return { width: 36, height: 24 };
  }
  
  getImageCircleDiameter(): number {
    // Calculate based on angle of view and focal length
    const angleRad = (this.angleOfView * Math.PI) / 180;
    return 2 * this.focalLength * Math.tan(angleRad / 2);
  }
  
  getImageCircleCoverage(): number {
    const frameDiagonal = Math.sqrt(36 * 36 + 24 * 24); // ~43.3mm
    const coverage = (this.getImageCircleDiameter() / frameDiagonal) * 100;
    return Math.min(coverage, 100);
  }
}
```

#### 2.3 New Events

```typescript
FILM_ROLL_LOADED: EventName<{ roll: IFilmRoll }>;
FILM_EXPOSURE_RECORDED: EventName<{ remaining: number; isNearEnd: boolean }>;
FILM_ROLL_FINISHED: EventName<void>;
```

### UI Module Changes

#### 2.4 Update `ts/ui/camera/camera-ui.ts`

Add film tracking display:

```typescript
protected render(): void {
  // ... existing render
  this.rootElement.innerHTML += `
    <div class="film-tracking-section">
      <h3>Film Information</h3>
      <div class="film-info">
        <div>Format: <span id="film-format">35mm</span></div>
        <div>Frame: <span id="frame-dimensions">36×24mm</span></div>
        <div>Coverage: <span id="image-coverage">--</span>%</div>
      </div>
      <div class="film-counter">
        <div class="exposures-remaining">
          <span id="remaining-count">--</span>
          <span class="label">shots left</span>
        </div>
        <button id="new-roll-button" class="button-secondary">Load New Roll</button>
      </div>
    </div>
  `;
}
```

#### 2.5 Update `ts/ui/film/film-ui.ts`

Add total exposures setting:

```typescript
protected render(): void {
  // ... existing render
  // Add to film settings
  this.rootElement.innerHTML += `
    <div class="film-roll-settings">
      <label>Roll Size:</label>
      <div class="pill-container">
        <button class="pill" data-exposures="24">24</button>
        <button class="pill" data-exposures="36">36</button>
      </div>
    </div>
  `;
}
```

## Feature 3: Exposure Log

### Core Module Changes

#### 3.1 New Module: `ts/core/exposure-log/exposure-log.ts`

```typescript
interface IExposureLogEntry {
  id: string;
  timestamp: Date;
  location: ILocation;
  lightMeter: ILightMeterSnapshot;
  exposure: IExposureSnapshot;
  film: IFilmSnapshot;
  weather?: IWeatherData;
  notes?: string;
}

interface IExposureLogger {
  logExposure(data: Partial<IExposureLogEntry>): Promise<IExposureLogEntry>;
  getEntries(limit?: number): Promise<IExposureLogEntry[]>;
  deleteEntry(id: string): Promise<void>;
  searchEntries(query: string): Promise<IExposureLogEntry[]>;
}

class ExposureLogger implements IExposureLogger {
  constructor(
    private eventBus: EventBus,
    private storage: Storage,
    private locationService: LocationService
  ) {}
  
  async logExposure(data: Partial<IExposureLogEntry>): Promise<IExposureLogEntry> {
    const location = await this.locationService.getCurrentLocation();
    
    const entry: IExposureLogEntry = {
      id: this.generateId(),
      timestamp: new Date(),
      location,
      lightMeter: this.captureLightMeterState(),
      exposure: this.captureExposureState(),
      film: this.captureFilmState(),
      ...data
    };
    
    await this.saveEntry(entry);
    this.eventBus.emit(AppEvents.EXPOSURE_LOGGED, { entry });
    
    return entry;
  }
}
```

#### 3.2 New Service: `ts/services/location-service.ts`

```typescript
interface ILocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
}

class LocationService {
  async getCurrentLocation(): Promise<ILocation> {
    try {
      const position = await this.getDeviceLocation();
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      };
    } catch (error) {
      // Fallback to IP-based location
      return this.getIPLocation();
    }
  }
  
  private getDeviceLocation(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }
      
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      });
    });
  }
  
  private async getIPLocation(): Promise<ILocation> {
    // Implement IP-based geolocation fallback
    const response = await fetch('https://ipapi.co/json/');
    const data = await response.json();
    return {
      latitude: data.latitude,
      longitude: data.longitude,
      accuracy: 5000 // 5km accuracy for IP-based
    };
  }
}
```

#### 3.3 Update `ts/core/timer.ts`

Auto-log on timer completion:

```typescript
class Timer {
  private exposureLogger: ExposureLogger;
  
  constructor(eventBus: EventBus, exposureLogger: ExposureLogger) {
    this.eventBus = eventBus;
    this.exposureLogger = exposureLogger;
  }
  
  private handleTimerComplete(): void {
    // ... existing completion logic
    
    // Auto-log exposure
    this.exposureLogger.logExposure({
      notes: `Timer completed: ${this.formatTime(this.duration)}`
    });
  }
}
```

### UI Module Changes

#### 3.4 New Component: `ts/ui/exposure-log/exposure-log-ui.ts`

```typescript
class ExposureLogUI extends UIComponent {
  private entries: IExposureLogEntry[] = [];
  
  protected render(): void {
    this.rootElement.innerHTML = `
      <div class="exposure-log">
        <div class="log-header">
          <h2>Exposure Log</h2>
          <input type="search" id="log-search" placeholder="Search exposures...">
        </div>
        <div id="log-entries" class="log-entries"></div>
      </div>
    `;
  }
  
  private renderEntries(): void {
    const container = this.rootElement.querySelector('#log-entries');
    container.innerHTML = this.entries.map(entry => `
      <div class="log-entry" data-id="${entry.id}">
        <div class="entry-map">
          <img src="${this.getMapThumbnail(entry.location)}" alt="Location">
        </div>
        <div class="entry-details">
          <div class="entry-time">${this.formatTimestamp(entry.timestamp)}</div>
          <div class="entry-exposure">${entry.exposure.time}s @ f/${entry.exposure.fStop}</div>
          <div class="entry-light">${entry.lightMeter.mode}: ${entry.lightMeter.value}</div>
        </div>
        <button class="delete-entry" data-id="${entry.id}">×</button>
      </div>
    `).join('');
  }
  
  private getMapThumbnail(location: ILocation): string {
    const { latitude, longitude } = location;
    const zoom = 15;
    const size = '200x150';
    return `https://www.openstreetmap.org/export/embed.html?bbox=${longitude-0.01},${latitude-0.01},${longitude+0.01},${latitude+0.01}&layer=mapnik&marker=${latitude},${longitude}`;
  }
}
```

#### 3.5 New Component: `ts/ui/exposure-log/map-view.ts`

```typescript
class MapView extends UIComponent {
  private location: ILocation;
  
  showLocation(location: ILocation): void {
    this.location = location;
    this.render();
    
    // Initialize OpenStreetMap
    const map = L.map('map-container').setView([location.latitude, location.longitude], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
    L.marker([location.latitude, location.longitude]).addTo(map);
  }
}
```

## Implementation Schedule

### Week 1: Exposure Zones Graph
- Day 1-2: Implement ExposureZonesCalculator with tests
- Day 3-4: Create ExposureZonesGraph UI component
- Day 5: Integration and testing

### Week 2: Film Tracking
- Day 1-2: Implement FilmTracker core module
- Day 3: Update Camera module with film calculations
- Day 4-5: UI updates for film tracking display

### Week 3: Basic Exposure Log
- Day 1-2: Implement ExposureLogger core module
- Day 3: Create LocationService
- Day 4-5: Build ExposureLogUI component

### Week 4: Location Features
- Day 1-2: Integrate OpenStreetMap
- Day 3: Implement map thumbnails
- Day 4: Create MapView component
- Day 5: Testing and refinement

## Testing Strategy

### Unit Tests

Each new module will have comprehensive unit tests:

```typescript
// Example: exposure-zones.test.ts
describe('ExposureZonesCalculator', () => {
  it('should calculate three zones for a given exposure', () => {
    const calculator = new ExposureZonesCalculator(mockEventBus, mockExposure);
    const zones = calculator.calculateZones(10);
    
    expect(zones).toHaveLength(3);
    expect(zones[0].name).toBe('underexposed');
    expect(zones[1].name).toBe('optimal');
    expect(zones[2].name).toBe('overexposed');
  });
  
  it('should apply reciprocity failure to zone boundaries', () => {
    // Test reciprocity adjustments
  });
});
```

### Integration Tests

Test interactions between new and existing modules:

```typescript
// Example: timer-exposure-log.test.ts
describe('Timer and Exposure Log Integration', () => {
  it('should auto-log exposure when timer completes', async () => {
    const timer = new Timer(eventBus, exposureLogger);
    const logSpy = jest.spyOn(exposureLogger, 'logExposure');
    
    timer.start();
    timer.complete();
    
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        notes: expect.stringContaining('Timer completed')
      })
    );
  });
});
```

## Migration Considerations

### localStorage to IndexedDB

Prepare for future migration:

```typescript
interface IStorageAdapter {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
}

class LocalStorageAdapter implements IStorageAdapter {
  // Current implementation
}

class IndexedDBAdapter implements IStorageAdapter {
  // Future implementation
}
```

### Performance Optimization

- Use requestAnimationFrame for graph animations
- Implement virtual scrolling for large exposure logs
- Cache map thumbnails with service worker

## Documentation Updates

### Update existing docs:
- COMPONENT_ARCHITECTURE.md: Add new modules
- ARCHITECTURE.md: Update system diagram
- UI_DESIGN_GUIDELINES.md: Add new component guidelines

### Create new docs:
- EXPOSURE_ZONES_API.md: Document zones calculation
- FILM_TRACKING_GUIDE.md: User guide for film tracking
- EXPOSURE_LOG_API.md: Log entry format and API

---

*Document Version: 1.0*  
*Date: June 4, 2025*  
*Technical Lead: Pinhole Photography Assistant Team*
