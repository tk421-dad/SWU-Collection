const dashboardSetCompletion =
  document.getElementById(
    "dashboard-set-completion"
  );

const dashboardCompletionText =
  document.getElementById(
    "dashboard-completion-text"
  );

const dashboardMissingCards =
  document.getElementById(
    "dashboard-missing-cards"
  );

const dashboardMessage =
  document.getElementById(
    "dashboard-message"
  );

const dashboardSetSelector =
  document.getElementById(
    "collection-set"
  );

const recentAdditionsList =
  document.getElementById(
    "recent-additions-list"
  );


/*
 * Load the latest Quick Add actions
 * for the selected set.
 */
async function loadRecentAdditions(
  userId,
  setCode
) {
  recentAdditionsList.innerHTML = `
    <p class="recent-additions-empty">
      Loading recent additions...
    </p>
  `;

  const {
    data: activities,
    error
  } = await supabaseClient
    .from("collection_activity")
    .select(`
      id,
      card_number,
      card_name,
      subtitle,
      variant,
      quantity,
      xp_earned,
      created_at
    `)
    .eq("user_id", userId)
    .eq("set_code", setCode)
    .order("created_at", {
      ascending: false
    })
    .limit(5);

  if (error) {
    throw error;
  }

  displayRecentAdditions(
    activities || []
  );
}


/*
 * Display recent activity entries.
 */
function displayRecentAdditions(activities) {
  if (activities.length === 0) {
    recentAdditionsList.innerHTML = `
      <p class="recent-additions-empty">
        No recent additions for this set.
      </p>
    `;

    return;
  }

  recentAdditionsList.innerHTML =
    activities
      .map(function(activity) {
        const formattedVariant =
          formatDashboardVariant(
            activity.variant
          );

        const formattedDate =
          formatActivityDate(
            activity.created_at
          );

        const subtitle =
          activity.subtitle
            ? `
              <span class="recent-addition-subtitle">
                ${escapeDashboardHtml(
                  activity.subtitle
                )}
              </span>
            `
            : "";

        return `
          <article class="recent-addition-item">

            <div class="recent-addition-card">
              <span class="recent-addition-number">
                #${escapeDashboardHtml(
                  activity.card_number
                )}
              </span>

              <div>
                <strong>
                  ${escapeDashboardHtml(
                    activity.card_name
                  )}
                </strong>

                ${subtitle}
              </div>
            </div>

            <div class="recent-addition-details">

  <span>
    +${activity.quantity}
    ${escapeDashboardHtml(
      formattedVariant
    )}
  </span>

  ${
    activity.xp_earned != null
      ? `
        <span class="recent-addition-xp ${
          Number(activity.xp_earned) > 0
            ? "xp-earned"
            : "xp-zero"
        }">
          +${Number(activity.xp_earned)} XP
        </span>
      `
      : ""
  }

  <time>
    ${escapeDashboardHtml(
      formattedDate
    )}
  </time>

</div>

          </article>
        `;
      })
      .join("");
}


/*
 * Reset the Recent Additions area.
 */
function resetRecentAdditions() {
  recentAdditionsList.innerHTML = `
    <p class="recent-additions-empty">
      Choose a set above to view recent additions.
    </p>
  `;
}


/*
 * Format a database variant name.
 */
function formatDashboardVariant(variant) {
  return String(variant || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, function(letter) {
      return letter.toUpperCase();
    });
}


/*
 * Format an activity date and time.
 */
function formatActivityDate(dateValue) {
  if (!dateValue) {
    return "";
  }

  const activityDate = new Date(dateValue);
  const now = new Date();

  const seconds =
    Math.floor(
      (now - activityDate) / 1000
    );

  if (seconds < 60) {
    return "Just now";
  }

  const minutes =
    Math.floor(seconds / 60);

  if (minutes < 60) {
    return minutes === 1
      ? "1 minute ago"
      : `${minutes} minutes ago`;
  }

  const hours =
    Math.floor(minutes / 60);

  if (hours < 24) {
    return hours === 1
      ? "1 hour ago"
      : `${hours} hours ago`;
  }

  const days =
    Math.floor(hours / 24);

  if (days === 1) {
    return "Yesterday";
  }

  if (days < 7) {
    return `${days} days ago`;
  }

  return activityDate.toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric"
    }
  );
}


/*
 * Safely display database content.
 */
