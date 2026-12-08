/**
 * Close open header disclosures on Escape while leaving native dialogs alone.
 * Restore focus only when it was inside a disclosure being closed.
 * @param {KeyboardEvent} event
 * @param {Document} [root=document]
 */
export function dismissHeaderDisclosures(event, root = document) {
  if (
    event.key !== "Escape" ||
    event.defaultPrevented ||
    root.querySelector("dialog[open]")
  )
    return false;

  const disclosures = /** @type {HTMLDetailsElement[]} */ (
    [...root.querySelectorAll("header details[open]")]
  );
  if (!disclosures.length) return false;

  const focused = disclosures.find((disclosure) =>
    disclosure.contains(root.activeElement),
  );
  for (const disclosure of disclosures) disclosure.open = false;

  const trigger = focused?.querySelector("summary");
  if (typeof trigger?.focus === "function")
    trigger.focus({ preventScroll: true });
  return true;
}

/**
 * Keep sequential focus navigation inside an open native modal dialog.
 * Browsers handle the middle of the tab order; this wraps the two boundaries.
 * @param {KeyboardEvent} event
 * @param {Document} [root=document]
 */
export function wrapModalTab(event, root = document) {
  if (event.key !== "Tab" || event.defaultPrevented) return false;

  const dialog = /** @type {HTMLDialogElement|null} */ (
    root.querySelector("dialog[open]")
  );
  if (!dialog) return false;

  const controls = [
    ...dialog.querySelectorAll(
      'a[href],button:not(:disabled),input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])',
    ),
  ].filter((element) => {
    const control = /** @type {HTMLElement} */ (element);
    const view = element.ownerDocument?.defaultView;
    return (
      typeof control.focus === "function" &&
      canRestoreFocus(control) &&
      (!view || view.getComputedStyle(element).visibility !== "hidden") &&
      !element.closest('[aria-hidden="true"],[inert]')
    );
  });
  const first = controls[0];
  const last = controls.at(-1);
  const target = event.shiftKey ? last : first;
  if (!target) return false;

  const active = root.activeElement;
  const atBoundary = event.shiftKey ? active === first : active === last;
  if (!dialog.contains(active) || atBoundary) {
    event.preventDefault();
    /** @type {HTMLElement} */ (target).focus({ preventScroll: true });
    return true;
  }
  return false;
}

/** @param {HTMLElement|null} target */
export function canRestoreFocus(target) {
  if (!target?.isConnected || !target.getClientRects().length) return false;
  const closedDisclosure = target.closest("details:not([open])");
  if (!closedDisclosure) return true;
  return (
    closedDisclosure.querySelector("summary") === target &&
    !closedDisclosure.parentElement?.closest("details:not([open])")
  );
}

/**
 * Move focus to a connected, enabled target without scrolling the page.
 * @param {HTMLElement|null|undefined} target
 */
export function focusElement(target) {
  if (
    !target?.isConnected ||
    typeof target.focus !== "function" ||
    target.hasAttribute("disabled")
  )
    return false;

  target.focus({ preventScroll: true });
  return target.ownerDocument.activeElement === target;
}
