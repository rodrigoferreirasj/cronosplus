
"use client";

import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Gem, AlarmClock, Wind, Loader, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Cookies from 'js-cookie';


import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { importanceQuestions, urgencyQuestions, circumstantialQuestions } from '@/lib/questions';
import { submitAssessment } from '@/app/actions';
import type { TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import ResultsCard from './results-card';
import { cn } from '@/lib/utils';

const formSchema = z.object({
  answers: z.array(z.string().min(1, 'Por favor, responda a esta pergunta.')),
});

type ShuffledQuestion = {
  text: string;
  sphere: 'importance' | 'urgency' | 'circumstantial';
  originalIndex: number;
};

type AssessmentStep = 'welcome' | 'questions' | 'loading' | 'results';

const COOKIE_NAME = 'cronos-plus-results';

export default function TimeTriadAssessment() {
  const [step, setStep] = useState<AssessmentStep>('welcome');
  const [result, setResult] = useState<TimeTriadOutput | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [allQuestions, setAllQuestions] = useState<ShuffledQuestion[]>([]);
  const [isReady, setIsReady] = useState(false);

  const { toast } = useToast();

  const totalQuestions = allQuestions.length;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      answers: [],
    },
  });

  useEffect(() => {
    // This logic now only runs on the client, preventing hydration errors.
    const savedResult = Cookies.get(COOKIE_NAME);
    if (savedResult) {
      try {
        const parsedResult = JSON.parse(savedResult);
        if (parsedResult.analysis && parsedResult.dominantSphere) {
          setResult(parsedResult);
          setStep('results');
          setIsReady(true);
          return;
        }
      } catch (error) {
        console.error("Failed to parse results from cookie", error);
        Cookies.remove(COOKIE_NAME);
      }
    }

    const mappedImportance = importanceQuestions.map((q, i) => ({ ...q, sphere: 'importance' as const, originalIndex: i }));
    const mappedUrgency = urgencyQuestions.map((q, i) => ({ ...q, sphere: 'urgency' as const, originalIndex: i }));
    const mappedCircumstantial = circumstantialQuestions.map((q, i) => ({ ...q, sphere: 'circumstantial' as const, originalIndex: i }));
    
    const combined = [...mappedImportance, ...mappedUrgency, ...mappedCircumstantial];
    
    // Fisher-Yates shuffle algorithm
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    
    setAllQuestions(combined);
    form.reset({ answers: new Array(combined.length).fill('') });
    setIsReady(true);
  }, [form]);


  async function onSubmit(data: z.infer<typeof formSchema>) {
    setStep('loading');

    const separatedAnswers = {
      importance: new Array(importanceQuestions.length).fill(0),
      urgency: new Array(urgencyQuestions.length).fill(0),
      circumstantial: new Array(circumstantialQuestions.length).fill(0),
    };

    allQuestions.forEach((question, index) => {
      const answerValue = Number(data.answers[index]);
      separatedAnswers[question.sphere][question.originalIndex] = answerValue;
    });

    const response = await submitAssessment(separatedAnswers);

    if (response.success) {
      setResult(response.data);
      setStep('results');
      Cookies.set(COOKIE_NAME, JSON.stringify(response.data), { expires: 365 });
    } else {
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
    setResult(null);
    setCurrentQuestionIndex(0);
    setAllQuestions([]);
    setIsReady(false);
    setStep('welcome');
    
    // Re-trigger useEffect to shuffle questions again
    const mappedImportance = importanceQuestions.map((q, i) => ({ ...q, sphere: 'importance' as const, originalIndex: i }));
    const mappedUrgency = urgencyQuestions.map((q, i) => ({ ...q, sphere: 'urgency' as const, originalIndex: i }));
    const mappedCircumstantial = circumstantialQuestions.map((q, i) => ({ ...q, sphere: 'circumstantial' as const, originalIndex: i }));
    const combined = [...mappedImportance, ...mappedUrgency, ...mappedCircumstantial];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    setAllQuestions(combined);
    form.reset({ answers: new Array(combined.length).fill('') });
    setIsReady(true);
  };

  const handleNext = async () => {
    const isAnswered = await form.trigger(`answers.${currentQuestionIndex}`);
    if (isAnswered) {
      if (currentQuestionIndex < totalQuestions - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
      } else {
        await form.handleSubmit(onSubmit)();
      }
    }
  };

  const handleAnswer = (value: string) => {
    form.setValue(`answers.${currentQuestionIndex}`, value);
    setTimeout(() => {
      handleNext();
    }, 200);
  };
  
  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };
  
  if (!isReady) {
    return (
      <Card className="bg-[#322E46] text-white w-full border-none">
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 text-white">
            <Loader className="h-16 w-16 animate-spin text-primary" />
            <p className="text-xl">Carregando...</p>
        </div>
      </Card>
    );
  }

  const renderContent = () => {
    switch(step) {
      case 'welcome':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <CardHeader>
              <CardTitle className="text-2xl text-white">Bem-vindo(a) ao Teste da Tríade do Tempo</CardTitle>
              <CardDescription className="text-gray-300">
                Vamos descobrir como você utiliza seu tempo. Para cada frase a seguir, avalie com que frequência ela descreve seu comportamento.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-4 p-4 bg-white rounded-lg border">
                <Gem className="h-8 w-8 text-green-600 mt-1" />
                <div>
                  <h3 className="font-semibold text-green-800">Importância</h3>
                  <p className="text-sm text-gray-600">Atividades que trazem resultados significativos a longo prazo e estão alinhadas com suas metas e valores.</p>
                </div>
              </div>
               <div className="flex items-start gap-4 p-4 bg-white rounded-lg border">
                <AlarmClock className="h-8 w-8 text-red-600 mt-1" />
                <div>
                  <h3 className="font-semibold text-red-800">Urgência</h3>
                  <p className="text-sm text-gray-600">Atividades com prazo iminente, que geram estresse e a sensação de estar sempre "apagando incêndios".</p>
                </div>
              </div>
               <div className="flex items-start gap-4 p-4 bg-white rounded-lg border">
                <Wind className="h-8 w-8 text-orange-500 mt-1" />
                <div>
                  <h3 className="font-semibold text-orange-800">Circunstancial</h3>
                  <p className="text-sm text-gray-600">Atividades desnecessárias, que não geram resultados e são feitas por hábito ou distração.</p>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={() => setStep('questions')} className="w-full sm:w-auto" size="lg">
                Começar Avaliação <ArrowRight className="ml-2" />
              </Button>
            </CardFooter>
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
        
        if (!allQuestions.length) {
            return (
              <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 text-white">
                  <Loader className="h-16 w-16 animate-spin text-primary" />
                  <p className="text-xl">Preparando o questionário...</p>
              </div>
            );
        }

        const currentQuestion = allQuestions[currentQuestionIndex];
        const currentAnswer = form.watch(`answers.${currentQuestionIndex}`);

        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Form {...form}>
              <form onSubmit={(e) => e.preventDefault()} className="space-y-8">
                <CardHeader>
                    <Progress value={(currentQuestionIndex / totalQuestions) * 100} className="w-full" />
                    <CardTitle className="text-2xl pt-4 text-white">Pergunta {currentQuestionIndex + 1} de {totalQuestions}</CardTitle>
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
                                      <FormLabel className="text-xl font-semibold text-white text-center block">{currentQuestion.text}</FormLabel>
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
                    <Button type="button" variant="outline" onClick={handleBack} disabled={currentQuestionIndex === 0} className="text-blue-400 hover:text-blue-300 border-blue-400 hover:border-blue-300">
                        <ArrowLeft className="mr-2" /> Voltar
                    </Button>
                    <span className="text-sm text-gray-400">Pressione Enter ou clique para avançar</span>
                    <Button type="button" onClick={handleNext} disabled={!currentAnswer}>
                        Próxima <ArrowRight className="ml-2" />
                    </Button>
                </CardFooter>
              </form>
            </Form>
          </motion.div>
        );
      case 'loading':
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                <Loader className="h-16 w-16 animate-spin text-primary" />
                <p className="text-xl text-white">Analisando suas respostas...</p>
            </div>
        );
      case 'results':
        return result ? <ResultsCard result={result} onReset={handleReset} /> : null;
    }
  }

  return (
    <Card className={cn(
      "w-full border-none transition-colors duration-300",
      step === 'results' ? 'bg-transparent' : 'bg-[#322E46] text-white'
    )}>
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 50 }}
          transition={{ duration: 0.3 }}
        >
          {renderContent()}
        </motion.div>
      </AnimatePresence>
    </Card>
  );
}
