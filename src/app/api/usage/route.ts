import { NextResponse } from 'next/server';
import { db } from '@/lib/storage';

export async function GET() {
  const summary = db.getUsageSummary();
  const settings = db.getSettings();

  const dailyPercentage = Math.round((summary.todayCost / (settings.dailyBudgetLimit || 5.0)) * 100);
  const monthlyPercentage = Math.round((summary.monthlyCost / (settings.monthlyBudgetLimit || 50.0)) * 100);

  return NextResponse.json({
    summary,
    budget: {
      dailyLimit: settings.dailyBudgetLimit,
      todayCost: summary.todayCost,
      dailyPercentage,
      monthlyLimit: settings.monthlyBudgetLimit,
      monthlyCost: summary.monthlyCost,
      monthlyPercentage,
      isHardStop: dailyPercentage >= 100 || monthlyPercentage >= 100
    }
  });
}
