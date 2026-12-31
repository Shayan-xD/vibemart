<div align="center">

<img src="docs/images/logo.png" alt="VibeMart logo" width="84">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/title-dark.svg">
    <img src="docs/images/title-light.svg" alt="VibeMart" width="460">
  </picture>
</h1>

**A full-stack online shop, from the first click to the delivered parcel.**

![React](https://img.shields.io/badge/React-19.1-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.8-764ABC?style=flat-square&logo=redux&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Java](https://img.shields.io/badge/Java-21-E76F00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.3.13-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Test_mode-635BFF?style=flat-square&logo=stripe&logoColor=white)

[Screenshots](#screenshots) •
[Features](#features) •
[How checkout works](#how-checkout-works) •
[Security](#security) •
[Tech stack](#tech-stack) •
[Getting started](#getting-started) •
[Roadmap](#roadmap)

</div>

## Overview

VibeMart is a complete shop: a storefront people can buy from, and the admin panel to run it.
Shoppers pay by card and follow their order as a parcel that gets taped shut step by step.
The server decides every price, total and payment, so the browser is never trusted with money.

<div align="center">

<img src="docs/images/shopping-flow.gif" width="720" alt="Shopping flow: browse products, open one, add it to the cart, fill in the checkout, and follow a shipped order">

<sub>All customers, orders and reviews shown are made up. The card is Stripe's public test card.</sub>

</div>

## Screenshots

| Product page | Order tracking |
| :---: | :---: |
| ![Product page with photos, rating, price and stock](docs/images/product.webp) | ![A shipped order drawn as a parcel, with tape showing its progress](docs/images/order.webp) |
| **Admin overview** | **Admin reports, dark mode** |
| ![Admin overview with sales, orders and order status](docs/images/admin-overview.webp) | ![Admin reports by month and category in dark mode](docs/images/admin-reports-dark.webp) |

<details>
<summary><b>More screenshots</b>: phone, home, checkout, reviews and admin lists</summary>
<br>

![Home, product list and order pages on a phone](docs/images/mobile.webp)

| Home | All products |
| :---: | :---: |
| ![Home page](docs/images/home.webp) | ![Product list with filters](docs/images/products.webp) |
| **Checkout** | **Reviews** |
| ![Checkout with a Stripe card field](docs/images/checkout.webp) | ![Customer reviews with a rating summary](docs/images/reviews.webp) |
| **Admin orders** | **Admin products** |
| ![Order list with status tabs and filters](docs/images/admin-orders.webp) | ![Product list with stock levels](docs/images/admin-products.webp) |

![Customer list with orders and money paid](docs/images/admin-customers.webp)

</details>

## Features

**For shoppers**

|  | Feature | What you can do |
| --- | --- | --- |
| 🔎 | **Browse** | Search, sort and filter by category, price, rating and availability, without an account |
| 🛒 | **Cart** | Keep a cart in your account, with tax and shipping shown before you pay |
| 💳 | **Checkout** | Pay by card with Stripe, and try again on the same order if a card is declined |
| 📦 | **Orders** | Follow each parcel, cancel before paying, buy again or print a receipt |
| ⭐ | **Reviews** | Write, edit and delete your reviews, and mark others as helpful |
| 🔔 | **Notifications** | Get updates about your cart and orders |
| 👤 | **Account** | Edit your name and address, and reset a forgotten password by email |

**For the admin**

|  | Feature | What you can do |
| --- | --- | --- |
| 📊 | **Overview** | See sales, orders and customers, compared with the period before |
| 🚚 | **Orders** | Search, filter, move an order to its next step and print a packing slip |
| 🏷️ | **Products** | Add, edit and delete products with photos, and get low-stock alerts |
| 👥 | **Customers** | See what each customer ordered and paid |
| 🏪 | **Sellers** | Add or edit sellers, make them inactive and see their sales |
| 🛡️ | **Reviews** | Hide or delete reviews that break the rules |
| 📈 | **Reports** | Compare sales by period, category and seller |
| 🌙 | **Everywhere** | Light and dark mode, and CSV export for lists and reports |

## How checkout works

An order becomes paid only when Stripe confirms the money, never because the browser says so. If a price changed, the shopper sees the new total before paying.

```mermaid
flowchart TD
    A["Shopper presses Pay"] --> B["Server works out the total<br/>and holds the stock"]
    B --> C["Card details go straight to Stripe"]
    C --> D{"Card accepted?"}
    D -- "No, try again" --> C
    D -- Yes --> E["Stripe sends a signed message"]
    E --> F{"Signature, amount and<br/>currency correct?"}
    F -- Yes --> G["Order confirmed"]
    F -- No --> H["Order stays unpaid"]
```

## Security

|  | Area | How it is protected |
| --- | --- | --- |
| 💳 | **Payments** | Card numbers never reach the VibeMart server, and payment messages must carry Stripe's signature |
| 🔑 | **Passwords** | Saved as BCrypt hashes. Reset links work once, expire after 15 minutes and are stored only as a hash |
| 🚪 | **Admin** | Separate login with limited tries, checked by the server on every admin request |
| 🙈 | **Private data** | Shoppers only reach their own cart, orders and notifications. Reviews never reveal other people's emails |
| 🔒 | **Order changes** | The order's database row is locked while it is paid, cancelled or updated, so two actions can't clash |

## Tech stack

**Frontend**

| Technology | Version | Used for |
| --- | --- | --- |
| React | 19.1 | UI |
| Redux Toolkit | 2.8 | Shared state and API calls |
| React Router | 7.8 | Pages |
| Tailwind CSS | 3.4 | Store styling |
| Chart.js | 4.5 | Admin charts |
| Stripe Elements | | Card form |

**Backend**

| Technology | Version | Used for |
| --- | --- | --- |
| Java | 21 | Language |
| Spring Boot | 3.3.13 | REST API |
| Spring Security + JJWT | 0.12.6 (JJWT) | Admin rules, signed tokens, BCrypt passwords |
| Spring Data JPA / Hibernate | Managed by Spring Boot | Saving and reading data |
| MySQL | 8.0 | Database |
| MapStruct | 1.6.2 | Entity and DTO mapping |
| Stripe Java | 26.2.0 | Payments and webhooks |
| Cloudinary | 1.39.0 | Product photos |

<details>
<summary><b>Architecture diagram</b></summary>
<br>

```mermaid
flowchart TB
    subgraph Browser["React app"]
        Store[Store]
        Admin[Admin panel]
        Redux[Redux Toolkit]
        Store --> Redux
        Admin --> Redux
    end
    subgraph Server["Spring Boot API"]
        Security["Security rules and tokens"]
        Controllers[Controllers]
        Services["Services: orders, stock, payments, reviews"]
        Repositories[JPA repositories]
        Security --> Controllers --> Services --> Repositories
    end
    Redux -->|REST with JWT| Security
    Repositories --> MySQL[(MySQL)]
    Services <-->|payments and signed webhooks| Stripe
    Services --> Cloudinary["Cloudinary: product photos"]
    Services --> Gmail["Gmail: reset emails"]
```

</details>

## Project structure

```text
vibemart/
├── Backend/demo/
│   ├── secrets.properties.example    Settings to copy and fill in
│   └── src/main/java/com/example/demo/
│       ├── controller/               REST endpoints
│       ├── service/                  Orders, stock, payments, tokens
│       ├── repository/               Spring Data JPA
│       ├── model/  dto/  mapper/     Entities and what the API sends
│       └── config/                   Security, Stripe, Cloudinary
├── Frontend/react-Ecommerce/
│   ├── licenses/                     TailAdmin licence
│   └── src/
│       ├── app/                      Shared logic: prices, orders, CSV
│       ├── components/               Store, cart, orders, forms, admin
│       ├── features/                 Redux slices
│       └── style/                    Store and admin styles
└── docs/images/                      Pictures in this README
```

## Getting started

**You need** JDK 21, Maven, Node.js 20 or newer, MySQL 8, the [Stripe CLI](https://docs.stripe.com/stripe-cli), and free [Stripe](https://stripe.com) and [Cloudinary](https://cloudinary.com) accounts.

Open each step in order. The shop runs on your own computer, on ports 3000 and 8080.

<details>
<summary><b>1. Get the code and create the database</b></summary>
<br>

```bash
git clone https://github.com/Shayan-xD/vibemart.git
cd vibemart
mysql -u root -p -e "CREATE DATABASE vibemart"
```

The backend creates the tables the first time it starts.

</details>

<details>
<summary><b>2. Fill in your settings</b></summary>
<br>

```bash
cd Backend/demo
cp secrets.properties.example secrets.properties
```

Fill in your own values in `secrets.properties`. Git ignores this file. Never put real values in the example file.

| Setting | Where it comes from |
| --- | --- |
| `spring.datasource.username`, `spring.datasource.password` | Your MySQL login |
| `jwt.secret` | A random value: `openssl rand -base64 64 \| tr -d '\n'` |
| `stripe.secret.key` | Stripe dashboard in **test mode**, starts with `sk_test_` |
| `stripe.webhook.secret` | Step 3 |
| `cloudinary.*` | Cloudinary dashboard |
| `spring.mail.*` | A Gmail address and an app password, only needed for reset emails |
| `admin.email`, `admin.password` | Your choice. The password needs at least 12 characters |

The first start replaces the admin password in the file with its hash. To change it later, add a new `admin.password=` line and restart. Older admin logins then stop working.

</details>

<details>
<summary><b>3. Connect Stripe in test mode</b></summary>
<br>

1. In `Frontend/react-Ecommerce/src/components/CartComponents/Checkout.js`, put your own publishable test key (`pk_test_...`) in `loadStripe(...)`. It must come from the same Stripe account as your secret key.
2. Run `stripe login` once, then keep this running in its own terminal:

   ```bash
   stripe listen --forward-to localhost:8080/api/payments/webhook
   ```

3. Copy the `whsec_...` value it prints into `stripe.webhook.secret`.

</details>

<details>
<summary><b>4. Start the backend and the frontend</b></summary>
<br>

From `Backend/demo`:

```bash
mvn spring-boot:run
```

In a second terminal, from `Frontend/react-Ecommerce`:

```bash
npm install
npm start
```

</details>

<details>
<summary><b>5. Add products and try a payment</b></summary>
<br>

The shop starts empty. Log in at `http://localhost:3000/adminDashboard`, add a seller, then add products. The shop is at `http://localhost:3000`.

| Test card | Result |
| --- | --- |
| `4242 4242 4242 4242` | Accepted |
| `4000 0000 0000 0002` | Declined |

Use any future date and any security code. No real money moves in test mode.

</details>

## Roadmap

- [ ] **Online demo:** host the shop so it can be tried without installing anything
- [ ] **Automated tests:** cover orders, stock and payments
- [ ] **Flexible addresses:** move the API and website addresses out of the code and into settings
- [ ] **Abandoned carts:** return held stock when a cart is left for a long time

## Author

**Muhammad Shayan Chughtai**

[GitHub](https://github.com/Shayan-xD) • [LinkedIn](https://www.linkedin.com/in/shayanchughtai)

## Credits

The admin panel's layout and icons are based on [TailAdmin's free React dashboard](https://github.com/TailAdmin/free-react-tailwind-admin-dashboard), © 2023 TailAdmin, [MIT licence](Frontend/react-Ecommerce/licenses/TailAdmin.txt). Fonts: Barlow, Barlow Condensed and Figtree, SIL Open Font License.
