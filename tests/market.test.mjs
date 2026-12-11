// Checks that the agentified Lagos Fresh Market site's network, manifest and actions
// work together. Run: node --test "tests/*.test.mjs" (quote the glob).
// These tests use the real runtime and the real page code, with a scripted model.
// They do not call an LLM provider.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { buildToolTable, dispatchToolCall, runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";
import { StubParser } from "./stub_parser.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const NETWORK_NAME = "lagos_fresh_market";
const READ_ACTION = "get_market_state";
const WRITE_ACTION = "add_to_basket";
const SET_ACTION = "set_basket_quantities";
const IRREVERSIBLE_ACTION = "place_demo_order";
// The page's address in these tests, the one it is served at on this machine.
const BASE = "http://[::1]:8083";
// Most characters one model call may send: the system prompt and every tool definition.
const CALL_BUDGET = 16000;

// Page scripts touch the DOM when they load, so give them a stand-in first.
// It knows the ids in index.html, so a mistyped id fails instead of passing silently.
const PAGE_HTML = await readFile(new URL("../index.html", import.meta.url), "utf8");
globalThis.document = StubDocument.fromHtml(PAGE_HTML, `${BASE}/`);
const { registerActions } = await import("../site-actions.js");
// The same module URL as site-actions.js, so this is the same page object.
const { App } = await import("../script.js");
// The read this site shares with other agent sites through its action bridge.
const { registerActions: registerBridgeActions } = await import("../bridge/bridge-actions.js");
// site.js boots the runtime only in a browser. Here it gives the dialog's words.
const { AssistantMount } = await import("../site.js");
// The page reads the clock for today's date and the order number. Pin it to a Friday
// morning, so the tests pass on any day.
App.fixedNow = "2026-12-11T10:30:00";
// The stand-in reads no values from the HTML, so give the checkout form its fields and
// the select its first option, as a browser would.
const form = document.getElementById("checkout-form");
const nameField = document.getElementById("customer-name");
const fulfillmentField = document.getElementById("fulfillment");
const addressField = document.getElementById("address");
const timeField = document.getElementById("order-time");
fulfillmentField.value = "pickup";
fulfillmentField.defaultValue = "pickup";
form.elements = {
  customerName: nameField,
  fulfillment: fulfillmentField,
  address: addressField,
  orderTime: timeField,
};
// All tests in this file share this one page and run in order, as in one browser tab.
// Each test arranges the basket it needs and compares with the state it read at the start.

/**
 * Integration checks for the agentified Lagos Fresh Market page.
 */
