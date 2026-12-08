// prints.js
// Print Log page: log prints, the drag and drop queue,
// and the history table with search, filter and sort.

$(document).ready(function () {
  // when this is not null we are editing that print
  let editingId = null;

  fillSelect($("#status"), statuses);
  fillSelect($("#filterStatus"), statuses, "All");
  fillSelect($("#filterMaterial"), materials, "All");
  $("#date").val(today());

  fillSpoolSelect();
  showQueue();
  showTable();

  // Put every spool in the spool dropdown (with how much is left)
  function fillSpoolSelect() {
    const spools = getSpools();
    const prints = getPrints();
    $("#spool").empty();
    $("#spool").append('<option value="">Choose a spool</option>');

    for (let i = 0; i < spools.length; i++) {
      const left = gramsLeft(spools[i], prints, editingId);
      $("#spool").append('<option value="' + spools[i].id + '">' + clean(spools[i].name) + " (" + left + " g left)</option>");
    }
  }

  // The queue shows Planned and Printing prints in the order the user dragged them
  function showQueue() {
    const spools = getSpools();
    let prints = getPrints();
    $("#queue").empty();

    // only keep prints that aren't finished yet
    prints = prints.filter(function (p) {
      return p.status == "Planned" || p.status == "Printing";
    });

    // sort by the saved queue order
    prints.sort(function (a, b) {
      return a.order - b.order;
    });

    if (prints.length == 0) {
      $("#queue").html('<p class="empty">Nothing in the queue.</p>');
      return;
    }

    for (let i = 0; i < prints.length; i++) {
      const p = prints[i];
      const spool = findSpool(spools, p.spoolId);
      $("#queue").append(
        '<li data-id="' + p.id + '">&#9776; <b>' + clean(p.model) + "</b> " +
        '<span class="status ' + p.status + '">' + p.status + "</span><br>" +
        '<span class="small-text">' + clean(spool.name) + " - " + p.grams + " g</span></li>"
      );
    }
  }

  // Make the queue draggable with jQuery UI sortable
  $("#queue").sortable({
    update: function () {
      // save the new order of the queue
      const prints = getPrints();
      $("#queue li").each(function (index) {
        const id = $(this).data("id");
        for (let i = 0; i < prints.length; i++) {
          if (prints[i].id == id) {
            prints[i].order = index;
          }
        }
      });
      savePrints(prints);
    }
  });

  // Draw the history table using the search box, filters and sort
  function showTable() {
    const spools = getSpools();
    const allPrints = getPrints();
    const search = $("#search").val().toLowerCase();
    const statusFilter = $("#filterStatus").val();
    const materialFilter = $("#filterMaterial").val();
    const sortBy = $("#sortBy").val();

    // keep only the prints that match
    const prints = allPrints.filter(function (p) {
      const spool = findSpool(spools, p.spoolId);
      if (search != "" && !p.model.toLowerCase().includes(search)) {
        return false;
      }
      if (statusFilter != "" && p.status != statusFilter) {
        return false;
      }
      if (materialFilter != "" && spool.material != materialFilter) {
        return false;
      }
      return true;
    });

    // sort them
    prints.sort(function (a, b) {
      if (sortBy == "newest") {
        return b.date.localeCompare(a.date);
      } else if (sortBy == "oldest") {
        return a.date.localeCompare(b.date);
      } else if (sortBy == "most") {
        return b.grams - a.grams;
      } else {
        return a.grams - b.grams;
      }
    });

    $("#printTable").empty();
    if (prints.length == 0) {
      $("#printTable").html('<tr><td colspan="6" class="empty">No prints found.</td></tr>');
    }

    for (let i = 0; i < prints.length; i++) {
      const p = prints[i];
      const spool = findSpool(spools, p.spoolId);
      let row = "<tr>";
      row += "<td>" + p.date + "</td>";
      row += "<td>" + clean(p.model) + "</td>";
      row += '<td><span class="dot" style="background:' + spool.color + '"></span>' + clean(spool.name) + "</td>";
      row += "<td>" + p.grams + " g</td>";
      row += '<td><span class="status ' + p.status + '">' + p.status + "</span></td>";
      row += '<td><button class="small edit" data-id="' + p.id + '">Edit</button> ';
      row += '<button class="small delete-button delete" data-id="' + p.id + '">Delete</button></td>';
      row += "</tr>";
      $("#printTable").append(row);
    }

    $("#count").text("Showing " + prints.length + " of " + allPrints.length + " prints");
  }

  // Redraw the table when the search or filters change
  $("#search").on("input", showTable);
  $("#filterStatus, #filterMaterial, #sortBy").change(showTable);

  // Check the print form. Returns a list of errors.
  function checkForm(model, spoolId, grams, status, date) {
    const errors = [];
    $(".bad-input").removeClass("bad-input");

    if (model == "") {
      errors.push("Model name is required.");
      $("#model").addClass("bad-input");
    }

    const spool = findSpool(getSpools(), spoolId);
    if (spool == null) {
      errors.push("Please pick a spool.");
      $("#spool").addClass("bad-input");
    }

    if (isNaN(grams) || grams <= 0) {
      errors.push("Grams used must be a positive number.");
      $("#grams").addClass("bad-input");
    } else if (spool != null && status == "Done") {
      // can't use more filament than the spool has
      const left = gramsLeft(spool, getPrints(), editingId);
      if (grams > left) {
        errors.push("Not enough filament. That spool only has " + left + " g left.");
        $("#grams").addClass("bad-input");
      }
    }

    if (date == "") {
      errors.push("Date is required.");
      $("#date").addClass("bad-input");
    }

    return errors;
  }

  // Log or save a print
  $("#printForm").submit(function (event) {
    event.preventDefault();

    const model = $("#model").val().trim();
    const spoolId = $("#spool").val();
    const grams = parseFloat($("#grams").val());
    const status = $("#status").val();
    const date = $("#date").val();

    const errors = checkForm(model, spoolId, grams, status, date);
    if (errors.length > 0) {
      showErrors($("#message"), errors);
      return;
    }

    const prints = getPrints();

    if (editingId == null) {
      // new print goes at the end of the queue
      prints.push({
        id: makeId(),
        model: model,
        spoolId: spoolId,
        grams: grams,
        status: status,
        date: date,
        order: prints.length
      });
      showSuccess($("#message"), "Print logged!");
    } else {
      // update the print we are editing
      for (let i = 0; i < prints.length; i++) {
        if (prints[i].id == editingId) {
          prints[i].model = model;
          prints[i].spoolId = spoolId;
          prints[i].grams = grams;
          prints[i].status = status;
          prints[i].date = date;
        }
      }
      showSuccess($("#message"), "Print updated!");
    }

    savePrints(prints);
    resetForm();
    showQueue();
    showTable();
  });

  // Put the form back to "add" mode
  function resetForm() {
    editingId = null;
    $("#printForm")[0].reset();
    $("#date").val(today());
    $("#formTitle").text("Log a print");
    $("#saveButton").text("Log print");
    $("#cancelButton").hide();
    fillSpoolSelect();
  }

  $("#cancelButton").click(function () {
    resetForm();
  });

  // Edit button: load the print into the form
  $("#printTable").on("click", ".edit", function () {
    const id = $(this).data("id");
    const prints = getPrints();

    for (let i = 0; i < prints.length; i++) {
      if (prints[i].id == id) {
        editingId = prints[i].id;
        fillSpoolSelect(); // so "g left" doesn't count this print
        $("#model").val(prints[i].model);
        $("#spool").val(prints[i].spoolId);
        $("#grams").val(prints[i].grams);
        $("#status").val(prints[i].status);
        $("#date").val(prints[i].date);
      }
    }

    $("#formTitle").text("Edit print");
    $("#saveButton").text("Save changes");
    $("#cancelButton").show();
    window.scrollTo(0, 0);
  });

  // Delete button: ask first, then remove the print
  $("#printTable").on("click", ".delete", function () {
    const id = $(this).data("id");
    const row = $(this).closest("tr");

    confirmDelete("Delete this print?", function () {
      const prints = getPrints().filter(function (p) { return p.id != id; });
      savePrints(prints);
      resetForm();
      row.fadeOut(400, function () {
        showQueue();
        showTable();
      });
    });
  });
});
