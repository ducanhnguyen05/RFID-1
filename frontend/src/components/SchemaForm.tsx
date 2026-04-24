import { useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getVisibleFields, type LabelFormValues } from "../utils/schema";
import type { Language } from "@/lib/translations";
import { ChevronDown } from "lucide-react";

type Props = {
  values: LabelFormValues;
  errors?: Record<string, string>;
  onChange: (key: keyof LabelFormValues, value: string) => void;
  tx: {
    printedTagDetails: string;
    printedTagDetailsHelp: string;
    databaseDetails: string;
    databaseDetailsHelp: string;
    notPrintedOnTag: string;
    selectPrefix: string;
    downloadLabel: string;
    reset: string;
  };
  lang: Language;
  onDownloadLabel: () => void;
  onReset: () => void;
  downloadDisabled?: boolean;
  storageOptions: string[];
};

const DB_ONLY_KEYS: Array<keyof LabelFormValues> = [
  "printedBy",
  "secondResponsiblePerson",
  "description",
  "epc",
  "barcodeNumber",
  "lastUpdated",
];

export default function SchemaForm({
  values,
  errors = {},
  onChange,
  tx,
  lang,
  onDownloadLabel,
  onReset,
  downloadDisabled = false,
  storageOptions,
}: Props) {
  const fields = getVisibleFields(values, lang);

  const { mainFields, dbFields } = useMemo(() => {
    return {
      mainFields: fields.filter(
        (field) =>
          !DB_ONLY_KEYS.includes(field.key) &&
          field.key !== "storageLocationOther"
      ),
      dbFields: fields.filter((field) => DB_ONLY_KEYS.includes(field.key)),
    };
  }, [fields]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <SectionTitle
          title={tx.printedTagDetails}
          subtitle={tx.printedTagDetailsHelp}
        />

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onDownloadLabel}
            disabled={downloadDisabled}
            className="rounded-lg border border-sky-300 bg-sky-100 px-4 py-2 text-sm font-medium text-sky-900 shadow-sm transition hover:bg-sky-200 disabled:opacity-50"
          >
            {tx.downloadLabel}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-200"
          >
            {tx.reset}
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {mainFields.map((field) => (
          <FieldRenderer
            key={String(field.key)}
            field={field}
            values={values}
            errors={errors}
            onChange={onChange}
            tx={tx}
            storageOptions={storageOptions}
          />
        ))}
      </div>

      <details
        open
        className="group rounded-2xl border border-slate-200 bg-slate-50/80 open:bg-white"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800">
          <div>
            {tx.databaseDetails}
            <span className="ml-2 font-normal text-slate-500">
              {tx.notPrintedOnTag}
            </span>
          </div>

          <ChevronDown className="h-4 w-4 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
        </summary>

        <div className="border-t border-slate-200 px-4 py-4">
          <div className="mb-4">
            <SectionTitle
              title={tx.databaseDetails}
              subtitle={tx.databaseDetailsHelp}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {dbFields.map((field) => (
              <FieldRenderer
                key={String(field.key)}
                field={field}
                values={values}
                errors={errors}
                onChange={onChange}
                tx={tx}
                storageOptions={storageOptions}
              />
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}

function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
    </div>
  );
}

function exceedsTextWidth(text: string, font: string, maxWidthPx: number) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  ctx.font = font;
  return ctx.measureText(text).width > maxWidthPx;

  
}

function mmToPx(mm: number) {
  return mm * 3.7795275591;
}

function measureTextWidth(text: string, font: string) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return 0;

  ctx.font = font;
  return ctx.measureText(text).width;
}

function getNameFitMode(text: string) {
  const value = text.trim();
  if (!value) return "one-line";

  const oneLineFont = `700 ${mmToPx(4.8)}px Arial`;
  const twoLineFont = `700 ${mmToPx(3.4)}px Arial`;

  const maxLineWidthPx = mmToPx(43);

  const oneLineWidth = measureTextWidth(value, oneLineFont);
  if (oneLineWidth <= maxLineWidthPx) {
    return "one-line";
  }

  const twoLineWidth = measureTextWidth(value, twoLineFont);
  if (twoLineWidth <= maxLineWidthPx * 2) {
    return "two-line";
  }

  return "too-long";
}

function FieldRenderer({
  field,
  values,
  errors,
  onChange,
  tx,
  storageOptions,
}: {
  field: ReturnType<typeof getVisibleFields>[number];
  values: LabelFormValues;
  errors: Record<string, string>;
  storageOptions: string[];
  onChange: (key: keyof LabelFormValues, value: string) => void;
  tx: {
    printedTagDetails: string;
    printedTagDetailsHelp: string;
    databaseDetails: string;
    databaseDetailsHelp: string;
    notPrintedOnTag: string;
    selectPrefix: string;
  };
}) {
  const value = String(values[field.key] ?? "");
  const error = errors[field.key as string];
  const isWide = field.type === "textarea";

  const options =
    field.key === "storageLocation" && storageOptions.length > 0
      ? storageOptions
      : field.options ?? [];
  const isStorageField = field.key === "storageLocation";
  const isOtherSelected = value === "Other" || value === "Muu";

  return (
    <div className={isWide ? "md:col-span-2" : ""}>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <Label className="mb-2 block text-sm font-semibold text-slate-800">
          {field.label}
          {field.required && <span className="ml-1 text-red-500">*</span>}
        </Label>

        {field.type === "textarea" ? (
          <Textarea
            value={value}
            onChange={(e) => onChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className="min-h-[110px] rounded-xl border-slate-300 bg-white text-sm"
          />
        ) : field.type === "select" ? (
          isStorageField && isOtherSelected ? (
            <div className="space-y-2">
              <Input
                type="text"
                value={values.storageLocationOther}
                onChange={(e) => {
                  const next = e.target.value;
                  if (exceedsTextWidth(next, "400 16px Arial", 255)) return;
                  onChange("storageLocationOther", next);
                }}
                placeholder="Enter storage location manually"
                className="h-11 rounded-xl border-slate-300 bg-white text-sm"
              />

              <button
                type="button"
                onClick={() => {
                  onChange("storageLocation", "");
                  onChange("storageLocationOther", "");
                }}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Back to list
              </button>
            </div>
          ) : (
            <Select
              value={value || undefined}
              onValueChange={(v) => onChange(field.key, v ?? "")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl border-slate-300 bg-white text-sm">
                <SelectValue
                  placeholder={`${tx.selectPrefix} ${field.label.toLowerCase()}`}
                />
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        ) : (
          <Input
            type={field.type === "date" ? "date" : "text"}
            value={value}
            onChange={(e) => {
              const next = e.target.value;

              if (field.key === "name") {
                const fitMode = getNameFitMode(next);
                if (fitMode === "too-long") return;
                onChange(field.key, next);
                return;
              }

              if (field.key === "responsiblePerson") {
                if (exceedsTextWidth(next, "400 16px Arial", 255)) return;
              }

              if (field.key === "storageLocationOther") {
                if (exceedsTextWidth(next, "400 16px Arial", 255)) return;
              }

              onChange(field.key, next);
            }}
            placeholder={field.placeholder}
            readOnly={field.readOnly}
            className="h-11 rounded-xl border-slate-300 bg-white text-sm"
          />
        )}

        {field.helperText && (
          <p className="mt-2 text-xs leading-5 text-slate-500">
            {field.helperText}
          </p>
        )}

        {error && (
          <p className="mt-2 text-xs font-medium text-red-600">{error}</p>
        )}
      </div>
    </div>
  );
}