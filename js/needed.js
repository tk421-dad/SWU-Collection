const neededEmptyMessage =
  document.getElementById("needed-empty-message");

const neededContent =
  document.getElementById("needed-content");

const neededPreviewSummary =
  document.getElementById("needed-preview-summary");

const neededPreviewList =
  document.getElementById("needed-preview-list");

const neededPrintSetName =
  document.getElementById("needed-print-set-name");

const neededPrintDate =
  document.getElementById("needed-print-date");

const neededPrintTotal =
  document.getElementById("needed-print-total");

const generateNeededPdfButton =
  document.getElementById("generate-needed-pdf");

const neededRarityFilters =
  document.querySelectorAll(
    ".needed-rarity-filter"
  );

const neededVariantFilters =
  document.querySelectorAll(
    ".needed-variant-filter"
  );

const neededIncludeLeaders =
  document.getElementById(
    "needed-include-leaders"
  );

const neededIncludeBases =
  document.getElementById(
    "needed-include-bases"
  );

const neededShowCheckbox =
  document.getElementById(
    "needed-show-checkbox"
  );

const neededShowNumber =
  document.getElementById(
    "needed-show-number"
  );

const neededShowRarity =
  document.getElementById(
    "needed-show-rarity"
  );

const neededShowVariant =
  document.getElementById(
    "needed-show-variant"
  );


/*
 * Keep the currently loaded cards and set name
 * available whenever a filter changes.
 */
let currentNeedListCards = [];
let currentNeedListSetName = "";


/*
 * Information for each collection variant.
 */
const needVariantDetails = {
  any: {
    label: "Any"
  },

  normal: {
    label: "Normal"
  },

  foil: {
    label: "Foil"
  },

  hyperspace: {
    label: "Hyperspace"
  },

  hyperspace_foil: {
    label: "Hyperspace Foil"
  },

    prestige: {
    label: "Prestige"
  }
};


/*
 * Main function called by the collection page
 * whenever a set is loaded or updated.
 */
function updateNeedList(cards, setName) {
  if (!Array.isArray(cards) || cards.length === 0) {
    currentNeedListCards = [];
    currentNeedListSetName = "";

    showEmptyNeedList();
    return;
  }

  currentNeedListCards = cards;
  currentNeedListSetName = setName || "";

  neededEmptyMessage.hidden = true;
  neededContent.hidden = false;

  buildNeedListPreview();
}


/*
 * Recalculate and redraw the live preview.
 */
function buildNeedListPreview() {
  if (!currentNeedListCards.length) {
    showEmptyNeedList();
    return;
  }

  const selectedRarities =
    getSelectedNeedValues(
      neededRarityFilters
    );

  const selectedVariants =
    getSelectedNeedValues(
      neededVariantFilters
    );

  const neededCards =
    calculateLiveNeededCards(
      currentNeedListCards,
      selectedRarities,
      selectedVariants
    );

  displayNeedListPreview(neededCards);

  updateNeedListHeader(
    neededCards.length
  );
}


/*
 * Calculate every card variant that is
 * still needed according to the signed-in
 * user's Collector Goals.
 */
