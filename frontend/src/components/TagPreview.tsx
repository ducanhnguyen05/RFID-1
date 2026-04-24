import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
import roboaiLogo from "../assets/RoboAI_logo.png";
import euLogo from "../assets/eu.png";
import samkLogo from "../assets/samk.png";
import {
  buildPrintedTagData,
  getSelectedLogoLabel,
  type LabelFormValues,
} from "../utils/schema";

type Props = {
  values: LabelFormValues;
  tx: {
    name: string;
    person: string;
    storage: string;
    datePrinted: string;
    checkBy: string;
    livePrintedTagPreview: string;
  };
};

const logoMap: Record<string, string> = {
  RoboAI: roboaiLogo,
  EU: euLogo,
  SAMK: samkLogo,
};

export default function TagPreview({ values, tx }: Props) {
  const tag = buildPrintedTagData(values);

  return (
    <div className="rounded-3xl border border-blue-200 bg-white/90 p-4 shadow-xl">
      <div className="w-full">
        <div className="rounded-[28px] bg-slate-900 p-[8px] shadow-lg">
          <div className="overflow-hidden rounded-[22px] bg-white">
            <div className="aspect-[3.23/1.5] w-full">
              <div className="flex h-full">
                <div className="flex-1 px-5 py-4">
                  <div className="flex h-full flex-col justify-between">

                    <PreviewLine
                      label="Name"
                      value={tag.name}
                      valueClassName={getPreviewNameClass(tag.name)}
                    />

                    <PreviewLine
                      label="Person"
                      value={tag.responsiblePerson}
                      valueClassName="truncate"
                    />

                    <PreviewLine
                      label="Storage"
                      value={tag.storageLocation}
                      valueClassName="truncate"
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <PreviewLine label={tx.datePrinted} value={tag.printedDate} />
                      <PreviewLine label={tx.checkBy} value={tag.checkByDate} />
                    </div>
                  </div>
                </div>

                <div className="w-[185px] border-l border-slate-300 px-4 py-4">
                  <div className="flex h-full flex-col justify-between gap-3">
                    <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3 text-center">
                      <img
                        src={logoMap[values.organizationLogo]}
                        alt={getSelectedLogoLabel(values.organizationLogo, "en")}
                        className="mx-auto h-14 w-auto object-contain"
                      />
                      <div className="mt-2 text-sm font-semibold text-slate-700">
                        {getSelectedLogoLabel(values.organizationLogo, "en")}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white px-2 py-2">
                      <BarcodeSvg value={tag.barcodeNumber} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 text-center text-sm text-slate-500">
          {tx.livePrintedTagPreview}
        </p>
      </div>
    </div>
  );
}

function BarcodeSvg({ value }: { value: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    if (!value || !value.trim()) {
      svgRef.current.innerHTML = "";
      return;
    }

    JsBarcode(svgRef.current, value, {
      format: "CODE128",
      width: 1.8,
      height: 42,
      displayValue: false,
      margin: 0,
      background: "#ffffff",
    });
  }, [value]);

  return (
    <div className="flex min-h-[52px] items-center justify-center overflow-hidden">
      <svg ref={svgRef} className="max-w-full" />
    </div>
  );
}

function PreviewLine({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wide text-blue-700">
        {label}
      </div>
      <div
        className={`mt-1 min-h-[24px] border-b border-slate-300 pb-1 text-sm text-slate-900 overflow-hidden ${valueClassName ?? ""}`}
      >
        {value || "-"}
      </div>
    </div>
  );
}

function fitsPreviewNameOnOneLine(name: string) {
  const text = name.trim();
  if (!text) return true;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  ctx.font = "700 32px Arial";

  // Tune this width if needed
  const maxWidthPx = 480;

  return ctx.measureText(text).width <= maxWidthPx;
}

function getPreviewNameClass(name: string) {
  return fitsPreviewNameOnOneLine(name)
    ? "text-3xl font-bold truncate"
    : "text-xl font-bold leading-tight max-h-[56px] overflow-hidden break-all";
}