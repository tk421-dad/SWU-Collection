
/* ========================================
   SWU SET COMPLETION
   ======================================== */

(() => {
  "use strict";

  const variants = [
    "normal",
    "foil",
    "hyperspace",
    "hyperspace_foil",
    "prestige"
  ];

  const categories = [
    "leader",
    "base",
    "common",
    "uncommon"
  ];

  const quantity = value =>
    Math.max(0, Math.floor(Number(value) || 0));

  const normalize = value =>
    String(value || "").trim().toLowerCase();

  const goalVariants = category =>
    ["leader", "base"].includes(category)
      ? ["normal", "hyperspace"]
      : ["any", ...variants];

  /* ========================================
     PAGE ELEMENTS
     ======================================== */

  const page = document.getElementById(
    "set-completion-page"
  );

  const list = document.getElementById(
    "set-completion-list"
  );

  const status = document.getElementById(
    "set-completion-status"
  );

  const refresh = document.getElementById(
    "set-completion-refresh"
  );

  if (!page || !list || !status || !refresh) {
    return;
  }

  let generation = 0;

  /* ========================================
     CALCULATE SET COMPLETION
     ======================================== */

  function measure(cards, ownedById, goals) {
    let target = 0;
    let owned = 0;

    for (const card of cards) {
      const type = normalize(card.card_type);

      const category =
        type === "leader" || type === "base"
          ? type
          : normalize(card.rarity);

      if (!categories.includes(category)) {
        continue;
      }

      const record =
        ownedById.get(String(card.id)) || {};

      for (const variant of goalVariants(category)) {
        const required = quantity(
          goals[category]?.[variant]
        );

        if (!required) {
          continue;
        }

        const available =
          variant === "any"
            ? variants.reduce(
                (sum, key) =>
                  sum + quantity(record[key]),
                0
              )
            : quantity(record[variant]);

        target += required;

        owned += Math.min(
          required,
          available
        );
      }
    }

    const percentage =
      target > 0
        ? (owned / target) * 100
        : null;

    const complete =
      target > 0 && owned === target;

    /* Lightsaber colours */

    let colour = "#83909c";

    if (percentage !== null) {
      if (complete) {
        colour = "#35ed68";
      } else if (percentage <= 50) {
        colour = "#ff3636";
      } else if (percentage <= 75) {
        colour = "#ffdb32";
      } else {
        colour = "#399dff";
      }
    }

    const display =
      percentage === null
        ? null
        : complete
          ? 100
          : Math.min(
              99.9,
              Math.floor(percentage * 10) / 10
            );

    return {
      target,
      owned,
      percentage,
      display,
      complete,
      colour
    };
  }

  /* ========================================
     CHECK IF PAGE IS OPEN
     ======================================== */

  function isOpen() {
    return (
      !page.hidden &&
      page.getClientRects().length > 0 &&
      !document.getElementById(
        "signed-in-content"
      )?.hidden
    );
  }

  /* ========================================
     LOAD ALL SUPABASE RECORDS
     ======================================== */

  async function readAll(makeQuery, orderColumn) {
    const rows = [];
    const batch = 500;

    for (let start = 0; ; start += batch) {
      const { data, error } = await makeQuery()
        .order(orderColumn)
        .range(start, start + batch - 1);

      if (error) {
        throw error;
      }

      rows.push(...(data || []));

      if ((data || []).length < batch) {
        return rows;
      }
    }
  }

  /* ========================================
     LOAD COLLECTOR GOALS
     ======================================== */

  async function fetchGoals(userId) {
    const columns = categories.flatMap(
      category =>
        goalVariants(category).map(
          variant =>
            `goal_${category}_${variant}`
        )
    );

    const { data, error } = await supabaseClient
      .from("user_settings")
      .select(columns.join(","))
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      if (
        typeof window.getCollectorGoals !==
        "function"
      ) {
        throw new Error(
          "Collector Goals are not available."
        );
      }

      return window.getCollectorGoals();
    }

    return Object.fromEntries(
      categories.map(category => [
        category,

        Object.fromEntries(
          goalVariants(category).map(variant => [
            variant,

            data[
              `goal_${category}_${variant}`
            ] ??
              (
                ["leader", "base"].includes(category)
                  ? 1
                  : 0
              )
          ])
        )
      ])
    );
  }

  /* ========================================
     GET AVAILABLE SETS
     ======================================== */

  function setsAvailable() {
    if (
      Array.isArray(window.availableCardSets) &&
      window.availableCardSets.length
    ) {
      return window.availableCardSets;
    }

    return Array.from(
      document.querySelectorAll(
        "#collection-set option"
      )
    )
      .filter(option => option.value)
      .map(option => ({
        set_code: option.value,
        set_name: option.textContent.trim()
      }));
  }

  /* ========================================
     GENERATE LIGHTSABERS
     ======================================== */

  function render(sets, cards, records, goals) {
    const bySet = new Map();

    for (const card of cards) {
      const key = String(card.set_code);

      if (!bySet.has(key)) {
        bySet.set(key, []);
      }

      bySet.get(key).push(card);
    }

    const ownedById = new Map(
      records.map(record => [
        String(record.card_id),
        record
      ])
    );

    const fragment =
      document.createDocumentFragment();

    for (const [index, set] of sets.entries()) {
      const setCards =
        bySet.get(String(set.set_code)) || [];

      const result = measure(
        setCards,
        ownedById,
        goals
      );

      const row =
        document.createElement("article");

      row.className = "sc-entry";

      row.style.setProperty(
        "--sc-blade",
        result.colour
      );

      row.style.setProperty(
        "--sc-progress",
        `${result.percentage ?? 0}%`
      );

      row.style.setProperty(
        "--sc-delay",
        `-${(index * 0.47).toFixed(2)}s`
      );

      row.innerHTML = `
        <div class="sc-labels">
          <h3 class="sc-set-name"></h3>

          <strong class="sc-percent"></strong>
        </div>

        <div class="sc-saber">

          <span
            class="sc-hilt"
            aria-hidden="true"
          >
            <span class="sc-grip"></span>
            <span class="sc-led"></span>
            <span class="sc-emitter"></span>
          </span>

          <div class="sc-track">
            <div class="sc-blade"></div>
          </div>

        </div>

        <div class="sc-detail"></div>
      `;

      row.querySelector(
        ".sc-set-name"
      ).textContent =
        set.set_name || set.set_code;

      row.querySelector(
        ".sc-percent"
      ).textContent =
        result.display === null
          ? "—"
          : `${result.display}%`;

      row.querySelector(
        ".sc-detail"
      ).textContent =
        !setCards.length
          ? "No cards in this set yet"
          : !result.target
            ? "No applicable Collector Goals"
            : `${result.owned.toLocaleString()} / ${result.target.toLocaleString()} required copies`;

      const track = row.querySelector(
        ".sc-track"
      );

      if (result.percentage !== null) {
        track.setAttribute(
          "role",
          "progressbar"
        );

        track.setAttribute(
          "aria-label",
          `${set.set_name || set.set_code} completion`
        );

        track.setAttribute(
          "aria-valuemin",
          "0"
        );

        track.setAttribute(
          "aria-valuemax",
          "100"
        );

        track.setAttribute(
          "aria-valuenow",
          String(result.display)
        );
      } else {
        track.setAttribute(
          "aria-hidden",
          "true"
        );
      }

      if (!result.owned) {
        row.classList.add("sc-empty");
      }

      fragment.append(row);
    }

    list.replaceChildren(fragment);
  }

  /* ========================================
     LOAD SET COMPLETION
     ======================================== */

  async function load() {
    if (!isOpen()) {
      return;
    }

    const request = ++generation;

    status.textContent =
      "Loading collection progress...";

    list.replaceChildren();

    refresh.disabled = true;

    try {
      const { data, error } =
        await supabaseClient.auth.getUser();

      if (error) {
        throw error;
      }

      if (!data?.user) {
        throw new Error(
          "Sign in to view your collection."
        );
      }

      const sets = setsAvailable();

      if (!sets.length) {
        if (request === generation) {
          status.textContent =
            "Waiting for your sets to load...";
        }

        return;
      }

      const userId = data.user.id;

      const [cards, records, goals] =
        await Promise.all([

          readAll(
            () =>
              supabaseClient
                .from("cards")
                .select(
                  "id,set_code,card_type,rarity"
                ),
            "id"
          ),

          readAll(
            () =>
              supabaseClient
                .from("collection")
                .select(
                  "card_id," + variants.join(",")
                )
                .eq("user_id", userId),
            "card_id"
          ),

          fetchGoals(userId)
        ]);

      if (
        request !== generation ||
        !isOpen()
      ) {
        return;
      }

      render(
        sets,
        cards,
        records,
        goals
      );

      status.textContent = "";

    } catch (error) {
      if (request !== generation) {
        return;
      }

      console.error(
        "Set Completion:",
        error
      );

      status.textContent =
        "Could not load Set Completion. Please try Refresh.";

    } finally {
      if (request === generation) {
        refresh.disabled = false;
      }
    }
  }

  /* ========================================
     DETECT PAGE NAVIGATION
     ======================================== */

  let previouslyOpen = false;

  function checkVisibility() {
    const open = isOpen();

    if (open && !previouslyOpen) {
      load();
    }

    if (!open && previouslyOpen) {
      generation++;
      list.replaceChildren();
    }

    previouslyOpen = open;
  }

  const observer = new MutationObserver(
    checkVisibility
  );

  observer.observe(page, {
    attributes: true,
    attributeFilter: [
      "class",
      "hidden",
      "style"
    ]
  });

  const signedIn = document.getElementById(
    "signed-in-content"
  );

  if (signedIn) {
    observer.observe(signedIn, {
      attributes: true,
      attributeFilter: [
        "class",
        "hidden",
        "style"
      ]
    });
  }

  /* ========================================
     AUTOMATIC UPDATES
     ======================================== */

  refresh.addEventListener(
    "click",
    load
  );

  window.addEventListener(
    "swu-sets-loaded",
    load
  );

  window.addEventListener(
    "swu-collector-goals-changed",
    load
  );

  window.addEventListener(
    "focus",
    load
  );

  checkVisibility();

})();
