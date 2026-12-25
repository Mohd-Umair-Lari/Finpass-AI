import { getDb } from "./mongo";
import { generateResponse } from "./groq";

export type FinancialPlanProfile = {
  name: string;
  email: string;
  income: number;
  expenses: number;
  savings: number;
  goal: string;
  risk: string;
};

export type FinancialPlanAllocation = {
  equity: number;
  debt: number;
  cash: number;
};

export async function getFinancialPlanProfile(email: string) {
  const user = await (await getDb()).collection("userGoals").findOne(
    { email },
    { projection: { password: 0 } }
  );

  if (!user) return null;

  const financials = user.financials ?? {};
  const risk = String(user.investments?.["risk-opt"] ?? "Moderate");
  const normalizedRisk = risk.toLowerCase();
  const allocation: FinancialPlanAllocation =
    normalizedRisk === "low"
      ? { equity: 30, debt: 60, cash: 10 }
      : normalizedRisk === "high"
        ? { equity: 80, debt: 15, cash: 5 }
        : { equity: 60, debt: 30, cash: 10 };

  const profile: FinancialPlanProfile = {
    name: String(user.Name ?? user.name ?? email),
    email,
    income: Number(financials["monthly-income"] ?? 0) || 0,
    expenses: Number(financials["monthly-expenses"] ?? 0) || 0,
    savings: Math.max(0, (Number(financials["monthly-income"] ?? 0) || 0) - (Number(financials["monthly-expenses"] ?? 0) || 0)),
    goal: String(user.Goal?.goal ?? "Not specified"),
    risk,
  };

  return { profile, allocation };
}

export async function generateFinancialPlan(profile: FinancialPlanProfile) {
  const prompt = `Create a personalized financial plan for an Indian investor using the profile below.
Use INR and practical, educational guidance. Do not guarantee returns or present recommendations as regulated financial advice.
Return exactly seven sections using the headers "SECTION 1 — Financial Health Diagnosis" through
"SECTION 7 — Top Risks to Watch". Include a concise, actionable body under each section.

Monthly income: ₹${profile.income}
Monthly expenses: ₹${profile.expenses}
Monthly surplus: ₹${profile.savings}
Goal: ${profile.goal}
Risk level: ${profile.risk}`;

  return generateResponse(prompt);
}
