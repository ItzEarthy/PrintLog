// stats.js
// Stats page: totals, success rate, a chart of filament used
// per material, and a list of spools that are running low.

$(document).ready(function () {
  const spools = getSpools();
  const prints = getPrints();

  // ----- Totals -----
  let doneCount = 0;
  let failedCount = 0;
  let gramsUsed = 0;

  for (let i = 0; i < prints.length; i++) {
    if (prints[i].status == "Done") {
      doneCount++;
      gramsUsed += prints[i].grams;
    } else if (prints[i].status == "Failed") {
      failedCount++;
    }
  }

  // success rate = done / (done + failed)
  let successRate = "-";
  if (doneCount + failedCount > 0) {
    successRate = Math.round((doneCount / (doneCount + failedCount)) * 100) + "%";
  }

  // add up what's left on every spool using reduce
  const onHand = spools.reduce(function (total, spool) {
    return total + gramsLeft(spool, prints);
  }, 0);

  $("#totalPrints").text(prints.length);
  $("#successRate").text(successRate);
  $("#gramsUsed").text(gramsUsed + " g");
  $("#onHand").text(onHand + " g");

  // ----- Filament used by material -----
  // this makes an object like { PLA: 200, PETG: 150 }
  const usedByMaterial = {};
  for (let i = 0; i < prints.length; i++) {
    if (prints[i].status == "Done") {
      const material = findSpool(spools, prints[i].spoolId).material;
      if (usedByMaterial[material] == undefined) {
        usedByMaterial[material] = 0;
      }
      usedByMaterial[material] += prints[i].grams;
    }
  }

  // find the biggest number so the longest bar is 100%
  let biggest = 0;
  for (const material in usedByMaterial) {
    if (usedByMaterial[material] > biggest) {
      biggest = usedByMaterial[material];
    }
  }

  if (biggest == 0) {
    $("#chart").html('<p class="empty">Finish a print to see this chart.</p>');
  }

  for (const material in usedByMaterial) {
    const grams = usedByMaterial[material];
    const row = $(
      '<div class="chart-row">' +
        "<span>" + material + "</span>" +
        '<div><div class="chart-bar"></div></div>' +
        "<span>" + grams + " g</span>" +
      "</div>"
    );
    $("#chart").append(row);

    // animate each bar growing
    row.find(".chart-bar").animate({ width: (grams / biggest) * 100 + "%" }, 800);
  }

  // ----- Status counts -----
  for (let i = 0; i < statuses.length; i++) {
    let count = 0;
    for (let j = 0; j < prints.length; j++) {
      if (prints[j].status == statuses[i]) {
        count++;
      }
    }
    $("#statusList").append('<li><span class="status ' + statuses[i] + '">' + statuses[i] + "</span> " + count + "</li>");
  }

  // ----- Low filament spools -----
  let lowCount = 0;
  for (let i = 0; i < spools.length; i++) {
    const left = gramsLeft(spools[i], prints);
    if (left < LOW_GRAMS) {
      $("#lowList").append("<li>" + clean(spools[i].name) + " - only " + left + " g left</li>");
      lowCount++;
    }
  }

  if (lowCount == 0) {
    $("#lowList").html('<p class="empty">All spools have enough filament.</p>');
  }
});
