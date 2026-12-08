// filament.js
// Filament page: add, edit, delete and show spools.

$(document).ready(function () {
  // when this is not null we are editing that spool instead of adding a new one
  let editingId = null;

  fillSelect($("#material"), materials, "Choose a material");
  showSpools();

  // Draw all the spool cards
  function showSpools() {
    const spools = getSpools();
    const prints = getPrints();
    $("#spoolList").empty();

    if (spools.length == 0) {
      $("#spoolList").html('<p class="empty">No spools yet. Add one with the form.</p>');
      return;
    }

    for (let i = 0; i < spools.length; i++) {
      const spool = spools[i];
      const left = gramsLeft(spool, prints);
      const percent = Math.round((left / spool.startWeight) * 100);

      // pick a bar color depending on how much is left
      let barColor = "var(--green)";
      if (percent <= 15) {
        barColor = "var(--red)";
      } else if (percent <= 40) {
        barColor = "var(--yellow)";
      }

      let card = '<div class="spool-card" style="border-top-color:' + spool.color + '">';
      card += "<h3>" + clean(spool.name) + "</h3>";
      card += '<p class="small-text"><span class="dot" style="background:' + spool.color + '"></span>';
      card += clean(spool.colorName) + " " + spool.material + "</p>";
      card += '<div class="bar"><div class="bar-fill" style="background:' + barColor + '"></div></div>';
      card += "<p><b>" + left + " g</b> left of " + spool.startWeight + " g (" + percent + "%)</p>";

      // low filament warning
      if (left < LOW_GRAMS) {
        card += '<p class="warning">Low filament!</p>';
      }

      card += '<button class="small edit" data-id="' + spool.id + '">Edit</button> ';
      card += '<button class="small delete-button delete" data-id="' + spool.id + '">Delete</button>';
      card += "</div>";

      const cardElement = $(card);
      if (left < LOW_GRAMS) {
        cardElement.addClass("low");
      }
      $("#spoolList").append(cardElement);

      // animate the bar growing to the right size
      cardElement.find(".bar-fill").animate({ width: percent + "%" }, 600);
    }
  }

  // Check the form. Returns a list of errors (empty list means it's ok)
  function checkForm(name, material, colorName, weight) {
    const errors = [];
    $(".bad-input").removeClass("bad-input");

    if (name == "") {
      errors.push("Spool name is required.");
      $("#name").addClass("bad-input");
    }

    // no two spools can have the same name
    const spools = getSpools();
    for (let i = 0; i < spools.length; i++) {
      if (spools[i].name.toLowerCase() == name.toLowerCase() && spools[i].id != editingId) {
        errors.push("You already have a spool with that name.");
        $("#name").addClass("bad-input");
      }
    }

    if (material == "") {
      errors.push("Please pick a material.");
      $("#material").addClass("bad-input");
    }

    if (colorName == "") {
      errors.push("Color is required.");
      $("#colorName").addClass("bad-input");
    }

    if (isNaN(weight) || weight <= 0) {
      errors.push("Weight must be a positive number.");
      $("#weight").addClass("bad-input");
    }

    // when editing, the weight can't be less than what was already printed
    if (editingId != null) {
      const spool = findSpool(spools, editingId);
      const used = spool.startWeight - gramsLeft(spool, getPrints());
      if (weight < used) {
        errors.push("This spool already used " + used + " g, so the weight can't be lower than that.");
        $("#weight").addClass("bad-input");
      }
    }

    return errors;
  }

  // Add or save a spool when the form is submitted
  $("#spoolForm").submit(function (event) {
    event.preventDefault(); // don't reload the page

    const name = $("#name").val().trim();
    const material = $("#material").val();
    const colorName = $("#colorName").val().trim();
    const color = $("#color").val();
    const weight = parseFloat($("#weight").val());

    const errors = checkForm(name, material, colorName, weight);
    if (errors.length > 0) {
      showErrors($("#message"), errors);
      return;
    }

    const spools = getSpools();

    if (editingId == null) {
      // new spool
      const spool = {
        id: makeId(),
        name: name,
        material: material,
        colorName: colorName,
        color: color,
        startWeight: weight
      };
      spools.push(spool);
      showSuccess($("#message"), "Spool added!");
    } else {
      // update the spool we are editing
      const spool = findSpool(spools, editingId);
      spool.name = name;
      spool.material = material;
      spool.colorName = colorName;
      spool.color = color;
      spool.startWeight = weight;
      showSuccess($("#message"), "Spool updated!");
    }

    const wasNew = editingId == null;
    saveSpools(spools);
    resetForm();
    showSpools();

    // fade in the new card (new spools are always last)
    if (wasNew) {
      $("#spoolList .spool-card").last().hide().fadeIn(500);
    }
  });

  // Put the form back to "add" mode
  function resetForm() {
    editingId = null;
    $("#spoolForm")[0].reset();
    $("#formTitle").text("Add a spool");
    $("#saveButton").text("Add spool");
    $("#cancelButton").hide();
  }

  $("#cancelButton").click(function () {
    resetForm();
  });

  // Edit button: fill the form with that spool's info
  $("#spoolList").on("click", ".edit", function () {
    const spool = findSpool(getSpools(), $(this).data("id"));
    editingId = spool.id;

    $("#name").val(spool.name);
    $("#material").val(spool.material);
    $("#colorName").val(spool.colorName);
    $("#color").val(spool.color);
    $("#weight").val(spool.startWeight);

    $("#formTitle").text("Edit spool");
    $("#saveButton").text("Save changes");
    $("#cancelButton").show();
  });

  // Delete button: ask first, then remove the spool and its prints
  $("#spoolList").on("click", ".delete", function () {
    const id = $(this).data("id");
    const card = $(this).parent();

    confirmDelete("Delete this spool? Any prints logged with it will be deleted too.", function () {
      const spools = getSpools().filter(function (s) { return s.id != id; });
      const prints = getPrints().filter(function (p) { return p.spoolId != id; });
      saveSpools(spools);
      savePrints(prints);
      resetForm();

      // fade the card out, then redraw
      card.fadeOut(400, showSpools);
    });
  });
});
