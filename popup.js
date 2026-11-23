document.addEventListener('DOMContentLoaded', () => {
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const facilitySelect = document.getElementById('target-facility');
  const customGroup = document.getElementById('custom-facility-group');
  const customInput = document.getElementById('custom-facility');
  const form = document.getElementById('settings-form');
  const statusMsg = document.getElementById('status-msg');

  function loadFromStorage(keys, callback) {
    if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
      browser.storage.local.get(keys).then(res => callback(res || {})).catch(() => callback({}));
      return;
    }
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(keys, res => callback(res || {}));
      return;
    }
    callback({});
  }

  function saveToStorage(payload, callback) {
    if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
      browser.storage.local.set(payload).then(callback).catch(() => callback());
      return;
    }
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set(payload, callback);
      return;
    }
    callback();
  }

  // Toggle custom input field
  facilitySelect.addEventListener('change', () => {
    if (facilitySelect.value === 'custom') {
      customGroup.style.display = 'block';
    } else {
      customGroup.style.display = 'none';
    }
  });

  // Load saved settings
  loadFromStorage(['vtopUsername', 'vtopPassword', 'targetFacility'], (data) => {
    if (data.vtopUsername) usernameInput.value = data.vtopUsername;
    if (data.vtopPassword) passwordInput.value = data.vtopPassword;

    if (data.targetFacility) {
      let matched = false;
      for (const opt of facilitySelect.options) {
        if (opt.value === data.targetFacility) {
          opt.selected = true;
          matched = true;
          break;
        }
      }
      if (!matched) {
        facilitySelect.value = 'custom';
        customGroup.style.display = 'block';
        customInput.value = data.targetFacility;
      }
    }
  });

  // Save settings
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    let chosenFacility = facilitySelect.value;
    if (chosenFacility === 'custom') {
      chosenFacility = customInput.value.trim() || 'Swimming Men';
    }

    const payload = {
      vtopUsername: usernameInput.value.trim(),
      vtopPassword: passwordInput.value.trim(),
      targetFacility: chosenFacility
    };

    saveToStorage(payload, () => {
      statusMsg.textContent = 'Settings saved successfully!';
      statusMsg.style.color = '#4ade80';
      setTimeout(() => {
        statusMsg.textContent = '';
      }, 2500);
    });
  });
});
