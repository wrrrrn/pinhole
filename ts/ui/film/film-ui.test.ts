import { jest } from '@jest/globals';

/**
 * Film UI Component Tests
 */

// Import modules first
import { EventBus } from '../../utils/event-bus.js';
import { FilmUI } from './film-ui';
import { SELECTORS } from '../../constants/selectors.js';
import { AppEvents } from '../../constants/app-events.js';
import { IFilmSettingsWithDetails, IAvailableProfiles, IReciprocityProfile } from '../../core/film';
import { UIComponent } from '../core/ui-component.js';
import { GraphUtils } from '../../utils/graph-utils.js';

// Then create mocks for imported modules
// This approach avoids the Jest module resolution issue

// Define MockedEventBus type using jest.Mocked utility type with additional properties
type MockedEventBus = jest.Mocked<EventBus> & {
  subscribe: jest.Mock;
  on: jest.Mock;
  off: jest.Mock; // Add off method for event unsubscription
  emit: jest.Mock;
  getHandlers: jest.Mock;
};

// Define an interface for the Film module's API that FilmUI uses
interface IFilmUIAdapter {
  getSettings(): IFilmSettingsWithDetails; 
  setISO(iso: number): void; 
  setReciprocityProfile(key: string): void; 
  getAvailableProfiles(): IAvailableProfiles; 
  getProfiles(): ReadonlyMap<string, IReciprocityProfile>; 
}

// Define MockedFilm type for our film module mock
type MockedFilm = jest.Mocked<IFilmUIAdapter>;

// Sample film settings for testing
const mockFilmSettings: IFilmSettingsWithDetails = {
  iso: 100,
  reciprocityProfileKey: 'ilford-hp5',
  profileName: 'Ilford HP5+'
};

// Factory function to create a mock EventBus
const mockEventBusFactory = (): MockedEventBus => {
  // Create handlers storage for simulating event subscription
  const handlers: Record<string, Array<(...args: any[]) => void>> = {};
  
  const mockEventBus = {
    subscribe: jest.fn(),
    on: jest.fn((event: string, handler: (...args: any[]) => void) => {
      if (!handlers[event]) {
        handlers[event] = [];
      }
      handlers[event].push(handler);
    }),
    // Add off method for unsubscribing - needed for UIComponent.destroy()
    off: jest.fn((event: string, handler: (...args: any[]) => void) => {
      if (handlers[event]) {
        handlers[event] = handlers[event].filter(h => h !== handler);
      }
    }),
    emit: jest.fn((event: string, ...args: any[]) => {
      if (handlers[event]) {
        handlers[event].forEach(handler => handler(...args));
      }
    }),
    getHandlers: jest.fn((event: string) => handlers[event] || []),
    // Add other methods as needed
  } as unknown as MockedEventBus;
  
  return mockEventBus;
};

// Create mock profiles that match the IReciprocityProfile interface
const mockProfiles: Map<string, IReciprocityProfile> = new Map([
  ['ilford-hp5', {
    name: 'Ilford HP5+',
    description: 'Ilford HP5 Plus black and white film',
    correctionFn: (seconds: number): number => seconds * 1.1
  }],
  ['kodak-tmax100', {
    name: 'Kodak TMax 100',
    description: 'Kodak T-Max 100 black and white film',
    correctionFn: (seconds: number): number => seconds * 1.2
  }],
  ['none', {
    name: 'None',
    description: 'No reciprocity correction',
    correctionFn: (seconds: number): number => seconds
  }]
]);

// Mock available profiles for the interface
const mockAvailableProfiles: IAvailableProfiles = {
  'ilford-hp5': 'Ilford HP5+',
  'kodak-tmax100': 'Kodak TMax 100',
  'none': 'None'
};

// Factory function to create a mock Film instance
const mockFilmFactory = (): MockedFilm => {
  return {
    getSettings: jest.fn().mockReturnValue(mockFilmSettings),
    setISO: jest.fn(),
    setReciprocityProfile: jest.fn(),
    getProfiles: jest.fn().mockReturnValue(mockProfiles),
    getAvailableProfiles: jest.fn().mockReturnValue(mockAvailableProfiles)
  } as MockedFilm;
};

