import { WorkflowManager, vWorkflowId } from '@convex-dev/workflow';
import { components } from './_generated/api';

export const workflow = new WorkflowManager(components.workflow);
export { vWorkflowId };
