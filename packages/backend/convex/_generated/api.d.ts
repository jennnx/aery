/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as billing_actions from "../billing/actions.js";
import type * as billing_index from "../billing/index.js";
import type * as billing_mutations from "../billing/mutations.js";
import type * as billing_policies from "../billing/policies.js";
import type * as billing_queries from "../billing/queries.js";
import type * as billing_usage from "../billing/usage.js";
import type * as billing_webhook from "../billing/webhook.js";
import type * as businessProfiles_actions from "../businessProfiles/actions.js";
import type * as businessProfiles_http from "../businessProfiles/http.js";
import type * as businessProfiles_mutations from "../businessProfiles/mutations.js";
import type * as businessProfiles_prompts from "../businessProfiles/prompts.js";
import type * as businessProfiles_queries from "../businessProfiles/queries.js";
import type * as businessProfiles_utils from "../businessProfiles/utils.js";
import type * as email_index from "../email/index.js";
import type * as feedback from "../feedback.js";
import type * as files from "../files.js";
import type * as http from "../http.js";
import type * as images_process from "../images/process.js";
import type * as leads_index from "../leads/index.js";
import type * as leads_queries from "../leads/queries.js";
import type * as lib_ai from "../lib/ai.js";
import type * as lib_ui_context from "../lib/ui_context.js";
import type * as onboarding_http from "../onboarding/http.js";
import type * as onboarding_mutations from "../onboarding/mutations.js";
import type * as onboarding_prompts from "../onboarding/prompts.js";
import type * as onboarding_queries from "../onboarding/queries.js";
import type * as quizIdeas_actions from "../quizIdeas/actions.js";
import type * as quizIdeas_http from "../quizIdeas/http.js";
import type * as quizIdeas_prompts from "../quizIdeas/prompts.js";
import type * as quizIdeas_tools from "../quizIdeas/tools.js";
import type * as quizzes_actions from "../quizzes/actions.js";
import type * as quizzes_mutations from "../quizzes/mutations.js";
import type * as quizzes_prompts from "../quizzes/prompts.js";
import type * as quizzes_queries from "../quizzes/queries.js";
import type * as quizzes_validate from "../quizzes/validate.js";
import type * as researchPacks_actions from "../researchPacks/actions.js";
import type * as researchPacks_mutations from "../researchPacks/mutations.js";
import type * as researchPacks_queries from "../researchPacks/queries.js";
import type * as runtime_actions from "../runtime/actions.js";
import type * as runtime_queries from "../runtime/queries.js";
import type * as seed from "../seed.js";
import type * as types from "../types.js";
import type * as uploads from "../uploads.js";
import type * as users_ids from "../users/ids.js";
import type * as users_mutations from "../users/mutations.js";
import type * as users_ownership from "../users/ownership.js";
import type * as users_permissions from "../users/permissions.js";
import type * as users_queries from "../users/queries.js";
import type * as users_utils from "../users/utils.js";
import type * as utils_aeryprompt from "../utils/aeryprompt.js";
import type * as utils_cors from "../utils/cors.js";
import type * as utils_scheduled_functions from "../utils/scheduled_functions.js";
import type * as utils_zod from "../utils/zod.js";
import type * as workflow from "../workflow.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  "billing/actions": typeof billing_actions;
  "billing/index": typeof billing_index;
  "billing/mutations": typeof billing_mutations;
  "billing/policies": typeof billing_policies;
  "billing/queries": typeof billing_queries;
  "billing/usage": typeof billing_usage;
  "billing/webhook": typeof billing_webhook;
  "businessProfiles/actions": typeof businessProfiles_actions;
  "businessProfiles/http": typeof businessProfiles_http;
  "businessProfiles/mutations": typeof businessProfiles_mutations;
  "businessProfiles/prompts": typeof businessProfiles_prompts;
  "businessProfiles/queries": typeof businessProfiles_queries;
  "businessProfiles/utils": typeof businessProfiles_utils;
  "email/index": typeof email_index;
  feedback: typeof feedback;
  files: typeof files;
  http: typeof http;
  "images/process": typeof images_process;
  "leads/index": typeof leads_index;
  "leads/queries": typeof leads_queries;
  "lib/ai": typeof lib_ai;
  "lib/ui_context": typeof lib_ui_context;
  "onboarding/http": typeof onboarding_http;
  "onboarding/mutations": typeof onboarding_mutations;
  "onboarding/prompts": typeof onboarding_prompts;
  "onboarding/queries": typeof onboarding_queries;
  "quizIdeas/actions": typeof quizIdeas_actions;
  "quizIdeas/http": typeof quizIdeas_http;
  "quizIdeas/prompts": typeof quizIdeas_prompts;
  "quizIdeas/tools": typeof quizIdeas_tools;
  "quizzes/actions": typeof quizzes_actions;
  "quizzes/mutations": typeof quizzes_mutations;
  "quizzes/prompts": typeof quizzes_prompts;
  "quizzes/queries": typeof quizzes_queries;
  "quizzes/validate": typeof quizzes_validate;
  "researchPacks/actions": typeof researchPacks_actions;
  "researchPacks/mutations": typeof researchPacks_mutations;
  "researchPacks/queries": typeof researchPacks_queries;
  "runtime/actions": typeof runtime_actions;
  "runtime/queries": typeof runtime_queries;
  seed: typeof seed;
  types: typeof types;
  uploads: typeof uploads;
  "users/ids": typeof users_ids;
  "users/mutations": typeof users_mutations;
  "users/ownership": typeof users_ownership;
  "users/permissions": typeof users_permissions;
  "users/queries": typeof users_queries;
  "users/utils": typeof users_utils;
  "utils/aeryprompt": typeof utils_aeryprompt;
  "utils/cors": typeof utils_cors;
  "utils/scheduled_functions": typeof utils_scheduled_functions;
  "utils/zod": typeof utils_zod;
  workflow: typeof workflow;
}>;
declare const fullApiWithMounts: typeof fullApi;

