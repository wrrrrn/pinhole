# Product Requirements Document: Pinhole Photography Assistant MVP v2

## Executive Summary

This document outlines the requirements for the second iteration of the Pinhole Photography Assistant, building upon the successful MVP. The v2 release focuses on enhancing the exposure calculation experience, adding film tracking capabilities, and introducing an exposure logging system.

## Goals & Objectives

### Primary Goals
1. **Improve exposure calculation visualization** by integrating a more intuitive exposure zones graph
2. **Add film management** capabilities starting with 35mm format
3. **Create an exposure log** to track photography sessions with location data
4. **Streamline the user experience** by consolidating related features

### Success Metrics
- Users can quickly understand if their exposure settings will produce optimal results
- Film usage is tracked automatically, reducing waste
- Photographers can review their exposure history with location context
- Reduced clicks/taps to access key information

## Feature Requirements

### 1. Enhanced Exposure Zones Graph

#### Description
Replace the current reciprocity failure graph with an exposure zones visualization that clearly shows the quality implications of different exposure times.

#### Requirements
- **Visual Design**
  - Three colored zones: Underexposed (yellow), Optimal (green), Overexposed (red)
  - Quality curve showing progression from "Unusable" to "Perfect"
  - Logarithmic time scale from 0.1s to 1hr
  - Current exposure marked with indicator and checkmark

- **Information Display**
  - Header showing: "📍 Optimal Exposure: [time] | Usable Range: [min] - [max] (±1 stop)"
  - Real-time updates when exposure parameters change
  - Zone explanation cards below graph

- **Technical Implementation**
  - Calculate optimal exposure based on current light reading and camera settings
  - Determine usable range as ±1 stop from optimal
  - Apply reciprocity failure adjustments to the ranges

### 2. Film Tracking System

#### Description
Track film usage for 35mm format, helping photographers monitor remaining exposures.

#### Requirements
- **Camera Setup Enhancement**
  - Add film format selection (35mm only for v2)
  - Display frame dimensions: 24x36mm
  - Calculate image circle coverage

- **Film Settings**
  - Add "Total Exposures" field (24 or 36 shots)
  - Track current exposure count
  - Display remaining exposures prominently

- **Integration**
  - Decrement counter when exposure is logged
  - Visual warning when film is nearly exhausted (< 5 shots)
  - Reset option when loading new film

### 3. Exposure Log

#### Description
Automatically capture and store exposure data when timer completes, creating a comprehensive photography journal.

#### Requirements
- **Data Capture**
  - GPS coordinates (device GPS or IP-based approximation)
  - Light meter mode (Lux/EV/Camera) and reading
  - Exposure settings (time, f-stop, ISO)
  - Film type and remaining count
  - Timestamp
  - Weather conditions (optional, from API)

- **Storage**
  - Use localStorage initially
  - Plan for IndexedDB migration for larger datasets
  - Auto-save on timer completion
  - Manual save option

- **User Interface**
  - List view of recent exposures
  - Thumbnail map using OpenStreetMap
  - Click thumbnail to view full location
  - Delete individual entries
  - Search/filter capabilities

### 4. UI/UX Improvements

#### Requirements
- **Consolidated Exposure View**
  - Move reciprocity information into exposure calculation section
  - Single view for all exposure-related data
  - Reduce redundant calculations display

- **Navigation Flow**
  ```
  Light Reading → Exposure Calculation → Timer → Auto-log
        ↓                    ↓                      ↓
    Adjustments        Zones Graph          Update Counter
  ```

## Technical Specifications

### Data Models

#### Exposure Log Entry
```typescript
interface ExposureLogEntry {
  id: string;
  timestamp: Date;
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    address?: string; // Reverse geocoded
  };
  lightMeter: {
    mode: 'lux' | 'ev' | 'camera';
    value: number;
    calibration?: number;
  };
  exposure: {
    time: number; // seconds
    fStop: number;
    iso: number;
    reciprocityAdjusted: boolean;
  };
  film: {
    type: string;
    totalExposures: number;
    remainingExposures: number;
  };
  weather?: {
    condition: string;
    temperature?: number;
  };
  notes?: string;
}
```

#### Film Tracking
```typescript
interface FilmRoll {
  format: '35mm'; // Expandable in future
  type: string;
  iso: number;
  totalExposures: 24 | 36;
  usedExposures: number;
  loadedDate: Date;
}
```

### API Integrations
- **Geolocation API**: For GPS coordinates
- **OpenStreetMap**: For map thumbnails and location display
- **IP Geolocation** (fallback): For approximate location when GPS unavailable

## Implementation Phases

### Phase 1: Exposure Zones Graph (Week 1-2)
- Design and implement new graph component
- Integrate with existing exposure calculations
- Add real-time updates
- Create zone explanation UI

### Phase 2: Film Tracking (Week 2-3)
- Extend camera setup UI
- Implement exposure counter
- Add film settings management
- Create remaining shots display

### Phase 3: Basic Exposure Log (Week 3-4)
- Implement data capture on timer complete
- Create localStorage persistence
- Build basic list view
- Add delete functionality

### Phase 4: Location Features (Week 4-5)
- Integrate Geolocation API
- Add OpenStreetMap thumbnails
- Implement location view
- Add reverse geocoding

## Future Considerations (Post-MVP v2)

### Film Format Expansion
- Medium format (120 film)
- Large format (4x5, 8x10)
- Custom formats

### Advanced Logging
- Export to CSV/JSON
- Cloud sync
- Photo attachment
- Social sharing

### Enhanced Visualizations
- Alternative graph types
- Exposure triangle view
- Histogram preview

### Additional Integrations
- Weather API for conditions
- Sun position calculator
- Golden hour notifications

## Success Criteria

1. **Exposure Zones Graph**
   - Users can immediately identify if exposure is optimal
   - Graph updates within 100ms of parameter change
   - Clear visual distinction between zones

2. **Film Tracking**
   - Accurate exposure counting
   - Clear remaining shots display
   - Easy film roll management

3. **Exposure Log**
   - Automatic capture with < 2s delay
   - Reliable location data (±50m accuracy)
   - Searchable history

## Constraints & Assumptions

### Constraints
- 35mm film support only in v2
- localStorage limited to ~10MB
- GPS requires user permission
- OpenStreetMap rate limits

### Assumptions
- Users have modern browsers with Geolocation API
- Internet connection available for maps
- Users want automatic logging (with opt-out)

## Appendix

### Mockups
[Reference to exposure zones graph image provided]

### User Stories
1. As a photographer, I want to see if my exposure will be optimal before taking the shot
2. As a film user, I want to track how many shots remain on my roll
3. As an artist, I want to remember where and when I took each photo
4. As a beginner, I want clear guidance on exposure quality

---

*Document Version: 1.0*  
*Date: June 4, 2025*  
*Author: Pinhole Photography Assistant Team*
