# VibeMart: Project Report

Written 2026-12-29 by reading the code. It describes the **working folder on that date**, including local edits that were not committed (see 2.4). Later the same day, sections 2.3, 2.4, 3, 7, 8 and 9 were updated after the secrets were moved out of the code.

**How this was checked:** I read the source and ran the two builds. I did **not** start the app, log in, make a payment, or look inside the database. Behaviour described here comes from the code, not from clicking through the app. Things I could not confirm are marked **(not sure)**.

No secret values appear in this file. Where a secret is mentioned, only its location is given.

Short names used below:

- `BE/` = `Backend/demo/src/main/java/com/example/demo/`
- `FE/` = `Frontend/react-Ecommerce/src/`

---

## 1. What the app does, and each user role

VibeMart is an online shop. Shoppers browse products, add them to a cart, pay by card with Stripe, follow their orders and write reviews. An admin screen manages products, sellers and orders.

| Role | What they can do in the UI | How the role really works |
|---|---|---|
| Guest | Browse products and read reviews | The UI blocks cart and review actions. The backend blocks nothing. |
| Buyer | Cart, checkout, orders, reviews, edit name and address | A row in the `users` table. Login returns a token, but no endpoint checks it. |
| Admin | Dashboard, products, sellers, order status | A separate login checked by the server (`AdminService.java`). |
| Seller | Nothing. Sellers cannot log in. | Only a record (company, email, status) managed by the admin and used for revenue charts. |

The `User` entity has no role field.

---

## 2. Tech stack and folder structure

### 2.1 Backend (`Backend/demo`)

- Java 21, Spring Boot 3.3.13, Maven
- Spring Web, Data JPA (Hibernate), Validation, Security
- MySQL
- MapStruct (entity/DTO mapping), Lombok (installed, barely used)
- `jjwt` 0.12.6 (creates login tokens), `stripe-java` 26.2.0, Cloudinary 1.39.0 (images)
- PayPal server SDK 1.1.0: **installed, never used**

### 2.2 Frontend (`Frontend/react-Ecommerce`)

- React 19 with Create React App (`react-scripts` 5), React Router 7
- Redux Toolkit, axios (plus `fetch` in the order code)
- Tailwind, Flowbite, Ant Design, Framer Motion
- Chart.js (admin chart), Stripe React libraries
- `recharts` and `@paypal/react-paypal-js`: **installed, never used**
- `lodash` and `@ant-design/icons` are imported but **missing from `package.json`**. They only work because other packages bring them in.

Leftover names from older projects: `EmployeeManagement` in `pom.xml`, `react-job-portal` in `package.json`.

### 2.3 Folders

```
Backend/demo/
  pom.xml
  secrets.properties           your secrets, ignored by Git
  secrets.properties.example   empty template, committed
  src/main/resources/application.properties   settings, imports the secrets file
  src/main/java/com/example/demo/
    config/       security, CORS, Stripe, Cloudinary
    controller/   REST endpoints
    service/      interfaces, impl/ holds the logic
    repository/   database access
    model/        entities
    dto/ mapper/  API shapes and conversion
Frontend/react-Ecommerce/
  public/         images, index.html
  src/
    App.js        routes, login and signup popups
    app/store.js  Redux store
    features/     Redux slices (all API calls live here)
    components/   screens
```

### 2.4 Local files that are not in git

- **Uncommitted code edits:** new home page blocks (`WhyUsBlock`, `PolicyStrip`, `UrgencyBanner`) and their images, two deleted home components, small edits to `ProductDetail.js`, `cartSlice.js`, `Order.java`, and `UserServiceImpl.java`.
- **`Backend/demo/secrets.properties`** holds your real secrets. Git ignores it. Never commit it.
- The repository root is now `VIBEMART - ECOMMERCE WEBSITE/`, with one `Backend/` and one `Frontend/`. The old duplicate copy was deleted.
- One level up, outside Git, are `Products/` (product photos, not used by the code), the project proposal `.docx`, and the old project `.zip`. The zip contains old secrets, so do not share it.

### 2.5 Where the README and the code disagree

