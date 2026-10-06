const collectionSet = document.getElementById(
  "collection-set"
);

const collectionSearch = document.getElementById(
  "collection-search"
);

const collectionTableBody = document.getElementById(
  "collection-table-body"
);

const collectionCardCount = document.getElementById(
  "collection-card-count"
);

const collectionSummaryTotal =
document.getElementById(
  "collection-summary-total"
);

const collectionSummaryOwned =
document.getElementById(
  "collection-summary-owned"
);

const collectionSummaryMissing =
document.getElementById(
  "collection-summary-missing"
);

const collectionSummaryCopies =
document.getElementById(
  "collection-summary-copies"
);

const collectionPercentage = document.getElementById(
  "collection-percentage"
);

const collectionProgressText = document.getElementById(
  "collection-progress-text"
);

const collectionProgressFill = document.getElementById(
  "collection-progress-fill"
);

const quantityModal = document.getElementById(
  "quantity-modal"
);

const quantityModalBackdrop = document.getElementById(
  "quantity-modal-backdrop"
);

const quantityCardName = document.getElementById(
  "quantity-card-name"
);

const quantityCardSubtitle = document.getElementById(
  "quantity-card-subtitle"
);

const quantityCardNumber = document.getElementById(
  "quantity-card-number"
);

const quantityCardRarity = document.getElementById(
  "quantity-card-rarity"
);

const quantityCardAspect = document.getElementById(
  "quantity-card-aspect"
);

const quantityCardTraits = document.getElementById(
  "quantity-card-traits"
);

const quantityNormal = document.getElementById(
  "quantity-normal"
);

const quantityFoil = document.getElementById(
  "quantity-foil"
);

const quantityHyperspace = document.getElementById(
  "quantity-hyperspace"
);

const quantityHyperspaceFoil = document.getElementById(
  "quantity-hyperspace-foil"
);

const quantityPrestige = document.getElementById(
  "quantity-prestige"
);

const quantityEditorMessage = document.getElementById(
  "quantity-editor-message"
);

const closeQuantityEditor = document.getElementById(
  "close-quantity-editor"
);

const cancelCardQuantities = document.getElementById(
  "cancel-card-quantities"
);

const saveCardQuantities = document.getElementById(
  "save-card-quantities"
);

const quantityButtons = document.querySelectorAll(
  ".quantity-button"
);

const collectionSort = document.getElementById(
  "collection-sort"
);

const collectionFilter = document.getElementById(
  "collection-filter"
);

const collectionSettingsKey =
  "collection-settings";

let selectedCardId = null;
let currentCards = [];
let currentCollectionRecords = [];


/*
 * Load a set whenever the user changes
 * the Collection set selector.
 */
collectionSet.addEventListener(
  "change",
  async function() {
    saveCollectionSettings();
    const selectedSetCode = collectionSet.value;

    collectionSearch.value = "";

    if (!selectedSetCode) {
      currentCards = [];
      currentCollectionRecords = [];

      showEmptyCollection();
      updateCollectionProgress();

      return;
    }

    await loadCollectionCards(selectedSetCode);
  }
);


/*
 * Filter the currently displayed cards.
 */
collectionSearch.addEventListener(
  "input",
  function() {
    displayFilteredCards();
  }
);

collectionSort.addEventListener(
  "change",
  function() {
    saveCollectionSettings();
    displayFilteredCards();
  }
);

collectionFilter.addEventListener(
  "change",
  function() {
    saveCollectionSettings();
    displayFilteredCards();
  }
);


/*
 * Load cards and collection records
 * from Supabase.
 */
