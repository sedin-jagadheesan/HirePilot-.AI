import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

const templates = [
  {
    name: "Software Engineer Flow",
    rounds: "Resume, DSA, Coding, Technical, HR",
    purpose: "Balanced engineering assessment with progression gating."
  },
  {
    name: "Data Analyst Flow",
    rounds: "Resume, SQL, Case, Behavioral",
    purpose: "Blends analytical rigor with communication screening."
  },
  {
    name: "Fresher Hiring",
    rounds: "Resume, Problem Solving, Behavioral",
    purpose: "Optimized for early-career candidates and aptitude."
  },
  {
    name: "Product-Based Hiring",
    rounds: "Resume, System Thinking, Coding, Culture",
    purpose: "Higher-bar product company loop."
  },
  {
    name: "Resume-Based Interview",
    rounds: "Resume, Project Walkthrough, Behavioral",
    purpose: "Personalized flow anchored in candidate experience."
  },
  {
    name: "Custom Interview",
    rounds: "Custom",
    purpose: "Start from scratch and define every stage."
  }
];

export function TemplateCards({
  onSelect
}: {
  onSelect: (template: string) => void;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {templates.map((template) => (
        <button key={template.name} type="button" className="text-left" onClick={() => onSelect(template.name)}>
          <Card className="h-full transition hover:-translate-y-1 hover:shadow-2xl">
            <CardHeader>
              <CardTitle>{template.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium text-primary">{template.rounds}</p>
              <p className="mt-3 text-sm text-muted-foreground">{template.purpose}</p>
            </CardContent>
          </Card>
        </button>
      ))}
    </div>
  );
}

