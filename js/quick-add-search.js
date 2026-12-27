/*
 * Search for matching cards.
 */
quickAddForm.addEventListener(
  "submit",
  async function(event) {
    event.preventDefault();

    selectedCard = null;
    cardSearchResults.innerHTML = "";
    quickAddMessage.className = "";

    const searchTerm =
      cardSearchInput.value.trim();

    const selectedSet =
      quickAddSet.value;

    if (!selectedSet) {
      quickAddMessage.textContent =
        "Choose a set before searching.";

      quickAddMessage.className =
        "connection-error";

      return;
    }

    if (!searchTerm) {
      quickAddMessage.textContent =
        "Enter a card number or card name.";

      quickAddMessage.className =
        "connection-error";

      return;
    }

    quickAddMessage.textContent =
      `Searching for "${searchTerm}"...`;

    try {
      const safeSearchTerm =
        searchTerm.replaceAll(",", "");

      const {
        data: cards,
        error
      } = await supabaseClient
        .from("cards")
        .select(`
          id,
          set_code,
          card_number,
          card_name,
          subtitle,
          card_type,
          rarity,
          aspect,
          traits,
          cost
        `)
        .eq("set_code", selectedSet)
        .or(
          `card_number.ilike.%${safeSearchTerm}%,card_name.ilike.%${safeSearchTerm}%,subtitle.ilike.%${safeSearchTerm}%`
        )
        .order("card_number", {
          ascending: true
        })
        .limit(20);

      if (error) {
        throw error;
      }

      displayQuickAddResults(cards || []);

    } catch (error) {
      console.error(
        "Error searching for cards:",
        error
      );

      quickAddMessage.textContent =
        error.message ||
        "There was a problem searching for cards.";

      quickAddMessage.className =
        "connection-error";
    }
  }
);


/*
 * Display matching cards.
 */
function displayQuickAddResults(cards) {
  cardSearchResults.innerHTML = "";

  if (cards.length === 0) {
    quickAddMessage.textContent =
      "No matching cards were found.";

    quickAddMessage.className =
      "connection-error";

    return;
  }

  quickAddMessage.textContent =
    `${cards.length} card(s) found.`;

  quickAddMessage.className =
    "connection-success";

  cards.forEach(function(card) {
    const result =
      document.createElement("div");

    result.className =
      "card-search-result";

    result.innerHTML = `
  <div class="card-search-result-left">

    <div class="card-search-result-main">
      <strong>
        ${escapeQuickAddHtml(card.card_number)}
        -
        ${escapeQuickAddHtml(card.card_name)}
      </strong>

      ${
        card.subtitle
          ? `
          <span class="card-search-result-subtitle">
            ${escapeQuickAddHtml(card.subtitle)}
          </span>
          `
          : ""
      }

    </div>

  </div>

  <div class="card-search-result-right">

    <div class="card-search-result-meta">
      <span>${escapeQuickAddHtml(card.card_type || "Unknown type")}</span>
      <span>${escapeQuickAddHtml(card.rarity || "Unknown rarity")}</span>
      ${createQuickAddAspectBadges(card.aspect)}
    </div>

    <button
      type="button"
      class="quick-add-card-button"
    >
      Add
    </button>

  </div>
`;

result.dataset.cardId = String(card.id);
result.dataset.cardType = card.card_type || "";
result.dataset.rarity = card.rarity || "";

const ownershipPanel = document.createElement("div");

ownershipPanel.className = "qa-owned";
ownershipPanel.textContent = "Loading owned quantities...";

result.appendChild(ownershipPanel);

    const addButton =
      result.querySelector(
        ".quick-add-card-button"
      );

    addButton.addEventListener(
      "click",
      function() {
        openAddCardDialog(card);
      }
    );

        cardSearchResults.appendChild(result);
  });

  refreshQuickAddOwnership();
}

/*
 * Create a separate colored badge
 * for each card aspect.
 */
function createQuickAddAspectBadges(aspectValue) {
  if (!aspectValue) {
    return `
      <span class="aspect-badge aspect-none">
        No aspect
      </span>
    `;
  }

  const aspects = String(aspectValue)
    .split(",")
    .map(function(aspect) {
      return aspect.trim();
    })
    .filter(Boolean);

  return aspects
    .map(function(aspect) {
      const aspectClass = aspect
        .toLowerCase()
        .replaceAll(" ", "-");

      return `
        <span
          class="aspect-badge aspect-${escapeQuickAddHtml(
            aspectClass
          )}"
        >
          ${escapeQuickAddHtml(aspect)}
        </span>
      `;
    })
    .join("");
}


/*
 * QUICK ADD - COLLECTION OWNERSHIP
 */

let quickAddOwnershipRequest = 0;

