import { api } from '@aery/backend/_generated/api';
import { buttonVariants } from '@aery/ui/components/button';
import Select from '@aery/ui/components/select';
import { cn } from '@aery/ui/lib/utils';
import { useMutation, useQuery } from 'convex/react';
import { useAuthState } from '@/hooks/use-auth-state';

export function BusinessProfileSelector() {
  const profiles = useQuery(api.businessProfiles.queries.getBusinessProfiles);
  const setActiveBusinessProfileMutation = useMutation(
    api.businessProfiles.mutations.setActiveBusinessProfile
  );
  const { activeBusinessProfileId } = useAuthState();

  // Show nothing while loading
  if (profiles === undefined || activeBusinessProfileId === null) {
    return null;
  }

  // Map profiles to { label, value } for Select
  const options =
    profiles?.map(profile => ({
      label: profile.name,
      value: profile._id,
    })) ?? [];

  return (
    <Select.Root
      items={options}
      value={activeBusinessProfileId}
      onValueChange={value => {
        if (value === activeBusinessProfileId) return;
        setActiveBusinessProfileMutation({
          businessProfileId: value,
        });
      }}
    >
      <Select.Trigger
        className={cn(
          buttonVariants({ variant: 'ghost' }),
          'w-fit border-none px-4 text-sm shadow-none hover:cursor-pointer'
        )}
      >
        <Select.Value className="text-base">
          {(value: string) => {
            const label = profiles?.find(profile => profile._id === value)?.name;
            return label || 'value';
          }}
        </Select.Value>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup className="mt-1 w-fit">
            {options.map(option => (
              <Select.Item
                key={option.value}
                value={option.value}
                className={cn(
                  'rounded-none px-4 text-sm',
                  activeBusinessProfileId === option.value && 'bg-accent'
                )}
              >
                <Select.ItemText>{option.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
