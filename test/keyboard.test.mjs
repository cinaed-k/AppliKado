import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  canRestoreFocus,
  dismissHeaderDisclosures,
  focusElement,
  wrapModalTab,
} from "../src/keyboard.mjs";

function setup({ dialog = false, inside = true } = {}) {
  const trigger = {
    /** @type {FocusOptions|null} */
    focusOptions: null,
    /** @param {FocusOptions} options */
    focus(options) {
      this.focusOptions = options;
    },
  };
  const disclosure = {
    open: true,
    contains(element) {
      return inside && element === "menu-item";
    },
    querySelector(selector) {
      return selector === "summary" ? trigger : null;
    },
  };
  const root = /** @type {Document} */ (/** @type {unknown} */ ({
    activeElement: inside ? "menu-item" : "outside",
    querySelector(selector) {
      return selector === "dialog[open]" && dialog ? {} : null;
    },
    querySelectorAll(selector) {
      return selector === "header details[open]" && disclosure.open
        ? [disclosure]
        : [];
    },
  }));
  return { root, disclosure, trigger };
}

/** @param {boolean} defaultPrevented */
function escape(defaultPrevented = false) {
  return /** @type {KeyboardEvent} */ (/** @type {unknown} */ ({
    key: "Escape",
    defaultPrevented,
  }));
}

test("Escape closes header disclosures and restores focus to their trigger", () => {
  const { root, disclosure, trigger } = setup();
  assert.equal(dismissHeaderDisclosures(escape(), root), true);
  assert.equal(disclosure.open, false);
  assert.deepEqual(trigger.focusOptions, { preventScroll: true });
});

test("Escape leaves native dialogs and already-handled key events alone", () => {
  const modal = setup({ dialog: true });
  assert.equal(dismissHeaderDisclosures(escape(), modal.root), false);
  assert.equal(modal.disclosure.open, true);
  assert.equal(modal.trigger.focusOptions, null);

  const handled = setup();
  assert.equal(dismissHeaderDisclosures(escape(true), handled.root), false);
  assert.equal(handled.disclosure.open, true);
});

test("Escape does not move focus when it was outside the disclosure", () => {
  const { root, disclosure, trigger } = setup({ inside: false });
  assert.equal(dismissHeaderDisclosures(escape(), root), true);
  assert.equal(disclosure.open, false);
  assert.equal(trigger.focusOptions, null);
});

test("dialog focus restoration skips controls hidden in a closed disclosure", () => {
  const summary = /** @type {HTMLElement} */ (/** @type {unknown} */ ({}));
  const closedMenu = /** @type {HTMLElement} */ (/** @type {unknown} */ ({
    querySelector: () => summary,
    parentElement: null,
  }));
  const child = /** @type {HTMLElement} */ (/** @type {unknown} */ ({
    isConnected: true,
    getClientRects: () => [{}],
    closest: () => closedMenu,
  }));
  Object.assign(summary, {
    isConnected: true,
    getClientRects: () => [{}],
    closest: () => closedMenu,
  });
  assert.equal(canRestoreFocus(child), false);
  assert.equal(canRestoreFocus(summary), true);
  assert.equal(
    canRestoreFocus(
      /** @type {HTMLElement} */ (/** @type {unknown} */ ({
        isConnected: true,
        getClientRects: () => [{}],
        closest: () => null,
      })),
    ),
    true,
  );
});

test("focusElement moves focus to a connected enabled target without scrolling", () => {
  const document = /** @type {Document} */ (/** @type {unknown} */ ({ activeElement: null }));
  const target = /** @type {FocusTarget} */ (/** @type {unknown} */ ({
    isConnected: true,
    ownerDocument: document,
    focusOptions: null,
    hasAttribute: () => false,
    /** @this {FocusTarget} @param {FocusOptions} options */
    focus(options) {
      this.focusOptions = options;
      Object.defineProperty(document, "activeElement", { value: target, configurable: true });
    },
  }));
  assert.equal(focusElement(target), true);
  assert.deepEqual(target.focusOptions, { preventScroll: true });
  assert.equal(focusElement(null), false);
});

/** @typedef {HTMLElement & {focusOptions: FocusOptions|null}} FocusTarget */
test("modal Tab and Shift+Tab wrap at the dialog boundaries", () => {
  const focus = () => /** @type {FocusTarget} */ (/** @type {unknown} */ ({
    isConnected: true,
    focusOptions: null,
    getClientRects: () => [{}],
    closest: () => null,
    /** @this {FocusTarget} @param {FocusOptions} options */
    focus(options) { this.focusOptions = options; },
  }));
  const first = focus();
  const last = focus();
  const dialog = /** @type {HTMLDialogElement} */ (/** @type {unknown} */ ({
    querySelectorAll: () => [first, last],
    contains: (element) => element === first || element === last,
  }));
  let active = last;
  const root = /** @type {Document} */ (/** @type {unknown} */ ({
    get activeElement() { return active; },
    querySelector: (selector) => selector === "dialog[open]" ? dialog : null,
  }));
  const makeTab = (shiftKey = false) => {
    let defaultPrevented = false;
    return /** @type {KeyboardEvent} */ (/** @type {unknown} */ ({
      key: "Tab",
      shiftKey,
      get defaultPrevented() { return defaultPrevented; },
      preventDefault() { defaultPrevented = true; },
    }));
  };

  const forward = makeTab();
  assert.equal(wrapModalTab(forward, root), true);
  assert.equal(forward.defaultPrevented, true);
  assert.deepEqual(first.focusOptions, { preventScroll: true });

  active = first;
  const backward = makeTab(true);
  assert.equal(wrapModalTab(backward, root), true);
  assert.equal(backward.defaultPrevented, true);
  assert.deepEqual(last.focusOptions, { preventScroll: true });
});

test("both editions install the shared disclosure Escape handler", () => {
  const offline = readFileSync(new URL("../src/app.mjs", import.meta.url), "utf8");
  const online = readFileSync(new URL("../online/client.mjs", import.meta.url), "utf8");
  const builder = readFileSync(new URL("../online/build.mjs", import.meta.url), "utf8");
  const search = readFileSync(new URL("../src/polish.mjs", import.meta.url), "utf8");
  assert.match(offline, /import \{ dismissHeaderDisclosures, focusElement, wrapModalTab \} from "\.\/keyboard\.mjs"/);
  assert.match(offline, /dismissHeaderDisclosures\(event\)/);
  assert.match(offline, /wrapModalTab\(event\)/);
  assert.match(online, /import \{canRestoreFocus,dismissHeaderDisclosures,focusElement,wrapModalTab\} from "\.\.\/src\/keyboard\.mjs"/);
  assert.match(online, /dismissHeaderDisclosures\(e\)/);
  assert.match(online, /wrapModalTab\(e\)/);
  assert.match(search, /canRestoreFocus\(opener\)/);
  assert.match(search, /canRestoreFocus\(el\)/);
  assert.match(builder, /"opportunity-content","keyboard"/);
});