| README says | Code says |
|---|---|
| JWT protects user sessions | Yes. Private requests check it. |
| Buyer and Admin have separate privileges | Yes. Admin actions need an admin token. |
| Guests are view-only | Only in the UI. The API accepts anything. |
| Real-time notifications | They live only in one browser tab's memory. Buyers on another device never see them. |
| Orders start as `Confirmed` | They start as `pending`. Stripe's webhook makes them `confirmed`. |
| Cancelled and paid orders cannot be changed | Cancelled orders are final, but paid orders are exactly the ones that move forward |
| `cd frontend` | The folder is `Frontend/react-Ecommerce` |
| (not mentioned) | Cloudinary is needed for images, and the Stripe webhook is needed to mark orders paid |

The README also stops in the middle of its setup section: no backend, database or Stripe steps.

---

## 3. How to run it locally

**You need:** Java 21, Maven, Node.js and npm, MySQL, a Stripe test account, the Stripe CLI, and a Cloudinary account. This PC has Java 21.0.9, Maven 3.9.14 and Node 26, and something is listening on the MySQL port 3306.

### Step 1: Database

```sql
CREATE DATABASE vibemart;
```

You must create the database yourself. Tables are created at first start (`ddl-auto=update`). There is no seed data.

### Step 2: Backend config

Copy `Backend/demo/secrets.properties.example` to `Backend/demo/secrets.properties` (Git ignores it) and fill in:

| Setting | What to put there |
|---|---|
| `spring.datasource.username` / `password` | Your MySQL login |
| `jwt.secret` | A long random Base64 string, at least 64 bytes once decoded (needed for HS512) |
| `stripe.secret.key` | Your Stripe **test** secret key |
| `stripe.webhook.secret` | The value printed by `stripe listen` in step 4 |
| `cloudinary.cloud-name`, `cloudinary.api-key`, `cloudinary.api-secret` | From your Cloudinary dashboard |

`application.properties` imports this file. It is found when the app starts from `Backend/demo`, `Backend` or the repository root, which covers the terminal, IntelliJ and VS Code. If the file is missing, startup should fail with an error naming a missing setting such as `jwt.secret`.

> **Do not reuse the old local `stripe.webhook.secret`.** It had lost the underscore after `whsec`, so every webhook should be rejected and orders would never become paid. Use a fresh value.

If MySQL reports "Public Key Retrieval is not allowed", add `&allowPublicKeyRetrieval=true` to the datasource URL (local use only). I did not test whether you need this.

### Step 3: Start the backend

```bash
cd Backend/demo
mvn spring-boot:run
```

It runs on http://localhost:8080. Quick check: http://localhost:8080/api/products/test

### Step 4: Forward Stripe webhooks (needed for payments)

```bash
stripe listen --forward-to localhost:8080/api/payments/webhook
```

Copy the secret it prints into `stripe.webhook.secret` and restart the backend.

### Step 5: Frontend

The Stripe **publishable** key is written in `FE/components/CartComponents/Cart.js:17`. It must come from the same Stripe account as the secret key. The current local pair looks like the same account, but I did not check that the keys are still active **(not sure)**.

```bash
cd Frontend/react-Ecommerce
npm install
npm start
```

It runs on http://localhost:3000. Keep that port: CORS only allows that address, and the API address `http://localhost:8080` is hard-coded in every slice.

### Step 6: First data

Set the admin login (see the README), log in at `/adminDashboard`, add a seller, then add products. While the products table is empty the shop shows built-in sample products, and those **cannot be added to the cart** (bug 14).

### Build results

| Command | Result |
|---|---|
| `mvn compile` | **Passed** (exit code 0, about 31 seconds) |
| `npm run build` | **Passed** (exit code 0, about 4 minutes) with warnings: unused variables, placeholder footer links, missing Flowbite source maps, and a large bundle (538 kB gzipped) |

Both builds used the working folder, including the uncommitted edits. A build server that sets `CI=true` would treat the frontend warnings as errors.

Tests were not run. From reading them: `App.test.js` is the default template test, looks for text that is not in the app, and has no Redux store, so it should fail. The only backend test just starts the app and needs MySQL.