// Create a mock DOM structure for testing that matches FilmUI's expectations
const createMockDOM = (): HTMLElement => {
  const container = document.createElement('div');
  container.id = SELECTORS.FILM.CONTAINER.substring(1); // Remove the # from the selector
  
  // Create ISO Pills container with correct data-testid attribute
  const isoPillsContainer = document.createElement('div');
  isoPillsContainer.setAttribute('data-testid', 'iso-pills');
  
  // Create ISO pill buttons with value-pill class and data-value attribute as used in FilmUI
  const isoPills = [50, 100, 200, 400, 800, 1600, 3200];
  isoPills.forEach(iso => {
    const pill = document.createElement('button');
    pill.className = 'value-pill';
    pill.setAttribute('data-value', iso.toString());
    pill.textContent = iso === 100 ? `ISO ${iso}` : `${iso}`;
    // Make the default 100 ISO active
    if (iso === 100) {
      pill.classList.add('active');
    }
    isoPillsContainer.appendChild(pill);
  });
  
  container.appendChild(isoPillsContainer);
  
  // Create reciprocity profiles container with correct data-testid
  const reciprocityContainer = document.createElement('div');
  reciprocityContainer.setAttribute('data-testid', 'reciprocity-profiles');
  
  // Create radio buttons for reciprocity profiles
  const profiles = Object.entries(mockAvailableProfiles);
  profiles.forEach(([key, name]) => {
    const label = document.createElement('label');
    
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'reciprocity-profile';
    radio.value = key;
    
    // Make 'none' the default selected option
    if (key === 'none') {
      radio.checked = true;
    }
    
    label.appendChild(radio);
    label.appendChild(document.createTextNode(` ${name}`));
    reciprocityContainer.appendChild(label);
  });
  
  container.appendChild(reciprocityContainer);
  
  // Create reciprocity graph container and canvas with correct selectors
  const graphContainer = document.createElement('div');
  graphContainer.setAttribute('data-testid', 'reciprocity-graph-container');
  
  const canvas = document.createElement('canvas');
  canvas.setAttribute('data-testid', 'reciprocity-graph');
  canvas.id = 'reciprocity-graph';
  graphContainer.appendChild(canvas);
  
  container.appendChild(graphContainer);
  
  document.body.appendChild(container);
  return container;
};

