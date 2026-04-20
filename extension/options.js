const inputs = {
  supabaseUrl: document.getElementById('supabaseUrl'),
  supabaseAnonKey: document.getElementById('supabaseAnonKey'),
  dashboardUrl: document.getElementById('dashboardUrl'),
};
const status = document.getElementById('status');

// Load
chrome.storage.sync.get(Object.keys(inputs), (cfg) => {
  Object.entries(cfg).forEach(([k, v]) => {
    if (inputs[k]) inputs[k].value = v || '';
  });
});

// Save
document.getElementById('save-btn').addEventListener('click', () => {
  const data = {};
  Object.entries(inputs).forEach(([k, el]) => {
    data[k] = el.value.trim();
  });

  chrome.storage.sync.set(data, () => {
    status.className = 'status success';
    status.textContent = '✓ Saved!';
    setTimeout(() => (status.textContent = ''), 2000);
  });
});