---

## 4. Backend

### 4.1 Entities (`BE/model/`)

| Entity | Table | Main fields |
|---|---|---|
| `User` | `users` | name, email (unique), password, image, shipping address |
| `Product` | `products` | name, category, subCategory, price (**text**), image, stockQuantity, feature, description, sellerEmail |
| `Seller` | `sellers` | company, email (unique), status |
| `Cart` | `carts` | userEmail, list of items |
| `Order` | `orders` | orderId (UUID), userEmail, items, totalAmount, currency, address, status, payment info |
| `OrderItem` | `order_items` | productId, name, price, quantity, image |
| `Review` | `reviews` | userEmail, productId, rating, title, content, verified, likes, helpful |
| `Notification` | `notifications` | type, title, message, userEmail, data, read flag |

Embedded parts with no table of their own: `CartItem` (stored in `cart_items`), `ShippingAddress`, `PaymentInfo`.

### 4.2 Relationships

- The only real entity link is `Order` 1-to-many `OrderItem`.
- Extra list tables: `cart_items`, `product_lifestyle_images`, `review_liked_by`, `review_marked_helpful_by`.
- Everything else is linked by a plain email or id with **no foreign key**: cart to user, order to user, review to user and product, product to seller, order item to product. Deleting a user, product or seller leaves orphan rows.

### 4.3 All API endpoints (50)

**Who can call them: anyone, for all 50.** `BE/config/SecurityConfig.java:31` allows every request. "Meant for" shows who should have access.

**Users** (`/api/users`)

| Method and path | Purpose | Meant for |
|---|---|---|
| POST `/` | Sign up | Guest |
| POST `/login` | Log in, returns user and token | Guest |
| POST `/upload-image` | Upload an image (UI never calls it) | Buyer |
| GET `/` | List all users with addresses (not used) | Admin |
| GET `/{id}` | One user (not used) | Owner |
| PUT `/{id}` | Update user, including password | Owner |
| PATCH `/{id}/name-address` | Update name and address | Owner |
| DELETE `/{id}` | Delete user (not used) | Owner, Admin |

**Products** (`/api/products`)

| Method and path | Purpose | Meant for |
|---|---|---|
| GET `/test` | Health text | Anyone |
| GET `/all` | List products | Anyone |
| GET `/get/{id}` | One product (not used) | Anyone |
| POST `/add` | Add product and upload images | Admin |
| PUT `/update/{id}` | Edit product | Admin |
| DELETE `/delete/{id}` | Delete product | Admin |

**Carts** (`/api/carts`)

| Method and path | Purpose | Meant for |
|---|---|---|
| GET `/{userEmail}` | Get cart | Owner |
| POST `/{userEmail}/items` | Add item | Owner |
| PUT `/{userEmail}/items/{productId}?quantity=` | Change quantity | Owner |
| DELETE `/{userEmail}/items/{productId}` | Remove item | Owner |
| DELETE `/{userEmail}` | Empty the cart | Owner |

**Orders** (`/api/orders`)

| Method and path | Purpose | Meant for |
|---|---|---|
| POST `/` | Create order (`pending`) | Buyer |
| PUT `/{orderId}` | Edit a pending order (not used) | Owner |
| PATCH `/{orderId}/status?status=` | Move status forward | Admin |
| DELETE `/{orderId}` | Cancel a pending order | Owner |
| GET `/user/{userEmail}` | A user's orders | Owner |
| GET `/getAllOrders` | All orders | Admin |

**Payments** (`/api/payments`)

| Method and path | Purpose | Meant for |
|---|---|---|
| POST `/create-intent` | Start a Stripe payment | Order owner |
| POST `/webhook` | Stripe calls this. The Stripe signature **is** checked. | Stripe |
| GET `/webhook/health` | Health text | Developer |
| POST `/webhook/test` | Does nothing useful | Developer |

**Reviews** (`/api/reviews`)