function calculateLiveNeededCards(
  cards,
  selectedRarities,
  selectedVariants
) {
  const neededCards = [];

  if (selectedVariants.length === 0) {
    return neededCards;
  }

  /*
   * Get the Collector Goals currently
   * loaded by settings.js.
   */
  const collectorGoals =
    typeof window.getCollectorGoals ===
      "function"
      ? window.getCollectorGoals()
      : {};

  cards.forEach(function(card) {
    const rarity =
      normalizeNeedValue(card.rarity);

    const cardType =
      normalizeNeedValue(card.card_type);

    const isSpecial =
  rarity === "special";

const isLeader =
  cardType === "leader" && !isSpecial;

const isBase =
  cardType === "base" && !isSpecial;


    /*
     * Leaders
     */
    if (isLeader) {
      if (!neededIncludeLeaders.checked) {
        return;
      }

      selectedVariants.forEach(
        function(variantName) {
          const targetQuantity =
            Number(
              collectorGoals
                ?.leader
                ?.[variantName] || 0
            );

          if (targetQuantity <= 0) {
            return;
          }

          addNeededVariantRow(
            neededCards,
            card,
            variantName,
            targetQuantity
          );
        }
      );

      return;
    }


    /*
     * Bases
     */
    if (isBase) {
      if (!neededIncludeBases.checked) {
        return;
      }

      selectedVariants.forEach(
        function(variantName) {
          const targetQuantity =
            Number(
              collectorGoals
                ?.base
                ?.[variantName] || 0
            );

          if (targetQuantity <= 0) {
            return;
          }

          addNeededVariantRow(
            neededCards,
            card,
            variantName,
            targetQuantity
          );
        }
      );

      return;
    }


    /*
     * Regular cards must match one of
     * the selected rarity filters.
     */
    if (!selectedRarities.includes(rarity)) {
      return;
    }

    const rarityGoals =
      collectorGoals[rarity];

    if (!rarityGoals) {
      return;
    }


    /*
     * Check every selected variant against
     * that rarity's saved target.
     */
    selectedVariants.forEach(
      function(variantName) {
        const targetQuantity =
          Number(
            rarityGoals[variantName] || 0
          );

        /*
         * A goal of zero means the collector
         * does not want that variant.
         */
        if (targetQuantity <= 0) {
          return;
        }

        addNeededVariantRow(
          neededCards,
          card,
          variantName,
          targetQuantity
        );
      }
    );
  });

  sortNeededCards(neededCards);

  return neededCards;
}

/*
 * Add one variant to the Need List when
 * the collection has not reached its target.
 */
function addNeededVariantRow(
  neededCards,
  card,
  variantName,
  targetQuantity
) {
  let copiesOwned;

if (variantName === "any") {
  copiesOwned =
    getNeedQuantity(card.normal) +
    getNeedQuantity(card.foil) +
    getNeedQuantity(card.hyperspace) +
    getNeedQuantity(card.hyperspace_foil) +
    getNeedQuantity(card.prestige);
} else {
  copiesOwned =
    getNeedQuantity(
      card[variantName]
    );
}

  const copiesNeeded =
    Math.max(
      targetQuantity - copiesOwned,
      0
    );

  /*
   * Do not display completed variants.
   */
  if (copiesNeeded === 0) {
    return;
  }

  neededCards.push({
    ...card,

    copiesOwned:
      Math.min(
        copiesOwned,
        targetQuantity
      ),

    copiesNeeded: copiesNeeded,

    targetQuantity: targetQuantity,

    neededVariant:
      getNeedVariantLabel(
        variantName
      )
  });
}


/*
 * Add missing Leader or Base variants.
 *
 * Leaders and Bases appear as separate rows
 * because each selected variant has its own
 * one-copy target.
 */
function addSpecialCardNeeds(
  neededCards,
  card,
  selectedVariants
) {
  selectedVariants.forEach(
    function(variantName) {
      const copiesOwned =
        getNeedQuantity(
          card[variantName]
        );

      if (copiesOwned >= 1) {
        return;
      }

      neededCards.push({
        ...card,

        copiesOwned: 0,

        copiesNeeded: 1,

        targetQuantity: 1,

        neededVariant:
          getNeedVariantLabel(
            variantName
          )
      });
    }
  );
}


/*
 * Set the collection target based on rarity.
 */
function getNeedTargetForRarity(rarity) {
    if (
    rarity === "common" ||
    rarity === "uncommon" ||
    rarity === "special"
  ) {
    return 1;
  }

  if (
    rarity === "rare" ||
    rarity === "legendary"
  ) {
    return 3;
  }

  return 0;
}


/*
 * Add together the quantities for the
 * currently selected variants.
 */