function escapeDashboardHtml(value) {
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
 * Load dashboard information for
 * the currently selected set.
 */
async function loadDashboard() {
  if (typeof window.refreshCollectorRank === "function") {
  window.refreshCollectorRank();
}
  const selectedSetCode =
    dashboardSetSelector.value;

  if (!selectedSetCode) {
    resetDashboard();

    dashboardMessage.textContent =
      "Choose a set above to view your dashboard.";

    return;
  }

  dashboardMessage.textContent =
    "Loading dashboard...";

  try {
    const {
      data: { user },
      error: userError
    } = await supabaseClient.auth.getUser();

    if (userError) {
      throw userError;
    }

    if (!user) {
      resetDashboard();

      dashboardMessage.textContent =
        "Sign in to view your dashboard.";

      return;
    }

    /*
     * Load every card belonging to
     * the selected set.
     */
    const {
      data: cards,
      error: cardsError
    } = await supabaseClient
      .from("cards")
      .select(`
  id,
  rarity,
  card_type
`)
      .eq("set_code", selectedSetCode);

    if (cardsError) {
      throw cardsError;
    }

    const setCards = cards || [];

    /*
     * If the set has no cards,
     * display an empty dashboard.
     */
    if (setCards.length === 0) {
      resetDashboard();

      dashboardMessage.textContent =
        "No cards were found for this set.";

      return;
    }

    const cardIds = setCards.map(
      function(card) {
        return card.id;
      }
    );

    /*
     * Load this user's collection records
     * for cards in the selected set.
     */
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

    const records =
      collectionRecords || [];

    let collectedCards = 0;

const collectorGoals =
  typeof window.getCollectorGoals === "function"
    ? window.getCollectorGoals()
    : {};

setCards.forEach(function(card) {
  const record =
    records.find(function(item) {
      return String(item.card_id) ===
        String(card.id);
    });

  const cardTotal =
    Number(record?.normal || 0) +
    Number(record?.foil || 0) +
    Number(record?.hyperspace || 0) +
    Number(record?.hyperspace_foil || 0) +
    Number(record?.prestige || 0);

  const cardType = String(
    card.card_type || ""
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
    if (cardTotal > 0) {
      collectedCards += 1;
    }

    return;
  }

  const rarity = String(
    card.rarity || ""
  )
    .trim()
    .toLowerCase();

  const anyGoal = Number(
    collectorGoals?.[rarity]?.any || 0
  );

  /*
   * If this rarity has an Any goal,
   * the total copies must reach it.
   */
  if (anyGoal > 0) {
    if (cardTotal >= anyGoal) {
      collectedCards += 1;
    }

    return;
  }

  /*
   * No Any goal configured:
   * fall back to owning one copy.
   */
  if (cardTotal > 0) {
    collectedCards += 1;
  }
});

    const totalCards =
      setCards.length;

    const missingCards =
      Math.max(
        0,
        totalCards - collectedCards
      );

    const completionPercentage =
      totalCards > 0
        ? Math.round(
            collectedCards /
            totalCards *
            100
          )
        : 0;

    dashboardSetCompletion.textContent =
      `${completionPercentage}%`;

    dashboardMissingCards.textContent =
      missingCards;

    dashboardCompletionText.textContent =
      `${collectedCards} of ${totalCards} cards`;

    const selectedSetName =
      dashboardSetSelector.options[
        dashboardSetSelector.selectedIndex
      ]?.textContent.trim();

    await loadRecentAdditions(
      user.id,
      selectedSetCode
    );

    dashboardMessage.textContent =
      `${selectedSetName} dashboard updated.`;

  } catch (error) {
    console.error(
      "Error loading dashboard:",
      error
    );

    resetDashboard();

    dashboardMessage.textContent =
      error.message ||
      "The dashboard could not be loaded.";
  }
}


/*
 * Reset all dashboard values.
 */
function resetDashboard() {
  dashboardSetCompletion.textContent = "0%";
  dashboardMissingCards.textContent = "0";

  dashboardCompletionText.textContent =
    "Choose a set above";

  resetRecentAdditions();
}


/*
 * Reload the dashboard when the
 * global Current Set changes.
 */
dashboardSetSelector.addEventListener(
  "change",
  loadDashboard
);


/*
 * Load the dashboard after login,
 * logout, or session restoration.
 */
supabaseClient.auth.onAuthStateChange(
  function() {
    loadDashboard();
  }
);


/*
 * Initial dashboard setup.
 */
loadDashboard();