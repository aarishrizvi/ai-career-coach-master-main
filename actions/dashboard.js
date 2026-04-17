"use server";

import { getOrCreateAppUser } from "@/lib/auth";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

function getFallbackInsights(industry, skills = [], experience = 0) {
  const safeExperience = Number.isFinite(experience) ? experience : 0;
  const baseMin = 35 + safeExperience * 2;
  const baseMedian = 50 + safeExperience * 3;
  const baseMax = 65 + safeExperience * 4;

  return {
    salaryRanges: [
      {
        role: "Entry Level",
        min: baseMin * 1000,
        max: baseMax * 1000,
        median: baseMedian * 1000,
        location: "US",
      },
      {
        role: "Mid Level",
        min: (baseMin + 20) * 1000,
        max: (baseMax + 30) * 1000,
        median: (baseMedian + 25) * 1000,
        location: "US",
      },
      {
        role: "Senior",
        min: (baseMin + 35) * 1000,
        max: (baseMax + 55) * 1000,
        median: (baseMedian + 45) * 1000,
        location: "US",
      },
    ],
    growthRate: 8,
    demandLevel: "Medium",
    topSkills: skills.slice(0, 6),
    marketOutlook: "Neutral",
    keyTrends: [`Live AI insights are temporarily unavailable for ${industry}`],
    recommendedSkills: skills.slice(0, 8),
  };
}

export const generateAIInsights = async (industry) => {
  const prompt = `
          Analyze the current state of the ${industry} industry and provide insights in ONLY the following JSON format without any additional notes or explanations:
          {
            "salaryRanges": [
              { "role": "string", "min": number, "max": number, "median": number, "location": "string" }
            ],
            "growthRate": number,
            "demandLevel": "High" | "Medium" | "Low",
            "topSkills": ["skill1", "skill2"],
            "marketOutlook": "Positive" | "Neutral" | "Negative",
            "keyTrends": ["trend1", "trend2"],
            "recommendedSkills": ["skill1", "skill2"]
          }
          
          IMPORTANT: Return ONLY the JSON. No additional text, notes, or markdown formatting.
          Include at least 5 common roles for salary ranges.
          Growth rate should be a percentage.
          Include at least 5 skills and trends.
        `;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    const cleanedText = text.replace(/```(?:json)?\n?/g, "").trim();

    return JSON.parse(cleanedText);
  } catch (error) {
    console.warn("Gemini insights fallback:", error.message);
    return getFallbackInsights(industry);
  }
};

export async function getIndustryInsights() {
  const { supabase, appUser } = await getOrCreateAppUser();

  if (!appUser.industry) {
    throw new Error("User is not onboarded");
  }

  const { data: existingInsight, error: existingError } = await supabase
    .from("industry_insights")
    .select("*")
    .eq("industry", appUser.industry)
    .maybeSingle();

  if (existingError) {
    console.warn("Could not fetch industry insights:", existingError.message);
    const fallback = getFallbackInsights(
      appUser.industry,
      appUser.skills || [],
      appUser.experience || 0
    );

    return {
      salaryRanges: fallback.salaryRanges,
      growthRate: fallback.growthRate,
      demandLevel: fallback.demandLevel,
      topSkills: fallback.topSkills,
      marketOutlook: fallback.marketOutlook,
      keyTrends: fallback.keyTrends,
      recommendedSkills: fallback.recommendedSkills,
      lastUpdated: new Date().toISOString(),
      nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  // If no insights exist, generate them
  if (!existingInsight) {
    const insights = await generateAIInsights(appUser.industry);

    const { data: createdInsight, error: createError } = await supabase
      .from("industry_insights")
      .insert({
        industry: appUser.industry,
        salary_ranges: insights.salaryRanges,
        growth_rate: insights.growthRate,
        demand_level: insights.demandLevel,
        top_skills: insights.topSkills,
        market_outlook: insights.marketOutlook,
        key_trends: insights.keyTrends,
        recommended_skills: insights.recommendedSkills,
        next_update: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .select("*")
      .single();

    if (createError || !createdInsight) {
      console.warn("Could not persist industry insights:", createError?.message);

      // Handle race conditions where another request inserted the row first.
      const { data: refetchedInsight } = await supabase
        .from("industry_insights")
        .select("*")
        .eq("industry", appUser.industry)
        .maybeSingle();

      if (refetchedInsight) {
        return {
          ...refetchedInsight,
          salaryRanges: refetchedInsight.salary_ranges,
          growthRate: refetchedInsight.growth_rate,
          demandLevel: refetchedInsight.demand_level,
          topSkills: refetchedInsight.top_skills,
          marketOutlook: refetchedInsight.market_outlook,
          keyTrends: refetchedInsight.key_trends,
          recommendedSkills: refetchedInsight.recommended_skills,
          lastUpdated: refetchedInsight.last_updated,
          nextUpdate: refetchedInsight.next_update,
        };
      }

      // Last resort: return computed insights without failing dashboard load.
      return {
        salaryRanges: insights.salaryRanges,
        growthRate: insights.growthRate,
        demandLevel: insights.demandLevel,
        topSkills:
          insights.topSkills && insights.topSkills.length > 0
            ? insights.topSkills
            : appUser.skills || [],
        marketOutlook: insights.marketOutlook,
        keyTrends: insights.keyTrends,
        recommendedSkills:
          insights.recommendedSkills && insights.recommendedSkills.length > 0
            ? insights.recommendedSkills
            : appUser.skills || [],
        lastUpdated: new Date().toISOString(),
        nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      };
    }

    return {
      ...createdInsight,
      salaryRanges: createdInsight.salary_ranges,
      growthRate: createdInsight.growth_rate,
      demandLevel: createdInsight.demand_level,
      topSkills: createdInsight.top_skills,
      marketOutlook: createdInsight.market_outlook,
      keyTrends: createdInsight.key_trends,
      recommendedSkills: createdInsight.recommended_skills,
      lastUpdated: createdInsight.last_updated,
      nextUpdate: createdInsight.next_update,
    };
  }

  return {
    ...existingInsight,
    salaryRanges: existingInsight.salary_ranges,
    growthRate: existingInsight.growth_rate,
    demandLevel: existingInsight.demand_level,
    topSkills: existingInsight.top_skills,
    marketOutlook: existingInsight.market_outlook,
    keyTrends: existingInsight.key_trends,
    recommendedSkills: existingInsight.recommended_skills,
    lastUpdated: existingInsight.last_updated,
    nextUpdate: existingInsight.next_update,
  };
}