function getSelectedVariantQuantity(
  card,
  selectedVariants
) {
  return selectedVariants.reduce(
    function(total, variantName) {
      return (
        total +
        getNeedQuantity(
          card[variantName]
        )
      );
    },
    0
  );
}


/*
 * Draw the printable preview.
 */
function displayNeedListPreview(cards) {
  if (!cards.length) {
    neededPreviewList.innerHTML = `
      <p class="needed-preview-empty">
        Your selected Need List is complete.
      </p>
    `;

    generateNeededPdfButton.disabled = true;
    return;
  }

  generateNeededPdfButton.disabled = false;

  neededPreviewList.innerHTML = cards
    .map(function(card) {
      return createNeededPreviewRow(card);
    })
    .join("");
}


/*
 * Build one row in the preview.
 */
function createNeededPreviewRow(card) {
  const checkboxColumn =
    neededShowCheckbox.checked
      ? `
        <span
          class="needed-preview-check"
          aria-hidden="true"
        ></span>
      `
      : "";

  const numberColumn =
    neededShowNumber.checked
      ? `
        <span class="needed-preview-number">
          #${escapeNeedListHtml(
            card.card_number
          )}
        </span>
      `
      : "";

  const rarityColumn =
    neededShowRarity.checked
      ? `
        <span class="needed-preview-rarity">
          ${escapeNeedListHtml(
            formatNeedValue(card.rarity)
          )}
        </span>
      `
      : "";

  const variantColumn =
    neededShowVariant.checked
      ? `
        <span class="needed-preview-variant">
          ${escapeNeedListHtml(
            card.neededVariant
          )}
        </span>
      `
      : "";

  return `
    <article
      class="needed-preview-row
        ${getNeedPreviewColumnClasses()}"
    >
      ${checkboxColumn}

      ${numberColumn}

      <span class="needed-preview-name">
        ${escapeNeedListHtml(
          card.card_name
        )}
      </span>

      ${rarityColumn}

      ${variantColumn}

      <strong class="needed-preview-quantity">
        Need ${card.copiesNeeded}
      </strong>
    </article>
  `;
}


/*
 * Add CSS classes showing which optional
 * columns are currently enabled.
 */
function getNeedPreviewColumnClasses() {
  const classes = [];

  if (!neededShowCheckbox.checked) {
    classes.push(
      "needed-hide-checkbox"
    );
  }

  if (!neededShowNumber.checked) {
    classes.push(
      "needed-hide-number"
    );
  }

  if (!neededShowRarity.checked) {
    classes.push(
      "needed-hide-rarity"
    );
  }

  if (!neededShowVariant.checked) {
    classes.push(
      "needed-hide-variant"
    );
  }

  return classes.join(" ");
}


/*
 * Update the preview heading and totals.
 */
function updateNeedListHeader(cardCount) {
  const cardWord =
    cardCount === 1
      ? "card"
      : "cards";

  neededPreviewSummary.textContent =
    `${cardCount} ${cardWord} needed`;

  neededPrintSetName.textContent =
    currentNeedListSetName
      ? `Set: ${currentNeedListSetName}`
      : "";

  neededPrintDate.textContent =
    `Printed: ${formatNeedListDate(
      new Date()
    )}`;

  neededPrintTotal.textContent =
    `Total Needed: ${cardCount}`;
}


/*
 * Return all checked values from a group
 * of checkbox elements.
 */
function getSelectedNeedValues(elements) {
  return Array.from(elements)
    .filter(function(element) {
      return element.checked;
    })
    .map(function(element) {
      return element.value;
    });
}


/*
 * Create a readable label for selected
 * variants used together toward a target.
 */
function getCombinedVariantLabel(
  selectedVariants
) {
  if (selectedVariants.length === 1) {
    return getNeedVariantLabel(
      selectedVariants[0]
    );
  }

  return "Any selected variant";
}


/*
 * Convert a variant property into its
 * display label.
 */
function getNeedVariantLabel(variantName) {
  const variant =
    needVariantDetails[variantName];

  if (!variant) {
    return formatNeedValue(variantName);
  }

  return variant.label;
}


