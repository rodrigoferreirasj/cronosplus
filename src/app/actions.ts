
'use server';

import { z } from 'zod';
import { analyzeTimeTriad, TimeTriadInput, TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import { importanceQuestions, urgencyQuestions, circumstantialQuestions } from '@/lib/questions';

const formSchema = z.object({
  importance: z.array(z.coerce.number().min(1).max(5)).length(importanceQuestions.length),
  urgency: z.array(z.coerce.number().min(1).max(5)).length(urgencyQuestions.length),
  circumstantial: z.array(z.coerce.number().min(1).max(5)).length(circumstantialQuestions.length),
});

type ServerActionResult = {
    success: true;
    data: TimeTriadOutput;
} | {
    success: false;
    error: string;
    details?: any;
};

export async function submitAssessment(data: z.infer<typeof formSchema>): Promise<ServerActionResult> {
  try {
    const validatedData = formSchema.parse(data);

    // Adapt data to match AI flow schema
    // The AI flow expects 12 importance, 13 urgency, and 15 circumstantial responses.
    const timeTriadInput: TimeTriadInput = {
      importanceResponses: validatedData.importance,
      urgencyResponses: validatedData.urgency,
      // We have 14 circumstantial questions, so we pad with a neutral '3' to match the AI's expectation of 15.
      circumstantialResponses: [...validatedData.circumstantial, 3],
    };

    const result = await analyzeTimeTriad(timeTriadInput);
    return { success: true, data: result };
  } catch (error) {
    console.error("Error in submitAssessment:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Dados inválidos fornecidos.', details: error.errors };
    }
    return { success: false, error: 'Ocorreu um erro inesperado durante a análise. Por favor, tente novamente.' };
  }
}
