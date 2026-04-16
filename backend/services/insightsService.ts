type NumericMetrics = {
  eye_contact_score?: number;
  face_presence_score?: number;
  stability_score?: number;
  engagement_score?: number;
  communication_score?: number;
  filler_word_count?: number;
};

export function deriveInsights(metrics: NumericMetrics) {
  const insights: string[] = [];

  if ((metrics.eye_contact_score ?? 0) >= 75) {
    insights.push("Candidate maintained good eye contact throughout the round.");
  } else if ((metrics.eye_contact_score ?? 0) < 45) {
    insights.push("Low eye contact consistency may indicate distraction or discomfort.");
  }

  if ((metrics.face_presence_score ?? 0) < 60) {
    insights.push("Frequent face absence detected during the interview window.");
  } else {
    insights.push("Face visibility remained consistent for most of the session.");
  }

  if ((metrics.stability_score ?? 0) < 55) {
    insights.push("High head movement or unstable positioning affected proctoring stability.");
  }

  if ((metrics.engagement_score ?? 0) >= 70) {
    insights.push("Engagement signals stayed strong across the round.");
  } else if ((metrics.engagement_score ?? 0) < 45) {
    insights.push("Engagement dipped, suggesting possible distraction or low confidence.");
  }

  if ((metrics.communication_score ?? 0) >= 75) {
    insights.push("Communication patterns were clear and confident.");
  }

  if ((metrics.filler_word_count ?? 0) >= 8) {
    insights.push("High filler word usage was detected in candidate responses.");
  }

  return insights.slice(0, 5);
}

