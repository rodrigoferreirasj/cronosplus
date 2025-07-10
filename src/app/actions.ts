
'use server';

import { z } from 'zod';
import { analyzeTimeTriad, TimeTriadInput, TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import { importanceQuestions, urgencyQuestions, circumstantialQuestions } from '@/lib/questions';
import { sendEmail } from '@/lib/email';

const assessmentSchema = z.object({
  importance: z.array(z.coerce.number().min(1).max(5)).length(importanceQuestions.length),
  urgency: z.array(z.coerce.number().min(1).max(5)).length(urgencyQuestions.length),
  circumstantial: z.array(z.coerce.number().min(1).max(5)).length(circumstantialQuestions.length),
});

const userInfoSchema = z.object({
    firstName: z.string(),
    lastName: z.string(),
    company: z.string(),
    role: z.string(),
    email: z.string().email(),
    whatsapp: z.string(),
});

type ServerActionResult = {
    success: true;
    data: TimeTriadOutput;
} | {
    success: false;
    error: string;
    details?: any;
};

export async function submitAssessment(
    assessmentData: z.infer<typeof assessmentSchema>,
    userData: z.infer<typeof userInfoSchema>
): Promise<ServerActionResult> {
  try {
    const validatedAssessment = assessmentSchema.parse(assessmentData);
    const validatedUser = userInfoSchema.parse(userData);
    
    const timeTriadInput: TimeTriadInput = {
      importanceResponses: validatedAssessment.importance,
      urgencyResponses: validatedAssessment.urgency,
      circumstantialResponses: validatedAssessment.circumstantial,
    };

    const result = await analyzeTimeTriad(timeTriadInput);
    
    const totalScore = result.importanceScore + result.urgencyScore + result.circumstantialScore;
    const percentages = {
        Importância: totalScore > 0 ? (result.importanceScore / totalScore) * 100 : 0,
        Urgência: totalScore > 0 ? (result.urgencyScore / totalScore) * 100 : 0,
        Circunstancial: totalScore > 0 ? (result.circumstantialScore / totalScore) * 100 : 0,
    };


    await sendEmail({
        from: validatedUser.email,
        to: "seuspontosfortes@gmail.com",
        subject: `Novo Resultado Tríade do Tempo: ${validatedUser.firstName} ${validatedUser.lastName}`,
        html: `
            <h1>Novo Resultado do Assessment da Tríade do Tempo</h1>
            <h2>Dados do Usuário:</h2>
            <ul>
                <li><strong>Nome:</strong> ${validatedUser.firstName} ${validatedUser.lastName}</li>
                <li><strong>Empresa:</strong> ${validatedUser.company}</li>
                <li><strong>Cargo:</strong> ${validatedUser.role}</li>
                <li><strong>Email:</strong> ${validatedUser.email}</li>
                <li><strong>WhatsApp:</strong> ${validatedUser.whatsapp}</li>
            </ul>
            <h2>Resultados:</h2>
            <ul>
                <li><strong>Esfera Dominante:</strong> ${result.dominantSphere}</li>
                <li><strong>Percentual Importância:</strong> ${percentages.Importância.toFixed(1)}%</li>
                <li><strong>Percentual Urgência:</strong> ${percentages.Urgência.toFixed(1)}%</li>
                <li><strong>Percentual Circunstancial:</strong> ${percentages.Circunstancial.toFixed(1)}%</li>
            </ul>
        `
    });

    return { success: true, data: result };
  } catch (error) {
    console.error("Error in submitAssessment:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Dados inválidos fornecidos.', details: error.errors };
    }
    return { success: false, error: 'Ocorreu um erro inesperado durante a análise. Por favor, tente novamente.' };
  }
}
