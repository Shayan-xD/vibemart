<p align="center">
  <img src="docs/images/header.svg" width="100%" alt="VibeMart, a full-stack online shop built with React and Spring Boot. Tape runs across a parcel through the order steps from placed to delivered.">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-4B0082?logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/Redux_Toolkit-2-4B0082?logo=redux&logoColor=C7A8FF" alt="Redux Toolkit 2">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-4B0082?logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 3">
  <img src="https://img.shields.io/badge/Java-21-4B0082?logo=openjdk&logoColor=white" alt="Java 21">
  <img src="https://img.shields.io/badge/Spring_Boot-3.3-4B0082?logo=springboot&logoColor=6DB33F" alt="Spring Boot 3.3">
  <img src="https://img.shields.io/badge/MySQL-8-4B0082?logo=mysql&logoColor=white" alt="MySQL 8">
  <img src="https://img.shields.io/badge/Stripe-test_mode-4B0082?logo=stripe&logoColor=white" alt="Stripe in test mode">
</p>

**VibeMart is a complete online shop: a storefront people can buy from, and the admin panel to run it.** Shoppers browse, pay by card and follow their order as a parcel that gets taped shut step by step. The admin handles orders, stock, customers, reviews and reports.

- **One order, start to finish.** Cart, stock, Stripe payment, status updates and notifications all work together.
- **The server decides.** Prices, totals and payment status are never taken from the browser.
- **Two separate designs.** The shop has its own parcel look. The admin panel is a calm business dashboard with light and dark mode.

<p align="center">
  <img src="docs/images/shopping-flow.gif" width="720" alt="Shopping flow: browse products, open one, add it to the cart, fill in the checkout, and follow an order that has shipped">
</p>
<p align="center"><sub>Every customer, address, order and review in these pictures is made up. The card number is Stripe's public test card.</sub></p>

