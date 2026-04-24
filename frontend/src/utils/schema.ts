import type { Language } from "@/lib/translations";
import { t } from "@/lib/translations";

export type LabelMode = "general" | "project";

export type OrganizationLogoId = "RoboAI" | "EU" | "SAMK" | "custom";

export type FieldType =
  | "text"
  | "textarea"
  | "date"
  | "select"
  | "readonly";

export interface LabelFormValues {
  mode: LabelMode;

  name: string;
  responsiblePerson: string;
  storageLocation: string;
  storageLocationOther: string;
  printedDate: string;
  checkByDate: string;
  organizationLogo: OrganizationLogoId;

  printedBy: string;
  secondResponsiblePerson: string;
  description: string;
  epc: string;
  barcodeNumber: string;
  lastUpdated: string;
}

export interface FieldSchema {
  key: keyof LabelFormValues;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string;
  helperText?: string;
  options?: string[];
  readOnly?: boolean;
  showWhen?: (values: LabelFormValues) => boolean;
}

export interface LabelSchema {
  mode: LabelMode;
  modeLabel: string;
  description: string;
  fields: FieldSchema[];
  printedFieldOrder: Array<
    | "name"
    | "responsiblePerson"
    | "storageLocation"
    | "printedDate"
    | "checkByDate"
  >;
  dbOnlyFields: Array<
    | "printedBy"
    | "secondResponsiblePerson"
    | "description"
    | "epc"
    | "barcodeNumber"
    | "lastUpdated"
    | "storageLocationOther"
  >;
}

export const DEFAULT_LOGO: OrganizationLogoId = "RoboAI";

export const createInitialValues = (): LabelFormValues => ({
  mode: "general",
  name: "",
  responsiblePerson: "",
  storageLocation: "",
  storageLocationOther: "",
  printedDate: getTodayISODate(),
  checkByDate: "",
  organizationLogo: DEFAULT_LOGO,
  printedBy: "",
  secondResponsiblePerson: "",
  description: "",
  epc: "",
  barcodeNumber: "",
  lastUpdated: "",
});

export function getStorageLocationOptions(lang: Language): string[] {
  const tx = t(lang);
  return [
    tx.storageLabShelfA,
    tx.storageLabShelfB,
    tx.storageLabShelfC,
    tx.storageProjectRackA,
    tx.storageProjectRackB,
    tx.storageStorageRoom,
    tx.storageOffice,
    tx.storageOther,
  ];
}

export function getOrganizationLogoOptions(lang: Language): Array<{
  value: OrganizationLogoId;
  label: string;
}> {
  const tx = t(lang);
  return [
    { value: "RoboAI", label: tx.logoRoboAI },
    { value: "EU", label: tx.logoEU },
    { value: "SAMK", label: tx.logoSAMK },
    { value: "custom", label: tx.logoCustom },
  ];
}