async function refreshQuickAddOwnership() {
  const request = ++quickAddOwnershipRequest;

  const results = Array.from(
    cardSearchResults.querySelectorAll(
      ".card-search-result[data-card-id]"
    )
  );

  if (results.length === 0) {
    return;
  }

  results.forEach(result => {
    result.querySelector(".qa-owned").textContent =
      "Loading owned quantities...";
  });

  try {
    const {
      data: { user },
      error: userError
    } = await supabaseClient.auth.getUser();

    if (userError) {
      throw userError;
    }

    if (!user) {
      throw new Error("Not signed in.");
    }

    const cardIds = results.map(
      result => result.dataset.cardId
    );

    const { data, error } = await supabaseClient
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

    if (error) {
      throw error;
    }

    if (request !== quickAddOwnershipRequest) {
      return;
    }

    const ownedRecords = new Map(
      (data || []).map(record => [
        String(record.card_id),
        record
      ])
    );

    results.forEach(result => {
      if (!cardSearchResults.contains(result)) {
        return;
      }

      const cardId = result.dataset.cardId;

      const owned = ownedRecords.get(cardId) || {};

      displayQuickAddOwnership(
        result,
        owned
      );
    });

  } catch (error) {
    if (request !== quickAddOwnershipRequest) {
      return;
    }

    console.error(
      "Error loading owned quantities:",
      error
    );

    results.forEach(result => {
      result.querySelector(".qa-owned").textContent =
        "Owned quantities unavailable.";
    });
  }
}


/*
 * Display owned, queued and goal quantities.
 */

function displayQuickAddOwnership(result, owned) {

  const variants = [
    { key: "normal", label: "Normal" },
    { key: "foil", label: "Foil" },
    { key: "hyperspace", label: "Hyperspace" },
    { key: "hyperspace_foil", label: "HS Foil" },
    { key: "prestige", label: "Prestige" }
  ];

  const getQty = value =>
    Math.max(0, Math.floor(Number(value) || 0));

  const queued = {};

  variants.forEach(variant => {
    queued[variant.key] = 0;
  });

  queuedCards.forEach(entry => {
    if (
      String(entry.card.id) ===
        result.dataset.cardId &&
      Object.hasOwn(queued, entry.variant)
    ) {
      queued[entry.variant] += getQty(entry.quantity);
    }
  });

  const totalOwned = variants.reduce(
    (total, variant) =>
      total + getQty(owned[variant.key]),
    0
  );

  const totalQueued = variants.reduce(
    (total, variant) =>
      total + queued[variant.key],
    0
  );

  const cardType =
    result.dataset.cardType.trim().toLowerCase();

  const rarity =
    result.dataset.rarity.trim().toLowerCase();

  const category =
    cardType === "leader" || cardType === "base"
      ? cardType
      : rarity;

  const goals =
    typeof window.getCollectorGoals === "function"
      ? window.getCollectorGoals()
      : {};

  const cardGoals = goals[category] || {};

  const goalLabels = [];
  let remainingTotal = 0;
  let activeGoals = 0;

  const goalOptions = [
    { key: "any", label: "Any Variant" },
    ...variants
  ];

  goalOptions.forEach(variant => {

    const target = getQty(cardGoals[variant.key]);

    if (!target) {
      return;
    }

    activeGoals++;

    const current =
      variant.key === "any"
        ? totalOwned + totalQueued
        : getQty(owned[variant.key]) +
          queued[variant.key];

    const remaining =
      Math.max(0, target - current);

    remainingTotal += remaining;

    goalLabels.push(`
      <span class="${
        remaining === 0
          ? "qa-goal-complete"
          : "qa-goal-needed"
      }">
        ${variant.label}: 
        ${
          remaining === 0
            ? "Goal reached"
            : `${remaining} needed`
        }
      </span>
    `);
  });

  result.querySelector(".qa-owned").innerHTML = `

    <div class="qa-owned-heading">

      <strong>
        Owned: ${totalOwned}
      </strong>

      <span>
        Queued: ${totalQueued}
      </span>

    </div>

    <div class="qa-owned-grid">

      ${variants.map(variant => `

        <div class="qa-variant">
          <span>${variant.label}</span>

          <strong>
            ${getQty(owned[variant.key])}
          </strong>

          ${
            queued[variant.key] > 0
              ? `<small>+${queued[variant.key]} queued</small>`
              : ""
          }

        </div>

      `).join("")}

    </div>

    <div class="qa-goals">

      ${
        activeGoals === 0
          ? `<span>No Collector Goal configured</span>`
          : remainingTotal === 0
            ? `<span class="qa-goal-complete">
                ${
                  totalQueued > 0
                    ? "Collector Goals reached including queue"
                    : "Collector Goals reached"
                }
              </span>`
            : goalLabels.join("")
      }

    </div>
  `;
}

window.addEventListener(
  "swu-collector-goals-changed",
  refreshQuickAddOwnership
);
