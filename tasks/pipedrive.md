# CRM Sync — Pipedrive Integration

**Status**: Planned
**Created**: 2025-10-29
**Purpose**: Implement Pipedrive CRM integration following the established HubSpot architecture. This document maps HubSpot patterns to Pipedrive equivalents and identifies key differences requiring special handling.

---

## 📋 BIG PICTURE TASK

Implement Pipedrive as the second CRM provider in Aery's multi-CRM sync architecture. Reuse 80% of HubSpot infrastructure (OAuth orchestration, encryption, CRM routing, UI patterns) while adapting to Pipedrive's API specifics:

- **Persons** (equivalent to HubSpot Contacts)
- **Organizations** (equivalent to HubSpot Companies)
- **Notes** (similar to HubSpot Notes)
- **Custom Fields** (similar to HubSpot Custom Properties, but with key-based access)

**Success Criteria**: Leads sync to Pipedrive in real-time with same quality guarantees as HubSpot (idempotency, merge policy, company creation rules, error tracking).

---

## 🗂️ FILES TO CREATE (Pipedrive Versions of HubSpot Files)

### 1. **packages/backend/convex/oauth/pipedrive.ts**
**Equivalent to**: `oauth/hubspot.ts`

**Exports**:
- `createPipedriveAuthorizationURL()` - Generate OAuth URL with Pipedrive scopes
- `exchangePipedriveCodeForToken()` - Exchange auth code for access/refresh tokens
- `refreshPipedriveToken()` - Refresh expired tokens (IMPORTANT: handles rotating refresh tokens)
- `ensurePipedriveCustomFields()` - Create custom person fields + custom org `domain` field
- `handlePipedriveCallback()` - HTTP action for OAuth redirect

**Key Differences from HubSpot**:
- Scopes: `person:full`, `organization:full`, `note:full`, `personFields:full`, `organizationFields:full`
- Token expiry: 1 hour (3599s) vs HubSpot's 6 hours
- **Refresh token rotation**: MUST update both access AND refresh token after every refresh
- Authorization header: `Basic base64(client_id:client_secret)` for token exchange
- Custom fields created: 9 person fields + 1 org field (`domain`)
- Field creation returns `key` (hash) that must be cached for later use

---

### 2. **packages/backend/convex/crm/pipedrive/api.ts**
**Equivalent to**: `crm/hubspot/api.ts`

**Main Export**:
- `syncLeadToPipedrive(ctx, context: LeadSyncContext)` - Main sync orchestrator

**Key Functions** (adapted from HubSpot equivalents):
- `upsertPerson()` - Search by email, create/update with idempotency check
- `upsertOrganization()` - Search by domain (via custom field), create if needed
- `createNote()` - Create note, associate to person + org
- `associatePersonToOrganization()` - Set `org_id` on person record
- `buildPersonProperties()` - Map Aery data to Pipedrive person format
- `buildCustomFieldsObject()` - Map `aery_*` fields using cached field keys

**Helper Functions**:
- `searchPersonByEmail()` - `GET /v1/persons/search?term={email}&fields=email&exact_match=true`
- `createPerson()` - `POST /v1/persons`
- `updatePerson()` - `PUT /v1/persons/{id}` (use PUT for full replacement, PATCH for partial)
- `searchOrganizationByDomain()` - `GET /v1/organizations/search` with custom domain field
- `createOrganization()` - `POST /v1/organizations`
- `createNote()` - `POST /v1/notes`

**Key Differences from HubSpot**:
- Email/phone are **arrays**: `emails: [{ value, primary }]`, `phones: [{ value, primary }]`
- Custom fields use **key-based access**: `custom_fields: { "<hash-key>": "value" }`
- Must fetch custom field list to get `key` for each `aery_*` field
- Search response nested: `data.items[].item.id` (not `results[].id`)
- Organizations have NO built-in domain field - must use custom field
- Association is simple: set `org_id` when creating/updating person (not separate endpoint)
- Note associations: Pass `person_id` and `org_id` directly in create request

