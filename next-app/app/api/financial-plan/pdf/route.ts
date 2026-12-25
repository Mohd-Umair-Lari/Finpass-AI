import PDFDocument from "pdfkit";
import path from "node:path";
import { NextResponse } from "next/server";
import { generateFinancialPlan, getFinancialPlanProfile } from "@/lib/financial-plan";
import { authorizedEmail } from "@/lib/request-auth";

const SECTION_TITLES = [
  "Financial Health Diagnosis",
  "Why This Allocation Suits You",
  "Monthly Investment Plan",
  "Quarterly Actions",
  "Annual Milestones",
  "Wealth-Building Tactics",
  "Top Risks to Watch",
];

function parseSections(insight: string) {
  const sections: { title: string; body: string }[] = [];
  const parts = insight.split(/(?=SECTION\s+\d+\s*[—–-])/i);

  for (const part of parts) {
    const lines = part.trim().split("\n");
    const header = lines.shift() ?? "";
    const number = Number(header.match(/SECTION\s+(\d+)/i)?.[1]);
    if (!number || number > SECTION_TITLES.length) continue;
    const body = lines.join("\n").trim();
    sections.push({ title: SECTION_TITLES[number - 1], body: body || header });
  }

  if (sections.length) return sections;
  return [{ title: "Financial Plan", body: insight.trim() }];
}

function currency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function createPdf(
  profile: NonNullable<Awaited<ReturnType<typeof getFinancialPlanProfile>>>["profile"],
  allocation: NonNullable<Awaited<ReturnType<typeof getFinancialPlanProfile>>>["allocation"],
  insight: string
) {
  const document = new PDFDocument({ size: "A4", margin: 56, bufferPages: true });
  const fonts = path.join(process.cwd(), "assets", "fonts");
  document.registerFont("FinPass-Regular", path.join(fonts, "DejaVuSans.ttf"));
  document.registerFont("FinPass-Bold", path.join(fonts, "DejaVuSans-Bold.ttf"));
  const chunks: Buffer[] = [];
  const completed = new Promise<Buffer>((resolve, reject) => {
    document.on("data", (chunk: Buffer) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);
  });

  document.font("FinPass-Bold").fontSize(24).fillColor("#312e81")
    .text("Your AI Financial Plan", { align: "center" });
  document.moveDown(0.6);
  document.font("FinPass-Regular").fontSize(11).fillColor("#475569")
    .text(`Prepared for ${profile.name}`, { align: "center" })
    .text(profile.email, { align: "center" })
    .text(new Date().toLocaleDateString("en-IN", { dateStyle: "long" }), { align: "center" });

  document.moveDown(2);
  document.font("FinPass-Bold").fontSize(15).fillColor("#111827").text("Your financial snapshot");
  document.moveDown(0.6);
  document.font("FinPass-Regular").fontSize(11).fillColor("#334155");
  [
    `Monthly income: ${currency(profile.income)}`,
    `Monthly expenses: ${currency(profile.expenses)}`,
    `Monthly surplus: ${currency(profile.savings)}`,
    `Goal: ${profile.goal}`,
    `Risk level: ${profile.risk}`,
  ].forEach((line) => document.text(line, { paragraphGap: 5 }));

  document.moveDown(1.2);
  document.font("FinPass-Bold").fontSize(15).fillColor("#111827").text("Recommended portfolio allocation");
  document.moveDown(0.6);
  document.font("FinPass-Regular").fontSize(11).fillColor("#334155")
    .text(`Equity ${allocation.equity}%   |   Debt ${allocation.debt}%   |   Cash ${allocation.cash}%`);

  for (const [index, section] of parseSections(insight).entries()) {
    document.addPage();
    document.font("FinPass-Bold").fontSize(17).fillColor("#312e81")
      .text(`SECTION ${index + 1}`, { characterSpacing: 1 });
    document.moveDown(0.35);
    document.fontSize(14).fillColor("#111827").text(section.title);
    document.moveDown(0.9);
    document.font("FinPass-Regular").fontSize(11).fillColor("#334155")
      .text(section.body, { lineGap: 4, paragraphGap: 7 });
  }

  document.addPage();
  document.font("FinPass-Bold").fontSize(13).fillColor("#111827").text("Important information");
  document.moveDown(0.5);
  document.font("FinPass-Regular").fontSize(10).fillColor("#475569")
    .text("FinPass AI provides educational and informational content only. This plan is not investment, tax, or legal advice and does not guarantee returns. Projections are illustrative. Consider consulting a SEBI-registered investment advisor before making financial decisions.");
  document.end();
  return completed;
}

export async function POST(request: Request) {
  const email = await authorizedEmail(request);
  if (email instanceof Response) return email;

  const plan = await getFinancialPlanProfile(email);
  if (!plan) return NextResponse.json({ detail: "User not found" }, { status: 404 });
  const insight = await generateFinancialPlan(plan.profile);
  const pdf = await createPdf(plan.profile, plan.allocation, insight);
  const filename = `finpass-financial-plan-${new Date().toISOString().slice(0, 10)}.pdf`;

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
