# NEXORA Business Suite — Platform Overview & User Guide

## 1. Background & Purpose: What Is NEXORA and Who Is It For?

Growing mid-sized businesses often struggle with fragmented tools—one system for taking customer orders, another for tracking warehouse stock, spreadsheets for supplier purchase orders, and disconnected folders for contracts and invoices.

**NEXORA Business Suite** is a unified **Business Operations & Commerce Platform** designed to bring all of these core workflows into a single, connected web application.

### Who Uses NEXORA?
- **B2B Buyers & Customers**: Procurement leads, IT directors, and operations managers who purchase hardware, software licenses, networking equipment, and services, manage delivery addresses, track shipments, download invoices, and manage their company's subscription plan.
- **Sales Representatives**: Account executives who monitor customer orders, manage renewals, and submit discount or quote approval requests.
- **Customer Support Agents**: Support specialists who resolve customer tickets, update order fulfillment statuses, process refunds, and run connectivity diagnostics.
- **Inventory Managers**: Warehouse and supply-chain leads who monitor stock levels, adjust inventory counts, manage supplier relationships, and receive incoming purchase orders.
- **Department Managers**: Team and division heads who oversee department budgets, staff rosters, and approve or reject operational requests.
- **Platform Administrators**: IT and operations leaders who manage user accounts and roles, maintain the product catalog, configure system-wide settings, and review platform audit logs.

---

## 2. How NEXORA Works (End-to-End Business Flow)

Every module in NEXORA shares the same underlying database, so actions in one area automatically update the rest of the platform:

1. **Discovery & Onboarding**: Visitors land on the public **NEXORA** homepage, review platform capabilities and subscription tiers (`Starter`, `Professional`, `Enterprise`), browse the product catalog, and create a customer account.
2. **Procurement & Checkout**: Customers search and filter the 24-item catalog, read product reviews, add items to their cart, apply promotional codes, and complete checkout using a saved shipping address.
3. **Order Fulfillment & Support**: Newly placed orders appear in **Orders & Invoices** and the **Support Desk**. Support agents advance order statuses (`Pending` → `Confirmed` → `Processing` → `Shipped` → `Delivered`), issue refunds to store credit when needed, and respond to customer support tickets.
4. **Inventory & Supply Chain**: Inventory managers monitor stock counts and low-stock alerts, create or receive supplier purchase orders (which automatically increment warehouse stock), and log manual cycle-count adjustments.
5. **Subscriptions & Billing**: Customers view their active workspace plan, upgrade or cancel subscriptions, and review billing history.
6. **Documents & Integrations**: Teams store and share operational documents, preview policy templates, import XML vendor invoices, and connect external ERP or analytics systems using outbound webhooks and the GraphQL/REST APIs.
7. **Governance & Reporting**: Department managers review operational approvals, and administrators monitor revenue by order status, manage user permissions, and review audit activity.

---

## 3. User Roles & Workspace Access

NEXORA tailors the sidebar navigation and available tools to seven distinct roles:

| Role | Primary Responsibilities | Key Modules Accessible |
|---|---|---|
| **Guest** | Browse public homepage, catalog, pricing, and register/sign in | Public Homepage, Catalog, Product Details, Cart, Login/Register |
| **Customer** | Purchase products, manage subscriptions, documents, and tickets | Overview, Catalog, Cart, Orders & Invoices, Subscriptions, Documents, Directory, Integrations, Account & Settings |
| **Support Agent** | Resolve tickets, manage order fulfillment, process refunds, diagnostics | Customer modules + Support Desk, Employees & Approvals |
| **Sales Employee** | View staff roster, department budgets, and submit/review approvals | Customer modules + Employees & Approvals |
| **Inventory Manager** | Manage warehouse stock, suppliers, and supplier purchase orders | Customer modules + Inventory & POs, Employees & Approvals |
| **Department Manager** | Oversee department budgets, staff, and approve/reject requests | Customer modules + Inventory & POs, Employees & Approvals |
| **Administrator** | Full platform governance, user/role control, catalog, settings, audit logs | All modules + Admin Console & System Audit Logs |

---

## 4. Public Homepage & Navigation

### Public Homepage (`/`)
When visiting NEXORA without signing in, you see the commercial SaaS landing page:
- **Sticky Navigation Bar**: Minimal top bar with the NEXORA wordmark, links to **Product**, **Solutions**, **Resources** (Catalog), **Pricing**, **Sign in**, and **Get started**.
- **Hero & Live Operations Preview**: Explains NEXORA's core value proposition alongside a live preview window showing monthly volume, active orders, verified suppliers, and current catalog items.
- **Product Showcase & Workflow**: Overview of the six connected modules and the four-step operational lifecycle.
- **Subscription Pricing**: Live pricing cards for **Starter**, **Professional**, and **Enterprise** plans.
- **Testimonials, FAQ & Footer**: Customer quotes, an interactive Frequently Asked Questions accordion, and company contact details (`operations@nexora-corp.local`).

### Authenticated Workspace Controls
Once signed in, the workspace features:
- **Collapsible Left Sidebar**: Displays the NEXORA logo, workspace indicator (`NEXORA Corp • US-EAST`), grouped navigation (**Workspace**, **Operations**, **Administration**), a collapse/expand toggle on desktop (and slide-over drawer on mobile), and your profile/sign-out footer.
- **Top Header Bar**:
  - **Global Quick Search**: Search catalog products and SKUs from anywhere in the platform.
  - **Cart Counter**: Live item count linking directly to `/cart`.
  - **Help Shortcut**: Quick link to orders and support requests.
  - **Notifications Bell**: Displays unread account notifications (order confirmations, shipment updates, low-stock alerts) with a **Mark all read** button.
  - **Account Menu**: Dropdown with shortcuts to **Account & Settings**, **Subscription & Billing**, **Orders & Invoices**, and **Sign Out**.