---

### 3. **packages/backend/convex/crm/pipedrive/utils.ts**
**Equivalent to**: `crm/hubspot/utils.ts`

**Exports**:
- `ensureFreshPipedriveToken()` - Check expiry, refresh if needed
- `getPipedriveCustomFieldKeys()` - Fetch and cache field name→key mappings

**Key Differences from HubSpot**:
- **CRITICAL**: Refresh tokens rotate - MUST update stored refresh token after every refresh
- Refresh response includes NEW refresh token that replaces old one
- Need field key cache mechanism (in-memory Map or DB lookup) to avoid repeated API calls

**Field Key Caching Strategy**:
```typescript
// Option A: In-memory cache (reset on deployment)
const fieldKeyCache = new Map<string, string>();

// Option B: Store in oauthProviders table (persistent)
// Add optional field: customFieldKeysJson?: string
```

---

### 4. **packages/backend/convex/crm/pipedrive/queries.ts**
**Equivalent to**: `crm/hubspot/queries.ts`

**Exports**:
- `_internalShouldSyncLeadToPipedrive(ctx, { leadId })` - Check if sync should run

**Logic** (same as HubSpot):
1. Lead exists
2. Quiz exists
3. Quiz has `sync.pipedrive.enabled === true`
4. Business profile has Pipedrive connection

---

### 5. **packages/backend/convex/crm/pipedrive/mutations.ts**
**Equivalent to**: `crm/hubspot/mutations.ts`

**Exports**:
- `_updatePipedriveSyncStatus(ctx, { leadId, status })` - Update `lead.sync.pipedrive`

**Sync Status Schema** (same structure as HubSpot):
```typescript
{
  status: 'ok' | 'error' | 'pending',
  personId?: string,        // Pipedrive Person ID
  organizationId?: string | null,  // Pipedrive Org ID
  lastSyncAt?: number,
  lastError?: string
}
```

---

### 6. **packages/backend/convex/lib/env.ts** (MODIFY)
**Action**: Add Pipedrive environment variables

**New Variables**:
```typescript
PIPEDRIVE_CLIENT_ID: string
PIPEDRIVE_CLIENT_SECRET: string
PIPEDRIVE_REDIRECT_URI: string
```

---

### 7. **packages/backend/convex/http.ts** (MODIFY)
**Action**: Register Pipedrive OAuth callback route

**New Route**:
```typescript
http.route({
  path: '/oauth/callback/pipedrive',
  method: 'GET',
  handler: handlePipedriveCallback
})
```

---

### 8. **packages/backend/convex/schema.ts** (MODIFY)
**Action**: Update enums to support Pipedrive

**Changes**:
```typescript
// In oauthProviders table:
provider: v.union(v.literal('hubspot'), v.literal('pipedrive'))

// In quizzes table:
sync?: {
  hubspot?: { enabled: boolean },
  pipedrive?: { enabled: boolean }  // ADD THIS
}

// In leads table:
sync?: {
  hubspot?: { ... },
  pipedrive?: {  // ADD THIS
    status: v.union(v.literal('ok'), v.literal('error'), v.literal('pending')),
    personId: v.optional(v.string()),
    organizationId: v.optional(v.union(v.string(), v.null())),
    lastSyncAt: v.optional(v.number()),
    lastError: v.optional(v.string())
  }
}
```

---

### 9. **packages/backend/convex/crm/actions.ts** (MODIFY)
**Action**: Add Pipedrive branch to sync orchestrator

