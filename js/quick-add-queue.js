/*
 * Display all cards waiting to be added.
 */
function displayQuickAddQueue() {
  if (
  typeof refreshQuickAddOwnership === "function"
) {
  refreshQuickAddOwnership();
}
  if (queuedCards.length === 0) {
    quickAddQueue.hidden = true;
    quickAddQueueList.innerHTML = "";

    addAllCardsButton.textContent =
      "Add All to Collection";

    return;
  }

  quickAddQueue.hidden = false;

  const totalCopies = queuedCards.reduce(
    function(total, queuedCard) {
      return total + queuedCard.quantity;
    },
    0
  );

  quickAddQueueList.innerHTML = queuedCards
    .map(function(queuedCard, index) {
      return `
        <article class="quick-add-queue-item">
          <div class="quick-add-queue-details">
            <strong>
              #${escapeQuickAddHtml(
                queuedCard.card.card_number
              )}
              ${escapeQuickAddHtml(
                queuedCard.card.card_name
              )}
            </strong>

            ${
              queuedCard.card.subtitle
                ? `
                    <span>
                      ${escapeQuickAddHtml(
                        queuedCard.card.subtitle
                      )}
                    </span>
                  `
                : ""
            }

            <span>
              ${escapeQuickAddHtml(
                formatVariantName(
                  queuedCard.variant
                )
              )}
              × ${queuedCard.quantity}
            </span>
          </div>

          <button
            type="button"
            class="remove-queued-card-button"
            data-queue-index="${index}"
          >
            Remove
          </button>
        </article>
      `;
    })
    .join("");

  addAllCardsButton.textContent =
    `Add All to Collection (${totalCopies})`;
}


/*
 * Remove one entry from the queue.
 */
quickAddQueueList.addEventListener(
  "click",
  function(event) {
    const removeButton = event.target.closest(
      ".remove-queued-card-button"
    );

    if (!removeButton) {
      return;
    }

    const queueIndex = Number(
      removeButton.dataset.queueIndex
    );

    if (
      !Number.isInteger(queueIndex) ||
      !queuedCards[queueIndex]
    ) {
      return;
    }

    queuedCards.splice(queueIndex, 1);

    displayQuickAddQueue();
  }
);


/*
 * Remove every entry from the queue.
 */
clearQueueButton.addEventListener(
  "click",
  function() {
    queuedCards = [];

    displayQuickAddQueue();

    quickAddMessage.textContent =
      "The Quick Add queue was cleared.";

    quickAddMessage.className =
      "connection-success";

    cardSearchInput.focus();
  }
);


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
 * Calculate XP for the three
 * highest-value copies of a card.
 */
function calculateQuickAddCardXp(card, record) {

  const rarity = String(
    card.rarity || ""
  ).trim().toLowerCase();

  let baseXp = 5;

  if (rarity === "rare" || rarity === "special") {
    baseXp = 10;
  }

  if (rarity === "legendary") {
    baseXp = 15;
  }

  const variants = [
    "normal",
    "foil",
    "hyperspace",
    "hyperspace_foil",
    "prestige"
  ];

  const totalOwned = variants.reduce(
    function (total, variant) {

      return total + Math.max(
        0,
        Number(record?.[variant] || 0)
      );

    },
    0
  );

  const prestigeOwned = Math.max(
    0,
    Number(record?.prestige || 0)
  );

  return (
    Math.min(totalOwned, 3) * baseXp
    +
    Math.min(prestigeOwned, 3) * 15
  );
}

/*
 * Save one queued card to the collection.
 */
