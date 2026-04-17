"use server";

import { getOrCreateAppUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { generateAIInsights } from "./dashboard";

function getFallbackInsights(industry) {
  return {
    salaryRanges: [
      {
        role: "Entry Level",
        min: 0,
        max: 0,
        median: 0,
        location: "Global",
      },
    ],
    growthRate: 0,
    demandLevel: "Medium",
    topSkills: [],
    marketOutlook: "Neutral",
    keyTrends: [
      `AI insights temporarily unavailable for ${industry}`,
    ],
    recommendedSkills: [],
  };
}

export async function updateUser(data) {
  const { supabase, appUser } = await getOrCreateAppUser();

  try {
    const { data: existingInsight, error: existingInsightError } = await supabase
      .from("industry_insights")
      .select("id")
      .eq("industry", data.industry)
      .maybeSingle();

    if (existingInsightError) {
      console.warn("Could not fetch industry insights:", existingInsightError.message);
    }

    if (!existingInsight) {
      let insights;

      try {
        insights = await generateAIInsights(data.industry);
      } catch (error) {
        console.warn("Falling back to default insights:", error.message);
        insights = getFallbackInsights(data.industry);
      }

      const { error: insightCreateError } = await supabase
        .from("industry_insights")
        .insert({
          industry: data.industry,
          salary_ranges: insights.salaryRanges,
          growth_rate: insights.growthRate,
          demand_level: insights.demandLevel,
          top_skills: insights.topSkills,
          market_outlook: insights.marketOutlook,
          key_trends: insights.keyTrends,
          recommended_skills: insights.recommendedSkills,
          next_update: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

      if (insightCreateError) {
        console.warn("Could not create industry insights:", insightCreateError.message);
      }
    }

    const { data: updatedUser, error: updateError } = await supabase
      .from("users")
      .update({
        industry: data.industry,
        experience: data.experience,
        bio: data.bio,
        skills: data.skills,
      })
      .eq("id", appUser.id)
      .select("*")
      .single();

    if (updateError || !updatedUser) {
      throw new Error("Failed to update profile");
    }

    revalidatePath("/");
    revalidatePath("/onboarding");
    revalidatePath("/dashboard");
    return updatedUser;
  } catch (error) {
    console.error("Error updating user and industry:", error.message);
    throw new Error("Failed to update profile");
  }
}

export async function getUserOnboardingStatus() {
  try {
    const { appUser } = await getOrCreateAppUser();

    return {
      isOnboarded: !!appUser?.industry,
    };
  } catch (error) {
    console.error("Error checking onboarding status:", error);
    throw new Error("Failed to check onboarding status");
  }
}
