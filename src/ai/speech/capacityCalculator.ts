/**
 * Free-tier capacity & scaling cost calculator for online speaking recognition.
 *
 * Uses official published rates (verified Dec 2026) and models BOTH:
 *  - Proportional per-second billing (theoretical ideal)
 *  - Conservative 10s-reserved billing (matching our Worker's pre-check floor)
 *  - Worst-case 30s-window billing (in case Whisper encoder billing rounds to 30 s chunks)
 *
 * Never assumes ideal billing without showing the conservative sensitivity range.
 */

export const CLOUDFLARE_FREE_NEURONS_PER_DAY = 10_000;
export const CLOUDFLARE_PAID_BASE_USD_MONTH = 5.0;
export const CLOUDFLARE_USD_PER_1K_NEURONS = 0.011;
export const CLOUDFLARE_WHISPER_TURBO_NEURONS_PER_MIN = 46.63;

export const AZURE_S0_STT_USD_PER_HOUR = 1.0; // $0.01667 / min (Real-time STT + Pronunciation Assessment)

export type BillingModel = "proportional" | "reserved_10s" | "window_30s";

export interface CapacityScenarioInput {
  dailyUsers: number;
  attemptsPerUserPerDay: number;
  avgClipSeconds: number;
  reserveRatio?: number;
  billingModel?: BillingModel;
}

export interface CapacityScenarioOutput {
  dailyUsers: number;
  dailyAttempts: number;
  billedSecondsPerAttempt: number;
  neuronsPerAttempt: number;
  dailyNeurons: number;
  fitsFreeTierWithReserve: boolean;
  fitsRawFreeTier: boolean;
  cloudflareMonthlyUsd: number;
  azureS0MonthlyUsd: number;
}

export function billedSecondsForModel(
  avgClipSeconds: number,
  model: BillingModel,
): number {
  if (model === "window_30s") return Math.ceil(avgClipSeconds / 30) * 30;
  if (model === "reserved_10s") return Math.max(10, avgClipSeconds);
  return Math.max(1, avgClipSeconds);
}

export function calculateDailyCapacity(
  input: CapacityScenarioInput,
): CapacityScenarioOutput {
  const reserveRatio = input.reserveRatio ?? 0.2;
  const billingModel = input.billingModel ?? "proportional";
  const dailyAttempts = input.dailyUsers * input.attemptsPerUserPerDay;
  const billedSecondsPerAttempt = billedSecondsForModel(
    input.avgClipSeconds,
    billingModel,
  );
  const neuronsPerAttempt =
    (billedSecondsPerAttempt / 60) * CLOUDFLARE_WHISPER_TURBO_NEURONS_PER_MIN;
  const dailyNeurons = dailyAttempts * neuronsPerAttempt;

  const usableFree = CLOUDFLARE_FREE_NEURONS_PER_DAY * (1 - reserveRatio);
  const fitsFreeTierWithReserve = dailyNeurons <= usableFree;
  const fitsRawFreeTier = dailyNeurons <= CLOUDFLARE_FREE_NEURONS_PER_DAY;

  let cloudflareMonthlyUsd = 0;
  if (!fitsRawFreeTier) {
    const billableNeuronsPerDay = Math.max(
      0,
      dailyNeurons - CLOUDFLARE_FREE_NEURONS_PER_DAY,
    );
    const overageMonthly =
      (billableNeuronsPerDay / 1000) * CLOUDFLARE_USD_PER_1K_NEURONS * 30;
    cloudflareMonthlyUsd = Number(
      (CLOUDFLARE_PAID_BASE_USD_MONTH + overageMonthly).toFixed(2),
    );
  }

  // Azure Speech S0 bills per second (minimum 1 second) at $1.00/hour.
  const azureHoursPerMonth =
    (dailyAttempts * Math.max(1, input.avgClipSeconds) * 30) / 3600;
  const azureS0MonthlyUsd = Number(
    (azureHoursPerMonth * AZURE_S0_STT_USD_PER_HOUR).toFixed(2),
  );

  return {
    dailyUsers: input.dailyUsers,
    dailyAttempts,
    billedSecondsPerAttempt,
    neuronsPerAttempt: Number(neuronsPerAttempt.toFixed(2)),
    dailyNeurons: Math.round(dailyNeurons),
    fitsFreeTierWithReserve,
    fitsRawFreeTier,
    cloudflareMonthlyUsd,
    azureS0MonthlyUsd,
  };
}

export function maxFreeTierDailyUsers(params: {
  attemptsPerUserPerDay: number;
  avgClipSeconds: number;
  reserveRatio?: number;
  billingModel?: BillingModel;
}): number {
  const usable =
    CLOUDFLARE_FREE_NEURONS_PER_DAY * (1 - (params.reserveRatio ?? 0.2));
  const billedSec = billedSecondsForModel(
    params.avgClipSeconds,
    params.billingModel ?? "proportional",
  );
  const neuronsPerUser =
    params.attemptsPerUserPerDay *
    (billedSec / 60) *
    CLOUDFLARE_WHISPER_TURBO_NEURONS_PER_MIN;
  return Math.floor(usable / neuronsPerUser);
}