**Changes**:
```typescript
export const _internalSyncLead = zInternalAction({
  handler: async (ctx, { leadId }) => {
    const context = await ctx.runQuery(internal.crm.queries._internalGetLeadSyncContext, { leadId });

    // HubSpot sync (existing)
    const shouldSyncHubspot = await ctx.runQuery(
      internal.crm.hubspot.queries._internalShouldSyncLeadToHubspot,
      { leadId }
    );
    if (shouldSyncHubspot) {
      await syncLeadToHubspot(ctx, context);
    }

    // Pipedrive sync (NEW)
    const shouldSyncPipedrive = await ctx.runQuery(
      internal.crm.pipedrive.queries._internalShouldSyncLeadToPipedrive,
      { leadId }
    );
    if (shouldSyncPipedrive) {
      await syncLeadToPipedrive(ctx, context);
    }
  }
});
```

---

### 10. **packages/backend/convex/oauth/queries.ts** (MODIFY)
**Action**: Update provider enum validation

**Changes**:
```typescript
const OAuthProviderSchema = z.enum(['hubspot', 'pipedrive']);
```

---

### 11. **packages/backend/convex/quizzes/mutations.ts** (MODIFY)
**Action**: Add Pipedrive sync settings mutation

**Changes**:
```typescript
// Add alongside existing updateQuizSyncSettings
export const updateQuizPipedriveSyncSettings = mutation({
  args: {
    quizId: v.id('quizzes'),
    enabled: v.boolean()
  },
  handler: async (ctx, { quizId, enabled }) => {
    // Same pattern as HubSpot
    await ctx.db.patch(quizId, {
      sync: {
        ...existingSync,
        pipedrive: { enabled }
      }
    });
  }
});
```

---

## 🔍 KEY DIFFERENCES: PIPEDRIVE vs HUBSPOT

### 1. **Custom Fields Use Hash Keys (Not Names)**

**HubSpot**:
```typescript
properties: {
  aery_last_submission_id: "sub_123",
  aery_lead_score_num: 8
}
```

**Pipedrive**:
```typescript
custom_fields: {
  "abcdef1234567890abcdef1234567890abcdef12": "sub_123",  // aery_last_submission_id
  "1234567890abcdef1234567890abcdefabcdef12": 8            // aery_lead_score_num
}
```

**Implication**:
- Fetch field list: `GET /v1/personFields`
- Build mapping: `{ "aery_last_submission_id": "<hash-key>", ... }`
- Cache mapping to avoid repeated API calls
- Use cached keys when building `custom_fields` object

**Implementation**:
```typescript
// In ensurePipedriveCustomFields(), after creating fields:
async function getPipedriveCustomFieldKeys(accessToken: string) {
  const response = await fetch('https://api.pipedrive.com/v1/personFields', {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const { data } = await response.json();

  const keyMap = new Map<string, string>();
  for (const field of data) {
    if (field.name.startsWith('aery_')) {
      keyMap.set(field.name, field.key);
    }
  }
  return keyMap;
}

// Store in oauthProviders or in-memory cache
```

---

### 2. **Email/Phone Are Arrays**

**HubSpot**:
```typescript
{
  email: "john@example.com",
  phone: "+1234567890"
}
```

**Pipedrive**:
```typescript
{
  emails: [{ value: "john@example.com", primary: true }],
  phones: [{ value: "+1234567890", primary: true }]
}
```

**Implementation**:
```typescript
function buildPersonProperties(pii: LeadPii) {
  return {
    name: pii.firstName && pii.lastName
      ? `${pii.firstName} ${pii.lastName}`
      : pii.name || pii.fullName,
    emails: pii.email ? [{ value: pii.email, primary: true }] : undefined,
    phones: pii.phone ? [{ value: pii.phone, primary: true }] : undefined
  };
}
```

---

### 3. **Organizations Need Custom Domain Field**

**HubSpot** (built-in):
```typescript
properties: {
  name: "Acme Inc",
  domain: "acme.com",
  website: "https://acme.com"
}
```

**Pipedrive** (custom field required):
```typescript
{
  name: "Acme Inc",
  custom_fields: {
    "<domain-field-key>": "acme.com"  // Must create this field during OAuth
  }
}
```

**Implication**:
- Create custom organization field called `domain` during OAuth setup
- Store the field key for later use
- Search organizations using this custom field: `GET /v1/organizations/search?term=acme.com&fields=custom_fields`

