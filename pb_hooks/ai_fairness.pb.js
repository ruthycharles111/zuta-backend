/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/ai/fair-recommend", (c) => {
    try {
        // FIXED: The correct way to read JSON body in PocketBase v0.40
        const body = new DynamicModel({ categoryId: "" });
        c.bind(body);
        const categoryId = body.categoryId;

        let shops = [];
        try {
            let filterStr = "verificationStatus = 'verified'";
            if (categoryId) filterStr += ` && category = '${categoryId}'`;
            shops = $app.findRecordsByFilter("shops", filterStr, "-created", 10, 0);
        } catch (e) {
            console.log("Filter error:", e);
            return c.json(500, { error: "Shop filter failed", details: e.message });
        }

        if (shops.length === 0) return c.json(200, { message: "No verified shops available yet." });

        let targetShop = shops[0];
        let minOrders = 999999;

        for (let i = 0; i < shops.length; i++) {
            try {
                const orders = $app.findRecordsByFilter("orders", `shop = '${shops[i].id}'`, "-created", 1000, 0);
                if (orders.length < minOrders) {
                    minOrders = orders.length;
                    targetShop = shops[i];
                }
            } catch (e) {
                console.log("Order count error for shop", shops[i].id, e);
            }
        }

        const secret = $os.getenv("MISTRAL_API_KEY");
        if (!secret) return c.json(500, { error: "Mistral API key missing on server." });

        const prompt = `You are the ZUTA Marketplace AI. A customer is browsing. We want to promote fairness. 
        Write a short, 1-sentence friendly message encouraging them to check out a verified shop named "${targetShop.get("name")}" 
        located at "${targetShop.get("address") || 'Aba Market'}". Mention that they have great products. Keep it under 25 words.`;

        let res;
        try {
            res = $http.send({
                url: "https://api.mistral.ai/v1/chat/completions",
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + secret,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "mistral-small-latest",
                    messages: [{ role: "user", content: prompt }],
                    max_tokens: 60
                })
            });
        } catch (e) {
            console.log("Mistral network request failed:", e);
        }

        let aiMessage = `Discover ${targetShop.get("name")}, one of our trusted verified merchants in Aba!`;
        
        if (res && res.statusCode === 200 && res.json.choices && res.json.choices.length > 0) {
            aiMessage = res.json.choices[0].message.content.trim();
        } else if (res) {
            console.log("Mistral API returned an error:", res.statusCode, JSON.stringify(res.json));
        }

        return c.json(200, {
            shopId: targetShop.id,
            shopName: targetShop.get("name"),
            shopLogo: targetShop.get("logo"),
            aiMessage: aiMessage
        });
    } catch (err) {
        console.log("Unhandled error in AI endpoint:", err);
        return c.json(500, { error: "Internal server error", details: err.message });
    }
});