| Method and path | Purpose | Meant for |
|---|---|---|
| GET `/all` | All reviews | Anyone |
| GET `/product/{productId}` | Reviews of a product (not used) | Anyone |
| POST `/` | Add review | Buyer |
| PUT `/{id}` | Edit review | Author |
| DELETE `/{id}` | Delete review | Author |
| POST `/{id}/like` | Like or unlike | Buyer |
| POST `/{id}/helpful` | Mark or unmark helpful | Buyer |

**Admin** (`/api/admin`): POST `/login`, GET `/customers`, GET `/reviews` (hidden ones included), PATCH `/reviews/{id}?hidden=`, DELETE `/reviews/{id}`. Admin token needed, except for the login. The public review lists leave out hidden reviews and other shoppers' emails.

**Sellers** (`/api/sellers`): GET `/`, GET `/{id}` (not used), POST `/`, PUT `/{id}`, DELETE `/{id}`. All meant for Admin.

**Notifications** (`/api/notifications`): POST `/`, GET `/user/{email}`, PATCH `/{id}/read`, PATCH `/user/{email}/read-all`, DELETE `/{id}`, DELETE `/user/{email}`. Meant for the owner. **The frontend calls none of them.**

### 4.4 Security and JWT flow

What happens now:

1. `POST /api/users/login` finds the user by email.
2. It compares the password **as plain text** (`BE/service/impl/UserServiceImpl.java:257`).
3. `BE/controller/UserController.java:126` creates an HS512 token holding the email, valid for 24 hours.
4. The frontend saves it in `localStorage`.
5. Only the user update and delete calls send it back (`FE/features/userSlice.js`).
6. **The backend never reads it.** No JWT filter or token parser exists anywhere.

Other points:

- A BCrypt encoder is set up, but password hashing was deliberately removed (`UserServiceImpl.java:151`).
- CORS allows only `http://localhost:3000`. That limits browsers, not tools such as curl.
- There is no global error handler. Errors such as "email already exists" return HTTP 500.
- `OrderDTO` has validation rules, but they do not run: `@Valid` is on the service without `@Validated`, and the controller does not use it. Only the currency is checked (`USD` or `PKR`).

---

## 5. Frontend

### 5.1 Routes (`FE/App.js:87`)

| Route | Component |
|---|---|
| `/` | `Home.js` |
| `/products` | `Products.js` |
| `/product/:id` | `ProductComponents/ProductDetail.js` |
| `/cart` | `CartComponents/Cart.js` (also checkout and payment) |
| `/orders` | `OrderComponent/OrderHistoryPage.js` |
| `/orders/:orderId` | `OrderComponent/OrderDetailPage.js` |
| `/adminDashboard/*` | `AdminComponents/AdminPanel.js` (login) and `AdminShell.js` (overview, orders, products, customers, sellers, reviews, reports) |

Login and signup are popups, not routes. The code still links to `/login` and `/forgot-password`, which **do not exist**. There is no "not found" page.

### 5.2 Redux slices (`FE/features/`)

| Slice | Store key | Holds |
|---|---|---|
| `userSlice` | `users` | Logged-in user, users known in this tab |
| `productSlice` | `products` | Products, loading status |
| `cartSlice` | `cart` | Carts by email, tax rate (8%) |
| `orderSlice` | `orders` | My orders, all orders |
| `reviewSlice` | `reviews` | All reviews |
| `sellerSlice` | `sellerList` | Sellers |
| `notificationSlice` | `notifications` | Notifications, memory only |

Redux is not saved, so **refreshing the page logs the user out** even though the token is still stored.

### 5.3 Which API each screen calls

| Screen | API calls |
|---|---|
| App start | GET `/products/all` |
| Home | GET `/reviews/all`, POST like and helpful. Featured products are hard-coded. |
| Products | Uses loaded products; GET `/products/all` on retry |
| Product detail | GET `/reviews/all`; review POST, PUT, DELETE, like, helpful; POST cart item; PATCH reduce-stock |
| Login popup | POST `/users/login`, GET `/carts/{email}` |
| Signup popup | POST `/users`, POST `/users/login` |
| Navbar | PATCH `/users/{id}/name-address` |
| Cart and checkout | GET, PUT, DELETE cart; GET products; PATCH stock; PUT `/users/{id}`; POST `/orders`; POST `/payments/create-intent`; GET `/orders/user/{email}`; Stripe directly |
| Order history and detail | GET `/orders/user/{email}`, DELETE `/orders/{id}` |
| Admin overview and reports | GET sellers, GET products, GET `/orders/getAllOrders` |
| Admin customers | GET `/admin/customers`, GET `/orders/getAllOrders` |
| Admin reviews | GET `/admin/reviews`, PATCH and DELETE `/admin/reviews/{id}` |
| Admin products | GET, POST, PUT, DELETE products |
| Admin sellers | POST, PUT, DELETE sellers |
| Admin orders | GET all orders, GET products, PATCH order status |

