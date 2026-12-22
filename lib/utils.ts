import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatTimeRemaining(targetIso: string, nowMs: number): {
  label: string;
  expired: boolean;
  urgent: boolean;
} {
  const diff = new Date(targetIso).getTime() - nowMs;
  if (diff <= 0) {
    return { label: "Closed", expired: true, urgent: false };
  }
  const totalSec = Math.floor(diff / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) {
    return {
      label: `${hrs}h ${mins % 60}m left`,
      expired: false,
      urgent: hrs === 0 && mins < 30,
    };
  }
  return {
    label: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")} left`,
    expired: false,
    urgent: mins < 20,
  };
}
