(function () {

  const rankName = document.getElementById(
    "collectorRankName"
  );

  const insignia = document.getElementById(
    "collectorRankInsignia"
  );

  const prestigeLevel = document.getElementById(
    "collectorPrestigeLevel"
  );

  const totalXp = document.getElementById(
    "collectorTotalXp"
  );

  const nextRank = document.getElementById(
    "collectorNextRank"
  );

  const nextRankXp = document.getElementById(
    "collectorNextRankXp"
  );

  const xpRemaining = document.getElementById(
    "collectorXpRemaining"
  );

  const xpPercent = document.getElementById(
    "collectorXpPercent"
  );

  const xpProgress = document.getElementById(
    "collectorXpProgress"
  );

  const xpTrack = document.getElementById(
    "collectorXpTrack"
  );

  const rankMessage = document.getElementById(
    "collectorRankMessage"
  );

  if (!rankName) {
    return;
  }

  let activeUserId;
  let requestVersion = 0;


  /*
   * Format XP numbers.
   */
  function formatXp(value) {
    return Number(value || 0).toLocaleString("en-US");
  }


  /*
   * Convert Prestige levels to Roman numerals.
   */
  function toRoman(value) {

    let number = Number(value);

    if (number < 1 || number > 3999) {
      return String(number);
    }

    const symbols = [
      [1000, "M"],
      [900, "CM"],
      [500, "D"],
      [400, "CD"],
      [100, "C"],
      [90, "XC"],
      [50, "L"],
      [40, "XL"],
      [10, "X"],
      [9, "IX"],
      [5, "V"],
      [4, "IV"],
      [1, "I"]
    ];

    let result = "";

    for (const [amount, symbol] of symbols) {

      while (number >= amount) {
        result += symbol;
        number -= amount;
      }

    }

    return result;
  }


  /*
   * Generate the custom rank insignia.
   */
  function displayRankInsignia(level, title) {

    insignia.innerHTML = "";

    const tileCount = Math.max(
      1,
      Math.min(10, Number(level) || 1)
    );

    insignia.setAttribute(
      "aria-label",
      title + " insignia"
    );

    for (let index = 0; index < tileCount; index++) {

      const tile = document.createElement("span");

      tile.className = "collector-rank-tile";

      if (level === 1) {

        tile.classList.add("rank-tile-grey");

      } else if (level === 10) {

        tile.classList.add(
          index % 2 === 0
            ? "rank-tile-gold"
            : "rank-tile-blue"
        );

      } else if (level >= 7 && index >= 5) {

        tile.classList.add("rank-tile-red");

      } else {

        tile.classList.add("rank-tile-blue");

      }

      insignia.appendChild(tile);

    }
  }


  /*
   * Clear previous personnel information.
   */
  function clearRankDisplay() {

    rankName.textContent =
      "Loading personnel record...";

    insignia.innerHTML = "";

    prestigeLevel.hidden = true;
    prestigeLevel.textContent = "";

    totalXp.textContent = "—";
    nextRank.textContent = "—";
    nextRankXp.textContent = "";

    xpRemaining.textContent = "Loading XP...";
    xpPercent.textContent = "—";

    xpProgress.style.width = "0%";
    xpTrack.setAttribute("aria-valuenow", "0");

    rankMessage.textContent = "";
  }


  /*
   * Load the collector profile and rank.
   */
  window.refreshCollectorRank = async function () {

    const userId = activeUserId;

    if (!userId) {
      return;
    }

    const version = ++requestVersion;

    try {

      const [
        profileResult,
        rankResult
      ] = await Promise.all([

        supabaseClient
          .from("collector_profiles")
          .select("first_name, last_name")
          .eq("user_id", userId)
          .maybeSingle(),

        supabaseClient.rpc(
          "get_collector_rank"
        )

      ]);

      if (
        userId !== activeUserId ||
        version !== requestVersion
      ) {
        return;
      }

      if (profileResult.error) {
        throw profileResult.error;
      }

      if (rankResult.error) {
        throw rankResult.error;
      }

      const profile = profileResult.data;

      const rank = Array.isArray(rankResult.data)
        ? rankResult.data[0]
        : rankResult.data;

      if (!rank) {
        throw new Error(
          "No collector rank was returned."
        );
      }

      const lastName =
        profile?.last_name?.trim() || "";

      rankName.textContent =
        lastName
          ? `${rank.rank_name} ${lastName}`
          : rank.rank_name;

      displayRankInsignia(
        Number(rank.rank_level),
        rank.rank_name
      );

      const prestige = Number(
        rank.prestige_level || 0
      );

      prestigeLevel.hidden = prestige === 0;

      prestigeLevel.textContent =
        prestige > 0
          ? `PRESTIGE ${toRoman(prestige)}`
          : "";

      totalXp.textContent =
        formatXp(rank.total_xp);

      nextRank.textContent =
        String(rank.next_rank_name || "")
          .replace(
            /Prestige (\d+)$/,
            function (match, level) {
              return `Prestige ${toRoman(level)}`;
            }
          );

      nextRankXp.textContent =
        `${formatXp(rank.next_rank_xp)} XP`;

      xpRemaining.textContent =
        `${formatXp(rank.xp_to_next)} XP until promotion`;

      const progress = Math.max(
        0,
        Math.min(
          100,
          Number(rank.rank_progress) || 0
        )
      );

      xpPercent.textContent =
        `${Number(progress.toFixed(1))}%`;

      xpProgress.style.width =
        `${progress}%`;

      xpTrack.setAttribute(
        "aria-valuenow",
        String(progress)
      );

      rankMessage.className = "";

      rankMessage.textContent =
        lastName
          ? ""
          : "Enter your name in Settings to complete your personnel record.";

    } catch (error) {

      if (
        userId !== activeUserId ||
        version !== requestVersion
      ) {
        return;
      }

      console.error(
        "Error loading collector rank:",
        error
      );

      rankMessage.textContent =
        "Unable to load the personnel record.";

      rankMessage.className =
        "connection-error";

    }
  };


  /*
   * Refresh when the collector saves their name.
   */
  document.addEventListener(
    "collector-profile-updated",
    function () {
      window.refreshCollectorRank();
    }
  );


  /*
   * Refresh when the authenticated user changes.
   */
  supabaseClient.auth.onAuthStateChange(
    function (event, session) {

      const userId =
        session?.user?.id || null;

      if (userId === activeUserId) {
        return;
      }

      activeUserId = userId;
      requestVersion++;

      clearRankDisplay();

      if (userId) {

        setTimeout(function () {

          window.refreshCollectorRank();

        }, 0);

      }

    }
  );

})();