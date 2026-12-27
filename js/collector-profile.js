(function () {

  const profileForm = document.getElementById(
    "collectorProfileForm"
  );

  const firstNameInput = document.getElementById(
    "collectorFirstName"
  );

  const lastNameInput = document.getElementById(
    "collectorLastName"
  );

  const saveButton = document.getElementById(
    "saveCollectorProfileButton"
  );

  const profileMessage = document.getElementById(
    "collectorProfileMessage"
  );

  if (
    !profileForm ||
    !firstNameInput ||
    !lastNameInput ||
    !saveButton ||
    !profileMessage
  ) {
    return;
  }

  let activeUserId;

  function setProfileDisabled(disabled) {
    firstNameInput.disabled = disabled;
    lastNameInput.disabled = disabled;
    saveButton.disabled = disabled;
  }

  /*
   * Load the collector's saved name.
   */
  async function loadCollectorProfile(userId) {

    if (!userId || userId !== activeUserId) {
      return;
    }

    try {

      const {
        data: profile,
        error
      } = await supabaseClient
        .from("collector_profiles")
        .select("first_name, last_name")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (userId !== activeUserId) {
        return;
      }

      firstNameInput.value =
        profile?.first_name || "";

      lastNameInput.value =
        profile?.last_name || "";

      profileMessage.textContent = "";

      setProfileDisabled(false);

    } catch (error) {

      if (userId !== activeUserId) {
        return;
      }

      console.error(
        "Error loading collector profile:",
        error
      );

      profileMessage.textContent =
        "Unable to load your profile. Refresh the page to try again.";

      profileMessage.className =
        "connection-error";
    }
  }

  /*
   * Save the collector's name.
   */
  profileForm.addEventListener(
    "submit",
    async function (event) {

      event.preventDefault();

      const userId = activeUserId;

      if (!userId) {
        return;
      }

      const firstName =
        firstNameInput.value.trim();

      const lastName =
        lastNameInput.value.trim();

      if (!firstName || !lastName) {

        profileMessage.textContent =
          "Please enter your first and last name.";

        profileMessage.className =
          "connection-error";

        return;
      }

      setProfileDisabled(true);

      saveButton.textContent = "Saving...";

      profileMessage.textContent = "";
      profileMessage.className = "";

      try {

        const {
          error
        } = await supabaseClient
          .from("collector_profiles")
          .upsert({
            user_id: userId,
            first_name: firstName,
            last_name: lastName
          }, {
            onConflict: "user_id"
          });

        if (error) {
          throw error;
        }

        if (userId !== activeUserId) {
          return;
        }

        firstNameInput.value = firstName;
        lastNameInput.value = lastName;

        profileMessage.textContent =
          "Collector profile saved.";

        profileMessage.className =
          "connection-success";

        document.dispatchEvent(
          new CustomEvent(
            "collector-profile-updated"
          )
        );

      } catch (error) {

        if (userId !== activeUserId) {
          return;
        }

        console.error(
          "Error saving collector profile:",
          error
        );

        profileMessage.textContent =
          "Unable to save your profile.";

        profileMessage.className =
          "connection-error";

      } finally {

        if (userId === activeUserId) {

          setProfileDisabled(false);

          saveButton.textContent =
            "Save Profile";

        }
      }
    }
  );

  /*
   * Load or clear the profile when
   * the authenticated user changes.
   */
  supabaseClient.auth.onAuthStateChange(
    function (event, session) {

      const userId =
        session?.user?.id || null;

      if (userId === activeUserId) {
        return;
      }

      activeUserId = userId;

      profileForm.reset();

      setProfileDisabled(true);

      saveButton.textContent =
        "Save Profile";

      profileMessage.textContent = "";
      profileMessage.className = "";

      if (userId) {

        setTimeout(function () {

          loadCollectorProfile(userId);

        }, 0);

      }
    }
  );

})();