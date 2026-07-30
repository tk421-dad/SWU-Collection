const quickAddForm = document.getElementById(
  "quick-add-form"
);

const cardSearchInput = document.getElementById(
  "card-search"
);

const quickAddSet = document.getElementById(
  "card-set"
);

const dialogCardVariant = document.getElementById(
  "dialog-card-variant"
);

const dialogCardQuantity = document.getElementById(
  "dialog-card-quantity"
);

const quickAddMessage = document.getElementById(
  "quick-add-message"
);

const cardSearchResults = document.getElementById(
  "card-search-results"
);

const globalSetSelector = document.getElementById(
  "collection-set"
);

const addCardDialog = document.getElementById(
  "add-card-dialog"
);

const dialogCardDetails = document.getElementById(
  "dialog-card-details"
);

const confirmAddCard = document.getElementById(
  "confirm-add-card"
);

const cancelAddCard = document.getElementById(
  "cancel-add-card"
);

let selectedCard = null;
const quickAddQueue =
  document.getElementById("quick-add-queue");

const quickAddQueueList =
  document.getElementById("quick-add-queue-list");

const clearQueueButton =
  document.getElementById("clear-queue-button");

const addAllCardsButton =
  document.getElementById("add-all-cards-button");

let queuedCards = [];


/*
 * Copy the global set list into Quick Add.
 */
function populateQuickAddSets() {
  quickAddSet.innerHTML =
    globalSetSelector.innerHTML;
}


/*
 * Keep Quick Add matched to the
 * global Current Set selector.
 */
function syncQuickAddSet() {
  quickAddSet.value =
    globalSetSelector.value;

  clearQuickAddResults();
}

/*
 * Clear old search results.
 */
function clearQuickAddResults() {
  selectedCard = null;
  cardSearchResults.innerHTML = "";
  quickAddMessage.textContent = "";
  quickAddMessage.className = "";
}

/*
 * Convert database variant names
 * into readable text.
 */
function formatVariantName(variant) {
  return variant
    .replaceAll("_", " ")
    .replace(/\b\w/g, function(letter) {
      return letter.toUpperCase();
    });
}


/*
 * Safely display database text in HTML.
 */
function escapeQuickAddHtml(value) {
  const temporaryElement =
    document.createElement("div");

  temporaryElement.textContent =
    value === null ||
    value === undefined
      ? ""
      : String(value);

  return temporaryElement.innerHTML;
}


/*
 * Initial Quick Add setup.
 */
populateQuickAddSets();
syncQuickAddSet();

globalSetSelector.addEventListener(
  "change",
  syncQuickAddSet
);