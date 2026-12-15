import {
  LexicalRenderer,
  type SerializedLexicalEditorState,
} from "@org/content-renderer";

interface RichTextContentProps {
  value?: SerializedLexicalEditorState | null;
  className?: string;
}

export function RichTextContent({ value, className }: RichTextContentProps) {
  if (!value?.root?.children?.length) {
    return null;
  }

  return <LexicalRenderer content={value} className={className} />;
}
