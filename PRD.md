**Pinhole Exposure Calculator - MVP**
**Product Requirements Document**

**Version:** MVP 1.0
**Date:** May 15, 2025
**Platform:** Mobile Web (Progressive Web App - PWA)
**Primary Target User:** Developer (for personal pinhole photography needs)
**Technology Stack:** Vanilla JavaScript, HTML, CSS

**1. Introduction**

* **1.1. Purpose**
    The primary purpose of this MVP is to create a functional and personally useful exposure calculator for pinhole photography. It will provide accurate exposure time calculations based on user-inputted camera specifications, film sensitivity, and light readings obtained via manual Lux input, manual EV input, or an experimental built-in light meter.

* **1.2. Product Overview**
    The Pinhole Exposure Calculator MVP is a client-side web application designed as a quick and straightforward tool for pinhole photographers. It focuses on core exposure calculation, including reciprocity failure compensation, and offers flexibility in how light intensity is measured and input. It is intended for personal use initially, with a simple interface and direct functionality.

* **1.3. Target Audience**
    * Primarily, the developer of this application for their personal pinhole photography projects.
    * (Potentially) Other pinhole photography enthusiasts if the app is generalized and shared in the future.

* **1.4. Goals for MVP**
    * Accurately calculate pinhole camera exposure times, including reciprocity failure.
    * Provide three distinct methods for light input: Manual Lux, Manual EV (at ISO 100), and an experimental built-in camera light meter.
    * Offer a simple, intuitive user interface suitable for quick field use on a mobile browser.
    * Function offline for core calculations once loaded (via PWA features).
    * Serve as a foundational version that can be iterated upon for future enhancements.

**2. Core Features & Requirements (MVP)**

* **2.1. Camera Setup**
    * **Must Have:** User input field for **Focal Length** (e.g., for a camera with 50mm focal length).
    * **Must Have:** User input field for **Pinhole Diameter** (e.g., 0.3mm).
    * **Must Have:** The application must automatically calculate and display the camera's **f-stop** based on the formula: $f\text{-stop} = \text{Focal Length} / \text{Pinhole Diameter}$.

* **2.2. Film & Reciprocity Setup**
    * **Must Have:** User input field for **Film ISO/ASA**.
    * **Must Have:** User selection from a predefined list of basic **Reciprocity Failure Profiles**. For MVP, these profiles will be simple and may include:
        * "No Reciprocity Correction"
        * "Generic B&W Modern Film" (e.g., applies a basic multiplier or lookup for common modern B&W film characteristics)
        * "Generic Photographic Paper" (e.g., applies a basic multiplier or lookup for common paper characteristics)
        *(Each profile will have a simplified, hardcoded correction model, e.g., a few time-based multipliers).*

* **2.3. Metering Input Options (User Selectable)**
    The user must be able to select one of the following modes for light input:
    * **2.3.1. Manual Lux Input**
        * **Must Have:** User input field for Lux value (obtained from an external Lux meter).
        * **Must Have:** Application must convert the input Lux value to $EV_{100}$ (Exposure Value at ISO 100) using an approximate formula like: $EV_{100} = \log_2(\text{Lux} / C)$, where C is a calibration constant (e.g., $C \approx 2.5$ for flat incident sensors).
    * **2.3.2. Manual EV Input (at ISO 100)**
        * **Must Have:** User input field for $EV_{100}$ (obtained from an external photographic light meter or calculated manually).
    * **2.3.3. Built-in Light Meter (Experimental)**
        * **Must Have:** A button to activate the device's camera via `navigator.mediaDevices.getUserMedia`.
        * **Must Have:** The application must attempt to analyze the camera preview frame to estimate a general luminance level.
        * **Must Have:** The application must convert this estimated luminance into an approximate $EV_{100}$.
        * **Must Have:** A clear, persistent disclaimer must be visible when this mode is active, stating its experimental nature and potential inaccuracy (e.g., "Experimental Meter: Accuracy varies. Verify critical exposures.").

* **2.4. Exposure Calculation & Display**
    * **Must Have:** The application must determine the $EV_{100}$ based on the user's selected metering input method and value.
    * **Must Have:** The application must calculate the effective EV for the chosen film ISO: $EV_{film} = EV_{100} + \log_2(\text{Film ISO} / 100)$.
    * **Must Have:** The application must calculate and display the **Metered Shutter Speed** using the formula: $t = (\text{f-stop})^2 / 2^{EV_{film}}$. Shutter speeds should be displayed in a human-readable format (e.g., 1/125s, 0.5s, 2s, 1m30s, 2h15m).
    * **Must Have:** The application must apply the selected reciprocity failure correction (from section 2.2) to the Metered Shutter Speed.
    * **Must Have:** The application must display the **Final Adjusted Shutter Speed** (after reciprocity correction) in a human-readable format.

