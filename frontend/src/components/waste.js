import { t } from "../i18n";

/** The four kinds of waste in India's Solid Waste Management Rules, 2026. */
export const STREAMS = [
  { key: "wetKg", label: t("Wet"), hint: t("Kitchen and garden waste"), colour: "#2FA36B" },
  { key: "dryKg", label: t("Dry"), hint: t("Plastic, paper, metal, glass"), colour: "#3D7DB8" },
  { key: "sanitaryKg", label: t("Sanitary"), hint: t("Diapers, pads"), colour: "#E5533D" },
  { key: "specialKg", label: t("Special care"), hint: t("Bulbs, paint, medicines"), colour: "#5B6470" },
];
