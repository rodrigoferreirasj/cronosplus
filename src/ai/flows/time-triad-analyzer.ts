// src/ai/flows/time-triad-analyzer.ts
'use server';

/**
 * @fileOverview Calculates user's time allocation scores across Importance, Urgency, and Circumstantial spheres.
 *
 * - analyzeTimeTriad - A function that handles the time triad score calculation.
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
});
export type TimeTriadOutput = z.infer<typeof TimeTriadOutputSchema>;

export async function analyzeTimeTriad(input: TimeTriadInput): Promise<TimeTriadOutput> {
  return analyzeTimeTriadFlow(input);
}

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

    let dominantSphere: "Importância" | "Urgência" | "Circunstancial" = 'Importância';
    if (urgencyScore >= importanceScore && urgencyScore >= circumstantialScore) {
      dominantSphere = 'Urgência';
    } else if (circumstantialScore > importanceScore && circumstantialScore > urgencyScore) {
      dominantSphere = 'Circunstancial';
    }

    return {
        importanceScore,
        urgencyScore,
        circumstantialScore,
        dominantSphere
    };
  }
);
