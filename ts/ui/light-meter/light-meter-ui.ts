import { EventBus } from '../../utils/event-bus.js';
import { LightMeter } from '../../core/light-meter/light-meter.js';
import { MeteringMode, ValueSource } from '../../core/light-meter/interfaces/core-light-values.interface.js';
import { UIComponent } from '../core/ui-component.js';
import { AppEvents } from '../../constants/app-events.js';
import { LightMeterUIElements } from './light-meter-ui-types.js';
import { LightMeterGradientUtils } from './light-meter-ui-gradient.js';
import { LightMeterCameraHandler } from './light-meter-ui-camera.js';
import { LightMeterPillsHandler } from './light-meter-ui-pills.js';

/**
 * Simplified LightMeterUI that coordinates between specialized handlers
 * This version focuses on essential coordination functionality
 */
export class LightMeterUI extends UIComponent<LightMeterUIElements> {
  private readonly lightMeter: LightMeter;
  private readonly MIN_LUX = 0.001;
  private readonly MAX_LUX = 130000;
  private readonly MIN_EV = -7;
  private readonly MAX_EV = 21;
  
  // Specialized handlers
  private gradientUtils!: LightMeterGradientUtils;
  private cameraHandler!: LightMeterCameraHandler;
  private pillsHandler!: LightMeterPillsHandler;
  
  // State tracking
  private isDraggingMarker: boolean = false;
  
  // Bound event handlers
  private _boundHandleModeChanged = () => this._handleModeChanged();
  private _boundRender = () => this._render();
  
  constructor(
    eventBus: EventBus,
    lightMeter: LightMeter,
    rootElement: HTMLElement
  ) {
    super(rootElement, eventBus); 
    this.lightMeter = lightMeter;
  }

  /**
   * Initialize the UI component
   */
  public initialize(): void {
    console.log('[LightMeterUI] Initializing coordinator...');
    this._renderInitialStructure();
    this._queryElements();
    
    // Initialize specialized handlers
    this.gradientUtils = new LightMeterGradientUtils(
      this.MIN_LUX, this.MAX_LUX, this.MIN_EV, this.MAX_EV
    );
    
    this.cameraHandler = new LightMeterCameraHandler(
      this.eventBus, this.lightMeter, this.elements
    );
    
    this.pillsHandler = new LightMeterPillsHandler(
      this.lightMeter, this.elements.conditionPills
    );
    
    this._bindAppEventListeners();
    this._bindInternalEventListeners();
    this._render();
    
    // Set initial active tab
    const mode = this.lightMeter.getCurrentReadings().mode;
    this._updateModeButtonActiveStates(mode);
  }

