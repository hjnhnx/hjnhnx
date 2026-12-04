/**
 * Owner accounts. Only owners may revoke admin rights, and an owner can never be
 * demoted, reset or deleted by anyone — including the other owner.
 */
export const SUPER_ADMIN_IDS: readonly string[] = [
  "AZ5y_1BOeg", // hjnhnx
  "_K7YmclkG-", // Hùng bùi
];

export const isSuperAdmin = (id: string) => SUPER_ADMIN_IDS.includes(id);

/** The founder: shown as "Người sáng lập" instead of a join month, which nobody can edit. */
export const FOUNDER_ID = "_K7YmclkG-"; // Hùng bùi

export const isFounder = (id: string) => id === FOUNDER_ID;
