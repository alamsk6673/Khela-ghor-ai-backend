# খেলা ঘর AI Reply Assistant Backend

এটি খেলা ঘর (জুবায়ের) ওয়েবসাইটের AI Reply Assistant-এর API। এটি কাস্টমারের মেসেজ থেকে বাংলায় একটি রিপ্লাইয়ের খসড়া তৈরি করে। এটি নিজে WhatsApp-এ কোনো মেসেজ পাঠায় না।

## Render-এ Deploy

1. Render Dashboard খুলে **New → Web Service** নির্বাচন করুন।
2. এই GitHub repository নির্বাচন করুন।
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment Variables যোগ করুন:
   - `OPENAI_API_KEY` = আপনার OpenAI API key
   - `OPENAI_MODEL` = `gpt-4.1-mini`
   - `ALLOWED_ORIGINS` = প্রথম পরীক্ষার জন্য `*`; পরে শুধু ওয়েবসাইটের origin দিন।
6. Deploy শেষ হলে `https://YOUR-SERVICE.onrender.com/health` খুলে `ok: true` দেখুন।

## API

### Health
`GET /health`

### AI Reply Draft
`POST /api/assistant`

JSON body:
```json
{
  "message": "ভাই এই ব্যাটের দাম কত?",
  "context": "ঐচ্ছিক: পণ্যের নাম, নিশ্চিত দাম বা স্টক তথ্য"
}
```

সফল হলে:
```json
{
  "reply": "ধন্যবাদ! ব্যাটটির সঠিক দাম ও স্টক যাচাই করে আপনাকে জানাচ্ছি।",
  "model": "gpt-4.1-mini"
}
```

## নিরাপত্তা

- OpenAI API key কখনো frontend, GitHub commit, বা WhatsApp-এ রাখবেন না।
- API key শুধু Render-এর Environment Variables-এ রাখবেন।
- `.env` ফাইল GitHub-এ আপলোড করবেন না।
- AI-এর তৈরি উত্তর যাচাই করে তারপর নিজে WhatsApp-এ পাঠাবেন।
- `ALLOWED_ORIGINS`-এ deploy-এর পর আপনার ওয়েবসাইটের সঠিক origin বসান।