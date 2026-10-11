import {
  useController,
  type Control,
  type FieldValues,
  type FieldPathByValue,
} from 'react-hook-form';
import {
  TextInput,
  SelectField,
  CheckboxField,
  SwitchField,
  type TextInputProps,
  type SelectFieldProps,
  type BooleanFieldProps,
} from './Fields.js';
type Binding<T extends FieldValues, V> = { control: Control<T>; name: FieldPathByValue<T, V> };
type BoundKeys = 'value' | 'checked' | 'onValueChange' | 'name' | 'ref' | 'onBlur' | 'error';
const errorProps = (message: string | undefined): { error?: string } =>
  message === undefined ? {} : { error: message };

export function HookFormText<T extends FieldValues>({
  control,
  name,
  ...props
}: Binding<T, string> & Omit<TextInputProps, BoundKeys>) {
  const { field, fieldState } = useController({ control, name });
  if (typeof field.value !== 'string') throw Error('Controlled text requires a string default');
  return (
    <TextInput
      {...props}
      name={field.name}
      ref={field.ref}
      value={field.value}
      onValueChange={field.onChange}
      onBlur={field.onBlur}
      {...errorProps(fieldState.error?.message)}
    />
  );
}
export function HookFormSelect<T extends FieldValues>({
  control,
  name,
  ...props
}: Binding<T, string> & Omit<SelectFieldProps, BoundKeys>) {
  const { field, fieldState } = useController({ control, name });
  if (typeof field.value !== 'string')
    throw Error('Controlled selection requires a string default');
  return (
    <SelectField
      {...props}
      name={field.name}
      ref={field.ref}
      value={field.value}
      onValueChange={field.onChange}
      onBlur={field.onBlur}
      {...errorProps(fieldState.error?.message)}
    />
  );
}
export function HookFormBoolean<T extends FieldValues>({
  control,
  name,
  kind = 'checkbox',
  ...props
}: Binding<T, boolean> & Omit<BooleanFieldProps, BoundKeys> & { kind?: 'checkbox' | 'switch' }) {
  const { field, fieldState } = useController({ control, name });
  if (typeof field.value !== 'boolean')
    throw Error('Controlled selection requires a boolean default');
  const Component = kind === 'checkbox' ? CheckboxField : SwitchField;
  return (
    <Component
      {...props}
      name={field.name}
      ref={field.ref}
      checked={field.value}
      onValueChange={field.onChange}
      onBlur={field.onBlur}
      {...errorProps(fieldState.error?.message)}
    />
  );
}