**OAuth Setup**:
```typescript
async function ensurePipedriveCustomFields(accessToken: string) {
  // 1. Create 9 person fields (aery_*)
  await createPersonFields(accessToken);

  // 2. Create 1 org field (domain)
  await fetch('https://api.pipedrive.com/v1/organizationFields', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: 'Domain',
      field_type: 'varchar',
      add_visible_flag: true
    })
  });

  // 3. Fetch and cache field keys
  const personKeys = await getPipedrivePersonFieldKeys(accessToken);
  const orgKeys = await getPipedriveOrgFieldKeys(accessToken);

  return { personKeys, orgKeys };
}
```

---

### 4. **Search Response Structure**

**HubSpot**:
```typescript
{
  results: [
    { id: "123", properties: { email: "...", ... } }
  ]
}
```

**Pipedrive**:
```typescript
{
  success: true,
  data: {
    items: [
      { item: { id: 123, emails: [...], ... } }
    ]
  }
}
```

**Implementation**:
```typescript
async function searchPersonByEmail(accessToken: string, email: string) {
  const url = new URL('https://api.pipedrive.com/v1/persons/search');
  url.searchParams.set('term', email);
  url.searchParams.set('fields', 'email');
  url.searchParams.set('exact_match', 'true');

  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  const { success, data } = await response.json();
  if (!success || !data?.items?.length) return null;

  return data.items[0].item;  // Access nested structure
}
```

---

### 5. **Token Refresh Rotates Refresh Token**

**HubSpot**: Refresh token is long-lived and doesn't change
```typescript
// After refresh:
{
  access_token: "new_access",
  refresh_token: "same_refresh",  // UNCHANGED
  expires_in: 21600
}
```

**Pipedrive**: Refresh token rotates on every refresh
```typescript
// After refresh:
{
  access_token: "new_access",
  refresh_token: "new_refresh",  // CHANGED - must update storage!
  expires_in: 3599
}
```

**Implementation**:
```typescript
async function ensureFreshPipedriveToken(ctx, businessProfileId) {
  const tokens = await getTokensForProviderDecrypted(ctx, {
    businessProfileId,
    provider: 'pipedrive'
  });

  if (!tokens || tokens.expiresAt > Date.now()) {
    return tokens.accessToken;
  }

  // Refresh
  const { access_token, refresh_token, expires_in } = await refreshPipedriveToken(
    tokens.refreshToken
  );

  // CRITICAL: Re-encrypt and store BOTH tokens
  const encryptedAccess = await encrypt(access_token);
  const encryptedRefresh = await encrypt(refresh_token);  // NEW refresh token!

  await ctx.runMutation(internal.oauth.mutations.storeOAuthTokens, {
    businessProfileId,
    provider: 'pipedrive',
    encryptedAccessToken: `${encryptedAccess.encrypted}:${encryptedAccess.iv}`,
    encryptedRefreshToken: `${encryptedRefresh.encrypted}:${encryptedRefresh.iv}`,
    expiresAt: Date.now() + expires_in * 1000
  });

  return access_token;
}
```

---

### 6. **Association Model**

**HubSpot**: Separate v4 associations API
```typescript
// Create contact
const contact = await createContact(properties);

// Separate call to associate
await fetch(`/crm/v4/objects/contact/${contact.id}/associations/company/${company.id}`, {
  method: 'PUT',
  body: JSON.stringify([{ associationTypeId: 1 }])
});
```

**Pipedrive**: Set `org_id` directly on person
```typescript
// Create person with org association in one call
const person = await fetch('/v1/persons', {
  method: 'POST',
  body: JSON.stringify({
    name: "John Doe",
    emails: [...],
    org_id: 123  // Association happens here
  })
});

// Or update existing person
await fetch(`/v1/persons/${person.id}`, {
  method: 'PUT',
  body: JSON.stringify({ org_id: 123 })
});
```

