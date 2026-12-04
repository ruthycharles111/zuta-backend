/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/ai/fair-recommend", (c) => {
    let aiMessage = "Discover top merchants in Aba!";
    let shopName = "Aba Market";

    // 1. Safely try to get ONE shop
    try {
        const shops = $app.findRecordsByFilter("shops", "", "created", 1, 0);
        if (shops && shops.length > 0) {
            shopName = shops[0].get("name");
        }
    } catch (e) {
        console.log("DB Error:", e);
    }

    // 2. Safely try to call Groq
    try {
        const secret = $os.getenv("GROQ_API_KEY");
        if (secret) {
            const res = $http.send({
                url: "https://api.groq.com/openai/v1/chat/completions",
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + secret,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "openai/gpt-oss-120b",
                    messages: [{ role: "user", content: "Say hello to " + shopName }],
                    max_tokens: 20
                })
            });
            if (res.statusCode === 200 && res.json && res.json.choices && res.json.choices.length > 0) {
                aiMessage = res.json.choices[0].message.content;
            }
        }
    } catch (e) {
        console.log("AI Error:", e);
    }

    // ALWAYS return 200
    return c.json(200, {
        shopName: shopName,
        aiMessage: aiMessage
    });
});
