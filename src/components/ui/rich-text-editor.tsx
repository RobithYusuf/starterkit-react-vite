import { useEffect, useId, useRef, useState } from 'react';
import { Placeholder } from '@tiptap/extensions';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Redo,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { fieldLabelId } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { isSafeLink } from '@/lib/safe-url';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  /** HTML. An empty document is reported as `''`. Sanitize it before rendering it elsewhere. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  /** Inside a `FormField` the id also connects the label. */
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
}

const CONTENT_CLASS = cn(
  'min-h-[120px] p-3 text-base focus:outline-none md:text-sm',
  '[&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1',
  '[&_h2]:mt-3 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold',
  '[&_h3]:mt-2 [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-semibold',
  '[&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground',
  '[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-sm',
  '[&_a]:text-primary [&_a]:underline',
  '[&_p.is-editor-empty:first-child]:before:pointer-events-none [&_p.is-editor-empty:first-child]:before:float-left [&_p.is-editor-empty:first-child]:before:h-0 [&_p.is-editor-empty:first-child]:before:text-muted-foreground [&_p.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]',
);

const createExtensions = (placeholder: string) => [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    codeBlock: false,
    horizontalRule: false,
    // It would append a paragraph on focus, which marks an untouched form as changed.
    trailingNode: false,
    link: {
      openOnClick: false,
      defaultProtocol: 'https',
      isAllowedUri: (url, { defaultValidate }) => defaultValidate(url) && isSafeLink(url),
    },
  }),
  Placeholder.configure({ placeholder }),
];

/** Tiptap reports an empty document as `<p></p>`, which passes "required" checks. */
const toHtml = (editor: Editor) => (editor.isEmpty ? '' : editor.getHTML());

