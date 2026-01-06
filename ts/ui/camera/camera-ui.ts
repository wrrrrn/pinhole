import { UIComponent, IUIComponentElements } from '../core/ui-component.js';
import { EventBus } from '../../utils/event-bus.js';
import { SELECTORS } from '../../constants/selectors.js'; // Points to ts/constants/selectors.ts via relative path
import { AppEvents } from '../../constants/app-events.js'; // Added import

// Interface for the core Camera module's API used by CameraUI
interface ICamera {
  focalLength: number;
  pinholeDiameter: number; // Added this based on its usage in _render
  fStop: number;
  setFocalLength: (length: number) => void;
  setPinholeDiameter: (diameter: number) => void;
  // Consider adding getPinholeDiameter() if direct property access isn't preferred
}

// Interface for the DOM elements managed by CameraUI
interface ICameraUIElements extends IUIComponentElements {
  focalLengthPillsContainer?: HTMLElement | null;
  pinholeDiameterInput?: HTMLInputElement | null;
  pinholeDiameterOutput?: HTMLElement | null;
  fStopOutput?: HTMLElement | null;
}

export class CameraUI extends UIComponent<ICameraUIElements> {
  /**
   * Creates an instance of CameraUI.
   * @param {HTMLElement} rootElement - The root HTML element for this component.
   * @param {EventBus} eventBus - The application's event bus.
   * @param {ICamera} camera - The core camera logic instance.
   */
  constructor(
    rootElement: HTMLElement,
    eventBus: EventBus,
    private camera: ICamera
  ) {
    super(rootElement, eventBus);
    this.initialize(); // Initialize will call _queryElements, _bindInternalEventListeners, etc.
  }

  protected _queryElements(): void {
    this.elements.focalLengthPillsContainer = this.querySelector<HTMLElement>(
      `[data-testid="${SELECTORS.CAMERA.FOCAL_LENGTH.PILLS_CONTAINER}"]`
    );
    this.elements.pinholeDiameterInput = this.querySelector<HTMLInputElement>(
      `[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"]`
    );
    this.elements.pinholeDiameterOutput = this.querySelector<HTMLElement>(
      `[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.OUTPUT}"]`
    );
    this.elements.fStopOutput = this.querySelector<HTMLElement>(
      `[data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}"]`
    );

    if (!this.elements.focalLengthPillsContainer || 
        !this.elements.pinholeDiameterInput || 
        !this.elements.pinholeDiameterOutput || 
        !this.elements.fStopOutput) {
      console.error('[CameraUI] _queryElements: One or more critical elements could not be found. Check selectors:', {
        focalLengthPillsContainer: !!this.elements.focalLengthPillsContainer,
        pinholeDiameterInput: !!this.elements.pinholeDiameterInput,
        pinholeDiameterOutput: !!this.elements.pinholeDiameterOutput,
        fStopOutput: !!this.elements.fStopOutput,
      });
    }
  }

  protected _bindInternalEventListeners(): void {
    if (this.elements.focalLengthPillsContainer) {
      this.elements.focalLengthPillsContainer.addEventListener('click', this._handleFocalLengthChange.bind(this));
    }
    if (this.elements.pinholeDiameterInput) {
      this.elements.pinholeDiameterInput.addEventListener('input', this._handlePinholeDiameterChange.bind(this));
    }
  }

  protected _bindAppEventListeners(): void {
    // Listen for changes from the core Camera module
    this.subscribe(AppEvents.CAMERA_FSTOP_CHANGED, this._render.bind(this));
    this.subscribe(AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED, this._render.bind(this));
    this.subscribe(AppEvents.CAMERA_FOCAL_LENGTH_CHANGED, this._render.bind(this));
  }

  protected _render(): void {
    if (!this.elements.pinholeDiameterInput || !this.elements.pinholeDiameterOutput || !this.elements.focalLengthPillsContainer) {
      console.warn('[CameraUI] _render: Called before critical elements are bound or available.');
      return;
    }

    const currentPinholeDiameter = this.camera.pinholeDiameter;
    if (this.elements.pinholeDiameterInput.value !== currentPinholeDiameter.toString()) {
        this.elements.pinholeDiameterInput.value = currentPinholeDiameter.toString();
    }
    this.elements.pinholeDiameterOutput.textContent = parseFloat(currentPinholeDiameter.toFixed(2)).toString();

    this._updateFStopDisplay();

    const currentFocalLength = this.camera.focalLength;
    const pills = this.elements.focalLengthPillsContainer.querySelectorAll<HTMLElement>('.value-pill[data-value]');
    
    pills.forEach(pill => {
      const pillNumericValue = parseFloat(pill.dataset.value || '0');
      if (pillNumericValue === currentFocalLength) {
        pill.classList.add('active');
        pill.textContent = `${pillNumericValue}mm`;
      } else {
        pill.classList.remove('active');
        pill.textContent = `${pillNumericValue}`;
      }
    });
  }

  private _handleFocalLengthChange(event: Event): void {
    const target = event.target as HTMLElement;
    const pill = target.closest<HTMLElement>('.value-pill[data-value]');

    if (!pill || !this.elements.focalLengthPillsContainer?.contains(pill)) {
      return;
    }

    const newFocalLength = parseFloat(pill.dataset.value || '0');
    if (!isNaN(newFocalLength)) {
      this.camera.setFocalLength(newFocalLength);
      this._render(); 
    }
  }

  private _handlePinholeDiameterChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const newPinholeDiameter = parseFloat(target.value);

    if (!isNaN(newPinholeDiameter) && newPinholeDiameter > 0) {
      this.camera.setPinholeDiameter(newPinholeDiameter);
      // _render will pick up the new pinholeDiameter from the camera model
      this._render(); 
    } else {
      // Handle invalid input, perhaps by not updating the model or showing an error
      // For now, if input is invalid, _render will just show the last valid model state.
      // Or, we could revert the input to the model's current value:
      if (this.elements.pinholeDiameterInput) {
        this.elements.pinholeDiameterInput.value = this.camera.pinholeDiameter.toString();
      }
      if (this.elements.pinholeDiameterOutput) {
        this.elements.pinholeDiameterOutput.textContent = parseFloat(this.camera.pinholeDiameter.toFixed(2)).toString();
      }
      this._updateFStopDisplay(); // Ensure f-stop reflects the model state
    }
  }

  private _updateFStopDisplay(): void {
    if (!this.elements.fStopOutput) {
      console.error('[CameraUI] _updateFStopDisplay: fStopOutput element not found.');
      return;
    }
    const fStopValue = this.camera.fStop;
    const roundedFStop = !isNaN(fStopValue) && isFinite(fStopValue) ? Math.round(fStopValue) : null;
    this.elements.fStopOutput.textContent = roundedFStop !== null ? `f/${roundedFStop}` : 'f/--';
  }
}
