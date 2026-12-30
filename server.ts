import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
    throw new Error('کلید API هوش مصنوعی هنوز تنظیم نشده است. لطفاً آن را در Settings > Secrets یا فایل .env.local قرار دهید.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' }, timeout: 30000 },
  });
};

const formatAiError = (error: unknown): { status: number; message: string } => {
  const err = error as { status?: number; message?: string; name?: string };
  const msg = err?.message || 'خطای غیرمنتظره در ارتباط با سرویس هوش مصنوعی.';
  if (err?.name === 'AbortError' || msg.toLowerCase().includes('timeout')) {
    return { status: 504, message: 'پاسخ سرویس هوش مصنوعی بیش از حد طول کشید. لطفاً دوباره تلاش کنید.' };
  }
  if (err?.status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'کلید API نامعتبر است یا دسترسی لازم را ندارد. لطفاً بخش Settings > Secrets را بررسی کنید.',
    };
  }
  if (err?.status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'سهمیه درخواست هوش مصنوعی به پایان رسیده است. لطفاً کمی بعد دوباره تلاش کنید.',
    };
  }
  if (msg.includes('تنظیم نشده') || msg.includes('تنظیمات سرور')) {
    return { status: 500, message: msg };
  }
  return { status: err?.status && err.status >= 400 && err.status < 600 ? err.status : 500, message: msg };
};