async function loadCollectionCards(setCode) {
  collectionCardCount.textContent = "Loading...";

  collectionTableBody.innerHTML = `
    <tr class="empty-table-row">
      <td colspan="9">
        Loading cards...
      </td>
    </tr>
  `;

  try {
    const {
      data: { user },
      error: userError
    } = await supabaseClient.auth.getUser();

    if (userError) {
      throw userError;
    }

    if (!user) {
      throw new Error(
        "You must be signed in to view your collection."
      );
    }

    const {
      data: cards,
      error: cardsError
    } = await supabaseClient
      .from("cards")
      .select(`
        id,
        card_number,
        card_name,
        subtitle,
        card_type,
        rarity,
        aspect,
        traits
      `)
      .eq("set_code", setCode)
      .order("card_number", {
        ascending: true
      });

    if (cardsError) {
      throw cardsError;
    }

    const cardIds = (cards || []).map(function(card) {
  return card.id;
});

const {
  data: collectionRecords,
  error: collectionError
} = await supabaseClient
  .from("collection")
  .select(`
    card_id,
    normal,
    foil,
    hyperspace,
    hyperspace_foil,
    prestige
  `)
  .eq("user_id", user.id)
  .in("card_id", cardIds);

    if (collectionError) {
      throw collectionError;
    }

    currentCards = cards || [];
    currentCollectionRecords =
  collectionRecords || [];

currentCards = (cards || []).map(function(card) {
  const collectionRecord =
    currentCollectionRecords.find(
      function(record) {
        return String(record.card_id) ===
          String(card.id);
      }
    );

  return {
    ...card,
    normal: Number(
      collectionRecord?.normal || 0
    ),
    foil: Number(
      collectionRecord?.foil || 0
    ),
    hyperspace: Number(
      collectionRecord?.hyperspace || 0
    ),
    hyperspace_foil: Number(
      collectionRecord?.hyperspace_foil || 0
    ),
    prestige: Number(
      collectionRecord?.prestige || 0
    )
  };
});

const statistics =
  calculateCollectionStatistics(currentCards);

window.collectionStatistics = statistics;

const selectedSetName =
  collectionSet.options[
    collectionSet.selectedIndex
  ]?.textContent.trim();

displayCollectionStatistics(
  statistics,
  selectedSetName
);

updateNeedList(
  currentCards,
  selectedSetName
);

console.log(
  "Collection statistics:",
  statistics
);

updateCollectionSummary(currentCards);

displayFilteredCards();

updateCollectionProgress();

  } catch (error) {
    console.error(
      "Error loading collection:",
      error
    );

    collectionCardCount.textContent =
      "Unable to load cards";

    collectionTableBody.innerHTML = `
      <tr class="empty-table-row">
        <td colspan="9">
          ${escapeHtml(error.message)}
        </td>
      </tr>
    `;
  }
}


/*
 * Apply the Collection search box.
 */
function displayFilteredCards() {
  const searchValue = collectionSearch.value
    .trim()
    .toLowerCase();

  const filterValue =
    collectionFilter.value || "all";

  const filteredCards = currentCards.filter(
    function(card) {
      const cardNumber = String(
        card.card_number || ""
      ).toLowerCase();

      const cardName = String(
        card.card_name || ""
      ).toLowerCase();

      const subtitle = String(
        card.subtitle || ""
      ).toLowerCase();

      const rarity = String(
        card.rarity || ""
      ).trim().toLowerCase();

      const cardType = String(
        card.card_type || card.type || ""
      ).trim().toLowerCase();

      const totalQuantity =
        getCardTotalQuantity(card);

      const matchesSearch =
        cardNumber.includes(searchValue) ||
        cardName.includes(searchValue) ||
        subtitle.includes(searchValue);

      let matchesFilter = true;

if (filterValue === "missing") {
  matchesFilter =
    isCardMissingAnyGoal(card);
}

if (filterValue === "owned") {
  matchesFilter = totalQuantity > 0;
}

      if (filterValue === "common") {
        matchesFilter = rarity === "common";
      }

      if (filterValue === "uncommon") {
        matchesFilter = rarity === "uncommon";
      }

      if (filterValue === "rare") {
        matchesFilter = rarity === "rare";
      }

      if (filterValue === "legendary") {
        matchesFilter = rarity === "legendary";
      }

      if (filterValue === "special") {
        matchesFilter = rarity === "special";
      }

      if (filterValue === "leader") {
        matchesFilter = cardType === "leader";
      }

      if (filterValue === "base") {
        matchesFilter = cardType === "base";
      }

      if (filterValue === "unit") {
        matchesFilter = cardType === "unit";
      }

      if (filterValue === "event") {
        matchesFilter = cardType === "event";
      }

      if (filterValue === "upgrade") {
        matchesFilter = cardType === "upgrade";
      }

      return matchesSearch && matchesFilter;
    }
  );

  const sortedCards =
    sortCollectionCards(filteredCards);

  displayCollectionCards(sortedCards);
}

