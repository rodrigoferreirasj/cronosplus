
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
        color: "rgb(34 197 94)", // green-500
        className: "bg-green-500",
        description: "Foco em resultados e qualidade de vida."
    },
    Urgência: {
        name: "Urgência",
        icon: AlarmClock,
        color: "rgb(239 68 68)", // red-500
        className: "bg-red-500",
        description: "Foco em prazos e pressão."
    },
    Circunstancial: {
        name: "Circunstancial",
        icon: Wind,
        color: "rgb(249 115 22)", // orange-500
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
    <div className="bg-[#322E46] text-white">
      <CardHeader>
        <CardTitle className="text-2xl text-white">Seus Resultados</CardTitle>
        <CardDescription className="text-gray-300">Veja como seu tempo está distribuído pelas três esferas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
                 <Card className="bg-gray-800/50">
                    <CardHeader className="items-center text-center">
                        <div className="text-7xl font-bold mb-2" style={{color: dominantSphereInfo.color}}>
                          {percentages[dominantSphereKey].toFixed(1)}%
                        </div>
                        <div className={cn("flex items-center justify-center w-16 h-16 rounded-full bg-background mb-4")}>
                            <DominantIcon className="w-8 h-8" style={{color: dominantSphereInfo.color}} />
                        </div>
                        <CardDescription className="text-gray-400">Sua esfera dominante é</CardDescription>
                        <CardTitle className="text-3xl" style={{color: dominantSphereInfo.color}}>{dominantSphereInfo.name}</CardTitle>
                        <p className="text-sm text-gray-400">{dominantSphereInfo.description}</p>
                    </CardHeader>
                </Card>
            </div>
            <div className="h-[250px]">
                <ChartContainer config={{}} className="w-full h-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }} layout="vertical">
                            <CartesianGrid horizontal={false} stroke="rgba(255, 255, 255, 0.1)" />
                            <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tickMargin={10} width={90} stroke="white"/>
                            <XAxis type="number" hide />
                            <ChartTooltip cursor={{fill: 'rgba(255,255,255,0.1)'}} content={<ChartTooltipContent className="bg-[#322E46] border-gray-500" />} />
                            <Bar dataKey="score" radius={8}>
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                                <LabelList 
                                    dataKey="percentage" 
                                    position="right" 
                                    formatter={(value: number) => `${value.toFixed(1)}%`}
                                    fill="white"
                                    fontWeight="bold"
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartContainer>
            </div>
        </div>

        <div className="space-y-4">
            <h3 className="text-xl font-semibold text-center text-white">Distribuição Percentual</h3>
            <TooltipProvider>
              <div className="flex w-full justify-center items-end gap-8 pt-4">
                  {Object.entries(percentages).map(([sphere, percentage]) => {
                      const sphereInfo = sphereDetails[sphere as keyof typeof sphereDetails];
                      const size = 30 + (percentage * 1.2); // Base size + percentage based increment
                      if (percentage === 0) return null;
                      return (
                          <Tooltip key={sphere}>
                              <TooltipTrigger asChild>
                                  <div className="flex flex-col items-center gap-2 text-center">
                                      <div
                                          className={cn("rounded-full flex items-center justify-center text-white font-bold transition-all duration-500", sphereInfo.className)}
                                          style={{ width: `${size}px`, height: `${size}px` }}
                                      >
                                      </div>
                                      <p className="font-semibold" style={{color: sphereInfo.color}}>{sphereInfo.name}</p>
                                      <p className="text-sm text-gray-300">{percentage.toFixed(1)}%</p>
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
            <h3 className="text-xl font-semibold text-white">Análise e Recomendações</h3>
            <div className="p-6 bg-gray-800/50 rounded-lg border border-gray-700 prose prose-sm max-w-none text-gray-300 prose-p:text-gray-300">
                {result.analysis.split('\n').map((paragraph, index) => (
                    paragraph.trim() && <p key={index}>{paragraph}</p>
                ))}
            </div>
        </div>

      </CardContent>
      <CardFooter className="border-t border-gray-700 pt-6">
        <Button onClick={onReset} variant="outline" className="text-white hover:bg-gray-700">
            <RefreshCw className="mr-2 h-4 w-4" />
            Fazer o teste novamente
        </Button>
      </CardFooter>
    </div>
  );
}
