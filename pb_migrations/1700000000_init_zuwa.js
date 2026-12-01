/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // ---------- 1. EXTEND the built-in "users" collection ----------
  // PocketBase already has a "users" auth collection. We add ZUWA fields.
  const users = app.findCollectionByNameOrId("users");

  const has = (name) => users.fields.getByName(name) !== null;

  if (!has("name")) {
    users.fields.add(new TextField({ name: "name", required: true }));
  }
  if (!has("phone")) {
    users.fields.add(new TextField({ name: "phone" }));
  }
  if (!has("role")) {
    users.fields.add(new SelectField({
      name: "role",
      values: ["customer", "seller", "admin", "delivery"],
      maxSelect: 1,
      required: true,
    }));
  }
  if (!has("avatar")) {
    users.fields.add(new FileField({
      name: "avatar",
      maxSelect: 1,
      maxSize: 5242880,
      mimeTypes: ["image/png", "image/jpeg", "image/webp"],
    }));
  }

  users.listRule   = "id = @request.auth.id";
  users.viewRule   = "id = @request.auth.id";
  users.createRule = "";
  users.updateRule = "id = @request.auth.id";
  users.deleteRule = null;

  app.save(users);

  // ---------- 2. Create the remaining collections ----------
  const markets = new Collection({
    name: "markets",
    type: "base",
    fields: [
      { name: "name", type: "text", required: true },
      { name: "slug", type: "text", required: true },
      { name: "description", type: "editor" },
      { name: "cover", type: "file", maxSelect: 1, maxSize: 10485760,
        mimeTypes: ["image/png", "image/jpeg", "image/webp"] },
      { name: "location", type: "text" },
      { name: "isSample", type: "bool" },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_markets_slug ON markets (slug)"],
    listRule: "", viewRule: "",
    createRule: null, updateRule: null, deleteRule: null,
  });
  app.save(markets);

  const categories = new Collection({
    name: "categories",
    type: "base",
    fields: [
      { name: "name", type: "text", required: true },
      { name: "slug", type: "text", required: true },
      { name: "image", type: "file", maxSelect: 1, maxSize: 5242880,
        mimeTypes: ["image/png", "image/jpeg", "image/webp"] },
      { name: "sortOrder", type: "number" },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_categories_slug ON categories (slug)"],
    listRule: "", viewRule: "",
    createRule: null, updateRule: null, deleteRule: null,
  });
  app.save(categories);

  const shops = new Collection({
    name: "shops",
    type: "base",
    fields: [
      { name: "owner", type: "relation", collectionId: users.id,
        maxSelect: 1, required: true, cascadeDelete: true },
      { name: "name", type: "text", required: true },
      { name: "username", type: "text", required: true },
      { name: "type", type: "select", values: ["shop", "warehouse"],
        maxSelect: 1, required: true },
      { name: "logo", type: "file", maxSelect: 1, maxSize: 5242880,
        mimeTypes: ["image/png", "image/jpeg", "image/webp"] },
      { name: "cover", type: "file", maxSelect: 1, maxSize: 10485760,
        mimeTypes: ["image/png", "image/jpeg", "image/webp"] },
      { name: "market", type: "relation", collectionId: markets.id, maxSelect: 1 },
      { name: "section", type: "text" },
      { name: "line", type: "text" },
      { name: "shopNumber", type: "text" },
      { name: "address", type: "text" },
      { name: "latitude", type: "number" },
      { name: "longitude", type: "number" },
      { name: "phone", type: "text" },
      { name: "openingHours", type: "text" },
      { name: "description", type: "editor" },
      { name: "verificationStatus", type: "select",
        values: ["pending", "verified", "rejected"], maxSelect: 1 },
      { name: "isOriginalVendor", type: "bool" },
      { name: "rating", type: "number" },
      { name: "reviewsCount", type: "number" },
      { name: "rentExpiresAt", type: "date" },
      { name: "qrUnlocked", type: "bool" },
      { name: "registrationPaid", type: "bool" },
      { name: "registrationFee", type: "number" },
      { name: "commissionPerItem", type: "number" },
      { name: "status", type: "select", values: ["active", "suspended"],
        maxSelect: 1 },
      { name: "onsitePhoto", type: "file", maxSelect: 1, maxSize: 10485760,
        mimeTypes: ["image/png", "image/jpeg", "image/webp"] },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_shops_username ON shops (username)"],
    listRule: "", viewRule: "",
    createRule: "@request.auth.id != '' && owner = @request.auth.id",
    updateRule: "owner = @request.auth.id",
    deleteRule: "owner = @request.auth.id",
  });
  app.save(shops);

  const products = new Collection({
    name: "products",
    type: "base",
    fields: [
      { name: "shop", type: "relation", collectionId: shops.id,
        maxSelect: 1, required: true, cascadeDelete: true },
      { name: "category", type: "relation", collectionId: categories.id,
        maxSelect: 1 },
      { name: "name", type: "text", required: true },
      { name: "slug", type: "text" },
      { name: "description", type: "editor" },
      { name: "brand", type: "text" },
      { name: "price", type: "number", required: true },
      { name: "compareAtPrice", type: "number" },
      { name: "stock", type: "number", required: true },
      { name: "images", type: "file", maxSelect: 6, maxSize: 5242880,
        mimeTypes: ["image/png", "image/jpeg", "image/webp"] },
      { name: "specifications", type: "json" },
      { name: "isOriginal", type: "bool" },
      { name: "status", type: "select",
        values: ["active", "draft", "out_of_stock"], maxSelect: 1 },
      { name: "rating", type: "number" },
      { name: "reviewsCount", type: "number" },
    ],
    listRule: "", viewRule: "",
    createRule: "shop.owner = @request.auth.id",
    updateRule: "shop.owner = @request.auth.id",
    deleteRule: "shop.owner = @request.auth.id",
  });
  app.save(products);

  const orders = new Collection({
    name: "orders",
    type: "base",
    fields: [
      { name: "orderNumber", type: "text", required: true },
      { name: "customer", type: "relation", collectionId: users.id,
        maxSelect: 1, required: true },
      { name: "shop", type: "relation", collectionId: shops.id,
        maxSelect: 1, required: true },
      { name: "items", type: "json", required: true },
      { name: "subtotal", type: "number" },
      { name: "commission", type: "number" },
      { name: "total", type: "number" },
      { name: "status", type: "select",
        values: ["pending", "confirmed", "preparing", "ready",
                 "dispatched", "delivered", "cancelled"], maxSelect: 1 },
      { name: "paymentStatus", type: "select",
        values: ["unpaid", "pending", "paid", "refunded"], maxSelect: 1 },
      { name: "paymentMethod", type: "select",
        values: ["manual", "bank_transfer", "cash"], maxSelect: 1 },
      { name: "deliveryAddress", type: "json" },
      { name: "termsAccepted", type: "bool", required: true },
      { name: "notes", type: "text" },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_orders_number ON orders (orderNumber)"],
    listRule: "customer = @request.auth.id || shop.owner = @request.auth.id",
    viewRule: "customer = @request.auth.id || shop.owner = @request.auth.id",
    createRule: "@request.auth.id != '' && customer = @request.auth.id",
    updateRule: "shop.owner = @request.auth.id || customer = @request.auth.id",
    deleteRule: null,
  });
  app.save(orders);

  const reviews = new Collection({
    name: "reviews",
    type: "base",
    fields: [
      { name: "user", type: "relation", collectionId: users.id,
        maxSelect: 1, required: true },
      { name: "shop", type: "relation", collectionId: shops.id, maxSelect: 1 },
      { name: "product", type: "relation", collectionId: products.id,
        maxSelect: 1 },
      { name: "order", type: "relation", collectionId: orders.id, maxSelect: 1 },
      { name: "rating", type: "number", required: true, min: 1, max: 5 },
      { name: "comment", type: "text" },
      { name: "type", type: "select", values: ["shop", "product"],
        maxSelect: 1 },
    ],
    listRule: "", viewRule: "",
    createRule: "@request.auth.id != '' && user = @request.auth.id",
    updateRule: "user = @request.auth.id",
    deleteRule: "user = @request.auth.id",
  });
  app.save(reviews);

  const addresses = new Collection({
    name: "addresses",
    type: "base",
    fields: [
      { name: "user", type: "relation", collectionId: users.id,
        maxSelect: 1, required: true, cascadeDelete: true },
      { name: "label", type: "text" },
      { name: "recipientName", type: "text", required: true },
      { name: "phone", type: "text", required: true },
      { name: "line1", type: "text", required: true },
      { name: "line2", type: "text" },
      { name: "city", type: "text" },
      { name: "state", type: "text" },
      { name: "isDefault", type: "bool" },
    ],
    listRule: "user = @request.auth.id",
    viewRule: "user = @request.auth.id",
    createRule: "@request.auth.id != '' && user = @request.auth.id",
    updateRule: "user = @request.auth.id",
    deleteRule: "user = @request.auth.id",
  });
  app.save(addresses);

  const notifications = new Collection({
    name: "notifications",
    type: "base",
    fields: [
      { name: "user", type: "relation", collectionId: users.id,
        maxSelect: 1, required: true, cascadeDelete: true },
      { name: "title", type: "text", required: true },
      { name: "body", type: "text" },
      { name: "read", type: "bool" },
      { name: "type", type: "select", values: ["order", "payment", "system"],
        maxSelect: 1 },
    ],
    listRule: "user = @request.auth.id",
    viewRule: "user = @request.auth.id",
    createRule: null,
    updateRule: "user = @request.auth.id",
    deleteRule: "user = @request.auth.id",
  });
  app.save(notifications);

  const payments = new Collection({
    name: "payments",
    type: "base",
    fields: [
      { name: "user", type: "relation", collectionId: users.id, maxSelect: 1 },
      { name: "shop", type: "relation", collectionId: shops.id, maxSelect: 1 },
      { name: "type", type: "select",
        values: ["registration", "rent", "qr", "commission"],
        maxSelect: 1, required: true },
      { name: "amount", type: "number", required: true },
      { name: "reference", type: "text" },
      { name: "status", type: "select",
        values: ["pending", "confirmed", "failed"], maxSelect: 1 },
      { name: "paidAt", type: "date" },
      { name: "metadata", type: "json" },
    ],
    listRule: "user = @request.auth.id || shop.owner = @request.auth.id",
    viewRule: "user = @request.auth.id || shop.owner = @request.auth.id",
    createRule: null, updateRule: null, deleteRule: null,
  });
  app.save(payments);

  const tickets = new Collection({
    name: "support_tickets",
    type: "base",
    fields: [
      { name: "user", type: "relation", collectionId: users.id, maxSelect: 1 },
      { name: "subject", type: "text", required: true },
      { name: "message", type: "text", required: true },
      { name: "status", type: "select",
        values: ["open", "pending", "resolved"], maxSelect: 1 },
      { name: "priority", type: "select",
        values: ["low", "medium", "high"], maxSelect: 1 },
    ],
    listRule: "user = @request.auth.id",
    viewRule: "user = @request.auth.id",
    createRule: "@request.auth.id != '' && user = @request.auth.id",
    updateRule: "user = @request.auth.id",
    deleteRule: null,
  });
  app.save(tickets);
}, (app) => {
  // Down migration – drop only the collections we created.
  for (const name of [
    "support_tickets", "payments", "notifications", "addresses",
    "reviews", "orders", "products", "shops", "categories", "markets"
  ]) {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (e) {}
  }
});
