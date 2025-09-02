import { useState, useMemo, useCallback, useEffect } from 'react';
import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import StepTitle from '@/components/onboarding/common/step-title';
import SettingRow from '@/components/onboarding/common/setting-row';
import FieldOptionButton from '@/components/onboarding/common/field-option-button';
import { Select } from '@aery/ui/components/select';
import { Switch } from '@aery/ui/components/switch';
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
} from 'lucide-react';
import { useStepState } from '@/hooks/use-step-state';
import type { StepData } from '@/types/onboarding.types';
import type { CustomField } from '@aery/types';

// Using shared CustomField type from @aery/types

type Props = {
  data: StepData;
  updateData: (newData: Partial<StepData>) => void;
  onValidation: (isValid: boolean) => void;
};

const predefinedFields = [
  { id: 'email', name: 'Email', type: 'email' },
  { id: 'firstName', name: 'First Name', type: 'text' },
  { id: 'lastName', name: 'Last Name', type: 'text' },
  { id: 'phone', name: 'Phone', type: 'tel' },
  { id: 'address', name: 'Address', type: 'text' },
];

const fieldTypes = [
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'tel', label: 'Phone' },
  { value: 'number', label: 'Number' },
] as const satisfies ReadonlyArray<{
  value: CustomField['type'];
  label: string;
}>;

export default function Step4LeadCollection({
  data,
  updateData,
  onValidation,
}: Props) {
  const [leadCollectionEnabled, setLeadCollectionEnabled] = useStepState(
    'leadCollectionEnabled',
    data.leadCollectionEnabled,
    updateData
  );
  const [leadCollectionOptional, setLeadCollectionOptional] = useStepState(
    'leadCollectionOptional',
    data.leadCollectionOptional,
    updateData
  );
  const [selectedFields, setSelectedFields] = useStepState(
    'leadFields',
    data.leadFields,
    updateData
  );
  const [customFields, setCustomFields] = useStepState(
    'customFields',
    data.customFields,
    updateData
  );

  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomField['type']>('text');
  const [showCustomFieldForm, setShowCustomFieldForm] = useState(false);

  useEffect(() => {
    onValidation(true);
  }, [onValidation]);

  const toggleFieldEnabled = useCallback(
    (fieldId: string) => {
      setSelectedFields(prev => {
        const s = new Set(prev ?? []);
        if (s.has(fieldId)) {
          s.delete(fieldId);
        } else {
          s.add(fieldId);
        }
        return Array.from(s);
      });
    },
    [setSelectedFields]
  );

  const addCustomField = useCallback((): void => {
    if (newFieldName.trim()) {
      const newField: CustomField = {
        id:
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `cf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: newFieldName.trim(),
        type: newFieldType,
      };
      setCustomFields(prev => [...(prev ?? []), newField]);
      setNewFieldName('');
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
      <div className="mb-8 space-y-6">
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
                    case 'email':
                      return <Mail className="h-3 w-3" />;
                    case 'firstName':
                      return <User className="h-3 w-3" />;
                    case 'lastName':
                      return <UserCheck className="h-3 w-3" />;
                    case 'phone':
                      return <Phone className="h-3 w-3" />;
                    case 'address':
                      return <MapPin className="h-3 w-3" />;
                    default:
                      return <Type className="h-3 w-3" />;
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
                        <div className="animate-badge-pop absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-green-500">
                          <Check className="h-2 w-2 text-white" />
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}

              {(customFields ?? []).map(field => {
                const getCustomFieldIcon = (type: CustomField['type']) => {
                  switch (type) {
                    case 'email':
                      return <Mail className="h-3 w-3" />;
                    case 'tel':
                      return <Phone className="h-3 w-3" />;
                    case 'number':
                      return <Hash className="h-3 w-3" />;
                    default:
                      return <Type className="h-3 w-3" />;
                  }
                };

                return (
                  <FieldOptionButton
                    key={field.id}
                    icon={getCustomFieldIcon(field.type)}
                    label={field.name}
                    selected
                    rightBadge={
                      <div className="animate-badge-pop absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-green-500">
                        <Check className="h-2 w-2 text-white" />
                      </div>
                    }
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
                        className="absolute -top-1 -left-1 h-4 w-4 rounded-full bg-red-500 p-0 text-white hover:bg-red-600"
                      >
                        <X className="h-2 w-2" />
                      </Button>
                    }
                  />
                );
              })}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCustomFieldForm(!showCustomFieldForm)}
                className="animate-scale-in flex h-12 flex-col gap-1 border-2 border-dashed text-xs hover:border-solid"
              >
                <Plus className="h-3 w-3" />
                Custom
              </Button>
            </div>

            {showCustomFieldForm && (
              <div className="space-y-2 rounded-lg bg-gray-50 p-3">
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
                      setNewFieldType(v as CustomField['type'])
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
