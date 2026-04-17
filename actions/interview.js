"use server";

import { getOrCreateAppUser } from "@/lib/auth";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

export async function generateQuiz() {
  const { appUser } = await getOrCreateAppUser();

  const prompt = `
    Generate 10 technical interview questions for a ${
      appUser.industry
    } professional${
    appUser.skills?.length
      ? ` with expertise in ${appUser.skills.join(", ")}`
      : ""
  }.
    
    Each question should be multiple choice with 4 options.
    
    Return the response in this JSON format only, no additional text:
    {
      "questions": [
        {
          "question": "string",
          "options": ["string", "string", "string", "string"],
          "correctAnswer": "string",
          "explanation": "string"
        }
      ]
    }
  `;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    const cleanedText = text.replace(/```(?:json)?\n?/g, "").trim();
    const quiz = JSON.parse(cleanedText);

    return quiz.questions;
  } catch (error) {
    console.error("Error generating quiz:", error);
    throw new Error("Failed to generate quiz questions");
  }
}

export async function saveQuizResult(questions, answers, score) {
  const { supabase, appUser } = await getOrCreateAppUser();

  const questionResults = questions.map((q, index) => ({
    question: q.question,
    answer: q.correctAnswer,
    userAnswer: answers[index],
    isCorrect: q.correctAnswer === answers[index],
    explanation: q.explanation,
  }));

  // Get wrong answers
  const wrongAnswers = questionResults.filter((q) => !q.isCorrect);

  // Only generate improvement tips if there are wrong answers
  let improvementTip = null;
  if (wrongAnswers.length > 0) {
    const wrongQuestionsText = wrongAnswers
      .map(
        (q) =>
          `Question: "${q.question}"\nCorrect Answer: "${q.answer}"\nUser Answer: "${q.userAnswer}"`
      )
      .join("\n\n");

    const improvementPrompt = `
      The user got the following ${appUser.industry} technical interview questions wrong:

      ${wrongQuestionsText}

      Based on these mistakes, provide a concise, specific improvement tip.
      Focus on the knowledge gaps revealed by these wrong answers.
      Keep the response under 2 sentences and make it encouraging.
      Don't explicitly mention the mistakes, instead focus on what to learn/practice.
    `;

    try {
      const tipResult = await model.generateContent(improvementPrompt);

      improvementTip = tipResult.response.text().trim();
      console.log(improvementTip);
    } catch (error) {
      console.error("Error generating improvement tip:", error);
      // Continue without improvement tip if generation fails
    }
  }

  try {
    const { data: assessment, error } = await supabase
      .from("assessments")
      .insert({
        user_id: appUser.id,
        quiz_score: score,
        questions: questionResults,
        category: "Technical",
        improvement_tip: improvementTip,
      })
      .select("*")
      .single();

    if (error || !assessment) {
      throw new Error("Failed to save quiz result");
    }

    return {
      ...assessment,
      userId: assessment.user_id,
      quizScore: assessment.quiz_score,
      improvementTip: assessment.improvement_tip,
      createdAt: assessment.created_at,
      updatedAt: assessment.updated_at,
    };
  } catch (error) {
    console.error("Error saving quiz result:", error);
    throw new Error("Failed to save quiz result");
  }
}

export async function getAssessments() {
  const { supabase, appUser } = await getOrCreateAppUser();

  try {
    const { data: assessments, error } = await supabase
      .from("assessments")
      .select("*")
      .eq("user_id", appUser.id)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error("Failed to fetch assessments");
    }

    return (assessments || []).map((assessment) => ({
      ...assessment,
      userId: assessment.user_id,
      quizScore: assessment.quiz_score,
      improvementTip: assessment.improvement_tip,
      createdAt: assessment.created_at,
      updatedAt: assessment.updated_at,
    }));
  } catch (error) {
    console.error("Error fetching assessments:", error);
    throw new Error("Failed to fetch assessments");
  }
}