---

### 7. **Note Associations**

**HubSpot**: Create note, then associate via separate endpoints
```typescript
const note = await createNote(content);
await associateNoteToContact(note.id, contact.id);
await associateNoteToCompany(note.id, company.id);
```

**Pipedrive**: Pass IDs directly in create request
```typescript
const note = await fetch('/v1/notes', {
  method: 'POST',
  body: JSON.stringify({
    content: "<p>Quiz: ...</p>",
    person_id: 123,
    org_id: 456  // Both associations in one call
  })
});
```

---

### 8. **Error Response Format**

**HubSpot**: Varies by endpoint

**Pipedrive**: Standardized
```typescript
{
  success: false,
  error: "Invalid email address format",
  error_info: "Email 'notanemail' is not a valid format.",
  status_code: 400
}
```

**Implementation**:
```typescript
async function handlePipedriveResponse(response: Response) {
  const json = await response.json();

  if (!json.success) {
    throw new Error(`Pipedrive API error: ${json.error} - ${json.error_info}`);
  }

  return json.data;
}
```

---

### 9. **Field Type Values**

**HubSpot**: `string`, `number`, `date`, etc.

**Pipedrive**:
- Plain text: `varchar` (up to 255 chars)
- Long text: `text` (up to 65k chars)
- Number: `double` (use for both int and decimal)
- Date: `date` (format: `YYYY-MM-DD`)

**Field Creation**:
```typescript
const PIPEDRIVE_CUSTOM_FIELDS = [
  { name: 'aery_last_submission_id', field_type: 'varchar' },
  { name: 'aery_last_quiz_title', field_type: 'varchar' },
  { name: 'aery_lead_score_num', field_type: 'double' },
  { name: 'aery_lead_score_label', field_type: 'varchar' },
  { name: 'aery_utm_source', field_type: 'varchar' },
  { name: 'aery_utm_medium', field_type: 'varchar' },
  { name: 'aery_utm_campaign', field_type: 'varchar' },
  { name: 'aery_utm_content', field_type: 'varchar' },
  { name: 'aery_utm_term', field_type: 'varchar' }
];
```

---

## 🖥️ FRONTEND SURFACES TO UPDATE

### 1. **apps/web/src/feature/settings/components/settings-integrations-page.tsx**
**Action**: Add Pipedrive connection card

**Changes**:
```typescript
// Add Pipedrive logo import
import pipedriveLogoSrc from '@/assets/pipedrive.svg';

// Add Pipedrive card after HubSpot card
<div className="integration-card">
  <img src={pipedriveLogoSrc} alt="Pipedrive" />
  <h3>Pipedrive</h3>
  {isPipedriveConnected ? (
    <Badge variant="secondary">
      <Check className="h-3 w-3" />
      Connected
    </Badge>
  ) : (
    <Button
      onClick={() => handleConnect('pipedrive')}
      disabled={isConnecting}
    >
      {isConnecting ? 'Connecting...' : 'Connect'}
    </Button>
  )}
</div>
```

**OAuth Flow**:
```typescript
async function handleConnect(provider: 'hubspot' | 'pipedrive') {
  setIsConnecting(true);
  const result = await startOAuthFlow({ provider, businessProfileId });
  window.location.href = result.authUrl;
}
```

---

### 2. **apps/web/src/feature/quizzes/editor/components/leads/leads-canvas.tsx**
**Action**: Add Pipedrive auto-sync toggle

**Changes**:
```typescript
// Fetch Pipedrive connection status
const connections = useQuery(api.oauth.queries.getOAuthConnectionsForProfile, {
  businessProfileId
});
const hasPipedrive = connections?.some(c => c.provider === 'pipedrive');

// Add Pipedrive toggle row
{hasPipedrive && (
  <ItemGroup>
    <ItemGroupRow>
      <img src={pipedriveLogoSrc} alt="Pipedrive" className="h-5 w-5" />
      <span>Pipedrive</span>
      <Switch
        checked={quiz.sync?.pipedrive?.enabled ?? false}
        onCheckedChange={(enabled) =>
          updateQuizPipedriveSyncSettings({ quizId: quiz._id, enabled })
        }
      />
    </ItemGroupRow>
  </ItemGroup>
)}
```

