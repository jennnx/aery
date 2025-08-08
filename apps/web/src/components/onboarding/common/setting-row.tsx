import type { ReactElement } from "react";

type SettingRowProps = {
  label: string;
  control: ReactElement;
};

export default function SettingRow({ label, control }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <span className="text-sm text-gray-900">{label}</span>
      {control}
    </div>
  );
}
