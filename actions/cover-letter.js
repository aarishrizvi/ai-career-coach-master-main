"use server";

import { getOrCreateAppUser } from "@/lib/auth";
import { GoogleGenerativeAI } from "@google/generative-ai";

const geminiApiKey = process.env.GEMINI_API_KEY;

function getFallbackCoverLetter(data, appUser) {
  const skillsText = (appUser.skills || []).slice(0, 5).join(", ");

  return `# Cover Letter\n\nDear Hiring Manager,\n\nI am excited to apply for the **${data.jobTitle}** role at **${data.companyName}**. With ${appUser.experience || 0} years of experience in ${appUser.industry || "my field"}, I have built strong capabilities in ${skillsText || "problem-solving, communication, and execution"}.\n\nMy background includes delivering meaningful results through cross-functional collaboration, ownership, and continuous improvement. I am confident that my experience aligns with your team's goals and the requirements of this position.\n\nI am especially interested in this opportunity because of the impact your team is making, and I would value the chance to contribute with energy, reliability, and a growth mindset.\n\nThank you for your time and consideration. I look forward to the possibility of discussing how I can contribute to **${data.companyName}**.\n\nSincerely,\n\n${appUser.name || "Candidate"}`;
}

async function generateCoverLetterContent(data, appUser) {
  if (!geminiApiKey) {
    return getFallbackCoverLetter(data, appUser);
  }

  try {
    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
    Write a professional cover letter for a ${data.jobTitle} position at ${
      data.companyName
    }.
    
    About the candidate:
    - Industry: ${appUser.industry}
    - Years of Experience: ${appUser.experience}
    - Skills: ${appUser.skills?.join(", ")}
    - Professional Background: ${appUser.bio}
    
    Job Description:
    ${data.jobDescription}
    
    Requirements:
    1. Use a professional, enthusiastic tone
    2. Highlight relevant skills and experience
    3. Show understanding of the company's needs
    4. Keep it concise (max 400 words)
    5. Use proper business letter formatting in markdown
    6. Include specific examples of achievements
    7. Relate candidate's background to job requirements
    
    Format the letter in markdown.
  `;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    console.warn("Gemini cover letter fallback:", error.message);
    return getFallbackCoverLetter(data, appUser);
  }
}

export async function generateCoverLetter(data) {
  const { supabase, appUser } = await getOrCreateAppUser();

  try {
    const content = await generateCoverLetterContent(data, appUser);

    const { data: coverLetter, error } = await supabase
      .from("cover_letters")
      .insert({
        content,
        job_description: data.jobDescription,
        company_name: data.companyName,
        job_title: data.jobTitle,
        status: "completed",
        user_id: appUser.id,
      })
      .select("*")
      .single();

    if (error || !coverLetter) {
      throw new Error(error?.message || "Failed to save cover letter");
    }

    return {
      ...coverLetter,
      userId: coverLetter.user_id,
      jobDescription: coverLetter.job_description,
      companyName: coverLetter.company_name,
      jobTitle: coverLetter.job_title,
      createdAt: coverLetter.created_at,
      updatedAt: coverLetter.updated_at,
    };
  } catch (error) {
    console.error("Error generating cover letter:", error.message);
    throw new Error(error.message || "Failed to generate cover letter");
  }
}

export async function getCoverLetters() {
  const { supabase, appUser } = await getOrCreateAppUser();

  const { data, error } = await supabase
    .from("cover_letters")
    .select("*")
    .eq("user_id", appUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Failed to fetch cover letters");
  }

  return (data || []).map((coverLetter) => ({
    ...coverLetter,
    userId: coverLetter.user_id,
    jobDescription: coverLetter.job_description,
    companyName: coverLetter.company_name,
    jobTitle: coverLetter.job_title,
    createdAt: coverLetter.created_at,
    updatedAt: coverLetter.updated_at,
  }));
}

export async function getCoverLetter(id) {
  const { supabase, appUser } = await getOrCreateAppUser();

  const { data, error } = await supabase
    .from("cover_letters")
    .select("*")
    .eq("id", id)
    .eq("user_id", appUser.id)
    .maybeSingle();

  if (error) {
    throw new Error("Failed to fetch cover letter");
  }

  if (!data) {
    return null;
  }

  return {
    ...data,
    userId: data.user_id,
    jobDescription: data.job_description,
    companyName: data.company_name,
    jobTitle: data.job_title,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function deleteCoverLetter(id) {
  const { supabase, appUser } = await getOrCreateAppUser();

  const { error } = await supabase
    .from("cover_letters")
    .delete()
    .eq("id", id)
    .eq("user_id", appUser.id);

  if (error) {
    throw new Error("Failed to delete cover letter");
  }

  return { success: true };
}