---

### 3. **apps/web/src/feature/leads/components/lead-detail.tsx**
**Action**: Add Pipedrive sync status badge

**Changes**:
```typescript
// Existing sync status logic for HubSpot
const hubspotSync = lead.sync?.hubspot;
const pipedriveSync = lead.sync?.pipedrive;  // ADD THIS

// Render both badges
<div className="sync-badges">
  {renderHubSpotSyncBadge(hubspotSync)}
  {renderPipedriveSyncBadge(pipedriveSync)}  {/* ADD THIS */}
</div>

function renderPipedriveSyncBadge(sync) {
  if (sync?.status === 'ok') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="secondary">
              <Check className="h-3 w-3 mr-1" />
              Synced to Pipedrive
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            Synced on {new Date(sync.lastSyncAt).toLocaleString()}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (sync?.status === 'error') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="destructive">
              <AlertCircle className="h-3 w-3 mr-1" />
              Pipedrive sync error
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            {sync.lastError || 'Sync failed'}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return null;
}
```

---

### 4. **apps/web/src/assets/** (NEW)
**Action**: Add Pipedrive logo

**File**: `apps/web/src/assets/pipedrive.svg` or `pipedrive.webp`

Download from Pipedrive brand assets or use standard logo.

---

## 🧪 TESTING STRATEGY

### Unit Tests
- [ ] Domain extraction and freemail detection (reuse from HubSpot)
- [ ] Field key mapping and caching
- [ ] Email/phone array formatting
- [ ] Custom field object building with keys

### Integration Tests (Pipedrive Sandbox)
- [ ] OAuth flow end-to-end
- [ ] Token refresh with rotation verification
- [ ] Custom field creation (person + org)
- [ ] Person upsert with idempotency
- [ ] Organization creation with custom domain field
- [ ] Note creation with associations
- [ ] Error handling (invalid email, API errors)

### End-to-End Tests
- [ ] Complete lead sync flow (contact + company + note)
- [ ] Contact-only flow (freemail or no company name)
- [ ] Idempotency check (same submission twice)
- [ ] Dual sync (HubSpot + Pipedrive simultaneously)
- [ ] Sync status badges display correctly

---

## ⚠️ SPECIAL HANDLING REQUIREMENTS

### 1. **Field Key Caching**
**Problem**: Custom field keys are hashes, not human-readable names

**Solution Options**:
- **Option A**: In-memory Map (resets on deploy, lazy load on first sync)
- **Option B**: Store in `oauthProviders` table as `customFieldKeysJson: string`
- **Option C**: Fetch on every sync (slow, not recommended)

**Recommendation**: Option B (persistent storage)

**Implementation**:
```typescript
// In ensurePipedriveCustomFields():
const fieldKeys = await getPipedriveCustomFieldKeys(accessToken);
const orgFieldKeys = await getPipedriveOrgFieldKeys(accessToken);

// Store in oauthProviders
await ctx.runMutation(internal.oauth.mutations.storeOAuthTokens, {
  businessProfileId,
  provider: 'pipedrive',
  // ... existing fields
  customFieldKeysJson: JSON.stringify({ person: fieldKeys, org: orgFieldKeys })
});

// In syncLeadToPipedrive():
const connection = await getTokensForProviderDecrypted(ctx, { businessProfileId, provider: 'pipedrive' });
const fieldKeys = JSON.parse(connection.customFieldKeysJson || '{}');
```

---

### 2. **Refresh Token Rotation**
**Problem**: Old refresh token becomes invalid after use

