import { FolderKanban, Package } from "lucide-react";
import { RadioGroup } from "@/components/ui/radio-group";
import type { LabelMode } from "@/utils/schema";
import type { Language } from "@/lib/translations";

type Props = {
  value: LabelMode;
  onChange: (value: LabelMode) => void;
  tx: {
    printingPurpose: string;
    generalOrganizing: string;
    generalOrganizingDesc: string;
    project: string;
    projectDesc: string;
  };
};

export default function PrintPurposeSelector({ value, onChange, tx }: Props) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-700">{tx.printingPurpose}</h3>

      <RadioGroup
        value={value}
        onValueChange={(v) => onChange(v as LabelMode)}
        className="grid gap-3 md:grid-cols-2"
      >
        <OptionCard
          value="general"
          selected={value === "general"}
          title={tx.generalOrganizing}
          description={tx.generalOrganizingDesc}
          icon={<Package className="h-7 w-6 text-blue-700" />}
          onSelect={onChange}
        />

        <OptionCard
          value="project"
          selected={value === "project"}
          title={tx.project}
          description={tx.projectDesc}
          icon={<FolderKanban className="h-7 w-6 text-blue-700" />}
          onSelect={onChange}
        />
      </RadioGroup>
    </div>
  );
}

type OptionCardProps = {
  value: LabelMode;
  selected: boolean;
  title: string;
  description: string;
  icon: React.ReactNode;
  onSelect: (value: LabelMode) => void;
};

function OptionCard({
  value,
  selected,
  title,
  description,
  icon,
  onSelect,
}: OptionCardProps) {
  return (
    <div
      onClick={() => onSelect(value)}
      className={`cursor-pointer rounded-2xl border p-4 transition ${
        selected
          ? "border-blue-500 bg-blue-50 shadow-md"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-center gap-4">
        <div className="shrink-0">{icon}</div>

        <div className="flex flex-col justify-center">
          <div className="font-semibold text-slate-900">{title}</div>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
      </div>
    </div>
  );
}