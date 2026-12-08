// home.js
// Home page buttons: load some example data or clear everything.

$(document).ready(function () {
  showCount();

  // Show how many spools and prints are saved
  function showCount() {
    $("#savedCount").text("Saved right now: " + getSpools().length + " spools and " + getPrints().length + " prints.");
  }

  // Fill the app with example spools and prints
  $("#loadSample").click(function () {
    const spools = [
      { id: "s1", name: "Black PLA", material: "PLA", colorName: "Black", color: "#222222", startWeight: 1000 },
      { id: "s2", name: "Orange PETG", material: "PETG", colorName: "Orange", color: "#ff7a1a", startWeight: 1000 },
      { id: "s3", name: "Blue PLA", material: "PLA", colorName: "Blue", color: "#2f6fdb", startWeight: 250 },
      { id: "s4", name: "Clear TPU", material: "TPU", colorName: "Clear", color: "#d9e6f2", startWeight: 500 }
    ];

    const prints = [
      { id: "p1", model: "3DBenchy", spoolId: "s1", grams: 12, status: "Done", date: "2026-11-18", order: 0 },
      { id: "p2", model: "Phone stand", spoolId: "s2", grams: 48, status: "Done", date: "2026-11-22", order: 1 },
      { id: "p3", model: "Cable clips", spoolId: "s1", grams: 15, status: "Done", date: "2026-11-24", order: 2 },
      { id: "p4", model: "Desk organizer", spoolId: "s3", grams: 140, status: "Done", date: "2026-11-28", order: 3 },
      { id: "p5", model: "Vase test", spoolId: "s2", grams: 60, status: "Failed", date: "2026-11-30", order: 4 },
      { id: "p6", model: "Phone case", spoolId: "s4", grams: 32, status: "Done", date: "2026-12-02", order: 5 },
      { id: "p7", model: "Headphone hook", spoolId: "s3", grams: 35, status: "Done", date: "2026-12-05", order: 6 },
      { id: "p8", model: "Planter pot", spoolId: "s2", grams: 110, status: "Printing", date: "2026-12-07", order: 7 },
      { id: "p9", model: "Storage bins", spoolId: "s1", grams: 85, status: "Planned", date: "2026-12-08", order: 8 },
      { id: "p10", model: "Keychains", spoolId: "s3", grams: 10, status: "Planned", date: "2026-12-08", order: 9 }
    ];

    saveSpools(spools);
    savePrints(prints);
    showCount();
    showSuccess($("#message"), "Sample data loaded! Check out the other pages.");
  });

  // Delete all spools and prints (asks first)
  $("#clearData").click(function () {
    confirmDelete("Delete all spools and prints?", function () {
      localStorage.removeItem("printlog-spools");
      localStorage.removeItem("printlog-prints");
      showCount();
      showSuccess($("#message"), "All data cleared.");
    });
  });
});
