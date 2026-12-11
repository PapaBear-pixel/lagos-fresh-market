// The actions this site shares with other agent sites, through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no market
// page. So it reads the catalogue and the clock, and fetches the page's HTML for its facts.
// The read has the name the page's own action has (site-actions.js), so the network's
// instructions fit both. No write is shared: other sites' visitors order on this page.
import { App } from "../script.js";
// Parsing a page needs the runtime's Trusted Types policy where the site turns them on.
import { trustedHtml } from "../runtime/trusted-types.js";

/**
 * Shares one read with the agent sites that call this site's network: the catalogue,
 * today's date and time, and the page's facts, such as opening hours, delivery and the
 * address. It returns only facts the public page already shows, so any site may call it.
 *
 * A partner's agent calls it from the partner's page. The read runs here, in a hidden
 * frame on this site's origin. A partner has no basket, so the page's basket actions
 * are left out.
 */
class BridgeActions {
  /**
   * Every site on the web. This read returns only what the public page shows:
   * catalogue, prices, stock, hours, delivery and payment notes. It never returns a
   * basket, an order or anything personal.
   */
  static EVERY_SITE = ["*"];

  /**
   * The site's page, next to this folder.
   */
  static PAGE = new URL("../index.html", import.meta.url).href;

  /**
   * Register the shared read with the bridge's registry.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  /**
   * Describe the shared read of the catalogue, the clock and the page's facts.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_market_state",
      description: "Read the catalogue (ids, prices in naira, unit, stock today, description, dietary labels, allergens), today's date and time, and the page's facts with links: prices and units, storage and dietary notes, delivery, order times, address, phone, opening hours and payment. Changes nothing. Call it before answering about any of these.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Read the catalogue and the clock, and the facts from the page's HTML.
   *
   * :return: A promise of today, the catalogue and the page's facts.
   */
  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      today: App.today(),
      catalog: App.catalogState(),
      pageFacts: App.factsIn(page),
    };
  }

  /**
   * Fetch one of the site's pages and parse it, so its facts can be read as on the page.
   *
   * :param url: The page's address.
   * :return: A promise of the parsed document, with links resolved against the page.
   * :raises Error: When there is no DOMParser, or the page cannot be read.
   */
  static async readPage(url) {
    // Check first: Node has fetch but no DOMParser, so a test never sends a real request.
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    // A parsed page resolves links against this frame's address. A base element makes
    // them resolve against the page's own address, as they do on the page.
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