function sortCollectionCards(cards) {
  const sortValue =
    collectionSort.value || "number";

  return [...cards].sort(
    function(cardA, cardB) {
      const totalA =
        getCardTotalQuantity(cardA);

      const totalB =
        getCardTotalQuantity(cardB);

      if (sortValue === "name") {
        return String(cardA.card_name || "")
          .localeCompare(
            String(cardB.card_name || ""),
            undefined,
            {
              numeric: true,
              sensitivity: "base"
            }
          );
      }

      if (sortValue === "quantity-high") {
        return (
          totalB - totalA ||
          compareCardNumbers(cardA, cardB)
        );
      }

      if (sortValue === "quantity-low") {
        return (
          totalA - totalB ||
          compareCardNumbers(cardA, cardB)
        );
      }

      if (sortValue === "missing-first") {
  const missingA =
    isCardMissingAnyGoal(cardA) ? 0 : 1;

  const missingB =
    isCardMissingAnyGoal(cardB) ? 0 : 1;

  return (
    missingA - missingB ||
    compareCardNumbers(cardA, cardB)
  );
}

      if (sortValue === "owned-first") {
        const ownedA = totalA > 0 ? 0 : 1;
        const ownedB = totalB > 0 ? 0 : 1;

        return (
          ownedA - ownedB ||
          compareCardNumbers(cardA, cardB)
        );
      }

      return compareCardNumbers(
        cardA,
        cardB
      );
    }
  );
}


function getCardTotalQuantity(card) {
  return (
    Number(card.normal || 0) +
    Number(card.foil || 0) +
    Number(card.hyperspace || 0) +
    Number(card.hyperspace_foil || 0) +
    Number(card.prestige || 0)
  );
}

function isCardMissingAnyGoal(card) {
  const cardType = String(
    card.card_type || card.type || ""
  )
    .trim()
    .toLowerCase();

  /*
   * Leaders and Bases do not currently
   * have an Any collector goal.
   */
  if (
    cardType === "leader" ||
    cardType === "base"
  ) {
    return getCardTotalQuantity(card) === 0;
  }

  const rarity = String(
    card.rarity || ""
  )
    .trim()
    .toLowerCase();

  const collectorGoals =
    typeof window.getCollectorGoals === "function"
      ? window.getCollectorGoals()
      : {};

  const anyGoal = Number(
    collectorGoals?.[rarity]?.any || 0
  );

  /*
   * If no Any goal is configured for this
   * rarity, keep the original owned/missing rule.
   */
  if (anyGoal <= 0) {
    return getCardTotalQuantity(card) === 0;
  }

  return getCardTotalQuantity(card) < anyGoal;
}

function updateCollectionSummary(cards) {
  const totalCards = cards.length;

  let ownedCards = 0;
  let totalCopies = 0;

  cards.forEach(function(card) {
    const cardTotal =
      getCardTotalQuantity(card);

    totalCopies += cardTotal;

    if (cardTotal > 0) {
      ownedCards += 1;
    }
  });

  const missingCards =
    totalCards - ownedCards;

  collectionSummaryTotal.textContent =
    totalCards;

  collectionSummaryOwned.textContent =
    ownedCards;

  collectionSummaryMissing.textContent =
    missingCards;

  collectionSummaryCopies.textContent =
    totalCopies;
}

