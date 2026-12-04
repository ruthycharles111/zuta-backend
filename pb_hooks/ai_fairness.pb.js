/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/ai/fair-recommend", (c) => {
    let aiMessage = "Discover top verified merchants in Aba!";
    let targetShopId = "";
    let targetShopName = "";
    let targetShopLogo = "";

    try {
        const allShops = $app.findAllRecords("shops");
        let verifiedShops = [];
        
        for (let i = 0; i < allShops.length; i++) {
            if (allShops[i].getString("verificationStatus") === "verified") {
                verifiedShops.push(allShops[i]);
            }
        }

        if (verifiedShops.length === 0) {
            return c.json(200, { message: "No verified shops available yet." });
        }

        let targetShop = verifiedShops[0];
        let minOrders = 999999;
        
        for (let i = 0; i < verifiedShops.length; i++) {
            try {
                const orders = $app.findRecordsByFilter("orders", `shop = '${verifiedShops[i].id}'`, "-created", 1000, 0);
                if (orders.length < minOrders) {
                    minOrders = orders.length;
                    targetShop = verifiedShops[i];
                }
            } catch (e) {}
        }

        targetShopId = targetShop.id;
        targetShopName = targetShop.get("name");
        targetShopLogo = targetShop.get("logo");
        
        // Default fallback message
        aiMessage = `Discover ${targetShopName}, one of our trusted verified merchants in Aba!`;

        const secret = $os.getenv("GROQ_API_KEY");
        if (secret) {
            const prompt = `You are the ZUTA Marketplace AI. Write a short, 1-sentence friendly message encouraging a customer to check out a verified shop named "${targetShopName}". Mention they have great products. Keep it under 25 words.`;
            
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
                        max_tokens: 150 // INCREASED: Allow space for reasoning tokens
                    }),
                    timeout: 20
                });
                
                if (res.statusCode === 200 && res.json && res.json.choices && res.json.choices.length > 0) {
                    const content = res.json.choices[0].message.content;
                    // ONLY overwrite if the AI actually returned text
                    if (content && content.trim().length > 0) {
                        aiMessage = content.trim();
                    }
                }
            } catch (err) {
                console.log("Groq Network Error:", err);
            }
        }

        return c.json(200, {
            shopId: targetShopId,
            shopName: targetShopName,
            shopLogo: targetShopLogo,
            aiMessage: aiMessage
        });

    } catch (err) {
        console.log("Global Error:", err);
        return c.json(200, { message: "Fallback triggered.", aiMessage: "Discover top merchants in Aba!" });
    }
});
