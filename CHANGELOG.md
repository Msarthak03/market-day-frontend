# Market Day changelog

Dates follow India Standard Time. Each entry links to the implementation and includes a way to check the behavior.

## 2026-12-31 · Accessible sign-in and registration errors

[ed01c36](https://github.com/Msarthak03/market-day-frontend/commit/ed01c36) connects each field to its label and validation message. Assistive technology can identify invalid fields and announce updated feedback. The form explains the 15-character username limit and invalid email format.

**How to check** — Submit an incomplete form. Inspect a failing input in the accessibility tree and confirm its name, invalid state and error description. Correct the value and check that the error clears.

## 2026-12-30 · Keyboard navigation

[522571a](https://github.com/Msarthak03/market-day-frontend/commit/522571a) labels the shopping navigation and returns focus to the account menu trigger when Escape closes the menu. Moving focus outside the menu also closes it.

**How to check** — Open the account menu with the keyboard, move to a menu item and press Escape. Confirm that focus returns to the trigger. Reopen it and tab out to check dismissal.

## 2026-12-29 · Standalone storefront

[b5c08aa](https://github.com/Msarthak03/market-day-frontend/commit/b5c08aa) published the React storefront as a separate repository with local setup instructions, product photography and a checkout browser test.

**How to check** — Follow the [setup and verification guide](README.md#run-locally). Run the frontend checks before connecting a disposable test environment for browser tests.
