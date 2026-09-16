function calculateCollectionStatistics(cards) {
  const statistics = {
    totalCards: cards.length,
    ownedCards: 0,
    missingCards: 0,
    overallPercentage: 0,

    rarities: {},
    cardTypes: {},

    variants: {
      normal: createEmptyStatistic(),
      foil: createEmptyStatistic(),
      hyperspace: createEmptyStatistic(),
      hyperspaceFoil: createEmptyStatistic(),
      prestige: createEmptyStatistic()
      
    },

    collectorGoals: {
  common: createEmptyStatistic(),
  uncommon: createEmptyStatistic(),
  rare: createEmptyStatistic(),
  legendary: createEmptyStatistic(),
  leaders: createEmptyStatistic(),
  bases: createEmptyStatistic()
}
  };

  cards.forEach(function(card) {
    const quantities = getCardQuantities(card);

    const rarity = String(
  card.rarity || ""
).trim().toLowerCase();

const cardType = String(
  card.card_type || ""
).trim().toLowerCase();

const totalCopies =
  quantities.normal +
  quantities.foil +
  quantities.hyperspace +
  quantities.hyperspaceFoil +
  quantities.prestige;

const isLeader =
  cardType === "leader";

const isBase =
  cardType === "base";

const isRegularCard =
  !isLeader && !isBase;

const collectorGoals =
  typeof window.getCollectorGoals ===
    "function"
    ? window.getCollectorGoals()
    : {};


/*
 * Regular rarity goals.
 */
if (
  isRegularCard &&
  [
    "common",
    "uncommon",
    "rare",
    "legendary"
  ].includes(rarity)
) {
  updatePersonalCollectorGoal(
    statistics.collectorGoals[rarity],
    quantities,
    collectorGoals[rarity]
  );
}


/*
 * Leader goals.
 */
if (isLeader) {
  updatePersonalCollectorGoal(
    statistics.collectorGoals.leaders,
    quantities,
    collectorGoals.leader
  );
}


/*
 * Base goals.
 */
if (isBase) {
  updatePersonalCollectorGoal(
    statistics.collectorGoals.bases,
    quantities,
    collectorGoals.base
  );
}

    const ownsAnyVersion =
      quantities.normal > 0 ||
      quantities.foil > 0 ||
      quantities.hyperspace > 0 ||
      quantities.hyperspaceFoil > 0 ||
      quantities.prestige > 0;

    if (ownsAnyVersion) {
      statistics.ownedCards += 1;
    }

    updateCategoryStatistic(
      statistics.rarities,
      card.rarity || "Unknown",
      ownsAnyVersion
    );

    updateCategoryStatistic(
      statistics.cardTypes,
      card.card_type || "Unknown",
      ownsAnyVersion
    );

    updateVariantStatistic(
      statistics.variants.normal,
      quantities.normal
    );

    updateVariantStatistic(
      statistics.variants.foil,
      quantities.foil
    );

    updateVariantStatistic(
      statistics.variants.hyperspace,
      quantities.hyperspace
    );

    updateVariantStatistic(
      statistics.variants.hyperspaceFoil,
      quantities.hyperspaceFoil
    );

    updateVariantStatistic(
      statistics.variants.prestige,
      quantities.prestige
    );
  });

  statistics.missingCards =
    statistics.totalCards - statistics.ownedCards;

  statistics.overallPercentage = calculatePercentage(
    statistics.ownedCards,
    statistics.totalCards
  );

  finishCategoryStatistics(statistics.rarities);
  finishCategoryStatistics(statistics.cardTypes);
  finishVariantStatistics(statistics.variants);
  finishCollectorGoals(statistics.collectorGoals);

  return statistics;
}

/*
 * Add one card's progress toward a
 * personalized Collector Goal.
 *
 * Extra copies beyond the target
 * do not increase completion.
 */
function updatePersonalCollectorGoal(
  collectorGoal,
  quantities,
  goalSettings
) {
  if (!collectorGoal || !goalSettings) {
    return;
  }

  const variantMap = {
    normal: "normal",
    foil: "foil",
    hyperspace: "hyperspace",
    hyperspace_foil: "hyperspaceFoil",
    prestige: "prestige"
  };

  Object.entries(
    goalSettings
  ).forEach(function(
    [goalVariant, targetValue]
  ) {
    const target =
      Math.max(
        0,
        Number(targetValue || 0)
      );

    if (target === 0) {
      return;
    }

    let ownedQuantity;

if (goalVariant === "any") {
  ownedQuantity =
    Number(quantities.normal || 0) +
    Number(quantities.foil || 0) +
    Number(quantities.hyperspace || 0) +
    Number(quantities.hyperspaceFoil || 0) +
    Number(quantities.prestige || 0);
} else {
  const quantityKey =
    variantMap[goalVariant];

  if (!quantityKey) {
    return;
  }

  ownedQuantity =
    Number(
      quantities[quantityKey] || 0
    );
}

    collectorGoal.total += target;

    collectorGoal.owned += Math.min(
      ownedQuantity,
      target
    );
  });
}