export declare const api: FilterApi<
  typeof fullApiWithMounts,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApiWithMounts,
  FunctionReference<any, "internal">
>;

export declare const components: {
  workflow: {
    journal: {
      load: FunctionReference<
        "query",
        "internal",
        { workflowId: string },
        {
          journalEntries: Array<{
            _creationTime: number;
            _id: string;
            step: {
              args: any;
              argsSize: number;
              completedAt?: number;
              functionType: "query" | "mutation" | "action";
              handle: string;
              inProgress: boolean;
              name: string;
              runResult?:
                | { kind: "success"; returnValue: any }
                | { error: string; kind: "failed" }
                | { kind: "canceled" };
              startedAt: number;
              workId?: string;
            };
            stepNumber: number;
            workflowId: string;
          }>;
          logLevel: "DEBUG" | "TRACE" | "INFO" | "REPORT" | "WARN" | "ERROR";
          ok: boolean;
          workflow: {
            _creationTime: number;
            _id: string;
            args: any;
            generationNumber: number;
            logLevel?: any;
            name?: string;
            onComplete?: { context?: any; fnHandle: string };
            runResult?:
              | { kind: "success"; returnValue: any }
              | { error: string; kind: "failed" }
              | { kind: "canceled" };
            startedAt?: any;
            state?: any;
            workflowHandle: string;
          };
        }
      >;
      startStep: FunctionReference<
        "mutation",
        "internal",
        {
          generationNumber: number;
          name: string;
          retry?:
            | boolean
            | { base: number; initialBackoffMs: number; maxAttempts: number };
          schedulerOptions?: { runAt?: number } | { runAfter?: number };
          step: {
            args: any;
            argsSize: number;
            completedAt?: number;
            functionType: "query" | "mutation" | "action";
            handle: string;
            inProgress: boolean;
            name: string;
            runResult?:
              | { kind: "success"; returnValue: any }
              | { error: string; kind: "failed" }
              | { kind: "canceled" };
            startedAt: number;
            workId?: string;
          };
          workflowId: string;
          workpoolOptions?: {
            defaultRetryBehavior?: {
              base: number;
              initialBackoffMs: number;
              maxAttempts: number;
            };
            logLevel?: "DEBUG" | "TRACE" | "INFO" | "REPORT" | "WARN" | "ERROR";
            maxParallelism?: number;
            retryActionsByDefault?: boolean;
          };
        },
        {
          _creationTime: number;
          _id: string;
          step: {
            args: any;
            argsSize: number;
            completedAt?: number;
            functionType: "query" | "mutation" | "action";
            handle: string;
            inProgress: boolean;
            name: string;
            runResult?:
              | { kind: "success"; returnValue: any }
              | { error: string; kind: "failed" }
              | { kind: "canceled" };
            startedAt: number;
            workId?: string;
          };
          stepNumber: number;
          workflowId: string;
        }
      >;
    };
    workflow: {
      cancel: FunctionReference<
        "mutation",
        "internal",
        { workflowId: string },
        null
      >;
      cleanup: FunctionReference<
        "mutation",
        "internal",
        { workflowId: string },
        boolean
      >;
      complete: FunctionReference<
        "mutation",
        "internal",
        {
          generationNumber: number;
          runResult:
            | { kind: "success"; returnValue: any }
            | { error: string; kind: "failed" }
            | { kind: "canceled" };
          workflowId: string;
        },
        null
      >;
      create: FunctionReference<
        "mutation",
        "internal",
        {
          maxParallelism?: number;
          onComplete?: { context?: any; fnHandle: string };
          startAsync?: boolean;
          workflowArgs: any;
          workflowHandle: string;
          workflowName: string;
        },
        string
      >;
      getStatus: FunctionReference<
        "query",
        "internal",
        { workflowId: string },
        {
          inProgress: Array<{
            _creationTime: number;
            _id: string;
            step: {
              args: any;
              argsSize: number;
              completedAt?: number;
              functionType: "query" | "mutation" | "action";
              handle: string;
              inProgress: boolean;
              name: string;
              runResult?:
                | { kind: "success"; returnValue: any }
                | { error: string; kind: "failed" }
                | { kind: "canceled" };
              startedAt: number;
              workId?: string;
            };
            stepNumber: number;
            workflowId: string;
          }>;
          logLevel: "DEBUG" | "TRACE" | "INFO" | "REPORT" | "WARN" | "ERROR";
          workflow: {
            _creationTime: number;
            _id: string;
            args: any;
            generationNumber: number;
            logLevel?: any;
            name?: string;
            onComplete?: { context?: any; fnHandle: string };
            runResult?:
              | { kind: "success"; returnValue: any }
              | { error: string; kind: "failed" }
              | { kind: "canceled" };
            startedAt?: any;
            state?: any;
            workflowHandle: string;
          };
        }
      >;
    };
  };
};
