import { TextInput, type TextInputProps } from './Fields.js';

export function MoneyInput({
  rawText,
  onRawTextChange,
  currency,
  label,
  ...props
}: Omit<TextInputProps, 'value' | 'onValueChange' | 'type' | 'inputMode'> & {
  rawText: string;
  onRawTextChange: (value: string) => void;
  currency: 'INR';
}) {
  if (currency !== 'INR') throw Error('Unsupported money input currency');
  return (
    <TextInput
      {...props}
      label={label + ' (INR)'}
      value={rawText}
      onValueChange={onRawTextChange}
      type="text"
      inputMode="decimal"
    />
  );
}
