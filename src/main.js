import { data } from "../public/data.js";

document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("container");

  // cache totals display
  const totalItemsEl = document.getElementById("total-items");
  const totalValueEl = document.getElementById("total-value");
  const saveTotalsBtn = document.getElementById("save-totals");

  let totalItems = 0;
  let totalValue = 0;

  // localStorage key
  const STORAGE_KEY = "inventoryOrders";

  // restore saved orders
  let savedOrders = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};

  function updateTotals() {
    totalItemsEl.textContent = totalItems;
    totalValueEl.textContent = totalValue.toFixed(2);
  }

  function createTable(items) {
    const table = document.createElement("table");
    table.classList.add("inventory-table");

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    // added new column
    [
      "ID",
      "Name",
      "Code Name",
      "Price",
      "Last Last Order",
      "Last Order",
      "Count",
    ].forEach((text) => {
      const th = document.createElement("th");
      th.textContent = text;
      th.classList.add("inventory-header");
      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    items.forEach((item) => {
      const row = document.createElement("tr");

      [
        item.id,
        item.commonName || "(No Name)",
        item.codeName || "(No Code)",
        `$${item.price.toFixed(2)}`,
      ].forEach((value, index) => {
        const td = document.createElement("td");
        td.textContent = value;
        td.classList.add("inventory-cell");

        if (index === 0) td.classList.add("id-cell");
        if (index === 2) td.classList.add("code-cell");

        // color code prices
        if (index === 3) {
          if (item.price < 25) td.style.color = "limegreen";
          else if (item.price < 50) td.style.color = "yellow";
          else if (item.price < 75) td.style.color = "orange";
          else td.style.color = "red";
        }

        row.appendChild(td);
      });

      // --- New Last Last Order cell ---
      const lastLastOrderTd = document.createElement("td");
      lastLastOrderTd.classList.add("inventory-cell", "last-last-cell");

      const lastLastValue = savedOrders[item.id]?.lastLast || 0;
      lastLastOrderTd.textContent = lastLastValue;
      row.appendChild(lastLastOrderTd);

      // --- Updated Last Order cell ---
      const lastOrderTd = document.createElement("td");
      lastOrderTd.classList.add("inventory-cell", "last-order-cell");

      const lastValue = savedOrders[item.id]?.last || 0;
      lastOrderTd.textContent = lastValue;
      row.appendChild(lastOrderTd);

      // Count column with +/- input
      const td = document.createElement("td");
      td.classList.add("inventory-cell");

      const span = document.createElement("span");
      span.classList.add("counter");

      const downButton = document.createElement("button");
      downButton.textContent = "-";
      downButton.classList.add("counter-btn");
      downButton.classList.add("minus-btn");

      const input = document.createElement("input");
      input.type = "text";
      input.value = "0";
      input.classList.add("counter-input");

      const upButton = document.createElement("button");
      upButton.textContent = "+";
      upButton.classList.add("counter-btn");
      upButton.classList.add("plus-btn");

      // --- EVENT LISTENERS WITH TOTALS ---
      downButton.addEventListener("click", () => {
        const currentValue = parseInt(input.value, 10);
        if (currentValue > 0) {
          input.value = currentValue - 1;
          totalItems -= 1;
          totalValue -= item.price;
          updateTotals();
        }
      });

      upButton.addEventListener("click", () => {
        const currentValue = parseInt(input.value, 10);
        input.value = currentValue + 1;
        totalItems += 1;
        totalValue += item.price;
        updateTotals();
      });

      span.appendChild(downButton);
      span.appendChild(input);
      span.appendChild(upButton);

      td.appendChild(span);
      row.appendChild(td);

      // attach refs to row so we can update later
      row.dataset.itemId = item.id;
      row._lastOrderTd = lastOrderTd;
      row._lastLastOrderTd = lastLastOrderTd;
      row._input = input;

      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    return table;
  }

  function renderSection(title, itemsOrNested) {
    const section = document.createElement("section");
    section.classList.add("inventory-section");

    const sectionHeader = document.createElement("h2");
    sectionHeader.textContent = title;
    sectionHeader.id = title.toLowerCase();
    sectionHeader.classList.add("section-header");
    section.appendChild(sectionHeader);

    if (Array.isArray(itemsOrNested)) {
      section.appendChild(createTable(itemsOrNested));
    } else if (typeof itemsOrNested === "object" && itemsOrNested !== null) {
      Object.entries(itemsOrNested).forEach(([subKey, subItems]) => {
        const subHeader = document.createElement("h4");
        subHeader.textContent = subKey;
        subHeader.classList.add("sub-header");
        section.appendChild(subHeader);
        section.appendChild(createTable(subItems));
      });
    }

    container.appendChild(section);
  }

  Object.entries(data).forEach(([category, items]) => {
    renderSection(category, items);
  });

  // init totals display
  updateTotals();

  // --- SAVE BUTTON FUNCTIONALITY ---
  saveTotalsBtn.addEventListener("click", () => {
    const allRows = document.querySelectorAll("tbody tr");
    const ordersToSave = {};

    allRows.forEach((row) => {
      const id = row.dataset.itemId;
      const count = parseInt(row._input.value, 10);

      // cascade: last → lastLast
      const prevLast = parseInt(row._lastOrderTd.textContent, 10) || 0;

      row._lastLastOrderTd.textContent = prevLast;
      row._lastOrderTd.textContent = count;

      ordersToSave[id] = {
        lastLast: prevLast,
        last: count,
      };

      // 🔹 reset input to 0
      row._input.value = "0";
    });

    // persist to localStorage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ordersToSave));
    savedOrders = ordersToSave;

    // 🔹 reset totals too
    totalItems = 0;
    totalValue = 0;
    updateTotals();
  });
});