// Test suite for FilmUI
describe('FilmUI', () => {
  let filmUI: FilmUI;
  let mockFilm: MockedFilm;
  let mockEventBus: MockedEventBus;
  let container: HTMLElement;
  
  beforeEach(() => {
    // Mock GraphUtils methods using spyOn with proper type definitions
    jest.spyOn(GraphUtils, 'drawReciprocityGraph').mockImplementation(
      (canvasId: string, correctionFn: (seconds: number) => number, profileName: string) => undefined
    );
    jest.spyOn(GraphUtils, 'logScale').mockImplementation(
      (value: number, minValue: number, maxValue: number, minPos: number, maxPos: number) => 0
    );
    jest.spyOn(GraphUtils, 'linearScale').mockImplementation(
      (value: number, minValue: number, maxValue: number, minPos: number, maxPos: number) => 0
    );
    
    // Reset mocks
    jest.clearAllMocks();
    
    // Create a new mock EventBus instance
    mockEventBus = mockEventBusFactory();
    
    // Create a new mock Film instance
    mockFilm = mockFilmFactory();
    
    // Create mock DOM elements for the component
    container = createMockDOM();
    document.body.appendChild(container);
    
    // Create the FilmUI instance
    filmUI = new FilmUI(container, mockEventBus as unknown as EventBus, mockFilm);
  });
  
  // Clean up after each test
  afterEach(() => {
    // Remove the container from the document
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
    
    // Clean up any global mocks
    jest.clearAllMocks();
  });
  
  describe('Initialization', () => {
    it('should extend UIComponent', () => {
      expect(filmUI).toBeInstanceOf(UIComponent);
    });
    
    it('should initialize UI based on film settings', () => {
      // Get the ISO pills
      const isoPills = container.querySelectorAll('.value-pill[data-value]');
      expect(isoPills.length).toBeGreaterThan(0);
      
      // Verify that the active ISO pill corresponds to the current ISO
      const activeIsoPill = container.querySelector('.value-pill.active');
      expect(activeIsoPill).not.toBeNull();
      expect(activeIsoPill?.getAttribute('data-value')).toBe('100'); // Should match the mock ISO
      
      // Verify that the reciprocity profile radio button is checked
      const activeRadio = container.querySelector('input[type="radio"][value="ilford-hp5"]:checked');
      expect(activeRadio).not.toBeNull();
      
      // Verify that the graph was drawn
      expect(GraphUtils.drawReciprocityGraph).toHaveBeenCalledWith(
        'reciprocity-graph',
        expect.any(Function),
        'Ilford HP5+'
      );
    });
    
    it('should handle initialization with missing DOM elements', () => {
      // Create a container with incomplete DOM structure
      const incompleteContainer = document.createElement('div');
      incompleteContainer.id = 'incomplete-film-container';
      document.body.appendChild(incompleteContainer);
      
      // Spy on console.error to capture warnings
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Create FilmUI instance with the incomplete container
      const incompleteFilmUI = new FilmUI(
        incompleteContainer,
        mockEventBus as unknown as EventBus,
        mockFilm as unknown as IFilmUIAdapter
      );
      
      // Verify that error messages were logged for missing elements
      expect(consoleErrorSpy).toHaveBeenCalled();
      
      // Clean up
      document.body.removeChild(incompleteContainer);
      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });
    
    it('should handle film module being unavailable during render', () => {
      // Create a new instance with undefined film module
      const noFilmContainer = createMockDOM();
      document.body.appendChild(noFilmContainer);
      
      // Spy on console.warn
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Create a film UI with undefined film module (using any to bypass TypeScript)
      const undefinedFilm = undefined as any;
      const noFilmUI = new FilmUI(
        noFilmContainer,
        mockEventBus as unknown as EventBus,
        undefinedFilm
      );
      
      // Force a render call
      (noFilmUI as any)._render();
      
      // Verify warning was logged
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Film instance not available'));
      
      // Clean up
      document.body.removeChild(noFilmContainer);
      consoleWarnSpy.mockRestore();
    });
  });
  
  describe('User Interactions', () => {
    it('should update ISO when an ISO pill is clicked', () => {
      // Find the ISO 200 pill
      const iso200Pill = container.querySelector('.value-pill[data-value="200"]');
      expect(iso200Pill).not.toBeNull();
      
      // Click the ISO 200 pill
      iso200Pill?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      
      // Verify that the film module was called with the new ISO
      expect(mockFilm.setISO).toHaveBeenCalledWith(200);
    });
    
    it('should update reciprocity profile when a radio button is clicked', () => {
      // Find the Kodak TMax radio button
      const kodakRadio = container.querySelector('input[type="radio"][value="kodak-tmax100"]');
      expect(kodakRadio).not.toBeNull();
      
      // Set checked property and simulate a change event
      // This properly simulates user interaction with radio buttons
      (kodakRadio as HTMLInputElement).checked = true;
      
      // Dispatch a click event on the radio, as FilmUI listens for click events
      const clickEvent = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: window
      });
      kodakRadio?.dispatchEvent(clickEvent);
      
      // Verify that the film module was called with the new profile
      expect(mockFilm.setReciprocityProfile).toHaveBeenCalledWith('kodak-tmax100');
    });
  });
  
  describe('Event Handling', () => {
    it('should update the UI when ISO changes', () => {
      // Get the ISO changed event handler
      const isoChangedHandlers = mockEventBus.getHandlers(AppEvents.FILM_ISO_CHANGED) as Array<(...args: any[]) => void>;
      expect(isoChangedHandlers.length).toBe(1);
      
      // Update the mock film settings to reflect a new ISO
      const updatedSettings = { ...mockFilmSettings, iso: 200 };
      mockFilm.getSettings.mockReturnValue(updatedSettings);
      
      // Trigger the ISO changed event
      mockEventBus.emit(AppEvents.FILM_ISO_CHANGED, { iso: 200 });
      
      // Find the ISO 200 pill
      const iso200Pill = container.querySelector('.value-pill[data-value="200"]');
      
      // Check that the ISO 200 pill is now active
      expect(iso200Pill?.classList.contains('active')).toBe(true);
    });
    
    it('should update ISO pill display format when active', () => {
      // Update the mock film settings to reflect a new ISO
      const updatedSettings = { ...mockFilmSettings, iso: 400 };
      mockFilm.getSettings.mockReturnValue(updatedSettings);
      
      // Force a render
      (filmUI as any)._render();
      
      // Find all ISO pills
      const isoPills = container.querySelectorAll('.value-pill[data-value]');
      
      // Verify that active pill shows "ISO 400" and inactive pills show just the number
      isoPills.forEach(pill => {
        const pillValue = pill.getAttribute('data-value');
        if (pillValue === '400') {
          expect(pill.textContent).toBe('ISO 400');
          expect(pill.classList.contains('active')).toBe(true);
        } else {
          expect(pill.textContent).toBe(pillValue);
          expect(pill.classList.contains('active')).toBe(false);
        }
      });
    });
    
    it('should re-render when reciprocity profile changes', () => {
      // Get the profile changed event handler
      const profileChangedHandlers = mockEventBus.getHandlers(AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED) as Array<(...args: any[]) => void>;
      expect(profileChangedHandlers.length).toBe(1);
      
      // Update the mock film settings to reflect a new profile
      const updatedSettings = { 
        ...mockFilmSettings, 
        reciprocityProfileKey: 'kodak-tmax100',
        profileName: 'Kodak TMax 100' 
      };
      mockFilm.getSettings.mockReturnValue(updatedSettings);
      
      // Trigger the profile changed event
      mockEventBus.emit(AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED, { profileKey: 'kodak-tmax100' });
      
      // Find the Kodak TMax radio button
      const kodakRadio = container.querySelector('input[value="kodak-tmax100"]');
      
      // Check that the Kodak TMax radio button is now checked
      expect((kodakRadio as HTMLInputElement)?.checked).toBe(true);
      
      // Verify that the graph was redrawn with the new profile
      expect(GraphUtils.drawReciprocityGraph).toHaveBeenCalledWith(
        'reciprocity-graph',
        expect.any(Function),
        'Kodak TMax 100'
      );
    });
    
    it('should handle the "none" reciprocity profile correctly', () => {
      // Update the mock film settings to use the 'none' profile
      const updatedSettings = { 
        ...mockFilmSettings, 
        reciprocityProfileKey: 'none',
        profileName: 'None' 
      };
      mockFilm.getSettings.mockReturnValue(updatedSettings);
      
      // Force a re-render
      (filmUI as any)._render();
      
      // Verify that the graph was drawn with the correct parameters for 'none' profile
      expect(GraphUtils.drawReciprocityGraph).toHaveBeenCalledWith(
        'reciprocity-graph',
        expect.any(Function),
        'None'
      );
      
      // The identity function should be used for the 'none' profile
      const lastCallArgs = (GraphUtils.drawReciprocityGraph as jest.Mock).mock.calls.slice(-1)[0];
      const correctionFn = lastCallArgs[1] as (t: number) => number;
      expect(correctionFn(10)).toBe(10); // Identity function should return the input value
    });
    
    it('should handle issues with reciprocity graph rendering', () => {
      // First test the case where the canvas is missing
      // Modify the element reference directly in the FilmUI instance
      (filmUI as any).elements.reciprocityGraphCanvas = null;
      
      // Spy on console.warn to capture warning messages
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Force a re-render
      (filmUI as any)._render();
      
      // Verify warning was logged
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Cannot render reciprocity graph')
      );
      
      // Clean up
      consoleWarnSpy.mockRestore();
      
      // Now test the case where the canvas exists but has no ID
      const canvasWithoutId = document.createElement('canvas');
      (filmUI as any).elements.reciprocityGraphCanvas = canvasWithoutId;
      
      // Spy on console.error for this case
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      // Force another re-render
      (filmUI as any)._render();
      
      // Verify error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Reciprocity graph canvas element is missing or does not have an ID')
      );
      
      // Clean up
      consoleErrorSpy.mockRestore();
    });
  });
  
  describe('Cleanup', () => {
    it('should properly unsubscribe from event bus when destroyed', () => {
      // Spy on EventBus off method
      const offSpy = jest.spyOn(mockEventBus, 'off');
      
      // Call destroy method
      (filmUI as any).destroy();
      
      // Verify event bus subscriptions were removed
      expect(offSpy).toHaveBeenCalled();
      expect(offSpy.mock.calls.length).toBeGreaterThan(0);
      
      // Specifically check for unsubscription from the Film events
      const events = offSpy.mock.calls.map(call => call[0]);
      expect(events).toContain(AppEvents.FILM_ISO_CHANGED);
      expect(events).toContain(AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED);
      
      // Clean up spy
      offSpy.mockRestore();
    });
  });
});
