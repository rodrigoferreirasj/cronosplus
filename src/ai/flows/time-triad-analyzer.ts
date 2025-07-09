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
  circumstantialResponses: z.array(z.number().min(1).max(5)).length(15).describe('An array of 15 numbers, each representing the user response (1-5) to the Circumstantial questions.'),
});
export type TimeTriadInput = z.infer<typeof TimeTriadInputSchema>;

const TimeTriadOutputSchema = z.object({
  importanceScore: z.number().describe('The total score for the Importance sphere.'),
  urgencyScore: z.number().describe('The total score for the Urgency sphere.'),
  circumstantialScore: z.number().describe('The total score for the Circumstantial sphere.'),
  dominantSphere: z.string().describe('The sphere (Importance, Urgency, or Circumstantial) with the highest score.'),
  analysis: z.string().describe('An analysis of the user time allocation across the three spheres, and personalized recommendations.'),
});
export type TimeTriadOutput = z.infer<typeof TimeTriadOutputSchema>;

export async function analyzeTimeTriad(input: TimeTriadInput): Promise<TimeTriadOutput> {
  return analyzeTimeTriadFlow(input);
}

const prompt = ai.definePrompt({
  name: 'timeTriadAnalysisPrompt',
  input: {schema: TimeTriadInputSchema},
  output: {schema: TimeTriadOutputSchema},
  prompt: `You are an expert in time management and productivity, specializing in the Time Triad methodology. You are analyzing a user's time allocation based on their responses to a series of questions related to Importance, Urgency, and Circumstantial activities.

  The user has provided the following responses (1-5) for each sphere:

  Importance Responses: {{{importanceResponses}}}
  Urgency Responses: {{{urgencyResponses}}}
  Circumstantial Responses: {{{circumstantialResponses}}}

  Calculate the total score for each sphere by summing the responses. Determine the dominant sphere (the sphere with the highest score). Provide an analysis of the user's time allocation across the three spheres. Offer personalized recommendations on how the user can shift their time and energy towards the Importance sphere, reducing time spent on Urgency and Circumstantial activities.

  Your analysis should include specific, actionable steps the user can take to improve their time management skills and increase their focus on high-impact activities. Take into consideration that high scores for Urgency and Circumstantial spheres indicate the need for better planning, prioritization, and delegation skills.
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

    const {output} = await prompt({
      ...input,
      importanceResponses: input.importanceResponses,
      urgencyResponses: input.urgencyResponses,
      circumstantialResponses: input.circumstantialResponses,
    });

    output!.importanceScore = importanceScore
    output!.urgencyScore = urgencyScore
    output!.circumstantialScore = circumstantialScore

    let dominantSphere = 'Importance';
    if (urgencyScore > importanceScore && urgencyScore > circumstantialScore) {
      dominantSphere = 'Urgency';
    } else if (circumstantialScore > importanceScore && circumstantialScore > urgencyScore) {
      dominantSphere = 'Circumstantial';
    }

    output!.dominantSphere = dominantSphere;

    return output!;
  }
);