  /**
   * Render the initial HTML structure
   */
  protected _renderInitialStructure(): void {
    this.rootElement.innerHTML = `
      <div class="light-meter-widget">
        <div class="mode-selector">
          <button data-mode="${MeteringMode.Lux}">Lux</button>
          <button data-mode="${MeteringMode.EV}">EV</button>
          <button data-mode="${MeteringMode.Camera}">Camera</button>
        </div>
        <div class="light-meter-display">
          <div class="main-value-area">
            <div class="value-display-main">
              <div class="primary-value-line">
                <div class="primary-value">-</div>
                <span class="primary-unit"></span>
              </div>
              <div class="scenario-name">-</div>
              <div class="secondary-value">-</div>
            </div>
            <div class="camera-controls" style="display: none;">
              <video class="camera-video" autoplay playsinline></video>
              <div class="camera-overlay-buttons">
                <button class="camera-button">Start Camera</button>
                <button class="torch-button" style="display: none;">Stop Camera</button>
                <div class="camera-error" style="display: none;"></div>
              </div>
            </div>
          </div>
          <div class="visual-scale-container">
            <div class="gradient-bar">
              <div class="gradient-marker"></div>
            </div>
          </div>
          <div class="scenario-display">
            <div class="scenario-name"></div>
            <div class="value-pill-container"></div>
          </div>
        </div>
        <div class="light-meter-controls">
          <div class="manual-controls">
            <button class="adjustment-button fine-adjust" data-adjustment="fine" data-direction="decrease">-</button>
            <button class="adjustment-button fine-adjust" data-adjustment="fine" data-direction="increase">+</button>
            <button class="adjustment-button coarse-adjust" data-adjustment="coarse" data-direction="decrease">--</button>
            <button class="adjustment-button coarse-adjust" data-adjustment="coarse" data-direction="increase">++</button>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Query and store DOM element references
   */
  protected _queryElements(): void {
    this.elements = {
      // Main containers
      mainValueArea: this.rootElement.querySelector('.main-value-area')!,
      valueDisplayMain: this.rootElement.querySelector('.value-display-main')!,
      primaryValueLine: this.rootElement.querySelector('.primary-value-line')!,
      primaryValueDisplay: this.rootElement.querySelector('.primary-value')!,
      primaryUnitDisplay: this.rootElement.querySelector('.primary-unit')!,
      secondaryValueDisplay: this.rootElement.querySelector('.secondary-value')!,
      scenarioNameDisplay: this.rootElement.querySelector('.scenario-name')!,
      
      // Visual scale
      visualScaleContainer: this.rootElement.querySelector('.visual-scale-container')!,
      gradientBar: this.rootElement.querySelector('.gradient-bar')!,
      gradientMarker: this.rootElement.querySelector('.gradient-marker')!,
      
      // Mode tabs
      modeTabs: this.rootElement.querySelector('.mode-selector')!,
      luxModeButton: this.rootElement.querySelector('.mode-selector button[data-mode="lux"]')!,
      evModeButton: this.rootElement.querySelector('.mode-selector button[data-mode="ev"]')!,
      cameraModeButton: this.rootElement.querySelector('.mode-selector button[data-mode="camera"]')!,
      
      // Camera elements
      cameraVideoElement: this.rootElement.querySelector('.camera-video') as HTMLVideoElement,
      cameraControls: this.rootElement.querySelector('.camera-controls')!,
      cameraOverlayButtons: this.rootElement.querySelector('.camera-overlay-buttons')!,
      startCameraButton: this.rootElement.querySelector('.camera-button')! as HTMLButtonElement,
      stopCameraButton: this.rootElement.querySelector('.torch-button')! as HTMLButtonElement,
      cameraStreamError: this.rootElement.querySelector('.camera-error')!,
      
      // Control elements
      manualControls: this.rootElement.querySelector('.manual-controls')!,
      decreaseCoarseButton: this.rootElement.querySelector('.coarse-adjust[data-direction="decrease"]')! as HTMLButtonElement,
      increaseCoarseButton: this.rootElement.querySelector('.coarse-adjust[data-direction="increase"]')! as HTMLButtonElement,
      decreaseFineButton: this.rootElement.querySelector('.fine-adjust[data-direction="decrease"]')! as HTMLButtonElement,
      increaseFineButton: this.rootElement.querySelector('.fine-adjust[data-direction="increase"]')! as HTMLButtonElement,
      
      // Condition pills
      conditionPills: this.rootElement.querySelector('.value-pill-container')!
    };
  }

  /**
   * Bind app-level event listeners
   */
  protected _bindAppEventListeners(): void {
    this.eventBus.on(AppEvents.LIGHT_METER_MODE_CHANGED, this._boundHandleModeChanged);
    this.eventBus.on(AppEvents.LIGHT_METER_LUX_CHANGED, this._boundRender);
    this.eventBus.on(AppEvents.LIGHT_METER_EV_CHANGED, this._boundRender);
    this.eventBus.on(AppEvents.LIGHT_METER_ACTIVE_CONDITION_CHANGED, this._boundRender);
    this.eventBus.on(AppEvents.LIGHT_METER_ACTIVE_SCENARIO_CHANGED, this._boundRender);
    this.eventBus.on(AppEvents.LIGHT_METER_CAMERA_STREAM_STARTED, this._boundRender);
    this.eventBus.on(AppEvents.LIGHT_METER_CAMERA_STREAM_STOPPED, this._boundRender);
  }

  /**
   * Bind internal DOM event listeners
   */
  protected _bindInternalEventListeners(): void {
    // Mode buttons
    this.elements.luxModeButton.addEventListener('click', () => {
      this.lightMeter.setMode(MeteringMode.Lux, ValueSource.ManualInput);
    });
    
    this.elements.evModeButton.addEventListener('click', () => {
      this.lightMeter.setMode(MeteringMode.EV, ValueSource.ManualInput);
    });
    
    this.elements.cameraModeButton.addEventListener('click', () => {
      this.lightMeter.setMode(MeteringMode.Camera, ValueSource.CameraSensor);
    });
    
    // Manual adjustment buttons
    this.elements.decreaseCoarseButton.addEventListener('click', () => {
      this.lightMeter.adjustReading('coarse', 'decrease');
    });
    
    this.elements.decreaseFineButton.addEventListener('click', () => {
      this.lightMeter.adjustReading('fine', 'decrease');
    });
    
    this.elements.increaseFineButton.addEventListener('click', () => {
      this.lightMeter.adjustReading('fine', 'increase');
    });
    
    this.elements.increaseCoarseButton.addEventListener('click', () => {
      this.lightMeter.adjustReading('coarse', 'increase');
    });
    
    // Gradient bar interaction
    this.elements.gradientBar.addEventListener('click', (e) => this._handleGradientBarClick(e));
    this.elements.gradientMarker.addEventListener('mousedown', (e) => this._handleMarkerMouseDown(e));
    this.elements.gradientMarker.addEventListener('touchstart', (e) => this._handleMarkerTouchStart(e));
  }

  /**
   * Handle mode changes
   */
  private _handleModeChanged(): void {
    const mode = this.lightMeter.getCurrentReadings().mode;
    this._updateModeButtonActiveStates(mode);
    this._render();
  }

  /**
   * Update mode button active states
   */
  private _updateModeButtonActiveStates(activeMode: MeteringMode): void {
    this.elements.luxModeButton.classList.toggle('active', activeMode === MeteringMode.Lux);
    this.elements.evModeButton.classList.toggle('active', activeMode === MeteringMode.EV);
    this.elements.cameraModeButton.classList.toggle('active', activeMode === MeteringMode.Camera);
    
    // Show/hide camera controls
    if (this.elements.cameraControls) {
      this.elements.cameraControls.style.display = 
        activeMode === MeteringMode.Camera ? 'flex' : 'none';
    }
  }

  /**
   * Main render method
   */
  protected _render(): void {
    const readings = this.lightMeter.getCurrentReadings();
    const mode = readings.mode;
    const { lux, ev } = readings;
    
    // Update primary value display
    if (mode === MeteringMode.Lux) {
      // Reset the primary value line structure if it was modified by camera mode
      if (!this.elements.primaryValueDisplay.parentElement || 
          this.elements.primaryValueDisplay.parentElement !== this.elements.primaryValueLine) {
        this.elements.primaryValueLine.innerHTML = `
          <span class="primary-value"></span>
          <span class="primary-unit"></span>
        `;
        this.elements.primaryValueDisplay = this.elements.primaryValueLine.querySelector('.primary-value')!;
        this.elements.primaryUnitDisplay = this.elements.primaryValueLine.querySelector('.primary-unit')!;
      }
      this.elements.primaryValueDisplay.textContent = lux >= 1000 
        ? lux.toLocaleString('en-US', { maximumFractionDigits: 0 })
        : lux.toFixed(1);
      this.elements.primaryUnitDisplay.textContent = 'lux';
      this.elements.secondaryValueDisplay.textContent = `EV ${ev.toFixed(1)}`;
    } else if (mode === MeteringMode.EV) {
      // Reset the primary value line structure if it was modified by camera mode
      if (!this.elements.primaryValueDisplay.parentElement || 
          this.elements.primaryValueDisplay.parentElement !== this.elements.primaryValueLine) {
        this.elements.primaryValueLine.innerHTML = `
          <span class="primary-value"></span>
          <span class="primary-unit"></span>
        `;
        this.elements.primaryValueDisplay = this.elements.primaryValueLine.querySelector('.primary-value')!;
        this.elements.primaryUnitDisplay = this.elements.primaryValueLine.querySelector('.primary-unit')!;
      }
      this.elements.primaryValueDisplay.textContent = ev.toFixed(1);
      this.elements.primaryUnitDisplay.textContent = 'EV';
      this.elements.secondaryValueDisplay.textContent = `${lux.toFixed(0)} lux`;
    } else {
      // Camera mode - show both values in the same row format
      const luxDisplay = lux >= 1000 
        ? lux.toLocaleString('en-US', { maximumFractionDigits: 0 })
        : lux.toFixed(1);
      // Update primary value line to show both values
      this.elements.primaryValueLine.innerHTML = `
        <div style="display: flex; align-items: baseline; gap: 10px; justify-content: center; height: 100%;">
          <span class="primary-value">${luxDisplay}</span>
          <span class="primary-unit">lux</span>
          <span style="font-size: 0.5em; margin: 0 5px;">/</span>
          <span class="primary-value">${ev.toFixed(1)}</span>
          <span class="primary-unit">EV</span>
        </div>
      `;
      this.elements.secondaryValueDisplay.textContent = '';
    }
    
    // Update gradient marker position
    // Always use lux value for consistent marker position across modes
    this._updateGradientMarker(MeteringMode.Lux, lux);
    
    // Update background color based on lux value
    if (mode === MeteringMode.Camera) {
      this.elements.mainValueArea.style.backgroundColor = 'transparent';
      this.elements.mainValueArea.style.color = '#ffffff';
    } else {
      const backgroundColor = this.gradientUtils.interpolateColor(lux, mode);
      this.elements.mainValueArea.style.backgroundColor = backgroundColor;
      
      // Set text color based on background brightness
      const contrastColor = this.gradientUtils.getContrastTextColor(backgroundColor);
      this.elements.mainValueArea.style.color = contrastColor;
    }
    
    // Update scenario name - hide in camera mode
    if (mode === MeteringMode.Camera) {
      this.elements.scenarioNameDisplay.style.display = 'none';
    } else {
      this.elements.scenarioNameDisplay.style.display = 'block';
      const activeScenario = this.lightMeter.activeScenario;
      if (activeScenario) {
        this.elements.scenarioNameDisplay.textContent = activeScenario.name.split(' - ')[0] || activeScenario.name;
      } else {
        this.elements.scenarioNameDisplay.textContent = '';
      }
    }
    
    // Render pills - get value source from light meter
    const status = this.lightMeter.getStatus();
    const valueSource = status.valueSource;
    this.pillsHandler.renderScenarioPills(mode, mode === MeteringMode.Lux ? lux : ev, valueSource);
    
    // Update manual controls visibility
    if (this.elements.manualControls) {
      this.elements.manualControls.style.display = mode === MeteringMode.Camera ? 'none' : 'flex';
    }
  }

  /**
   * Update gradient marker position
   */
  private _updateGradientMarker(mode: MeteringMode, value: number): void {
    if (!this.elements.gradientMarker || !this.elements.gradientBar || this.isDraggingMarker) {
      return;
    }
    
    const position = this.gradientUtils.calculatePositionFromValue(value, mode);
    this.elements.gradientMarker.style.left = `${position}%`;
  }

  /**
   * Handle gradient bar click
   */
  private _handleGradientBarClick(event: MouseEvent): void {
    if (this.lightMeter.getCurrentReadings().mode === MeteringMode.Camera) {
      return;
    }
    
    const position = this._getClickPositionPercentage(event);
    this._setValueFromPosition(position);
  }

  /**
   * Get click position as percentage
   */
  private _getClickPositionPercentage(event: MouseEvent | TouchEvent): number {
    if (!this.elements.gradientBar) return 0;
    
    const rect = this.elements.gradientBar.getBoundingClientRect();
    const x = 'clientX' in event ? event.clientX : event.touches[0].clientX;
    const positionPercent = ((x - rect.left) / rect.width) * 100;
    
    return Math.max(0, Math.min(100, positionPercent));
  }

  /**
   * Set value from gradient position
   */
  private _setValueFromPosition(position: number): void {
    const mode = this.lightMeter.getCurrentReadings().mode;
    if (mode === MeteringMode.Camera) return;
    
    const value = this.gradientUtils.calculateValueFromPosition(position, mode);
    
    if (mode === MeteringMode.Lux) {
      this.lightMeter.setLux(value, ValueSource.Slider);
    } else {
      this.lightMeter.setEV(value, ValueSource.Slider);
    }
  }

  /**
   * Handle marker mouse down
   */
  private _handleMarkerMouseDown(event: MouseEvent): void {
    if (this.lightMeter.getCurrentReadings().mode === MeteringMode.Camera) return;
    
    this.isDraggingMarker = true;
    document.addEventListener('mousemove', this._handleMouseMove);
    document.addEventListener('mouseup', this._handleMouseUp);
    event.preventDefault();
  }

  /**
   * Handle marker touch start
   */
  private _handleMarkerTouchStart(event: TouchEvent): void {
    if (this.lightMeter.getCurrentReadings().mode === MeteringMode.Camera) return;
    
    this.isDraggingMarker = true;
    document.addEventListener('touchmove', this._handleTouchMove);
    document.addEventListener('touchend', this._handleTouchEnd);
    event.preventDefault();
  }

  /**
   * Handle mouse move during drag
   */
  private _handleMouseMove = (event: MouseEvent): void => {
    if (this.isDraggingMarker) {
      const position = this._getClickPositionPercentage(event);
      this._setValueFromPosition(position);
    }
  }

  /**
   * Handle mouse up to end drag
   */
  private _handleMouseUp = (): void => {
    this.isDraggingMarker = false;
    document.removeEventListener('mousemove', this._handleMouseMove);
    document.removeEventListener('mouseup', this._handleMouseUp);
  }

  /**
   * Handle touch move during drag
   */
  private _handleTouchMove = (event: TouchEvent): void => {
    if (this.isDraggingMarker) {
      const position = this._getClickPositionPercentage(event);
      this._setValueFromPosition(position);
      event.preventDefault();
    }
  }

  /**
   * Handle touch end to end drag
   */
  private _handleTouchEnd = (): void => {
    this.isDraggingMarker = false;
    document.removeEventListener('touchmove', this._handleTouchMove);
    document.removeEventListener('touchend', this._handleTouchEnd);
  }

  /**
   * Clean up and destroy the component
   */
  public destroy(): void {
    // Remove event listeners
    this.eventBus.off(AppEvents.LIGHT_METER_MODE_CHANGED, this._boundHandleModeChanged);
    this.eventBus.off(AppEvents.LIGHT_METER_LUX_CHANGED, this._boundRender);
    this.eventBus.off(AppEvents.LIGHT_METER_EV_CHANGED, this._boundRender);
    this.eventBus.off(AppEvents.LIGHT_METER_ACTIVE_CONDITION_CHANGED, this._boundRender);
    this.eventBus.off(AppEvents.LIGHT_METER_ACTIVE_SCENARIO_CHANGED, this._boundRender);
    this.eventBus.off(AppEvents.LIGHT_METER_CAMERA_STREAM_STARTED, this._boundRender);
    this.eventBus.off(AppEvents.LIGHT_METER_CAMERA_STREAM_STOPPED, this._boundRender);
    
    // Remove DOM event listeners
    document.removeEventListener('mousemove', this._handleMouseMove);
    document.removeEventListener('mouseup', this._handleMouseUp);
    document.removeEventListener('touchmove', this._handleTouchMove);
    document.removeEventListener('touchend', this._handleTouchEnd);
    
    // Clear the root element
    this.rootElement.innerHTML = '';
  }
}
