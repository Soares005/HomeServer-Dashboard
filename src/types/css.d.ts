/**
 * Declarações de tipo para imports de CSS.
 *
 * CSS Modules (*.module.css) exportam um objeto de classes mapeando nomes de classe
 * para strings geradas. Imports side-effect (*.css) são usados apenas para efeitos
 * colaterais (variáveis CSS, etc.) e não exportam valores significativos.
 */

declare module '*.module.css' {
  const classes: { [key: string]: string };
  export default classes;
}

declare module '*.css' {
  const content: { [key: string]: string };
  export default content;
}