app.post('/api/ai/campaign-description', async (req, res) => {
  try {
    const productName = typeof req.body?.productName === 'string' ? req.body.productName.trim() : '';
    const targetAudience = typeof req.body?.targetAudience === 'string' ? req.body.targetAudience.trim() : '';
    const niche = typeof req.body?.niche === 'string' ? req.body.niche.trim() : '';
    const platforms = Array.isArray(req.body?.platforms)
      ? req.body.platforms.filter((p: unknown): p is string => typeof p === 'string').join('، ')
      : '';

    if (!productName) {
      res.status(400).json({ error: 'لطفاً ابتدا عنوان یا نام محصول/کمپین را وارد کنید.' });
      return;
    }

    const ai = getAiClient();
    const prompt = [
      `برای یک کمپین تبلیغاتی اینفلوئنسر مارکتینگ با عنوان/محصول "${productName}" یک بریف حرفه‌ای، شفاف و جذاب به زبان فارسی بنویس.`,
      targetAudience ? `مخاطب هدف: ${targetAudience}` : '',
      niche ? `حوزه فعالیت: ${niche}` : '',
      platforms ? `پلتفرم‌های پیشنهادی: ${platforms}` : '',
      'بریف باید شامل: هدف کمپین، پیام کلیدی، لحن محتوا، نکات اجرایی و دعوت به اقدام (CTA) باشد. پاسخ را کوتاه، ساختاریافته و بدون زیاده‌گویی بنویس.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'شما یک استراتژیست ارشد بازاریابی محتوا و اینفلوئنسر مارکتینگ هستید و به زبان فارسی روان و حرفه‌ای می‌نویسید.',
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'پاسخ خالی از سرویس هوش مصنوعی دریافت شد.' });
      return;
    }
    res.json({ description: text });
  } catch (error) {
    const { status, message } = formatAiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/negotiation-advice', async (req, res) => {
  try {
    const role = req.body?.role === 'BRAND' ? 'BRAND' : 'INFLUENCER';
    const currentBudget = Number(req.body?.currentBudget) || 0;
    const campaignContext = typeof req.body?.campaignContext === 'string' ? req.body.campaignContext.trim() : '';
    const userNiche = typeof req.body?.userNiche === 'string' ? req.body.userNiche.trim() : '';
    const refinement = typeof req.body?.refinement === 'string' ? req.body.refinement.trim() : '';
    const previousAdvice = typeof req.body?.previousAdvice === 'string' ? req.body.previousAdvice.trim() : '';

    if (!campaignContext) {
      res.status(400).json({ error: 'اطلاعات کمپین برای تحلیل کافی نیست.' });
      return;
    }

    const isBrand = role === 'BRAND';
    const roleTitle = isBrand ? 'برند (کارفرما)' : 'اینفلوئنسر (تولیدکننده محتوا)';

    const prompt = refinement && previousAdvice
      ? `
نقش کاربر: ${roleTitle}
بودجه/پیشنهاد فعلی: ${currentBudget.toLocaleString('en-US')} تومان
جزئیات کمپین:
${campaignContext}
تخصص کاربر: ${userNiche || 'عمومی'}

توصیه قبلی شما:
---
${previousAdvice}
---

درخواست اصلاح کاربر: "${refinement}"

بر اساس این درخواست، توصیه خود را به زبان فارسی بازنویسی و بهینه‌سازی کن: یک جمله جمع‌بندی کوتاه، ۳ نکته تاکتیکی عملی و یک جمله پایانی حرفه‌ای.`
      : `
نقش کاربر: ${roleTitle}
بودجه/پیشنهاد فعلی: ${currentBudget.toLocaleString('en-US')} تومان
جزئیات کمپین:
${campaignContext}
تخصص کاربر: ${userNiche || 'عمومی'}

${
  isBrand
    ? 'برند به دنبال بالاترین بازگشت سرمایه (ROI) است. روی تناسب مخاطبان اینفلوئنسر با کمپین، گرفتن امتیازهای عملکردی یا حقوق استفاده از محتوا و قیمت‌گذاری منطقی تمرکز کن.'
    : 'اینفلوئنسر می‌خواهد ارزش واقعی و نرخ بالاتر خود را توجیه کند. روی اعتبار تخصصی، نرخ تعامل، کیفیت تولید محتوا و تناسب دقیق مخاطبان با هدف برند تمرکز کن.'
}

پاسخ را به زبان فارسی با این ساختار ارائه بده:
۱. یک مقدمه کوتاه و دقیق متناسب با شرایط کمپین
۲. سه نکته تاکتیکی مشخص و اجرایی (با بولت‌پوینت)
۳. یک جمله پایانی حرفه‌ای و متقاعدکننده`;

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'شما یک مشاور خبره مذاکره در پلتفرم AdAuction هستید. پاسخ‌ها باید کوتاه، داده‌محور، عملی و به فارسی روان باشند.',
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'پاسخ خالی از سرویس هوش مصنوعی دریافت شد.' });
      return;
    }
    res.json({ advice: text });
  } catch (error) {
    const { status, message } = formatAiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/price-estimate', async (req, res) => {
  try {
    const platform = typeof req.body?.platform === 'string' ? req.body.platform.trim() : 'اینستاگرام';
    const adType = typeof req.body?.adType === 'string' ? req.body.adType.trim() : 'پست';
    const niche = typeof req.body?.niche === 'string' ? req.body.niche.trim() : 'عمومی';
    const minFollowers = Math.max(0, Number(req.body?.minFollowers) || 10000);
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';

    const ai = getAiClient();
    const prompt = `
به‌عنوان کارشناس قیمت‌گذاری بازار اینفلوئنسر مارکتینگ ایران (واحد: تومان)، یک بازه قیمت منصفانه و رقابتی برای این کمپین پیشنهاد بده:
${title ? `عنوان: ${title}` : ''}
پلتفرم: ${platform}
فرمت محتوا: ${adType}
حوزه (Niche): ${niche}
حداقل دنبال‌کننده: ${minFollowers.toLocaleString('en-US')}

مقادیر عددی را بر حسب تومان و واقع‌بینانه برگردان و دلیل کوتاه را به فارسی بنویس.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'شما متخصص قیمت‌گذاری کمپین‌های تبلیغاتی ایران هستید. فقط خروجی JSON معتبر مطابق اسکیما برگردانید.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            minPrice: { type: 'number', description: 'Minimum fair price in Tomans' },
            recommendedPrice: { type: 'number', description: 'Recommended fair price in Tomans' },
            maxPrice: { type: 'number', description: 'Maximum fair price in Tomans' },
            reasoning: { type: 'string', description: 'Short Persian explanation of the pricing range' }
          },
          required: ['minPrice', 'recommendedPrice', 'maxPrice', 'reasoning']
        }
      }
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'پاسخ خالی از سرویس هوش مصنوعی دریافت شد.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({
      minPrice: Math.max(0, Math.round(Number(parsed.minPrice) || 0)),
      recommendedPrice: Math.max(0, Math.round(Number(parsed.recommendedPrice) || 0)),
      maxPrice: Math.max(0, Math.round(Number(parsed.maxPrice) || 0)),
      reasoning: typeof parsed.reasoning === 'string' ? parsed.reasoning : ''
    });
  } catch (error) {
    const { status, message } = formatAiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/summarize-agreement', async (req, res) => {
  try {
    const campaignTitle = typeof req.body?.campaignTitle === 'string' ? req.body.campaignTitle.trim() : '';
    const budget = Number(req.body?.budget) || 0;
    const deadline = typeof req.body?.deadline === 'string' ? req.body.deadline.trim() : '';
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];

    if (!campaignTitle) {
      res.status(400).json({ error: 'عنوان کمپین الزامی است.' });
      return;
    }

    const transcript = messages
      .slice(-30)
      .map((m: { senderName?: string; text?: string }) => `${m.senderName || 'کاربر'}: ${m.text || ''}`)
      .join('\n');

    const ai = getAiClient();
    const prompt = `
بر اساس عنوان کمپین، اطلاعات پایه و متن گفتگوی زیر، یک خلاصه توافق‌نامه شفاف و اجرایی به زبان فارسی استخراج کن:
عنوان کمپین: ${campaignTitle}
بودجه/مبلغ پایه: ${budget.toLocaleString('en-US')} تومان
ددلاین: ${deadline || 'نامشخص'}

گفتگو:
${transcript || '(هنوز پیامی ثبت نشده است؛ بر اساس اطلاعات کمپین خلاصه استاندارد بساز.)'}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'شما تنظیم‌کننده توافق‌نامه تبلیغاتی در پلتفرم AdAuction هستید. فقط خروجی JSON معتبر مطابق اسکیما تولید کنید.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Short Persian agreement title' },
            deliverables: {
              type: 'array',
              items: { type: 'string' },
              description: 'List of agreed deliverables in Persian'
            },
            agreedPrice: { type: 'string', description: 'Formatted agreed price in Persian with currency' },
            deadline: { type: 'string', description: 'Agreed deadline in Persian' },
            terms: {
              type: 'array',
              items: { type: 'string' },
              description: 'Key execution or revision terms in Persian'
            }
          },
          required: ['title', 'deliverables', 'agreedPrice', 'deadline', 'terms']
        }
      }
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'پاسخ خالی از سرویس هوش مصنوعی دریافت شد.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({
      title: String(parsed.title || campaignTitle),
      deliverables: Array.isArray(parsed.deliverables) ? parsed.deliverables.map(String) : [],
      agreedPrice: String(parsed.agreedPrice || `${budget.toLocaleString()} تومان`),
      deadline: String(parsed.deadline || deadline || 'نامشخص'),
      terms: Array.isArray(parsed.terms) ? parsed.terms.map(String) : []
    });
  } catch (error) {
    const { status, message } = formatAiError(error);
    res.status(status).json({ error: message });
  }
});

const startServer = async () => {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AdAuction server listening on http://localhost:${PORT}`);
  });
};

startServer();
