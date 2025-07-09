
"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import { Gem, AlarmClock, Wind, RefreshCw } from 'lucide-react';

import type { TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { cn } from '@/lib/utils';


interface ResultsCardProps {
  result: TimeTriadOutput;
  onReset: () => void;
}

const sphereDetails = {
    Importance: {
        icon: Gem,
        color: "hsl(var(--chart-1))",
        className: "text-blue-500",
        description: "Foco em resultados e qualidade de vida."
    },
    Urgency: {
        icon: AlarmClock,
        color: "hsl(var(--chart-3))",
        className: "text-red-500",
        description: "Foco em prazos e pressão."
    },
    Circumstantial: {
        icon: Wind,
        color: "hsl(var(--chart-5))",
        className: "text-yellow-500",
        description: "Foco em desperdício e distração."
    }
}

export default function ResultsCard({ result, onReset }: ResultsCardProps) {
  const chartData = [
    { name: 'Importância', score: result.importanceScore, fill: sphereDetails.Importance.color },
    { name: 'Urgência', score: result.urgencyScore, fill: sphereDetails.Urgency.color },
    { name: 'Circunstancial', score: result.circumstantialScore, fill: sphereDetails.Circumstantial.color },
  ];

  const dominantSphere = result.dominantSphere as keyof typeof sphereDetails;
  const DominantIcon = sphereDetails[dominantSphere].icon;

  return (
    <div>
      <CardHeader>
        <CardTitle className="text-2xl">Seus Resultados</CardTitle>
        <CardDescription>Veja como seu tempo está distribuído pelas três esferas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
                 <Card className="bg-secondary/30">
                    <CardHeader className="items-center text-center">
                        <div className={cn("flex items-center justify-center w-16 h-16 rounded-full bg-background mb-4", sphereDetails[dominantSphere].className)}>
                            <DominantIcon className="w-8 h-8" />
                        </div>
                        <CardDescription>Sua esfera dominante é</CardDescription>
                        <CardTitle className="text-3xl">{dominantSphere}</CardTitle>
                        <p className="text-sm text-muted-foreground">{sphereDetails[dominantSphere].description}</p>
                    </CardHeader>
                </Card>
            </div>
            <div className="h-[250px]">
                <ChartContainer config={{}} className="w-full h-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="name" tickLine={false} tickMargin={10} axisLine={false} />
                            <YAxis />
                            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                            <Bar dataKey="score" radius={8} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartContainer>
            </div>
        </div>
        
        <div className="space-y-4">
            <h3 className="text-xl font-semibold">Análise e Recomendações</h3>
            <div className="p-6 bg-background rounded-lg border prose prose-sm max-w-none text-foreground">
                {result.analysis.split('\n').map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
            </div>
        </div>

      </CardContent>
      <CardFooter className="border-t pt-6">
        <Button onClick={onReset} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Fazer o teste novamente
        </Button>
      </CardFooter>
    </div>
  );
}
