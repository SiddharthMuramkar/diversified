import { z } from 'zod';

/** The parts of a json-render catalog this check reads: its validator and each component's props schema. */
type Catalog = {
  validate(spec: unknown): { success: boolean };
  readonly data: { readonly components: Readonly<Record<string, { readonly props: z.ZodType }>> };
};

/** The library's multi-component spec validator unions props independently of the
 * selected type. After it passes, this also checks each element's props against the
 * exact schema of its own component, and only components the catalog holds. */
export function strictComponentProps<C extends Catalog>(catalog: C): C {
  const validateCatalogSpec = catalog.validate.bind(catalog);
  const { components } = catalog.data;
  const types = Object.keys(components) as [string, ...string[]];
  catalog.validate = function (spec: unknown) {
    const result = validateCatalogSpec(spec);
    if (!result.success) return result;
    const checked = z.object({
      elements: z.record(z.string(), z.object({
        type: z.enum(types),
        props: z.unknown(),
      }).superRefine((value, ctx) => {
        if (!components[value.type].props.safeParse(value.props).success)
          ctx.addIssue({ code: 'custom', message: 'Invalid props for selected component' });
      })),
    }).safeParse(spec);
    return checked.success ? result : { success: false, error: checked.error };
  } as C['validate'];
  return catalog;
}