---

## 6. Main flows, from UI to database

### 6.1 Signup and login

1. `SignUpForm.js` checks the fields and dispatches `RegisterUser`.
2. POST `/api/users` goes to `UserController.createUser`, then `UserServiceImpl.createUser`.
3. If the email is free, a row is saved in `users` with the **plain text password**.
4. The form then logs in automatically: POST `/api/users/login` returns the user and a token.
5. `userSlice` stores the user and the token. The login popup also loads the cart.

The admin logs in at `/adminDashboard`. POST `/api/admin/login` checks the email and the hashed password from `secrets.properties` and returns an admin token.

### 6.2 Cart

1. "Add to Cart" in `ProductDetail.js` calls `addItemToCartWithNotification` in `cartSlice.js`.
2. POST `/api/carts/{email}/items` saves to `carts` and `cart_items`. The name and price come from the browser.
3. A second call, PATCH `/products/reduce-stock/{id}`, lowers `products.stock_quantity` **straight away**.
4. A local notification is added.
5. In `Cart.js`, changing or removing an item makes separate stock and cart calls. If one fails, the two no longer match.

### 6.3 Checkout and payment (Stripe)

1. `Cart.js` works out subtotal + 8% tax + shipping ($1.67, or free from $16.67).
2. The user confirms the address and types the card into Stripe's own card field. Card data never reaches this backend.
3. `placeOrderAndNotify` sends POST `/api/orders`. The order is saved as `pending` and unpaid.
4. POST `/api/payments/create-intent` creates a Stripe PaymentIntent, saves its id on the order and returns a client secret.
5. The browser calls `stripe.confirmCardPayment`.
6. If it succeeds, the cart is emptied, then the page waits 3 seconds and checks the order up to 3 times.
7. Separately, Stripe calls `/api/payments/webhook`. `PaymentServiceImpl.handlePaymentSucceeded` sets `paid = true` and status `confirmed`.

**The webhook is the only thing that marks an order paid.** Without `stripe listen`, the customer's test card is charged and they see "placed successfully", but the order stays `pending` and the admin cannot move it.

### 6.4 Order status

```
pending -> confirmed -> processing -> shipped -> delivered
   |           (set by the Stripe webhook)
   +-> cancelled   (buyer, only while pending)
   +-> failed / requires_action   (set by the webhook)
```

1. The admin picks the next status in `AdminComponents/OrderPanel.js`.
2. PATCH `/api/orders/{id}/status` reaches `OrderServiceImpl.updateOrderStatus`, which allows only the next step and only for paid orders.
3. The `orders` row is updated.

### 6.5 Notifications

1. Cart and order actions add an item to `notificationSlice`.
2. The bell in `Navbar.js` shows those for the current email.
3. **Nothing reaches the database.** When the admin changes a status, the message is created in the admin's own tab. The buyer sees it only by logging in within that same tab without refreshing.

The backend for this is finished (`NotificationController`), and an old commented-out API version sits at the bottom of `notificationSlice.js`.

### 6.6 Image upload

**Products (complete):** `ProductForm.js` turns the file into Base64, sends it inside the JSON, `ProductController` decodes it, `CloudinaryService` uploads it, and the returned URL is saved in `products.image` or `product_lifestyle_images`.

**Profile pictures (broken):** `SignUpForm.js:114` saves a temporary `blob:` address that only works in that tab. The correct endpoint, `/api/users/upload-image`, exists but is never called.

### 6.7 Reviews

