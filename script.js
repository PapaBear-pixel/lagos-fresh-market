// Lagos Fresh Market's page: the produce catalogue, the basket, the checkout form
// and the demo order. The page's own buttons and form, and the assistant
// (site-actions.js and site.js), call the same methods on App.page, so both follow
// one set of rules. Prices are in Nigerian naira; stock is today's stall stock.

/**
 * Runs the Lagos Fresh Market page and keeps its state in page memory.
 *
 * One instance, App.page, exists per page. Its operations check their whole input
 * first, refuse by returning {ok: false, reason, field} and change nothing then. Focus
 * moves and form resets stay in the page's own handlers, so the assistant never moves
 * focus or erases what the visitor typed.
 */
export class App {
  /**
   * The catalogue. Prices are whole naira per unit. Stock is how many units the stall
   * has today. This is the data the assistant reads.
   */
  static CATALOG = [
    {
      id: "tomatoes",
      name: "Fresh Tomatoes",
      unit: "per kg",
      price: 1500,
      stock: 80,
      description: "Ripe, firm tomatoes, sold by weight. Good for stew and jollof.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "onions",
      name: "Onions",
      unit: "per kg",
      price: 1200,
      stock: 60,
      description: "Dry white onions, sold by weight.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "tatashe",
      name: "Red Bell Peppers (Tatashe)",
      unit: "per kg",
      price: 2000,
      stock: 40,
      description: "Sweet red bell peppers, the base of a good stew.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "ata-rodo",
      name: "Scotch Bonnet Peppers (Ata Rodo)",
      unit: "per kg",
      price: 2500,
      stock: 30,
      description: "Very hot peppers. Handle with care and wash your hands after.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "plantain",
      name: "Plantain",
      unit: "per bunch",
      price: 2000,
      stock: 25,
      description: "Sold by the bunch, about 8 to 10 fingers. Ripe and unripe available.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "yam",
      name: "White Yam",
      unit: "per tuber",
      price: 3500,
      stock: 40,
      description: "Firm white yam tubers, good for pounded yam and yam porridge.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "rice",
      name: "Local Rice",
      unit: "per kg",
      price: 1800,
      stock: 100,
      description: "Stone-free local rice, already winnowed and ready to cook.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "beans",
      name: "Honey Beans",
      unit: "per kg",
      price: 2200,
      stock: 60,
      description: "Honey beans, picked clean and ready to cook.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "garri",
      name: "Garri (Yellow)",
      unit: "per kg",
      price: 1200,
      stock: 80,
      description: "Yellow garri, fine grain, for eba and soaking.",
      dietary: "Vegan · Gluten-free",
      allergens: "Cassava",
    },
    {
      id: "okra",
      name: "Okra",
      unit: "per kg",
      price: 1000,
      stock: 35,
      description: "Fresh green okra, good for okra soup.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "ugu",
      name: "Ugu Leaves",
      unit: "per bunch",
      price: 800,
      stock: 50,
      description: "Fresh ugu (fluted pumpkin) leaves, sold by the bunch.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    },
    {
      id: "chicken",
      name: "Whole Chicken",
      unit: "per kg",
      price: 4500,
      stock: 20,
      description: "Fresh whole chicken, dressed and cleaned, sold by weight.",
      dietary: "Contains meat",
      allergens: "None",
    },
  ];

  /**
   * Flat delivery fee in naira, for delivery anywhere in Lagos. Pickup is free.
   */
  static DELIVERY_FEE = 1500;

  /**
   * Facts that only the page's HTML holds, by topic, with the id of the element that
   * holds each one.
   */
  static FACTS = {
    demo: "demo-note",
    pricesAndUnits: "market-note",
    storageAndDietary: "kitchen-note",
    delivery: "delivery-option",
    orderTimes: "order-time-note",
    addressAndPhone: "visit-note",
    openingHours: "opening-hours",
    payment: "payment-note",
  };

  /**
   * An order time today, as the page's time field gives it: HH:MM on a 24-hour clock.
   */
  static TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

  /**
   * The page object that the page, site-actions.js and site.js share. Set once below.
   */
  static page = null;

  /**
   * A fixed clock for tests, as a date-time string such as "2026-12-11T10:30:00", or
   * null for the real clock.
   */
  static fixedNow = null;

  /**
   * Find the page's elements and start with an empty basket.
   */
  constructor() {
    // Basket: catalogue id -> quantity, in the order the items were first added.
    this.basket = new Map();
    // Goes up on every basket change, so an order never uses a basket the visitor did not see.
    this.version = 0;
    this.latestOrder = null;
    this.form = document.querySelector("#checkout-form");
    this.nameField = document.querySelector("#customer-name");
    this.fulfillment = document.querySelector("#fulfillment");
    this.address = document.querySelector("#address");
    this.timeField = document.querySelector("#order-time");
    this.basketList = document.querySelector("#basket-items");
    this.confirmation = document.querySelector("#confirmation");
  }

  /**
   * Return the current time, or the fixed test clock when one is set.
   *
   * :return: The current date and time.
   */
  static now() {
    return App.fixedNow === null ? new Date() : new Date(App.fixedNow);
  }

  /**
   * Format whole naira as the page shows them, such as "₦1,500".
   *
   * :param naira: The amount in naira.
   * :return: The amount in naira.
   */
  static money(naira) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(naira);
  }

