import { api } from '@aery/backend/_generated/api';
import { Avatar, AvatarFallback, AvatarImage } from '@aery/ui/components/avatar';
import { buttonVariants } from '@aery/ui/components/button';
import Select from '@aery/ui/components/select';
import { cn } from '@aery/ui/lib/utils';
import { useMutation, useQuery } from 'convex/react';
import { ChevronDown } from 'lucide-react';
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

  const activeProfile = profiles?.find(p => p._id === activeBusinessProfileId);

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 0) return 'BP';
    const first = parts[0]?.[0] ?? '';
    const last = parts[1]?.[0] ?? '';
    return (first + last).toUpperCase() || 'BP';
  };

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
          'h-9 w-fit gap-2 rounded-full border border-input bg-muted/50 px-2 pr-2 text-sm shadow-none hover:cursor-pointer hover:bg-muted data-[state=open]:bg-muted'
        )}
      >
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6 rounded-md">
            <AvatarImage
              src={activeProfile?.logoUrl ?? ''}
              alt={activeProfile?.name ?? 'Business'}
            />
            <AvatarFallback className="rounded-md">
              {getInitials(activeProfile?.name ?? 'Business')}
            </AvatarFallback>
          </Avatar>
          <Select.Value className="max-w-[180px] truncate text-base">
            {(value: string) => {
              const label = profiles?.find(profile => profile._id === value)?.name;
              return label || 'Select business';
            }}
          </Select.Value>
          <ChevronDown className="h-4 w-4 opacity-60" />
        </div>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup className="mt-1 min-w-[220px]">
            {options.map(option => {
              const profile = profiles?.find(p => p._id === option.value);
              return (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className={cn(
                    'flex items-center gap-2 rounded-none px-3 py-2 text-sm',
                    activeBusinessProfileId === option.value && 'bg-accent'
                  )}
                >
                  <Avatar className="h-6 w-6 rounded-md">
                    <AvatarImage src={profile?.logoUrl ?? ''} alt={option.label} />
                    <AvatarFallback className="rounded-md">
                      {getInitials(option.label)}
                    </AvatarFallback>
                  </Avatar>
                  <Select.ItemText className="truncate">{option.label}</Select.ItemText>
                </Select.Item>
              );
            })}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
