// This is real Cedar text, evaluated by the official Cedar WASM engine.
// The service constructs all attributes from the latest committed drive.
export const rules = {
  'volunteer-claim':
    'permit(principal, action == Action::"claim", resource) when { principal.role == "volunteer" };',
  'stock-short':
    'forbid(principal, action == Action::"claim", resource) when { context.amount > resource.available };',
  'need-covered':
    'forbid(principal, action == Action::"claim", resource) when { context.amount > resource.open };',
  'assigned-runner':
    'permit(principal, action in [Action::"pick", Action::"release", Action::"split", Action::"return"], resource) when { principal.role == "volunteer" && principal == resource.owner };',
  'coordinator-stock':
    'permit(principal, action == Action::"donate", resource) when { principal.role == "coordinator" };',
  'shelter-need':
    'permit(principal, action == Action::"need", resource) when { principal.role == "coordinator" || (principal.role == "keeper" && principal.site == resource.site) };',
  'shelter-receipt':
    'permit(principal, action == Action::"receive", resource) when { principal.role == "keeper" && principal.site == resource.site && resource.onRoad };',
  'no-self-sign':
    'forbid(principal, action == Action::"receive", resource) when { principal == resource.owner };',
};

export function authorize(cedar, user, cmd, attrs) {
  const principal = { type: 'Person', id: user.id };
  const resource = {
    type: 'Dispatch',
    id: cmd.run || [cmd.hub, cmd.site, cmd.kind].filter(Boolean).join('/'),
  };
  const action = { type: 'Action', id: cmd.action };
  const call = {
    principal,
    action,
    resource,
    context: { amount: cmd.qty || 0 },
    policies: { staticPolicies: rules },
    entities: [
      { uid: principal, attrs: { role: user.role, site: user.site || '-' }, parents: [] },
      {
        uid: resource,
        attrs: { ...attrs, owner: { __entity: { type: 'Person', id: attrs.owner || 'unassigned' } } },
        parents: [],
      },
    ],
  };
  const answer = cedar.isAuthorized(call);
  if (answer.type !== 'success' || answer.response.diagnostics.errors.length) {
    throw new Error('Cedar evaluation failed. No inventory changes were saved.');
  }
  return {
    engine: cedar.getCedarVersion(),
    ...answer.response,
    attrs,
    amount: call.context.amount,
    resource: resource.id,
  };
}
