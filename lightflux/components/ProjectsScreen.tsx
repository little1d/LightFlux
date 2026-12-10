import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { inputAccentProps } from '../config/input';
import {
  DESKTOP_LAYOUT_BREAKPOINT,
  listContentMaxWidth,
} from '../config/layout';
import { useCurrentDateKey } from '../hooks/useCurrentDateKey';
import { useTodoStore } from '../store/todoStore';
import ProjectActionMenu from './projects/ProjectActionMenu';
import ProjectBoard from './projects/ProjectBoard';
import ProjectSectionCard from './projects/ProjectSectionCard';
import { useProjectsController } from './projects/useProjectsController';
import type { OpenTaskMenu } from './tasks/useTaskContextMenu';
import PageHeader from './ui/PageHeader';
import SegmentedControl from './ui/SegmentedControl';
import { useToast } from './ui/ToastProvider';
import { INBOX_PROJECT_ID } from '../types/todo';
import { color, shadow } from '../theme';
import Button from './ui/Button';

type ProjectsLayout = 'list' | 'board';

const ProjectsScreen = ({
  onCloseTask,
  onEditTask,
  onOpenTaskMenu,
  selectedTaskId,
}: {
  onCloseTask: () => void;
  onEditTask: (id: string) => void;
  onOpenTaskMenu: OpenTaskMenu;
  selectedTaskId: string | null;
}) => {
  const notify = useToast();
  const controller = useProjectsController(
    selectedTaskId,
    notify,
    onCloseTask,
  );
  const { width } = useWindowDimensions();
  const compact = width < DESKTOP_LAYOUT_BREAKPOINT;
  const today = useCurrentDateKey();
  const language = useTodoStore((state) => state.language);
  const [layout, setLayout] = useState<ProjectsLayout>('list');
  const canAddProject = controller.projectDraft.trim().length > 0;

  const header = (
    <PageHeader
      actions={
        <SegmentedControl
          onChange={setLayout}
          options={[
            { label: controller.labels.projects.listView, value: 'list' },
            { label: controller.labels.projects.boardView, value: 'board' },
          ]}
          value={layout}
        />
      }
      compact={compact}
      style={{
        paddingBottom: layout === 'board' ? 14 : 20,
        paddingTop: compact ? 4 : 16,
      }}
      title={controller.labels.projects.title}
    />
  );

  const composer = (
    <View
      className="mb-5 flex-row items-center rounded-[18px] border p-1.5 pl-4"
      nativeID="project-name-composer"
      style={[styles.composer, styles.cardShadow]}
    >
      <TextInput
        {...inputAccentProps}
        accessibilityLabel={controller.labels.projects.projectPlaceholder}
        className="h-11 flex-1 text-[14px]"
        style={{ color: color.textPrimary }}
        onChangeText={controller.setProjectDraft}
        onSubmitEditing={controller.submitProject}
        placeholder={controller.labels.projects.projectPlaceholder}
        placeholderTextColor={color.textTertiary}
        returnKeyType="done"
        value={controller.projectDraft}
      />
      <Button
        disabled={!canAddProject}
        icon="add"
        label={controller.labels.projects.addProject}
        onPress={controller.submitProject}
      />
    </View>
  );

  return (
    <View style={styles.screen}>
      <ExpoStatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        {layout === 'board' ? (
          <View style={[styles.boardLayout, compact && styles.contentCompact]}>
            {header}
            {composer}
            <View style={styles.boardWrap}>
              <ProjectBoard
                childCountByParent={controller.childCountByParent}
                labels={controller.labels.projects}
                language={language}
                onAddTask={controller.addTaskToProject}
                onMoveTask={controller.moveTaskToProject}
                onOpenProjectMenu={controller.openProjectMenu}
                onOpenTask={onEditTask}
                onRenameProject={controller.renameProjectById}
                onToggleTask={controller.toggleTodo}
                sections={controller.sections}
                selectedTaskId={selectedTaskId}
                today={today}
              />
            </View>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.content,
              compact && styles.contentCompact,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={[styles.scroll, { maxWidth: listContentMaxWidth(width) }]}
          >
            {header}
            {composer}

            {controller.sections.map((section, sectionIndex) => (
              <ProjectSectionCard
                activeComposer={controller.activeComposer}
                childCountByParent={controller.childCountByParent}
                expanded={controller.expanded[section.id] ?? false}
                inlineComposer={controller.inlineComposer}
                inlineDraft={controller.inlineDraft}
                key={section.id}
                labels={controller.labels}
                onCancelInlineComposer={controller.cancelInlineComposer}
                onCancelTaskComposer={controller.cancelTaskComposer}
                onEditTask={onEditTask}
                onInlineDraftChange={controller.setInlineDraft}
                onMoveTask={controller.moveTask}
                onOpenProjectMenu={controller.openProjectMenu}
                onOpenInlineComposer={controller.openInlineComposer}
                onOpenTaskComposer={() => controller.openComposer(section.id)}
                onOpenTaskMenu={onOpenTaskMenu}
                onReorderProject={(targetIndex) =>
                  controller.reorderProject(section.id, targetIndex)
                }
                onRenameTask={controller.renameTask}
                onSubmitInlineTask={() => {
                  const newId = controller.submitInlineTask();
                  // 新任务生成后，焦点立即落到新任务（在右侧打开它）。
                  if (newId) {
                    onEditTask(newId);
                  }
                }}
                onSubmitTask={() => controller.submitTask(section.id)}
                onTaskDraftChange={controller.setTaskDraft}
                onToggle={() => controller.toggleProject(section.id)}
                onToggleTask={controller.toggleTodo}
                projectCount={controller.sections.length}
                projectIndex={sectionIndex}
                section={section}
                selected={controller.projectMenu?.sectionId === section.id}
                selectedTaskId={selectedTaskId}
                siblingIndexById={controller.siblingIndexById}
                taskDraft={controller.taskDraft}
              />
            ))}
          </ScrollView>
        )}
      </SafeAreaView>

      {controller.projectMenu && controller.activeMenuSection ? (
        <ProjectActionMenu
          canDelete={controller.activeMenuSection.id !== INBOX_PROJECT_ID}
          projectName={controller.activeMenuSection.name}
          onAdd={controller.addProjectNear}
          onClose={controller.closeProjectMenu}
          onDelete={controller.deleteActiveProject}
          onRename={controller.renameActiveProject}
          position={controller.projectMenu.position}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  composer: {
    backgroundColor: color.surfaceCard,
    borderColor: color.borderSubtle,
  },
  screen: {
    backgroundColor: 'transparent',
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    alignSelf: 'center',
    width: '100%',
  },
  content: {
    paddingBottom: 26,
    paddingHorizontal: 20,
  },
  contentCompact: {
    paddingTop: 70,
  },
  boardLayout: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  boardWrap: {
    flex: 1,
    minHeight: 0,
  },
  cardShadow: {
    ...shadow.card,
  },
});

export default ProjectsScreen;
