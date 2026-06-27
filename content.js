// Runs on every YouTube page. Hides everything that isn't the video searched for.

const SELECTORS = {
  // Home feed
  homeFeed: [
    "ytd-rich-grid-renderer",         // main home grid
    "ytd-browse[page-subtype='home']",
  ],

  // Sidebar recommendations while watching
  sidebar: [
    "#secondary",                      // entire right column
    "#related",
    "ytd-watch-next-secondary-results-renderer",
  ],

  // End-screen cards
  endScreen: [
    ".ytp-endscreen-content",
    ".ytp-ce-element",
    "ytd-endscreen-element-renderer",
  ],

  // Shorts shelf everywhere
  shorts: [
    "ytd-reel-shelf-renderer",
    "ytd-rich-shelf-renderer[is-shorts]",
    "ytd-shorts",
    "#shorts-container",
    "ytd-guide-entry-renderer a[title='Shorts']",
  ],

  // Search suggestions dropdown
  searchSuggestions: [
    "ytd-search-box-suggestions",
    "ytd-searchbox-suggestions",
    "ytd-suggestion-cluster-renderer",
    ".sbdd_b",
    "#yt-live-chat-id-display-name-renderer",
  ],

  // Chips / filter pills on search results that push more content
  chips: [
    "yt-chip-cloud-renderer",
    "#filter-menu",
  ],

  // Trending / Explore shelf in search results
  shelves: [
    "ytd-shelf-renderer",
    "ytd-horizontal-card-list-renderer",
    "ytd-rich-section-renderer",
    "ytd-statement-banner-renderer",
  ],

  // Notification and masthead promos
  promos: [
    "ytd-mealbar-promo-renderer",
    "ytd-popup-container",
    "tp-yt-paper-dialog",
  ],

  // Sidebar guide recommendations
  guideExtras: [
    "ytd-guide-section-renderer:not(:first-of-type)",
  ],

  // Autoplay toggle + next-up card
  autoplay: [
    ".ytp-autonav-endscreen",
    ".ytp-upnext",
    "#autoplay",
  ],
};

// Flatten all selectors into one CSS rule block
function buildCSS(enabled) {
  if (!enabled) return "";

  const homeOnlySelectors = [
    // Nuke the entire home page content area
    "ytd-browse[page-subtype='home'] #contents",
    "ytd-browse[page-subtype='home'] ytd-rich-grid-renderer",
    // Trending page
    "ytd-browse[page-subtype='trending'] #contents ytd-item-section-renderer:not(:first-child)",
  ];

  const globalSelectors = [
    ...SELECTORS.sidebar,
    ...SELECTORS.endScreen,
    ...SELECTORS.shorts,
    ...SELECTORS.searchSuggestions,
    ...SELECTORS.chips,
    ...SELECTORS.shelves,
    ...SELECTORS.promos,
    ...SELECTORS.guideExtras,
    ...SELECTORS.autoplay,
  ];

  const allSelectors = [...homeOnlySelectors, ...globalSelectors];

  return `
    ${allSelectors.join(",\n    ")} {
      display: none !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    /* Home page — show a clean blank state message instead */
    ytd-browse[page-subtype='home']::before {
      content: "Focus Mode is ON — search for a video to get started.";
      display: flex !important;
      align-items: center;
      justify-content: center;
      height: 60vh;
      width: 100%;
      font-size: 1.2rem;
      color: #aaa;
      font-family: 'YouTube Sans', Roboto, sans-serif;
      letter-spacing: 0.02em;
    }

    /* Search results — keep video results, hide shelves/banners/ads */
    ytd-search ytd-video-renderer {
      display: flex !important;
    }

    /* Watch page — expand the player to full width since sidebar is gone */
    ytd-watch-flexy[theater] #primary,
    ytd-watch-flexy #primary {
      max-width: 100% !important;
    }

    /* Hide autoplay switch */
    .ytp-autonav-toggle-button-container {
      display: none !important;
    }
  `;
}

let styleEl = null;

function applyStyles(enabled) {
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "yt-focus-mode-styles";
    // Inject into <head> as early as possible
    (document.head || document.documentElement).appendChild(styleEl);
  }
  styleEl.textContent = buildCSS(enabled);
}

// Read state from storage and apply
function init() {
  chrome.storage.sync.get({ focusEnabled: true }, ({ focusEnabled }) => {
    applyStyles(focusEnabled);
  });
}

// Listen for toggle messages from popup
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "TOGGLE_FOCUS") {
    applyStyles(msg.enabled);
  }
});

// Apply immediately on document_start so there's no flash of content
init();

// Also re-apply after navigation (YouTube is a SPA)
const observer = new MutationObserver(() => {
  if (!styleEl || !document.head.contains(styleEl)) {
    // Style tag got removed — re-inject
    styleEl = null;
    init();
  }
});

observer.observe(document.documentElement, { childList: true, subtree: false });

// Handle YouTube SPA navigations (yt-navigate-finish fires on each page change)
document.addEventListener("yt-navigate-finish", () => {
  init();
});