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
})();