**Critical Implementation**:
```typescript
// WRONG (will fail on second refresh):
const { access_token } = await refreshPipedriveToken(refresh_token);
await storeOAuthTokens({
  encryptedAccessToken: encrypt(access_token),
  // Missing: new refresh token!
});

// CORRECT:
const { access_token, refresh_token: new_refresh_token, expires_in } =
  await refreshPipedriveToken(old_refresh_token);

await storeOAuthTokens({
  encryptedAccessToken: encrypt(access_token),
  encryptedRefreshToken: encrypt(new_refresh_token),  // MUST update!
  expiresAt: Date.now() + expires_in * 1000
});
```

---

### 3. **Organization Domain Search**
**Problem**: No built-in domain field, must use custom field

**Implementation**:
```typescript
async function searchOrganizationByDomain(
  accessToken: string,
  domain: string,
  domainFieldKey: string
) {
  // Cannot use standard field search - must search custom_fields
  const url = new URL('https://api.pipedrive.com/v1/organizations/search');
  url.searchParams.set('term', domain);
  url.searchParams.set('fields', 'custom_fields');

  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  const { success, data } = await response.json();
  if (!success || !data?.items) return null;

  // Filter results to match exact domain in custom field
  for (const item of data.items) {
    const org = item.item;
    if (org.custom_fields?.[domainFieldKey] === domain) {
      return org;
    }
  }

  return null;
}
```

---

### 4. **Idempotency Check**
**Problem**: Must check custom field value (not top-level property)

**HubSpot**:
```typescript
if (contact.properties.aery_last_submission_id === submissionId) {
  return { alreadySynced: true };
}
```

**Pipedrive**:
```typescript
const submissionIdKey = fieldKeys.aery_last_submission_id;
if (person.custom_fields?.[submissionIdKey] === submissionId) {
  return { alreadySynced: true };
}
```

---

### 5. **Lead Score Clearing**
**Problem**: Must clear opposite field when setting numeric vs label

**HubSpot**: Use `null` for number, `''` for string

**Pipedrive**: Same pattern, but via custom field keys
```typescript
function buildCustomFields(leadScore, fieldKeys) {
  if (typeof leadScore === 'number') {
    return {
      [fieldKeys.aery_lead_score_num]: leadScore,
      [fieldKeys.aery_lead_score_label]: ''  // Clear label
    };
  } else {
    return {
      [fieldKeys.aery_lead_score_num]: null,  // Clear number
      [fieldKeys.aery_lead_score_label]: leadScore
    };
  }
}
```

---

## 📊 DATA MAPPING REFERENCE

### Person (Contact) Core Fields
| Aery Field | Pipedrive Field | Format | Notes |
|------------|-----------------|--------|-------|
| `pii.email` | `emails` | `[{ value, primary: true }]` | Array format required |
| `pii.firstName` + `pii.lastName` | `name` | `"First Last"` | Pipedrive uses single name field |
| `pii.phone` | `phones` | `[{ value, primary: true }]` | Array format required |
| N/A | `org_id` | `number` | Organization association |

### Person Custom Fields (via field keys)
| Aery Data | Field Name | Pipedrive Type | Access Via |
|-----------|------------|----------------|------------|
| Submission ID | `aery_last_submission_id` | `varchar` | `custom_fields[key]` |
| Quiz title | `aery_last_quiz_title` | `varchar` | `custom_fields[key]` |
| Lead score (num) | `aery_lead_score_num` | `double` | `custom_fields[key]` |
| Lead score (label) | `aery_lead_score_label` | `varchar` | `custom_fields[key]` |
| UTM source | `aery_utm_source` | `varchar` | `custom_fields[key]` |
| UTM medium | `aery_utm_medium` | `varchar` | `custom_fields[key]` |
| UTM campaign | `aery_utm_campaign` | `varchar` | `custom_fields[key]` |
| UTM content | `aery_utm_content` | `varchar` | `custom_fields[key]` |
| UTM term | `aery_utm_term` | `varchar` | `custom_fields[key]` |

