// VTOP Facility Assistant Content Script
(function () {
    'use strict';

    console.log('[VTOP Extension] Content script loaded on:', window.location.href);
    console.log('[VTOP Extension] Assistant is IDLE. Press Alt + V to activate.');

    const FACILITY_PRESETS = [
        "Swimming Men",
        "Karate Men",
        "A/C Squash Men",
        "Badminton Indoor Men",
        "Synthetic Tennis Men",
        "A/C Snooker Men",
        "Indoor A/C Gymnasium Men",
        "Fitty A/C Gymnasium Men",
        "Fitty STAG A/C Gymnasium Men",
        "Trendset A/C Gymnasium - Men"
    ];

    let currentTargetFacility = "Swimming Men";
    let isContentHandlerActive = false;
    let pollInterval = null;
    let captchaWatcherInterval = null;
    let observer = null;

    // Direct Firefox dialog overrides using wrappedJSObject + page-context script injection
    try {
        if (typeof window.wrappedJSObject !== 'undefined') {
            window.wrappedJSObject.confirm = () => true;
            window.wrappedJSObject.alert = () => true;
        }
        window.confirm = () => true;
        window.alert = () => true;
    } catch (e) {
        console.warn('[VTOP Extension] Dialog override warning:', e);
    }

    function injectPageScript() {
        try {
            if (document.getElementById('vtop-extension-injected')) return;
            const runtime = (typeof browser !== 'undefined' && browser.runtime) ? browser.runtime
                : (typeof chrome !== 'undefined' && chrome.runtime) ? chrome.runtime : null;
            if (!runtime || typeof runtime.getURL !== 'function') return;

            const script = document.createElement('script');
            script.id = 'vtop-extension-injected';
            script.src = runtime.getURL('injected.js');
            script.onload = () => script.remove();
            (document.head || document.documentElement).appendChild(script);
        } catch (e) {
            console.warn('[VTOP Extension] Failed to inject page script:', e);
        }
    }
    injectPageScript();

    // Storage helper supporting both Firefox Promises and Chrome callbacks
    function loadSettings(callback) {
        try {
            if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
                browser.storage.local.get(['vtopUsername', 'vtopPassword', 'targetFacility'])
                    .then(res => callback(res || {}))
                    .catch(() => callback({}));
                return;
            }
        } catch (e) {}

        try {
            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                chrome.storage.local.get(['vtopUsername', 'vtopPassword', 'targetFacility'], (res) => {
                    callback(res || {});
                });
                return;
            }
        } catch (e) {}

        callback({});
    }

    function saveSetting(key, val) {
        try {
            const obj = {};
            obj[key] = val;
            if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
                browser.storage.local.set(obj);
            } else if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                chrome.storage.local.set(obj);
            }
        } catch (e) {
            console.warn('[VTOP Extension] Save error:', e);
        }
    }

    // Toast notification helper
    function showToast(message, color = '#38bdf8') {
        let toast = document.getElementById('vtop-extension-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'vtop-extension-toast';
            toast.style.position = 'fixed';
            toast.style.top = '24px';
            toast.style.right = '24px';
            toast.style.padding = '12px 20px';
            toast.style.backgroundColor = '#0f172a';
            toast.style.fontFamily = 'system-ui, -apple-system, sans-serif';
            toast.style.fontSize = '13px';
            toast.style.fontWeight = '600';
            toast.style.borderRadius = '8px';
            toast.style.boxShadow = '0 6px 20px rgba(0,0,0,0.5)';
            toast.style.border = '1px solid #38bdf8';
            toast.style.zIndex = '99999999';
            toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            document.body.appendChild(toast);
        }
        toast.innerText = message;
        toast.style.color = color;
        toast.style.borderColor = color;
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
        setTimeout(() => {
            if (toast) {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(-10px)';
            }
        }, 3000);
    }

    // =========================================================================
    // MAIN ON-DEMAND ACTIVATION (Alt + V for Full, Alt + L for Login-Only)
    // =========================================================================
    function activateAssistant(fullAutomation = true) {
        console.log(`[VTOP Extension] Assistant activated! Full automation: ${fullAutomation}`);

        sessionStorage.setItem('vtop_assistant_mode', fullAutomation ? 'full' : 'login_only');
        if (!fullAutomation) {
            sessionStorage.setItem('vtop_login_only', 'true');
        } else {
            sessionStorage.removeItem('vtop_login_only');
        }

        loadSettings((settings) => {
            if (settings.targetFacility) {
                currentTargetFacility = settings.targetFacility;
            }

            const path = window.location.pathname;

            if (path.includes('/login') || path.includes('/open/page')) {
                const modeMsg = fullAutomation ? 'Pre-filling login credentials...' : 'Login-Only Mode (Registration will NOT open)';
                showToast(`⚡ VTOP Assistant: ${modeMsg}`);
                handleLogin(settings.vtopUsername, settings.vtopPassword);
            } else if (path.includes('/content')) {
                if (!fullAutomation || sessionStorage.getItem('vtop_login_only') === 'true') {
                    sessionStorage.removeItem('vtop_assistant_mode');
                    showToast('⚡ Logged in (Login-Only). Registration auto-open skipped.', '#4ade80');
                } else {
                    showToast(`⚡ VTOP Assistant: Activated! Target: ${currentTargetFacility}`);
                    handleContent();
                }
            } else {
                showToast('⚡ VTOP Assistant Activated');
            }
        });
    }

    // Auto-resume across VTOP page redirects (/open/page -> /login -> /content)
    (function autoResumeIfActive() {
        const mode = sessionStorage.getItem('vtop_assistant_mode');
        if (!mode) return;

        const path = window.location.pathname;
        if (path.includes('/login') || path.includes('/content')) {
            const fullAutomation = mode === 'full';
            console.log(`[VTOP Extension] Resuming active session (mode=${mode}) on ${path}`);
            activateAssistant(fullAutomation);
        }
    })();

    // Listen for Alt + L, Alt + V, Alt + F, and Alt + R hotkeys
    window.addEventListener('keydown', (e) => {
        if (e.altKey && (e.key === 'l' || e.key === 'L' || e.code === 'KeyL')) {
            e.preventDefault();
            activateAssistant(false); // false = login-only mode
        } else if (e.altKey && (e.key === 'v' || e.key === 'V' || e.code === 'KeyV')) {
            e.preventDefault();
            activateAssistant(true);  // true = full automation
        } else if (e.altKey && (e.key === 'f' || e.key === 'F' || e.code === 'KeyF')) {
            e.preventDefault();
            submitAndSearchFacility(); // submit current login inputs & auto-search facility
        } else if (e.altKey && (e.key === 'r' || e.key === 'R' || e.code === 'KeyR')) {
            e.preventDefault();
            if (window.location.pathname.includes('/content')) {
                activateAssistant(true);
            }
        }
    }, true);

    window.addEventListener('vtop-extension-alt-l', () => activateAssistant(false));
    window.addEventListener('vtop-extension-alt-v', () => activateAssistant(true));
    window.addEventListener('vtop-extension-alt-f', () => submitAndSearchFacility());
    window.addEventListener('vtop-extension-alt-r', () => activateAssistant(true));

    function findLoginSubmitButton() {
        return (
            document.querySelector("button[onclick*='callBuiltValidation'], button[onclick*='callGoogleValidation'], #vtopLoginForm button[type='submit']") ||
            Array.from(document.querySelectorAll('#vtopLoginForm button')).find(
                btn => (btn.textContent || '').trim().toLowerCase() === 'submit'
            )
        );
    }

    function submitLoginForm(captchaInp) {
        const submitBtn = findLoginSubmitButton();

        if (submitBtn) {
            if (submitBtn.wrappedJSObject) submitBtn.wrappedJSObject.click();
            else submitBtn.click();
        } else if (captchaInp) {
            const enterOpts = {
                key: 'Enter',
                code: 'Enter',
                keyCode: 13,
                which: 13,
                bubbles: true,
                cancelable: true
            };
            captchaInp.dispatchEvent(new KeyboardEvent('keydown', enterOpts));
            captchaInp.dispatchEvent(new KeyboardEvent('keypress', enterOpts));
            captchaInp.dispatchEvent(new KeyboardEvent('keyup', enterOpts));
        }

        // Monitor redirect to /vtop/content indefinitely (no timeout during peak lag)
        const redirectWatcher = setInterval(() => {
            if (window.location.pathname.includes('/vtop/content')) {
                clearInterval(redirectWatcher);
                console.log('[INFO] Redirected to /vtop/content.');
            }
        }, 100);
    }

    // Submit manually-entered login details and continue to facility search on /vtop/content
    function submitAndSearchFacility() {
        const path = window.location.pathname;
        sessionStorage.setItem('vtop_assistant_mode', 'full');
        sessionStorage.removeItem('vtop_login_only');

        if (captchaWatcherInterval) {
            clearInterval(captchaWatcherInterval);
            captchaWatcherInterval = null;
        }

        if (path.includes('/login')) {
            const captchaInp = document.querySelector("#captchaStr, input[name='captchaStr'], input[name='captchaCheck'], input[name*='captcha' i]");
            showToast('⚡ Submitting login & forwarding to facility search...', '#4ade80');
            submitLoginForm(captchaInp);
        } else {
            activateAssistant(true);
        }
    }

    // =========================================================================
    // 1. LOGIN HANDLER (With Bounding-Box Pointer Placement & 6-Char Auto-Enter)
    // =========================================================================
    function handleLogin(username, password) {
        // If landing on role selection page, submit Student form directly
        const stdForm = document.querySelector('#stdForm');
        if (stdForm) {
            console.log('[VTOP Extension] Submitting Student role form...');
            showToast('⚡ Selecting Student Login...');
            if (typeof window.wrappedJSObject !== 'undefined' && typeof window.wrappedJSObject.submitForm === 'function') {
                window.wrappedJSObject.submitForm('stdForm');
            } else {
                stdForm.submit();
            }
            return;
        }

        // Fill credentials if available
        const userInp = document.querySelector("#username, input[name='username'], input[name='uname'], #uname");
        const passInp = document.querySelector("#password, input[name='password'], input[type='password']");
        const captchaInp = document.querySelector("#captchaStr, input[name='captchaStr'], input[name='captchaCheck'], input[name*='captcha' i]");

        if (userInp && username) {
            userInp.value = username;
            userInp.dispatchEvent(new Event('input', { bubbles: true }));
        }

        if (passInp && password) {
            passInp.value = password;
            passInp.dispatchEvent(new Event('input', { bubbles: true }));
        }

        if (captchaInp) {
            try {
                captchaInp.scrollIntoView({ behavior: 'smooth', block: 'center' });

                // 1. Get bounding box coordinates and dispatch pointer/mouse events to center
                const rect = captchaInp.getBoundingClientRect();
                if (rect && rect.width > 0 && rect.height > 0) {
                    const centerX = rect.left + rect.width / 2;
                    const centerY = rect.top + rect.height / 2;

                    ['mousemove', 'mousedown', 'mouseup', 'click'].forEach(evtType => {
                        captchaInp.dispatchEvent(new MouseEvent(evtType, {
                            view: window,
                            bubbles: true,
                            cancelable: true,
                            clientX: centerX,
                            clientY: centerY
                        }));
                    });
                    console.log('[INFO] Pointer placed inside the CAPTCHA input box.');
                }

                // 2. Focus the element explicitly
                captchaInp.focus();
                console.log('[INFO] Waiting for CAPTCHA input...');
            } catch (e) {
                captchaInp.focus();
            }

            // Clear any existing watcher before starting a new 100ms polling loop
            if (captchaWatcherInterval) {
                clearInterval(captchaWatcherInterval);
            }

            // 3. Polling loop every 100ms to check when 6 characters are typed
            captchaWatcherInterval = setInterval(() => {
                const captchaValue = (captchaInp.value || '').trim();

                if (captchaValue.length === 6) {
                    clearInterval(captchaWatcherInterval);
                    captchaWatcherInterval = null;

                    console.log(`[INFO] CAPTCHA detected (${captchaValue}). Submitting...`);
                    showToast(`⚡ CAPTCHA (${captchaValue}) detected. Submitting...`, '#4ade80');
                    submitLoginForm(captchaInp);
                }
            }, 100);
        } else if (userInp && passInp) {
            // Google reCAPTCHA mode (no character CAPTCHA input): click Submit immediately to trigger the challenge
            const submitBtn = findLoginSubmitButton();
            if (submitBtn) {
                console.log('[INFO] No character CAPTCHA found (Google reCAPTCHA mode). Clicking Submit...');
                showToast('⚡ Google CAPTCHA detected. Opening challenge...');
                if (submitBtn.wrappedJSObject) submitBtn.wrappedJSObject.click();
                else submitBtn.click();
            }
        }
    }

    // =========================================================================
    // 2. CONTENT & FACILITY HANDLER
    // =========================================================================
    function handleContent() {
        createStatusBadge();
        let lastNavAttemptAt = 0;
        const NAV_RETRY_MS = 2500;

        function findClickableByText(targetText) {
            const target = targetText.toLowerCase();
            const candidates = Array.from(document.querySelectorAll('a, button, li > span, li'));
            return candidates.find(el => {
                const txt = (el.innerText || el.textContent || '').trim().toLowerCase();
                if (!txt.includes(target)) return false;
                const hasMatchingChild = Array.from(el.querySelectorAll('a, button')).some(
                    child => (child.innerText || child.textContent || '').trim().toLowerCase().includes(target)
                );
                return !hasMatchingChild;
            });
        }

        function isFacilityPageLoaded() {
            const bodyText = document.body.innerText || '';
            return bodyText.includes('Physical Education') ||
                (bodyText.includes('Facility Registration') && (bodyText.includes('Swimming') || bodyText.includes('Seats')));
        }

        function triggerFacilityNavigation() {
            if (isFacilityPageLoaded()) {
                return true;
            }

            if (Date.now() - lastNavAttemptAt < NAV_RETRY_MS) {
                return false;
            }

            // 1. Direct in-DOM onclick/AJAX execution
            const facEl = findClickableByText('facility registration');

            if (facEl) {
                lastNavAttemptAt = Date.now();
                const onclickAttr = facEl.getAttribute('onclick');
                if (onclickAttr && typeof window.wrappedJSObject !== 'undefined') {
                    try {
                        const cleanCode = onclickAttr.replace(/^javascript:/i, '');
                        window.wrappedJSObject.eval(cleanCode);
                        updateStatus(`Direct AJAX invoked. Waiting for ${currentTargetFacility}...`);
                        return true;
                    } catch (e) {
                        console.warn('[VTOP Extension] Direct eval failed:', e);
                    }
                }

                if (facEl.wrappedJSObject) facEl.wrappedJSObject.click();
                else facEl.click();

                updateStatus(`Clicked Facility Registration. Waiting for ${currentTargetFacility}...`);
                return true;
            }

            // 2. Expand Services dropdown
            const srvEl = findClickableByText('services');

            if (srvEl) {
                lastNavAttemptAt = Date.now();
                if (srvEl.wrappedJSObject) srvEl.wrappedJSObject.click();
                else srvEl.click();

                updateStatus('Opening Services menu...');
                setTimeout(() => {
                    const retryFac = findClickableByText('facility registration');
                    if (retryFac) {
                        if (retryFac.wrappedJSObject) retryFac.wrappedJSObject.click();
                        else retryFac.click();
                    }
                }, 150);
            }

            return false;
        }

        function scanTableAndRegister() {
            const rows = Array.from(document.querySelectorAll('tr')).filter(row => !row.querySelector('table'));
            const targetRow = rows.find(row => {
                const text = row.textContent || '';
                return text.toLowerCase().includes(currentTargetFacility.toLowerCase());
            });

            if (!targetRow) return false;

            const registerBtn = targetRow.querySelector("button, input[type='button'], a, .btn");
            if (registerBtn && (registerBtn.textContent || registerBtn.value || '').toLowerCase().includes('register')) {
                if (!registerBtn.disabled) {
                    updateStatus(`Registering for ${currentTargetFacility}!`, '#00ff00');
                    showToast(`⚡ Registering for ${currentTargetFacility}!`, '#4ade80');
                    if (registerBtn.wrappedJSObject) registerBtn.wrappedJSObject.click();
                    else registerBtn.click();
                    return true;
                } else {
                    updateStatus(`Found ${currentTargetFacility}, seats closed / button disabled...`, '#ffaa00');
                }
            }
            return false;
        }

        function tick() {
            if (!isFacilityPageLoaded()) {
                triggerFacilityNavigation();
            }
            if (scanTableAndRegister()) {
                if (pollInterval) {
                    clearInterval(pollInterval);
                    pollInterval = null;
                }
                if (observer) {
                    observer.disconnect();
                }
                return true;
            }
            return false;
        }

        // Clear existing polling/observer if any
        if (pollInterval) clearInterval(pollInterval);
        if (observer) observer.disconnect();

        // Run immediately with zero artificial delay
        if (tick()) return;

        // Fallback poll every 500ms (never times out)
        pollInterval = setInterval(tick, 500);

        // Instant reaction to DOM updates (navbar/menu or facility table appearing)
        observer = new MutationObserver(() => {
            tick();
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }

    // =========================================================================
    // 3. FLOATING BADGE & CONTROLS
    // =========================================================================
    function createStatusBadge() {
        if (document.getElementById('vtop-extension-badge')) return;

        const badge = document.createElement('div');
        badge.id = 'vtop-extension-badge';
        badge.style.position = 'fixed';
        badge.style.bottom = '20px';
        badge.style.right = '20px';
        badge.style.padding = '12px 18px';
        badge.style.backgroundColor = '#1a1a2e';
        badge.style.color = '#00ffcc';
        badge.style.fontFamily = 'system-ui, -apple-system, sans-serif';
        badge.style.fontSize = '13px';
        badge.style.borderRadius = '10px';
        badge.style.boxShadow = '0 6px 20px rgba(0,0,0,0.6)';
        badge.style.zIndex = '9999999';
        badge.style.border = '1px solid #00ffcc';
        badge.style.display = 'flex';
        badge.style.flexDirection = 'column';
        badge.style.gap = '8px';

        const header = document.createElement('div');
        header.style.display = 'flex';
        header.style.justifyContent = 'space-between';
        header.style.alignItems = 'center';
        header.innerHTML = `<strong>⚡ VTOP Assistant</strong> <span style="font-size:11px;color:#aaa;">(Alt+V / Alt+R)</span>`;
        badge.appendChild(header);

        const selectorRow = document.createElement('div');
        selectorRow.style.display = 'flex';
        selectorRow.style.alignItems = 'center';
        selectorRow.style.gap = '6px';

        const label = document.createElement('span');
        label.innerText = 'Target:';
        label.style.color = '#fff';
        label.style.fontSize = '12px';
        selectorRow.appendChild(label);

        const select = document.createElement('select');
        select.style.backgroundColor = '#0f3460';
        select.style.color = '#fff';
        select.style.border = '1px solid #e94560';
        select.style.borderRadius = '5px';
        select.style.padding = '4px 8px';
        select.style.fontSize = '12px';
        select.style.cursor = 'pointer';

        FACILITY_PRESETS.forEach(f => {
            const opt = document.createElement('option');
            opt.value = f;
            opt.innerText = f;
            if (f.toLowerCase() === currentTargetFacility.toLowerCase()) opt.selected = true;
            select.appendChild(opt);
        });

        select.addEventListener('change', (e) => {
            currentTargetFacility = e.target.value;
            saveSetting('targetFacility', currentTargetFacility);
            updateStatus(`Target updated to: ${currentTargetFacility}`);
            handleContent();
        });

        selectorRow.appendChild(select);
        badge.appendChild(selectorRow);

        const statusDiv = document.createElement('div');
        statusDiv.id = 'vtop-extension-status-text';
        statusDiv.style.fontSize = '12px';
        statusDiv.style.color = '#00ffcc';
        statusDiv.innerText = `Active. Monitoring for ${currentTargetFacility}...`;
        badge.appendChild(statusDiv);

        document.body.appendChild(badge);
    }

    function updateStatus(text, color = '#00ffcc') {
        const statusDiv = document.getElementById('vtop-extension-status-text');
        if (statusDiv) {
            statusDiv.innerText = text;
            statusDiv.style.color = color;
        }
    }
})();