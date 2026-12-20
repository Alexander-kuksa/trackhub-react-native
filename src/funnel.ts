import {encodeBoundedJSON} from './bounded-json';
import type {EventOptions, EventParameters, FunnelContext, OrderContext} from './types';

const keys = new Set(['feature','placement','funnel','step','acquisition','variant','paywall','sku','plan','offer','attempt','outcome']);
const outcomes = new Set(['pending','cancelled','failed','success','restored']);
const label = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;
const product = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,255}$/;

function context(value: FunnelContext): EventParameters {
  const safe = JSON.parse(encodeBoundedJSON(value));
  if (!safe || typeof safe !== 'object' || Array.isArray(safe)) throw new TypeError('TrackHub: invalid context');
  for (const [key, text] of Object.entries(safe)) {
    if (!keys.has(key) || typeof text !== 'string' ||
        !(key === 'outcome' ? outcomes.has(text) : (key === 'sku' ? product : label).test(text))) {
      throw new TypeError('TrackHub: invalid funnel label');
    }
  }
  return {...safe, v: 1, wrapper: 'rn_0.1.5'};
}

export function eventPayload(options: EventOptions, placement?: string | null) {
  const safe = JSON.parse(encodeBoundedJSON(options)) as EventOptions;
  const {context: input, ...rest} = safe;
  if (rest.partnerParams?.th_funnel !== undefined) throw new TypeError('TrackHub: reserved parameter');
  if (!input) return rest;
  const f = context(input);
  if (placement) f.placement = placement;
  return {...rest, partnerParams: {...rest.partnerParams, th_funnel: f}};
}

export function orderPayload(order: string, sku: string | undefined, input: OrderContext) {
  const f = context(input);
  if (!sku || !product.test(sku) || (f.sku && f.sku !== sku) || !product.test(order) || !f.attempt
    || (f.outcome && f.outcome !== 'success')) throw new TypeError('TrackHub: invalid order context');
  return {name:'th_order_context', partnerParams:{th_funnel:{...f, sku, order, outcome:'success'}},
    deduplicationId: order};
}
