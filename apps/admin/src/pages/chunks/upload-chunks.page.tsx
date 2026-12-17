import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlignLeft,
  ArrowLeft,
  FileText,
  FileUp,
  UploadCloud,
} from 'lucide-react';
import {
  parseChunkLines,
  readTextFileLines,
  useBulkAddChunksMutation,
  useUploadChunksFileMutation,
} from '@org/internal-sdk';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Textarea,
  notify,
} from '@org/ui';

type UploadMode = 'paste' | 'file';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;

export function UploadChunksPage() {
  const navigate = useNavigate();
  const [mode, setMode] = React.useState<UploadMode>('paste');
  const [pasteText, setPasteText] = React.useState('');
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string[]>([]);
  const [dragging, setDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const bulkAddMutation = useBulkAddChunksMutation();
  const uploadFileMutation = useUploadChunksFileMutation();
  const isSubmitting = bulkAddMutation.isPending || uploadFileMutation.isPending;

  const handlePasteChange = (value: string) => {
    setPasteText(value);
    setPreview(parseChunkLines(value));
  };

  const handleFileSelect = async (selectedFile: File) => {
    const name = selectedFile.name.toLowerCase();
    if (!name.endsWith('.txt') && !name.endsWith('.md')) {
      notify.warning('Unsupported File', 'Only .txt and .md files are allowed.');
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      notify.warning('File Too Large', 'Maximum allowed file size is 2MB.');
      return;
    }

    try {
      const lines = await readTextFileLines(selectedFile);
      setFile(selectedFile);
      setPreview(lines);
    } catch (err) {
      notify.apiError(err, 'File Read Error');
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) {
      void handleFileSelect(dropped);
    }
  };

  const handleSubmit = () => {
    if (preview.length === 0) {
      notify.warning('Nothing to Upload', 'Provide at least one valid line.');
      return;
    }

    if (mode === 'paste') {
      bulkAddMutation.mutate(
        { chunks: preview },
        {
          onSuccess: (res) => {
            notify.success(
              'Bulk Upload Complete',
              `Indexed ${res.added} chunk(s) into ChromaDB.`,
            );
            navigate('/chunks');
          },
          onError: (err) => notify.apiError(err, 'Bulk Upload Failed'),
        },
      );
      return;
    }

    if (!file) {
      notify.warning('No File Selected', 'Choose a .txt or .md file first.');
      return;
    }

    uploadFileMutation.mutate(file, {
      onSuccess: (res) => {
        notify.success(
          'File Uploaded',
          `Processed ${res.filename} (${res.added} chunks added).`,
        );
        navigate('/chunks');
      },
      onError: (err) => notify.apiError(err, 'File Upload Failed'),
    });
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <Link
          to="/chunks"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Knowledge Base</span>
        </Link>
        <h1 className="text-xl font-bold text-zinc-900 mt-2">
          Bulk Knowledge Upload
        </h1>
        <p className="text-xs text-zinc-500 mt-0.5">
          Add multiple chunks simultaneously. Each non-empty line becomes an individual vector entry.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex gap-1 p-1 bg-zinc-100 rounded-lg border border-zinc-200/80">
        <Button
          variant={mode === 'paste' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => {
            setMode('paste');
            setPreview(parseChunkLines(pasteText));
          }}
        >
          <AlignLeft className="w-3.5 h-3.5" />
          <span>Paste Lines</span>
        </Button>
        <Button
          variant={mode === 'file' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => {
            setMode('file');
            setPreview([]);
            setFile(null);
          }}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Upload .txt / .md</span>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {mode === 'paste' ? 'Multi-line Input' : 'File Upload'}
          </CardTitle>
          <CardDescription>
            Lines starting with # and blank lines are automatically skipped.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {mode === 'paste' ? (
            <Textarea
              rows={8}
              value={pasteText}
              onChange={(e) => handlePasteChange(e.target.value)}
              placeholder={`# Paste one fact per line\nManikanta built GetAVisa using Next.js and NestJS.\nHe specializes in distributed caching and real-time sockets.`}
            />
          ) : (
            <div
              role="button"
              tabIndex={0}
              aria-label="Upload .txt or .md knowledge file"
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                dragging
                  ? 'border-zinc-500 bg-zinc-50'
                  : 'border-zinc-200 hover:border-zinc-300 bg-zinc-50/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,text/plain"
                className="hidden"
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  e.target.value = '';
                  if (selected) void handleFileSelect(selected);
                }}
              />
              <FileUp className="w-7 h-7 text-zinc-400 mx-auto mb-2" />
              <p className="text-xs font-medium text-zinc-700">
                {file ? file.name : 'Click or drag a .txt or .md file here'}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1">Max file size: 2MB</p>
            </div>
          )}

          {preview.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-zinc-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-700">
                  Parsed Preview
                </span>
                <Badge variant="secondary">{preview.length} chunks ready</Badge>
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {preview.slice(0, 10).map((line, idx) => (
                  <div
                    key={`${idx}-${line.slice(0, 16)}`}
                    className="text-xs px-2.5 py-1.5 rounded bg-zinc-50 border border-zinc-200/70 text-zinc-700"
                  >
                    {line}
                  </div>
                ))}
                {preview.length > 10 && (
                  <p className="text-[11px] text-zinc-400">
                    +{preview.length - 10} more line(s)...
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleSubmit}
              isLoading={isSubmitting}
              disabled={preview.length === 0}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload {preview.length} Chunk(s)</span>
            </Button>
            <Link to="/chunks">
              <Button variant="outline" size="sm" type="button">
                Cancel
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
