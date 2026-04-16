export function generateInsights(metrics: {
  eye_contact_score?: number;
  face_presence_score?: number;
  stability_score?: number;
  engagement_score?: number;
  communication_score?: number;
  filler_word_count?: number;
}) {
  const insights: string[] = [];

  if ((metrics.eye_contact_score ?? 0) >= 75) insights.push("Candidate maintained good eye contact.");
  if ((metrics.face_presence_score ?? 0) < 60) insights.push("Frequent face absence detected.");
  if ((metrics.stability_score ?? 0) < 55) insights.push("High movement reduced stability.");
  if ((metrics.engagement_score ?? 0) >= 70) insights.push("Engagement remained strong.");
  if ((metrics.communication_score ?? 0) >= 75) insights.push("Communication clarity was strong.");
  if ((metrics.filler_word_count ?? 0) >= 8) insights.push("High filler word usage was detected.");

  return insights.slice(0, 5);
}