function saveCollectionSettings() {
  let existingSettings = {};

  try {
    existingSettings = JSON.parse(
      localStorage.getItem(
        collectionSettingsKey
      )
    ) || {};
  } catch (error) {
    existingSettings = {};
  }

  const settings = {
    set:
      collectionSet.value ||
      existingSettings.set ||
      "",

    sort:
      collectionSort.value ||
      existingSettings.sort ||
      "number",

    filter:
      collectionFilter.value ||
      existingSettings.filter ||
      "all"
  };

  localStorage.setItem(
    collectionSettingsKey,
    JSON.stringify(settings)
  );
}

function loadCollectionSettings() {
  const savedSettings =
    localStorage.getItem(
      collectionSettingsKey
    );

  if (!savedSettings) {
    return false;
  }

  let settings;

  try {
    settings = JSON.parse(
      savedSettings
    );
  } catch (error) {
    console.error(
      "Unable to load Collection settings:",
      error
    );

    return false;
  }

  if (settings.sort) {
    collectionSort.value =
      settings.sort;
  }

  if (settings.filter) {
    collectionFilter.value =
      settings.filter;
  }

  if (!settings.set) {
    return false;
  }

  const savedSetExists =
    Array.from(
      collectionSet.options
    ).some(function(option) {
      return option.value === settings.set;
    });

  if (!savedSetExists) {
    return false;
  }

  collectionSet.value =
    settings.set;

  return true;
}


function compareCardNumbers(cardA, cardB) {
  return String(cardA.card_number || "")
    .localeCompare(
      String(cardB.card_number || ""),
      undefined,
      {
        numeric: true,
        sensitivity: "base"
      }
    );
}


/*
 * Create the Collection card table.
 */
