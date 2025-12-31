
'use server';

import { z } from 'zod';
import { send } from '@emailjs/nodejs';
import { analyzeTimeTriad, TimeTriadInput, TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import { importanceQuestions, urgencyQuestions, circumstantialQuestions } from '@/lib/questions';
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

    try {
        const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
        const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
        const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
        const privateKey = process.env.EMAILJS_PRIVATE_KEY;

        if (!serviceId || !templateId || !publicKey || !privateKey) {
          throw new Error("EmailJS credentials not found in environment variables.");
        }
        
        const totalScore = result.importanceScore + result.urgencyScore + result.circumstantialScore;
        const percentages = {
            Importância: totalScore > 0 ? (result.importanceScore / totalScore) * 100 : 0,
            Urgência: totalScore > 0 ? (result.urgencyScore / totalScore) * 100 : 0,
            Circunstancial: totalScore > 0 ? (result.circumstantialScore / totalScore) * 100 : 0,
        };

        const templateParams = {
          user_origem: "Cronos+ Assessment",
          user_name: `${userData.firstName} ${userData.lastName}`,
          user_position: userData.role,
          user_company: userData.company,
          user_email: userData.email,
          user_whatsapp: userData.whatsapp,
          assessment_name: "Tríade do Tempo",
          timestamp: new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
          assessment_summary_block: `Esfera Dominante: ${result.dominantSphere}`,
          assessment_details_block: `
            Pontuação Importância: ${result.importanceScore} (${percentages.Importância.toFixed(1)}%)
            Pontuação Urgência: ${result.urgencyScore} (${percentages.Urgência.toFixed(1)}%)
            Pontuação Circunstancial: ${result.circumstantialScore} (${percentages.Circunstancial.toFixed(1)}%)
          `.trim(),
          assessment_tags: "#cronos-plus #triade-do-tempo",
          to_email: 'rodrigo@pontosfortes.com.br',
        };
        
        await send(
            serviceId,
            templateId,
            templateParams,
            {
                publicKey: publicKey,
                privateKey: privateKey,
            }
        );

    } catch (emailError) {
        console.error("Failed to send email with EmailJS:", emailError);
        // We don't block the user flow if email fails, just log it.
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
