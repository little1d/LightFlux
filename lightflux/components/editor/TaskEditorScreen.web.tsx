import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import type { EditorView } from '@tiptap/pm/view';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { inputAccentProps } from '../../config/input';
import { DESKTOP_LAYOUT_BREAKPOINT } from '../../config/layout';
import { translations } from '../../content';
import {
  ImageUploadError,
  ImageUploadErrorCode,
  uploadTaskImage,
} from '../../services/imageUpload';
import { useTodoStore } from '../../store/todoStore';
import { RichTextDocument } from '../../types/todo';
import IconButton from '../ui/IconButton';
import TaskEditorMetadata from './TaskEditorMetadata';
import { TaskEditorScreenProps } from './TaskEditorScreen.types';
import { color } from '../../theme';

const EDITOR_CSS = `
  .lightflux-tiptap,
  .lightflux-tiptap:focus,
  .lightflux-tiptap:focus-visible,
  .lightflux-tiptap.ProseMirror-focused {
    border: 0 !important;
    box-shadow: none !important;
    outline: none !important;
  }
  /* The body is an inline document surface that fills the details pane, so
     clicking any empty area places the cursor in the editor. */
  #task-rich-editor {
    display: flex;
    flex-direction: column;
  }
  #task-rich-editor .lightflux-tiptap {
    flex: 1 1 auto;
  }
  .lightflux-tiptap {
    min-height: 220px;
    padding: 10px 2px 64px;
    color: var(--lf-text-primary);
    font: 15px/1.7 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: text;
  }
  .lightflux-tiptap > *:first-child { margin-top: 0; }
  .lightflux-tiptap p { margin: 0 0 0.85em; }
  .lightflux-tiptap p.is-editor-empty:first-child::before {
    color: var(--lf-text-tertiary);
    content: attr(data-placeholder);
    float: left;
    height: 0;
    pointer-events: none;
  }
  .lightflux-tiptap h1,
  .lightflux-tiptap h2,
  .lightflux-tiptap h3 {
    color: var(--lf-text-primary);
    line-height: 1.25;
    margin: 1.2em 0 0.55em;
  }
  .lightflux-tiptap h1 { font-size: 1.8em; }
  .lightflux-tiptap h2 { font-size: 1.45em; }
  .lightflux-tiptap h3 { font-size: 1.2em; }
  .lightflux-tiptap ul,
  .lightflux-tiptap ol { padding-left: 1.5em; }
  .lightflux-tiptap blockquote {
    border-left: 3px solid var(--lf-accent-muted);
    color: var(--lf-text-secondary);
    margin: 1em 0;
    padding: 0.4em 0 0.4em 1em;
  }
  .lightflux-tiptap code {
    background: var(--lf-accent-soft-hover);
    border-radius: 5px;
    color: var(--lf-accent-text);
    padding: 0.12em 0.35em;
  }
  .lightflux-tiptap pre {
    background: var(--lf-surface-inverse);
    border-radius: 12px;
    color: var(--lf-accent-muted);
    overflow-x: auto;
    padding: 16px;
  }
  .lightflux-tiptap pre code {
    background: transparent;
    color: inherit;
    padding: 0;
  }
  .lightflux-tiptap img {
    border-radius: 14px;
    display: block;
    height: auto;
    margin: 16px auto;
    max-width: 100%;
  }
  .lightflux-tiptap .ProseMirror-selectednode {
    outline: 3px solid var(--lf-accent-border);
  }
  .lightflux-tiptap[contenteditable="false"] {
    cursor: default;
  }
  @media (max-width: 899px) {
    .lightflux-tiptap {
      min-height: 80px;
      padding: 8px 2px 16px;
    }
  }
`;

