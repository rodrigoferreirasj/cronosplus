"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { Gem, AlarmClock, Wind, RefreshCw } from 'lucide-react';

import type { TimeTriadOutput } from '@/ai/flows/time-triad-analyzer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


interface ResultsCardProps {
  result: TimeTriadOutput;
  onReset: () => void;
}

const sphereDetails = {
    Importância: {
        name: "Importância",
        icon: Gem,
        color: "hsl(var(--chart-1))",
        className: "bg-green-600",
        description: "Foco em resultados e qualidade de vida."
    },
    Urgência: {
        name: "Urgência",
        icon: AlarmClock,
        color: "hsl(var(--chart-2))",
        className: "bg-red-600",
        description: "Foco em prazos e pressão."
    },
    Circunstancial: {
        name: "Circunstancial",
        icon: Wind,
        color: "hsl(var(--chart-3))",
        className: "bg-orange-500",
        description: "Foco em desperdício e distração."
    }
}

export default function ResultsCard({ result, onReset }: ResultsCardProps) {
  const totalScore = result.importanceScore + result.urgencyScore + result.circumstantialScore;

  const percentages = {
    Importância: totalScore > 0 ? (result.importanceScore / totalScore) * 100 : 0,
    Urgência: totalScore > 0 ? (result.urgencyScore / totalScore) * 100 : 0,
    Circunstancial: totalScore > 0 ? (result.circumstantialScore / totalScore) * 100 : 0,
  };

  const chartData = [
    { name: 'Importância', score: result.importanceScore, percentage: percentages.Importância, fill: sphereDetails.Importância.color },
    { name: 'Urgência', score: result.urgencyScore, percentage: percentages.Urgência, fill: sphereDetails.Urgência.color },
    { name: 'Circunstancial', score: result.circumstantialScore, percentage: percentages.Circunstancial, fill: sphereDetails.Circunstancial.color },
  ];
  
  const dominantSphereKey = result.dominantSphere as keyof typeof sphereDetails;
  const dominantSphereInfo = sphereDetails[dominantSphereKey];
  const DominantIcon = dominantSphereInfo.icon;

  return (
    <div className="bg-white text-gray-800">
      <CardHeader>
        <CardTitle className="text-2xl text-foreground">Seus Resultados</CardTitle>
        <CardDescription className="text-muted-foreground">Veja como seu tempo está distribuído pelas três esferas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
                 <Card className="bg-secondary/30">
                    <CardHeader className="items-center text-center">
                        <div className="text-7xl font-bold mb-2" style={{color: dominantSphereInfo.color}}>
                          {percentages[dominantSphereKey].toFixed(1)}%
                        </div>
                        <div className={cn("flex items-center justify-center w-16 h-16 rounded-full bg-background mb-4")}>
                            <DominantIcon className="w-8 h-8" style={{color: dominantSphereInfo.color}} />
                        </div>
                        <CardDescription className="text-muted-foreground">Sua esfera dominante é</CardDescription>
                        <CardTitle className="text-3xl" style={{color: dominantSphereInfo.color}}>{dominantSphereInfo.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">{dominantSphereInfo.description}</p>
                    </CardHeader>
                </Card>
            </div>
            <div className="h-[250px]">
                <ChartContainer config={{}} className="w-full h-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }} layout="vertical">
                            <CartesianGrid horizontal={false} />
                            <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tickMargin={10} width={90} stroke="#333"/>
                            <XAxis type="number" hide />
                            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                            <Bar dataKey="score" radius={8}>
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                                <LabelList 
                                    dataKey="percentage" 
                                    position="right" 
                                    formatter={(value: number) => `${value.toFixed(1)}%`}
                                    fill="#333"
                                    fontWeight="bold"
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartContainer>
            </div>
        </div>

        <div className="space-y-4">
            <h3 className="text-xl font-semibold text-center text-foreground">Distribuição Percentual</h3>
            <TooltipProvider>
              <div className="flex w-full h-8 rounded-full overflow-hidden bg-muted">
                  {Object.entries(percentages).map(([sphere, percentage]) => {
                      const sphereInfo = sphereDetails[sphere as keyof typeof sphereDetails];
                      if (percentage === 0) return null;
                      return (
                          <Tooltip key={sphere}>
                              <TooltipTrigger asChild>
                                  <div
                                      className={cn("h-full flex items-center justify-center text-white font-bold transition-all duration-500", sphereInfo.className)}
                                      style={{ width: `${percentage}%` }}
                                  >
                                    {percentage > 10 && <span className="text-xs truncate px-2">{sphereInfo.name}</span>}
                                  </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                  <p>{sphereInfo.name}: {percentage.toFixed(1)}%</p>
                              </TooltipContent>
                          </Tooltip>
                      )
                  })}
              </div>
            </TooltipProvider>
        </div>
        
        <div className="space-y-4">
            <h3 className="text-xl font-semibold text-foreground">Análise e Recomendações</h3>
            <div className="p-6 bg-background rounded-lg border prose prose-sm max-w-none text-foreground">
                {result.analysis.split('\n').map((paragraph, index) => (
                    paragraph.trim() && <p key={index}>{paragraph}</p>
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