export function getSchema(mode: LabelMode, lang: Language): LabelSchema {
  const tx = t(lang);
  const storageOptions = getStorageLocationOptions(lang);
  const logoOptions = getOrganizationLogoOptions(lang).map((x) => x.label);

  const commonPrintedFields: FieldSchema[] = [
    {
      key: "name",
      label: tx.fieldName,
      type: "text",
      required: true,
      placeholder: tx.fieldNamePlaceholderGeneral,
      helperText: tx.fieldNameHelperGeneral,
    },
    {
      key: "responsiblePerson",
      label: tx.fieldResponsiblePerson,
      type: "text",
      required: true,
      placeholder: tx.fieldResponsiblePersonPlaceholder,
      helperText: tx.fieldResponsiblePersonHelper,
    },
    {
      key: "storageLocation",
      label: tx.fieldStorageLocation,
      type: "select",
      required: true,
      options: storageOptions,
      helperText: tx.fieldStorageLocationHelper,
    },
    {
      key: "storageLocationOther",
      label: tx.fieldOtherStorageLocation,
      type: "text",
      required: true,
      placeholder: tx.fieldOtherStorageLocationPlaceholder,
      helperText: tx.fieldOtherStorageLocationHelper,
      showWhen: (values) => values.storageLocation === tx.storageOther,
    },
    {
      key: "printedDate",
      label: tx.fieldPrintedDate,
      type: "readonly",
      required: true,
      helperText: tx.fieldPrintedDateHelper,
      readOnly: true,
    },
    {
      key: "checkByDate",
      label: tx.fieldCheckByDate,
      type: "date",
      required: true,
      helperText: tx.fieldCheckByDateHelper,
    },
    {
      key: "organizationLogo",
      label: tx.fieldOrganizationLogo,
      type: "select",
      required: true,
      options: logoOptions,
      helperText: tx.fieldOrganizationLogoHelper,
    },
  ];

  const commonDbOnlyFields: FieldSchema[] = [
    {
      key: "printedBy",
      label: tx.fieldPrintedBy,
      type: "text",
      required: true,
      placeholder: tx.fieldPrintedByPlaceholder,
      helperText: tx.fieldPrintedByHelper,
    },
    {
      key: "secondResponsiblePerson",
      label: tx.fieldSecondResponsiblePerson,
      type: "text",
      required: false,
      placeholder: tx.fieldSecondResponsiblePersonPlaceholder,
      helperText: tx.fieldSecondResponsiblePersonHelper,
    },
    {
      key: "description",
      label: tx.fieldDescription,
      type: "textarea",
      required: false,
      placeholder: tx.fieldDescriptionPlaceholder,
      helperText: tx.fieldDescriptionHelper,
    },
    {
      key: "epc",
      label: tx.fieldEpc,
      type: "readonly",
      required: false,
      placeholder: tx.fieldEpcPlaceholder,
      helperText: tx.fieldEpcHelper,
      readOnly: true,
    },
    {
      key: "barcodeNumber",
      label: tx.fieldBarcodeNumber,
      type: "readonly",
      required: false,
      placeholder: tx.fieldBarcodeNumberPlaceholder,
      helperText: tx.fieldBarcodeNumberHelper,
      readOnly: true,
    },
    {
      key: "lastUpdated",
      label: tx.fieldLastUpdated,
      type: "readonly",
      required: false,
      helperText: tx.fieldLastUpdatedHelper,
      readOnly: true,
    },
  ];

  if (mode === "general") {
    return {
      mode: "general",
      modeLabel: tx.generalOrganizing,
      description: tx.generalOrganizingDesc,
      fields: [
        {
          ...commonPrintedFields[0],
          label: tx.fieldName,
          placeholder: tx.fieldNamePlaceholderGeneral,
          helperText: tx.fieldNameHelperGeneral,
        },
        commonPrintedFields[1],
        commonPrintedFields[2],
        commonPrintedFields[3],
        commonPrintedFields[4],
        commonPrintedFields[5],
        commonPrintedFields[6],
        commonDbOnlyFields[0],
        commonDbOnlyFields[1],
        commonDbOnlyFields[2],
        commonDbOnlyFields[3],
        commonDbOnlyFields[4],
        commonDbOnlyFields[5],
      ],
      printedFieldOrder: [
        "name",
        "responsiblePerson",
        "storageLocation",
        "printedDate",
        "checkByDate",
      ],
      dbOnlyFields: [
        "printedBy",
        "secondResponsiblePerson",
        "description",
        "epc",
        "barcodeNumber",
        "lastUpdated",
        "storageLocationOther",
      ],
    };
  }

  return {
    mode: "project",
    modeLabel: tx.project,
    description: tx.projectDesc,
    fields: [
      {
        ...commonPrintedFields[0],
        label: tx.fieldProjectName,
        placeholder: tx.fieldProjectNamePlaceholder,
        helperText: tx.fieldProjectNameHelper,
      },
      {
        ...commonPrintedFields[1],
        label: tx.fieldProjectResponsiblePerson,
        placeholder: tx.fieldProjectResponsiblePersonPlaceholder,
        helperText: tx.fieldProjectResponsiblePersonHelper,
      },
      commonPrintedFields[2],
      commonPrintedFields[3],
      commonPrintedFields[4],
      commonPrintedFields[5],
      commonPrintedFields[6],
      commonDbOnlyFields[0],
      {
        ...commonDbOnlyFields[1],
        label: tx.fieldProjectSecondResponsiblePerson,
        placeholder: tx.fieldProjectSecondResponsiblePersonPlaceholder,
      },
      commonDbOnlyFields[2],
      commonDbOnlyFields[3],
      commonDbOnlyFields[4],
      commonDbOnlyFields[5],
    ],
    printedFieldOrder: [
      "name",
      "responsiblePerson",
      "storageLocation",
      "printedDate",
      "checkByDate",
    ],
    dbOnlyFields: [
      "printedBy",
      "secondResponsiblePerson",
      "description",
      "epc",
      "barcodeNumber",
      "lastUpdated",
      "storageLocationOther",
    ],
  };
}

export function getVisibleFields(values: LabelFormValues, lang: Language): FieldSchema[] {
  return getSchema(values.mode, lang).fields.filter((field) =>
    field.showWhen ? field.showWhen(values) : true
  );
}

export function resolveStorageLocation(values: LabelFormValues, lang?: Language): string {
  if (lang) {
    const tx = t(lang);
    if (values.storageLocation === tx.storageOther) {
      return values.storageLocationOther.trim();
    }
  } else {
    if (values.storageLocation === "Other") {
      return values.storageLocationOther.trim();
    }
  }

  return values.storageLocation.trim();
}

export function getSelectedLogoLabel(logo: OrganizationLogoId, lang: Language): string {
  return (
    getOrganizationLogoOptions(lang).find((option) => option.value === logo)?.label ??
    "RoboAI"
  );
}

export function validateForm(values: LabelFormValues, lang: Language): Record<string, string> {
  const tx = t(lang);
  const errors: Record<string, string> = {};
  const fields = getVisibleFields(values, lang);

  for (const field of fields) {
    const rawValue = values[field.key];
    const value = typeof rawValue === "string" ? rawValue.trim() : "";

    if (field.required && !value) {
      errors[field.key] = `${field.label} ${tx.errorRequiredSuffix}`;
    }
  }

  if (values.storageLocation === tx.storageOther && !values.storageLocationOther.trim()) {
    errors.storageLocationOther = tx.errorStorageOtherRequired;
  }

  return errors;
}

export function buildPrintedTagData(values: LabelFormValues) {
  return {
    logo: values.organizationLogo,
    name: values.name,
    responsiblePerson: values.responsiblePerson,
    storageLocation: values.storageLocation === "Other"
      ? values.storageLocationOther.trim()
      : values.storageLocation.trim(),
    printedDate: values.printedDate,
    checkByDate: values.checkByDate,
    barcodeNumber: values.barcodeNumber,
  };
}

function getTodayISODate(): string {
  return new Date().toISOString().split("T")[0];
}