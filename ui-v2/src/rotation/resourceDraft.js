const fields = ['res', 'spend', 'blazeBefore']
const trackedFields = ['before', 'spend']
const pick = (draft, keys) => Object.fromEntries(Object.entries(draft).filter(([key]) => keys.includes(key)))

export function resourceDraft(draft) {
  const patch = pick(draft, fields)
  const tracked = pick(draft.resourceOverrides ?? {}, trackedFields)
  if (Object.keys(tracked).length) patch.resourceOverrides = tracked
  return patch
}

export function parsedResourceFields(parsed, draft) {
  return pick(parsed, Object.keys(draft))
}

export function mergeResourceDraft(row, draft) {
  if (!draft.resourceOverrides) return draft
  return { ...draft, resourceOverrides: { ...row.resourceOverrides, ...draft.resourceOverrides } }
}
