import { useState } from 'react';
import { useFieldControl } from '../forms/fieldContext';
import { editPhone, formatPhone } from '../phone/phone';

/**
 * Controle oficial de telefone. A professora digita só os números e o campo
 * formata enquanto ela digita (`11912345678` → `(11) 91234-5678`). Abre o
 * teclado de telefone no celular. Use dentro de `Field`; valide com
 * `isCompletePhone` ao salvar.
 */
export function PhoneInput({
  name,
  defaultValue = '',
  required = false,
}: {
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  const field = useFieldControl();
  const [value, setValue] = useState(() => formatPhone(defaultValue));
  return (
    <input
      type="tel"
      className="control"
      name={name}
      inputMode="tel"
      autoComplete="off"
      placeholder="(11) 91234-5678"
      required={required}
      {...field}
      value={value}
      onChange={(event) =>
        setValue(
          editPhone(
            value,
            event.target.value,
            event.target.selectionStart ?? event.target.value.length,
          ),
        )
      }
    />
  );
}
