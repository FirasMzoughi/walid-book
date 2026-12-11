import type { MessageKey } from "./i18n";

/**
 * Site texts the administrator may rewrite, per language. Stored in `settings` as
 * `text_<locale>_<key>`; a missing or empty value keeps the built-in translation.
 */
export const EDITABLE_TEXTS = [
  {
    group: "textsStore",
    fields: [
      { key: "storeEyebrow", long: false },
      { key: "storeTitle", long: false },
      { key: "storeTitleAccent", long: false },
      { key: "storeLede", long: true },
      { key: "oncePay", long: false },
      { key: "lifetime", long: false },
      { key: "devices", long: false },
      { key: "welcomeNew", long: true },
    ],
  },
  {
    group: "textsLogin",
    fields: [
      { key: "appName", long: false },
      { key: "lifetimeLong", long: false },
      { key: "artTitle", long: false },
      { key: "artText", long: true },
      { key: "loginHint", long: true },
    ],
  },
  {
    group: "textsSteps",
    fields: [
      { key: "step1Title", long: false },
      { key: "step1Text", long: true },
      { key: "step2Title", long: false },
      { key: "step2Text", long: true },
      { key: "step3Title", long: false },
      { key: "step3Text", long: true },
    ],
  },
] as const satisfies readonly { group: MessageKey; fields: readonly { key: MessageKey; long: boolean }[] }[];

export type EditableText = (typeof EDITABLE_TEXTS)[number]["fields"][number]["key"];
export const EDITABLE_KEYS: readonly EditableText[] = EDITABLE_TEXTS.flatMap((group) => group.fields.map((f) => f.key));
export const MAX_TEXT = 600;
export const textSetting = (locale: string, key: string) => `text_${locale}_${key}`;
