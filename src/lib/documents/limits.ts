/** Upload limits, shared by the upload form and the upload Server Action. */
export const MAX_FILE_MB = 4; // also set in the Storage bucket (supabase/migrations) and next.config.ts

/** A document still "processing" after this long is shown as stuck, with a Retry button. */
export const STUCK_AFTER_MINUTES = 5;
