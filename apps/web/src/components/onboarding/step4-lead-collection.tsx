import { useState, useMemo, useCallback, useEffect } from "react";
import { Button } from "@aery/ui/components/button";
import { Input } from "@aery/ui/components/input";
import StepTitle from "@/components/onboarding/common/step-title";
import SettingRow from "@/components/onboarding/common/setting-row";
import FieldOptionButton from "@/components/onboarding/common/field-option-button";
import { Select } from "@aery/ui/components/select";
import { Switch } from "@aery/ui/components/switch";
import {
  Check,
  Hash,
  Mail,
  MapPin,
  Phone,
  Plus,
  Type,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { useStepState } from "@/hooks/use-step-state";
import type { StepData } from "@/types/onboarding.types";
import type { CustomField } from "@aery/types";

// Using shared CustomField type from @aery/types

type Props = {
  data: StepData;
  updateData: (newData: Partial<StepData>) => void;
  onValidation: (isValid: boolean) => void;
};

const predefinedFields = [
  { id: "email", name: "Email", type: "email" },
  { id: "firstName", name: "First Name", type: "text" },
  { id: "lastName", name: "Last Name", type: "text" },
  { id: "phone", name: "Phone", type: "tel" },
  { id: "address", name: "Address", type: "text" },
];

const fieldTypes = [
  { value: "text", label: "Text" },
  { value: "email", label: "Email" },
  { value: "tel", label: "Phone" },
  { value: "number", label: "Number" },
] as const satisfies ReadonlyArray<{
  value: CustomField["type"];
  label: string;
}>;

export default function Step4LeadCollection({
  data,
  updateData,
  onValidation,
}: Props) {
  const [leadCollectionEnabled, setLeadCollectionEnabled] = useStepState(
    "leadCollectionEnabled",
    data.leadCollectionEnabled,
    updateData
  );
  const [leadCollectionOptional, setLeadCollectionOptional] = useStepState(
    "leadCollectionOptional",
    data.leadCollectionOptional,
    updateData
  );
  const [selectedFields, setSelectedFields] = useStepState(
    "leadFields",
    data.leadFields,
    updateData
  );
  const [customFields, setCustomFields] = useStepState(
    "customFields",
    data.customFields,
    updateData
  );

  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState<CustomField["type"]>("text");
  const [showCustomFieldForm, setShowCustomFieldForm] = useState(false);

  useEffect(() => {
    onValidation(true);
  }, [onValidation]);

  const toggleFieldEnabled = useCallback(
    (fieldId: string) => {
      setSelectedFields(prev => {
        const prevSafe = prev ?? [];
        return prevSafe.includes(fieldId)
          ? prevSafe.filter(id => id !== fieldId)
          : [...prevSafe, fieldId];
      });
    },
    [setSelectedFields]
  );

  const addCustomField = useCallback((): void => {
    if (newFieldName.trim()) {
      const newField: CustomField = {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : Date.now().toString(),
        name: newFieldName.trim(),
        type: newFieldType,
      };
      setCustomFields(prev => [...(prev ?? []), newField]);
      setNewFieldName("");
      setShowCustomFieldForm(false);
    }
  }, [newFieldName, newFieldType, setCustomFields]);

  const removeCustomField = useCallback(
    (fieldId: string) => {
      setCustomFields(prev =>
        (prev ?? []).filter(field => field.id !== fieldId)
      );
    },
    [setCustomFields]
  );

  const predefinedFieldsMemo = useMemo(() => predefinedFields, []);

  return (
    <>
      <StepTitle html="What <strong>information</strong> would you like to collect?" />
      <div className="space-y-6 mb-8">
        <SettingRow
          label="Enable lead collection"
          control={
            <Switch
              checked={leadCollectionEnabled}
              onCheckedChange={setLeadCollectionEnabled}
            />
          }
        />

        {leadCollectionEnabled && (
          <>
            <SettingRow
              label="Make submission optional"
              control={
                <Switch
                  checked={leadCollectionOptional}
                  onCheckedChange={setLeadCollectionOptional}
                />
              }
            />

            <div className="grid grid-cols-3 gap-2">
              {predefinedFieldsMemo.map(field => {
                const getFieldIcon = (id: string) => {
                  switch (id) {
                    case "email":
                      return <Mail className="w-3 h-3" />;
                    case "firstName":
                      return <User className="w-3 h-3" />;
                    case "lastName":
                      return <UserCheck className="w-3 h-3" />;
                    case "phone":
                      return <Phone className="w-3 h-3" />;
                    case "address":
                      return <MapPin className="w-3 h-3" />;
                    default:
                      return <Type className="w-3 h-3" />;
                  }
                };

                return (
                  <FieldOptionButton
                    key={field.id}
                    icon={getFieldIcon(field.id)}
                    label={field.name}
                    selected={(selectedFields ?? []).includes(field.id)}
                    onClick={() => toggleFieldEnabled(field.id)}
                    rightBadge={
                      (selectedFields ?? []).includes(field.id) ? (
                        <div className="absolute -top-1 -right-1 h-4 w-4 bg-green-500 rounded-full flex items-center justify-center animate-badge-pop">
                          <Check className="w-2 h-2 text-white" />
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}

              {(customFields ?? []).map(field => {
                const getCustomFieldIcon = (type: CustomField["type"]) => {
                  switch (type) {
                    case "email":
                      return <Mail className="w-3 h-3" />;
                    case "tel":
                      return <Phone className="w-3 h-3" />;
                    case "number":
                      return <Hash className="w-3 h-3" />;
                    default:
                      return <Type className="w-3 h-3" />;
                  }
                };

                return (
                  <FieldOptionButton
                    key={field.id}
                    icon={getCustomFieldIcon(field.type)}
                    label={field.name}
                    selected
                    rightBadge={
                      <div className="absolute -top-1 -right-1 h-4 w-4 bg-green-500 rounded-full flex items-center justify-center animate-badge-pop">
                        <Check className="w-2 h-2 text-white" />
                      </div>
                    }
                    leftBadge={
                      <Button
                        variant="ghost"
                        size="sm"
                        leftBadge={
                          <Button
                            type="button"
                            aria-label={`Remove ${field.name}`}
                            variant="ghost"
                            size="sm"
                            onClick={e => {
                              e.stopPropagation();
                              removeCustomField(field.id);
                            }}
                            className="absolute -top-1 -left-1 h-4 w-4 p-0 bg-red-500 hover:bg-red-600 text-white rounded-full"
                          >
                            <X className="w-2 h-2" />
                          </Button>
                        }
                      />
                    }
                  />
                );
              })}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCustomFieldForm(!showCustomFieldForm)}
                className="h-12 flex flex-col gap-1 text-xs border-dashed border-2 hover:border-solid animate-scale-in"
              >
                <Plus className="w-3 h-3" />
                Custom
              </Button>
            </div>

            {showCustomFieldForm && (
              <div className="p-3 bg-gray-50 rounded-lg space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Field name"
                    value={newFieldName}
                    onChange={e => setNewFieldName(e.target.value)}
                    className="flex-1 text-xs"
                  />
                  <Select.Root
                    value={newFieldType}
                    onValueChange={v =>
                      setNewFieldType(v as CustomField["type"])
                    }
                  >
                    <Select.Trigger className="w-24 text-xs">
                      <Select.Value />
                    </Select.Trigger>
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          {fieldTypes.map(type => (
                            <Select.Item
                              key={type.value}
                              value={type.value}
                              className="text-xs"
                            >
                              {type.label}
                            </Select.Item>
                          ))}
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={addCustomField}
                    disabled={!newFieldName.trim()}
                  >
                    Add
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowCustomFieldForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
