export interface CampaignDescriptionInput {
  productName: string;
  targetAudience?: string;
  niche?: string;
  platforms?: string[];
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
