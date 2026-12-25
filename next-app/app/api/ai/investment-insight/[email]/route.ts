import { NextResponse } from "next/server";
import { generateFinancialPlan, getFinancialPlanProfile } from "@/lib/financial-plan";
import { authorizedEmail } from "@/lib/request-auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ email: string }> }
) {
  const email = (await params).email.toLowerCase();
  const authenticatedEmail = await authorizedEmail(request);
  if (authenticatedEmail instanceof Response) return authenticatedEmail;
  if (authenticatedEmail !== email) {
    return NextResponse.json({ detail: "Forbidden" }, { status: 403 });
  }

  const plan = await getFinancialPlanProfile(email);
  if (!plan) return NextResponse.json({ detail: "User not found" }, { status: 404 });

  const insight = await generateFinancialPlan(plan.profile);
  return NextResponse.json({
    insight,
    user_profile: plan.profile,
    allocation: plan.allocation,
  });
}
