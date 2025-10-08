# Convex best practices

## Internal Functions

Internal functions are functions that are not exposed to the client.

### Special Case: Functions defined with `_internal`

Prepend a function's name with `_internal` to indicate that **this function will be used in scheduled functions**. This means when calling this function, you should perform all auth checks ahead of time and pass in the user's ID as an argument.

See the section below for more details.

## Auth and Internal Functions

In Convex, we usually get the user's auth state via the `ctx.auth.getUserIdentity()` function.

There is one exception to this rule: Scheduled Functions.

Scheduled Functions do not receive the `auth` context of the user that scheduled it. This is because since scheduled functions can be called in the future, there is no guarantee that the user will still be authenticated.

If you need to call an internal function from a scheduled function, you will need to pass in the user's ID as an argument, and do all auth checks ahead of time.
