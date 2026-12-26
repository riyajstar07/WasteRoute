import { t } from "../i18n";

const Bin = ({ x, fill, colour, label }) => (
  <g transform={`translate(${x} 0)`}>
    <text x="24" y="118" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="600">{label}</text>
    <path d="M4 140h40l-4 62a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="#EEF6F1" />
    <path d={`M${4 + (1 - fill) * 4} ${140 + (1 - fill) * 64}H${44 - (1 - fill) * 4}L40 202a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z`} fill={colour} />
    <path d="M17 152v44M24 152v44M31 152v44" stroke="#13281F" strokeOpacity=".22" strokeWidth="2" strokeLinecap="round" />
    <rect x="0" y="131" width="48" height="9" rx="3" fill="#F4EFE3" />
    <path d="M18 131v-3a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3" fill="none" stroke="#F4EFE3" strokeWidth="3" />
  </g>
);

/** A street with collection bins and the van. The bins show the three colours used in the app. */
export default function Street({ bins = true, className = "" }) {
  return (
    <svg viewBox="0 0 600 236" className={className} aria-hidden="true">
      <g fill="#285E48">
        <path d="M0 207V96h58v111zM66 207V60h72v147zM150 207v-92h54v92zM338 207V78h64v129zM410 207v-86h60v86zM478 207V50h70v157zM556 207v-98h44v98z" />
        <path d="M66 60l36-24 36 24zM478 50h70v-9h-70zM338 78l32-20 32 20z" />
      </g>
      <g fill="#1F4D3A" opacity=".75">
        {[[80, 78], [108, 78], [80, 106], [108, 106], [352, 96], [376, 96], [492, 68], [520, 68], [492, 98], [520, 98], [14, 114], [36, 114]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="13" height="16" rx="2" />)}
      </g>
      <g><rect x="318" y="160" width="6" height="47" fill="#13281F" /><circle cx="321" cy="146" r="25" fill="#2F6B52" /><circle cx="306" cy="158" r="16" fill="#2F6B52" /></g>
      <rect y="207" width="600" height="29" fill="#13281F" />
      <path d="M12 222h576" stroke="#F4EFE3" strokeOpacity=".35" strokeWidth="2.5" strokeDasharray="22 18" />
      {bins && (
        <>
          <Bin x={36} fill={0.3} colour="#2FA36B" label={t("Space")} />
          <Bin x={134} fill={0.68} colour="#F2B632" label={t("Filling")} />
          <Bin x={232} fill={0.96} colour="#E5533D" label={t("Truck called")} />
        </>
      )}
      <g transform="translate(396 122)">
        <path d="M0 10a8 8 0 0 1 8-8h92v76H0z" fill="#F4EFE3" />
        <path d="M100 22h28a10 10 0 0 1 9 5l15 26a10 10 0 0 1 1 5v20h-53z" fill="#E3A63B" />
        <path d="M108 31h19a4 4 0 0 1 4 2l10 18h-33z" fill="#DCEDE4" />
        <rect y="56" width="100" height="8" fill="#E3A63B" />
        <path d="M38 18h24l-2.500 27a3 3 0 0 1-3 3H43.500a3 3 0 0 1-3-3zM34 13h32" fill="#2F6B52" stroke="#2F6B52" strokeWidth="4" strokeLinecap="round" />
        <g><circle cx="28" cy="80" r="14" fill="#13281F" stroke="#F4EFE3" strokeWidth="3" /><circle cx="28" cy="80" r="4" fill="#F4EFE3" /><circle cx="122" cy="80" r="14" fill="#13281F" stroke="#F4EFE3" strokeWidth="3" /><circle cx="122" cy="80" r="4" fill="#F4EFE3" /></g>
      </g>
    </svg>
  );
}
