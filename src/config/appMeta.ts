declare const __APP_COMMIT__: string | undefined;
declare const __APP_BUILD_TIME__: string | undefined;

export const APP_VERSION = '0.9.1-beta';
export const APP_RELEASE_STAGE = 'Private Beta';
export const APP_COMMIT = typeof __APP_COMMIT__ === 'string' ? __APP_COMMIT__ : 'local';
export const APP_BUILD_TIME =
  typeof __APP_BUILD_TIME__ === 'string' ? __APP_BUILD_TIME__ : 'development';
export const APP_VERSION_DISPLAY = `v${APP_VERSION} (${APP_COMMIT}) · ${APP_RELEASE_STAGE}`;

/** Free public issue tracker fallback; testers without GitHub can copy the structured report. */
export const FEEDBACK_ISSUES_URL =
  'https://github.com/learnmalaylah/LearnMalayLah/issues/new';
