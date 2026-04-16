import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Toggle } from "@/components/ui/Toggle";

export function SettingsPanel({
  settings,
  onChange
}: {
  settings: {
    voiceAnswers: boolean;
    cameraOptional: boolean;
    proctoringEnabled: boolean;
    welcomeMessage: string;
  };
  onChange: (settings: {
    voiceAnswers: boolean;
    cameraOptional: boolean;
    proctoringEnabled: boolean;
    welcomeMessage: string;
  }) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Global Interview Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-3">
          <Toggle checked={settings.voiceAnswers} onCheckedChange={(value) => onChange({ ...settings, voiceAnswers: value })} label="Voice answers" />
          <Toggle checked={settings.cameraOptional} onCheckedChange={(value) => onChange({ ...settings, cameraOptional: value })} label="Camera optional" />
          <Toggle checked={settings.proctoringEnabled} onCheckedChange={(value) => onChange({ ...settings, proctoringEnabled: value })} label="Proctoring enabled" />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Welcome Message</p>
          <Input
            value={settings.welcomeMessage}
            onChange={(event) => onChange({ ...settings, welcomeMessage: event.target.value })}
            placeholder="Welcome to your AI interview."
          />
        </div>
      </CardContent>
    </Card>
  );
}