- **Breadcrumbs & Toast Alerts**: Clear path navigation at the top of each page and non-intrusive toast confirmations in the bottom-right corner.
- **Role-Specific Overview (`/`)**: Signed-in users see a tailored dashboard—customers see recent orders, store credit balance, and support requests, while staff and administrators see paid revenue, open tickets, pending approvals, a **Revenue Distribution by Order Status** chart, and an **Inventory Watchlist**.

---

## 5. Core Modules & Features

### A. Commerce: Catalog, Cart & Checkout
- **Product Catalog (`/products`)**:
  - Browse 24+ enterprise products across **Hardware**, **Software**, **Networking**, **Accessories**, and **Services**.
  - Search by product name, SKU, or keyword; filter by category; sort by **Default**, **Price: Low to High**, **Price: High to Low**, or **Name: A to Z**; and navigate with pagination.
  - **Printable Catalog**: Generate a clean, printer-friendly table of your filtered results.
- **Product Details (`/products/:id`)**: View SKU, stock count, description, add custom quantities to cart, and read or post customer reviews.
- **Shopping Cart & Checkout (`/cart`)**: Adjust item quantities, remove items, apply promotional codes (`WELCOME20`, `PARTNER15`, `Q4RENEWAL10`), select a shipping address, and complete payment to generate an order.

### B. Orders, Invoices & Support Requests (`/orders`)
- Filter your order history by status (**Pending**, **Confirmed**, **Processing**, **Shipped**, **Delivered**, **Refunded**, **Cancelled**) or search by order number/address.
- Click **Details** to inspect shipping details and itemized line items.
- Click **Invoice** to open a formatted, printable invoice.
- Click **Help** on any order to open a support ticket linked directly to that order.

### C. Subscriptions & Billing (`/subscriptions`)
- View your active plan, seat limit, billing cycle, and next renewal date.
- Compare **Starter**, **Professional**, and **Enterprise** tiers and switch plans.
- Cancel an active subscription or review your past **Billing History**.

### D. Account & Settings (`/profile`)
Organized into four tabs:
1. **Profile**: Edit full name, job title, department, phone number, and bio.
2. **Addresses**: Manage saved branch and warehouse delivery addresses.
3. **Security & Password**: Update your primary email address or change your password.
4. **API Access**: View your role, store credit balance, and personal API key.

### E. Corporate Directory (`/directory`)
- View your public profile card and search internal staff contacts, titles, departments, emails, and phone extensions.

### F. Document Center (`/documents`)
Organized into three tabs:
1. **Files & Uploads**: Upload documents with title and category, search and filter by category, paginate through records, download files, or delete files with a confirmation dialog.
2. **Templates & Reports**: Preview standard policy templates (`welcome.txt`, `company-policy.txt`, `compliance-checklist.txt`) and generate formatted reports using the **Custom Report Generator**.
3. **XML Import & Compliance**: Parse structured XML vendor invoices and search the **Compliance Catalog Lookup** by document code.

### G. Integrations & API Services (`/integrations`)
Organized into three tabs:
1. **Webhooks & Feed Preview**: Register outbound target URLs for platform events (`order.created`, `invoice.paid`, `order.shipped`), and test/inspect local service URLs and response payloads.
2. **Partner Directory**: Look up active integration partners by name.
3. **GraphQL & Workspace**: Run GraphQL queries against catalog, order, and operational datasets, or import JSON workspace layout and currency preferences.

### H. Inventory & Supply Chain (`/inventory`) — *Inventory Managers, Department Managers & Admins*
- **Warehouse Stock**: View on-hand and reserved quantities across all SKUs and submit manual stock adjustments with a reason.
- **Purchase Orders**: Track supplier POs (`draft`, `approved`, `received`) and mark incoming shipments as received to automatically update warehouse stock.
- **Suppliers**: View supplier contact details and regions.

### I. Employees & Approvals (`/employees`) — *Staff, Managers & Admins*
- **Staff Roster**: View employee codes, departments, titles, and active status.
- **Departments**: Review department codes, managers, and annual budgets.
- **Approvals**: Review pending discount, purchase order, and refund exception requests and record **Approve** or **Reject** decisions.

### J. Support Desk (`/support`) — *Support Agents & Admins*
- **Support Tickets**: View customer requests, priority levels, and linked orders, and update ticket statuses (`open`, `in_progress`, `resolved`, `closed`).
- **Order Fulfillment**: Update order statuses across the fulfillment pipeline and issue refunds.
- **Connectivity Diagnostics**: Run `ping` checks on local hostnames or IP addresses.

### K. Admin Console (`/admin`) — *Administrators Only*
- **Overview & Reports**: Real-time KPIs, **Orders by Status** revenue breakdown, and **Low Stock Inventory** alerts.
- **Users & Roles**: Paginated user directory to change roles or **Suspend** / **Activate** accounts.
- **Catalog Management**: View inventory and add new products to the catalog.
- **System Settings**: Manage platform-wide configuration keys (`maintenance_mode`, `allow_public_registration`, `default_currency`, `support_sla_hours`).
- **Audit Logs (`/admin/audit-logs`)**: Chronological record of platform activity.
