import type { LabelFormValues } from "@/utils/schema";

type UiState =
  | "ready"
  | "prepared"
  | "printing"
  | "print_confirmation"
  | "waiting_scan"
  | "epc_captured"
  | "saving"
  | "saved"
  | "timeout"
  | "error";

type Props = {
  values: LabelFormValues;
  uiState: UiState;
  statusText: string;
  tx: {
    rfidTagInfo: string;
    epc: string;
    barcodeNumber: string;
    printedBy: string;
    secondResponsiblePerson: string;
    lastUpdated: string;
    prepareLabel: string;
    printLabel: string;
    saveToDatabase: string;
    cancelJob: string;
  };
  primaryButtonLabel: string;
  primaryButtonDisabled: boolean;
  onPrimaryButtonClick: () => void;
  showCancelButton: boolean;
  cancelButtonDisabled: boolean;
  onCancelButtonClick: () => void;
};

export default function TagInfoPanel({
  values,
  uiState,
  statusText,
  tx,
  primaryButtonLabel,
  primaryButtonDisabled,
  onPrimaryButtonClick,
  showCancelButton,
  cancelButtonDisabled,
  onCancelButtonClick,
}: Props) {
  return (
    <div className="rounded-3xl border border-blue-200 bg-white/90 p-5 shadow-lg">
      <h3 className="text-lg font-semibold text-slate-900">{tx.rfidTagInfo}</h3>

      <div className="mt-4 space-y-4 text-sm">
        <InfoRow label={tx.epc} value={values.epc || "-"} />
        <InfoRow label={tx.barcodeNumber} value={values.barcodeNumber || "-"} />
        <InfoRow label={tx.printedBy} value={values.printedBy || "-"} />
        <InfoRow
          label={tx.secondResponsiblePerson}
          value={values.secondResponsiblePerson || "-"}
        />
        <InfoRow label={tx.lastUpdated} value={values.lastUpdated || "-"} />
      </div>

      <div
        className={`mt-5 rounded-2xl border px-4 py-3 text-sm font-semibold ${getStatusClasses(
          uiState
        )}`}
      >
        {statusText}
      </div>

      {showCancelButton ? (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onPrimaryButtonClick}
            disabled={primaryButtonDisabled}
            className={getPrimaryButtonClasses(uiState)}
          >
            {primaryButtonLabel}
          </button>

          <button
            type="button"
            onClick={onCancelButtonClick}
            disabled={cancelButtonDisabled}
            className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            {tx.cancelJob}
          </button>
        </div>
      ) : (
        <div className="mt-3">
          <button
            type="button"
            onClick={onPrimaryButtonClick}
            disabled={primaryButtonDisabled}
            className={`${getPrimaryButtonClasses(uiState)} w-full`}
          >
            {primaryButtonLabel}
          </button>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 break-all text-slate-900">{value}</div>
    </div>
  );
}

function getPrimaryButtonClasses(uiState: UiState) {
  const base =
    "rounded-2xl border px-4 py-3 text-sm font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50";

  switch (uiState) {
    case "print_confirmation":
      return `${base} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`;

    case "epc_captured":
      return `${base} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`;

    case "prepared":
      return `${base} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`;

    case "ready":
    default:
      return `${base} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`;
  }
}

function getStatusClasses(uiState: UiState) {
  switch (uiState) {
    case "saved":
      return "border-green-200 bg-green-50 text-green-700";
    case "error":
      return "border-red-200 bg-red-50 text-red-700";
    case "timeout":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "saving":
    case "printing":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "waiting_scan":
      return "border-indigo-200 bg-indigo-50 text-indigo-700";
    case "epc_captured":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "print_confirmation":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "prepared":
    case "ready":
    default:
      return "border-slate-200 bg-slate-50 text-slate-700";
  }
}