export function RichTextEditor({
  value,
  onChange,
  placeholder = '',
  className,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy = id && !ariaLabel ? fieldLabelId(id) : undefined,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
}: RichTextEditorProps) {
  const [extensions] = useState(() => createExtensions(placeholder));

  const editor: Editor | null = useEditor({
    extensions,
    content: value,
    editorProps: {
      attributes: {
        class: CONTENT_CLASS,
        'aria-multiline': 'true',
        ...(id && { id }),
        ...(placeholder && { 'aria-placeholder': placeholder }),
        ...(ariaLabel && { 'aria-label': ariaLabel }),
        ...(ariaLabelledBy && { 'aria-labelledby': ariaLabelledBy }),
        ...(ariaDescribedBy && { 'aria-describedby': ariaDescribedBy }),
        ...(ariaInvalid && { 'aria-invalid': 'true' }),
        ...(ariaRequired && { 'aria-required': 'true' }),
      },
    },
    onUpdate: ({ editor }) => onChange(toHtml(editor)),
  });

  // Only for changes from outside, such as a form reset. While typing, `value` already matches.
  useEffect(() => {
    if (!editor || value === toHtml(editor)) return;
    const { from, to } = editor.state.selection;
    editor
      .chain()
      .setMeta('addToHistory', false)
      .setContent(value, { emitUpdate: false })
      .setTextSelection({ from, to })
      .run();
  }, [value, editor]);

  return (
    <div
      className={cn(
        'overflow-hidden rounded-md border border-input shadow-sm focus-within:ring-2 focus-within:ring-ring',
        ariaInvalid && 'border-destructive',
        className,
      )}
    >
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      code: editor.isActive('code'),
      heading2: editor.isActive('heading', { level: 2 }),
      heading3: editor.isActive('heading', { level: 3 }),
      bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'),
      blockquote: editor.isActive('blockquote'),
      link: editor.isActive('link'),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  return (
    <div
      role="group"
      aria-label="Text formatting"
      className="flex flex-wrap items-center gap-0.5 border-b bg-muted/50 p-1.5"
    >
      <ToolbarButton label="Bold" icon={Bold} pressed={state.bold} onClick={() => chain().toggleBold().run()} />
      <ToolbarButton label="Italic" icon={Italic} pressed={state.italic} onClick={() => chain().toggleItalic().run()} />
      <ToolbarButton label="Underline" icon={Underline} pressed={state.underline} onClick={() => chain().toggleUnderline().run()} />
      <ToolbarButton label="Strikethrough" icon={Strikethrough} pressed={state.strike} onClick={() => chain().toggleStrike().run()} />
      <ToolbarButton label="Code" icon={Code} pressed={state.code} onClick={() => chain().toggleCode().run()} />
      <Divider />
      <ToolbarButton label="Heading 2" icon={Heading2} pressed={state.heading2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
      <ToolbarButton label="Heading 3" icon={Heading3} pressed={state.heading3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
      <Divider />
      <ToolbarButton label="Bullet list" icon={List} pressed={state.bulletList} onClick={() => chain().toggleBulletList().run()} />
      <ToolbarButton label="Numbered list" icon={ListOrdered} pressed={state.orderedList} onClick={() => chain().toggleOrderedList().run()} />
      <ToolbarButton label="Quote" icon={Quote} pressed={state.blockquote} onClick={() => chain().toggleBlockquote().run()} />
      <Divider />
      <LinkButton editor={editor} active={state.link} />
      <Divider />
      <ToolbarButton label="Undo" icon={Undo} disabled={!state.canUndo} onClick={() => chain().undo().run()} />
      <ToolbarButton label="Redo" icon={Redo} disabled={!state.canRedo} onClick={() => chain().redo().run()} />
      <ToolbarButton label="Clear formatting" icon={RemoveFormatting} onClick={() => chain().clearNodes().unsetAllMarks().run()} />
    </div>
  );
}

const Divider = () => <div aria-hidden="true" className="mx-1 h-5 w-px bg-border" />;

interface ToolbarButtonProps {
  label: string;
  icon: LucideIcon;
  /** Leave out for buttons that are not toggles. */
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolbarButton({ label, icon: Icon, pressed, disabled, onClick }: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant={pressed ? 'default' : 'ghost'}
      size="icon"
      className="h-8 w-8"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon />
    </Button>
  );
}

/** Adds the scheme people leave out, otherwise the link would point into this app. */
function normalizeUrl(input: string): string {
  const url = input.trim();
  return /^([a-z][a-z\d+.-]*:|[/#?])/i.test(url) ? url : `https://${url}`;
}

function LinkButton({ editor, active }: { editor: Editor; active: boolean }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState(false);
  const returnToEditor = useRef(false);
  const inputId = useId();
  const errorId = `${inputId}-error`;

  const handleOpenChange = (next: boolean) => {
    if (next) {
      const href: unknown = editor.getAttributes('link').href;
      setUrl(typeof href === 'string' ? href : '');
      setError(false);
    }
    setOpen(next);
  };

  const close = () => {
    returnToEditor.current = true;
    setOpen(false);
  };

  const removeLink = () => {
    editor.chain().extendMarkRange('link').unsetLink().run();
    close();
  };

  const applyLink = () => {
    const href = normalizeUrl(url);
    if (!url.trim() || !isSafeLink(href)) {
      setError(true);
      return;
    }
    if (editor.state.selection.empty && !active) {
      // Without a selection there is no text to link, so insert the address itself.
      editor
        .chain()
        .insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })
        .run();
    } else {
      editor.chain().extendMarkRange('link').setLink({ href }).run();
    }
    close();
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={active ? 'default' : 'ghost'}
          size="icon"
          className="h-8 w-8"
          title="Link"
          aria-label="Link"
          aria-pressed={active}
        >
          <LinkIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Edit link"
        className="space-y-3"
        onCloseAutoFocus={(event) => {
          if (!returnToEditor.current) return;
          returnToEditor.current = false;
          event.preventDefault();
          editor.commands.focus();
        }}
      >
        <div className="space-y-2">
          <Label htmlFor={inputId} className="inline-block">
            URL
          </Label>
          <Input
            id={inputId}
            inputMode="url"
            autoComplete="off"
            placeholder="https://example.com"
            value={url}
            aria-invalid={error || undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => {
              setUrl(event.target.value);
              setError(false);
            }}
            // Not a <form>: React would bubble its submit to the form around the editor.
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              applyLink();
            }}
          />
          {error && (
            <p id={errorId} role="alert" className="text-sm text-destructive">
              Enter a valid web, email or phone link.
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2">
          {active && (
            <Button type="button" variant="outline" size="sm" onClick={removeLink}>
              Remove link
            </Button>
          )}
          <Button type="button" size="sm" onClick={applyLink}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