[Store](#the-store) · [Admin panel](#the-admin-panel) · [Architecture](#architecture) · [Security](#security-highlights) · [Tech stack](#tech-stack) · [Run it yourself](#run-it-yourself)

## The store

| Product page | Checkout |
| --- | --- |
| ![Product page with photos, rating, price and stock](docs/images/product.webp) | ![Checkout with a Stripe card field and the order packed in a box](docs/images/checkout.webp) |
| **Order as a parcel** | **Reviews** |
| ![A shipped order, with tape showing how far it has come](docs/images/order.webp) | ![Customer reviews with a rating summary](docs/images/reviews.webp) |

**What shoppers can do**

- Search, sort and filter products by category, price, rating and availability. No account needed to look around.
- Add products to a cart that is saved to their account, and see tax and shipping before they pay.
- Pay by card with Stripe. A declined card can be tried again on the same order.
- Follow each order from placed to delivered, cancel it before it is paid, buy it again or print a receipt.
- Write, edit and delete their own reviews, and mark other reviews as helpful.
- Get notifications about their cart and orders.
- Sign up, log in, edit their name and address, and reset a forgotten password by email.

The whole shop works on phones, and animations switch off for people who prefer reduced motion.

<p align="center">
  <img src="docs/images/mobile.webp" width="760" alt="Home, product list and order pages on a phone">
</p>

## The admin panel

![Admin overview with sales, orders and order status](docs/images/admin-overview.webp)

| Orders | Reports in dark mode |
| --- | --- |
| ![Order list with status tabs, search and filters](docs/images/admin-orders.webp) | ![Reports by month and category in dark mode](docs/images/admin-reports-dark.webp) |
| **Products** | **Customers** |
| ![Product list with stock levels and sellers](docs/images/admin-products.webp) | ![Customer list with orders and money paid](docs/images/admin-customers.webp) |

**What the admin can do**

- **Overview:** sales, orders, average order and customers, compared with the period before.
- **Orders:** search and filter, move an order to its next step, print a packing slip.
- **Products:** add, edit and delete, with photo upload. Alerts for low stock and sold-out products.
- **Customers and sellers:** see what each customer ordered and paid, and what each seller sold. Add or edit sellers, or make them inactive.
- **Reviews:** hide or delete the ones that break the rules.
- **Reports:** sales by period, category and seller.
- Export lists and reports as CSV.

## Architecture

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

**How a payment stays honest**

```mermaid
sequenceDiagram
    participant S as Shopper
    participant A as VibeMart API
    participant P as Stripe
    S->>A: Place order
    A->>A: Work out the total from the shop's own prices
    S->>A: Start payment
    A->>P: Create a payment for that total
    S->>P: Send card details
    P->>A: Signed message: payment succeeded
    A->>A: Check signature, amount and currency
    A-->>S: Order confirmed
```

## Security highlights

- **Payments:** an order counts as paid only when Stripe confirms it, with the right amount and currency. Card numbers go straight to Stripe and never reach the VibeMart server.
- **Totals:** the server works out every price, tax and shipping cost itself. If a price changed, the shopper sees the new total before paying.
- **Passwords:** stored as BCrypt hashes. The admin password is replaced by its hash the first time the server starts.
- **Admin access:** a separate login, checked by the server on every admin request. Tries are limited, and changing the password ends older admin logins.
- **Private data:** shoppers can only open their own cart, orders and notifications. Public reviews never include other people's email addresses.
- **Password reset:** links work once and expire after 15 minutes. Only a SHA-256 hash of the link's token is saved, and requests are limited.
- **Order changes:** the order's database row is locked while it is paid, cancelled or updated, so two actions can't clash.
- **Secrets:** kept in a local file that Git ignores.

## Tech stack

| Part | Built with |
| --- | --- |
| Frontend | React 19, Redux Toolkit, React Router 7, Tailwind CSS 3, Chart.js, Axios |
| Backend | Java 21, Spring Boot 3.3, Spring Security, Spring Data JPA, MapStruct, JJWT |
| Database | MySQL 8 |
| Services | Stripe (payments), Cloudinary (product photos), Gmail (password reset emails) |

<details>
<summary><b>Folder structure</b></summary>

```text
Backend/demo/
  secrets.properties.example       settings to copy and fill in
  src/main/java/com/example/demo/
    controller/  service/  repository/  model/  dto/  mapper/  config/
Frontend/react-Ecommerce/
  src/
    app/         shared logic, such as prices, orders and CSV
    components/  store, cart, orders, forms and AdminComponents
    features/    Redux slices
    style/       store and admin styles
  licenses/      licence of the code that isn't ours
docs/images/     pictures in this README
```

</details>

## Run it yourself

The project runs on your own computer, on ports 3000 and 8080.

**You need:** Java 21, Maven, Node.js 20 or newer, MySQL 8, the [Stripe CLI](https://docs.stripe.com/stripe-cli), and free [Stripe](https://stripe.com) and [Cloudinary](https://cloudinary.com) accounts.

### 1. Get the code and create the database

```bash
git clone https://github.com/Shayan-xD/vibemart.git
cd vibemart
mysql -u root -p -e "CREATE DATABASE vibemart"
```

The backend creates the tables the first time it starts.

### 2. Fill in your settings

```bash
cd Backend/demo
cp secrets.properties.example secrets.properties
```

Open `secrets.properties` and fill in your own values. Git ignores this file, so never put real values in the example file.

| Setting | Where it comes from |
| --- | --- |
| `spring.datasource.username`, `spring.datasource.password` | Your MySQL login |
| `jwt.secret` | A random value: `openssl rand -base64 64 \| tr -d '\n'` |
| `stripe.secret.key` | Stripe dashboard in **test mode**, starts with `sk_test_` |
| `stripe.webhook.secret` | Step 3 below |
| `cloudinary.*` | Cloudinary dashboard |
| `spring.mail.*` | A Gmail address and an app password. Only needed for reset emails. |
| `admin.email`, `admin.password` | Choose your own. The password needs at least 12 characters. |

### 3. Connect Stripe in test mode

1. Put your own publishable test key (`pk_test_...`) in `loadStripe(...)` in `Frontend/react-Ecommerce/src/components/CartComponents/Checkout.js`. It must belong to the same Stripe account as your secret key.
2. Log in once with `stripe login`, then keep this running in its own terminal:

   ```bash
   stripe listen --forward-to localhost:8080/api/payments/webhook
   ```

3. Copy the `whsec_...` value it prints into `stripe.webhook.secret`.

Without this step running, a payment goes through at Stripe but its message can't reach the shop.

### 4. Start the backend and the frontend

```bash
cd Backend/demo
mvn spring-boot:run
```

In another terminal, from the project folder:

```bash
cd Frontend/react-Ecommerce
npm install
npm start
```

### 5. Add your first products

The shop starts empty. Log in at `http://localhost:3000/adminDashboard` with your admin email and password, add a seller, then add products. The shop itself is at `http://localhost:3000`.

To test a payment, use card `4242 4242 4242 4242` with any future date and any security code. Card `4000 0000 0000 0002` is declined. No real money moves in test mode.

**Changing the admin password:** add a new `admin.password=` line to `secrets.properties` and restart the backend.

## Credits

The admin panel's layout and icons are based on [TailAdmin's free React dashboard](https://github.com/TailAdmin/free-react-tailwind-admin-dashboard), copyright © 2023 TailAdmin, used under the MIT licence. The full licence is in [`Frontend/react-Ecommerce/licenses/TailAdmin.txt`](Frontend/react-Ecommerce/licenses/TailAdmin.txt).

The fonts are Barlow, Barlow Condensed and Figtree, under the SIL Open Font License.
