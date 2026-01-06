# UI Design Guidelines

This document provides detailed guidelines for UI implementation within the Pinhole Photography Assistant application. Following these guidelines ensures a consistent user experience and facilitates safe incremental development.

## Table of Contents
1. [Core Design Principles](#core-design-principles)
2. [Component Structure](#component-structure)
3. [Visual System](#visual-system)
4. [Light Meter Visualization System](#light-meter-visualization-system)
5. [Light Meter Component Layout and Design](#light-meter-component-layout-and-design)
6. [Interaction Patterns](#interaction-patterns)
7. [Accessibility Guidelines](#accessibility-guidelines)

---

## Core Design Principles

The Pinhole Photography Assistant UI follows Dieter Rams' design principles of "less, but better," emphasizing clarity, minimalism, and functionality. The UI is designed to be mobile-first and responsive, with a focus on providing immediate visual feedback as users adjust parameters.

### Minimalist Aesthetic
- Use clean, unobtrusive layouts
- Apply white space strategically
- Limit color palette to functional needs (primarily for indicating light levels and states)
- Avoid decorative elements that don't serve a functional purpose

### Visual Feedback Hierarchy
- Primary data (e.g., lux/EV values, exposure times) should have visual prominence
- Use size, weight, and color to establish information hierarchy
- Maintain consistent placement of similar information across components

### Progressive Enhancement
- Core functionality must work without advanced features
- Camera functionality degrades gracefully when permissions are denied
- UI should be usable across a range of viewport sizes

---

## Component Structure

### Standard Component Template

UI components should follow this consistent pattern:

```typescript
export class ComponentUI extends UIComponent {
  private elements: Record<string, HTMLElement> = {};
  private coreModule: CoreModuleType;
  
  constructor(eventBus: EventBus, coreModule: CoreModuleType) {
    super(eventBus);
    this.coreModule = coreModule;
  }
  
  public initialize(): void {
    this._queryElements();
    this._bindEventListeners();
    this._subscribeToEvents();
    this._render();
  }
  
  private _queryElements(): void {
    // Query and store DOM elements
  }
  
  private _bindEventListeners(): void {
    // Bind DOM event listeners
  }
  
  private _subscribeToEvents(): void {
    // Subscribe to EventBus events
  }
  
  private _render(): void {
    // Initial render
  }
  
  private _handleCoreEvent(payload: EventPayload): void {
    // Handle events from core modules
  }
  
  public destroy(): void {
    // Cleanup
  }
}
```

### DOM Ownership Rules

- Each UI component should own and exclusively manipulate its DOM elements
- Use data-testid attributes on key elements for testing and identification
- Use CSS classes for styling, not for selecting elements in JavaScript

### Event-Based Pattern

- Subscribe to core module events at initialization time
- Update UI elements reactively in response to events
- Maintain a clear flow: User Input → Core Module Method Call → Event Emission → UI Update

Example pattern:
```typescript
// Bad - Direct manipulation
valueInput.addEventListener('change', () => {
  displayElement.textContent = valueInput.value;
});

// Good - Event-based architecture
valueInput.addEventListener('change', () => {
  coreModule.setValue(valueInput.value); // Core module will emit events
});

eventBus.on(AppEvents.VALUE_CHANGED, (payload) => {
  displayElement.textContent = payload.value;
});
```

---

## Visual System

### Typography

- Use system font stack for optimal performance and native feel:
  ```css
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  ```

- Font size hierarchy:
  - Large display values: 1.875rem (30px)
  - Section headings: 1.25rem (20px)
  - Regular text: 1rem (16px)
  - Supporting text: 0.875rem (14px)
  - Fine print: 0.75rem (12px)

### Layout

- Use CSS Grid for overall page layout
- Use Flexbox for component-level layouts
- Maintain consistent spacing using a 4px base unit (4px, 8px, 16px, 24px, etc.)

### Interactive Elements

- **Buttons**
  - Primary actions: solid fill with distinct color
  - Secondary actions: outline or subtle background
  - Minimum tap target size: 44×44px for mobile
  - Include hover/focus states

- **Input Fields**
  - Clear visual indication of focus state
  - Include labels
  - Show validation feedback inline

---

## Light Meter Visualization System

### Color Scheme for Light Conditions

| Light Condition | Hex Color | RGB | Description | Lux Range | EV Range |
|-----------------|-----------|-----|-------------|-----------|----------|
| Night/Very Low Light | #1e3a8a | rgb(30, 58, 138) | Deep blue | 0.001-0.1 | -6 to -3 |
| Low Indoor/Outdoor | #1d4ed8 | rgb(29, 78, 216) | Medium blue | 1-50 | -2 to 4 |
| Moderate Light | #60a5fa | rgb(96, 165, 250) | Light blue | 100-500 | 5 to 9 |
| Overcast/Indoor | #fbbf24 | rgb(251, 191, 36) | Amber | 750-5000 | 10 to 13 |
| Indirect Daylight | #f59e0b | rgb(245, 158, 11) | Orange | 10000-25000 | 14 to 16 |
| Direct Sunlight | #d97706 | rgb(217, 119, 6) | Dark orange | 40000-130000 | 17+ |

### Gradient Implementation

The gradient bar should be implemented consistently across all light meter UI components following these specifications:

```css
.gradient-bar {
  height: 48px;
  border-radius: 8px 8px 0 0;
  background: linear-gradient(
    to right,
    #1e3a8a, /* Night/Very Low Light */
    #1d4ed8, /* Low Indoor/Outdoor */
    #60a5fa, /* Moderate Light */
    #fbbf24, /* Overcast/Indoor */
    #f59e0b, /* Indirect Daylight */
    #d97706  /* Direct Sunlight */
  );
}
```

### Scale Visualization Rules

1. **Logarithmic Scale for Lux**
   - The gradient must use a logarithmic scale when displaying lux values
   - Use the `logScale` function from `GraphUtils` to calculate positions
   - Example implementation:
   ```typescript
   const position = GraphUtils.logScale(
     luxValue,
     LightMeter.MIN_LUX_VALUE, // 0.001
     LightMeter.MAX_LUX_VALUE, // 130000
     0,  // left edge position
     100 // right edge position (percentage)
   );
   ```

2. **Linear Scale for EV**
   - The gradient must use a linear scale when displaying EV values
   - Use the `linearScale` function from `GraphUtils` to calculate positions
   - Example implementation:
   ```typescript
   const position = GraphUtils.linearScale(
     evValue,
     LightMeter.MIN_EV_VALUE, // -7
     LightMeter.MAX_EV_VALUE, // 16
     0,  // left edge position
     100 // right edge position (percentage)
   );
   ```

### Marker Implementation

1. **Current Value Marker**
   - Thin white vertical line (3-4px wide)
   - Full height of the gradient bar
   - Position dynamically calculated based on current lux/EV value
   - Sample implementation:
   ```html
   <div class="gradient-marker" style="left: ${position}%;"></div>
   ```

2. **Category Indicators**
   - Subtle indicators showing the range of each light category
   - Shown as slight variations in opacity or as thin dividing lines
   - Active category should have increased opacity or distinct border

### Text and Contrast Guidelines

1. **Text Color Adaptation**
   - For dark background colors (blues): Use white text (#FFFFFF)
   - For light background colors (amber, orange): Use dark text (#1F2937)
   - Implementation rule:
   ```typescript
   // In light meter UI components:
   const requiresDarkText = ['overcast-indoor', 'indirect-daylight'];
   const textColor = requiresDarkText.includes(category.cssClass) 
     ? '#1F2937' : '#FFFFFF';
   ```

2. **Value Display Background**
   - Value displays should use the corresponding category color as background
   - Text and icons must maintain minimum 4.5:1 contrast ratio against this background

### Light Meter Reusable Components

To ensure consistency across the application:

1. **Define Constants in Core Module**
   ```typescript
   // In light-meter.ts
   export class LightMeter {
     // existing constants
     public static readonly LIGHT_CATEGORIES = [
       {
         name: 'Night/Very Low Light',
         cssClass: 'night-verylowlight',
         color: '#1e3a8a',
         luxRange: [0.001, 0.1],
         evRange: [-6, -3]
       },
       // other categories...
     ];
     
     public static getCategoryForValue(value: number, isEv: boolean): LightCategory {
       // Implementation to determine category based on value
     }
   }
   ```

2. **Create Reusable UI Helper**
   ```typescript
   // In light-meter-gradient-helper.ts
   export class LightMeterGradientHelper {
     public static getPositionForValue(value: number, isEv: boolean): number {
       // Calculate position on gradient based on value
       return isEv 
         ? GraphUtils.linearScale(value, LightMeter.MIN_EV_VALUE, LightMeter.MAX_EV_VALUE, 0, 100)
         : GraphUtils.logScale(value, LightMeter.MIN_LUX_VALUE, LightMeter.MAX_LUX_VALUE, 0, 100);
     }
     
     public static getTextColorForCategory(category: LightCategory): string {
       // Return appropriate text color based on category
     }
   }
   ```

---

## Light Meter Component Layout and Design

### Component Structure

The Light Meter widget follows a strict vertical layout hierarchy to ensure consistency and usability across all modes (Lux, EV, and Camera):

```
┌─────────────────────────────────┐
│      Mode Selector Tabs         │  ← Tab-based mode switching
├─────────────────────────────────┤
│                                 │
│     Main Value Display Area     │  ← Primary value display / Camera video
│                                 │
├─────────────────────────────────┤
│    Condition Pills Container    │  ← Scrollable light scenario presets
├─────────────────────────────────┤
│      Gradient Bar (48px)        │  ← Interactive light level visualization
├─────────────────────────────────┤
│  Coarse Adjustment Controls     │  ← Large increment/decrement buttons
├─────────────────────────────────┤
│   Fine Adjustment Controls      │  ← Small increment/decrement buttons
└─────────────────────────────────┘
```

### Mode-Specific Behaviors

#### Lux Mode
- Main display shows lux value with logarithmic scale (0.001 - 130,000 lux)
- Secondary text shows light scenario name
- Gradient bar uses logarithmic positioning
- Condition pills allow quick scenario selection

#### EV Mode  
- Main display shows EV value with linear scale (-7 to 21 EV)
- Secondary text shows light scenario name
- Gradient bar uses linear positioning
- Maintains same layout structure as Lux mode

#### Camera Mode
- **Video Integration**: Camera video element fills entire main value area
- **Overlay Controls**: Camera control buttons positioned as overlay at bottom center of video
- **No Duplicate Display**: Main display values (lux/EV) shown in standard location, no camera-specific overlay
- **Button Styling**: Semi-transparent black background (#000000 70% opacity) with white text for visibility

### Visual Specifications

#### Main Value Display Area
- **Dimensions**: Full width, flexible height based on content
- **Background**: Uses gradient color corresponding to current light category
- **Text Color**: Dynamically adjusted based on background brightness
- **Typography**:
  - Primary value: 30px (1.875rem), bold
  - Secondary value: 14px (0.875rem), 80% opacity
  - Condition range: 12px (0.75rem), 60% opacity

#### Mode Selector Tabs
- **Style**: Clean tab interface with clear active state
- **Active Tab**: Distinct background color (#3B82F6) with white text
- **Inactive Tabs**: Subtle background with primary text color
- **Transitions**: Smooth color transitions on hover/active

#### Condition Pills
- **Layout**: Horizontal scrollable container
- **Pill Style**: 
  - Rounded corners (12px radius)
  - Padding: 4px 10px
  - Active state: Accent color background with white text
  - Inactive: Control background with border
- **Behavior**: Smooth scroll, touch-friendly on mobile

#### Gradient Bar
- **Height**: 48px (as per design guidelines)
- **Border Radius**: 0 (no rounded corners)
- **Colors**: Linear gradient following light condition color scheme
- **Marker**: 3px white line with subtle shadow
- **Interaction**: Click/tap to set value directly

#### Adjustment Controls
- **Button Size**: 48x48px circular buttons
- **Coarse Controls**: Standard font size (20px)
- **Fine Controls**: Smaller font size (16px)
- **Hover State**: Background color change with border highlight
- **Active State**: Scale transform (0.95) for tactile feedback

### Camera Mode Specific Layout

```css
/* Camera controls structure within main-value-area */
.camera-controls {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.camera-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.camera-overlay-buttons {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  /* Semi-transparent background for visibility */
  background-color: rgba(0, 0, 0, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.3);
}
```

### Responsive Considerations

#### Mobile (< 768px)
- Maintain all elements in vertical stack
- Ensure 44px minimum touch targets
- Optimize camera video height for portrait orientation
- Condition pills remain horizontally scrollable

#### Desktop
- Wider gradient bar utilizes available space
- Hover states on all interactive elements
- Keyboard navigation support for accessibility

### Implementation Notes

1. **DOM Structure**: The light meter UI creates its complete DOM structure programmatically, ensuring consistent element hierarchy
2. **Event Handling**: All user interactions trigger events through the central EventBus for proper state management
3. **Camera Integration**: Camera mode reuses the main value display area, avoiding duplicate UI elements
4. **Style Consistency**: All styling follows the established CSS variable system for maintainability

---

## Interaction Patterns

### Standard Patterns

- **Mode Switching**
  - Use tab-based interface for different modes (Lux, EV, Camera)
  - Selected tab should have distinct visual indication
  - Apply smooth transitions between mode changes

- **Value Adjustment**
  - Provide both coarse and fine adjustment controls
  - Support direct input via text field when precision is needed
  - Include increment/decrement buttons for step-by-step adjustments
  - Use slider or interactive gradient for continuous adjustment

- **Presets and Templates**
  - Use pill-style buttons for common light scenarios
  - Active preset should have clear selected state
  - Group presets by category

### Mobile-Specific Considerations

- Ensure touch targets are minimum 44×44px
- Support swipe gestures for navigation between modes
- Optimize layouts for portrait orientation

### Desktop-Specific Considerations

- Support keyboard shortcuts for common actions
- Take advantage of larger screen space for side-by-side views
- Provide hover states for interactive elements

---

## Accessibility Guidelines

### Color and Contrast

- Maintain minimum contrast ratios:
  - 4.5:1 for normal text
  - 3:1 for large text (18pt or 14pt bold)
  - 3:1 for UI controls and graphical objects

### Alternative Indicators

- Don't rely solely on color to convey information
- Use patterns or icons as additional indicators
- Provide text labels or tooltips for visual elements

### Keyboard Navigation

- Ensure all interactive elements are keyboard accessible
- Provide visible focus indicators
- Maintain logical tab order

### Screen Reader Support

- Include appropriate ARIA attributes
- For value displays, use aria-valuemin, aria-valuemax, and aria-valuenow
- For light meter gradient, provide text alternatives describing the current light condition

### Pills and Selection
- **Pill containers**: Use `value-pill-container` class for all horizontally scrollable pill groups
- **Individual pills**: Use `button` elements with `value-pill` class for consistency
- **Active state**: Red background (#ef4444) with white text, no borders or outlines
- **Focus state**: Remove default browser focus outlines, maintain only visual highlighting
- **Scrolling**: Horizontal scroll with no wrapping, smooth scroll behavior
- **Touch targets**: Minimum 44px height for mobile accessibility

### Gradient Bar
- **Visual consistency**: Marker position must remain constant when switching between modes
- **Position calculation**: Always based on lux value regardless of active mode
- **Logarithmic scale**: Used for lux values (0.001 - 130,000)
- **Linear scale**: Used for EV values (-7 to 21) display only
- **Interactive**: Direct manipulation for value adjustment

---

## Camera Mode Specific Guidelines

### Layout
- Video fills entire main value area
- Overlay controls positioned at bottom
- Values displayed with "/" separator
- **Scenario pills remain visible and functional**

### Behavior
- Start/Stop button toggles camera
- Real-time light readings
- **Scenario selection available during camera use**
- **Gradient marker maintains position consistency**
