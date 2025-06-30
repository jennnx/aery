# MSW GitHub Issues Analysis - 2025-06-30

## Overview
This document analyzes common issues, pain points, and maintenance burden reported in the Mock Service Worker (MSW) GitHub repository.

## 1. TypeScript-Specific Issues

### Type Inference Problems
- **Issue #1792**: Users want type inference without explicitly adding generics to `HttpResponse.json()`
- **Issue #393**: Query parameters have `any` types, lacking type safety
- **Issue #2023**: GraphQL type inference widens literal types, causing type errors
- **Issue #2105**: Response body types can be unintentionally widened
- **Issue #1823**: `StrictResponse<T>` with generics not assignable to `AsyncResponseResolverReturnType`
- **Issue #2121**: Difficulties with type inference in custom abstractions over MSW's API

### Peer Dependency Constraints
- **Issue #1376**: MSW restricts TypeScript version range (>= 4.2.x <= 4.7.x), preventing updates
  - Quote: "There's no reason that msw should restrict the maximum TypeScript version we can use in our projects"
- Installation conflicts with React projects using newer TypeScript versions

### Import/Export Issues
- **Issue #624**: After v0.27 upgrade, TypeScript projects can't import `RestContext`
  - Error: "Module 'msw/lib/types/rest' declares 'RestContext' locally, but it is not exported"
- **Issue #114**: Confusion about correct TypeScript import patterns

## 2. Vue.js Integration Issues

### Vite Compatibility
- **Issue #695**: MSW browser doesn't work with Vite bundler
  - Vite's spa-fallback doesn't rewrite `/mockServiceWorker.js` due to dot in path
  - 404 errors when fetching the service worker script
  - `[MSW started]` message doesn't appear in console

### Vue-Specific Problems
- **Issue #1866**: Syntax errors prevent MSW from loading in Vue/Vite apps
- **Issue #1800**: Nuxt.js build error: "No known conditions for './node' specifier in 'msw' package"
- **Issue #220**: Service worker doesn't catch routes in Firefox (works in Chrome/Safari)
- Vue Router conflicts when used with Cypress testing

### URQL + Vite
- **Issue #1593**: GraphQL requests to `/graphql` don't work despite handlers being registered

## 3. Performance & Memory Issues

### Memory Leaks
- **Issue #1940, #1911**: MaxListenersExceededWarning with EventEmitter/EventTarget
  - Quote: "GraphQL handlers make a request clone per parse because we parse the graphql request body by first cloning it"
- **Issue #1194**: Memory leak in Node.js 16 (not in 14)
  - Investigation revealed: "the memory leak is in jest itself (for node 16.11.0+) and not in msw"
- **Issue #710**: Historical memory leak in Node.js interception (resolved)
  - Cause: "http.ClientRequest being monkey patched but not being set back"

### Performance Degradation
- **Issue #785**: Severe performance issues with Next.js
  - Quote: "after navigating to about 5 different routes, the browser stop responding. Chrome is timing out completely"
- **Issue #405**: Service worker slow/failing JS and image requests in Cypress
- **Issue #414**: Analytics code takes 30 seconds to load during mocked requests

## 4. Breaking Changes & Migration Pain

### v1 to v2 Migration
- **Issue #1801**: Next.js compilation failure after v2 upgrade
  - Error: "Package path ./browser is not exported from package /node_modules/msw"
  - Import path changes: `msw/browser` imports that worked in v1 fail in v2

### Unexpected Breaking Changes
- **Issue #2499**: v2.8.0 introduced breaking change in minor release
  - Quote: "It removed the export from the StrictResponse interface in favor of the new generic argument for HttpResponse"
  - Forced downstream libraries to bump peer dependencies

### Postinstall Script Issues
- **Issue #1904**: When MSW 2.x is optionalDependency, postinstall overwrites v1.x files
  - Causes CI environment confusion with wrong service worker version

### API Changes
- **Issue #1404**: Major API shift to Fetch API primitives
- **Issue #1318**: Removal of deprecated `MockedRequest.body`

## 5. Maintenance Burden

### Dependency Management
- **Issue #2270**: Security vulnerability in `path-to-regexp` dependency
  - Affects: "msw <=0.0.1 || 0.2.2 - 0.4.2 || >=0.36.0"
- Frequent peer dependency conflicts requiring manual resolution

### Build Tool Compatibility
- **Issue #1810**: Jest configuration issues with ES modules
  - Error: "SyntaxError: Unexpected token 'export' on @bundled-es-modules/js-levenshtein"
- Different bundlers (Webpack, Vite, Rspack) require different configurations

### Framework-Specific Issues
- **Issue #1644**: Need to support Next.js 13 App Router
- **Issue #1926**: React Native integration problems
- Various issues with testing frameworks (Cypress, Jest)

## Key Takeaways

1. **TypeScript Support**: While MSW supports TypeScript, there are significant issues with:
   - Type inference requiring explicit generics
   - Overly restrictive peer dependency ranges
   - Type safety gaps (e.g., query parameters)

2. **Vue.js/Vite**: Major compatibility issues with modern Vue.js tooling:
   - Vite bundler incompatibility is a showstopper
   - Service worker registration problems
   - Build errors with Nuxt.js

3. **Performance**: Documented performance and memory issues:
   - EventEmitter memory leaks (especially with GraphQL)
   - Browser freezing with Next.js
   - Slow resource loading in test environments

4. **Breaking Changes**: Migration challenges between versions:
   - Unexpected breaking changes in minor releases
   - Significant API changes between v1 and v2
   - Poor migration documentation

5. **Maintenance**: High maintenance burden due to:
   - Security vulnerabilities in dependencies
   - Need to support multiple bundlers and frameworks
   - Frequent compatibility issues with new tool versions

These issues suggest MSW requires significant effort to integrate and maintain in modern JavaScript applications, particularly those using Vue.js, TypeScript, or newer build tools.