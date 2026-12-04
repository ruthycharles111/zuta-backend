/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/ai/fair-recommend", (c) => {
    try {
        let categoryId = "";
        try {
            const body = new DynamicModel({ categoryId: "" });
            c.bind(body);
            categoryId = body.categoryId;
        } catch (bindErr) {
            console.log("Body bind failed, continuing with empty body:", bindErr);
        }

        let shops = [];
        try {
            let filterStr = "verificationStatus = 'verified'";
            if (categoryId) filterStr += ` && category = '${categoryId}'`;
            shops = $app.findRecordsByFilter("shops", filterStr, "-created", 10, 0);
        } catch (dbErr) {
            return c.json(500, { error: "Database query failed", details: dbErr.message });
        }

        if (shops.length === 0) {
            return c.json(200, { message: "No verified shops available yet." });
        }

        let targetShop = shops[0];
        let minOrders = 999999;
        for (let i = 0; i < shops.length; i++) {
            try {
                const orders = $app.findRecordsByFilter("orders", `shop = '${shops[i].id}'`, "-created", 1000, 0);
                if (orders.length < minOrders) {
                    minOrders = orders.length;
                    targetShop = shops[i];
                }
            } catch (orderErr) {
                console.log("Order count failed for shop " + shops[i].id + ":", orderErr);
            }
        }

        // ✅ GROQ: Free tier, no credit card, OpenAI-compatible
        const secret = $os.getenv("GROQ_API_KEY");
        if (!secret) {
            return c.json(500, { error: "GROQ_API_KEY is missing in Render environment variables." });
        }

        const prompt = `You are the ZUTA Marketplace AI. A customer is browsing. We want to promote fairness. 
        Write a short, 1-sentence friendly message encouraging them to check out a verified shop named "${targetShop.get("name")}" 
        located at "${targetShop.get("address") || 'Aba Market'}". Mention that they have great products. Keep it under 25 words.`;

        let aiResponse = null;
        try {
            aiResponse = $http.send({
                url: "https://api.groq.com/openai/v1/chat/completions",
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + secret,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "openai/gpt-oss-120b", // ✅ Free-tier Groq model
                    messages: [{ role: "user", content: prompt }],
                    max_tokens: 60
                }),
                timeout: 30
            });
        } catch (httpErr) {
            console.log("Groq network request threw an exception:", httpErr);
        }

        let aiMessage = `Discover ${targetShop.get("name")}, one of our trusted verified merchants in Aba!`;
        
        if (aiResponse) {
            if (aiResponse.statusCode === 200 && aiResponse.json.choices && aiResponse.json.choices.length > 0) {
                aiMessage = aiResponse.json.choices[0].message.content.trim();
            } else {
                console.log("Groq returned non-200 status:", aiResponse.statusCode);
                console.log("Groq error body:", JSON.stringify(aiResponse.json));
            }
        }

        return c.json(200, {
            shopId: targetShop.id,
            shopName: targetShop.get("name"),
            shopLogo: targetShop.get("logo"),
            aiMessage: aiMessage
        });

    } catch (globalErr) {
        console.log("CRITICAL ERROR IN AI HOOK:", globalErr);
        return c.json(500, { error: "Global hook failure", details: globalErr.message });
    }
});
