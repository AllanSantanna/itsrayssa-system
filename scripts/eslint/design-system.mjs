/**
 * Regra local `design-system/official-controls`: cada tipo de dado tem um
 * controle oficial (docs/design-system/components.md, "Qual controle usar").
 * Os elementos nativos só podem aparecer dentro do componente oficial que os
 * encapsula; em qualquer outro arquivo, use o componente.
 */
const officialFiles = {
  select: 'src/shared/components/SelectInput.tsx',
  date: 'src/shared/components/DateInput.tsx',
};

const colorLiteral =
  /(^|[\s,(])#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/i;

function literalValue(node) {
  if (node?.type === 'Literal') return node.value;
  if (node?.type === 'JSXExpressionContainer')
    return literalValue(node.expression);
  return undefined;
}

function attribute(node, name) {
  return node.attributes.find(
    (item) => item.type === 'JSXAttribute' && item.name.name === name,
  );
}

export default {
  rules: {
    'official-controls': {
      meta: {
        type: 'problem',
        schema: [],
        messages: {
          buttonType:
            'Declare type="button" ou type="submit" no botão. Consulte docs/design-system/accessibility.md.',
          select:
            'Use SelectInput para escolhas. Consulte "Qual controle usar" em docs/design-system/components.md.',
          date: 'Use DateInput (calendário do sistema) para datas; não use o seletor do navegador. Consulte "Qual controle usar" em docs/design-system/components.md.',
          number:
            'Não use input type="number": quantidade inteira usa NumberStepper, decimal usa texto com inputMode="decimal" e dinheiro usa MoneyInput. Consulte docs/design-system/components.md.',
          color:
            'Use tokens de cor (var(--color-*)) em vez de cores literais. Consulte docs/design-system/colors.md.',
        },
      },
      create(context) {
        const file = context.filename.replaceAll('\\', '/');
        const inside = (official) => file.endsWith(official);
        return {
          JSXOpeningElement(node) {
            if (node.name.type !== 'JSXIdentifier') return;
            const name = node.name.name;
            if (name === 'button' && !attribute(node, 'type'))
              context.report({ node, messageId: 'buttonType' });
            if (name === 'select' && !inside(officialFiles.select))
              context.report({ node, messageId: 'select' });
            if (name === 'input') {
              const type = literalValue(attribute(node, 'type')?.value);
              if (
                ['date', 'month', 'week', 'time', 'datetime-local'].includes(
                  type,
                ) &&
                !inside(officialFiles.date)
              )
                context.report({ node, messageId: 'date' });
              if (type === 'number')
                context.report({ node, messageId: 'number' });
            }
          },
          JSXAttribute(node) {
            if (node.name.name !== 'style') return;
            const source = context.sourceCode.getText(node);
            if (colorLiteral.test(source))
              context.report({ node, messageId: 'color' });
          },
        };
      },
    },
  },
};
