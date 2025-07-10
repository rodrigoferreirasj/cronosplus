
export type Question = {
  text: string;
};

// NOTE: The AI flow `time-triad-analyzer` expects 12 importance questions.
// For testing purposes, we are reducing the number of questions.
export const importanceQuestions: Question[] = [
  { text: 'Tenho clareza sobre minhas 3 a 5 metas mais importantes para este ano.' },
  // { text: 'Meu planejamento diário/semanal reflete minhas metas de longo prazo.' },
  // { text: 'Dedico tempo para cuidar da minha saúde física (exercícios, alimentação, sono).' },
  // { text: 'Consigo me desconectar completamente do trabalho durante meus momentos de folga.' },
  // { text: 'Invisto tempo no meu desenvolvimento (leitura, cursos, workshops).' },
  // { text: 'Ao final do dia, tenho a sensação de que meu trabalho teve propósito e significado.' },
  // { text: 'Dedico tempo de qualidade e sem interrupções à minha família e amigos.' },
  // { text: 'Pratico a gratidão ou reservo um tempo para refletir sobre as coisas boas da vida.' },
  // { text: 'Antecipadamente, planejo e preparo-me para reuniões e projetos importantes.' },
  // { text: 'Digo "não" a pedidos que me desviam do que é verdadeiramente importante para mim.' },
  // { text: 'Dedico tempo ao meu planejamento financeiro e a cuidar do meu futuro.' },
  // { text: 'Faço pausas estratégicas durante o dia para recarregar minha energia e manter o foco.' },
];

export const urgencyQuestions: Question[] = [
  { text: 'Deixo para iniciar tarefas importantes apenas quando o prazo está se esgotando.' },
  // { text: 'Sinto que vivo em um estado de crise constante, correndo de um problema para outro.' },
  // { text: 'Com frequência, preciso adiar ou cancelar compromissos importantes para lidar com imprevistos.' },
  // { text: 'Sinto uma descarga de adrenalina ao trabalhar sob pressão e sinto que só assim produzo.' },
  // { text: 'Frequentemente, sacrifico a qualidade do meu trabalho para conseguir cumprir um prazo.' },
  // { text: 'Minha caixa de entrada de e-mails dita as prioridades do meu dia.' },
  // { text: 'Sinto sintomas físicos de estresse (dor de cabeça, cansaço extremo, insônia) devido à correria.' },
  // { text: 'Minha comunicação se torna mais ríspida ou apressada quando estou sob pressão.' },
  // { text: 'Tenho dificuldade em delegar tarefas urgentes, pois acredito que só eu posso resolvê-las a tempo.' },
  // { text: 'Sou a pessoa que todos procuram para resolver problemas de última hora.' },
  // { text: 'A frase "é para ontem" faz parte do meu vocabulário ou do meu ambiente de trabalho.' },
  // { text: 'Sinto ansiedade ao pensar na quantidade de tarefas urgentes que tenho pendentes.' },
  // { text: 'Meu planejamento é constantemente interrompido por novas urgências que surgem.' },
];

export const circumstantialQuestions: Question[] = [
  { text: 'Passo mais tempo do que gostaria navegando sem rumo em redes sociais ou sites de notícias.' },
  // { text: 'Participo de reuniões que poderiam ter sido um e-mail ou que não exigiam minha presença.' },
  // { text: 'Interrompo meu trabalho focado para checar notificações no celular a cada vibração ou som.' },
  // { text: 'Faço tarefas pequenas e irrelevantes para procrastinar o início de uma atividade importante.' },
  // { text: 'Tenho dificuldade em dizer "não" a favores ou pedidos que não são minha responsabilidade.' },
  // { text: 'Envolvo-me em conversas improdutivas (fofocas, reclamações) no ambiente de trabalho.' },
  // { text: 'Gasto tempo excessivo em detalhes insignificantes de uma tarefa (perfeccionismo desnecessário).' },
  // { text: 'Abro várias abas no navegador e acabo me perdendo no que eu estava fazendo inicialmente.' },
  // { text: 'Deixo a TV ligada como "ruído de fundo" e acabo me distraindo com ela.' },
  // { text: 'Acabo fazendo tarefas que eram responsabilidade de outra pessoa.' },
  // { text: 'Respondo a e-mails ou mensagens instantaneamente, interrompendo o que estou fazendo.' },
  // { text: 'Aceito convites ou compromissos sociais mais por obrigação do que por vontade própria.' },
  // { text: 'Sinto-me culpado(a) ou com a sensação de tempo perdido ao final de um período de trabalho.' },
  // { text: 'Reclamo da falta de tempo, mas não sei dizer exatamente onde meu tempo foi gasto.' },
];
