
"use client";

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { Gem, AlarmClock, Wind, Loader, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { importanceQuestions, urgencyQuestions, circumstantialQuestions } from '@/lib/questions';
import { submitAssessment } from '@/app/actions';
import type { TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import ResultsCard from './results-card';

const formSchema = z.object({
  importance: z.array(z.string()).nonempty().length(importanceQuestions.length, 'Por favor, responda a todas as perguntas de Importância.'),
  urgency: z.array(z.string()).nonempty().length(urgencyQuestions.length, 'Por favor, responda a todas as perguntas de Urgência.'),
  circumstantial: z.array(z.string()).nonempty().length(circumstantialQuestions.length, 'Por favor, responda a todas as perguntas Circunstanciais.'),
});

type AssessmentStep = 'welcome' | 'questions' | 'loading' | 'results';

export default function TimeTriadAssessment() {
  const [step, setStep] = useState<AssessmentStep>('welcome');
  const [result, setResult] = useState<TimeTriadOutput | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      importance: [],
      urgency: [],
      circumstantial: [],
    },
  });

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setStep('loading');
    const numericData = {
        importance: data.importance.map(Number),
        urgency: data.urgency.map(Number),
        circumstantial: data.circumstantial.map(Number),
    }
    const response = await submitAssessment(numericData);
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
    setStep('welcome');
  }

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
            { value: 1, label: 'Nunca' },
            { value: 2, label: 'Raramente' },
            { value: 3, label: 'Às vezes' },
            { value: 4, label: 'Quase Sempre' },
            { value: 5, label: 'Sempre' },
        ];
        
        const QuestionSet = ({ name, questions }: { name: "importance" | "urgency" | "circumstantial", questions: {text: string}[] }) => (
            <div className="space-y-6">
                {questions.map((q, index) => (
                    <FormField
                        key={`${name}-${index}`}
                        control={form.control}
                        name={`${name}.${index}` as const}
                        render={({ field }) => (
                            <FormItem className="space-y-3 p-4 border rounded-lg transition-colors hover:bg-secondary/30">
                                <FormLabel className="font-normal text-base">{index + 1}. {q.text}</FormLabel>
                                <FormControl>
                                    <RadioGroup
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                        className="flex flex-wrap gap-x-6 gap-y-2"
                                    >
                                        {scale.map(item => (
                                            <FormItem key={item.value} className="flex items-center space-x-2 space-y-0">
                                                <FormControl>
                                                    <RadioGroupItem value={String(item.value)} />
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
                ))}
            </div>
        );
        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <CardHeader>
                  <CardTitle className="text-2xl">Avaliação da Tríade do Tempo</CardTitle>
                  <CardDescription>Responda a todas as perguntas em cada esfera para continuar.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="importance" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="importance"><Gem className="mr-2 h-4 w-4" /> Importância</TabsTrigger>
                      <TabsTrigger value="urgency"><AlarmClock className="mr-2 h-4 w-4" /> Urgência</TabsTrigger>
                      <TabsTrigger value="circumstantial"><Wind className="mr-2 h-4 w-4" /> Circunstancial</TabsTrigger>
                    </TabsList>
                    <TabsContent value="importance" className="mt-6">
                      <QuestionSet name="importance" questions={importanceQuestions} />
                    </TabsContent>
                    <TabsContent value="urgency" className="mt-6">
                      <QuestionSet name="urgency" questions={urgencyQuestions} />
                    </TabsContent>
                    <TabsContent value="circumstantial" className="mt-6">
                      <QuestionSet name="circumstantial" questions={circumstantialQuestions} />
                    </TabsContent>
                  </Tabs>
                </CardContent>
                 <CardFooter>
                    <Button type="submit" size="lg" disabled={!form.formState.isValid}>Analisar minhas Respostas</Button>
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
