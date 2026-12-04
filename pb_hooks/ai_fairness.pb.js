/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/ai/fair-recommend", (c) => {
    try {
        // 1. Fetch verified shops
        let shops = [];
        try {
            shops = $app.findRecordsByFilter("shops", "verificationStatus = 'verified'", "-created", 10, 0);
        } catch (dbErr) {
            console.log("DB error:", dbErr);
        }

        if (!shops || shops.length === 0) {
            return c.json(200, { message: "No verified shops available yet." });
        }

        // 2. Find the shop with the fewest orders (Fairness logic)
        let targetShop = shops[0];
        let minOrders = 999999;
        for (let i = 0; i < shops.length; i++) {
            try {
                const orders = $app.findRecordsByFilter("orders", `shop = '${shops[i].id}'`, "-created", 1000, 0);
                if (orders.length < minOrders) {
                    minOrders = orders.length;
                    targetShop = shops[i];
                }
            } catch (orderErr) {}
        }

        // 3. Call Groq
        const secret = $os.getenv("GROQ_API_KEY");
        let aiMessage = `Discover ${targetShop.get("name")}, one of our trusted verified merchants in Aba!`;
        
        if (secret) {
            const prompt = `You are the ZUTA Marketplace AI. Write a short, 1-sentence friendly message encouraging a customer to check out a verified shop named "${targetShop.get("name")}". Mention they have great products. Keep it under 25 words.`;
            
            try {
                const res = $http.send({
                    url: "https://api.groq.com/openai/v1/chat/completions",
                    method: "POST",
                    headers: {
                        "Authorization": "Bearer " + secret,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        model: "openai/gpt-oss-120b",
                        messages: [{ role: "user", content: prompt }],
                        max_tokens: 60
                    }),
                    timeout: 20
                });
                
                if (res.statusCode === 200 && res.json.choices && res.json.choices.length > 0) {
                    aiMessage = res.json.choices[0].message.content.trim();
                }
            } catch (httpErr) {
                console.log("Groq Network Error:", httpErr);
            }
        }

        return c.json(200, {
            shopId: targetShop.id,
            shopName: targetShop.get("name"),
            shopLogo: targetShop.get("logo"),
            aiMessage: aiMessage
        });

    } catch (err) {
        return c.json(200, { message: "Fallback triggered due to error.", aiMessage: "Discover top merchants in Aba!" });
    }
});
