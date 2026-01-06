import { UIComponent, IUIComponentElements } from '../core/ui-component.js';
import { EventBus } from '../../utils/event-bus.js';
import { SELECTORS, IAppSelectors } from '../../constants/selectors.js'; 
import { AppEvents } from '../../constants/app-events.js';
import { GraphUtils } from '../../utils/graph-utils.js'; 
import { IAvailableProfiles, IReciprocityProfile, IFilmSettingsWithDetails } from '../../core/film'; 

// Interface for the core Film module's API used by FilmUI
interface IFilmUIAdapter {
  getSettings(): IFilmSettingsWithDetails; 
  setISO(iso: number): void; 
  setReciprocityProfile(key: string): void; 
  getAvailableProfiles(): IAvailableProfiles; 
  getProfiles(): ReadonlyMap<string, IReciprocityProfile>; 
}

// Interface for the DOM elements managed by FilmUI
interface IFilmUIElements extends IUIComponentElements {
  isoPillsContainer?: HTMLElement | null;
  reciprocityRadiosContainer?: HTMLElement | null;
  reciprocityGraphCanvas?: HTMLCanvasElement | null; 
  reciprocityGraphContainer?: HTMLElement | null; 
}

export class FilmUI extends UIComponent<IFilmUIElements> {
  private filmSelectors: IAppSelectors['FILM'];

  /**
   * Creates an instance of FilmUI.
   * @param {HTMLElement} rootElement - The root HTML element for this component.
   * @param {EventBus} eventBus - The application's event bus.
   * @param {IFilmUIAdapter} film - The core film logic instance.
   */
  constructor(
    rootElement: HTMLElement,
    eventBus: EventBus,
    private film: IFilmUIAdapter
  ) {
    super(rootElement, eventBus);
    this.filmSelectors = SELECTORS.FILM;
    this.initialize();
  }

  protected _queryElements(): void {
    this.elements.isoPillsContainer = this.querySelector<HTMLElement>(
      `[data-testid="${this.filmSelectors.ISO.PILLS_CONTAINER}"]`
    );
    this.elements.reciprocityRadiosContainer = this.querySelector<HTMLElement>(
      `[data-testid="${this.filmSelectors.RECIPROCITY.RADIOS_CONTAINER}"]`
    );
    this.elements.reciprocityGraphCanvas = this.querySelector<HTMLCanvasElement>(
      this.filmSelectors.RECIPROCITY.GRAPH 
    );
    this.elements.reciprocityGraphContainer = this.querySelector<HTMLElement>(
      this.filmSelectors.RECIPROCITY.GRAPH_CONTAINER 
    );

    if (!this.elements.isoPillsContainer) {
      console.error('[FilmUI] _queryElements: isoPillsContainer could not be found. Check selector:', this.filmSelectors.ISO.PILLS_CONTAINER);
    }
    if (!this.elements.reciprocityRadiosContainer) {
      console.error('[FilmUI] _queryElements: reciprocityRadiosContainer could not be found. Check selector:', this.filmSelectors.RECIPROCITY.RADIOS_CONTAINER);
    }
  }

  protected _bindInternalEventListeners(): void {
    if (this.elements.isoPillsContainer) {
      this.elements.isoPillsContainer.addEventListener('click', this._handleISOChange.bind(this));
    }
    if (this.elements.reciprocityRadiosContainer) {
      this.elements.reciprocityRadiosContainer.addEventListener('click', this._handleProfileChange.bind(this));
    }
  }

  protected _bindAppEventListeners(): void {
    // Listen for changes from the core Film module
    this.subscribe(AppEvents.FILM_ISO_CHANGED, this._render.bind(this));
    this.subscribe(AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED, this._render.bind(this));
  }

