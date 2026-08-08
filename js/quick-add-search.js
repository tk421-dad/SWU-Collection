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