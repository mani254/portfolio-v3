import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, PlusCircle } from 'lucide-react';
import { useCreateChunkMutation } from '@org/internal-sdk';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Textarea,
  notify,
} from '@org/ui';

export function NewChunkPage() {
  const navigate = useNavigate();
  const [text, setText] = React.useState('');
  const createMutation = useCreateChunkMutation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      notify.warning('Validation Error', 'Chunk text cannot be empty.');
      return;
    }

    createMutation.mutate(
      { text: trimmed },
      {
        onSuccess: (created) => {
          notify.success(
            'Chunk Added',
            `Indexed in ChromaDB (${created.id}).`,
          );
          setText('');
          navigate('/chunks');
        },
        onError: (err) => notify.apiError(err, 'Failed to Add Chunk'),
      },
    );
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <Link
          to="/chunks"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Knowledge Base</span>
        </Link>
        <h1 className="text-xl font-bold text-zinc-900 mt-2">
          Add New Knowledge Chunk
        </h1>
        <p className="text-xs text-zinc-500 mt-0.5">
          New chunks are automatically embedded via Gemini and stored in ChromaDB.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Chunk Content</CardTitle>
          <CardDescription>
            Write a clear, factual statement about background, projects, skills, or achievements.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Textarea
                rows={6}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="e.g. Manikanta architects scalable Next.js + NestJS platforms with MongoDB, Redis, and Cloudflare R2."
              />
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Keep each chunk focused on a single topic or fact.</span>
                <span className="font-mono">{text.length} characters</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={createMutation.isPending}
                disabled={!text.trim()}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Add Chunk</span>
              </Button>
              <Link to="/chunks">
                <Button variant="outline" size="sm" type="button">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
