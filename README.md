# VTOP Facility Assistant (Firefox Extension)

A standalone Mozilla Firefox WebExtension for automating VTOP Physical Education facility registrations.

---

## Features

- **Popup Settings Dashboard:** Enter your login ID, password, and preset facility directly in the browser extension popup.
- **Seamless `/vtop/open/page` → `/vtop/login` → `/vtop/content` Flow:** Press `Alt + V` (full automation) or `Alt + L` (login-only) once on `/vtop/open/page` or `/vtop/login` and the extension automatically continues across redirects.
- **Built-in & Google reCAPTCHA Support:** Auto-submits on 6-character built-in CAPTCHA entry, or clicks **Submit** automatically to open the Google reCAPTCHA challenge when no character input is present.
- **Fast-Path In-DOM Navigation:** Immediately evaluates internal VTOP navigation handlers to load the Facility Registration fragment without dropdown menu animation latency.
- **Dialog Auto-Accept:** Injects [injected.js](injected.js) into the page context to override native browser `window.confirm` and `window.alert` popups.
- **Interactive On-Page Badge:** Switch target facilities dynamically directly from the bottom-right badge on `/vtop/content`.
- **Manual Hotkey (`Alt + R`):** Force a re-scan and re-registration attempt at any time.

---

## Installation in Mozilla Firefox

1. Open **Mozilla Firefox**.
2. Type `about:debugging#/runtime/this-firefox` into the Firefox address bar and press Enter.
3. Click the **Load Temporary Add-on...** button.
4. Navigate to your cloned `vtop-extension` folder and select `manifest.json`.
5. The **VTOP Facility Assistant** extension is now active in Firefox.

---

## How to Use

1. Click the extension icon in the Firefox toolbar.
2. Enter your Registration Number / Login ID and Password.
3. Select your target facility from the dropdown (e.g. *Swimming Men*, *Karate Men*, *Synthetic Tennis Men*).
4. Click **Save Settings**.
5. Navigate to `https://vtop.vit.ac.in/vtop/open/page` (or `/vtop/login`):
   - Press **Alt + V** for full automation (or **Alt + L** for login-only).
   - Or, if you entered your login details manually on `/vtop/login`, press **Alt + F** to click Submit and automatically continue to facility search on `/vtop/content`.
   - In **Alt + V** mode, it automatically selects **Student**, pre-fills your credentials, and submits on 6-character CAPTCHA (or opens Google reCAPTCHA).
6. Once on `/vtop/content` (in **Alt + V** mode):
   - It automatically triggers **Facility Registration**, displays the on-page floating control badge, and monitors for your chosen facility.
   - Pressing **Alt + V** or **Alt + R** again forces an instant reload and re-scan.
