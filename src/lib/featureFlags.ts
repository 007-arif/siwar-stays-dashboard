/**
 * Feature flags. Phase 1 ships with both external-integration modules locked.
 * Flip a flag here (or wire it to remote config later) to activate the module.
 */
export const featureFlags = {
  ENABLE_INBOX: false,
  ENABLE_OPERATIONS_MODULE: false,
} as const;

export type FeatureFlag = keyof typeof featureFlags;

export const featureFlagMeta: Record<FeatureFlag, { title: string; description: string }> = {
  ENABLE_INBOX: {
    title: "AI Inquiries & Inbox",
    description:
      "Unified guest inbox across WhatsApp, Airbnb and Booking.com with AI-drafted replies.",
  },
  ENABLE_OPERATIONS_MODULE: {
    title: "Operations",
    description:
      "Live map of field staff, task dispatch, photo proofs and offline queue via the Mobile Ops App.",
  },
};

export const isEnabled = (flag: FeatureFlag): boolean => featureFlags[flag];
