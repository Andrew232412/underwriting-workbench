/**
 * Up to two initials from a person or company name: "Sam Masters" -> "SM",
 * "Maritime Logistics Corp" -> "ML", "Arthur" -> "AR".
 */
export function initialsOf(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);
  const [first, second] = words;
  if (!first) return '';
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}
