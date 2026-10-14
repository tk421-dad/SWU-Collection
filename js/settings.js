const defaultSetSelector =
  document.getElementById("default-set");

const saveDefaultSetButton =
  document.getElementById("save-default-set");

const defaultSetMessage =
  document.getElementById("default-set-message");

const defaultSetStorageKey =
  "swu-default-set";


/*
 * Fill the Settings dropdown with
 * the same sets loaded from Supabase.
 */
function populateDefaultSetOptions(sets) {
  if (!defaultSetSelector) {
    return;
  }

  const savedDefaultSet =
    localStorage.getItem(
      defaultSetStorageKey
    ) || "";

  defaultSetSelector.innerHTML = `
    <option value="">
      No default set
    </option>
  `;

  sets.forEach(function(set) {
    const option =
      document.createElement("option");

    option.value = set.set_code;
    option.textContent = set.set_name;

    defaultSetSelector.appendChild(option);
  });

  const savedSetExists =
    sets.some(function(set) {
      return set.set_code === savedDefaultSet;
    });

  if (savedSetExists) {
    defaultSetSelector.value =
      savedDefaultSet;
  }
}


/*
 * Save the selected default set.
 */
saveDefaultSetButton.addEventListener(
  "click",
  function() {
    const selectedDefaultSet =
      defaultSetSelector.value;

    if (selectedDefaultSet) {
      localStorage.setItem(
        defaultSetStorageKey,
        selectedDefaultSet
      );

      const selectedSetName =
        defaultSetSelector.options[
          defaultSetSelector.selectedIndex
        ].textContent.trim();

      defaultSetMessage.textContent =
        `${selectedSetName} is now your default set.`;

      defaultSetMessage.className =
        "connection-success";
    } else {
      localStorage.removeItem(
        defaultSetStorageKey
      );

      defaultSetMessage.textContent =
        "Your default set was removed.";

      defaultSetMessage.className =
        "connection-success";
    }
  }
);

/*
 * Populate the Default Set dropdown
 * when app.js finishes loading sets.
 */
window.addEventListener(
  "swu-sets-loaded",
  function(event) {
    populateDefaultSetOptions(
      event.detail?.sets || []
    );
  }
);


/*
 * If app.js already loaded the sets before
 * settings.js was ready, use that list now.
 */
if (
  Array.isArray(window.availableCardSets) &&
  window.availableCardSets.length > 0
) {
  populateDefaultSetOptions(
    window.availableCardSets
  );
}

/*
 * =========================================
 * Collector Goals
 * =========================================
 */

const collectorGoalInputs = {
  common: {
  any: document.getElementById(
    "goal-common-any"
  ),
  normal: document.getElementById(
    "goal-common-normal"
  ),
    foil: document.getElementById(
      "goal-common-foil"
    ),
    hyperspace: document.getElementById(
      "goal-common-hyperspace"
    ),
    hyperspace_foil: document.getElementById(
      "goal-common-hyperspace-foil"
    ),
    prestige: document.getElementById(
      "goal-common-prestige"
    )
  },

  uncommon: {
  any: document.getElementById(
    "goal-uncommon-any"
  ),
    normal: document.getElementById(
      "goal-uncommon-normal"
    ),
    foil: document.getElementById(
      "goal-uncommon-foil"
    ),
    hyperspace: document.getElementById(
      "goal-uncommon-hyperspace"
    ),
    hyperspace_foil: document.getElementById(
      "goal-uncommon-hyperspace-foil"
    ),
    prestige: document.getElementById(
      "goal-uncommon-prestige"
    )
  },

  rare: {
  any: document.getElementById(
    "goal-rare-any"
  ),
  normal: document.getElementById(
    "goal-rare-normal"
  ),
    foil: document.getElementById(
      "goal-rare-foil"
    ),
    hyperspace: document.getElementById(
      "goal-rare-hyperspace"
    ),
    hyperspace_foil: document.getElementById(
      "goal-rare-hyperspace-foil"
    ),
    prestige: document.getElementById(
      "goal-rare-prestige"
    )
  },

  legendary: {
  any: document.getElementById(
    "goal-legendary-any"
  ),
    normal: document.getElementById(
      "goal-legendary-normal"
    ),
    foil: document.getElementById(
      "goal-legendary-foil"
    ),
    hyperspace: document.getElementById(
      "goal-legendary-hyperspace"
    ),
    hyperspace_foil: document.getElementById(
      "goal-legendary-hyperspace-foil"
    ),
        prestige: document.getElementById(
      "goal-legendary-prestige"
    )
  },

  special: {
    any: document.getElementById(
      "goal-special-any"
    ),
    normal: document.getElementById(
      "goal-special-normal"
    ),
    foil: document.getElementById(
      "goal-special-foil"
    ),
    hyperspace: document.getElementById(
      "goal-special-hyperspace"
    ),
    hyperspace_foil: document.getElementById(
      "goal-special-hyperspace-foil"
    ),
    prestige: document.getElementById(
      "goal-special-prestige"
    )
  }
};