const TaskEditorScreen = ({
  todoId,
  onClose,
  embedded = false,
  readOnly = false,
}: TaskEditorScreenProps) => {
  const { width } = useWindowDimensions();
  const compact = width < DESKTOP_LAYOUT_BREAKPOINT;
  const {
    projects,
    language,
    todos,
    trashedTodos,
    updateTodo,
  } = useTodoStore(
    useShallow((state) => ({
      projects: state.projects,
      language: state.language,
      todos: state.todos,
      trashedTodos: state.trashedTodos,
      updateTodo: state.updateTodo,
    })),
  );
  const labels = translations[language];
  const todo = (readOnly ? trashedTodos : todos).find(
    (item) => item.id === todoId,
  );
  const projectName =
    projects.find((project) => project.id === todo?.projectId)?.name ??
    labels.projects.inbox;
  const [title, setTitle] = useState(todo?.title ?? '');
  const [titleError, setTitleError] = useState('');
  const [imageUploadStatus, setImageUploadStatus] = useState<
    'uploading' | ImageUploadErrorCode | null
  >(null);

  const uploadPastedImages = useCallback(
    async (view: EditorView, files: File[]) => {
      setImageUploadStatus('uploading');
      try {
        for (const file of files) {
          const imageUrl = await uploadTaskImage(file);
          if (view.isDestroyed) {
            return;
          }

          const imageNode = view.state.schema.nodes.image?.create({
            alt: file.name || undefined,
            src: imageUrl,
          });
          if (imageNode) {
            view.dispatch(view.state.tr.replaceSelectionWith(imageNode));
          }
        }
        setImageUploadStatus(null);
      } catch (error) {
        setImageUploadStatus(
          error instanceof ImageUploadError ? error.code : 'upload-failed',
        );
      }
    },
    [],
  );

  const editor = useEditor(
    {
      extensions: [
        StarterKit,
        Image.configure({
          allowBase64: true,
          HTMLAttributes: { loading: 'lazy' },
        }),
        Placeholder.configure({
          placeholder: labels.editor.bodyPlaceholder,
        }),
      ],
      content: todo?.content,
      editable: !readOnly,
      onUpdate: ({ editor: currentEditor }) => {
        if (readOnly) {
          return;
        }
        pendingContent.current = currentEditor.getJSON() as RichTextDocument;
        if (contentWriteTimer.current) clearTimeout(contentWriteTimer.current);
        contentWriteTimer.current = setTimeout(flushPendingContent, 400);
      },
      editorProps: {
        attributes: {
          'aria-label': labels.editor.bodyPlaceholder,
          'aria-multiline': 'true',
          'aria-readonly': readOnly ? 'true' : 'false',
          class: 'lightflux-tiptap',
          role: readOnly ? 'document' : 'textbox',
        },
        handlePaste: (view, event) => {
          if (readOnly) {
            return false;
          }

          const files = Array.from(event.clipboardData?.items ?? [])
            .filter(
              (item) =>
                item.kind === 'file' && item.type.startsWith('image/'),
            )
            .map((item) => item.getAsFile())
            .filter((file): file is File => file !== null);

          if (files.length === 0) {
            return false;
          }

          event.preventDefault();
          void uploadPastedImages(view, files);
          return true;
        },
      },
    },
    [
      labels.editor.bodyPlaceholder,
      readOnly,
      todoId,
      uploadPastedImages,
    ],
  );

  useEffect(() => {
    const style = document.createElement('style');
    style.dataset.lightfluxEditor = 'true';
    style.textContent = EDITOR_CSS;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);

  // The whole body surface is an editing surface: clicking its empty margins
  // focuses the document instead of doing nothing like a read-only box.
  useEffect(() => {
    if (readOnly || compact || !editor) {
      return undefined;
    }
    const node = document.getElementById('task-rich-editor');
    if (!node) {
      return undefined;
    }
    const onPointerDown = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        target !== node &&
        !target.classList.contains('lightflux-tiptap')
      ) {
        return;
      }
      requestAnimationFrame(() => {
        if (!editor.isDestroyed && !editor.view.hasFocus()) {
          editor.view.focus();
        }
      });
    };
    node.addEventListener('pointerdown', onPointerDown);
    return () => node.removeEventListener('pointerdown', onPointerDown);
  }, [compact, editor, readOnly]);

  useEffect(() => {
    if (todo) {
      setTitle(todo.title);
      setTitleError('');
    }
  }, [todo?.title]);

  // Every keystroke used to call updateTodo, which re-ran the whole store
  // update and its persistence path. Keep the input responsive locally and
  // write the store once the user pauses; closeEditor and unmount flush the
  // pending value so nothing is lost.
  //
  // The latest todo and updater live in refs so the flush callback itself stays
  // stable: it is used as an effect cleanup, and an unstable identity would
  // re-run that effect on every store change and defeat the debounce.
  const titleWriteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTitle = useRef<string | null>(null);
  const latestTodo = useRef(todo);
  latestTodo.current = todo;
  const latestUpdateTodo = useRef(updateTodo);
  latestUpdateTodo.current = updateTodo;
  const flushPendingTitle = useCallback(() => {
    if (titleWriteTimer.current) {
      clearTimeout(titleWriteTimer.current);
      titleWriteTimer.current = null;
    }
    const pending = pendingTitle.current;
    pendingTitle.current = null;
    const current = latestTodo.current;
    if (pending !== null && current && pending.trim()) {
      latestUpdateTodo.current(current.id, { title: pending });
    }
  }, []);

  useEffect(() => flushPendingTitle, [flushPendingTitle]);

  // The body has the same problem for a worse reason: TipTap calls onUpdate for
  // every transaction, so each keystroke wrote the whole rich-text document to
  // the store. Buffer the latest document and write it after a pause.
  const contentWriteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingContent = useRef<RichTextDocument | null>(null);
  const flushPendingContent = useCallback(() => {
    if (contentWriteTimer.current) {
      clearTimeout(contentWriteTimer.current);
      contentWriteTimer.current = null;
    }
    const pending = pendingContent.current;
    pendingContent.current = null;
    const current = latestTodo.current;
    if (pending !== null && current) {
      latestUpdateTodo.current(current.id, { content: pending });
    }
  }, []);

  useEffect(() => flushPendingContent, [flushPendingContent]);

  useEffect(() => {
    if (!imageUploadStatus || imageUploadStatus === 'uploading') {
      return undefined;
    }

    const timer = setTimeout(() => setImageUploadStatus(null), 4500);
    return () => clearTimeout(timer);
  }, [imageUploadStatus]);

  if (!todo) {
    return null;
  }

  const closeEditor = () => {
    if (readOnly) {
      onClose();
      return;
    }

    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      // The editor stays open, so make sure the last 250 ms of typing still
      // reaches the store instead of being dropped with the pending timer.
      if (pendingTitle.current !== null) {
        if (titleWriteTimer.current) clearTimeout(titleWriteTimer.current);
        titleWriteTimer.current = setTimeout(flushPendingTitle, 250);
      }
      setTitleError(labels.editor.emptyTitle);
      return;
    }

    // closeEditor writes the title itself; cancel the debounce so it does not
    // fire a second write after the editor is gone.
    if (titleWriteTimer.current) {
      clearTimeout(titleWriteTimer.current);
      titleWriteTimer.current = null;
    }
    pendingTitle.current = null;
    // Same for the body: this write already carries the current document, and a
    // surviving timer would touch the store after the editor unmounts.
    if (contentWriteTimer.current) {
      clearTimeout(contentWriteTimer.current);
      contentWriteTimer.current = null;
    }
    pendingContent.current = null;
    updateTodo(todo.id, {
      title: normalizedTitle,
      content: (editor?.getJSON() ?? todo.content) as RichTextDocument,
    });
    onClose();
  };

  const imageUploadMessage =
    imageUploadStatus === 'uploading'
      ? labels.editor.imageUploading
      : imageUploadStatus === 'not-configured'
        ? labels.editor.imageUploadNotConfigured
        : imageUploadStatus === 'too-large'
          ? labels.editor.imageUploadTooLarge
          : imageUploadStatus === 'unsupported'
            ? labels.editor.imageUploadUnsupported
            : labels.editor.imageUploadFailed;

  const focusBody = () => {
    if (!readOnly && editor && !editor.isDestroyed) {
      editor.view.focus();
    }
  };

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: compact || embedded ? color.surfaceSolid : color.bgCanvas }}
    >
      <SafeAreaView className="flex-1">
        <ScrollView
          contentContainerStyle={[
            styles.content,
            compact
              ? styles.contentCompact
              : embedded
                ? styles.contentEmbedded
                : styles.contentStandalone,
            !compact && { maxWidth: Math.min(980, width - 48) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
        >
          {compact ? <View style={styles.sheetHandle} /> : null}
          <View className={`${compact ? 'mb-2' : 'mb-3'} flex-row items-start`}>
            <View className="flex-1">
              {readOnly ? (
                <Text
                  className={`border-b px-1 font-semibold ${
                    compact ? 'pb-2 text-[23px]' : 'pb-2 text-[20px]'
                  }`}
                  style={titleColors}
                >
                  {todo.title}
                </Text>
              ) : (
                <TextInput
                  {...inputAccentProps}
                  accessibilityLabel={labels.editor.titlePlaceholder}
                  style={titleColors}
                  className={`border-b px-1 py-1 font-semibold ${
                    compact
                      ? 'min-h-[44px] text-[23px]'
                      : 'min-h-[42px] text-[20px]'
                  }`}
                  maxLength={160}
                  nativeID="task-title-input"
                  onChangeText={(value) => {
                    setTitle(value);
                    setTitleError('');
                    pendingTitle.current = value;
                    if (titleWriteTimer.current)
                      clearTimeout(titleWriteTimer.current);
                    titleWriteTimer.current = setTimeout(() => {
                      titleWriteTimer.current = null;
                      flushPendingTitle();
                    }, 250);
                  }}
                  placeholder={labels.editor.titlePlaceholder}
                  placeholderTextColor={color.textTertiary}
                  value={title}
                />
              )}
              {titleError ? (
                <Text className="mt-2 text-xs font-semibold" style={{ color: color.dangerText }}>
                  {titleError}
                </Text>
              ) : null}
            </View>
            <View className={compact ? 'ml-2 mt-1' : 'ml-3 mt-2'}>
              <IconButton
                icon={compact ? 'chevron-down' : 'close'}
                label={labels.editor.close}
                onPress={(event) => {
                  event.stopPropagation();
                  closeEditor();
                }}
                showTooltip={false}
                size={compact ? 'small' : 'medium'}
                variant={compact ? 'transparent' : 'neutral'}
              />
            </View>
          </View>

          <TaskEditorMetadata
            projectName={projectName}
            labels={labels}
            language={language}
            todo={todo}
          />

          <View
            className={compact ? 'min-h-[80px]' : 'flex-1'}
            nativeID="task-rich-editor"
          >
            {imageUploadStatus ? (
              <View
                accessibilityLiveRegion="polite"
                style={[
                  styles.uploadStatus,
                  imageUploadStatus !== 'uploading' &&
                    styles.uploadStatusError,
                ]}
              >
                <View
                  style={[
                    styles.uploadStatusDot,
                    imageUploadStatus !== 'uploading' &&
                      styles.uploadStatusDotError,
                  ]}
                />
                <Text
                  style={[
                    styles.uploadStatusText,
                    imageUploadStatus !== 'uploading' &&
                      styles.uploadStatusTextError,
                  ]}
                >
                  {imageUploadMessage}
                </Text>
              </View>
            ) : null}
            {editor ? <EditorContent editor={editor} /> : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const titleColors = { borderColor: color.borderSubtle, color: color.textPrimary };

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    width: '100%',
  },
  contentStandalone: {
    alignSelf: 'center',
    paddingBottom: 48,
  },
  contentEmbedded: {
    alignSelf: 'stretch',
    paddingBottom: 32,
    paddingHorizontal: 28,
    paddingTop: 16,
  },
  contentCompact: {
    paddingBottom: 28,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  sheetHandle: {
    alignSelf: 'center',
    backgroundColor: color.textQuaternary,
    borderRadius: 2,
    height: 4,
    marginBottom: 8,
    width: 34,
  },
  uploadStatus: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: color.accentSoft,
    borderColor: color.accentBorder,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: -10,
    marginLeft: 14,
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    zIndex: 2,
  },
  uploadStatusError: {
    backgroundColor: color.dangerSoft,
    borderColor: color.dangerBorder,
  },
  uploadStatusDot: {
    backgroundColor: color.accent,
    borderRadius: 3,
    height: 6,
    marginRight: 7,
    width: 6,
  },
  uploadStatusDotError: {
    backgroundColor: color.danger,
  },
  uploadStatusText: {
    color: color.accentText,
    fontSize: 11,
    fontWeight: '600',
  },
  uploadStatusTextError: {
    color: color.dangerText,
  },
});

export default TaskEditorScreen;
