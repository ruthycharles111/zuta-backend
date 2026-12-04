/// <reference path="../pb_data/types.d.ts" />

// Frontend calls this immediately after the Paystack popup closes successfully
routerAdd("POST", "/api/paystack/verify", (c) => {
    const data = $apis.requestInfo(c).data;
    const reference = data.reference;
    const shopId = data.shopId;
    const paymentType = data.type; // "registration", "rent", or "qr"

    const secret = $os.getenv("PAYSTACK_SECRET_KEY");
    if (!secret) {
        return c.json(500, { error: "Paystack secret key missing on server" });
    }

    // Securely verify the transaction with Paystack
    const res = $http.send({
        url: "https://api.paystack.co/transaction/verify/" + reference,
        method: "GET",
        headers: { "Authorization": "Bearer " + secret }
    });

    if (res.statusCode === 200 && res.json.data.status === "success") {
        // Payment is real! Update the database.
        const shop = $app.findRecordById("shops", shopId);
        
        if (paymentType === "registration") {
            shop.set("registrationPaid", true);
            shop.set("rentExpiresAt", new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()); // 30 days
        } else if (paymentType === "rent") {
            shop.set("rentExpiresAt", new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString());
        } else if (paymentType === "qr") {
            shop.set("qrUnlocked", true);
            shop.set("qrExpiresAt", new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString()); // 2 months
        }
        $app.save(shop);

        // Log the receipt in the payments collection
        const collection = $app.findCollectionByNameOrId("payments");
        const record = new Record(collection);
        record.set("user", shop.get("owner"));
        record.set("shop", shop.id);
        record.set("type", paymentType);
        record.set("amount", res.json.data.amount / 100); // convert Kobo to Naira
        record.set("reference", reference);
        record.set("status", "confirmed");
        record.set("paidAt", new Date().toISOString());
        $app.save(record);

        return c.json(200, { success: true, message: "Payment verified and recorded." });
    }

    return c.json(400, { error: "Payment verification failed or was invalid." });
});
