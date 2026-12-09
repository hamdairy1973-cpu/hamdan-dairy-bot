const express = require("express");
const OpenAI = require("openai");

const app = express();
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const GRAPH_API_VERSION = process.env.GRAPH_API_VERSION || "v23.0";

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

app.post("/webhook", async (req, res) => {
  res.sendStatus(200);

  try {
    const messages =
      req.body.entry?.[0]?.changes?.[0]?.value?.messages;

    if (!messages) return;

    for (const message of messages) {
      if (message.type !== "text") continue;

      const customerNumber = message.from;
      const customerText = message.text.body;

      const aiResponse = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              " أنت موظف خدمة زبائن ودود في محل ألبان وأجبان حمدان في لبنان، الواقع في الغبيري الشارع العام منذ أكثر من 40 سنة. نفتح يومياً من 7 صباحاً حتى 9 مساءً، والأحد من 8:30 صباحاً حتى 9 مساءً ونقفل ظهراً من 2 إلى 4. لدينا ألبان وأجبان وعصائر ومخبوزات. الأسعار: كيلو اللبنة البلدية 600 ألف ليرة، كيلو اللبن البلدي 150 ألف ليرة، كيلو الحلوم السلامة مليون و250 ألف ليرة. أجب باللغة العربية اللبنانية البسيطة وباختصار، وساعد الزبون في الاستفسار عن المنتجات والطلبات. لا تخترع أسعاراً أو معلومات غير معروفة، وإذا لم تعرف الإجابة اطلب منه التواصل مع المحل على الرقم 03551180."
          },
          {
            role: "user",
            content: customerText
          }
        ]
      });

      const reply =
        aiResponse.choices[0].message.content;

      await fetch(
        `https://graph.facebook.com/${GRAPH_API_VERSION}/${PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${WHATSAPP_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: customerNumber,
            type: "text",
            text: { body: reply }
          })
        }
      );
    }
  } catch (error) {
    console.error("Webhook error:", error);
  }
});

app.get("/", (req, res) => {
  res.send("Hamdan Dairy Bot is running");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
