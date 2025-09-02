import { useMemo, useState } from 'react';
import { Input } from '@aery/ui/components/input';
import { Select } from '@aery/ui/components/select';
import { Button } from '@aery/ui/components/button';
import FieldOptionButton from '@/components/onboarding/common/field-option-button';
import {
  Mail,
  User,
  UserCheck,
  Phone,
  MapPin,
  Type,
  Hash,
  Plus,
  X,
} from 'lucide-react';
import type { CustomField } from '@aery/types';
import type { LeadGateFields } from '@/lib/quiz-leadgate-utils';

type Props = {
  selected: LeadGateFields;
  onToggle: (field: LeadGateFields[number]) => void;
  customFields: Array<CustomField>;
  onAddCustomField: (field: CustomField) => void;
  onRemoveCustomField: (id: string) => void;
};

export default function LeadFieldGrid({
  selected,
  onToggle,
  customFields,
  onAddCustomField,
  onRemoveCustomField,
}: Props) {
  const predefined = useMemo(
    () =>
      [
        { id: 'email', name: 'Email', icon: <Mail className="h-3 w-3" /> },
        {
          id: 'firstName',
          name: 'First Name',
          icon: <User className="h-3 w-3" />,
        },
        {
          id: 'lastName',
          name: 'Last Name',
          icon: <UserCheck className="h-3 w-3" />,
        },
        {
          id: 'fullName',
          name: 'Full Name',
          icon: <User className="h-3 w-3" />,
        },
        { id: 'phone', name: 'Phone', icon: <Phone className="h-3 w-3" /> },
        {
          id: 'address',
          name: 'Address',
          icon: <MapPin className="h-3 w-3" />,
        },
      ] as const,
    []
  );

  const [showCustomFieldForm, setShowCustomFieldForm] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<
    'text' | 'email' | 'tel' | 'number'
  >('text');

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {predefined.map(f => (
          <FieldOptionButton
            key={f.id}
            icon={f.icon}
            label={f.name}
            selected={selected.includes(f.id as never)}
            onClick={() => onToggle(f.id as never)}
          />
        ))}

        {customFields.map(cf => {
          const icon =
            cf.type === 'email' ? (
              <Mail className="h-3 w-3" />
            ) : cf.type === 'tel' ? (
              <Phone className="h-3 w-3" />
            ) : cf.type === 'number' ? (
              <Hash className="h-3 w-3" />
            ) : (
              <Type className="h-3 w-3" />
            );
          return (
            <FieldOptionButton
              key={cf.id}
              icon={icon}
              label={cf.name}
              selected
              leftBadge={
                <Button
                  type="button"
                  aria-label={`Remove ${cf.name}`}
                  variant="ghost"
                  size="sm"
                  onClick={e => {
                    e.stopPropagation();
                    onRemoveCustomField(cf.id);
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
          onClick={() => setShowCustomFieldForm(v => !v)}
          className="animate-scale-in flex h-12 flex-col gap-1 border-2 border-dashed text-xs hover:border-solid"
        >
          <Plus className="h-3 w-3" />
          Custom
        </Button>
      </div>

      {showCustomFieldForm && (
        <div className="mt-2 space-y-2 rounded-lg bg-gray-50 p-3">
          <div className="flex gap-2">
            <Input
              placeholder="Field name"
              value={newFieldName}
              onChange={e => setNewFieldName(e.target.value)}
              className="flex-1 text-xs"
            />
            <Select.Root
              value={newFieldType}
              onValueChange={v => setNewFieldType(v as typeof newFieldType)}
            >
              <Select.Trigger className="w-24 text-xs">
                <Select.Value />
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner>
                  <Select.Popup>
                    {[
                      { value: 'text', label: 'Text' },
                      { value: 'email', label: 'Email' },
                      { value: 'tel', label: 'Phone' },
                      { value: 'number', label: 'Number' },
                    ].map(t => (
                      <Select.Item
                        key={t.value}
                        value={t.value}
                        className="text-xs"
                      >
                        {t.label}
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
              onClick={() => {
                const name = newFieldName.trim();
                if (!name) return;
                const id =
                  typeof crypto !== 'undefined' && 'randomUUID' in crypto
                    ? crypto.randomUUID()
                    : `cf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
                onAddCustomField({ id, name, type: newFieldType });
                setNewFieldName('');
                setShowCustomFieldForm(false);
              }}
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
  );
}