/*
 * Format values such as "legendary" as
 * "Legendary".
 */
function formatNeedValue(value) {
  const normalizedValue =
    String(value || "")
      .trim()
      .replaceAll("_", " ");

  if (!normalizedValue) {
    return "";
  }

  return normalizedValue
    .split(" ")
    .map(function(word) {
      return (
        word.charAt(0).toUpperCase() +
        word.slice(1).toLowerCase()
      );
    })
    .join(" ");
}


/*
 * Format the print date.
 */
function formatNeedListDate(date) {
  return date.toLocaleDateString(
    "en-CA",
    {
      year: "numeric",
      month: "long",
      day: "numeric"
    }
  );
}


/*
 * Put cards in card-number order.
 *
 * When the same Leader or Base appears more
 * than once, sort its variants by name.
 */
function sortNeededCards(cards) {
  cards.sort(function(firstCard, secondCard) {
    const firstNumber =
      Number.parseInt(
        firstCard.card_number,
        10
      );

    const secondNumber =
      Number.parseInt(
        secondCard.card_number,
        10
      );

    if (
      Number.isFinite(firstNumber) &&
      Number.isFinite(secondNumber) &&
      firstNumber !== secondNumber
    ) {
      return firstNumber - secondNumber;
    }

    const numberComparison =
      String(
        firstCard.card_number
      ).localeCompare(
        String(secondCard.card_number),
        undefined,
        {
          numeric: true
        }
      );

    if (numberComparison !== 0) {
      return numberComparison;
    }

    return String(
      firstCard.neededVariant || ""
    ).localeCompare(
      String(
        secondCard.neededVariant || ""
      )
    );
  });
}


/*
 * Safely convert a collection quantity into
 * a whole number.
 */
function getNeedQuantity(value) {
  const quantity = Number(value);

  if (
    !Number.isFinite(quantity) ||
    quantity < 0
  ) {
    return 0;
  }

  return Math.floor(quantity);
}


/*
 * Normalize rarity and card-type values.
 */
function normalizeNeedValue(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}


/*
 * Protect collection information before
 * placing it inside HTML.
 */
function escapeNeedListHtml(value) {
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
 * Reset the page when no set is loaded.
 */
function showEmptyNeedList() {
  neededEmptyMessage.hidden = false;
  neededContent.hidden = true;

  neededPreviewSummary.textContent =
    "0 cards needed";

  neededPrintSetName.textContent = "";
  neededPrintDate.textContent = "";

  neededPrintTotal.textContent =
    "Total Needed: 0";

  neededPreviewList.innerHTML = "";

  generateNeededPdfButton.disabled = true;
}


/*
 * Rebuild the preview whenever a filter or
 * optional column changes.
 */
const needListControls = [
  ...neededRarityFilters,
  ...neededVariantFilters,
  neededIncludeLeaders,
  neededIncludeBases,
  neededShowCheckbox,
  neededShowNumber,
  neededShowRarity,
  neededShowVariant
];

needListControls.forEach(
  function(control) {
    if (!control) {
      return;
    }

    control.addEventListener(
      "change",
      buildNeedListPreview
    );
  }
);

/*
 * Open the browser print window.
 *
 * The browser can then save the Need List
 * as a PDF.
 */
generateNeededPdfButton.addEventListener(
  "click",
  function() {
    if (
      generateNeededPdfButton.disabled ||
      !currentNeedListCards.length
    ) {
      return;
    }

    /*
     * Refresh the preview immediately before
     * printing so the PDF matches the current
     * filters and collection quantities.
     */
    buildNeedListPreview();

    window.print();
  }
);

/*
 * Rebuild the Need List whenever
 * Collector Goals are loaded or changed.
 */
window.addEventListener(
  "swu-collector-goals-changed",
  function() {
    if (currentNeedListCards.length) {
      buildNeedListPreview();
    }
  }
);