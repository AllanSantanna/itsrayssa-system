import { useState } from 'react';
import { useFieldControl } from '../forms/fieldContext';
import { centsFromTyping, centsToDecimal, formatCents } from '../money/money';

/**
 * Controle oficial de valor em reais. A professora digita só números e o
 * campo formata (`15000` → R$ 150,00). O `FormData` recebe, em `name`, o
 * decimal canônico (`150.00`) num campo oculto; leia com `readCents`.
 */
export function MoneyInput({
  name,
  defaultCents,
  required = false,
}: {
  name: string;
  defaultCents?: number;
  required?: boolean;
}) {
  const field = useFieldControl();
  const [cents, setCents] = useState<number | null>(defaultCents ?? null);
  return (
    <>
      <input
        className="control"
        inputMode="numeric"
        autoComplete="off"
        placeholder="R$ 0,00"
        required={required}
        {...field}
        value={cents === null ? '' : formatCents(cents)}
        onChange={(event) => setCents(centsFromTyping(event.target.value))}
      />
      <input
        type="hidden"
        name={name}
        value={cents === null ? '' : centsToDecimal(cents)}
      />
    </>
  );
}
