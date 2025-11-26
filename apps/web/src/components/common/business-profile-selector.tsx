import { api } from '@aery/backend/_generated/api';
import { Avatar, AvatarFallback, AvatarImage } from '@aery/ui/components/avatar';
import Select from '@aery/ui/components/select';
import { cn } from '@aery/ui/lib/utils';
import { useMutation, useQuery } from 'convex/react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { useAppAuth } from '@/hooks/use-app-auth';

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'BP';
  const first = parts[0]?.[0] ?? '';
  const last = parts[1]?.[0] ?? '';
  return (first + last).toUpperCase() || 'BP';
}

export function BusinessProfileSelector() {
  const profiles = useQuery(api.businessProfiles.queries.getBusinessProfiles);
  const setActiveBusinessProfileMutation = useMutation(
    api.businessProfiles.mutations.setActiveBusinessProfile
  );
  const { activeBusinessProfileId } = useAppAuth();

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
      <Select.Trigger className="group flex h-9 w-fit cursor-pointer items-center gap-2.5 rounded-lg border border-transparent bg-transparent px-2.5 text-sm transition-all duration-150 hover:bg-muted/50 data-[state=open]:bg-muted/60">
        <Avatar className="size-6 rounded-md ring-1 ring-border/50">
          <AvatarImage src={activeProfile?.logoUrl ?? ''} alt={activeProfile?.name ?? 'Business'} />
          <AvatarFallback className="rounded-md bg-muted/80 text-[10px] font-medium text-muted-foreground">
            {getInitials(activeProfile?.name ?? 'Business')}
          </AvatarFallback>
        </Avatar>
        <Select.Value className="hidden max-w-[140px] truncate text-sm font-medium text-foreground sm:block">
          {(value: string) => {
            const label = profiles?.find(profile => profile._id === value)?.name;
            return label || 'Select business';
          }}
        </Select.Value>
        <ChevronsUpDown className="size-3.5 text-muted-foreground/60 transition-colors group-hover:text-muted-foreground" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup className="mt-2 min-w-[240px] rounded-xl border border-border/60 bg-popover p-1.5 shadow-lg">
            {options.map(option => {
              const profile = profiles?.find(p => p._id === option.value);
              const isSelected = activeBusinessProfileId === option.value;
              return (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                    isSelected
                      ? 'bg-accent/60 text-foreground'
                      : 'text-foreground/80 hover:bg-muted/60 hover:text-foreground'
                  )}
                >
                  <Avatar className="size-7 rounded-md ring-1 ring-border/40">
                    <AvatarImage src={profile?.logoUrl ?? ''} alt={option.label} />
                    <AvatarFallback className="rounded-md bg-muted/80 text-[10px] font-medium text-muted-foreground">
                      {getInitials(option.label)}
                    </AvatarFallback>
                  </Avatar>
                  <Select.ItemText className="flex-1 truncate font-medium">
                    {option.label}
                  </Select.ItemText>
                  {isSelected && <Check className="size-4 text-primary" />}
                </Select.Item>
              );
            })}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
