import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
import ProjectActionMenu from './projects/ProjectActionMenu';
import ProjectSectionCard from './projects/ProjectSectionCard';
import { useProjectsController } from './projects/useProjectsController';
import { OpenTaskMenu } from './tasks/useTaskContextMenu';
import { useToast } from './ui/ToastProvider';
import { INBOX_PROJECT_ID } from '../types/todo';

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
  const canAddProject = controller.projectDraft.trim().length > 0;

  return (
    <View style={styles.screen}>
      <ExpoStatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            compact && styles.contentCompact,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={[styles.scroll, { maxWidth: listContentMaxWidth(width) }]}
        >
          {!compact ? (
            <View className="flex-row items-center justify-between pb-5 pt-4">
              <Text className="text-[24px] font-semibold text-ink">
                {controller.labels.projects.title}
              </Text>
            </View>
          ) : null}

          <View
            className="mb-5 flex-row items-center rounded-[18px] border border-[#E7E6ED] bg-white p-1.5 pl-4"
            nativeID="project-name-composer"
            style={styles.cardShadow}
          >
            <TextInput
              {...inputAccentProps}
              accessibilityLabel={
                controller.labels.projects.projectPlaceholder
              }
              className="h-11 flex-1 text-[14px] text-[#303145]"
              onChangeText={controller.setProjectDraft}
              onSubmitEditing={controller.submitProject}
              placeholder={controller.labels.projects.projectPlaceholder}
              placeholderTextColor="#A0A1AD"
              returnKeyType="done"
              value={controller.projectDraft}
            />
            <Pressable
              accessibilityLabel={controller.labels.projects.addProject}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canAddProject }}
              disabled={!canAddProject}
              onPress={controller.submitProject}
              style={({ pressed }) => [
                styles.addProject,
                canAddProject ? styles.addProjectReady : styles.addProjectIdle,
                pressed && styles.addProjectPressed,
              ]}
            >
              <Ionicons
                color={canAddProject ? '#FFFFFF' : '#9C97C4'}
                name="add"
                size={16}
              />
              <Text
                style={[
                  styles.addProjectText,
                  { color: canAddProject ? '#FFFFFF' : '#9C97C4' },
                ]}
              >
                {controller.labels.projects.addProject}
              </Text>
            </Pressable>
          </View>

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
  // Concentric with the composer: 18px outer radius minus 6px padding.
  addProject: {
    alignItems: 'center',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 4,
    height: 40,
    justifyContent: 'center',
    paddingLeft: 12,
    paddingRight: 14,
  },
  addProjectIdle: {
    backgroundColor: '#F4F3FA',
  },
  addProjectReady: {
    backgroundColor: '#6759E8',
    shadowColor: '#6759E8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
  },
  addProjectPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  addProjectText: {
    fontSize: 13,
    fontWeight: '600',
  },
  screen: {
    backgroundColor: '#F5F5FA',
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
  cardShadow: {
    shadowColor: '#4B4963',
    shadowOffset: { height: 5, width: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
});

export default ProjectsScreen;
