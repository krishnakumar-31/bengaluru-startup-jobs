export function formatSalaryRange(
  min?: number | null,
  max?: number | null,
  currency: string | null = "INR"
): string {
  if (!min && !max) {
    return "Competitive";
  }

  const symbol = currency === "INR" || !currency ? "₹" : `${currency} `;

  const formatAmount = (amount: number): string => {
    if (currency === "INR" || !currency) {
      if (amount >= 10000000) {
        const cr = amount / 10000000;
        return `${symbol}${cr % 1 === 0 ? cr : cr.toFixed(1)} Cr`;
      }
      if (amount >= 100000) {
        const lpa = amount / 100000;
        return `${symbol}${lpa % 1 === 0 ? lpa : lpa.toFixed(1)} LPA`;
      }
    }
    return `${symbol}${amount.toLocaleString("en-IN")}`;
  };

  if (min && max) {
    if (min === max) {
      return formatAmount(min);
    }
    if ((currency === "INR" || !currency) && min >= 100000 && max >= 100000) {
      const minLpa = min / 100000;
      const maxLpa = max / 100000;
      const minStr = minLpa % 1 === 0 ? minLpa.toString() : minLpa.toFixed(1);
      const maxStr = maxLpa % 1 === 0 ? maxLpa.toString() : maxLpa.toFixed(1);
      return `${symbol}${minStr} - ${maxStr} LPA`;
    }
    return `${formatAmount(min)} - ${formatAmount(max)}`;
  }

  if (min) {
    return `From ${formatAmount(min)}`;
  }

  return `Up to ${formatAmount(max!)}`;
}

export function formatRelativeTime(dateInput?: string | Date | null): string {
  if (!dateInput) return "Recently";

  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "Recently";

  const now = new Date();
  const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSeconds < 60) {
    return "Just now";
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) {
    return `${diffWeeks}w ago`;
  }
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return `${diffMonths}mo ago`;
  }
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears}y ago`;
}

export function getCompanyInitials(name?: string | null): string {
  if (!name || !name.trim()) return "BS";

  const words = name
    .trim()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return "BS";
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return (words[0][0] + words[1][0]).toUpperCase();
}