const goalLeaderNormal =
  document.getElementById(
    "goal-leader-normal"
  );

const goalLeaderHyperspace =
  document.getElementById(
    "goal-leader-hyperspace"
  );

const goalBaseNormal =
  document.getElementById(
    "goal-base-normal"
  );

const goalBaseHyperspace =
  document.getElementById(
    "goal-base-hyperspace"
  );

 

const saveCollectorGoalsButton =
  document.getElementById(
    "save-collector-goals"
  );

const collectorGoalsMessage =
  document.getElementById(
    "collector-goals-message"
  );

  


/*
 * Convert a rarity and variant into
 * its user_settings column name.
 */
function getCollectorGoalColumn(
  rarity,
  variant
) {
  return `goal_${rarity}_${variant}`;
}


/*
 * Keep collector goal values inside
 * the allowed 0 to 99 range.
 */
function getCollectorGoalValue(input) {
  const value = Number(input.value);

  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(
    99,
    Math.max(
      0,
      Math.floor(value)
    )
  );
}


/*
 * Load the signed-in user's collector
 * goals from Supabase.
 */
async function loadCollectorGoals() {
  try {
    const {
      data: { user },
      error: userError
    } =
      await supabaseClient.auth.getUser();

    if (userError) {
      throw userError;
    }

    if (!user) {
      return;
    }

    const {
      data: settings,
      error: settingsError
    } = await supabaseClient
      .from("user_settings")
      .select(`
  goal_common_any,
  goal_common_normal,
  goal_common_foil,
  goal_common_hyperspace,
  goal_common_hyperspace_foil,
  goal_common_prestige,

  goal_uncommon_any,
  goal_uncommon_normal,
  goal_uncommon_foil,
  goal_uncommon_hyperspace,
  goal_uncommon_hyperspace_foil,
  goal_uncommon_prestige,

  goal_rare_any,
  goal_rare_normal,
  goal_rare_foil,
  goal_rare_hyperspace,
  goal_rare_hyperspace_foil,
  goal_rare_prestige,

  goal_legendary_any,
  goal_legendary_normal,
  goal_legendary_foil,
  goal_legendary_hyperspace,
  goal_legendary_hyperspace_foil,
  goal_legendary_prestige,

  goal_special_any,
goal_special_normal,
goal_special_foil,
goal_special_hyperspace,
goal_special_hyperspace_foil,
goal_special_prestige,

  goal_leader_normal,
  goal_leader_hyperspace,
  goal_base_normal,
  goal_base_hyperspace
`)
      .eq("user_id", user.id)
      .maybeSingle();

    if (settingsError) {
      throw settingsError;
    }

    /*
     * A new user may not have a
     * settings record yet.
     */
    if (!settings) {
      return;
    }

    Object.entries(
      collectorGoalInputs
    ).forEach(function(
      [rarity, variants]
    ) {
      Object.entries(
        variants
      ).forEach(function(
        [variant, input]
      ) {
        const column =
          getCollectorGoalColumn(
            rarity,
            variant
          );

        input.value =
          settings[column] ?? 0;
      });
    });

    goalLeaderNormal.value =
      settings.goal_leader_normal ?? 1;

    goalLeaderHyperspace.value =
      settings.goal_leader_hyperspace ?? 1;

    goalBaseNormal.value =
      settings.goal_base_normal ?? 1;

    goalBaseHyperspace.value =
      settings.goal_base_hyperspace ?? 1;

      window.dispatchEvent(
  new CustomEvent(
    "swu-collector-goals-changed"
  )
);

  } catch (error) {
    console.error(
      "Error loading collector goals:",
      error
    );

    collectorGoalsMessage.textContent =
      "Collector goals could not be loaded.";

    collectorGoalsMessage.className =
      "connection-error";
  }
}


