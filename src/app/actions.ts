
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
    
    const timeTriadInput: TimeTriadInput = {
      importanceResponses: validatedData.importance,
      urgencyResponses: validatedData.urgency,
      circumstantialResponses: validatedData.circumstantial,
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
