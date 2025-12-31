"use client";

import { useState, useEffect, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { Gem, AlarmClock, Wind, Loader, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Cookies from 'js-cookie';
import emailjs from '@emailjs/browser';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { importanceQuestions, urgencyQuestions, circumstantialQuestions } from '@/lib/questions';
import { submitAssessment } from '@/app/actions';
import type { TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import ResultsCard from './results-card';
import { cn } from '@/lib/utils';

const userInfoSchema = z.object({
  firstName: z.string().min(2, 'Nome é obrigatório.'),
  lastName: z.string().min(2, 'Sobrenome é obrigatório.'),
  company: z.string().min(2, 'Empresa é obrigatória.'),
  role: z.string().min(2, 'Cargo é obrigatório.'),
  email: z.string().email('E-mail inválido.'),
  whatsapp: z.string().min(14, 'WhatsApp inválido.'),
});

const allQuestionsRaw = [
    ...importanceQuestions.map((q, i) => ({ ...q, sphere: 'importance' as const, originalIndex: i })),
    ...urgencyQuestions.map((q, i) => ({ ...q, sphere: 'urgency' as const, originalIndex: i })),
    ...circumstantialQuestions.map((q, i) => ({ ...q, sphere: 'circumstantial' as const, originalIndex: i })),
];

const assessmentSchema = z.object({
  answers: z.array(z.string().min(1, 'Por favor, responda a esta pergunta.')).length(allQuestionsRaw.length),
});

const combinedSchema = userInfoSchema.merge(assessmentSchema);

export type UserData = z.infer<typeof userInfoSchema>;

type ShuffledQuestion = {
  text: string;
  sphere: 'importance' | 'urgency' | 'circumstantial';
  originalIndex: number;
};

type AssessmentStep = 'loading' | 'welcome' | 'userInfo' | 'questions' | 'results';

const COOKIE_NAME = 'cronos-plus-results';
const USER_DATA_COOKIE_NAME = 'cronos-plus-user';

const formatWhatsapp = (value: string) => {
  if (!value) return "";
  value = value.replace(/\D/g,'');
  value = value.replace(/(\d{2})(\d)/,"($1) $2");
  value = value.replace(/(\d)(\d{4})$/,"$1-$2");
  return value.slice(0, 15); // (XX) XXXXX-XXXX
};


export default function TimeTriadAssessment() {
  const [step, setStep] = useState<AssessmentStep>('loading');
  const [result, setResult] = useState<TimeTriadOutput | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [allQuestions, setAllQuestions] = useState<ShuffledQuestion[]>([]);
  const [isClient, setIsClient] = useState(false);
  const isSubmittingEmail = useRef(false);

  const { toast } = useToast();

  const totalQuestions = allQuestions.length;
  
  const initialQuestions = [
      ...importanceQuestions.map((q, i) => ({ ...q, sphere: 'importance' as const, originalIndex: i })),
      ...urgencyQuestions.map((q, i) => ({ ...q, sphere: 'urgency' as const, originalIndex: i })),
      ...circumstantialQuestions.map((q, i) => ({ ...q, sphere: 'circumstantial' as const, originalIndex: i })),
  ];

  const form = useForm<z.infer<typeof combinedSchema>>({
    resolver: zodResolver(combinedSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      company: '',
      role: '',
      email: '',
      whatsapp: '',
      answers: new Array(initialQuestions.length).fill(''),
    },
  });
  
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient) return;

    const savedResult = Cookies.get(COOKIE_NAME);
    const savedUserData = Cookies.get(USER_DATA_COOKIE_NAME);

    if (savedResult && savedUserData) {
      try {
        const parsedResult = JSON.parse(savedResult);
        const parsedUserData = JSON.parse(savedUserData);
        if (parsedResult.dominantSphere && parsedUserData.email) {
          setResult(parsedResult);
          setUserData(parsedUserData);
          setStep('results');
          return;
        }
      } catch (error) {
        console.error("Failed to parse results from cookie", error);
        Cookies.remove(COOKIE_NAME);
        Cookies.remove(USER_DATA_COOKIE_NAME);
      }
    }

    const mappedImportance = importanceQuestions.map((q, i) => ({ ...q, sphere: 'importance' as const, originalIndex: i }));
    const mappedUrgency = urgencyQuestions.map((q, i) => ({ ...q, sphere: 'urgency' as const, originalIndex: i }));
    const mappedCircumstantial = circumstantialQuestions.map((q, i) => ({ ...q, sphere: 'circumstantial' as const, originalIndex: i }));
    
    const combined = [...mappedImportance, ...mappedUrgency, ...mappedCircumstantial];
    
    // Fisher-Yates shuffle
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    
    setAllQuestions(combined);
    form.reset({
        firstName: '',
        lastName: '',
        company: '',
        role: '',
        email: '',
        whatsapp: '',
        answers: new Array(combined.length).fill('') 
    });
    setStep('welcome');

  }, [isClient]);


  async function onSubmit(data: z.infer<typeof combinedSchema>) {
    if (isSubmittingEmail.current) return;
    isSubmittingEmail.current = true;
    setStep('loading');
    
    const currentUserData: UserData = {
      firstName: data.firstName,
      lastName: data.lastName,
      company: data.company,
      role: data.role,
      email: data.email,
      whatsapp: data.whatsapp,
    };
    
    setUserData(currentUserData);
    Cookies.set(USER_DATA_COOKIE_NAME, JSON.stringify(currentUserData), { expires: 365 });

    const separatedAnswers = {
      importance: new Array(importanceQuestions.length).fill(0),
      urgency: new Array(urgencyQuestions.length).fill(0),
      circumstantial: new Array(circumstantialQuestions.length).fill(0),
    };

    allQuestions.forEach((question, index) => {
      const answerValue = Number(data.answers[index]);
      separatedAnswers[question.sphere][question.originalIndex] = answerValue;
    });

    const response = await submitAssessment(separatedAnswers, currentUserData);

    if (response.success) {
      setResult(response.data);
      setStep('results');
      Cookies.set(COOKIE_NAME, JSON.stringify(response.data), { expires: 365 });
      
      // Send email with EmailJS
      try {
        const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
        const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
        const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

        if (!serviceId || !templateId || !publicKey) {
          throw new Error("EmailJS credentials not found in environment variables.");
        }
        
        const totalScore = response.data.importanceScore + response.data.urgencyScore + response.data.circumstantialScore;
        const percentages = {
            Importância: totalScore > 0 ? (response.data.importanceScore / totalScore) * 100 : 0,
            Urgência: totalScore > 0 ? (response.data.urgencyScore / totalScore) * 100 : 0,
            Circunstancial: totalScore > 0 ? (response.data.circumstantialScore / totalScore) * 100 : 0,
        };

        const templateParams = {
          user_origem: "Cronos+ Assessment",
          user_name: `${currentUserData.firstName} ${currentUserData.lastName}`,
          user_position: currentUserData.role,
          user_company: currentUserData.company,
          user_email: currentUserData.email,
          user_whatsapp: currentUserData.whatsapp,
          assessment_name: "Tríade do Tempo",
          timestamp: new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
          assessment_summary_block: `Esfera Dominante: ${response.data.dominantSphere}`,
          assessment_details_block: `
            Pontuação Importância: ${response.data.importanceScore} (${percentages.Importância.toFixed(1)}%)
            Pontuação Urgência: ${response.data.urgencyScore} (${percentages.Urgência.toFixed(1)}%)
            Pontuação Circunstancial: ${response.data.circumstantialScore} (${percentages.Circunstancial.toFixed(1)}%)
          `.trim(),
          assessment_tags: "#cronos-plus #triade-do-tempo"
        };
        
        await emailjs.send(serviceId, templateId, templateParams, publicKey);
        toast({ title: 'E-mail enviado com sucesso!', description: 'O resumo foi enviado para o administrador.' });

      } catch (error) {
        console.error("Failed to send email with EmailJS:", error);
        toast({
            variant: 'destructive',
            title: 'Erro ao Enviar E-mail',
            description: 'Não foi possível enviar o resumo dos resultados. Por favor, tente novamente.',
        });
      } finally {
        isSubmittingEmail.current = false;
      }

    } else {
      isSubmittingEmail.current = false;
      toast({
        variant: 'destructive',
        title: 'Erro na Análise',
        description: response.error,
      });
      setStep('questions');
    }
  }

  const handleReset = () => {
    Cookies.remove(COOKIE_NAME);
    Cookies.remove(USER_DATA_COOKIE_NAME);
    setResult(null);
    setUserData(null);
    setCurrentQuestionIndex(0);
    
    // Re-shuffle questions for a new test
    const mappedImportance = importanceQuestions.map((q, i) => ({ ...q, sphere: 'importance' as const, originalIndex: i }));
    const mappedUrgency = urgencyQuestions.map((q, i) => ({ ...q, sphere: 'urgency' as const, originalIndex: i }));
    const mappedCircumstantial = circumstantialQuestions.map((q, i) => ({ ...q, sphere: 'circumstantial' as const, originalIndex: i }));
    const combined = [...mappedImportance, ...mappedUrgency, ...mappedCircumstantial];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    setAllQuestions(combined);
    
    form.reset({
      firstName: '',
      lastName: '',
      company: '',
      role: '',
      email: '',
      whatsapp: '',
      answers: new Array(combined.length).fill(''),
    });
    setStep('welcome');
  };

  const handleAnswer = (value: string) => {
    form.setValue(`answers.${currentQuestionIndex}`, value, { shouldValidate: true });
  };

  const handleNext = async () => {
    const isAnswered = await form.trigger(`answers.${currentQuestionIndex}`);
    if (isAnswered && currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handleUserInfoSubmit = async () => {
    const isValid = await form.trigger(['firstName', 'lastName', 'company', 'role', 'email', 'whatsapp']);
    if(isValid) {
        setStep('questions');
    }
  }

  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };
  
  const renderLoader = () => (
    <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader className="h-16 w-16 animate-spin text-primary" />
        <p className="text-xl text-card-foreground">Carregando...</p>
    </div>
  );

  const renderContent = () => {
    if (!isClient) {
      return renderLoader();
    }
    
    switch(step) {
      case 'welcome':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
             <CardHeader>
              <CardTitle className="text-2xl sm:text-3xl text-card-foreground">Bem-vindo(a) ao Teste da Tríade do Tempo</CardTitle>
              <CardDescription className="text-card-foreground/80">
                Vamos descobrir como você utiliza seu tempo. Para cada frase a seguir, avalie com que frequência ela descreve seu comportamento.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-left">
               <div className="flex items-start gap-4 p-4 bg-white rounded-lg border border-border">
                <Gem className="h-8 w-8 text-green-400 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-foreground">Importância</h3>
                  <p className="text-sm text-foreground/80">Atividades que trazem resultados significativos a longo prazo e estão alinhadas com suas metas e valores.</p>
                </div>
              </div>
               <div className="flex items-start gap-4 p-4 bg-white rounded-lg border border-border">
                <AlarmClock className="h-8 w-8 text-red-400 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-foreground">Urgência</h3>
                  <p className="text-sm text-foreground/80">Atividades com prazo iminente, que geram estresse e a sensação de estar sempre "apagando incêndios".</p>
                </div>
              </div>
               <div className="flex items-start gap-4 p-4 bg-white rounded-lg border border-border">
                <Wind className="h-8 w-8 text-orange-400 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-foreground">Circunstancial</h3>
                  <p className="text-sm text-foreground/80">Atividades desnecessárias, que não geram resultados e são feitas por hábito ou distração.</p>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={() => setStep('userInfo')} className="w-full sm:w-auto" size="lg">
                Começar Avaliação <ArrowRight className="ml-2" />
              </Button>
            </CardFooter>
          </motion.div>
        );
      case 'userInfo':
        return (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <Form {...form}>
                    <form onSubmit={(e) => {e.preventDefault(); handleUserInfoSubmit();}} className="space-y-8">
                        <CardHeader>
                            <CardTitle className="text-2xl text-card-foreground">Informações de Contato</CardTitle>
                            <CardDescription className="text-card-foreground/80">
                                Por favor, preencha seus dados para continuar.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                               <FormField control={form.control} name="firstName" render={({ field }) => (
                                    <FormItem><FormLabel>Nome</FormLabel><FormControl><Input placeholder="Seu nome" {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                               <FormField control={form.control} name="lastName" render={({ field }) => (
                                    <FormItem><FormLabel>Sobrenome</FormLabel><FormControl><Input placeholder="Seu sobrenome" {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                            </div>
                             <FormField control={form.control} name="company" render={({ field }) => (
                                <FormItem><FormLabel>Empresa</FormLabel><FormControl><Input placeholder="Nome da sua empresa" {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                            <FormField control={form.control} name="role" render={({ field }) => (
                                <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input placeholder="Seu cargo" {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                             <FormField control={form.control} name="email" render={({ field }) => (
                                <FormItem><FormLabel>E-mail</FormLabel><FormControl><Input type="email" placeholder="seu@email.com" {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                             <Controller
                                control={form.control}
                                name="whatsapp"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>WhatsApp</FormLabel>
                                        <FormControl>
                                            <Input 
                                                placeholder="(00) 00000-0000" 
                                                {...field} 
                                                onChange={(e) => field.onChange(formatWhatsapp(e.target.value))}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                        <CardFooter className="flex justify-end">
                            <Button type="submit" size="lg">
                                Iniciar Teste <ArrowRight className="ml-2" />
                            </Button>
                        </CardFooter>
                    </form>
                </Form>
            </motion.div>
        );
      case 'questions':
        const scale = [
            { value: '1', label: 'Nunca' },
            { value: '2', label: 'Raramente' },
            { value: '3', label: 'Às vezes' },
            { value: '4', label: 'Quase Sempre' },
            { value: '5', label: 'Sempre' },
        ];
        
        const currentQuestion = allQuestions[currentQuestionIndex];
        const currentAnswer = form.watch(`answers.${currentQuestionIndex}`);
        const isLastQuestion = currentQuestionIndex === totalQuestions - 1;

        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <CardHeader>
                    <Progress value={((currentQuestionIndex + 1) / totalQuestions) * 100} className="w-full" />
                    <CardTitle className="text-2xl pt-4 text-card-foreground">Pergunta {currentQuestionIndex + 1} de {totalQuestions}</CardTitle>
                </CardHeader>
                <CardContent className="min-h-[200px]">
                  <AnimatePresence mode="wait">
                      <motion.div
                          key={currentQuestionIndex}
                          initial={{ opacity: 0, x: 50 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -50 }}
                          transition={{ duration: 0.3 }}
                      >
                          <FormField
                              control={form.control}
                              name={`answers.${currentQuestionIndex}`}
                              render={({ field }) => (
                                  <FormItem className="space-y-6">
                                      <FormLabel className="text-xl font-semibold text-center block text-card-foreground">{currentQuestion?.text}</FormLabel>
                                      <FormControl>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 pt-4">
                                            {scale.map(item => (
                                                <Button
                                                    key={item.value}
                                                    type="button"
                                                    variant={currentAnswer === item.value ? "default" : "secondary"}
                                                    className="h-24 text-base font-semibold rounded-lg flex-1"
                                                    onClick={() => handleAnswer(item.value)}
                                                >
                                                    {item.label}
                                                </Button>
                                            ))}
                                        </div>
                                      </FormControl>
                                      <FormMessage />
                                  </FormItem>
                              )}
                          />
                      </motion.div>
                  </AnimatePresence>
                </CardContent>
                <CardFooter className="flex justify-between">
                    <Button type="button" variant="outline" onClick={handleBack} disabled={currentQuestionIndex === 0} className="text-foreground">
                        <ArrowLeft className="mr-2" /> Voltar
                    </Button>
                    
                    {isLastQuestion ? (
                        <Button type="submit" disabled={!form.watch(`answers.${currentQuestionIndex}`)}>
                            Finalizar <ArrowRight className="ml-2" />
                        </Button>
                    ) : (
                      <Button type="button" onClick={handleNext} disabled={!form.watch(`answers.${currentQuestionIndex}`)}>
                          Próxima <ArrowRight className="ml-2" />
                      </Button>
                    )}
                </CardFooter>
              </form>
            </Form>
          </motion.div>
        );
      case 'results':
        return result && userData ? <ResultsCard result={result} userData={userData} onReset={handleReset} /> : renderLoader();
      default:
        return renderLoader();
    }
  }

  const getCardClasses = () => {
     if (step === 'results') {
      return 'bg-card shadow-lg rounded-lg';
    }
    return 'shadow-lg rounded-lg bg-card text-card-foreground';
  };
  
  return (
    <Card className={cn("w-full transition-colors duration-300", getCardClasses())}>
       <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
           {renderContent()}
          </motion.div>
      </AnimatePresence>
    </Card>
  );
}