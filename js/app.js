const SUPABASE_URL =
  "https://wpcbssufivtzoeplcluw.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_3SU-rHXNXxqRSMkGLbId3Q_DpOjW7_i";

const supabaseClient = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// Test the Supabase connection
async function testSupabaseConnection() {
  const statusElement = document.getElementById(
    "connection-status"
  );

  try {
    const { error } =
      await supabaseClient.auth.getSession();

    if (error) {
      throw error;
    }

    statusElement.textContent = "Database connected";
    statusElement.className = "connection-success";
  } catch (error) {
    statusElement.textContent =
      "Database connection failed";

    statusElement.className = "connection-error";

    console.error(
      "Supabase connection error:",
      error.message
    );
  }
}

testSupabaseConnection();

/*
 * Load all available card sets from Supabase
 * and populate the application's set selectors.
 */
async function loadAvailableSets() {
  const globalSetSelector =
    document.getElementById("collection-set");

  const quickAddSetSelector =
    document.getElementById("card-set");

  if (!globalSetSelector) {
    return;
  }

  const previousGlobalValue =
    globalSetSelector.value;

  const previousQuickAddValue =
    quickAddSetSelector?.value || "";

  try {
    const {
      data: sets,
      error
    } = await supabaseClient
      .from("sets")
      .select(`
        set_code,
        set_name,
        release_date
      `)
      .order("release_date", {
        ascending: true,
        nullsFirst: false
      });

    if (error) {
      throw error;
    }

    const availableSets = sets || [];

    const setOptions = availableSets
      .map(function(set) {
        return `
          <option value="${escapeSetHtml(set.set_code)}">
            ${escapeSetHtml(set.set_name)}
          </option>
        `;
      })
      .join("");

    globalSetSelector.innerHTML = `
      <option value="">
        Choose a set...
      </option>

      ${setOptions}
    `;

    if (quickAddSetSelector) {
      quickAddSetSelector.innerHTML = `
        <option value="">
          Choose a set...
        </option>

        ${setOptions}
      `;
    }

    const globalValueExists =
      availableSets.some(function(set) {
        return set.set_code ===
          previousGlobalValue;
      });

    if (globalValueExists) {
      globalSetSelector.value =
        previousGlobalValue;
    }

    const quickAddValueExists =
      availableSets.some(function(set) {
        return set.set_code ===
          previousQuickAddValue;
      });

    if (
      quickAddSetSelector &&
      quickAddValueExists
    ) {
      quickAddSetSelector.value =
        previousQuickAddValue;
    }

    window.availableCardSets =
      availableSets;

    window.dispatchEvent(
      new CustomEvent("swu-sets-loaded", {
        detail: {
          sets: availableSets
        }
      })
    );

  } catch (error) {
    console.error(
      "Error loading card sets:",
      error
    );
  }
}


/*
 * Safely insert set information into HTML.
 */
function escapeSetHtml(value) {
  const temporaryElement =
    document.createElement("div");

  temporaryElement.textContent =
    value === null ||
    value === undefined
      ? ""
      : String(value);

  return temporaryElement.innerHTML;
}

loadAvailableSets();