1. `ProductDetail.js` dispatches `addReview`, which sends POST `/api/reviews`.
2. `ReviewServiceImpl` allows one review per user per product and saves to `reviews`.
3. Edit and delete compare the `userEmail` in the URL with the author. Anyone can type that email, so this is not real protection.
4. Likes and helpful marks are saved in their list tables.
5. Nothing checks that the user bought the product.

---

## 7. Feature status

"Works in code" means the path is complete when read, not that I clicked through it.

| Feature | Status | Notes |
|---|---|---|
| Browse, filter, search on Products page | Works in code | |
| Signup and login | Works in code, unsafe | Plain passwords, lost on refresh |
| Cart | Works in code | Quantity limit bug (13) |
| **Stripe checkout** | **Mostly done** | Real integration. Needs a fresh webhook secret (section 3) |
| **PayPal** | **Not implemented** | See below |
| Order history and cancel | Works in code | Wrong totals and "Unknown" badge (11, 12) |
| Admin products, sellers, orders, analytics | Works in code | Admin login is checked by the server |
| Product image upload | Works in code | Needs valid Cloudinary keys |
| Reviews, likes, helpful | Works in code | "Verified" is never earned, avatar always a placeholder |
| Notifications | Half-done | Backend ready, frontend not connected |
| Profile picture | Broken | |
| Promo code | Fake | Any text shows "applied"; the price does not change |
| Navbar search box | Does nothing | No code behind it |
| Forgot password, Remember me | Do nothing | |
| Newsletter, footer links | Placeholders | |
| Seller accounts | Not built | |

### Stripe vs PayPal

- **Stripe is the only real payment method**: `StripeConfig`, `PaymentController`, `PaymentServiceImpl` and `Cart.js`.
- **PayPal is only leftovers**: an unused SDK in `pom.xml`, an unused package in `package.json`, a logo in the footer, and an option in `FE/components/PaymentForm.js`. No PayPal API is ever called.
- `PaymentForm.js` is dead code. No screen uses it, and it imports `processPayment`, which does not exist. It also collects raw card numbers, so do not revive it.

### Unused code safe to review for removal

- `FE/components/PaymentForm.js`, `CartComponents/CartData.js`, `ReviewComponents/Review.js`
- Large commented-out blocks in `UserServiceImpl.java`, `notificationSlice.js`, `productSlice.js`, `ProductData.js`
- `BE/config/WebConfig.java` (empty)
- PayPal and `recharts` packages

---

## 8. Bugs and security problems, ranked

### Critical

1. **Old secrets are public in the Git history.** They are no longer in the current code, but the repository opens without logging in, and commit `48057db` contains the Cloudinary API secret (`CloudinaryConfig.java`) and the database password, JWT secret and Stripe webhook secret (`application.properties`). Moving them out of the code does not remove them from history, so they must be replaced. The Stripe secret key in git is only a placeholder.
2. **Done:** `SecurityConfig.java` allows admin actions only with an admin token, and shopper requests check the shopper's token.
3. **Passwords are stored as plain text** (`UserServiceImpl.java:151`, `:167`, `:257`).
4. **Saving an address at checkout wipes the user's password.** `Cart.js` (lines 220, 415, 726) sends `password: currentUser.password || ''`. The API never returns passwords, so it sends an empty string, and `UserServiceImpl.java:165` only skips `null`. The user is then locked out, and the account accepts an empty password. The Navbar address form uses another endpoint and is safe.
5. **Customers can choose what they pay.** Item prices, the order total and the Stripe amount all come from the browser. `PaymentServiceImpl.java:61` never compares them with product prices or the saved order, and the webhook does not check the amount. A tiny payment can mark a large order as paid.
6. **Done:** the admin login is no longer in the browser code or the README.

### High

7. **Passwords are written to logs**: `UserController.java:114` and `:120`, `UserServiceImpl.java:253`, and the browser console (`LoginForm.js:45`, `userSlice.js:41`).
8. **Paid orders stay `pending` without a correct webhook secret.** The old local value was damaged (section 3).
9. **Stock is taken when an item is added to the cart, not when it is bought.** Abandoned carts and cancelled orders never give it back (`cancelOrder` does not touch stock). Anyone can also call the stock endpoints directly.
10. **A failed card leaves an extra `pending` order.** The order is created before payment, so each retry makes another one.

