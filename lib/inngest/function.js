import { inngest } from "./client";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

export const generateIndustryInsights = inngest.createFunction(
  { name: "Generate Industry Insights" },
  { cron: "0 0 * * 0" }, // Run every Sunday at midnight
  async ({ event, step }) => {
    const supabase = createServiceRoleSupabaseClient();

    const industries = await step.run("Fetch industries", async () => {
      const { data, error } = await supabase
        .from("industry_insights")
        .select("industry");

      if (error) {
        throw new Error("Failed to fetch industries");
      }

      return data || [];
    });

    for (const { industry } of industries) {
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

      const res = await step.ai.wrap(
        "gemini",
        async (p) => {
          return await model.generateContent(p);
        },
        prompt
      );

      const text = res.response.candidates[0].content.parts[0].text || "";
      const cleanedText = text.replace(/```(?:json)?\n?/g, "").trim();

      const insights = JSON.parse(cleanedText);

      await step.run(`Update ${industry} insights`, async () => {
        const { error } = await supabase
          .from("industry_insights")
          .update({
            salary_ranges: insights.salaryRanges,
            growth_rate: insights.growthRate,
            demand_level: insights.demandLevel,
            top_skills: insights.topSkills,
            market_outlook: insights.marketOutlook,
            key_trends: insights.keyTrends,
            recommended_skills: insights.recommendedSkills,
            last_updated: new Date().toISOString(),
            next_update: new Date(
              Date.now() + 7 * 24 * 60 * 60 * 1000
            ).toISOString(),
          })
          .eq("industry", industry);

        if (error) {
          throw new Error(`Failed to update insights for ${industry}`);
        }
      });
    }
  }
);