function displayCollectionCards(cards) {
  if (!cards || cards.length === 0) {
    collectionCardCount.textContent =
      "0 cards shown";

    collectionTableBody.innerHTML = `
      <tr class="empty-table-row">
        <td colspan="9">
          No cards match your search.
        </td>
      </tr>
    `;

    return;
  }

  const collectionByCardId = {};

  currentCollectionRecords.forEach(
    function(record) {
      collectionByCardId[record.card_id] =
        record;
    }
  );

  collectionCardCount.textContent =
    `${cards.length} cards shown`;

  collectionTableBody.innerHTML = cards
    .map(function(card) {
      const collectionRecord =
        collectionByCardId[card.id];

      const normal = Number(
        collectionRecord?.normal || 0
      );

      const foil = Number(
        collectionRecord?.foil || 0
      );

      const hyperspace = Number(
        collectionRecord?.hyperspace || 0
      );

      const hyperspaceFoil = Number(
        collectionRecord?.hyperspace_foil || 0
      );

      const prestige = Number(
        collectionRecord?.prestige || 0
      );

      const total =
        normal +
        foil +
        hyperspace +
        hyperspaceFoil +
        prestige;

      const subtitle = card.subtitle
        ? `
          <span class="card-subtitle">
            ${escapeHtml(card.subtitle)}
          </span>
        `
        : "";

      const cardType = String(
  card.card_type || ""
)
  .trim()
  .toLowerCase();

const isLeaderOrBase =
  cardType === "leader" ||
  cardType === "base";

let collectionStatusClass = "";

if (isLeaderOrBase) {
  const hasLeaderOrBaseSet =
    normal >= 1 &&
    hyperspace >= 1;

  if (hasLeaderOrBaseSet) {
    collectionStatusClass =
      "card-row-complete";
  }
} else {
  const isMissingAnyGoal =
    isCardMissingAnyGoal(card);

  if (total > 0 && isMissingAnyGoal) {
    collectionStatusClass =
      "card-row-incomplete";
  } else if (total > 0 && !isMissingAnyGoal) {
    collectionStatusClass =
      "card-row-complete";
  }
}

      return `
        <tr
          class="collection-card-row ${collectionStatusClass}"
          data-card-id="${escapeHtml(card.id)}"
          data-card-number="${escapeHtml(card.card_number)}"
          data-card-name="${escapeHtml(card.card_name)}"
          data-card-subtitle="${escapeHtml(card.subtitle || "")}"
          data-card-rarity="${escapeHtml(card.rarity || "")}"
          data-card-aspect="${escapeHtml(card.aspect || "")}"
          data-card-traits="${escapeHtml(card.traits || "")}"
        >
          <td>
            ${escapeHtml(card.card_number)}
          </td>

          <td>
            <strong>
              ${escapeHtml(card.card_name)}
            </strong>

            ${subtitle}
          </td>

          <td>
            ${escapeHtml(card.rarity || "")}
          </td>

          <td class="quantity-cell">
            ${normal}
          </td>

          <td class="quantity-cell">
            ${foil}
          </td>

          <td class="quantity-cell">
  ${hyperspace}
</td>

<td class="quantity-cell">
  ${hyperspaceFoil}
</td>

<td class="quantity-cell">
  ${prestige}
</td>

<td class="quantity-cell">
  <button
              type="button"
              class="card-quantity-button"
              aria-label="Edit quantities for ${escapeHtml(card.card_name)}"
            >
              ${total}
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}


/*
 * Open a card when its table row
 * or total button is clicked.
 */
collectionTableBody.addEventListener(
  "click",
  function(event) {
    const cardRow = event.target.closest(
      ".collection-card-row"
    );

    if (!cardRow) {
      return;
    }

    openQuantityEditor(cardRow);
  }
);


/*
 * Fill and open the quantity modal.
 */
function openQuantityEditor(cardRow) {
  selectedCardId = cardRow.dataset.cardId;

  const collectionRecord =
    currentCollectionRecords.find(
      function(record) {
        return String(record.card_id) ===
          String(selectedCardId);
      }
    );

  quantityCardName.textContent =
    cardRow.dataset.cardName;

  quantityCardSubtitle.textContent =
    cardRow.dataset.cardSubtitle || "";

  quantityCardNumber.textContent =
    `Card #${cardRow.dataset.cardNumber}`;

  quantityCardRarity.textContent =
    cardRow.dataset.cardRarity || "No rarity";

  quantityCardAspect.textContent =
    cardRow.dataset.cardAspect || "No aspect";

  quantityCardTraits.textContent =
    cardRow.dataset.cardTraits || "";

  quantityNormal.value =
    collectionRecord?.normal || 0;

  quantityFoil.value =
    collectionRecord?.foil || 0;

  quantityHyperspace.value =
    collectionRecord?.hyperspace || 0;

  quantityHyperspaceFoil.value =
    collectionRecord?.hyperspace_foil || 0;

  quantityPrestige.value =
    collectionRecord?.prestige || 0;

  quantityEditorMessage.textContent = "";

  quantityModal.hidden = false;

  quantityNormal.focus();
}


/*
 * Plus and minus quantity buttons.
 */
quantityButtons.forEach(
  function(button) {
    button.addEventListener(
      "click",
      function() {
        const inputId = button.dataset.input;
        const change = Number(
          button.dataset.change
        );

        const quantityInput =
          document.getElementById(inputId);

        if (!quantityInput) {
          return;
        }

        const currentValue = Number(
          quantityInput.value || 0
        );

        const newValue = Math.max(
          0,
          currentValue + change
        );

        quantityInput.value = newValue;
      }
    );
  }
);


/*
 * Save quantities to Supabase.
 */
saveCardQuantities.addEventListener(
  "click",
  async function() {
    if (!selectedCardId) {
      return;
    }

    quantityEditorMessage.textContent =
      "Saving...";

    saveCardQuantities.disabled = true;

    try {
      const {
        data: { user },
        error: userError
      } = await supabaseClient.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error(
          "You must be signed in."
        );
      }

      const quantities = {
        normal: getQuantityValue(
          quantityNormal
        ),

        foil: getQuantityValue(
          quantityFoil
        ),

        hyperspace: getQuantityValue(
          quantityHyperspace
        ),

        hyperspace_foil: getQuantityValue(
          quantityHyperspaceFoil
        ),

        prestige: getQuantityValue(
          quantityPrestige
        )
      };

      const totalQuantity =
        quantities.normal +
        quantities.foil +
        quantities.hyperspace +
        quantities.hyperspace_foil +
        quantities.prestige;

      if (totalQuantity === 0) {
        const {
          error: deleteError
        } = await supabaseClient
          .from("collection")
          .delete()
          .eq("user_id", user.id)
          .eq("card_id", selectedCardId);

        if (deleteError) {
          throw deleteError;
        }

      } else {
        const {
          error: saveError
        } = await supabaseClient
          .from("collection")
          .upsert(
            {
              user_id: user.id,
              card_id: selectedCardId,
              ...quantities
            },
            {
              onConflict: "user_id,card_id"
            }
          );

        if (saveError) {
          throw saveError;
        }
      }

      await loadCollectionCards(
        collectionSet.value
      );

      closeQuantityModal();

    } catch (error) {
      console.error(
        "Error saving quantities:",
        error
      );

      quantityEditorMessage.textContent =
        error.message;
    } finally {
      saveCardQuantities.disabled = false;
    }
  }
);


/*
 * Close modal buttons.
 */
closeQuantityEditor.addEventListener(
  "click",
  closeQuantityModal
);

cancelCardQuantities.addEventListener(
  "click",
  closeQuantityModal
);

quantityModalBackdrop.addEventListener(
  "click",
  closeQuantityModal
);

document.addEventListener(
  "keydown",
  function(event) {
    if (
      event.key === "Escape" &&
      !quantityModal.hidden
    ) {
      closeQuantityModal();
    }
  }
);


function closeQuantityModal() {
  quantityModal.hidden = true;
  selectedCardId = null;
  quantityEditorMessage.textContent = "";
}


/*
 * Update the progress area.
 *
 * A card counts as collected when the
 * user owns at least one version.
 */
function updateCollectionProgress() {
  const totalCards = currentCards.length;

  const completedCards =
    currentCards.filter(
      function(card) {
        return !isCardMissingAnyGoal(card);
      }
    ).length;

  const percentage =
    totalCards > 0
      ? Math.round(
          completedCards /
          totalCards *
          100
        )
      : 0;

  collectionPercentage.textContent =
    `${percentage}%`;

  collectionProgressText.textContent =
    `${completedCards} of ${totalCards} collector goals reached`;

  collectionProgressFill.style.width =
    `${percentage}%`;
}


function getQuantityValue(input) {
  const value = Number(input.value);

  if (
    !Number.isFinite(value) ||
    value < 0
  ) {
    return 0;
  }

  return Math.floor(value);
}


function showEmptyCollection() {
  collectionCardCount.textContent =
    "0 cards shown";

  collectionTableBody.innerHTML = `
    <tr class="empty-table-row">
      <td colspan="9">
        Select a set to view your collection.
      </td>
    </tr>
  `;
}


function escapeHtml(value) {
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
 * Choose the set to load after Supabase
 * finishes loading the available sets.
 *
 * A saved Default Set takes priority.
 * If there is no Default Set, restore
 * the last Collection set used.
 */
window.addEventListener(
  "swu-sets-loaded",
  function() {
    const savedDefaultSet =
      localStorage.getItem(
        "swu-default-set"
      ) || "";

    const defaultSetExists =
      savedDefaultSet &&
      Array.from(
        collectionSet.options
      ).some(function(option) {
        return option.value ===
          savedDefaultSet;
      });

    if (defaultSetExists) {
      /*
       * Restore saved sort/filter settings
       * first, but the Default Set wins.
       */
      loadCollectionSettings();

      collectionSet.value =
        savedDefaultSet;

      collectionSet.dispatchEvent(
        new Event("change")
      );

      return;
    }

    /*
     * No Default Set:
     * restore the last set the user used.
     */
    const setWasRestored =
      loadCollectionSettings();

    if (setWasRestored) {
      collectionSet.dispatchEvent(
        new Event("change")
      );
    }
  }
);