### Medium

11. **The order detail page shows the wrong total.** It recalculates with 10% tax and $5.99 shipping (`OrderDetailPage.js:66`), while checkout uses 8% and $1.67. The saved `totalAmount` is ignored.
12. **Paid orders show "Unknown"** in order history. The badge has no case for `confirmed` or `failed` (`OrderHistoryPage.js:32`).
13. **The "+" button in the cart stops too early.** It compares the cart quantity with the *remaining* stock (`Cart.js:820`). With 10 in stock and 5 in the cart, 5 are left but "+" is disabled.
14. **Sample products cannot be bought.** They have `_id` but no `id`, so adding one fails with "Not enough stock available" (`cartSlice.js:154`).
15. **Non-Pakistan addresses can break payment.** Stripe expects a two-letter country code. Only "Pakistan" is converted (`Cart.js:202`), and the country field is locked in the cart.
16. **Late or repeated Stripe events can move an order backwards.** The webhook sets `confirmed` or `failed` without checking the current status, so a repeated success event could reset a shipped order.
17. **Refreshing logs users out**, and logged-out visitors to `/orders` are sent to `/login`, which is an empty page.
18. **Profile pictures and notifications are not really saved** (sections 6.5 and 6.6).
19. **Order validation never runs** (section 4.4), so empty or negative orders are accepted.

### Low

20. Money uses `double`, and `(long)(amount * 100)` cuts off decimals, so some charges can be one cent low (19.99 becomes 1998 cents). Product price is stored as text.
21. The logo and favicon use relative paths, so they break on pages like `/product/5`.
22. "Review submitted!" appears before the server replies, even if saving fails.
23. Orders and reviews load the whole table and filter in Java, which gets slow as data grows.
24. Cloudinary returns an `http` link (`CloudinaryService.java:21`), which browsers may warn about on an HTTPS site.
25. API addresses are hard-coded, there are more than 130 `console.log` lines, and there are no useful tests.

---

## 9. What to do next

Do these in order. Each one is small enough for its own commit.

**First: stop the leaks**

1. Create new Cloudinary, Stripe webhook, JWT and database secrets, and turn off the old ones.
2. **Done:** secrets moved to `Backend/demo/secrets.properties`, which Git ignores. Put the new values from step 1 there.
3. Review and commit your unfinished home page work. The old project copy is already removed, and the zip and `Products/` are outside the repository.
4. Decide whether to make the repository private or clean its history. Replacing the secrets matters more.

**Then: protect accounts**

5. Stop sending `password` from `Cart.js`, and ignore empty passwords in `updateUser`.
6. Remove every line that logs a password.
7. Turn BCrypt back on. Existing plain passwords need a reset or a one-time conversion.
8. **Done:** a separate admin login, not a shopper account.
9. **Done:** Add a JWT filter. Allow public access only to login, signup, product and review reading, and the Stripe webhook.
10. **Done:** Take the user's email from the token, not from the URL or body. Limit admin endpoints to admins.
11. **Done:** Remove the fixed admin login and send the token with every request.

**Then: make payments correct**

12. Set a fresh webhook secret and test one full payment with `stripe listen`.
13. Calculate prices, tax, shipping and total on the server. Use the saved order total for Stripe and check the amount in the webhook.
14. Reduce stock when payment succeeds, not when adding to the cart. Reuse the pending order on retry.
15. Only allow valid status changes in the webhook.

**Then: fix what users see**

16. Show the saved total and the `confirmed` and `failed` badges.
17. Fix the "+" button limit and the country code.
18. Keep users logged in after refresh, and fix the `/login` links.
19. Connect notifications to the existing API, and create them on the server.
20. Upload profile pictures through `/api/users/upload-image`.

**Last: clean up**

21. Remove PayPal, `recharts` and dead files. Add `lodash` and `@ant-design/icons` to `package.json`.
22. Finish the README.
23. Add a few tests, starting with login, order totals and the webhook.
