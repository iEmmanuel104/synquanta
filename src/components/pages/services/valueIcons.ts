import { Eye, LifeBuoy, Rocket, Search, ShieldCheck, Wrench, type LucideIcon } from 'lucide-react';

/**
 * The redesign's icon for each value (by id from constants/values.ts).
 * Shared by the Services values rows and the About values sequence.
 */
export const valueIcons: Record<string, LucideIcon> = {
  research: Search,
  security: ShieldCheck,
  quality: Wrench,
  collaboration: Eye,
  sustainability: LifeBuoy,
  reliability: Rocket,
};
