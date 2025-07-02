# [M] Add email validation to business profile contact info

## Context

Users are entering invalid email formats in their business profiles, causing issues with our email notifications and CRM integrations. We need to validate emails both on input and before saving.

## User Story

As a business owner, I want immediate feedback when I enter an invalid email so that I can ensure my customers can reach me.

## Acceptance Criteria

- [ ] Email field shows inline error for invalid formats
- [ ] Form cannot be submitted with invalid email
- [ ] Valid formats include: standard emails, plus addressing (user+tag@domain.com)
- [ ] Error message is helpful: "Please enter a valid email address"
- [ ] Existing profiles with invalid emails can still be loaded (don't break existing data)

---

## Technical Approach

Add email validation using our existing Zod schema patterns. Validate on both frontend (immediate feedback) and backend (data integrity).

## Implementation Notes

- **Pattern Reference**: See email validation in `auth/auth.schemas.ts:15-20`
- **Key Files**:
  - `business-profile/business-profile.schemas.ts` - add email validation to UpdateBusinessProfileSchema
  - `business-profile/business-profile.service.ts` - ensure validation runs on update
  - `business-profile/components/BusinessProfileForm.vue` - add client-side validation

## Considerations

- Some existing profiles might have invalid emails - don't break profile loading
- Use Zod's `.email()` validator - it handles edge cases well
- The form already uses `useForm` composable - follow that pattern for error display
- Remember to handle the loading state while validation occurs

## Testing

- Unit test the schema validation with various email formats
- Test the service handles validation errors using safe() pattern
- Verify UI shows/hides error states appropriately
- Check that existing invalid emails don't crash the page