function finishCollectorGoals(collectorGoals) {
  Object.values(collectorGoals).forEach(
    function(goal) {
      goal.missing =
        goal.total - goal.owned;

      goal.percentage = calculatePercentage(
        goal.owned,
        goal.total
      );
    }
  );
}

function createEmptyStatistic() {
  return {
    total: 0,
    owned: 0,
    missing: 0,
    percentage: 0,
    copies: 0
  };
}

function getCardQuantities(card) {
  return {
    normal: toValidQuantity(card.normal),
    foil: toValidQuantity(card.foil),
    hyperspace: toValidQuantity(card.hyperspace),

    hyperspaceFoil: toValidQuantity(
      card.hyperspace_foil ??
      card.hyperspaceFoil
    ),

    prestige: toValidQuantity(card.prestige)
  };
}

function toValidQuantity(value) {
  const quantity = Number(value);

  if (!Number.isFinite(quantity) || quantity < 0) {
    return 0;
  }

  return quantity;
}

function updateCategoryStatistic(
  categories,
  categoryName,
  isOwned
) {
  const normalizedName =
    String(categoryName).trim() || "Unknown";

  if (!categories[normalizedName]) {
    categories[normalizedName] = {
      total: 0,
      owned: 0,
      missing: 0,
      percentage: 0
    };
  }

  categories[normalizedName].total += 1;

  if (isOwned) {
    categories[normalizedName].owned += 1;
  }
}

function finishCategoryStatistics(categories) {
  Object.values(categories).forEach(function(category) {
    category.missing =
      category.total - category.owned;

    category.percentage = calculatePercentage(
      category.owned,
      category.total
    );
  });
}

function updateVariantStatistic(
  variantStatistic,
  quantity
) {
  variantStatistic.total += 1;
  variantStatistic.copies += quantity;

  if (quantity > 0) {
    variantStatistic.owned += 1;
  }
}

function finishVariantStatistics(variants) {
  Object.values(variants).forEach(function(variant) {
    variant.missing =
      variant.total - variant.owned;

    variant.percentage = calculatePercentage(
      variant.owned,
      variant.total
    );
  });
}

function calculatePercentage(owned, total) {
  if (total === 0) {
    return 0;
  }

  return Math.round((owned / total) * 100);
}

function displayCollectionStatistics(
  statistics,
  setName
) {
  const emptyMessage = document.getElementById(
    "statistics-empty-message"
  );

  const statisticsContent = document.getElementById(
    "statistics-content"
  );

  const statisticsSetName = document.getElementById(
    "statistics-set-name"
  );

  if (
    !emptyMessage ||
    !statisticsContent ||
    !statisticsSetName
  ) {
    return;
  }

  if (!statistics) {
    emptyMessage.hidden = false;
    statisticsContent.hidden = true;
    return;
  }

  emptyMessage.hidden = true;
  statisticsContent.hidden = false;

  statisticsSetName.textContent =
    setName || "Selected set";

  document.getElementById(
    "statistics-overall-percentage"
  ).textContent =
    `${statistics.overallPercentage}%`;

  document.getElementById(
    "statistics-overall-count"
  ).textContent =
    `${statistics.ownedCards} of ${statistics.totalCards} cards`;

  document.getElementById(
    "statistics-owned-cards"
  ).textContent =
    statistics.ownedCards;

  document.getElementById(
    "statistics-missing-cards"
  ).textContent =
    statistics.missingCards;

  document.getElementById(
    "statistics-total-cards"
  ).textContent =
    statistics.totalCards;

  displayStatisticsBreakdown(
    "statistics-rarity-list",
    statistics.rarities
  );

  displayStatisticsBreakdown(
    "statistics-type-list",
    statistics.cardTypes
  );

  displayVariantStatistics(
    "statistics-variant-list",
    statistics.variants
  );

  displayCollectorGoals(
  statistics.collectorGoals
  );
}

/*
 * Dynamically display the signed-in
 * user's personalized Collector Goals.
 */
