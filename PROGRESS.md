# VibeMart: Progress Report

29 December 2026. Checked against the Git history, the branches and the code. The app was not run for this report.

## 1. What was done

**On `main` (pushed)**

- **Project report:** `PROJECT_REPORT.md` describes the whole project. It was written before the redesigns, so parts of it are now out of date.
- **One copy of the project:** the repo has one `Frontend` and one `Backend`. The duplicate was outside Git, so its removal is not in the history.
- **Secrets:** moved to `Backend/demo/secrets.properties`, which Git ignores. An empty example file is included.
- **Home page:** the pending work was committed: local images, urgency banner, "why us" and policy sections.
- **Store redesign:**
  - Notifications are saved in the database, and reviews were fixed.
  - Login survives a page refresh.
  - The products page is new, with working search, filters and sorting.
  - The product page is new.
  - Build, lint and browser warnings were fixed.

**On `feature/account-cart-redesign` only (not on `main`)**

- One shared set of forms for login, sign up, name and address.
- Passwords are hashed. Old plain text passwords are hashed at the next login.
- Forgot password by email. The link works once and is set to expire after 15 minutes.
- The server checks the login token before it shows, changes or deletes an account.
- New cart and checkout, and an animation when a product is added to the cart.
- New notification and profile menus in the navbar.

## 2. Current branch status

| Branch | Status |
|---|---|
| `main` | Has everything up to the store redesign (`1ed8122`), plus this report |
| `feature/account-cart-redesign` | 5 commits ahead of `1ed8122`, last commit `6153254`. **Local only: not pushed, not merged.** |
| `feature/store-redesign`, `chore/pending-work`, `fix/secrets`, `docs/project-report` | Pushed, and already in `main` |

## 3. What is not tested

- The account and cart pages still need the owner's review.
- The reset link expiring after 15 minutes.
- A real reset email through Gmail. The Gmail settings must first be added to `secrets.properties`.
- A real payment, including the Stripe message that marks the order as paid.
- There are no useful automated tests. The frontend has only the default template test, and the backend test only starts the app.

## 4. Open problems by priority

**Critical**

1. **Old secrets are in the public Git history.** Moving them to another file did not remove them. Every old secret must be replaced.
2. **Most API calls do not check the user.** Carts, orders, products, sellers, reviews and notifications are open to anyone who can reach the server. On `main`, account changes are open too. The feature branch fixes that part only.
3. **The server trusts the total sent by the browser.** A customer could pay less than the real price.
4. **The admin login is public.** It is in the browser code and in the README, and the server has no admin role.
5. **`main` still stores passwords as plain text.** Saving a changed address at checkout can also replace the password with an empty one. Both are fixed on the feature branch.

**High**

6. Stock goes down when a product is added to the cart, not when it is paid for. Cancelled orders do not give it back.
7. A failed payment leaves an extra pending order.

**Medium**

8. The home page uses about 25 MB of images. The largest are about 2.6 MB each.
9. Paid orders show "Unknown" in the order history, because the "confirmed" status has no label.
10. Opening `/orders` while logged out leads to `/login`, a page that does not exist.
11. `main` shows the wrong total on the order detail page. The feature branch changes this page to fix it.

## 5. Next steps

1. Replace all old secrets, then decide whether to clean the Git history or make the repo private.
2. Review the account and cart pages.
3. Add the Gmail settings, then test the reset email, the 15 minute expiry and one full payment in Stripe test mode.
4. Push the feature branch and add it to `main`. This also brings the password fixes.
5. Check the user on every private API call, and add a real admin account.
6. Calculate the order total on the server.
7. Make the home page images smaller.
8. Fix the stock and order problems, then update `PROJECT_REPORT.md` and the README.
