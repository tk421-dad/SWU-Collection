const navButtons = document.querySelectorAll(".nav-button");
const appPages = document.querySelectorAll(".app-page");
const pageTitle = document.getElementById("page-title");

navButtons.forEach(function(button) {
  button.addEventListener("click", function() {
    const selectedPage = button.dataset.page;

    navButtons.forEach(function(navButton) {
      navButton.classList.remove("active");
    });

    appPages.forEach(function(page) {
      page.hidden = true;
      page.classList.remove("active-page");
    });

    button.classList.add("active");

    const pageToShow = document.getElementById(
      `${selectedPage}-page`
    );

    if (pageToShow) {
      pageToShow.hidden = false;
      pageToShow.classList.add("active-page");
    }

    pageTitle.textContent = button.textContent.trim();
  });
});


/*
 * IMPERIAL MOBILE NAVIGATION MENU
 */

(function() {

  const sidebar = document.querySelector(
    ".sidebar"
  );

  const menuToggle = document.getElementById(
    "mobile-menu-toggle"
  );

  const sidebarNavigation = document.getElementById(
    "sidebar-navigation"
  );

  if (!sidebar || !menuToggle || !sidebarNavigation) {
    return;
  }

  const mobileScreen = window.matchMedia(
    "(max-width: 650px)"
  );

  sidebar.classList.add("mobile-menu-ready");

  function setMenuOpen(isOpen) {

    sidebar.classList.toggle(
      "menu-open",
      isOpen
    );

    menuToggle.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

    menuToggle.setAttribute(
      "aria-label",
      isOpen
        ? "Close navigation menu"
        : "Open navigation menu"
    );
  }

  /* Open or close the menu */

  menuToggle.addEventListener(
    "click",
    function() {
      setMenuOpen(
        !sidebar.classList.contains("menu-open")
      );
    }
  );

  /* Automatically close after selecting a page */

  sidebarNavigation.addEventListener(
    "click",
    function(event) {

      if (
        mobileScreen.matches &&
        event.target.closest(".nav-button")
      ) {
        setMenuOpen(false);

        menuToggle.focus({
          preventScroll: true
        });
      }
    }
  );

  /* Close when pressing Escape */

  document.addEventListener(
    "keydown",
    function(event) {

      if (
        event.key === "Escape" &&
        sidebar.classList.contains("menu-open")
      ) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    }
  );

  /* Reset when switching screen sizes */

  mobileScreen.addEventListener(
    "change",
    function() {
      setMenuOpen(false);
    }
  );

})();
