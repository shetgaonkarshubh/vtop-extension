// Runs directly in the webpage context to override native browser dialogs
(function () {
    'use strict';

    try {
        window.confirm = () => true;
        window.alert = () => true;
        console.log('[VTOP Extension] Dialog overrides initialized.');
    } catch (e) {
        console.warn('[VTOP Extension] Could not override dialogs:', e);
    }

    // Capture Alt+L (login only), Alt+V (full automation), and Alt+R (re-scan) hotkeys
    window.addEventListener('keydown', (e) => {
        if (e.altKey && (e.key === 'l' || e.key === 'L' || e.code === 'KeyL')) {
            e.preventDefault();
            window.dispatchEvent(new CustomEvent('vtop-extension-alt-l'));
        }
        if (e.altKey && (e.key === 'v' || e.key === 'V' || e.code === 'KeyV')) {
            e.preventDefault();
            window.dispatchEvent(new CustomEvent('vtop-extension-alt-v'));
        }
        if (e.altKey && (e.key === 'r' || e.key === 'R' || e.code === 'KeyR')) {
            e.preventDefault();
            window.dispatchEvent(new CustomEvent('vtop-extension-alt-r'));
        }
    });
})();
