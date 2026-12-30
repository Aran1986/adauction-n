import { Campaign, User } from '../types';

export interface MatchResult {
  score: number;
  reasons: string[];
}

export function computeMatchScore(campaign: Campaign, user: User): MatchResult {
  let score = 20;
  const reasons: string[] = [];

  // Niche match (up to 35 points)
  if (campaign.niche && user.niche.some((n) => n.trim() === campaign.niche?.trim())) {
    score += 35;
    reasons.push(`تطابق حوزه #${campaign.niche}`);
  } else if (user.niche.length > 0) {
    score += 8;
  }

  // Platform presence & followers (up to 35 points)
  const matchingStat = user.platformStats.find((s) => s.platform === campaign.platform);
  if (matchingStat) {
    score += 15;
    reasons.push(`فعال در ${campaign.platform}`);
    if (matchingStat.followers >= campaign.minFollowers) {
      score += 20;
      reasons.push('واجد شرایط حداقل مخاطب');
    } else if (campaign.minFollowers > 0) {
      const ratio = matchingStat.followers / campaign.minFollowers;
      score += Math.round(ratio * 15);
    }
  } else {
    const totalFollowers = user.followersCount ?? user.platformStats.reduce((sum, s) => sum + s.followers, 0);
    if (totalFollowers >= campaign.minFollowers) {
      score += 8;
    }
  }

  // Quality rating bonus (up to 10 points)
  score += Math.round((Math.min(5, Math.max(0, user.averageRating)) / 5) * 10);

  return {
    score: Math.min(99, Math.max(15, score)),
    reasons
  };
}

export function generateUtmUrl(campaign: Campaign): string {
  const base = campaign.submissionLink && /^https?:\/\//i.test(campaign.submissionLink)
    ? campaign.submissionLink
    : `https://adauction.ir/c/${encodeURIComponent(campaign.id)}`;
  try {
    const url = new URL(base);
    url.searchParams.set('utm_source', campaign.platform.replace(/[^\w\u0600-\u06FF]+/g, '_'));
    url.searchParams.set('utm_medium', 'influencer');
    url.searchParams.set('utm_campaign', campaign.id);
    if (campaign.influencerId) {
      url.searchParams.set('utm_content', campaign.influencerId);
    }
    return url.toString();
  } catch {
    return `${base}?utm_source=influencer&utm_campaign=${encodeURIComponent(campaign.id)}`;
  }
}
