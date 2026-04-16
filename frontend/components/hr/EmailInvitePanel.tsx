import { ChangeEvent, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { api } from "@/services/api";
import { parseCsvFile, parseEmailInput, splitValidInvalidEmails } from "@/utils/validators";

type PreviewRow = {
  email: string;
  generated_link?: string;
  status: "Pending" | "Sent" | "Failed";
  error?: string | null;
};

export function EmailInvitePanel({
  interviewId,
  onComplete
}: {
  interviewId?: string;
  onComplete?: () => void;
}) {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [singleEmail, setSingleEmail] = useState("");
  const [bulkInput, setBulkInput] = useState("");
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [loading, setLoading] = useState(false);

  const validPreview = useMemo(() => splitValidInvalidEmails(rows.map((row) => row.email)), [rows]);

  async function handleCsvUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const emails = await parseCsvFile(file);
    setRows(emails.map((email) => ({ email, status: "Pending" })));
  }

  async function sendSingle() {
    if (!interviewId || !singleEmail.trim()) return;
    setLoading(true);
    try {
      const response = await api.email.sendSingle({
        email: singleEmail.trim().toLowerCase(),
        interview_id: interviewId
      });
      setRows([
        {
          email: response.email,
          generated_link: response.generated_link,
          status: response.status,
          error: response.error ?? null
        }
      ]);
      toast.success(response.status === "Sent" ? "Invite sent." : "Invite attempted with errors.");
      onComplete?.();
    } finally {
      setLoading(false);
    }
  }

  async function sendAll() {
    if (!interviewId) return;
    const emails = rows.map((row) => row.email);
    const { valid, invalid } = splitValidInvalidEmails(emails);

    setRows((current) =>
      current.map((row) =>
        invalid.includes(row.email) ? { ...row, status: "Failed", error: "Invalid email address." } : row
      )
    );

    setLoading(true);
    for (const email of valid) {
      try {
        const response = await api.email.sendSingle({
          email,
          interview_id: interviewId
        });
        setRows((current) =>
          current.map((row) =>
            row.email === email
              ? {
                  ...row,
                  generated_link: response.generated_link,
                  status: response.status,
                  error: response.error ?? null
                }
              : row
          )
        );
      } catch (caughtError) {
        setRows((current) =>
          current.map((row) =>
            row.email === email
              ? {
                  ...row,
                  status: "Failed",
                  error: caughtError instanceof Error ? caughtError.message : "Unable to send invite."
                }
              : row
          )
        );
      }
    }
    setLoading(false);
    toast.success("Bulk invite run completed.");
    onComplete?.();
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Email Invite Panel</CardTitle>
        <div className="flex gap-2">
          <Button variant={mode === "single" ? "primary" : "outline"} size="sm" onClick={() => setMode("single")}>
            Single
          </Button>
          <Button variant={mode === "bulk" ? "primary" : "outline"} size="sm" onClick={() => setMode("bulk")}>
            Bulk
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {mode === "single" ? (
          <div className="flex flex-col gap-3 md:flex-row">
            <Input value={singleEmail} onChange={(event) => setSingleEmail(event.target.value)} placeholder="candidate@company.com" />
            <Button onClick={() => void sendSingle()} disabled={loading || !interviewId}>
              {loading ? "Sending..." : "Generate & Send Link"}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <textarea
              className="min-h-[140px] w-full rounded-[1.25rem] border border-border bg-white/80 p-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 dark:bg-slate-950/50"
              value={bulkInput}
              onChange={(event) => {
                setBulkInput(event.target.value);
                const emails = parseEmailInput(event.target.value);
                setRows(emails.map((email) => ({ email, status: "Pending" })));
              }}
              placeholder="Paste emails separated by commas or new lines"
            />
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex cursor-pointer items-center rounded-full border border-border px-4 py-2 text-sm font-medium">
                Upload CSV
                <input type="file" accept=".csv" className="hidden" onChange={(event) => void handleCsvUpload(event)} />
              </label>
              <Button variant="secondary" onClick={() => void sendAll()} disabled={loading || !interviewId || rows.length === 0}>
                {loading ? "Sending..." : "Send All"}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Valid emails: {validPreview.valid.length} · Invalid emails: {validPreview.invalid.length}
            </p>
          </div>
        )}

        {rows.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Generated Link</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.email}>
                    <TableCell>{row.email}</TableCell>
                    <TableCell className="max-w-[320px] truncate">{row.generated_link ?? "-"}</TableCell>
                    <TableCell>{row.status}</TableCell>
                    <TableCell>{row.error ?? "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
