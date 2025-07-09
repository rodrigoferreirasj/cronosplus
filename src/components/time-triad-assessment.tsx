
"use client";

import { useState, useMemo, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { Gem, AlarmClock, Wind, Loader, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { importanceQuestions, urgencyQuestions, circumstantialQuestions } from '@/lib/questions';
import { submitAssessment } from '@/app/actions';
import type { TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import ResultsCard from './results-card';

const formSchema = z.object({
  answers: z.array(z.string().min(1, 'Por favor, responda a esta pergunta.')),
});

type ShuffledQuestion = {
  text: string;
  sphere: 'importance' | 'urgency' | 'circumstantial';
  originalIndex: number;
};

type AssessmentStep = 'welcome' | 'questions' | 'loading' | 'results';

export default function TimeTriadAssessment() {
  const [step, setStep] = useState<AssessmentStep>('welcome');
  const [result, setResult] = useState<TimeTriadOutput | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [allQuestions, setAllQuestions] = useState<ShuffledQuestion[]>([]);

  const { toast } = useToast();

  const totalQuestions = allQuestions.length;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      answers: [],
    },
  });

  useEffect(() => {
    if (step === 'questions' && allQuestions.length === 0) {
      const mappedImportance = importanceQuestions.map((q, i) => ({ ...q, sphere: 'importance' as const, originalIndex: i }));
      const mappedUrgency = urgencyQuestions.map((q, i) => ({ ...q, sphere: 'urgency' as const, originalIndex: i }));
      const mappedCircumstantial = circumstantialQuestions.map((q, i) => ({ ...q, sphere: 'circumstantial' as const, originalIndex: i }));
      
      const combined = [...mappedImportance, ...mappedUrgency, ...mappedCircumstantial];
      
      // Shuffle array
      for (let i = combined.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [combined[i], combined[j]] = [combined[j], combined[i]];
      }
      
      setAllQuestions(combined);
      form.reset({ answers: new Array(combined.length).fill('') });
    }
  }, [step, allQuestions.length, form]);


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
    form.reset();
    setResult(null);
    setCurrentQuestionIndex(0);
    setAllQuestions([]);
    setStep('welcome');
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
  
  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const renderContent = () => {
    switch(step) {
      case 'welcome':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <CardHeader>
              <CardTitle className="text-2xl">Bem-vindo(a) ao Teste da Tríade do Tempo</CardTitle>
              <CardDescription>
                Vamos descobrir como você utiliza seu tempo. Para cada frase a seguir, avalie com que frequência ela descreve seu comportamento.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-4 p-4 bg-secondary/50 rounded-lg">
                <Gem className="h-8 w-8 text-blue-500 mt-1" />
                <div>
                  <h3 className="font-semibold text-primary-foreground">Importância</h3>
                  <p className="text-sm text-muted-foreground">Atividades que trazem resultados significativos a longo prazo e estão alinhadas com suas metas e valores.</p>
                </div>
              </div>
               <div className="flex items-start gap-4 p-4 bg-secondary/50 rounded-lg">
                <AlarmClock className="h-8 w-8 text-red-500 mt-1" />
                <div>
                  <h3 className="font-semibold text-primary-foreground">Urgência</h3>
                  <p className="text-sm text-muted-foreground">Atividades com prazo iminente, que geram estresse e a sensação de estar sempre "apagando incêndios".</p>
                </div>
              </div>
               <div className="flex items-start gap-4 p-4 bg-secondary/50 rounded-lg">
                <Wind className="h-8 w-8 text-yellow-500 mt-1" />
                <div>
                  <h3 className="font-semibold text-primary-foreground">Circunstancial</h3>
                  <p className="text-sm text-muted-foreground">Atividades desnecessárias, que não geram resultados e são feitas por hábito ou distração.</p>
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
              <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                  <Loader className="h-16 w-16 animate-spin text-primary" />
                  <p className="text-xl text-muted-foreground">Preparando o questionário...</p>
              </div>
            );
        }

        const currentQuestion = allQuestions[currentQuestionIndex];

        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <CardHeader>
                    <Progress value={(currentQuestionIndex / totalQuestions) * 100} className="w-full" />
                    <CardTitle className="text-2xl pt-4">Pergunta {currentQuestionIndex + 1} de {totalQuestions}</CardTitle>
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
                                  <FormItem className="space-y-4">
                                      <FormLabel className="text-lg font-semibold">{currentQuestion.text}</FormLabel>
                                      <FormControl>
                                          <RadioGroup
                                              onValueChange={field.onChange}
                                              value={field.value}
                                              className="flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-3 pt-2"
                                          >
                                              {scale.map(item => (
                                                  <FormItem key={item.value} className="flex items-center space-x-2 space-y-0">
                                                      <FormControl>
                                                          <RadioGroupItem value={item.value} />
                                                      </FormControl>
                                                      <FormLabel className="font-normal">{item.label}</FormLabel>
                                                  </FormItem>
                                              ))}
                                          </RadioGroup>
                                      </FormControl>
                                      <FormMessage />
                                  </FormItem>
                              )}
                          />
                      </motion.div>
                  </AnimatePresence>
                </CardContent>
                <CardFooter className="flex justify-between">
                    <Button type="button" variant="outline" onClick={handleBack} disabled={currentQuestionIndex === 0}>
                        <ArrowLeft className="mr-2" /> Voltar
                    </Button>
                    <Button type="button" onClick={handleNext} size="lg">
                        {currentQuestionIndex === totalQuestions - 1 ? 'Finalizar e Ver Resultado' : 'Próxima'}
                        <ArrowRight className="ml-2" />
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
                <p className="text-xl text-muted-foreground">Analisando suas respostas...</p>
            </div>
        );
      case 'results':
        return result ? <ResultsCard result={result} onReset={handleReset} /> : null;
    }
  }

  return (
    <Card className="w-full">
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
