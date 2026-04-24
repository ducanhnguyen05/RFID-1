import type { LabelFormValues } from "@/utils/schema";
import type { Language } from "@/lib/translations";
import { getSelectedLogoLabel, resolveStorageLocation } from "@/utils/schema";
import roboaiLogo from "../assets/RoboAI_logo.png";
import euLogo from "../assets/eu.png";
import samkLogo from "../assets/samk.png";

type Props = {
  values: LabelFormValues;
  lang: Language;
  barcodeDataUrl: string;
};

const logoMap: Record<string, string> = {
  RoboAI: roboaiLogo,
  EU: euLogo,
  SAMK: samkLogo,
};

export default function PrintLabel({ values, lang, barcodeDataUrl }: Props) {
  const logoSrc = logoMap[values.organizationLogo];
  const logoLabel = getSelectedLogoLabel(values.organizationLogo, lang);

  return (
    <div className="print-label">
      <div className="print-left">
        <div className="print-line">
          <div className="print-label-small">NAME</div>
          <div className={`print-value name ${getPrintNameClass(values.name)}`}>
            {values.name || "-"}
          </div>
        </div>

        <div className="print-line">
          <div className="print-label-small">PERSON</div>
          <div className="print-value person">{values.responsiblePerson || "-"}</div>
        </div>

        <div className="print-line">
          <div className="print-label-small">STORAGE</div>
          <div className="print-value storage">
            {resolveStorageLocation(values, lang) || "-"}
          </div>
        </div>

        <div className="print-bottom-row">
          <div>
            <div className="print-label-small">DATE PRINTED</div>
            <div className="print-value-small">{values.printedDate || "-"}</div>
          </div>
          <div>
            <div className="print-label-small">CHECK-BY</div>
            <div className="print-value-small">{values.checkByDate || "-"}</div>
          </div>
        </div>
      </div>

      <div className="print-right">
        <div className="print-logo-box">
          <img src={logoSrc} alt={logoLabel} className="print-logo" />
          <div className="print-logo-text">{logoLabel}</div>
        </div>

        <div className="print-barcode-box">
          {barcodeDataUrl ? (
            <img
              src={barcodeDataUrl}
              alt="Barcode"
              className="print-barcode-image"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function mmToPx(mm: number) {
  return mm * 3.7795275591;
}

function fitsPrintNameOnOneLine(name: string) {
  const text = name.trim();
  if (!text) return true;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Same general weight/size as your large one-line print name
  ctx.font = `700 ${mmToPx(4.8)}px Arial`;

  // Tune this width if needed
  const maxWidthPx = mmToPx(43);

  return ctx.measureText(text).width <= maxWidthPx;
}

function getPrintNameClass(name: string) {
  return fitsPrintNameOnOneLine(name)
    ? "print-name-one-line"
    : "print-name-two-line";
}