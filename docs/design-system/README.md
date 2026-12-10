# Design system

Modos claro e escuro, cada um com duas paletas: Padrão (índigo na ação
principal) e Rayssa (roxo da marca). CSS próprio, sem biblioteca de
componentes nem framework de utilitários. Todos os valores visuais vêm de
[tokens.css](../../src/shared/styles/tokens.css); as regras ficam em
[index.css](../../src/shared/styles/index.css).

| Assunto                             | Documento                          |
| ----------------------------------- | ---------------------------------- |
| Paletas, contraste e uso das cores  | [Cores](colors.md)                 |
| Família, tamanhos e hierarquia      | [Tipografia](typography.md)        |
| Espaçamentos, medidas e raios       | [Espaçamento](spacing.md)          |
| Componentes e qual controle usar    | [Catálogo](components.md)          |
| Larguras e comportamento no celular | [Responsividade](responsive.md)    |
| Teclado, foco, rótulos e avisos     | [Acessibilidade](accessibility.md) |

## Princípios

1. **Simples para a professora:** uma ação principal por painel, textos curtos,
   nada de jargão técnico. Mensagens dizem o que aconteceu e o que fazer.
2. **Celular primeiro:** toque de 44 px, campos de 16 px (sem zoom do iOS),
   teclado numérico onde couber, máscaras em telefone, data e dinheiro,
   calendário próprio e lista nativa do aparelho para escolhas longas.
3. **Confirmação honesta:** só mostrar "salvo" depois da gravação confirmada.
4. **Estado nunca só por cor:** ícone e texto acompanham verde, amarelo e
   vermelho.

## Como escolher um padrão

1. Procure no [catálogo](components.md) e numa tela do mesmo contexto.
2. Reutilize o componente e os tokens; não copie JSX para criar uma variação.
3. Se faltar algo, evolua o componente oficial (nova prop) e documente aqui.