async function addCardToCollection(
  card,
  variant,
  quantity,
  userId
) {
  const {
    data: existingRecord,
    error: findError
  } = await supabaseClient
    .from("collection")
    .select(`
      id,
      normal,
      foil,
      hyperspace,
      hyperspace_foil,
      prestige
    `)
    .eq("user_id", userId)
    .eq("card_id", card.id)
    .maybeSingle();

  if (findError) {
  throw findError;
}


/*
 * Calculate XP before and after
 * adding the new card copies.
 */
const xpBefore = calculateQuickAddCardXp(
  card,
  existingRecord
);

const updatedQuantities = {
  ...(existingRecord || {})
};

updatedQuantities[variant] =
  Number(updatedQuantities[variant] || 0)
  + Number(quantity);

const xpAfter = calculateQuickAddCardXp(
  card,
  updatedQuantities
);

const xpEarned = Math.max(
  0,
  xpAfter - xpBefore
);


if (existingRecord) {
    const currentQuantity =
      Number(existingRecord[variant] || 0);

    const newQuantity =
      currentQuantity + quantity;

    const {
      error: updateError
    } = await supabaseClient
      .from("collection")
      .update({
        [variant]: newQuantity
      })
      .eq("id", existingRecord.id);

    if (updateError) {
      throw updateError;
    }
  } else {
    const newRecord = {
      user_id: userId,
      card_id: card.id,
      normal: 0,
      foil: 0,
      hyperspace: 0,
      hyperspace_foil: 0,
      prestige: 0
    };

    newRecord[variant] = quantity;

    const {
      error: insertError
    } = await supabaseClient
      .from("collection")
      .insert(newRecord);

    if (insertError) {
      throw insertError;
    }
  }

  /*
   * Record the addition for the
   * Recent Additions dashboard.
   */
  const {
    error: activityError
  } = await supabaseClient
    .from("collection_activity")
    .insert({
      user_id: userId,
      card_id: String(card.id),
      set_code: card.set_code,
      card_number: String(
        card.card_number || ""
      ),
      card_name: card.card_name,
      subtitle: card.subtitle || null,
      variant: variant,
      quantity: quantity,
      xp_earned: xpEarned
    });

  if (activityError) {
    console.error(
      "Unable to record collection activity:",
      activityError
    );
  }
}

/*
 * Save every queued card to the collection.
 */
addAllCardsButton.addEventListener(
  "click",
  async function() {
    if (queuedCards.length === 0) {
      quickAddMessage.textContent =
        "There are no cards waiting to be added.";

      quickAddMessage.className =
        "connection-error";

      return;
    }

    const cardsToAdd = [...queuedCards];

    const totalCopies = cardsToAdd.reduce(
      function(total, queuedCard) {
        return total + queuedCard.quantity;
      },
      0
    );

    let savedEntries = 0;

    addAllCardsButton.disabled = true;
    clearQueueButton.disabled = true;

    quickAddMessage.textContent =
      "Adding cards to your collection...";

    quickAddMessage.className = "";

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
          "You must be signed in to add cards."
        );
      }

      for (
        let index = 0;
        index < cardsToAdd.length;
        index += 1
      ) {
        const queuedCard = cardsToAdd[index];

        addAllCardsButton.textContent =
          `Adding ${index + 1} of ` +
          `${cardsToAdd.length}...`;

        await addCardToCollection(
          queuedCard.card,
          queuedCard.variant,
          queuedCard.quantity,
          user.id
        );

        savedEntries += 1;
      }

      queuedCards = [];

      displayQuickAddQueue();

      quickAddMessage.textContent =
        `${totalCopies} ` +
        `${totalCopies === 1 ? "card was" : "cards were"} ` +
        `added to your collection.`;

      quickAddMessage.className =
        "connection-success";

      /*
       * Refresh Collection, Statistics,
       * Need List, and Dashboard once.
       */
      if (
        typeof loadCollectionCards ===
        "function"
      ) {
        await loadCollectionCards(
          globalSetSelector.value
        );
      }

      if (
        typeof loadDashboard ===
        "function"
      ) {
        await loadDashboard();
      }

      cardSearchInput.focus();
    } catch (error) {
      console.error(
        "Error adding queued cards:",
        error
      );

      /*
       * Remove entries already saved so
       * retrying will not add them twice.
       */
      queuedCards =
        cardsToAdd.slice(savedEntries);

      displayQuickAddQueue();

      if (savedEntries > 0) {
        quickAddMessage.textContent =
          `${savedEntries} queue ` +
          `${savedEntries === 1 ? "entry was" : "entries were"} ` +
          `saved, but the remaining cards could not be added. ` +
          `${error.message || ""}`;
      } else {
        quickAddMessage.textContent =
          error.message ||
          "The queued cards could not be added.";
      }

      quickAddMessage.className =
        "connection-error";
    } finally {
      addAllCardsButton.disabled = false;
      clearQueueButton.disabled = false;

      displayQuickAddQueue();
    }
  }
);