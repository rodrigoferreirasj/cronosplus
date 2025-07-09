
// src/ai/flows/time-triad-analyzer.ts
'use server';

/**
 * @fileOverview Analyzes user's time allocation across Importance, Urgency, and Circumstantial spheres based on their assessment responses.
 *
 * - analyzeTimeTriad - A function that handles the time triad analysis process.
 * - TimeTriadInput - The input type for the analyzeTimeTriad function.
 * - TimeTriadOutput - The return type for the analyzeTimeTriad function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TimeTriadInputSchema = z.object({
  importanceResponses: z.array(z.number().min(1).max(5)).length(12).describe('An array of 12 numbers, each representing the user response (1-5) to the Importance questions.'),
  urgencyResponses: z.array(z.number().min(1).max(5)).length(13).describe('An array of 13 numbers, each representing the user response (1-5) to the Urgency questions.'),
  circumstantialResponses: z.array(z.number().min(1).max(5)).length(14).describe('An array of 14 numbers, each representing the user response (1-5) to the Circumstantial questions.'),
});
export type TimeTriadInput = z.infer<typeof TimeTriadInputSchema>;

const TimeTriadOutputSchema = z.object({
  importanceScore: z.number().describe('A pontuação total para a esfera da Importância.'),
  urgencyScore: z.number().describe('A pontuação total para a esfera da Urgência.'),
  circumstantialScore: z.number().describe('A pontuação total para a esfera Circunstancial.'),
  dominantSphere: z.enum(["Importância", "Urgência", "Circunstancial"]).describe('A esfera (Importância, Urgência ou Circunstancial) com a maior pontuação.'),
  analysis: z.string().describe('Uma análise da alocação de tempo do usuário nas três esferas e recomendações personalizadas, em português do Brasil.'),
});
export type TimeTriadOutput = z.infer<typeof TimeTriadOutputSchema>;

export async function analyzeTimeTriad(input: TimeTriadInput): Promise<TimeTriadOutput> {
  return analyzeTimeTriadFlow(input);
}

const prompt = ai.definePrompt({
  name: 'timeTriadAnalysisPrompt',
  input: {schema: TimeTriadInputSchema},
  output: {schema: TimeTriadOutputSchema},
  prompt: `Você é um especialista em gestão de tempo e produtividade, especializado na metodologia da Tríade do Tempo. Sua resposta DEVE ser em português do Brasil. Você está analisando a alocação de tempo de um usuário com base em suas respostas a uma série de perguntas relacionadas a atividades de Importância, Urgência e Circunstanciais.

  O usuário forneceu as seguintes respostas (de 1 a 5) para cada esfera:

  Respostas de Importância: {{{importanceResponses}}}
  Respostas de Urgência: {{{urgencyResponses}}}
  Respostas Circunstanciais: {{{circumstantialResponses}}}

  Calcule a pontuação total para cada esfera somando as respostas. Determine a esfera dominante (a esfera com a maior pontuação). Forneça uma análise detalhada sobre a alocação de tempo do usuário entre as três esferas. Ofereça recomendações personalizadas e práticas sobre como o usuário pode direcionar seu tempo e energia para a esfera da Importância, reduzindo o tempo gasto em atividades de Urgência e Circunstanciais.

  Sua análise deve incluir passos específicos e acionáveis que o usuário pode tomar para melhorar suas habilidades de gestão do tempo e aumentar seu foco em atividades de alto impacto. Leve em consideração que pontuações altas nas esferas de Urgência e Circunstancial indicam a necessidade de melhores habilidades de planejamento, priorização e delegação. A resposta deve ser formatada com parágrafos separados por quebras de linha.
`,
});

const analyzeTimeTriadFlow = ai.defineFlow(
  {
    name: 'analyzeTimeTriadFlow',
    inputSchema: TimeTriadInputSchema,
    outputSchema: TimeTriadOutputSchema,
  },
  async input => {
    const importanceScore = input.importanceResponses.reduce((sum, response) => sum + response, 0);
    const urgencyScore = input.urgencyResponses.reduce((sum, response) => sum + response, 0);
    const circumstantialScore = input.circumstantialResponses.reduce((sum, response) => sum + response, 0);

    const {output} = await prompt(input);

    output!.importanceScore = importanceScore
    output!.urgencyScore = urgencyScore
    output!.circumstantialScore = circumstantialScore

    let dominantSphere: "Importância" | "Urgência" | "Circunstancial" = 'Importância';
    if (urgencyScore >= importanceScore && urgencyScore >= circumstantialScore) {
      dominantSphere = 'Urgência';
    } else if (circumstantialScore > importanceScore && circumstantialScore > urgencyScore) {
      dominantSphere = 'Circunstancial';
    }

    output!.dominantSphere = dominantSphere;

    return output!;
  }
);