/*
 * Build the database values from
 * the Collector Goals form.
 */
function buildCollectorGoalsRecord() {
  const collectorGoals = {};

  Object.entries(
    collectorGoalInputs
  ).forEach(function(
    [rarity, variants]
  ) {
    Object.entries(
      variants
    ).forEach(function(
      [variant, input]
    ) {
      const column =
        getCollectorGoalColumn(
          rarity,
          variant
        );

      collectorGoals[column] =
        getCollectorGoalValue(input);
    });
  });

  collectorGoals.goal_leader_normal =
    getCollectorGoalValue(
      goalLeaderNormal
    );

  collectorGoals.goal_leader_hyperspace =
    getCollectorGoalValue(
      goalLeaderHyperspace
    );

  collectorGoals.goal_base_normal =
    getCollectorGoalValue(
      goalBaseNormal
    );

  collectorGoals.goal_base_hyperspace =
    getCollectorGoalValue(
      goalBaseHyperspace
    );

  return collectorGoals;
}


/*
 * Save the signed-in user's
 * Collector Goals.
 */
saveCollectorGoalsButton.addEventListener(
  "click",
  async function() {
    saveCollectorGoalsButton.disabled =
      true;

    collectorGoalsMessage.textContent =
      "Saving collector goals...";

    collectorGoalsMessage.className = "";

    try {
      const {
        data: { user },
        error: userError
      } =
        await supabaseClient.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error(
          "You must be signed in."
        );
      }

      const collectorGoals =
        buildCollectorGoalsRecord();

      const {
        error: saveError
      } = await supabaseClient
        .from("user_settings")
        .upsert(
          {
            user_id: user.id,
            ...collectorGoals,
            updated_at:
              new Date().toISOString()
          },
          {
            onConflict: "user_id"
          }
        );

      if (saveError) {
        throw saveError;
      }

      collectorGoalsMessage.textContent =
        "Collector goals saved.";

      collectorGoalsMessage.className =
        "connection-success";

        window.dispatchEvent(
  new CustomEvent(
    "swu-collector-goals-changed"
  )
);

    } catch (error) {
      console.error(
        "Error saving collector goals:",
        error
      );

      collectorGoalsMessage.textContent =
        error.message ||
        "Collector goals could not be saved.";

      collectorGoalsMessage.className =
        "connection-error";

    } finally {
      saveCollectorGoalsButton.disabled =
        false;
    }
  }
);


/*
 * Load saved goals when Settings
 * starts.
 */

/*
 * Make the currently saved Collector Goals
 * available to the rest of the application.
 */
window.getCollectorGoals = function() {
  const goals = {};

  Object.entries(
    collectorGoalInputs
  ).forEach(function(
    [rarity, variants]
  ) {
    goals[rarity] = {};

    Object.entries(
      variants
    ).forEach(function(
      [variant, input]
    ) {
      goals[rarity][variant] =
        getCollectorGoalValue(input);
    });
  });

  goals.leader = {
    normal:
      getCollectorGoalValue(
        goalLeaderNormal
      ),

    hyperspace:
      getCollectorGoalValue(
        goalLeaderHyperspace
      )
  };

  goals.base = {
    normal:
      getCollectorGoalValue(
        goalBaseNormal
      ),

    hyperspace:
      getCollectorGoalValue(
        goalBaseHyperspace
      )
  };

  return goals;
};
loadCollectorGoals();