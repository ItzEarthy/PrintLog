// common.js
// Code that every page uses: saving/loading data, helper functions,
// the delete confirm popup, and the dark mode button.

// Options for the dropdown menus
const materials = ["PLA", "PETG", "ABS", "ASA", "TPU", "Nylon", "Other"];
const statuses = ["Planned", "Printing", "Done", "Failed"];

// Spools under this many grams get a warning
const LOW_GRAMS = 100;

// ---------- localStorage ----------

// Load the spools array (or an empty array if there is nothing saved)
function getSpools() {
  const data = localStorage.getItem("printlog-spools");
  if (data) {
    return JSON.parse(data);
  }
  return [];
}

function saveSpools(spools) {
  localStorage.setItem("printlog-spools", JSON.stringify(spools));
}

// Load the prints array
function getPrints() {
  const data = localStorage.getItem("printlog-prints");
  if (data) {
    return JSON.parse(data);
  }
  return [];
}

function savePrints(prints) {
  localStorage.setItem("printlog-prints", JSON.stringify(prints));
}

// ---------- helper functions ----------

// Make a simple unique id using the current time
function makeId() {
  return Date.now().toString() + Math.floor(Math.random() * 1000);
}

// Find a spool by its id
function findSpool(spools, id) {
  for (let i = 0; i < spools.length; i++) {
    if (spools[i].id == id) {
      return spools[i];
    }
  }
  return null;
}

// How many grams are left on a spool.
// I don't save the remaining weight, I just subtract every Done print.
// skipId is used when editing a print so it doesn't count itself.
function gramsLeft(spool, prints, skipId) {
  let used = 0;
  for (let i = 0; i < prints.length; i++) {
    const p = prints[i];
    if (p.spoolId == spool.id && p.status == "Done" && p.id != skipId) {
      used = used + p.grams;
    }
  }
  return spool.startWeight - used;
}

// Stops text like "<b>" from breaking the page when I add it as HTML
function clean(text) {
  return String(text).replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Today's date in the format the date input wants (YYYY-MM-DD)
// (the timezone line keeps it from showing tomorrow's date at night)
function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

// Add options to a dropdown
function fillSelect(select, list, firstText) {
  select.empty();
  if (firstText) {
    select.append('<option value="">' + firstText + '</option>');
  }
  for (let i = 0; i < list.length; i++) {
    select.append('<option value="' + list[i] + '">' + list[i] + '</option>');
  }
}

// Show a red error box with a list of problems
function showErrors(box, errors) {
  let html = "<ul>";
  for (let i = 0; i < errors.length; i++) {
    html += "<li>" + clean(errors[i]) + "</li>";
  }
  html += "</ul>";
  box.removeClass("success").addClass("error").html(html).slideDown();
}

// Show a green message that goes away after a few seconds
function showSuccess(box, text) {
  box.removeClass("error").addClass("success").text(text).slideDown().delay(2500).slideUp();
}

// Popup that asks "are you sure?" using the jQuery UI dialog widget
function confirmDelete(message, onYes) {
  $("<div><p>" + clean(message) + "</p></div>").dialog({
    title: "Are you sure?",
    modal: true,
    buttons: {
      "Delete": function () {
        onYes();
        $(this).dialog("close");
      },
      "Cancel": function () {
        $(this).dialog("close");
      }
    },
    // remove the popup from the page when it closes
    close: function () {
      $(this).remove();
    }
  });
}

// ---------- dark mode + nav ----------

// Set the theme right away so the page doesn't flash white
if (localStorage.getItem("printlog-theme") == "dark") {
  document.documentElement.setAttribute("data-theme", "dark");
}

$(document).ready(function () {
  // Change the button text to match the theme
  function updateThemeButton() {
    if (document.documentElement.getAttribute("data-theme") == "dark") {
      $("#themeToggle").text("Light mode");
    } else {
      $("#themeToggle").text("Dark mode");
    }
  }
  updateThemeButton();

  // Switch between light and dark and remember the choice
  $("#themeToggle").click(function () {
    if (document.documentElement.getAttribute("data-theme") == "dark") {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("printlog-theme", "light");
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("printlog-theme", "dark");
    }
    updateThemeButton();
  });

  // Highlight the link for the page we are on
  let page = window.location.pathname.split("/").pop();
  if (page == "") {
    page = "index.html";
  }
  $(".main-nav a[href='" + page + "']").addClass("active");
});
