import { UIComponent, IUIComponentElements } from '../core/ui-component.js';
import { EventBus } from '../../utils/event-bus.js';
import { SELECTORS } from '../../constants/selectors.js';
import { AppEvents, ExposureCalculatedPayload } from '../../constants/app-events.js';
import { Exposure } from '../../core/exposure.js';
import TimeFormat from '../../utils/time-format.js';

/**
 * @interface ExposureUIElements
 * @extends IUIComponentElements
 * @description Defines DOM elements for the ExposureUI component.
 */
export interface ExposureUIElements extends IUIComponentElements {
  meteredTimeElement: HTMLElement | null;
  adjustedTimeElement: HTMLElement | null;
  meteredFormulaExampleElement: HTMLElement | null;
  reciprocityFormulaExampleElement: HTMLElement | null;
}

/**
 * @interface ExposureUIProps
 * @description Props for the ExposureUI component.
 */
export interface ExposureUIProps {
  rootElement: HTMLElement;
  eventBus: EventBus;
  exposureModule: Exposure;
}

/**
 * @class ExposureUI
 * @extends UIComponent<ExposureUIElements>
 * @description Manages the UI for displaying exposure calculations.
 */
export class ExposureUI extends UIComponent<ExposureUIElements> {
  private readonly exposureModule: Exposure;

  /**
   * @constructor
   * @param {ExposureUIProps} props - Component properties.
   */
  constructor(props: ExposureUIProps) {
    super(props.rootElement, props.eventBus);
    this.exposureModule = props.exposureModule;
  }

  /**
   * @protected
   * @override
   * @description Queries DOM elements and stores them in this.elements.
   */
  protected _queryElements(): void {
    this.elements.meteredTimeElement = this.querySelector<HTMLElement>(SELECTORS.EXPOSURE.METERED_TIME);
    this.elements.adjustedTimeElement = this.querySelector<HTMLElement>(SELECTORS.EXPOSURE.ADJUSTED_TIME);
    this.elements.meteredFormulaExampleElement = this.querySelector<HTMLElement>(SELECTORS.EXPOSURE.METERED_FORMULA_EXAMPLE);
    this.elements.reciprocityFormulaExampleElement = this.querySelector<HTMLElement>(SELECTORS.EXPOSURE.RECIPROCITY_FORMULA_EXAMPLE);

    if (!this.elements.meteredTimeElement || !this.elements.adjustedTimeElement) {
      console.error('ExposureUI: Could not find critical time display elements.');
    }
  }

  /**
   * @protected
   * @override
   * @description Binds event listeners to internal DOM elements. (No internal listeners for now)
   */
  protected _bindInternalEventListeners(): void {
    // No specific internal element event listeners needed for now.
  }

  /**
   * @protected
   * @override
   * @description Subscribes to application-wide events from the EventBus.
   */
  protected _bindAppEventListeners(): void {
    this.subscribe<ExposureCalculatedPayload>(
      AppEvents.EXPOSURE_CALCULATED,
      this.handleExposureCalculated.bind(this)
    );
  }

  /**
   * @private
   * @description Handles the EXPOSURE_CALCULATED event by updating the UI.
   * @param {ExposureCalculatedPayload} payload - The event payload.
   */
  private handleExposureCalculated(payload: ExposureCalculatedPayload): void {
    this._render(payload);
  }

  /**
   * @protected
   * @override
   * @description Renders the component or updates the UI based on new data.
   * @param {ExposureCalculatedPayload} [data] - The exposure calculation data.
   */
  protected _render(data?: ExposureCalculatedPayload): void {
    if (!this.elements.meteredTimeElement || !this.elements.adjustedTimeElement) {
      // Elements not bound or found, cannot render.
      return;
    }

    if (data) {
      this.elements.meteredTimeElement.textContent = data.meteredTimeFormatted || 'N/A';
      this.elements.adjustedTimeElement.textContent = data.adjustedTimeFormatted || 'N/A';

      // Update formula examples - using the formatted times directly for simplicity for now
      // More complex formula rendering can be done if required, similar to UICoordinator's old logic
      if (this.elements.meteredFormulaExampleElement) {
        // Example: Display the EV and f-stop used for the calculation
        // this.elements.meteredFormulaExampleElement.textContent = `EV100: ${data.ev100}, f-Stop: ${data.fStop}`;
        // For now, let's keep it simple or clear it if not directly relevant from payload
        this.elements.meteredFormulaExampleElement.innerHTML = `Metered: ${data.meteredSeconds.toFixed(1)}s (EV<sub>100</sub>: ${data.ev100.toFixed(1)}, f/${data.fStop.toFixed(1)}, ISO ${data.iso})`;
      }
      if (this.elements.reciprocityFormulaExampleElement) {
        // this.elements.reciprocityFormulaExampleElement.textContent = `Reciprocity: ${data.reciprocityProfile}`;
        this.elements.reciprocityFormulaExampleElement.innerHTML = `Adjusted: ${data.adjustedSeconds.toFixed(1)}s (Profile: ${data.reciprocityProfile})`;
      }
    } else {
      // Initial render or reset state if no data is provided
      this.elements.meteredTimeElement.textContent = '---';
      this.elements.adjustedTimeElement.textContent = '---';
      if (this.elements.meteredFormulaExampleElement) {
        this.elements.meteredFormulaExampleElement.innerHTML = '';
      }
      if (this.elements.reciprocityFormulaExampleElement) {
        this.elements.reciprocityFormulaExampleElement.innerHTML = '';
      }
    }
  }
}
