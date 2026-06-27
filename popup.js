const toggle = document.getElementById("toggle");
const toggleLabel = document.getElementById("toggleLabel");
const toggleDesc = document.getElementById("toggleDesc");
const toggleRow = document.getElementById("toggleRow");
const items = document.querySelectorAll(".item");

function setUI(enabled) {
  toggle.checked = enabled;
  toggleLabel.textContent = enabled ? "Focus Mode" : "Focus Mode";
  toggleDesc.textContent = enabled ? "ON — distractions hidden" : "OFF — YouTube is unfiltered";

  items.forEach((item) => {
    if (enabled) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
}

// Load saved state
chrome.storage.sync.get({ focusEnabled: true }, ({ focusEnabled }) => {
  setUI(focusEnabled);
});

// Toggle handler
function handleToggle(enabled) {
  chrome.storage.sync.set({ focusEnabled: enabled });
  setUI(enabled);

  // send message to active YouTube tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (tab && tab.url && tab.url.includes("youtube.com")) {
      chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_FOCUS", enabled });
    }
  });
}

toggle.addEventListener("change", () => handleToggle(toggle.checked));

// clicking the whole row also toggles
toggleRow.addEventListener("click", () => {
  const next = !toggle.checked;
  toggle.checked = next;
  handleToggle(next);
});