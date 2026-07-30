/*
 * Open the Add Card dialog.
 */
function openAddCardDialog(card) {
  selectedCard = card;

  dialogCardDetails.innerHTML = `
    <div class="dialog-card-number">
      Card #${escapeQuickAddHtml(card.card_number)}
    </div>

    <div class="dialog-card-name">
      ${escapeQuickAddHtml(card.card_name)}
    </div>

    ${
      card.subtitle
        ? `
          <div class="dialog-card-subtitle">
            ${escapeQuickAddHtml(card.subtitle)}
          </div>
        `
        : ""
    }

    <div class="dialog-card-meta">
      <span>
        ${escapeQuickAddHtml(card.rarity || "Unknown rarity")}
      </span>

      <span>
        ${escapeQuickAddHtml(card.card_type || "Unknown type")}
      </span>

      ${
        card.cost !== null &&
        card.cost !== undefined
          ? `
            <span>
              Cost ${escapeQuickAddHtml(card.cost)}
            </span>
          `
          : ""
      }
    </div>

    <div class="dialog-card-aspect">
      ${escapeQuickAddHtml(card.aspect || "No aspect")}
    </div>
  `;

  dialogCardVariant.value = "normal";
  dialogCardQuantity.value = 1;

  addCardDialog.showModal();
}


/*
 * Close the Add Card dialog.
 */
cancelAddCard.addEventListener(
  "click",
  function() {
    closeAddCardDialog();
  }
);


/*
 * Add the selected card to the queue.
 */
confirmAddCard.addEventListener(
  "click",
  function() {
    if (!selectedCard) {
      quickAddMessage.textContent =
        "Select a card first.";

      quickAddMessage.className =
        "connection-error";

      return;
    }

    const selectedVariant =
      dialogCardVariant.value;

    const selectedQuantity =
      Number(dialogCardQuantity.value);

    const allowedVariants = [
      "normal",
      "foil",
      "hyperspace",
      "hyperspace_foil",
      "prestige"
    ];

    if (
      !allowedVariants.includes(
        selectedVariant
      )
    ) {
      quickAddMessage.textContent =
        "Select a valid card variant.";

      quickAddMessage.className =
        "connection-error";

      return;
    }

    if (
      !Number.isInteger(selectedQuantity) ||
      selectedQuantity < 1
    ) {
      quickAddMessage.textContent =
        "Quantity must be a whole number of at least 1.";

      quickAddMessage.className =
        "connection-error";

      return;
    }

    const matchingQueueEntry =
      queuedCards.find(function(queuedCard) {
        return (
          queuedCard.card.id === selectedCard.id &&
          queuedCard.variant === selectedVariant
        );
      });

    if (matchingQueueEntry) {
      matchingQueueEntry.quantity +=
        selectedQuantity;
    } else {
      queuedCards.push({
        card: selectedCard,
        variant: selectedVariant,
        quantity: selectedQuantity
      });
    }

    const addedCardName =
      selectedCard.card_name;

    const variantName =
      formatVariantName(selectedVariant);

    closeAddCardDialog();

    displayQuickAddQueue();

    quickAddMessage.textContent =
      `${selectedQuantity} ${variantName} ` +
      `${selectedQuantity === 1 ? "copy" : "copies"} ` +
      `of ${addedCardName} added to the queue.`;

    quickAddMessage.className =
      "connection-success";

    cardSearchInput.value = "";
    cardSearchResults.innerHTML = "";
    cardSearchInput.focus();
  }
);


/*
 * Close and reset the dialog.
 */
function closeAddCardDialog() {
  addCardDialog.close();
  selectedCard = null;
  dialogCardQuantity.value = 1;
  dialogCardVariant.value = "normal";
}