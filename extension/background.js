// Open side panel when extension icon clicked
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error(err));

chrome.runtime.onInstalled.addListener(() => {
  console.log('Career Tracker installed');
});
