import { AgreementSummary, Message } from '../types';

export interface CampaignDescriptionInput {
  productName: string;
  targetAudience?: string;
  niche?: string;
  platforms?: string[];
}

export interface PriceEstimateInput {
  title?: string;
  platform: string;
  adType: string;
  niche?: string;
  minFollowers: number;
}

export interface PriceEstimateResult {
  minPrice: number;
  recommendedPrice: number;
  maxPrice: number;
  reasoning: string;
}

export const generateCampaignDescription = async (
  input: CampaignDescriptionInput
): Promise<string> => {
  const response = await fetch('/api/ai/campaign-description', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'خطا در تولید توضیحات کمپین.');
  }
  return data.description;
};

export const getNegotiationAdvice = async (
  role: string,
  currentBudget: number,
  campaignContext: string,
  userNiche?: string,
  refinement?: string,
  previousAdvice?: string
): Promise<string> => {
  const response = await fetch('/api/ai/negotiation-advice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role,
      currentBudget,
      campaignContext,
      userNiche,
      refinement,
      previousAdvice,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'خطا در دریافت مشاوره هوشمند.');
  }
  return data.advice;
};

export const estimateCampaignPrice = async (
  input: PriceEstimateInput
): Promise<PriceEstimateResult> => {
  const response = await fetch('/api/ai/price-estimate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'خطا در تخمین هوشمند قیمت.');
  }
  return data as PriceEstimateResult;
};

export const summarizeChatAgreement = async (
  campaignTitle: string,
  budget: number,
  deadline: string,
  messages: Message[]
): Promise<Omit<AgreementSummary, 'generatedAt'>> => {
  const response = await fetch('/api/ai/summarize-agreement', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      campaignTitle,
      budget,
      deadline,
      messages: messages.map((m) => ({
        senderName: m.senderName,
        text: m.text
      }))
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'خطا در استخراج توافق‌نامه.');
  }
  return data as Omit<AgreementSummary, 'generatedAt'>;
};
