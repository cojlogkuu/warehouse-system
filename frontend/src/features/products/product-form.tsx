import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  moneyAmount,
  optionalText,
  pickDirtyFields,
  quantityAmount,
  requiredText,
  toNullableText,
} from '@/common/form-schemas'
import { useSaveForm } from '@/common/use-save-form'
import { Button } from '@/components/button'
import { FormError } from '@/components/form-error'
import { SelectField } from '@/components/select-field'
import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { useToast } from '@/components/use-toast'
import type { Category } from '@/features/categories/categories.types'
import { createProduct, refreshProducts, updateProduct } from '@/features/products/products.api'
import type { Product } from '@/features/products/products.types'
import type { Unit } from '@/features/units/units.types'

/** Form of an article number, the same rule as in the backend. */
const SKU_PATTERN = /^[A-Z0-9][A-Z0-9._-]*$/

const productSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Enter the SKU')
    .max(64, 'Use at most 64 characters')
    .regex(SKU_PATTERN, 'Start with a letter or digit; use letters, digits, ".", "_" and "-"'),
  name: requiredText(200, 'Enter a name'),
  description: optionalText(2000),
  categoryId: z.string().min(1, 'Choose a category'),
  unitId: z.string().min(1, 'Choose a unit'),
  supplierId: z.string(),
  price: moneyAmount,
  minStockLevel: quantityAmount,
})

/**
 * Takes the editable values of a product, or the defaults of a new one.
 *
 * @param product - The product to edit, if any.
 * @returns The values of the form.
 */
function toFormValues(product: Product | undefined): z.infer<typeof productSchema> {
  return {
    sku: product?.sku ?? '',
    name: product?.name ?? '',
    description: product?.description ?? '',
    categoryId: product?.category.id ?? '',
    unitId: product?.unit.id ?? '',
    supplierId: product?.supplier?.id ?? '',
    price: product?.price ?? '',
    minStockLevel: product?.minStockLevel ?? '0',
  }
}

/** A counterparty offered as supplier. */
export interface SupplierOption {
  /** Identifier of the counterparty. */
  supplierId: string
  /** Text of the option. */
  label: string
}

/** Props of the product form. */
interface ProductFormProps {
  /** The product to edit; omitted for a new one. */
  product?: Product | undefined
  /** Categories to choose from. */
  categories: Category[]
  /** Units to choose from. */
  units: Unit[]
  /** Suppliers to choose from. */
  suppliers: SupplierOption[]
  /** Runs after the product has been saved. */
  onSaved: (savedProduct: Product) => void
  /** Leaves the form of a new product. */
  onCancel?: (() => void) | undefined
}

/**
 * The fields of a product in two columns. Editing sends only the changed fields.
 *
 * @param props - The product, the choices and the handlers.
 * @returns The form.
 */
export function ProductForm({
  product,
  categories,
  units,
  suppliers,
  onSaved,
  onCancel,
}: ProductFormProps) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const form = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: toFormValues(product),
    // Fields the user has not touched follow changes made elsewhere
    ...(product && { values: toFormValues(product) }),
    resetOptions: { keepDirtyValues: true },
  })
  const { errors, dirtyFields, isDirty } = form.formState
  const { submitForm, isSaving, formError } = useSaveForm({
    form,
    saveValues: (formValues) => {
      const payload = {
        ...formValues,
        description: toNullableText(formValues.description),
        supplierId: toNullableText(formValues.supplierId),
      }
      return product
        ? updateProduct(product.id, pickDirtyFields(payload, dirtyFields))
        : createProduct(payload)
    },
    onSaved: async (savedProduct) => {
      form.reset(toFormValues(savedProduct), { keepDirtyValues: false })
      showToast(product ? 'Product saved' : 'Product created')
      onSaved(savedProduct)
      await refreshProducts(queryClient)
    },
    fieldMessages: {
      sku: /SKU already exists/i,
      categoryId: /^Category not found/,
      unitId: /^Unit not found/,
      supplierId: /counterparty/i,
    },
  })

  return (
    <form noValidate onSubmit={submitForm} className="flex flex-col gap-4">
      <FormError message={formError} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <TextField
          {...form.register('sku')}
          label="SKU"
          hint="Saved in capital letters"
          autoComplete="off"
          className="font-mono uppercase"
          isRequired
          error={errors.sku?.message}
        />
        <TextField
          {...form.register('name')}
          label="Name"
          isRequired
          error={errors.name?.message}
        />
        <TextArea
          {...form.register('description')}
          label="Description"
          fieldClassName="sm:col-span-2"
          error={errors.description?.message}
        />
        <SelectField
          {...form.register('categoryId')}
          label="Category"
          isRequired
          hint={categories.length === 0 ? 'Create a category first.' : undefined}
          error={errors.categoryId?.message}
        >
          <option value="">Choose a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          {...form.register('unitId')}
          label="Unit of measure"
          isRequired
          hint={units.length === 0 ? 'An administrator has to create a unit first.' : undefined}
          error={errors.unitId?.message}
        >
          <option value="">Choose a unit</option>
          {units.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.name} ({unit.code})
            </option>
          ))}
        </SelectField>
        <SelectField
          {...form.register('supplierId')}
          label="Supplier"
          hint="Active suppliers only"
          fieldClassName="sm:col-span-2"
          error={errors.supplierId?.message}
        >
          <option value="">No supplier</option>
          {suppliers.map(({ supplierId, label }) => (
            <option key={supplierId} value={supplierId}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField
          {...form.register('price')}
          label="Selling price"
          inputMode="decimal"
          autoComplete="off"
          className="text-right"
          isRequired
          error={errors.price?.message}
        />
        <TextField
          {...form.register('minStockLevel')}
          label="Minimum stock level"
          inputMode="decimal"
          autoComplete="off"
          className="text-right"
          hint="0 means no low-stock threshold"
          isRequired
          error={errors.minStockLevel?.message}
        />
      </div>
      {!product && (
        <p className="text-ink-muted text-xs">
          A new product has nothing in stock. The quantity changes through stock documents only.
        </p>
      )}
      <div className="flex justify-end gap-2 border-t pt-4">
        {onCancel ? (
          <Button disabled={isSaving} onClick={onCancel}>
            Cancel
          </Button>
        ) : (
          <Button
            disabled={!isDirty || isSaving}
            onClick={() => {
              form.reset(toFormValues(product), { keepDirtyValues: false })
            }}
          >
            Discard changes
          </Button>
        )}
        <Button
          type="submit"
          variant="primary"
          disabled={Boolean(product) && !isDirty}
          isBusy={isSaving}
        >
          {isSaving ? 'Saving…' : product ? 'Save changes' : 'Create product'}
        </Button>
      </div>
    </form>
  )
}
