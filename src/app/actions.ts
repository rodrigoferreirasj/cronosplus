
'use server';

import { z } from 'zod';
import { analyzeTimeTriad, TimeTriadInput, TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import { importanceQuestions, urgencyQuestions, circumstantialQuestions } from '@/lib/questions';
import { sendEmail } from '@/lib/email';
import type { UserData } from '@/components/time-triad-assessment';

const assessmentSchema = z.object({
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

export async function submitAssessment(
    assessmentData: z.infer<typeof assessmentSchema>,
    userData: UserData
): Promise<ServerActionResult> {
  try {
    const validatedAssessment = assessmentSchema.parse(assessmentData);
    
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

    try {
        await sendEmail({
            from: "test@test.com",
            to: "seuspontosfortes@gmail.com",
            subject: `Novo Resultado Tríade do Tempo de ${userData.firstName}`,
            html: `
                <h1>Novo Resultado do Assessment da Tríade do Tempo</h1>
                <h2>Dados do Participante:</h2>
                <ul>
                    <li><strong>Nome:</strong> ${userData.firstName} ${userData.lastName}</li>
                    <li><strong>Email:</strong> ${userData.email}</li>
                    <li><strong>WhatsApp:</strong> ${userData.whatsapp}</li>
                    <li><strong>Empresa:</strong> ${userData.company}</li>
                    <li><strong>Cargo:</strong> ${userData.role}</li>
                </ul>
                <h2>Resultados:</h2>
                <ul>
                    <li><strong>Esfera Dominante:</strong> ${result.dominantSphere}</li>
                    <li><strong>Pontuação Importância:</strong> ${result.importanceScore} (${percentages.Importância.toFixed(1)}%)</li>
                    <li><strong>Pontuação Urgência:</strong> ${result.urgencyScore} (${percentages.Urgência.toFixed(1)}%)</li>
                    <li><strong>Pontuação Circunstancial:</strong> ${result.circumstantialScore} (${percentages.Circunstancial.toFixed(1)}%)</li>
                </ul>
            `
        });
    } catch(e) {
        // Log email error but don't fail the entire operation
        console.error("Failed to send email:", e);
    }
    

    return { success: true, data: result };
  } catch (error) {
    console.error("Error in submitAssessment:", error);
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Dados inválidos fornecidos.', details: error.errors };
    }
    return { success: false, error: 'Ocorreu um erro inesperado durante a análise. Por favor, tente novamente.' };
  }
}