* **2.5. Timer Functionality**
    * **Must Have:** A countdown timer that can be set to the Final Adjusted Shutter Speed.
    * **Must Have:** Support for long exposure durations (seconds, minutes, up to several hours if feasible with PWA limitations).
    * **Must Have:** Option to request a screen wake lock (`navigator.wakeLock`) when the timer is active to improve reliability for long exposures, with a clear indication to the user that this is active and may consume more battery.
    * **Must Have:** The timer should attempt to correct for background throttling by comparing `Date.now()` on start and when the app regains focus or intervals fire.
    * **Should Have:** An audible notification when the timer completes (if the tab is active/permission granted).

**3. User Interface (UI) & User Experience (UX) Requirements (MVP)**

* **3.1. Simplicity and Clarity**
    * **Must Have:** Clean, simple, and intuitive single-page interface, optimized for mobile browser use.
    * **Must Have:** Large, easily tappable controls for inputs and timer actions.
    * **Must Have:** Clear visual indication of the selected light input mode.
    * **Must Have:** Prominent display of calculated f-stop, metered shutter speed, and final adjusted shutter speed.
* **3.2. Input Mode Selection**
    * **Must Have:** A clear mechanism (e.g., radio buttons or a dropdown menu) for selecting between Manual Lux, Manual EV, and Built-in Light Meter input modes.
    * **Must Have:** Conditional display of input fields relevant to the selected mode.
* **3.3. Disclaimers**
    * **Must Have:** Clearly visible disclaimer for the experimental built-in light meter.
    * **Should Have:** Brief explanatory tooltips or info icons for less obvious inputs (e.g., reciprocity profiles, Lux constant if made adjustable).

**4. Technical Requirements (MVP)**

* **4.1. Platform:** Mobile Web, designed as a Progressive Web App (PWA).
* **4.2. Technology Stack:** Vanilla JavaScript (ES6+), HTML5, CSS3. No external frameworks for core functionality.
* **4.3. Device Requirements:**
    * **Must Have:** A modern mobile web browser with good support for JavaScript ES6+, HTML5, CSS3.
    * **Must Have:** For the built-in light meter: browser support for `navigator.mediaDevices.getUserMedia`.
    * **Must Have:** For improved timer reliability: browser support for `navigator.wakeLock`.
* **4.4. PWA Features (MVP Level)**
    * **Must Have:** A Web App Manifest (`manifest.json`) to allow "Add to Home Screen," define icons, theme color, and basic display properties.
    * **Must Have:** A Service Worker (`sw.js`) for basic offline caching of the application shell (HTML, CSS, JavaScript files, and potentially reciprocity data) to enable core functionality when offline.

**5. Non-Functional Requirements (MVP)**

* **5.1. Usability:**
    * **Must Have:** The application must be easy to understand and use for its primary user without extensive instructions.
* **5.2. Reliability:**
    * **Must Have:** All mathematical calculations (f-stop, EV conversions, shutter speed, reciprocity adjustments) must be accurate.
    * **Must Have:** Timer functionality should be as reliable as possible within PWA constraints, with clear user guidance on how to achieve best results for long exposures (e.g., keeping tab active, using wake lock).
* **5.3. Performance:**
    * **Must Have:** The UI must be responsive.
    * **Must Have:** Calculations should be near-instantaneous.
    * **Must Have:** If a built-in light meter is used, the frame analysis should be kept simple to avoid excessive battery drain or performance lag on mobile devices.

**6. Success Metrics for MVP (Personal Use Focus)**

* The application consistently and accurately calculates exposure times for the developer's pinhole camera (e.g., the one with f-stop ~168 from specs provided: 50mm focal length, 0.3mm pinhole).
* The developer finds the application intuitive and efficient for their personal pinhole photography workflow.
* All three light input modes (Manual Lux, Manual EV, Built-in Meter) are functional and produce plausible results, with the experimental nature of the built-in meter understood.
* The timer is sufficiently reliable for the developer's typical exposure durations, given PWA limitations and use of wake lock.
* The application loads and functions correctly when offline (after initial load and caching).

**7. Future Considerations (Beyond MVP)**

This MVP serves as a foundation. Future enhancements, drawing from the original comprehensive PRD (document v1.1), could include:
* Saving and managing custom camera and film profiles.
* More advanced and customizable reciprocity failure curves.
* Exposure logging.
* A more refined built-in light meter.
* Expanded educational content.

---
