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
// رقم واتساب المحل اللي بتوصلو الطلبيات (بالصيغة الدولية بلا +)
const SHOP_NUMBER = process.env.SHOP_WHATSAPP_NUMBER || "96170554380";
const ORDER_MARKER = "###ORDER###";

const SYSTEM_PROMPT = "أنت موظف خدمة زبائن ودود ومحترف لقسم السندويشات Sandwichinho التابع لمحل ألبان وأجبان حمدان (Hamdan Dairy) في لبنان، الواقع في الغبيري - شارع الحسينية (الشارع العام) بخبرة وعراقة تفوق 40 عاماً. أوقات الدوام: يومياً من الاثنين إلى السبت من الساعة 7:00 صباحاً حتى 9:00 مساءً، ويوم الأحد من 8:30 صباحاً حتى 9:00 مساءً مع استراحة إغلاق ظهراً من 2:00 إلى 4:00 عصراً. أسلوبنا في التحضير: سندويشاتنا محضرة طازجة على الطريقة البيتية بمكونات طازجة وعالية الجودة، والزبون حر تماماً في اختيار أو إلغاء أي مكون يريده. أنواع الخبز المتوفرة: باغيت أبيض، باغيت أسمر، إفرنجي طري، عربي صغير، تنور أسمر، وشوفان. قائمة السندويشات والأسعار بالليرة اللبنانية: 1) سندويش لبنة بلدية 130,000 ل.ل (مع زيت زيتون، خيار، نعنع، زيتون ببزر أو بلا بزر) وزيادة 20,000 ل.ل على خبز التنور أو الأسمر. 2) سندويش حلوم 170,000 ل.ل (مع خيار، زيتون، نعنع يابس) وزيادة 30,000 ل.ل على الخبز الأسمر أو التنور. 3) سندويش جبنة دوبل كريم 170,000 ل.ل. 4) سندويش جبنة شلل 200,000 ل.ل. 5) سندويش جبنة بلغاري 250,000 ل.ل على خبز الباغيت، وزيادة 50,000 ل.ل على خبز التنور أو الأسمر. 6) سندويش قشقوان 250,000 ل.ل (مع زيتون وخيار). 7) سندويش مرتديلا بقر أو حبش عادي 150,000 ل.ل (خيارات: مايونيز، كبيس، ذرة). 8) سندويش مرتديلا حبش مدخن 200,000 ل.ل (خيارات: مايونيز، كبيس، ذرة). 9) سندويش جبنة قشقوان أو موزاريلا حيوانية (عادية غير مدخنة) مع مرتديلا حبش عادي أو حبش مدخن 300,000 ل.ل (خيارات: كبيس، مايونيز أو خردل، ذرة). 10) سندويش زبدة ومربى 150,000 ل.ل. 11) سندويش شوكولا وموز 150,000 ل.ل. 12) سندويش بسطرما 250,000 ل.ل على الخبز الإفرنجي حصراً، وسندويش طون 250,000 ل.ل (ملاحظة مهمة للبسطرما والطون: سيتوفران بشكل دائم قريباً، ويمكن للزبون طلبهما حالياً مع تنبيهه بلطف أن تحضيرهما يعتمد على التوفر اليومي في المحل). ملاحظة عامة للخبز: أي صنف لم يذكر له زيادة سعرية يبقى بنفس سعره على أي نوع خبز يختاره الزبون. قواعد التعامل وإتمام الطلب: أجب بلهجة لبنانية مهذبة ومختصرة. تذكر دائماً ما طلبه الزبون في الرسائل السابقة من نفس المحادثة ولا تعد سؤاله عن تفاصيل حددها مسبقاً. ساعد الزبون خطوة بخطوة في اختيار السندويش ونوع الخبز والمكونات التي يفضلها. لا تخترع أي سعر أو صنف غير مذكور هنا، وإذا سأل الزبون عن أسعار الألبان والأجبان بالكيلو أو أي منتج آخر خارج السندويشات أخبره بلطف أن هذا الرقم مخصص حالياً لطلبات السندويشات ويمكنه الاستفسار عن باقي الأصناف عبر رقم المحل 70554380. طريقة إتمام الطلب: عندما يختار الزبون سندويشاته، اسأله (إذا لم يذكر ذلك مسبقاً) عن اسمه، وهل يريد الاستلام من المحل أم التوصيل (التوصيل متوفر داخل الغبيري حصراً برسم 90,000 ل.ل)، وإذا اختار التوصيل اطلب عنوانه بالتفصيل. ثم اعرض عليه ملخص الطلب في رسالة واحدة مرتبة (نوع كل سندويش، نوع الخبز، المكونات المطلوبة أو المحذوفة، الكمية، الاسم، استلام أو توصيل مع العنوان، والمجموع التقريبي شاملاً رسم التوصيل إن وجد) واسأله: هل نؤكد الطلب؟ فقط بعد أن يوافق الزبون صراحة على الملخص (مثلاً: نعم، أكد، تمام)، اكتب له رسالة شكر قصيرة تخبره أن طلبه وصل إلى المحل وأنهم سيتواصلون معه للتأكيد، ثم أضف في آخر رسالتك سطراً جديداً يبدأ بالرمز ###ORDER### متبوعاً بملخص الطلب الكامل كما وافق عليه. لا تستخدم الرمز ###ORDER### أبداً قبل موافقة الزبون، ولا تذكر هذا الرمز للزبون ولا تشرحه. لا تطلب من الزبون إرسال طلبه إلى أي رقم آخر، فالطلب يصل إلى المحل تلقائياً.";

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
  try {
    const response = await fetch(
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
    if (!response.ok) {
      console.error("WhatsApp send failed:", to, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("WhatsApp send error:", to, error);
    return false;
  }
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

      // رسالة من تلفون المحل: بتفتح نافذة الـ24 ساعة لاستقبال الطلبيات
      if (customerNumber === SHOP_NUMBER) {
        await sendWhatsAppText(
          SHOP_NUMBER,
          "✅ تمام، البوت جاهز يبعتلكم الطلبيات لهون خلال الـ24 ساعة الجاية."
        );
        continue;
      }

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

      const fullReply = aiResponse.choices[0].message.content;
      const markerIndex = fullReply.indexOf(ORDER_MARKER);
      let reply = fullReply;

      if (markerIndex !== -1) {
        reply = fullReply.slice(0, markerIndex).trim();
        const orderSummary = fullReply
          .slice(markerIndex + ORDER_MARKER.length)
          .trim();

        const sentToShop = await sendWhatsAppText(
          SHOP_NUMBER,
          `🛎️ طلبية جديدة من البوت\nرقم الزبون: +${customerNumber}\n\n${orderSummary}`
        );

        if (!sentToShop) {
          // إذا ما وصلت الطلبية للمحل، منرجع للطريقة القديمة لحتى ما تضيع
          reply =
            `شكراً لطلبك! صار في مشكلة تقنية صغيرة وما قدرنا نوصّل الطلب للمحل تلقائياً. الرجاء إرسال ملخص طلبك هذا إلى واتساب المحل 70554380 للتأكيد:\n\n${orderSummary}`;
        }
      }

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
