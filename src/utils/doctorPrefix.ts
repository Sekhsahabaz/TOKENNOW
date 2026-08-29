/**
 * Generates an intuitive, logical Doctor Token Prefix from Doctor's Name.
 * Example:
 *  - "Dr. Arindam Sen" -> "AS" (Tokens: AS-001, AS-002...)
 *  - "Dr. Soumya Chatterjee" -> "SC" (Tokens: SC-001, SC-002...)
 *  - "Dr. Tanushree Ghosh" -> "TG" (Tokens: TG-001, TG-002...)
 *  - "Dr. Rajesh Mahato" -> "RM" (Tokens: RM-001, RM-002...)
 *  - "Dr. Ananya Mukherjee" -> "AM" (Tokens: AM-001, AM-002...)
 */
export function generateDoctorTokenPrefix(doctorName: string, customPrefix?: string): string {
  if (customPrefix && customPrefix.trim()) {
    return customPrefix.trim().toUpperCase();
  }
  if (!doctorName || !doctorName.trim()) return 'DR';

  // Strip prefixes like Dr., Dr, Doctor, Prof., Prof
  const clean = doctorName.replace(/^(Dr\.|Dr|Doctor|Prof\.|Prof)\s+/i, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);

  if (words.length >= 2) {
    const firstInitial = words[0].charAt(0).toUpperCase();
    const lastInitial = words[words.length - 1].charAt(0).toUpperCase();
    return `${firstInitial}${lastInitial}`;
  } else if (words.length === 1) {
    const word = words[0].toUpperCase();
    if (word.length >= 2) {
      return `${word.charAt(0)}${word.charAt(word.length - 1)}`;
    }
    return word.charAt(0);
  }
  return 'TK';
}

export function formatTokenNumber(prefix: string, sequenceNumber: number): string {
  const cleanPrefix = (prefix || 'TK').toUpperCase().trim();
  const numStr = String(sequenceNumber || 1).padStart(3, '0');
  return `${cleanPrefix}-${numStr}`;
}
