
import { NextResponse } from 'next/server';
import { send } from '@emailjs/nodejs';

export async function GET() {
  try {
    const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    if (!serviceId || !templateId || !publicKey || !privateKey) {
      throw new Error("Uma ou mais credenciais do EmailJS não foram encontradas nas variáveis de ambiente.");
    }

    const templateParams = {
      user_origem: "TESTE DE ROTA",
      user_name: "Usuário de Teste",
      user_position: "Testador de Software",
      user_company: "Empresa Fictícia",
      user_email: "teste@example.com",
      user_whatsapp: "(00) 98765-4321",
      assessment_name: "Tríade do Tempo (TESTE)",
      timestamp: new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      assessment_summary_block: "Esfera Dominante: Importância (TESTE)",
      assessment_details_block: `
        Pontuação Importância: 60 (50.0%)
        Pontuação Urgência: 30 (25.0%)
        Pontuação Circunstancial: 30 (25.0%)
      `.trim(),
      assessment_tags: "#teste #cronos-plus #triade-do-tempo",
      to_email: 'rodrigo@pontosfortes.com.br',
    };

    console.log("Tentando enviar e-mail com os seguintes parâmetros:", templateParams);
    console.log("Service ID:", serviceId);
    console.log("Template ID:", templateId);
    console.log("Public Key:", publicKey);

    const response = await send(
        serviceId,
        templateId,
        templateParams,
        {
            publicKey: publicKey,
            privateKey: privateKey,
        }
    );

    console.log("Resposta do EmailJS:", response);

    if (response.status === 200) {
        return NextResponse.json({ success: true, message: 'E-mail de teste enviado com sucesso!', response });
    } else {
        throw new Error(`O EmailJS retornou um erro: ${response.status} ${response.text}`);
    }

  } catch (error: any) {
    console.error("Erro ao enviar e-mail de teste:", error);
    return NextResponse.json(
        { success: false, error: error.message || 'Ocorreu um erro desconhecido.' },
        { status: 500 }
    );
  }
}