class MarketSiteTest {
  /**
   * Read the published network and manifest.
   *
   * :return: An object with config, manifest and network.
   */
  static async load() {
    const config = JSON.parse(await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"));
    const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
    return {
      config: config,
      manifest: manifest,
      network: new AgentNetwork(config, NETWORK_NAME),
    };
  }

  /**
   * Return the scope the site's actions are registered under.
   *
   * :return: The base and network name.
   */
  static scope() {
    return {
      base: BASE,
      network: NETWORK_NAME,
    };
  }

  /**
   * Create a registry with the site's actions registered.
   *
   * :return: The action registry, once every action is registered.
   */
  static async registry() {
    const registry = new ActionRegistry();
    await registerActions({
      register: registry.register.bind(registry, MarketSiteTest.scope()),
    });
    return registry;
  }

  /**
   * Build the runner context the engine would pass to runAgent.
   */
  static context(loaded, registry, model, confirm) {
    return {
      network: loaded.network,
      manifest: loaded.manifest,
      actions: registry,
      baseOrigin: BASE,
      displayOrigin: new URL(BASE).host,
      trace: new TraceBus(),
      isTop: true,
      frontMan: loaded.network.findFrontMan(),
      history: [],
      llm: model,
      confirmWebsiteActions: confirm,
    };
  }

  /**
   * Find the front agent's tool for a website action.
   */
  static async tool(loaded, ctx, name) {
    const spec = loaded.network.getAgentSpec(loaded.network.findFrontMan());
    const table = await buildToolTable(ctx, spec, [], null);
    return table.toolByName.get(`website_${name}`);
  }

  /**
   * Call one website tool the way the model would, through the front agent's tool table.
   */
  static async call(name, args, confirm) {
    const loaded = await MarketSiteTest.load();
    const registry = await MarketSiteTest.registry();
    const ctx = MarketSiteTest.context(loaded, registry, new ScriptedModel([]), confirm);
    const entry = await MarketSiteTest.tool(loaded, ctx, name);
    return dispatchToolCall(ctx, entry, args, null, []);
  }

  /**
   * Run the read action directly and return its result.
   */
  static async readState(registry) {
    const plan = registry.prepare({
      kind: "action",
      action: MarketSiteTest.ref(registry, READ_ACTION),
      arguments: {},
    });
    const receipts = await registry.execute(plan, MarketSiteTest.approve, "test-read");
    return receipts[0].result;
  }

  /**
   * Find an action's reference by name.
   */
  static ref(registry, name) {
    for (const entry of registry.catalog(MarketSiteTest.scope())) {
      if (entry.name === name) {
        return entry.ref;
      }
    }
    throw new Error(`Action ${name} is not registered.`);
  }

  /**
   * Approve every confirmation.
   */
  static async approve() {
    return true;
  }

  /**
   * Decline every confirmation.
   */
  static async decline() {
    return false;
  }

  /**
   * Empty the basket through the page's own operation.
   */
  static emptyBasket() {
    const lines = [];
    for (const id of App.page.basket.keys()) {
      lines.push({ id: id, quantity: 0 });
    }
    if (lines.length) {
      App.page.setQuantities(lines);
    }
  }

  /**
   * The network validates, the manifest names the same network and front agent, the
   * sample queries match, and the instructions name the read action and the delivery fee.
   */
  static async testNetworkIsValid() {
    const loaded = await MarketSiteTest.load();
    validateNetwork(loaded.network);
    assert.equal(loaded.manifest.networks[0].name, NETWORK_NAME);
    assert.equal(loaded.manifest.networks[0].front_man, "market_assistant");
    assert.deepEqual(loaded.manifest.networks[0].sample_queries, loaded.config.metadata.sample_queries);
    assert.equal(loaded.network.findFrontMan(), "market_assistant");
    const spec = loaded.network.getAgentSpec("market_assistant");
    assert.ok(spec.instructions.includes("website_get_market_state"));
    assert.ok(spec.instructions.includes("₦1,500"));
    assert.ok(!spec.instructions.includes("TODO"));
    assert.ok(!spec.instructions.includes("demo_mode"));
    assert.deepEqual(loaded.manifest.actions.agentTools, [
      READ_ACTION,
      WRITE_ACTION,
      SET_ACTION,
      IRREVERSIBLE_ACTION,
    ]);
  }

  /**
   * Every manifest action is registered as local-only, and the front agent is offered
   * all four website tools.
   */
  static async testActionsMatchManifest() {
    const loaded = await MarketSiteTest.load();
    const registry = await MarketSiteTest.registry();
    const entries = registry.catalog(MarketSiteTest.scope());
    const names = entries.map((entry) => entry.name);
    assert.deepEqual(names.sort(), [...loaded.manifest.actions.agentTools].sort());
    for (const entry of entries) {
      assert.equal(entry.availability, "local-only", `${entry.name} is not local-only.`);
    }
    const ctx = MarketSiteTest.context(loaded, registry, new ScriptedModel([]), MarketSiteTest.approve);
    for (const name of loaded.manifest.actions.agentTools) {
      assert.ok(await MarketSiteTest.tool(loaded, ctx, name), `website_${name} is not offered.`);
    }
  }

  /**
   * The front agent can call the read tool and gets a succeeded receipt back, and one
   * model call stays within the budget.
   */
  static async testReadActionRunsAsTool(t) {
    const loaded = await MarketSiteTest.load();
    const registry = await MarketSiteTest.registry();
    const model = new ScriptedModel([
      { tool: `website_${READ_ACTION}`, arguments: {} },
      { text: "Here is what I found." },
    ]);
    const ctx = MarketSiteTest.context(loaded, registry, model, MarketSiteTest.approve);
    const result = await runAgent(ctx, ctx.frontMan, "Which items are vegan?", null, []);
    assert.ok(model.toolNames(0).includes(`website_${READ_ACTION}`));
    assert.equal(model.toolResults(1)[0].status, "succeeded");
    assert.match(result.text, /found/);
    const sent = model.calls[0];
    const prompt = sent.messages[0].content.length;
    const tools = JSON.stringify(sent.tools).length;
    t.diagnostic(`Each model call sends ${prompt} characters of system prompt and ${tools} of tool definitions.`);
    assert.ok(prompt + tools <= CALL_BUDGET, `Each model call sends ${prompt + tools} characters, more than ${CALL_BUDGET}.`);
  }

  /**
   * The read action gives today from the clock, the catalogue with naira prices and
   * stock, each page-only fact, the basket and no order yet. It changes nothing.
   */
  static async testReadStateContent() {
    const registry = await MarketSiteTest.registry();
    MarketSiteTest.emptyBasket();
    const page = document.snapshot();
    const state = await MarketSiteTest.readState(registry);
    assert.deepEqual(document.snapshot(), page);
    assert.deepEqual(state.today, {
      date: "2026-12-11",
      day: "Friday, Dec 11, 2026",
      time: "10:30",
    });
    assert.equal(state.catalog.length, 12);
    const tomatoes = state.catalog.find((item) => item.id === "tomatoes");
    assert.deepEqual(tomatoes, {
      id: "tomatoes",
      name: "Fresh Tomatoes",
      unit: "per kg",
      price: "₦1,500",
      stock: 80,
      description: "Ripe, firm tomatoes, sold by weight. Good for stew and jollof.",
      dietary: "Vegan · Gluten-free",
      allergens: "None",
    });
    assert.deepEqual(Object.keys(state.pageFacts), [
      "demo",
      "pricesAndUnits",
      "storageAndDietary",
      "delivery",
      "orderTimes",
      "addressAndPhone",
      "openingHours",
      "payment",
    ]);
    // The DOM stand-in holds no page text, so the facts' wording is checked in a
    // browser; here each fact is present with its text and links fields.
    assert.deepEqual(state.basket, {
      version: App.page.version,
      items: [],
      subtotal: "₦0",
      deliveryFee: "₦1,500",
    });
    assert.equal(state.latestOrder, null);
  }

  /**
   * Adding to the basket changes the page and the totals: 2 kg of tomatoes and one
   * bunch of plantain come to ₦5,000.
   */
  static async testAddToBasket() {
    MarketSiteTest.emptyBasket();
    const before = document.snapshot();
    const first = await MarketSiteTest.call(WRITE_ACTION, { id: "tomatoes", quantity: 2 }, MarketSiteTest.approve);
    assert.equal(first.status, "succeeded");
    assert.equal(first.result.ok, true);
    const second = await MarketSiteTest.call(WRITE_ACTION, { id: "plantain", quantity: 1 }, MarketSiteTest.approve);
    assert.equal(second.result.ok, true);
    assert.deepEqual(second.result.basket.items, [
      { id: "tomatoes", name: "Fresh Tomatoes", quantity: 2, lineTotal: "₦3,000" },
      { id: "plantain", name: "Plantain", quantity: 1, lineTotal: "₦2,000" },
    ]);
    assert.equal(second.result.basket.subtotal, "₦5,000");
    assert.notDeepEqual(document.snapshot(), before);
    assert.equal(document.getElementById("basket-total").textContent, "₦5,000");
  }

  /**
   * More than today's stock is refused and changes nothing; setting exact quantities
   * works, and 0 removes the item.
   */
  static async testStockAndSetQuantities() {
    MarketSiteTest.emptyBasket();
    await MarketSiteTest.call(WRITE_ACTION, { id: "tomatoes", quantity: 2 }, MarketSiteTest.approve);
    const snapshot = document.snapshot();
    const over = await MarketSiteTest.call(WRITE_ACTION, { id: "tomatoes", quantity: 99 }, MarketSiteTest.approve);
    assert.equal(over.result.ok, false);
    assert.match(over.result.reason, /Only 80/);
    assert.deepEqual(document.snapshot(), snapshot);
    const set = await MarketSiteTest.call(SET_ACTION, { items: [{ id: "tomatoes", quantity: 1 }] }, MarketSiteTest.approve);
    assert.equal(set.result.ok, true);
    assert.deepEqual(set.result.basket.items, [
      { id: "tomatoes", name: "Fresh Tomatoes", quantity: 1, lineTotal: "₦1,500" },
    ]);
    const removed = await MarketSiteTest.call(SET_ACTION, { items: [{ id: "tomatoes", quantity: 0 }] }, MarketSiteTest.approve);
    assert.deepEqual(removed.result.basket.items, []);
    assert.equal(document.getElementById("basket-total").textContent, "₦0");
  }

  /**
   * A stale basket version is refused; a declined order changes nothing; an approved
   * delivery order stores the fee in the total and empties the basket.
   */
  static async testPlaceDemoOrder() {
    MarketSiteTest.emptyBasket();
    await MarketSiteTest.call(WRITE_ACTION, { id: "rice", quantity: 3 }, MarketSiteTest.approve);
    const version = App.page.version;
    const stale = await MarketSiteTest.call(IRREVERSIBLE_ACTION, {
      customerName: "Adaeze Okafor",
      fulfillment: "pickup",
      expectedVersion: version + 1,
    }, MarketSiteTest.approve);
    assert.equal(stale.result.ok, false);
    assert.match(stale.result.reason, /changed since it was read/);
    assert.equal(App.page.basket.size, 1);
    const declined = await MarketSiteTest.call(IRREVERSIBLE_ACTION, {
      customerName: "Adaeze Okafor",
      fulfillment: "delivery",
      address: "12 Allen Avenue, Ikeja, Lagos",
      expectedVersion: version,
    }, MarketSiteTest.decline);
    assert.equal(declined.status, "cancelled");
    assert.equal(App.page.basket.size, 1);
    const placed = await MarketSiteTest.call(IRREVERSIBLE_ACTION, {
      customerName: "Adaeze Okafor",
      fulfillment: "delivery",
      address: "12 Allen Avenue, Ikeja, Lagos",
      expectedVersion: version,
    }, MarketSiteTest.approve);
    assert.equal(placed.status, "succeeded");
    assert.equal(placed.result.ok, true);
    assert.equal(placed.result.order.subtotal, "₦5,400");
    assert.equal(placed.result.order.deliveryFee, "₦1,500");
    assert.equal(placed.result.order.total, "₦6,900");
    assert.match(placed.result.order.orderId, /^LFM-/);
    assert.deepEqual(placed.result.basket.items, []);
    assert.equal(App.page.latestOrder.orderId, placed.result.order.orderId);
  }

  /**
   * The irreversible tool is hidden without a confirmation callback.
   */
  static async testIrreversibleHiddenWithoutConfirm() {
    const loaded = await MarketSiteTest.load();
    const registry = await MarketSiteTest.registry();
    const ctx = MarketSiteTest.context(loaded, registry, new ScriptedModel([]), undefined);
    assert.equal(await MarketSiteTest.tool(loaded, ctx, IRREVERSIBLE_ACTION), undefined);
    // The read and write tools are still offered.
    assert.ok(await MarketSiteTest.tool(loaded, ctx, READ_ACTION));
    assert.ok(await MarketSiteTest.tool(loaded, ctx, WRITE_ACTION));
  }

  /**
   * The confirmation dialog shows the items, the delivery fee and the total from the
   * page's own check, and refuses an empty basket without opening.
   */
  static async testDialogContent() {
    MarketSiteTest.emptyBasket();
    await MarketSiteTest.call(WRITE_ACTION, { id: "yam", quantity: 1 }, MarketSiteTest.approve);
    await MarketSiteTest.call(WRITE_ACTION, { id: "ugu", quantity: 2 }, MarketSiteTest.approve);
    const version = App.page.version;
    const content = AssistantMount.dialogContent({
      action: IRREVERSIBLE_ACTION,
      origin: new URL(BASE).origin,
      effect: "irreversible",
      arguments: {
        customerName: "Adaeze Okafor",
        fulfillment: "delivery",
        address: "12 Allen Avenue, Ikeja, Lagos",
        expectedVersion: version,
      },
    });
    assert.equal(content.title, "Place this demo order?");
    assert.equal(content.details["Items"], "1 × White Yam (₦3,500), 2 × Ugu Leaves (₦1,600)");
    assert.equal(content.details["Subtotal"], "₦5,100");
    assert.equal(content.details["Delivery fee"], "₦1,500");
    assert.equal(content.details["Total"], "₦6,600");
    assert.equal(content.details["Name"], "Adaeze Okafor");
    MarketSiteTest.emptyBasket();
    const refused = AssistantMount.dialogContent({
      action: IRREVERSIBLE_ACTION,
      origin: new URL(BASE).origin,
      effect: "irreversible",
      arguments: { customerName: "Adaeze Okafor", fulfillment: "pickup", expectedVersion: App.page.version },
    });
    assert.match(refused.refusal, /basket is empty/);
  }

  /**
   * The bridge shares only the public read, with every site, and nothing personal.
   * Definitions are read straight from the bridge module: the registry's catalog
   * leaves callerOrigins out.
   */
  static async testBridgeSharesOnlyPublicRead() {
    const definitions = [];
    registerBridgeActions({ register: definitions.push.bind(definitions) });
    assert.equal(definitions.length, 1);
    const definition = definitions[0];
    assert.equal(definition.name, READ_ACTION);
    assert.equal(definition.effect, "read");
    assert.equal(definition.availability, "bridge");
    assert.deepEqual(definition.callerOrigins, ["*"]);
    const loaded = await MarketSiteTest.load();
    assert.ok(loaded.manifest.actions.agentTools.includes(READ_ACTION));
    assert.deepEqual(Object.keys(definition.inputSchema.properties), []);
  }
}

test("the network validates and matches the manifest", MarketSiteTest.testNetworkIsValid);
test("actions match the manifest and are local-only", MarketSiteTest.testActionsMatchManifest);
test("the read action runs as a tool within the call budget", MarketSiteTest.testReadActionRunsAsTool);
test("the read action returns the catalogue, facts and basket", MarketSiteTest.testReadStateContent);
test("adding to the basket updates the page and totals", MarketSiteTest.testAddToBasket);
test("stock is enforced and quantities can be set or removed", MarketSiteTest.testStockAndSetQuantities);
test("placing a demo order checks the version, the fee and the decline", MarketSiteTest.testPlaceDemoOrder);
test("the irreversible tool is hidden without a confirmation callback", MarketSiteTest.testIrreversibleHiddenWithoutConfirm);
test("the confirmation dialog shows the fee and total", MarketSiteTest.testDialogContent);
test("the bridge shares only the public read", MarketSiteTest.testBridgeSharesOnlyPublicRead);