  /**
   * Find a catalogue item by id.
   *
   * :param id: The catalogue id.
   * :return: The catalogue item, or null when no item has that id.
   */
  static findItem(id) {
    for (const item of App.CATALOG) {
      if (item.id === id) {
        return item;
      }
    }
    return null;
  }

  /**
   * Build a refusal: nothing changed, and the reason says what to fix.
   *
   * :param reason: The message for the visitor.
   * :param field: The input the message is about.
   * :return: The refusal.
   */
  static refusal(reason, field) {
    return {
      ok: false,
      reason: reason,
      field: field,
    };
  }

  /**
   * Collapse the white space in page text, as a reader sees it.
   *
   * :param text: The text.
   * :return: The text on one line, trimmed.
   */
  static plain(text) {
    return String(text).replace(/\s+/g, " ").trim();
  }

  /**
   * Create an element with optional text and class. textContent keeps visitor input as data.
   *
   * :param tag: The tag name.
   * :param text: The text, or undefined for none.
   * :param className: The class, or undefined for none.
   * :return: The new element.
   */
  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) {
      node.textContent = text;
    }
    if (className) {
      node.className = className;
    }
    return node;
  }

  /**
   * Create a button with an accessible label.
   *
   * :param text: The visible text.
   * :param label: The aria-label.
   * :param handler: The click handler.
   * :return: The new button.
   */
  static button(text, label, handler) {
    const node = App.element("button", text);
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.addEventListener("click", handler);
    return node;
  }

  /**
   * Connect the form and render the catalogue and the empty basket.
   */
  start() {
    this.form.addEventListener("input", this.clearMessage.bind(this));
    this.fulfillment.addEventListener("change", this.updateFulfillment.bind(this));
    this.form.addEventListener("submit", this.onSubmit.bind(this));
    this.renderCatalogue();
    this.renderBasket();
    this.updateFulfillment();
  }

  /**
   * List the catalogue ids, for the assistant's action schemas.
   *
   * :return: The ids in catalogue order.
   */
  catalogIds() {
    const ids = [];
    for (const item of App.CATALOG) {
      ids.push(item.id);
    }
    return ids;
  }

  /**
   * Render one article per catalogue item, each with its own Add to basket button.
   */
  renderCatalogue() {
    const list = document.querySelector("#menu-items");
    for (const item of App.CATALOG) {
      const article = App.element("article", undefined, "menu-item");
      const heading = App.element("div", undefined, "item-heading");
      heading.append(App.element("h3", item.name),
        App.element("strong", `${App.money(item.price)} ${item.unit}`));
      const actions = App.element("div", undefined, "item-actions");
      actions.append(App.element("span", item.dietary, "dietary"),
        App.button("Add to basket", `Add ${item.name} to basket`, this.stepFromButton.bind(this, item.id, 1)));
      article.append(heading, App.element("p", item.description),
        App.element("p", `Allergens: ${item.allergens}. In stock today: ${item.stock} ${item.unit.replace("per ", "")}.`, "demo-note"), actions);
      list.append(article);
    }
  }

  /**
   * Add up the basket (items only, before any delivery fee).
   *
   * :return: The subtotal in naira.
   */
  basketTotal() {
    let total = 0;
    for (const [id, quantity] of this.basket) {
      total += App.findItem(id).price * quantity;
    }
    return total;
  }

  /**
   * Read the page's data and state for the assistant: today's date and time, the
   * catalogue, the page-only facts, the basket with its version and the latest demo
   * order in this tab.
   *
   * :return: The state as plain JSON, with copies rather than live objects.
   */
  getState() {
    return {
      today: App.today(),
      catalog: App.catalogState(),
      pageFacts: this.pageFacts(),
      basket: this.basketState(),
      latestOrder: this.latestOrder === null ? null : JSON.parse(JSON.stringify(this.latestOrder)),
    };
  }

  /**
   * Describe today, worked out from the clock each time, since the page may stay open
   * past midnight.
   *
   * :return: The date as YYYY-MM-DD, the same day with its weekday, and the time as HH:MM.
   */
  static today() {
    const now = App.now();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    return {
      date: `${now.getFullYear()}-${month}-${day}`,
      day: new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(now),
      time: `${hours}:${minutes}`,
    };
  }

  /**
   * Describe the catalogue with prices as the page shows them.
   *
   * :return: One entry per catalogue item.
   */
  static catalogState() {
    const catalog = [];
    for (const item of App.CATALOG) {
      catalog.push({
        id: item.id,
        name: item.name,
        unit: item.unit,
        price: App.money(item.price),
        stock: item.stock,
        description: item.description,
        dietary: item.dietary,
        allergens: item.allergens,
      });
    }
    return catalog;
  }

  /**
   * Read the facts that only the page's HTML holds, with each link's address.
   *
   * :return: The facts by topic, each with its text and links.
   */
  pageFacts() {
    return App.factsIn(document);
  }

  /**
   * Read the page's facts from a document of the page: the page itself, or the copy the
   * action bridge fetches (bridge/bridge-actions.js).
   *
   * :param doc: The page's document.
   * :return: The facts by topic, each with its text and links.
   */
  static factsIn(doc) {
    const facts = {};
    for (const [topic, id] of Object.entries(App.FACTS)) {
      facts[topic] = App.fact(doc.querySelector(`#${id}`));
    }
    return facts;
  }

  /**
   * Read one page element's text and the address of each link in it.
   *
   * :param element: The element.
   * :return: The text and the links.
   */
  static fact(element) {
    const links = [];
    // textContent leaves out a link's address, so read each href too.
    for (const link of element.querySelectorAll("a")) {
      links.push({
        text: App.plain(link.textContent),
        href: link.href,
      });
    }
    return {
      text: App.plain(element.textContent),
      links: links,
    };
  }

  /**
   * Describe the basket: its version, each line and the subtotal, as the page shows them.
   *
   * :return: The basket as plain JSON.
   */
  basketState() {
    return {
      version: this.version,
      items: this.basketLines(),
      subtotal: App.money(this.basketTotal()),
      deliveryFee: App.money(App.DELIVERY_FEE),
    };
  }

  /**
   * List the basket's lines in the order the items were first added.
   *
   * :return: One entry per line, with id, name, quantity and line total.
   */
  basketLines() {
    const lines = [];
    for (const [id, quantity] of this.basket) {
      const item = App.findItem(id);
      lines.push({
        id: id,
        name: item.name,
        quantity: quantity,
        lineTotal: App.money(item.price * quantity),
      });
    }
    return lines;
  }

  /**
   * Check basket lines without changing anything.
   *
   * :param lines: A list of {id, quantity}.
   * :return: A refusal, or null when every line is valid.
   */
  static checkLines(lines) {
    if (!Array.isArray(lines) || lines.length === 0) {
      return App.refusal("Name at least one item.", "items");
    }
    const seen = new Set();
    for (const line of lines) {
      const item = App.findItem(line.id);
      if (item === null) {
        return App.refusal(`The catalogue has no item with the id "${line.id}".`, "id");
      }
      if (seen.has(line.id)) {
        return App.refusal("List each item only once.", "id");
      }
      seen.add(line.id);
      if (!Number.isInteger(line.quantity) || line.quantity < 0) {
        return App.refusal("Give each quantity as a whole number, 0 or more.", "quantity");
      }
      if (line.quantity > item.stock) {
        return App.refusal(`Only ${item.stock} ${item.unit.replace("per ", "")} of ${item.name} in stock today.`, "quantity");
      }
    }
    return null;
  }

  /**
   * Set the exact quantity of each listed item. 0 removes it, and items not listed
   * stay as they are. Every line is checked before any changes.
   *
   * :param lines: A list of {id, quantity}.
   * :return: {ok: true, basket} with the new version, or a refusal.
   */
  setQuantities(lines) {
    const refused = App.checkLines(lines);
    if (refused !== null) {
      return refused;
    }
    const messages = [];
    for (const line of lines) {
      if (line.quantity) {
        this.basket.set(line.id, line.quantity);
      } else {
        this.basket.delete(line.id);
      }
      messages.push(`${App.findItem(line.id).name}: ${line.quantity} in basket.`);
    }
    this.version += 1;
    this.renderBasket();
    document.querySelector("#basket-status").textContent =
      `${messages.join(" ")} Subtotal ${App.money(this.basketTotal())}.`;
    return {
      ok: true,
      basket: this.basketState(),
    };
  }

  /**
   * Add a quantity of one item to the basket, keeping the rest.
   *
   * :param id: The catalogue id.
   * :param quantity: How many to add, 1 or more.
   * :return: {ok: true, basket} with the new version, or a refusal.
   */
  addItem(id, quantity) {
    if (App.findItem(id) === null) {
      return App.refusal(`The catalogue has no item with the id "${id}".`, "id");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return App.refusal("Add at least one item, as a whole number.", "quantity");
    }
    return this.setQuantities([
      {
        id: id,
        quantity: (this.basket.get(id) || 0) + quantity,
      },
    ]);
  }

  /**
   * Change one item's quantity by a step, never below 0. The page's buttons use this.
   *
   * :param id: The catalogue id.
   * :param change: The step, such as 1 or -1.
   * :return: {ok: true, basket}, or a refusal.
   */
  changeQuantity(id, change) {
    return this.setQuantities([
      {
        id: id,
        quantity: Math.max(0, (this.basket.get(id) || 0) + change),
      },
    ]);
  }

  /**
   * Handle a catalogue or basket button that steps a quantity, keeping keyboard focus in the basket.
   *
   * :param id: The catalogue id.
   * :param change: The step, such as 1 or -1.
   */
  stepFromButton(id, change) {
    const label = this.focusedBasketLabel();
    this.changeQuantity(id, change);
    this.restoreBasketFocus(label);
  }

  /**
   * Handle a basket line's Remove button, keeping keyboard focus in the basket.
   *
   * :param id: The catalogue id.
   */
  removeFromButton(id) {
    const label = this.focusedBasketLabel();
    this.setQuantities([
      {
        id: id,
        quantity: 0,
      },
    ]);
    this.restoreBasketFocus(label);
  }

  /**
   * Read the label of the basket button that has focus, before the basket is rebuilt.
   *
   * :return: The button's aria-label, or null when focus is not in the basket.
   */
  focusedBasketLabel() {
    const active = document.activeElement;
    if (active && this.basketList.contains(active)) {
      return active.getAttribute("aria-label");
    }
    return null;
  }

  /**
   * Put focus back on the rebuilt button with the same label, or on the name field when
   * that line is gone.
   *
   * :param label: The label from focusedBasketLabel(), or null to do nothing.
   */
  restoreBasketFocus(label) {
    if (!label) {
      return;
    }
    let next = null;
    for (const node of this.basketList.querySelectorAll("button")) {
      if (next === null && node.getAttribute("aria-label") === label) {
        next = node;
      }
    }
    (next || this.nameField).focus();
  }

  /**
   * Rebuild the basket list, its total and the order button. It moves no focus.
   */
  renderBasket() {
    this.basketList.replaceChildren();
    for (const [id, quantity] of this.basket) {
      const item = App.findItem(id);
      const row = App.element("li");
      const line = App.element("div", undefined, "cart-line");
      line.append(App.element("strong", item.name), App.element("span", App.money(item.price * quantity)));
      const controls = App.element("div", undefined, "quantity-controls");
      const remove = App.button("Remove", `Remove ${item.name}`, this.removeFromButton.bind(this, id));
      remove.className = "remove";
      controls.append(App.button("−", `Decrease ${item.name} quantity`, this.stepFromButton.bind(this, id, -1)),
        App.element("span", String(quantity)),
        App.button("+", `Increase ${item.name} quantity`, this.stepFromButton.bind(this, id, 1)), remove);
      row.append(line, controls);
      this.basketList.append(row);
    }
    document.querySelector("#empty-basket").hidden = this.basket.size > 0;
    document.querySelector("#basket-total").textContent = App.money(this.basketTotal());
    document.querySelector("#place-order").disabled = this.basket.size === 0;
  }

  /**
   * Show the address field only for delivery, and require it then.
   */
  updateFulfillment() {
    const delivery = this.fulfillment.value === "delivery";
    document.querySelector("#delivery-fields").hidden = !delivery;
    this.address.disabled = !delivery;
    this.address.required = delivery;
  }

  /**
   * Check a demo order against the current basket without placing it. The confirmation
   * dialog calls this too, so it shows exactly what would be ordered.
   *
   * :param details: customerName, fulfillment ("pickup" or "delivery"), address,
   *   orderTime (HH:MM or empty for as soon as possible) and expectedVersion.
   * :return: A refusal, or {ok: true} with the name, destination, time, items, fee and total.
   */
  checkOrder(details) {
    if (!this.basket.size) {
      return App.refusal("Your basket is empty. Add an item to get started.", "basket");
    }
    if (details.expectedVersion !== this.version) {
      return App.refusal("The basket has changed since it was read. Read it again and check it with the visitor before ordering.", "expectedVersion");
    }
    const name = String(details.customerName || "").trim();
    if (!name) {
      return App.refusal("Please enter your name.", "customerName");
    }
    if (details.fulfillment !== "pickup" && details.fulfillment !== "delivery") {
      return App.refusal("Please choose pickup or delivery.", "fulfillment");
    }
    const delivery = details.fulfillment === "delivery";
    // The page's address field is disabled for pickup, so an address is used only for delivery.
    const address = delivery ? String(details.address || "").trim() : "";
    if (delivery && !address) {
      return App.refusal("Please enter a delivery address.", "address");
    }
    const time = String(details.orderTime || "").trim();
    // The page's time field always gives HH:MM; the assistant's text may not.
    if (time && !App.TIME.test(time)) {
      return App.refusal("Please give the time as HH:MM on a 24-hour clock, such as 18:30.", "orderTime");
    }
    const subtotal = this.basketTotal();
    const fee = delivery ? App.DELIVERY_FEE : 0;
    return {
      ok: true,
      name: name,
      fulfillment: details.fulfillment,
      address: address,
      destination: delivery ? `Delivery to ${address}` : "Pickup at Lagos Fresh Market, Mile 12 Market",
      when: time || "as soon as possible",
      items: this.basketLines(),
      subtotal: App.money(subtotal),
      deliveryFee: App.money(fee),
      total: App.money(subtotal + fee),
    };
  }

  /**
   * Make the order from a check that passed, with a new order number. The page and the
   * bridge's order window both use it.
   *
   * :param check: The result of checkOrder() when it passed.
   * :return: The order: its number, name, pickup or delivery, address, time, items, fee and total.
   */
  static orderFrom(check) {
    return {
      orderId: `LFM-${App.now().getTime()}`,
      name: check.name,
      fulfillment: check.fulfillment,
      address: check.address,
      destination: check.destination,
      when: check.when,
      items: check.items,
      subtotal: check.subtotal,
      deliveryFee: check.deliveryFee,
      total: check.total,
    };
  }

  /**
   * Place the demo order for the whole basket, show its confirmation and empty the basket.
   * Nothing is paid, sent or delivered. It leaves the page's form and focus alone.
   *
   * :param details: The same details as checkOrder().
   * :return: {ok: true, order, basket}, or a refusal from checkOrder().
   */
  placeOrder(details) {
    const check = this.checkOrder(details);
    if (!check.ok) {
      return check;
    }
    const order = App.orderFrom(check);
    document.querySelector("#order-summary").textContent =
      `${order.name}, your order ${order.orderId} is received. ${order.destination}, ${order.when}.`;
    const rows = [];
    for (const line of order.items) {
      rows.push(App.element("li", `${line.quantity} × ${line.name} — ${line.lineTotal}`));
    }
    document.querySelector("#order-items").replaceChildren(...rows);
    document.querySelector("#order-total").textContent =
      `Subtotal: ${order.subtotal}. Delivery fee: ${order.deliveryFee}. Total: ${order.total}`;
    this.latestOrder = order;
    this.basket.clear();
    this.version += 1;
    this.renderBasket();
    // An old refusal on the page's form must not sit next to the new confirmation.
    this.nameField.setCustomValidity("");
    this.address.setCustomValidity("");
    this.timeField.setCustomValidity("");
    this.confirmation.hidden = false;
    return {
      ok: true,
      order: JSON.parse(JSON.stringify(order)),
      basket: this.basketState(),
    };
  }

  /**
   * Find the form field a refusal is about.
   *
   * :param field: The refusal's field name.
   * :return: The form field, or null when the refusal is not about one.
   */
  formField(field) {
    if (field === "customerName") {
      return this.nameField;
    }
    if (field === "address") {
      return this.address;
    }
    if (field === "orderTime") {
      return this.timeField;
    }
    return null;
  }

  /**
   * Handle the checkout form: place the order with the basket the visitor sees, or show
   * the site's message on the field it is about. Then reset the form and focus the
   * confirmation.
   *
   * :param event: The submit event.
   */
  onSubmit(event) {
    event.preventDefault();
    if (!this.basket.size) {
      return;
    }
    const result = this.placeOrder({
      customerName: this.nameField.value,
      fulfillment: this.fulfillment.value,
      address: this.address.value,
      orderTime: this.timeField.value,
      expectedVersion: this.version,
    });
    if (!result.ok) {
      const field = this.formField(result.field);
      if (field !== null) {
        field.setCustomValidity(result.reason);
        this.form.reportValidity();
      } else {
        // The form cannot cause these, but say why nothing happened anyway.
        document.querySelector("#basket-status").textContent = result.reason;
      }
      return;
    }
    this.form.reset();
    this.updateFulfillment();
    this.confirmation.focus();
  }

  /**
   * Clear a field's message as soon as the visitor edits it.
   *
   * :param event: The input event.
   */
  clearMessage(event) {
    event.target.setCustomValidity("");
  }
}

// Start only on the site's page. The action bridge (bridge/bridge-actions.js) imports this
// file for the catalogue and its helpers, in a frame that has none of the page's elements.
if (typeof document !== "undefined" && document.querySelector("#menu-items")) {
  App.page = new App();
  App.page.start();
}
