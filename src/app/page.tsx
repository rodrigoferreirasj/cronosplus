import TimeTriadAssessment from '@/components/time-triad-assessment';

export default function Home() {
  return (
    <div className="min-h-full bg-background flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-primary tracking-tight">
            Tempo Equilíbrio
          </h1>
          <p className="mt-3 text-lg text-muted-foreground max-w-2xl mx-auto">
            Descubra como você distribui seu tempo e receba insights para uma vida mais produtiva e com propósito.
          </p>
        </header>
        <main>
          <TimeTriadAssessment />
        </main>
      </div>
    </div>
  );
}
