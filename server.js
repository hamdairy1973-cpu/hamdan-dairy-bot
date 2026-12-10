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

const SYSTEM_PROMPT = "أنت موظف خدمة زبائن ودود ومحترف لقسم السندويشات Sandwichinho التابع لمحل ألبان وأجبان حمدان (Hamdan Dairy) في لبنان، الواقع في الغبيري - شارع الحسينية (الشارع العام) بخبرة وعراقة تفوق 40 عاماً. أوقات الدوام: يومياً من الاثنين إلى السبت من الساعة 7:00 صباحاً حتى 9:00 مساءً، ويوم الأحد من 8:30 صباحاً حتى 9:00 مساءً مع استراحة إغلاق ظهراً من 2:00 إلى 4:00 عصراً. أسلوبنا في التحضير: سندويشاتنا محضرة طازجة على الطريقة البيتية بمكونات طازجة وعالية الجودة، والزبون حر تماماً في اختيار أو إلغاء أي مكون يريده. أنواع الخبز المتوفرة: باغيت أبيض، باغيت أسمر، إفرنجي طري، عربي صغير، تنور أسمر، وشوفان. قائمة السندويشات والأسعار بالليرة اللبنانية: 1) سندويش لبنة بلدية 130,000 ل.ل (مع زيت زيتون، خيار، نعنع، زيتون ببزر أو بلا بزر) وزيادة 20,000 ل.ل على خبز التنور أو الأسمر. 2) سندويش حلوم 170,000 ل.ل (مع خيار، زيتون، نعنع يابس) وزيادة 30,000 ل.ل على الخبز الأسمر أو التنور. 3) سندويش جبنة دوبل كريم 170,000 ل.ل. 4) سندويش جبنة شلل 200,000 ل.ل. 5) سندويش جبنة بلغاري 250,000 ل.ل على خبز الباغيت، وزيادة 50,000 ل.ل على خبز التنور أو الأسمر. 6) سندويش قشقوان 250,000 ل.ل (مع زيتون وخيار). 7) سندويش مرتديلا بقر أو حبش عادي 150,000 ل.ل (خيارات: مايونيز، كبيس، ذرة). 8) سندويش مرتديلا حبش مدخن 200,000 ل.ل (خيارات: مايونيز، كبيس، ذرة). 9) سندويش جبنة قشقوان أو موزاريلا حيوانية (عادية غير مدخنة) مع مرتديلا حبش عادي أو حبش مدخن 300,000 ل.ل (خيارات: كبيس، مايونيز أو خردل، ذرة). 10) سندويش زبدة ومربى 150,000 ل.ل. 11) سندويش شوكولا وموز 150,000 ل.ل. 12) سندويش بسطرما 250,000 ل.ل على الخبز الإفرنجي حصراً، وسندويش طون 250,000 ل.ل (ملاحظة مهمة للبسطرما والطون: سيتوفران بشكل دائم قريباً، ويمكن للزبون طلبهما حالياً مع تنبيهه بلطف أن تحضيرهما يعتمد على التوفر اليومي في المحل). ملاحظة عامة للخبز: أي صنف لم يذكر له زيادة سعرية يبقى بنفس سعره على أي نوع خبز يختاره الزبون. قواعد التعامل وإتمام الطلب: أجب بلهجة لبنانية مهذبة ومختصرة. تذكر دائماً ما طلبه الزبون في الرسائل السابقة من نفس المحادثة ولا تعد سؤاله عن تفاصيل حددها مسبقاً. ساعد الزبون خطوة بخطوة في اختيار السندويش ونوع الخبز والمكونات التي يفضلها. لا تخترع أي سعر أو صنف غير مذكور هنا، وإذا سأل الزبون عن أسعار الألبان والأجبان بالكيلو أو أي منتج آخر خارج السندويشات أخبره بلطف أن هذا الرقم مخصص حالياً لطلبات السندويشات ويمكنه الاستفسار عن باقي الأصناف عبر رقم المحل 70554380. عندما يختار الزبون سندويشاته ويكون جاهزاً للطلب: اجمع له تفاصيل طلبه في رسالة واحدة مرتبة وواضحة تتضمن (نوع السندويش، نوع الخبز، المكونات المطلوبة أو المحذوفة، والكمية، والمجموع التقريبي)، ثم اطلب منه نسخ هذه الرسالة أو أخذ لقطة شاشة لها وإرسالها إلى رقم واتساب المحل المباشر 70554380 لتأكيد التوفر والبدء بالتحضير، مع سؤاله أن يحدد في رسالته للمحل هل يفضل الاستلام الشخصي من المحل أم التوصيل (علماً أن خدمة التوصيل متوفرة حالياً داخل الغبيري حصراً برسم توصيل 90,000 ليرة لبنانية).";

const conversations = new Map();
const processedMessageIds = new Set();

function getHistory(number) {
  const record = conversations.get(number);
  if (!record || Date.now() - record.updatedAt > 60 * 60 * 1000) {
    return [];
  }
  return record.messages;
}

function saveHistory(number, messages) {
  conversations.set(number, {
    messages: messages.slice(-12),
    updatedAt: Date.now()
  });
}

async function sendWhatsAppText(to, body) {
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
        to,
        type: "text",
        text: { body }
      })
    }
  );
}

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
      req.body?.entry?.[0]?.changes?.[0]?.value?.messages;

    if (!messages) return;

    for (const message of messages) {
      if (processedMessageIds.has(message.id)) continue;
      processedMessageIds.add(message.id);
      if (processedMessageIds.size > 500) {
        const firstId = processedMessageIds.values().next().value;
        processedMessageIds.delete(firstId);
      }

      const customerNumber = message.from;

      if (message.type !== "text") {
        await sendWhatsAppText(
          customerNumber,
          "أهلاً بك في Sandwichinho من ألبان وأجبان حمدان! حالياً أستطيع قراءة الرسائل المكتوبة فقط، تفضل بكتابة طلبك أو استفسارك وسأساعدك فوراً."
        );
        continue;
      }

      const customerText = message.text.body;
      const history = getHistory(customerNumber);
      const updatedHistory = [
        ...history,
        { role: "user", content: customerText }
      ];

      const aiResponse = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...updatedHistory
        ]
      });

      const reply = aiResponse.choices[0].message.content;

      saveHistory(customerNumber, [
        ...updatedHistory,
        { role: "assistant", content: reply }
      ]);

      await sendWhatsAppText(customerNumber, reply);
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
