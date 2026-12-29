const panelKey = (windowId: number) => 'yours.panel.' + windowId;

// Chrome has a per-tab popup override but no per-window one. Keep the
// manifest popup as the default, including in browsers without sidePanel.
const routeTab = (tabId: number, panel: boolean) => chrome.action.setPopup({ tabId, popup: panel ? '' : 'index.html' });

export async function setPanelPreference(windowId: number, panel: boolean) {
  const key = panelKey(windowId);
  if (panel) await chrome.storage.session.set({ [key]: true });
  else await chrome.storage.session.remove(key);
  const tabs = await chrome.tabs.query({ windowId });
  // Tabs can disappear while Chrome applies the overrides.
  await Promise.allSettled(tabs.flatMap(({ id }) => (id === undefined ? [] : [routeTab(id, panel)])));
}

export function registerWalletViews() {
  if (!chrome.sidePanel?.open) return;
  const inherit = async (id: number, windowId: number, moved = false) => {
    const key = panelKey(windowId);
    const prefs = await chrome.storage.session.get(key);
    if (moved || prefs[key]) await routeTab(id, !!prefs[key]).catch(() => {});
  };
  chrome.tabs.onCreated.addListener(({ id, windowId }) => {
    if (id !== undefined) void inherit(id, windowId);
  });
  // Navigation resets tab-specific action overrides, including the first
  // navigation after onCreated. Reapply on commit and after the page loads.
  chrome.tabs.onUpdated.addListener((id, change, tab) => {
    if (change.status) void inherit(id, tab.windowId);
  });
  chrome.tabs.onAttached.addListener((id, { newWindowId }) => void inherit(id, newWindowId, true));
  chrome.windows.onRemoved.addListener((id) => void chrome.storage.session.remove(panelKey(id)));
  // Only tabs with the popup disabled dispatch this event. Open immediately
  // so Chrome still has the user's toolbar gesture when the worker wakes.
  chrome.action.onClicked.addListener(({ windowId }) => {
    void chrome.sidePanel.open({ windowId }).catch(async () => {
      await setPanelPreference(windowId, false);
      await chrome.action.openPopup?.({ windowId }).catch(() => {});
    });
  });
}
