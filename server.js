require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const OpenAI = require("openai");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const apiKey = process.env.OPENAI_API_KEY;

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "*")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use(helmet());
app.use(express.json({ limit: "32kb" }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin is not allowed by CORS"));
  },
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
}));

const assistantLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "অনুগ্রহ করে এক মিনিট পরে আবার চেষ্টা করুন।" }
});

const openai = apiKey ? new OpenAI({ apiKey }) : null;

app.get("/", (_req, res) => {
  res.json({ service: "Khela Ghor AI Reply Assistant", status: "running" });
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(openai), model: MODEL });
});

app.post("/api/assistant", assistantLimiter, async (req, res) => {
  try {
    if (!openai) {
      return res.status(503).json({
        error: "AI এখনো কনফিগার করা হয়নি। সার্ভারে OPENAI_API_KEY সেট করুন।"
      });
    }

    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const context = typeof req.body?.context === "string" ? req.body.context.trim() : "";

    if (!message) {
      return res.status(400).json({ error: "কাস্টমারের মেসেজ লিখুন।" });
    }
    if (message.length > 4000 || context.length > 2000) {
      return res.status(413).json({ error: "মেসেজটি অনেক বড়। সংক্ষিপ্ত করে আবার চেষ্টা করুন।" });
    }

    const instructions = [
      "তুমি বাংলাদেশের অনলাইন স্পোর্টস শপ খেলা ঘর (জুবায়ের)-এর কাস্টমার সার্ভিস রিপ্লাই সহকারী।",
      "কাস্টমারের ভাষা বুঝে স্বাভাবিক, ভদ্র, সংক্ষিপ্ত বাংলায় উত্তর খসড়া করো।",
      "প্রয়োজনে ইংরেজি বা বাংলা-ইংরেজি মিশ্র ভাষায় উত্তর দাও, যদি কাস্টমার সেই ভাষায় লেখে।",
      "দাম, স্টক, ডেলিভারি সময়, পেমেন্ট বা পণ্যের বৈশিষ্ট্য সম্পর্কে তথ্য দেওয়া না থাকলে কোনো তথ্য বানিয়ে বলবে না; বরং নিশ্চিত করে জানানো হবে এমনভাবে উত্তর দাও।",
      "অর্ডার নিশ্চিত হয়েছে, পেমেন্ট হয়েছে বা পণ্য পাঠানো হয়েছে—এমন দাবি কোরো না যদি ইনপুটে তা স্পষ্ট না থাকে।",
      "শুধু রিপ্লাইয়ের খসড়া দাও; নিজে কোনো WhatsApp মেসেজ পাঠাবে না।"
    ].join("\n");

    const input = context
      ? `কাস্টমারের মেসেজ:\n${message}\n\nঅতিরিক্ত প্রাসঙ্গিক তথ্য:\n${context}`
      : `কাস্টমারের মেসেজ:\n${message}`;

    const response = await openai.responses.create({
      model: MODEL,
      instructions,
      input,
      max_output_tokens: 350
    });

    const reply = (response.output_text || "").trim();
    if (!reply) {
      return res.status(502).json({ error: "এই মুহূর্তে উত্তর তৈরি করা যায়নি। আবার চেষ্টা করুন।" });
    }

    return res.json({ reply, model: MODEL });
  } catch (error) {
    console.error("Assistant error:", error?.message || error);
    return res.status(500).json({
      error: "AI উত্তর তৈরি করতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।"
    });
  }
});

app.use((error, _req, res, _next) => {
  if (error?.message === "Origin is not allowed by CORS") {
    return res.status(403).json({ error: "এই ওয়েবসাইট থেকে অনুরোধ অনুমোদিত নয়।" });
  }
  console.error("Server error:", error?.message || error);
  return res.status(500).json({ error: "সার্ভারে সমস্যা হয়েছে।" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Khela Ghor AI backend listening on port ${PORT}`);
});