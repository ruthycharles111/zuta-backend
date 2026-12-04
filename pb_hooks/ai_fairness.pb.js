/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/ai/fair-recommend", (c) => {
    const data = $apis.requestInfo(c).data;
    const categoryId = data.categoryId; // Optional: filter by category
    
    // Find verified shops
    let shops = [];
    try {
        let filterStr = "verificationStatus = 'verified'";
        if (categoryId) filterStr += ` && category = '${categoryId}'`;
        shops = $app.findRecordsByFilter("shops", filterStr, "-created", 10, 0);
    } catch (e) {
        return c.json(200, { message: "No shops found to recommend right now." });
    }

    if (shops.length === 0) return c.json(200, { message: "No shops available." });

    // Find the shop with the least orders (Fairness logic)
    let targetShop = shops[0];
    let minOrders = 999999;

    for (let i = 0; i < shops.length; i++) {
        try {
            // Count orders for this shop
            const orders = $app.findRecordsByFilter("orders", `shop = '${shops[i].id}'`, "-created", 1000, 0);
            if (orders.length < minOrders) {
                minOrders = orders.length;
                targetShop = shops[i];
            }
        } catch (e) {}
    }

    // Call Mistral AI to generate a friendly pitch
    const secret = $os.getenv("MISTRAL_API_KEY");
    if (!secret) return c.json(500, { error: "Mistral API key missing." });

    const prompt = `You are the ZUTA Marketplace AI. A customer is browsing. We want to promote fairness. 
    Write a short, 1-sentence friendly message encouraging them to check out a verified shop named "${targetShop.get("name")}" 
    located at "${targetShop.get("address") || 'Aba Market'}". Mention that they have great products. Keep it under 25 words.`;

    const res = $http.send({
        url: "https://api.mistral.ai/v1/chat/completions",
        method: "POST",
        headers: {
            "Authorization": "Bearer " + secret,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: "mistral-tiny",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 60
        })
    });

    let aiMessage = `Discover ${targetShop.get("name")}, one of our trusted verified merchants in Aba!`;
    if (res.statusCode === 200 && res.json.choices && res.json.choices.length > 0) {
        aiMessage = res.json.choices[0].message.content.trim();
    }

    return c.json(200, {
        shopId: targetShop.id,
        shopName: targetShop.get("name"),
        shopLogo: targetShop.get("logo"),
        aiMessage: aiMessage
    });
});