  protected _render(): void {
    if (!this.film) {
      console.warn('[FilmUI] _render: Film instance not available.');
      return;
    }

    // Render ISO Pills
    if (this.elements.isoPillsContainer) {
      const currentISO = this.film.getSettings().iso;
      const pills = this.elements.isoPillsContainer.querySelectorAll<HTMLElement>('.value-pill[data-value]');
      pills.forEach(pill => {
        const pillNumericValue = parseInt(pill.dataset.value || '0', 10);
        if (pillNumericValue === currentISO) {
          pill.classList.add('active');
          pill.textContent = `ISO ${pillNumericValue}`;
        } else {
          pill.classList.remove('active');
          pill.textContent = `${pillNumericValue}`;
        }
      });
    } else {
      console.warn('[FilmUI] _render: isoPillsContainer not found.');
    }

    // Render Reciprocity Profiles
    if (this.elements.reciprocityRadiosContainer) {
      const currentProfileKey = this.film.getSettings().reciprocityProfileKey;
      const radios = this.elements.reciprocityRadiosContainer.querySelectorAll<HTMLInputElement>('input[type="radio"][name="reciprocity-profile"]');
      radios.forEach(radio => {
        radio.checked = radio.value === currentProfileKey;
      });
    } else {
      console.warn('[FilmUI] _render: reciprocityRadiosContainer not found.');
    }

    this._renderReciprocityGraph(); 
  }

  private _handleISOChange(event: Event): void {
    const target = event.target as HTMLElement;
    const pill = target.closest<HTMLElement>('.value-pill[data-value]');

    if (!pill || !this.elements.isoPillsContainer?.contains(pill)) {
      return;
    }

    const newISO = parseInt(pill.dataset.value || '0', 10);
    if (!isNaN(newISO)) {
      this.film.setISO(newISO); 
      this._render(); 
    }
  }

  private _handleProfileChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.type === 'radio' && target.name === 'reciprocity-profile') {
      const newProfileKey = target.value;
      this.film.setReciprocityProfile(newProfileKey); 
      this._render(); 
    }
  }

  private _renderReciprocityGraph(): void {
    if (!this.film || !this.elements.reciprocityGraphCanvas || !this.elements.reciprocityGraphContainer) {
      console.warn('FilmUI: Cannot render reciprocity graph. Missing Film module, canvas, or container element.');
      if (this.elements.reciprocityGraphContainer) {
        this.elements.reciprocityGraphContainer.style.display = 'none';
      }
      return;
    }

    // Ensure the graph container is always visible to show the frame/labels
    this.elements.reciprocityGraphContainer.style.display = '';

    const currentSettings = this.film.getSettings();
    const currentProfileKey: string = currentSettings.reciprocityProfileKey;
    const allProfilesMap = this.film.getProfiles(); 
    const currentProfile = allProfilesMap.get(currentProfileKey); 
    
    const EMPTY_PROFILE_MARKER_NAME = "__EMPTY_GRAPH_NO_DATA__";
    let correctionFnToUse: (t: number) => number = (t: number) => t; 
    let profileNameToUse: string = EMPTY_PROFILE_MARKER_NAME;

    if (currentProfileKey !== 'none' && currentProfile) {
      // Valid profile selected, use its data
      correctionFnToUse = currentProfile.correctionFn;
      profileNameToUse = currentProfile.name;
    } else if (currentProfileKey === 'none' && currentProfile) {
      // Explicitly handle 'none' profile to use its defined name
      profileNameToUse = currentProfile.name; 
      // correctionFnToUse is already (t) => t, which is correct for 'none'
    } else {
      // Fallback if profile is somehow not found, though 'none' should always exist
      // Or if currentProfileKey is 'none' but currentProfile is undefined (should not happen with a valid map)
      const noneProfileFallback = allProfilesMap.get('none');
      if (noneProfileFallback) {
        profileNameToUse = noneProfileFallback.name;
      }
      // correctionFnToUse remains (t) => t
    }
    
    if (this.elements.reciprocityGraphCanvas && this.elements.reciprocityGraphCanvas.id) {
      GraphUtils.drawReciprocityGraph(
        this.elements.reciprocityGraphCanvas.id, // Pass the canvas element's ID string
        correctionFnToUse,
        profileNameToUse
      );
    } else {
      console.error('[FilmUI] Reciprocity graph canvas element is missing or does not have an ID.');
      if (this.elements.reciprocityGraphContainer) {
        this.elements.reciprocityGraphContainer.style.display = 'none'; 
      }
    }
  }
}
