/// <reference path="../pb_data/types.d.ts" />

// Public signup cannot self-assign admin/delivery roles.
onRecordBeforeCreateRequest((e) => {
  if (e.collection.name !== "users") return;
  const role = e.record.get("role");
  if (role === "admin" || role === "delivery") {
    throw new BadRequestError("You cannot sign up with this role.");
  }
}, "users");

// Commission + terms enforcement for orders.
onRecordBeforeCreateRequest((e) => {
  if (e.collection.name !== "orders") return;

  if (!e.record.get("termsAccepted")) {
    throw new BadRequestError("You must accept the ZUWA Terms & Conditions.");
  }

  const items = e.record.get("items");
  if (!Array.isArray(items) || items.length === 0) {
    throw new BadRequestError("Order must contain at least one item.");
  }

  let subtotal = 0;
  let commission = 0;

  for (const item of items) {
    const qty = Number(item.quantity || 0);
    const price = Number(item.unitPrice || 0);
    const perItem = Number(item.commissionPerItem || 60);
    if (qty <= 0 || price < 0) {
      throw new BadRequestError("Invalid item quantity or price.");
    }
    subtotal += price * qty;
    commission += perItem * qty;
  }

  e.record.set("subtotal", subtotal);
  e.record.set("commission", commission);
  e.record.set("total", subtotal + commission);
}, "orders");

// Product listing requires paid registration and active rent.
onRecordBeforeCreateRequest((e) => {
  if (e.collection.name !== "products") return;

  const shopId = e.record.get("shop");
  if (!shopId) throw new BadRequestError("Product must belong to a shop.");

  const shop = e.app.findRecordById("shops", shopId);
  if (!shop) throw new BadRequestError("Shop not found.");

  if (!shop.get("registrationPaid")) {
    throw new BadRequestError("Shop registration fee has not been paid.");
  }

  const rentExpires = shop.get("rentExpiresAt");
  if (!rentExpires || new Date(rentExpires) < new Date()) {
    throw new BadRequestError("Shop monthly rent has expired. Renew to list products.");
  }
}, "products");

// Protect admin-managed shop fields from seller updates.
onRecordBeforeUpdateRequest((e) => {
  if (e.collection.name !== "shops") return;
  if (e.requestInfo && e.requestInfo.admin) return;

  const original = e.record.original();
  for (const field of ["verificationStatus", "registrationPaid", "qrUnlocked", "rentExpiresAt", "commissionPerItem"]) {
    e.record.set(field, original.get(field));
  }
}, "shops");