function displayCollectorGoals(
  collectorGoals
) {
  const container =
    document.getElementById(
      "collector-goals-list"
    );

  if (!container) {
    return;
  }

  const goalLabels = {
    common: "Common Goal",
    uncommon: "Uncommon Goal",
    rare: "Rare Goal",
    legendary: "Legendary Goal",
    leaders: "Leader Goal",
    bases: "Base Goal"
  };

  const visibleGoals =
    Object.entries(
      collectorGoals || {}
    ).filter(function(entry) {
      const goal = entry[1];

      /*
       * Hide goals where every configured
       * target is zero.
       */
      return goal && goal.total > 0;
    });

  if (visibleGoals.length === 0) {
    container.innerHTML = `
      <p class="collector-goals-empty">
        No Collector Goals are currently enabled.
      </p>
    `;

    return;
  }

  container.innerHTML =
    visibleGoals
      .map(function(entry) {
        const goalKey = entry[0];
        const goal = entry[1];

        const label =
          goalLabels[goalKey] ||
          goalKey;

        return `
          <article class="collector-goal-card">

            <div class="collector-goal-heading">
              <h4>
                ${escapeStatisticsHtml(label)}
              </h4>

              <strong>
                ${goal.percentage}%
              </strong>
            </div>

            <div class="collector-goal-progress">
              <div
                class="collector-goal-progress-fill"
                style="width: ${goal.percentage}%"
              ></div>
            </div>

            <span>
              ${goal.owned} of
              ${goal.total} target copies
            </span>

          </article>
        `;
      })
      .join("");
}

function displayStatisticsBreakdown(
  elementId,
  breakdown
) {
  const container =
    document.getElementById(elementId);

  if (!container) {
    return;
  }

  const entries = Object.entries(
    breakdown || {}
  );

  if (entries.length === 0) {
    container.innerHTML = `
      <p>No statistics available.</p>
    `;

    return;
  }

  const categoryOrders = {
    "statistics-rarity-list": [
      "Common",
      "Uncommon",
      "Rare",
      "Legendary",
      "Special",
      "Unknown"
    ],

    "statistics-type-list": [
      "Leader",
      "Base",
      "Unit",
      "Event",
      "Upgrade",
      "Unknown"
    ]
  };

  const categoryOrder =
    categoryOrders[elementId] || [];

  entries.sort(function(firstEntry, secondEntry) {
    const firstName = firstEntry[0];
    const secondName = secondEntry[0];

    const firstIndex =
      categoryOrder.findIndex(function(name) {
        return name.toLowerCase() ===
          firstName.toLowerCase();
      });

    const secondIndex =
      categoryOrder.findIndex(function(name) {
        return name.toLowerCase() ===
          secondName.toLowerCase();
      });

    if (
      firstIndex !== -1 &&
      secondIndex !== -1
    ) {
      return firstIndex - secondIndex;
    }

    if (firstIndex !== -1) {
      return -1;
    }

    if (secondIndex !== -1) {
      return 1;
    }

    return firstName.localeCompare(
      secondName
    );
  });

  container.innerHTML = entries
    .map(function(entry) {
      const categoryName = entry[0];
      const category = entry[1];

      return createStatisticsRow(
        categoryName,
        category.owned,
        category.total,
        category.percentage
      );
    })
    .join("");
}

function displayVariantStatistics(
  elementId,
  variants
) {
  const container =
    document.getElementById(elementId);

  if (!container) {
    return;
  }

  const variantNames = {
    normal: "Normal",
    foil: "Foil",
    hyperspace: "Hyperspace",
    hyperspaceFoil: "Hyperspace Foil",
    prestige: "Prestige"
  };

  container.innerHTML = Object.entries(
    variants || {}
  )
    .map(function(entry) {
      const variantKey = entry[0];
      const variant = entry[1];

      return createStatisticsRow(
        variantNames[variantKey] || variantKey,
        variant.owned,
        variant.total,
        variant.percentage,
        `${variant.copies} total copies`
      );
    })
    .join("");
}

function createStatisticsRow(
  label,
  owned,
  total,
  percentage,
  extraText = ""
) {
  return `
    <article class="statistics-breakdown-row">
      <div class="statistics-breakdown-heading">
        <strong>
          ${escapeStatisticsHtml(label)}
        </strong>

        <span>
          ${owned} of ${total}
        </span>
      </div>

      <div class="statistics-progress-track">
        <div
          class="statistics-progress-fill"
          style="width: ${percentage}%"
        ></div>
      </div>

      <div class="statistics-breakdown-footer">
        <span>${percentage}% complete</span>

        ${
          extraText
            ? `<span>${escapeStatisticsHtml(extraText)}</span>`
            : ""
        }
      </div>
    </article>
  `;
}

function escapeStatisticsHtml(value) {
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
 * Recalculate Statistics whenever
 * Collector Goals are loaded or changed.
 */
window.addEventListener(
  "swu-collector-goals-changed",
  function() {
    if (
      typeof currentCards === "undefined" ||
      !Array.isArray(currentCards) ||
      currentCards.length === 0
    ) {
      return;
    }

    const statistics =
      calculateCollectionStatistics(
        currentCards
      );

    window.collectionStatistics =
      statistics;

    const selectedSetName =
      collectionSet.options[
        collectionSet.selectedIndex
      ]?.textContent.trim();

    displayCollectionStatistics(
      statistics,
      selectedSetName
    );
  }
);