/** filterFn for columns used by a faceted filter (value is the list of selected options). */
export const facetFilter = <T,>(
  row: { getValue: (id: string) => unknown },
  id: string,
  value: string[]
) => value.includes(String(row.getValue(id) as T))