### Organization Fields
| Aery Data | Field Name | Pipedrive Type | Access Via |
|-----------|------------|----------------|------------|
| Company name | `name` | `varchar` | Top-level field |
| Email domain | `domain` | `varchar` | `custom_fields[org_domain_key]` (CUSTOM) |

### Note Content
Same template as HubSpot:
```
Quiz: {quiz title}
Score: {lead score}
Notes: {AI notes}
UTM: source={...}, medium={...}, campaign={...}
SubmissionId: {submission ID}
```

---

## 🚀 IMPLEMENTATION CHECKLIST

### Backend (Convex)
- [ ] Create `oauth/pipedrive.ts` with OAuth flow + field setup
- [ ] Create `crm/pipedrive/api.ts` with sync orchestrator
- [ ] Create `crm/pipedrive/utils.ts` with token refresh + field key cache
- [ ] Create `crm/pipedrive/queries.ts` with sync eligibility check
- [ ] Create `crm/pipedrive/mutations.ts` with status updates
- [ ] Update `lib/env.ts` with Pipedrive env vars
- [ ] Update `http.ts` with Pipedrive callback route
- [ ] Update `schema.ts` with Pipedrive provider enum + sync envelopes
- [ ] Update `crm/actions.ts` to route to Pipedrive sync
- [ ] Update `oauth/queries.ts` provider enum
- [ ] Update `quizzes/mutations.ts` with Pipedrive sync settings

### Frontend
- [ ] Add Pipedrive logo to `/assets`
- [ ] Update `settings-integrations-page.tsx` with Pipedrive card
- [ ] Update `leads-canvas.tsx` with Pipedrive toggle
- [ ] Update `lead-detail.tsx` with Pipedrive sync badge

### Testing
- [ ] Test OAuth flow with Pipedrive sandbox
- [ ] Test field key caching and persistence
- [ ] Test token refresh rotation
- [ ] Test person upsert with idempotency
- [ ] Test organization creation with custom domain field
- [ ] Test note creation and associations
- [ ] Test dual sync (HubSpot + Pipedrive)
- [ ] Test error scenarios (invalid email, API failures)

### Documentation
- [ ] Update environment variable docs
- [ ] Document Pipedrive app registration steps
- [ ] Document rate limits and best practices

---

## 🎯 ACCEPTANCE CRITERIA

1. **OAuth Connection**: Users can connect Pipedrive from Settings > Integrations
2. **Custom Fields**: 9 person fields + 1 org domain field created during OAuth
3. **Field Key Caching**: Field keys persisted and reused across syncs
4. **Token Refresh**: Refresh tokens properly rotated and stored
5. **Person Sync**: Leads sync to Pipedrive Persons with email/phone arrays
6. **Organization Sync**: Organizations created with custom domain field when rules pass
7. **Idempotency**: Duplicate syncs prevented via `aery_last_submission_id`
8. **Notes**: Notes created with same template as HubSpot
9. **Error Handling**: Sync errors recorded in `lead.sync.pipedrive.lastError`
10. **UI Status**: Sync badges display correctly on lead detail page
11. **Dual Sync**: Leads can sync to both HubSpot AND Pipedrive simultaneously

---

## 🔮 OUT OF SCOPE (V1)

- Manual sync retry UI (same as HubSpot V1)
- Backfill historical leads (same as HubSpot V1)
- Deal creation (contact + company + note is sufficient for V1)
- Disconnect flow (same as HubSpot V1)
- Rate limit handling beyond basic error logging
- Advanced organization matching (same simple domain heuristics as HubSpot)

---

## 📚 REFERENCES

- **HubSpot Implementation**: `packages/backend/convex/crm/hubspot/` (mirror this architecture)
- **Pipedrive API Docs**: User-provided in conversation
- **OAuth Pattern**: `packages/backend/convex/oauth/hubspot.ts`
- **Encryption**: `packages/backend/convex/lib/encrypt.ts`
- **CRM Orchestration**: `packages/backend/convex/crm/actions.ts`
